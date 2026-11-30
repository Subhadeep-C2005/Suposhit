/**
 * Phase 8C.1: Offline Measurement Workflow Headless Chromium & LevelDB Test Runner
 *
 * Runs full browser-context tests for measurement draft persistence, editing, deleting,
 * user-scoping, and non-modification of official history.
 */

import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PREVIEW_PORT = 4268;
const CDP_PORT = 9285;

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
console.log('SUPOSHIT – PHASE 8C.1: OFFLINE MEASUREMENT WORKFLOW CHROMIUM TESTS');
console.log('======================================================================\n');

async function main() {
  // 1. Launch Vite Preview
  console.log('[1/4] Spawning Vite Preview Server on port ' + PREVIEW_PORT + '...');
  const preview = spawn('npx.cmd', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--bypass-lock'], {
    shell: true,
  });

  // Wait for preview server to respond
  for (let attempt = 1; attempt <= 20; attempt++) {
    try {
      await getJSON(`http://127.0.0.1:${PREVIEW_PORT}/manifest.webmanifest`);
      break;
    } catch (e) {
      await sleep(300);
    }
  }

  // 2. Launch Chrome Headless
  console.log('[2/4] Spawning Headless Chrome with Remote Debugging on port ' + CDP_PORT + '...');
  const chromeUserDataDir = path.resolve('scratch', 'chrome_p8c1_user_data');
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
    `http://127.0.0.1:${PREVIEW_PORT}/login`,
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
    const measRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/measurementDraftRepository.js', 'utf8'));
    const followUpRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/followUpDraftRepository.js', 'utf8'));
    const metaRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/storageMetadataRepository.js', 'utf8'));
    const offlineStorageServiceCode = prepareForBrowserInlining(fs.readFileSync('src/offline/offlineStorageService.js', 'utf8'));
    const draftServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/measurementDraftService.js', 'utf8'));

    console.log('[3/4] Inlining Phase 8C.1 offline modules into browser context...');

    const browserTestScript = `(async () => {
      const results = [];
      function check(cond, msg) {
        results.push({ pass: Boolean(cond), message: msg });
      }

      try {
        ${contractsCode}
        ${managerCode}
        ${measRepoCode}
        ${followUpRepoCode}
        ${metaRepoCode}
        ${offlineStorageServiceCode}
        ${draftServiceCode}

        // Clean database
        try {
          await indexedDBManager.deleteDatabase();
        } catch (e) {}

        const userA = { userId: 'usr_aww_offline_01' };
        const userB = { userId: 'usr_aww_offline_02' };

        // Test Child (Valid Synthetic Record)
        const mockChild = {
          id: 'chd_test_01',
          refId: 'CHD-UP-24-0101',
          name: 'Aarav Sharma',
          gender: 'male',
          dob: '2024-05-10',
          ageMonths: 18,
          isSynthetic: true,
          dataEnvironment: 'synthetic_demo',
          syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
        };

        // Form Data
        const formData1 = {
          measurementDate: '2025-11-20',
          weightKg: '10.25',
          heightCm: '81.5',
          method: 'recumbent_length',
          recordedBy: 'Suman Devi',
          notes: 'Child cooperative',
        };

        const mockQualityResult = {
          status: 'VALID',
          errors: [],
          warnings: [],
          summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 },
        };

        // 1. SAVE DRAFT
        const savedDraft = await measurementDraftService.saveDraft({
          formData: formData1,
          child: mockChild,
          userScope: userA,
          qualityResult: mockQualityResult,
        });

        check(savedDraft && savedDraft.draftId, 'Test 1: Draft successfully saved to IndexedDB with unique draftId');
        check(savedDraft.weightKg === 10.25, 'Test 2: Weight converted to numeric float');
        check(savedDraft.heightCm === 81.5, 'Test 3: Height converted to numeric float');
        check(savedDraft.isOfficialHistoryRecord === false, 'Test 4: Draft explicitly marked isOfficialHistoryRecord === false');
        check(savedDraft.validationStatus === 'VALID', 'Test 5: Validation status preserved as VALID');
        check(savedDraft.status === SYNC_STATUS.PENDING, 'Test 6: Sync status set to PENDING');

        // 2. RETRIEVE DRAFT
        const fetched = await measurementDraftService.getDraft(savedDraft.draftId, userA);
        check(fetched && fetched.draftId === savedDraft.draftId, 'Test 7: Draft retrievable by draftId');

        // 3. EDIT / UPDATE DRAFT
        const updated = await measurementDraftService.updateDraft(
          savedDraft.draftId,
          { weightKg: 10.5, notes: 'Updated notes' },
          userA,
          mockQualityResult
        );
        check(updated.weightKg === 10.5, 'Test 8: Draft weight updated in IndexedDB');
        check(updated.notes === 'Updated notes', 'Test 9: Draft notes updated');
        check(updated.updatedAt >= savedDraft.createdAt, 'Test 10: updatedAt updated on modification');

        // 4. MULTI-USER SCOPING
        const userADrafts = await measurementDraftService.listDrafts(userA);
        const userBDrafts = await measurementDraftService.listDrafts(userB);
        check(userADrafts.length === 1, 'Test 11: userA can see 1 draft');
        check(userBDrafts.length === 0, 'Test 12: userB cannot see userA drafts (zero cross-contamination)');

        let userBCrossAccessBlocked = false;
        try {
          const cross = await measurementDraftService.getDraft(savedDraft.draftId, userB);
          if (!cross) userBCrossAccessBlocked = true;
        } catch (e) {
          userBCrossAccessBlocked = true;
        }
        check(userBCrossAccessBlocked, 'Test 13: Direct getDraft cross-user access rejected');

        // 5. PRESERVE VALIDATION WARNINGS (NEEDS_REVIEW)
        const reviewQualityResult = {
          status: 'NEEDS_REVIEW',
          errors: [],
          warnings: [
            { field: 'weightKg', code: 'ACUTE_WEIGHT_LOSS', title: 'Acute Weight Drop', message: 'Weight dropped by > 1.0kg' }
          ],
          summary: { hasErrors: false, hasWarnings: true, totalIssues: 1 },
        };
        const reviewDraft = await measurementDraftService.saveDraft({
          formData: { ...formData1, weightKg: '8.5' },
          child: mockChild,
          userScope: userA,
          qualityResult: reviewQualityResult,
        });

        check(reviewDraft.validationStatus === 'NEEDS_REVIEW', 'Test 14: Validation status preserved as NEEDS_REVIEW');
        check(reviewDraft.validationWarnings.length === 1, 'Test 15: Validation warning preserved with field and message');
        check(reviewDraft.validationWarnings[0].title === 'Acute Weight Drop', 'Test 16: Warning title intact');

        // 6. INVALID DRAFT PRESERVATION
        const invalidQualityResult = {
          status: 'INVALID',
          errors: [
            { field: 'weightKg', code: 'REQUIRED_FIELD', title: 'Missing Weight', message: 'Weight is required' }
          ],
          warnings: [],
          summary: { hasErrors: true, hasWarnings: false, totalIssues: 1 },
        };
        const invalidDraft = await measurementDraftService.saveDraft({
          formData: { ...formData1, weightKg: '' },
          child: mockChild,
          userScope: userA,
          qualityResult: invalidQualityResult,
        });

        check(invalidDraft.validationStatus === 'INVALID', 'Test 17: Validation status preserved as INVALID');
        check(invalidDraft.validationErrors.length === 1, 'Test 18: Validation errors array preserved');

        // 7. COUNT PENDING DRAFTS
        const pendingCount = await measurementDraftService.countPendingDrafts(userA);
        check(pendingCount === 3, 'Test 19: countPendingDrafts returns 3 pending drafts');

        // 8. DELETE DRAFT
        const deleted = await measurementDraftService.deleteDraft(savedDraft.draftId, userA);
        check(deleted === true, 'Test 20: deleteDraft successfully removed draft');

        const recheckDeleted = await measurementDraftService.getDraft(savedDraft.draftId, userA);
        check(recheckDeleted === null, 'Test 21: Deleted draft returns null');

        const remainingDrafts = await measurementDraftService.listDrafts(userA);
        check(remainingDrafts.length === 2, 'Test 22: listDrafts returns remaining 2 drafts');

        // =====================================================================
        // PART 9: SYNTHETIC DATA SAFEGUARD AUDIT TESTS (SECURITY & GOVERNANCE)
        // =====================================================================

        // Safeguard Test 23: Rejection of Real/Live Child Record (isRealRecord === true)
        let realChildBlocked = false;
        try {
          const realChild = {
            id: 'chd_real_001',
            refId: 'CHD-LIVE-999',
            name: 'Real Patient Child',
            isRealRecord: true,
            isSynthetic: false,
          };
          await measurementDraftService.saveDraft({
            formData: formData1,
            child: realChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('SECURITY VIOLATION')) {
            realChildBlocked = true;
          }
        }
        check(realChildBlocked, 'Test 23: Direct service saveDraft strictly blocks real child records (isRealRecord: true)');

        // Safeguard Test 24: Rejection of Real Record with Production Environment
        let prodEnvBlocked = false;
        try {
          const prodChild = {
            id: 'chd_prod_002',
            refId: 'CHD-PROD-888',
            name: 'Hospital Registered Child',
            isSynthetic: true, // Attempted disguise with boolean
            dataEnvironment: 'production',
            syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
          };
          await measurementDraftService.saveDraft({
            formData: formData1,
            child: prodChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('dataEnvironment must be strictly "synthetic_demo"')) {
            prodEnvBlocked = true;
          }
        }
        check(prodEnvBlocked, 'Test 24: Disguised production environment rejected even with isSynthetic: true');

        // Safeguard Test 25: Rejection of Missing Synthetic Flag
        let missingFlagBlocked = false;
        try {
          const ambiguousChild = {
            id: 'chd_ambig_003',
            refId: 'CHD-AMBIG-777',
            name: 'Ambiguous Child',
            // Missing isSynthetic and synthetic
            dataEnvironment: 'synthetic_demo',
            syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
          };
          await measurementDraftService.saveDraft({
            formData: formData1,
            child: ambiguousChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('lacks explicit synthetic declaration')) {
            missingFlagBlocked = true;
          }
        }
        check(missingFlagBlocked, 'Test 25: Missing isSynthetic flag causes strict persistence rejection');

        // Safeguard Test 26: Rejection of Invalid or Forged Provenance Signature
        let forgedTokenBlocked = false;
        try {
          const forgedChild = {
            id: 'chd_forged_004',
            refId: 'CHD-FORGED-666',
            name: 'Forged Provenance Child',
            isSynthetic: true,
            dataEnvironment: 'synthetic_demo',
            syntheticProvenanceSignature: 'FORGED_OR_OUTDATED_TOKEN_XYZ',
          };
          await measurementDraftService.saveDraft({
            formData: formData1,
            child: forgedChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('Invalid, missing, or unauthorized synthetic provenance signature')) {
            forgedTokenBlocked = true;
          }
        }
        check(forgedTokenBlocked, 'Test 26: Invalid/unauthorized synthetic provenance signature strictly rejected');

        // Safeguard Test 27: Rejection of Missing Provenance Signature (Ambiguous Metadata)
        let missingTokenBlocked = false;
        try {
          const noTokenChild = {
            id: 'chd_notoken_005',
            refId: 'CHD-UP-24-0101', // Normal synthetic-looking ID prefix
            name: 'Aarav Kumar',    // Normal synthetic-looking name
            isSynthetic: true,      // User supplied boolean alone
            dataEnvironment: 'synthetic_demo',
            // Missing syntheticProvenanceSignature
          };
          await measurementDraftService.saveDraft({
            formData: formData1,
            child: noTokenChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError') {
            missingTokenBlocked = true;
          }
        }
        check(missingTokenBlocked, 'Test 27: Name, ID prefix, and boolean alone cannot bypass signature safeguard');

        // Safeguard Test 28: Direct Repository Bypass Rejection
        let directRepoBypassBlocked = false;
        try {
          await measurementDraftRepository.createDraft({
            childRefId: 'CHD-BYPASS-001',
            childName: 'Direct Injected Patient',
            weightKg: 9.0,
            heightCm: 75.0,
            // Omit or falsify synthetic verification
            isSynthetic: false,
          }, userA);
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('lacks verified synthetic provenance')) {
            directRepoBypassBlocked = true;
          }
        }
        check(directRepoBypassBlocked, 'Test 28: Direct MeasurementDraftRepository.createDraft bypass strictly rejected');

        // Safeguard Test 29: OfflineStorageService Facade Bypass Rejection
        let facadeBypassBlocked = false;
        try {
          const res = await offlineStorageService.saveMeasurementDraft({
            childRefId: 'CHD-FACADE-002',
            childName: 'Facade Injected Patient',
            weightKg: 10.0,
            heightCm: 80.0,
            isSynthetic: false,
          }, userA);
          if (res.success === false && res.code === 'VALIDATION_ERROR') {
            facadeBypassBlocked = true;
          }
        } catch (e) {
          facadeBypassBlocked = true;
        }
        check(facadeBypassBlocked, 'Test 29: OfflineStorageService facade strictly enforces synthetic validation');

        return { success: true, results };
      } catch (err) {
        return { success: false, error: err.message, stack: err.stack, results };
      }
    })()`;

    console.log('[4/4] Executing browser LevelDB test suite...');
    const result = await evalJs(browserTestScript);

    if (result && result.results) {
      console.log('\n--- BROWSER CHROMIUM & LEVELDB TEST RESULTS ---');
      result.results.forEach((r) => {
        assert(r.pass, r.message);
      });
    }

    if (!result || !result.success) {
      console.error('\nBrowser test execution failure:', result?.error || result);
      if (result?.stack) console.error(result.stack);
    }

  } finally {
    if (ws) ws.close();
    try {
      if (chrome) chrome.kill();
      if (preview) preview.kill();
    } catch (e) {}
  }

  console.log('\n======================================================================');
  console.log(`TOTAL PHASE 8C.1 CHROMIUM TESTS: ${totalTests} | PASSED: ${passedTests} | FAILED: ${totalTests - passedTests}`);
  console.log('======================================================================\n');

  if (totalTests - passedTests === 0 && totalTests > 0) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal runner error:', err);
  process.exit(1);
});
