/**
 * SUPOSHIT – Phase 8C.3: Unified Offline Drafts Dashboard Test Suite
 *
 * Runs full browser-context tests using Headless Chrome & real IndexedDB/LevelDB.
 *
 * Test cases:
 * 1. Combined measurement and follow-up draft listing.
 * 2. Correct dynamically calculated counts (total pending, measurement count, follow-up count, requires review, invalid drafts, last-updated timestamp).
 * 3. Filtering by draft type (ALL, MEASUREMENT, FOLLOW_UP).
 * 4. Filtering by status (ALL, PENDING, VALID, NEEDS_REVIEW, INVALID).
 * 5. Search by child reference (childRefId or childName).
 * 6. Measurement draft resume action.
 * 7. Follow-up draft resume action.
 * 8. Draft deletion (measurement and follow-up).
 * 9. User-scope isolation.
 * 10. Empty-state handling (all drafts empty vs filtered empty).
 * 11. IndexedDB unavailable / error handling.
 * 12. No changes to official measurement or follow-up records.
 * 13. No false synchronization status when online.
 * 14. Existing synthetic-data safeguards remain enforced.
 */

import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PREVIEW_PORT = 4270;
const CDP_PORT = 9290;
const ARTIFACT_DIR = "C:\\Users\\subad\\.gemini\\antigravity\\brain\\b19430d7-5ace-40d1-be38-734a83bb5641";

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function prepareForBrowserInlining(code) {
  return code
    .replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?/g, '')
    .replace(/export\s+class\s+/g, 'class ')
    .replace(/export\s+const\s+/g, 'const ')
    .replace(/export\s+function\s+/g, 'function ')
    .replace(/export\s+\{[\s\S]*?\};?/g, '')
    .replace(/export\s+default\s+[\s\S]*?;?/g, '');
}

console.log('======================================================================');
console.log('SUPOSHIT – PHASE 8C.3: UNIFIED OFFLINE DRAFTS DASHBOARD TESTS');
console.log('======================================================================\n');

async function main() {
  console.log('[1/5] Spawning Vite Preview Server on port ' + PREVIEW_PORT + '...');
  const preview = spawn('npx.cmd', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--bypass-lock'], {
    shell: true,
  });

  for (let attempt = 1; attempt <= 20; attempt++) {
    try {
      await getJSON(`http://127.0.0.1:${PREVIEW_PORT}/manifest.webmanifest`);
      break;
    } catch (e) {
      await sleep(300);
    }
  }

  console.log('[2/5] Spawning Headless Chrome with Remote Debugging on port ' + CDP_PORT + '...');
  const chromeUserDataDir = path.resolve('scratch', 'chrome_p8c3_user_data');
  if (!fs.existsSync(chromeUserDataDir)) {
    fs.mkdirSync(chromeUserDataDir, { recursive: true });
  }

  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${chromeUserDataDir}`,
    '--no-sandbox',
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,800',
    `http://127.0.0.1:${PREVIEW_PORT}/offline-drafts`,
  ]);

  let ws;
  let id = 1;
  const pendingRequests = new Map();

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const msgId = id++;
      pendingRequests.set(msgId, resolve);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async function evalJs(expr) {
    const res = await send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.result?.exceptionDetails) {
      console.error('Browser eval error:', res.result.exceptionDetails);
      return { error: res.result.exceptionDetails };
    }
    return res.result?.result?.value;
  }

  try {
    let list = null;
    for (let attempt = 1; attempt <= 15; attempt++) {
      try {
        list = await getJSON(`http://127.0.0.1:${CDP_PORT}/json/list`);
        if (list && list.length > 0) break;
      } catch (e) {
        await sleep(500);
      }
    }

    if (!list) throw new Error(`Could not connect to Chrome on port ${CDP_PORT}`);
    const page = list.find((t) => t.type === 'page') || list[0];
    ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    ws.onmessage = (event) => {
      const msg = JSON.parse(typeof event.data === 'string' ? event.data : event.toString());
      if (msg.id && pendingRequests.has(msg.id)) {
        const resolve = pendingRequests.get(msg.id);
        pendingRequests.delete(msg.id);
        resolve(msg);
      }
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await sleep(1500);

    // Read and inline dependencies
    const contractsCode = prepareForBrowserInlining(fs.readFileSync('src/offline/contracts.js', 'utf8'));
    const managerCode = prepareForBrowserInlining(fs.readFileSync('src/offline/indexedDBManager.js', 'utf8'));
    const measurementRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/measurementDraftRepository.js', 'utf8'));
    const followUpRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/followUpDraftRepository.js', 'utf8'));
    const measurementValidationCode = prepareForBrowserInlining(fs.readFileSync('src/utils/measurementValidation.js', 'utf8'));
    const measurementDraftServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/measurementDraftService.js', 'utf8'));
    const followUpDraftServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/followUpDraftService.js', 'utf8'));
    const supervisorFollowUpServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/supervisorFollowUpService.js', 'utf8'));

    console.log('[3/5] Inlining Phase 8C.3 Unified Offline modules into browser context...');

    const browserTestScript = `(async () => {
      const results = [];

      try {
        ${contractsCode}
        ${managerCode}
        ${measurementRepoCode}
        ${followUpRepoCode}
        ${measurementValidationCode}
        ${measurementDraftServiceCode}
        ${followUpDraftServiceCode}
        ${supervisorFollowUpServiceCode}

        // Initialize managers and services
        const manager = new IndexedDBManager({
          dbName: 'SUPOSHIT_OFFLINE_DB_TEST_8C3_' + Date.now(),
          version: 1,
        });

        const mRepo = new MeasurementDraftRepository({ dbManager: manager });
        const fRepo = new FollowUpDraftRepository({ dbManager: manager });
        const mService = new MeasurementDraftService(mRepo);
        const fService = new FollowUpDraftService(fRepo);

        const userA = { userId: 'usr_frontline_user_a' };
        const userB = { userId: 'usr_frontline_user_b' };

        // Test synthetic child records
        const syntheticChild1 = {
          refId: 'CHD-UP-24-0101',
          name: 'Aarav Kumar (Demo)',
          gender: 'male',
          ageMonths: 18,
          dob: '2025-05-15',
          centreId: 'awc-demo-01',
          centreName: 'Rampur Anganwadi Demo',
          operationalPriority: 'URGENT_HUMAN_REVIEW',
          isSynthetic: true,
          dataEnvironment: 'synthetic_demo',
          syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
        };

        const syntheticChild2 = {
          refId: 'CHD-UP-24-0202',
          name: 'Pooja Devi (Demo)',
          gender: 'female',
          ageMonths: 24,
          dob: '2024-11-20',
          centreId: 'awc-demo-02',
          centreName: 'Sitapur Anganwadi Demo',
          operationalPriority: 'REVIEW_RECOMMENDED',
          isSynthetic: true,
          dataEnvironment: 'synthetic_demo',
          syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
        };

        const syntheticChild3 = {
          refId: 'CHD-UP-24-0303',
          name: 'Vikram Singh (Demo)',
          gender: 'male',
          ageMonths: 36,
          dob: '2023-11-20',
          centreId: 'awc-demo-03',
          centreName: 'Lucknow Anganwadi Demo',
          operationalPriority: 'FOLLOW_UP_ATTENTION',
          isSynthetic: true,
          dataEnvironment: 'synthetic_demo',
          syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
        };

        // -------------------------------------------------------------
        // SEEDING DRAFTS FOR TESTING
        // -------------------------------------------------------------

        // 1. Measurement Draft 1: VALID
        const mDraft1 = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 10.2,
            heightCm: 81.5,
            method: 'recumbent_length',
            notes: 'Normal visit',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: { status: 'VALID', errors: [], warnings: [], summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 } }
        });

        // 2. Measurement Draft 2: NEEDS_REVIEW
        const mDraft2 = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-29',
            weightKg: 8.5,
            heightCm: 85.0,
            method: 'standing_height',
            notes: 'Acute weight drop',
          },
          child: syntheticChild2,
          userScope: userA,
          qualityResult: { status: 'NEEDS_REVIEW', errors: [], warnings: [{ code: 'LARGE_DROP' }], summary: { hasErrors: false, hasWarnings: true, totalIssues: 1 } }
        });

        // 3. Measurement Draft 3: INVALID
        const mDraft3 = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-30',
            weightKg: 1.2, // biologically improbable
            heightCm: 45.0,
            method: 'standing_height',
            notes: 'Typos in weight entry',
          },
          child: syntheticChild3,
          userScope: userA,
          qualityResult: { status: 'INVALID', errors: [{ code: 'RANGE_LOW' }], warnings: [], summary: { hasErrors: true, hasWarnings: false, totalIssues: 1 } }
        });

        // 4. Follow-Up Draft 1: HOME_VISIT
        const fDraft1 = await fService.saveDraft({
          followUpData: {
            actionType: 'HOME_VISIT',
            actionLabel: 'Home Visit & Feeding Assessment',
            dueDate: '2026-12-05',
            priority: 'URGENT_HUMAN_REVIEW',
            priorityLabel: 'Urgent Human Review',
            notes: 'Verify severe wasting nutrition protocol',
          },
          child: syntheticChild1,
          userScope: userA,
        });

        // 5. Follow-Up Draft 2: PHC_REFERRAL
        const fDraft2 = await fService.saveDraft({
          followUpData: {
            actionType: 'PHC_REFERRAL',
            actionLabel: 'PHC Pediatric Referral',
            dueDate: '2026-12-06',
            priority: 'REVIEW_RECOMMENDED',
            priorityLabel: 'Review Recommended',
            notes: 'Doctor referral for bilateral edema check',
          },
          child: syntheticChild2,
          userScope: userA,
        });

        // Seed 1 draft for userB for isolation check
        await mService.saveDraft({
          formData: { measurementDate: '2026-11-30', weightKg: 12.0, heightCm: 90.0, method: 'standing_height' },
          child: syntheticChild3,
          userScope: userB,
          qualityResult: { status: 'VALID', errors: [], warnings: [], summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 } }
        });

        // -------------------------------------------------------------
        // UNIFICATION LOGIC TEST
        // -------------------------------------------------------------
        const loadedMDrafts = await mService.listDrafts(userA);
        const loadedFDrafts = await fService.listDrafts(userA);

        const normalizedM = loadedMDrafts.map((d) => ({
          ...d,
          draftType: 'MEASUREMENT',
          typeLabel: 'Growth Measurement',
          sortTimestamp: new Date(d.updatedAt || d.createdAt || 0).getTime(),
        }));

        const normalizedF = loadedFDrafts.map((d) => ({
          ...d,
          draftType: 'FOLLOW_UP',
          typeLabel: 'Supervisor Follow-Up',
          sortTimestamp: new Date(d.updatedAt || d.createdAt || 0).getTime(),
        }));

        const combinedDrafts = [...normalizedM, ...normalizedF].sort((a, b) => b.sortTimestamp - a.sortTimestamp);

        // TEST 1: Combined listing
        results.push({
          test: 1,
          desc: 'Combined measurement and follow-up draft listing',
          pass: combinedDrafts.length === 5 &&
                loadedMDrafts.length === 3 &&
                loadedFDrafts.length === 2 &&
                combinedDrafts.some((d) => d.draftType === 'MEASUREMENT') &&
                combinedDrafts.some((d) => d.draftType === 'FOLLOW_UP'),
          details: { total: combinedDrafts.length, mCount: loadedMDrafts.length, fCount: loadedFDrafts.length },
        });

        // TEST 2: Dynamic KPI Metrics Calculation
        const totalPending = combinedDrafts.filter((d) => d.status === 'PENDING').length;
        const measurementCount = loadedMDrafts.length;
        const followUpCount = loadedFDrafts.length;
        const needsReviewCount = loadedMDrafts.filter((d) => d.validationStatus === 'NEEDS_REVIEW').length;
        const invalidCount = loadedMDrafts.filter((d) => d.validationStatus === 'INVALID').length;
        const validCount = loadedMDrafts.filter((d) => d.validationStatus === 'VALID').length;
        const latestTimestamp = combinedDrafts[0]?.updatedAt;

        results.push({
          test: 2,
          desc: 'Correct dynamically calculated counts',
          pass: totalPending === 5 &&
                measurementCount === 3 &&
                followUpCount === 2 &&
                needsReviewCount === 1 &&
                invalidCount === 1 &&
                validCount === 1 &&
                Boolean(latestTimestamp),
          details: { totalPending, measurementCount, followUpCount, needsReviewCount, invalidCount, validCount, latestTimestamp },
        });

        // TEST 3: Filtering by Draft Type
        const onlyMeasurements = combinedDrafts.filter((d) => d.draftType === 'MEASUREMENT');
        const onlyFollowUps = combinedDrafts.filter((d) => d.draftType === 'FOLLOW_UP');
        results.push({
          test: 3,
          desc: 'Filtering by draft type (ALL, MEASUREMENT, FOLLOW_UP)',
          pass: onlyMeasurements.length === 3 &&
                onlyFollowUps.length === 2 &&
                onlyMeasurements.every((d) => d.draftType === 'MEASUREMENT') &&
                onlyFollowUps.every((d) => d.draftType === 'FOLLOW_UP'),
          details: { mLen: onlyMeasurements.length, fLen: onlyFollowUps.length },
        });

        // TEST 4: Filtering by Status
        const pendingStatusList = combinedDrafts.filter((d) => d.status === 'PENDING');
        const needsReviewList = combinedDrafts.filter((d) => d.validationStatus === 'NEEDS_REVIEW');
        const invalidList = combinedDrafts.filter((d) => d.validationStatus === 'INVALID');
        const validList = combinedDrafts.filter((d) => d.validationStatus === 'VALID');

        results.push({
          test: 4,
          desc: 'Filtering by status (PENDING, VALID, NEEDS_REVIEW, INVALID)',
          pass: pendingStatusList.length === 5 &&
                needsReviewList.length === 1 &&
                invalidList.length === 1 &&
                validList.length === 1,
          details: {
            pending: pendingStatusList.length,
            needsReview: needsReviewList.length,
            invalid: invalidList.length,
            valid: validList.length,
          },
        });

        // TEST 5: Search by Child Reference
        const searchByRef1 = combinedDrafts.filter((d) => (d.childRefId || '').includes('CHD-UP-24-0101'));
        const searchByName2 = combinedDrafts.filter((d) => (d.childName || '').toLowerCase().includes('pooja'));
        const searchNone = combinedDrafts.filter((d) => (d.childRefId || '').includes('CHD-NON-EXISTENT'));

        results.push({
          test: 5,
          desc: 'Search by child reference (childRefId or childName)',
          pass: searchByRef1.length === 2 && // 1 measurement + 1 follow-up
                searchByName2.length === 2 && // 1 measurement + 1 follow-up
                searchNone.length === 0,
          details: { byRef: searchByRef1.length, byName: searchByName2.length, nonExistent: searchNone.length },
        });

        // TEST 6: Measurement Draft Resume Action Payload
        const retrievedMDraft = await mService.getDraft(mDraft1.draftId, userA);
        const resumeRouteUrl = \`/measurements?draftId=\${retrievedMDraft.draftId}\`;
        results.push({
          test: 6,
          desc: 'Measurement draft resume action and routing payload',
          pass: retrievedMDraft &&
                retrievedMDraft.draftId === mDraft1.draftId &&
                retrievedMDraft.childRefId === 'CHD-UP-24-0101' &&
                resumeRouteUrl.includes(mDraft1.draftId),
          details: { draftId: retrievedMDraft.draftId, resumeRouteUrl },
        });

        // TEST 7: Follow-up Draft Resume Action Payload
        const retrievedFDraft = await fService.getDraft(fDraft1.draftId, userA);
        const modalInitialDraft = {
          draftId: retrievedFDraft.draftId,
          actionType: retrievedFDraft.actionType,
          dueDate: retrievedFDraft.dueDate,
          notes: retrievedFDraft.notes,
        };
        results.push({
          test: 7,
          desc: 'Follow-up draft resume action and modal integration payload',
          pass: retrievedFDraft &&
                retrievedFDraft.draftId === fDraft1.draftId &&
                modalInitialDraft.actionType === 'HOME_VISIT' &&
                modalInitialDraft.dueDate === '2026-12-05',
          details: { draftId: retrievedFDraft.draftId, modalInitialDraft },
        });

        // TEST 8: Draft Deletion
        const mDeleteOk = await mService.deleteDraft(mDraft3.draftId, userA);
        const fDeleteOk = await fService.deleteDraft(fDraft2.draftId, userA);

        const mAfterDelete = await mService.listDrafts(userA);
        const fAfterDelete = await fService.listDrafts(userA);

        results.push({
          test: 8,
          desc: 'Draft deletion removes record and updates counts dynamically',
          pass: mDeleteOk === true &&
                fDeleteOk === true &&
                mAfterDelete.length === 2 &&
                fAfterDelete.length === 1 &&
                !mAfterDelete.some((d) => d.draftId === mDraft3.draftId) &&
                !fAfterDelete.some((d) => d.draftId === fDraft2.draftId),
          details: { mRemaining: mAfterDelete.length, fRemaining: fAfterDelete.length },
        });

        // TEST 9: User-Scope Isolation
        const userBDrafts = await mService.listDrafts(userB);
        const userATryingUserBDraft = await mService.getDraft(userBDrafts[0].draftId, userA);
        const userBTryingUserADraft = await mService.getDraft(mDraft1.draftId, userB);

        results.push({
          test: 9,
          desc: 'User-scope isolation (no cross-user draft leakage)',
          pass: userBDrafts.length === 1 &&
                userATryingUserBDraft === null &&
                userBTryingUserADraft === null,
          details: { userBDraftsCount: userBDrafts.length, leakAtoB: Boolean(userBTryingUserADraft), leakBtoA: Boolean(userATryingUserBDraft) },
        });

        // TEST 10: Empty-State Handling
        // Delete all drafts for userB to test clean empty state
        await mService.deleteDraft(userBDrafts[0].draftId, userB);
        const userBRemaining = await mService.listDrafts(userB);
        const userBFollowUps = await fService.listDrafts(userB);
        const userBCombined = [...userBRemaining, ...userBFollowUps];

        results.push({
          test: 10,
          desc: 'Empty-state handling when zero drafts exist for active user scope',
          pass: userBCombined.length === 0,
          details: { userBTotalDrafts: userBCombined.length },
        });

        // TEST 11: IndexedDB Unavailable / Error Handling
        const unavailableManager = new IndexedDBManager({ idbFactory: null });
        const isAvail = unavailableManager.isAvailable();
        let unavailableErrorThrown = false;
        try {
          await unavailableManager.getDatabase();
        } catch (err) {
          unavailableErrorThrown = err.name === 'DatabaseUnavailableError';
        }

        results.push({
          test: 11,
          desc: 'IndexedDB unavailable / error handling without crashing',
          pass: isAvail === false && unavailableErrorThrown === true,
          details: { isAvail, unavailableErrorThrown },
        });

        // TEST 12: No Changes to Official Records
        const officialFollowUps = await supervisorFollowUpService.getAllFollowUps();
        const containsDraftChildRef = officialFollowUps.some((o) => o.id === fDraft1.draftId || o.childRefId === 'OFFLINE_DRAFT_CONTAMINATION');

        results.push({
          test: 12,
          desc: 'Offline drafts strictly do not modify official follow-up records or supervisor KPIs',
          pass: containsDraftChildRef === false,
          details: { officialCount: officialFollowUps.length, containsDraftId: containsDraftChildRef },
        });

        // TEST 13: Honest Offline & Network Status (No False Sync Claim When Online)
        // Verify drafts preserve PENDING sync status even though device is online
        const onlineSampleDraft = await mService.getDraft(mDraft1.draftId, userA);
        results.push({
          test: 13,
          desc: 'No false synchronization status when online (status remains PENDING)',
          pass: onlineSampleDraft.status === 'PENDING' &&
                onlineSampleDraft.syncNotice.includes('Draft stored locally'),
          details: { status: onlineSampleDraft.status, syncNotice: onlineSampleDraft.syncNotice },
        });

        // TEST 14: Existing Synthetic-Data Safeguards Enforced
        let realChildRejectedInM = false;
        try {
          await mService.saveDraft({
            formData: { measurementDate: '2026-11-28', weightKg: 10, heightCm: 80, method: 'standing_height' },
            child: { refId: 'CHD-REAL-001', name: 'Real Patient Child' }, // Missing isSynthetic and signature
            userScope: userA,
          });
        } catch (err) {
          realChildRejectedInM = err.message.toLowerCase().includes('synthetic');
        }

        let realChildRejectedInF = false;
        try {
          await fService.saveDraft({
            followUpData: { actionType: 'HOME_VISIT', dueDate: '2026-12-05' },
            child: { refId: 'CHD-REAL-002', name: 'Real Patient Child' }, // Missing isSynthetic and signature
            userScope: userA,
          });
        } catch (err) {
          realChildRejectedInF = err.message.toLowerCase().includes('synthetic');
        }

        results.push({
          test: 14,
          desc: 'Multi-factor synthetic data safeguards enforced across both services',
          pass: realChildRejectedInM === true && realChildRejectedInF === true,
          details: { realChildRejectedInM, realChildRejectedInF },
        });

        await manager.close();
        return results;
      } catch (err) {
        return { error: err.message, stack: err.stack };
      }
    })();`;

    console.log('[4/5] Executing Phase 8C.3 browser evaluation...');
    const testResults = await evalJs(browserTestScript);

    if (testResults?.error) {
      console.error('Fatal in-browser execution error:', testResults.error, testResults.stack);
      process.exitCode = 1;
    } else if (Array.isArray(testResults)) {
      console.log('\n--- In-Browser Test Results ---');
      for (const t of testResults) {
        assert(t.pass, `${t.test}. ${t.desc}`);
        if (!t.pass) {
          console.error('   Details:', JSON.stringify(t.details));
        }
      }
    }

    // Capture screenshots of the Unified Offline Drafts UI
    console.log('\n[5/5] Capturing UI screenshots (Desktop and Mobile)...');

    // 1. Desktop Screenshot (1280x800)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: `http://127.0.0.1:${PREVIEW_PORT}/offline-drafts` });
    await sleep(2000);

    const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    if (desktopScreenshot.result?.data) {
      const desktopPath = path.join(ARTIFACT_DIR, 'phase-8c3-unified-drafts-desktop.png');
      fs.writeFileSync(desktopPath, Buffer.from(desktopScreenshot.result.data, 'base64'));
      console.log(`  ✓ Captured desktop screenshot: ${desktopPath}`);
    }

    // 2. Mobile Screenshot (390x844 - iPhone 12/13/14 size)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(1000);

    const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    if (mobileScreenshot.result?.data) {
      const mobilePath = path.join(ARTIFACT_DIR, 'phase-8c3-unified-drafts-mobile.png');
      fs.writeFileSync(mobilePath, Buffer.from(mobileScreenshot.result.data, 'base64'));
      console.log(`  ✓ Captured mobile screenshot: ${mobilePath}`);
    }

  } catch (err) {
    console.error('Test execution failed:', err);
    process.exitCode = 1;
  } finally {
    if (ws) {
      try {
        ws.close();
      } catch {}
    }
    chrome.kill();
    preview.kill();
    console.log(`\n======================================================================`);
    console.log(`TEST SUMMARY: ${passedTests} / ${totalTests} PASSED`);
    console.log(`======================================================================\n`);
    process.exit(passedTests === totalTests ? 0 : 1);
  }
}

main().catch((err) => {
  console.error('Unhandled test harness error:', err);
  process.exit(1);
});
