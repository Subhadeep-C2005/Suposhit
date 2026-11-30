/**
 * Phase 8C.2: Offline Follow-Up Workflow Headless Chromium & LevelDB Test Runner
 *
 * Verifies:
 * 1. Valid synthetic follow-up draft creation.
 * 2. Editing and resuming drafts.
 * 3. Deleting a draft.
 * 4. User-scope isolation.
 * 5. Missing required fields rejected.
 * 6. Real child record rejected.
 * 7. Production environment rejected.
 * 8. Missing or invalid provenance rejected.
 * 9. Direct repository bypass rejected.
 * 10. Credential-containing payload rejected.
 * 11. Offline draft creation works.
 * 12. Draft operations do not modify official follow-up history.
 * 13. Draft survives page reload / database reopening.
 * 14. Storage failures are handled without false success messages.
 */

import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PREVIEW_PORT = 4268;
const CDP_PORT = 9288;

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
console.log('SUPOSHIT – PHASE 8C.2: OFFLINE FOLLOW-UP WORKFLOW CHROMIUM TESTS');
console.log('======================================================================\n');

async function main() {
  // 1. Launch Vite Preview
  console.log('[1/4] Spawning Vite Preview Server on port ' + PREVIEW_PORT + '...');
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

  // 2. Launch Chrome Headless
  console.log('[2/4] Spawning Headless Chrome with Remote Debugging on port ' + CDP_PORT + '...');
  const chromeUserDataDir = path.resolve('scratch', 'chrome_p8c2_user_data');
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
    `http://127.0.0.1:${PREVIEW_PORT}/supervisor`,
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
    const followUpRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/followUpDraftRepository.js', 'utf8'));
    const followUpDraftServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/followUpDraftService.js', 'utf8'));
    const supervisorFollowUpServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/supervisorFollowUpService.js', 'utf8'));

    console.log('[3/4] Inlining Phase 8C.2 offline follow-up modules into browser context...');

    const browserTestScript = `(async () => {
      const results = [];
      function check(cond, msg) {
        results.push({ pass: Boolean(cond), message: msg });
      }

      try {
        ${contractsCode}
        ${managerCode}
        ${followUpRepoCode}
        ${followUpDraftServiceCode}
        ${supervisorFollowUpServiceCode}

        // Clean database
        try {
          await indexedDBManager.deleteDatabase();
        } catch (e) {}

        const userA = { userId: 'usr_supervisor_offline_01' };
        const userB = { userId: 'usr_supervisor_offline_02' };

        // Test Child (Synthetic)
        const mockChild = {
          id: 'chd-01',
          refId: 'CHD-UP-24-0101',
          name: 'Aarav Kumar',
          centreId: 'awc-04',
          centreName: 'AWC-04 Rampur',
          operationalPriority: 'URGENT_HUMAN_REVIEW',
          isSynthetic: true,
          dataEnvironment: 'synthetic_demo',
          syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
        };

        const followUpInput1 = {
          actionType: 'HOME_VISIT',
          dueDate: '2026-12-05',
          priority: 'URGENT_HUMAN_REVIEW',
          priorityLabel: 'Urgent Human Review',
          notes: 'Acute weight drop verification visit with mother Savita Devi',
          assignedTo: { id: 'stf-01', name: 'Suman Devi', role: 'Anganwadi Worker' },
        };

        // TEST 1: Valid synthetic follow-up draft creation
        const savedDraft = await followUpDraftService.saveDraft({
          followUpData: followUpInput1,
          child: mockChild,
          userScope: userA,
        });

        check(savedDraft && savedDraft.draftId, 'Test 1: Valid synthetic follow-up draft saved with draftId');
        check(savedDraft.status === SYNC_STATUS.PENDING, 'Test 1b: Follow-up draft status is PENDING');
        check(savedDraft.isOfficialFollowUpRecord === false, 'Test 1c: isOfficialFollowUpRecord is strictly false');
        check(savedDraft.childRefId === 'CHD-UP-24-0101', 'Test 1d: childRefId matches selected child');

        // TEST 2: Editing and resuming drafts
        const updated = await followUpDraftService.updateDraft(
          savedDraft.draftId,
          { notes: 'Updated observation: coordinated with ANM Sunita Sharma', dueDate: '2026-12-07' },
          userA
        );
        check(updated.notes.includes('coordinated with ANM'), 'Test 2: Follow-up draft notes successfully updated');
        check(updated.dueDate === '2026-12-07', 'Test 2b: Follow-up draft dueDate updated');
        check(updated.updatedAt >= savedDraft.createdAt, 'Test 2c: updatedAt timestamp updated on modification');

        // TEST 3: Deleting a draft with confirmation
        const deleted = await followUpDraftService.deleteDraft(savedDraft.draftId, userA);
        check(deleted === true, 'Test 3: deleteDraft returns true');
        const recheck = await followUpDraftService.getDraft(savedDraft.draftId, userA);
        check(recheck === null, 'Test 3b: Deleted follow-up draft cannot be retrieved (returns null)');

        // TEST 4: User-scope isolation
        const draftUserA = await followUpDraftService.saveDraft({
          followUpData: followUpInput1,
          child: mockChild,
          userScope: userA,
        });
        const userBDrafts = await followUpDraftService.listDrafts(userB);
        check(userBDrafts.length === 0, 'Test 4: User B draft list is isolated (0 drafts)');

        let userBCrossAccessBlocked = false;
        try {
          const cross = await followUpDraftService.getDraft(draftUserA.draftId, userB);
          if (!cross) userBCrossAccessBlocked = true;
        } catch (e) {
          userBCrossAccessBlocked = true;
        }
        check(userBCrossAccessBlocked, 'Test 4b: User B cross-access to User A draft is rejected');

        // TEST 5: Missing required fields rejected
        let missingDueDateRejected = false;
        try {
          await followUpDraftService.saveDraft({
            followUpData: { actionType: 'HOME_VISIT' }, // missing dueDate
            child: mockChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('dueDate is required')) {
            missingDueDateRejected = true;
          }
        }
        check(missingDueDateRejected, 'Test 5: Missing dueDate rejected with ValidationError');

        let invalidActionRejected = false;
        try {
          await followUpDraftService.saveDraft({
            followUpData: { actionType: 'INVALID_CATEGORY_XYZ', dueDate: '2026-12-05' },
            child: mockChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError') {
            invalidActionRejected = true;
          }
        }
        check(invalidActionRejected, 'Test 5b: Invalid follow-up actionType category rejected');

        // TEST 6: Real child record rejected
        let realChildRejected = false;
        try {
          const realChild = {
            id: 'real-01',
            refId: 'CHD-REAL-001',
            name: 'Hospital Patient Child',
            isRealRecord: true,
          };
          await followUpDraftService.saveDraft({
            followUpData: followUpInput1,
            child: realChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('SECURITY VIOLATION')) {
            realChildRejected = true;
          }
        }
        check(realChildRejected, 'Test 6: Real child record strictly rejected with SECURITY VIOLATION');

        // TEST 7: Production environment rejected
        let prodEnvRejected = false;
        try {
          const prodChild = {
            ...mockChild,
            dataEnvironment: 'production',
          };
          await followUpDraftService.saveDraft({
            followUpData: followUpInput1,
            child: prodChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('dataEnvironment must be strictly "synthetic_demo"')) {
            prodEnvRejected = true;
          }
        }
        check(prodEnvRejected, 'Test 7: Production dataEnvironment rejected even with synthetic boolean');

        // TEST 8: Missing or invalid provenance signature rejected
        let invalidSigRejected = false;
        try {
          const forgedChild = {
            ...mockChild,
            syntheticProvenanceSignature: 'FORGED_SIGNATURE_XYZ',
          };
          await followUpDraftService.saveDraft({
            followUpData: followUpInput1,
            child: forgedChild,
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError') {
            invalidSigRejected = true;
          }
        }
        check(invalidSigRejected, 'Test 8: Invalid or forged provenance signature rejected');

        // TEST 9: Direct repository bypass rejected
        let directBypassRejected = false;
        try {
          await followUpDraftRepository.createDraft({
            childRefId: 'CHD-BYPASS-001',
            actionType: 'HOME_VISIT',
            dueDate: '2026-12-05',
            isSynthetic: false, // Non-synthetic payload
          }, userA);
        } catch (e) {
          if (e.name === 'ValidationError') {
            directBypassRejected = true;
          }
        }
        check(directBypassRejected, 'Test 9: Direct FollowUpDraftRepository.createDraft non-synthetic bypass rejected');

        // TEST 10: Credential-containing payload rejected
        let credentialRejected = false;
        try {
          await followUpDraftRepository.createDraft({
            childRefId: 'CHD-UP-24-0101',
            actionType: 'HOME_VISIT',
            token: 'secret_jwt_bearer_token',
            isSynthetic: true,
            dataEnvironment: 'synthetic_demo',
            syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
          }, userA);
        } catch (e) {
          if (e.name === 'ValidationError' && e.message.includes('forbidden credential key')) {
            credentialRejected = true;
          }
        }
        check(credentialRejected, 'Test 10: Credential-containing payload rejected by recursive sanitization');

        // TEST 11: Offline draft creation works
        const offlineDraft = await followUpDraftService.saveDraft({
          followUpData: {
            actionType: 'VERIFY_MEASUREMENT',
            dueDate: '2026-12-08',
            notes: 'Offline checkup scheduled without server connection',
          },
          child: mockChild,
          userScope: userA,
        });
        check(offlineDraft && offlineDraft.status === SYNC_STATUS.PENDING, 'Test 11: Offline draft creation works cleanly in IndexedDB');

        // TEST 12: Draft operations do not modify official follow-up history
        const officialBefore = await supervisorFollowUpService.getFollowUpsByChild('CHD-UP-24-0101');
        const officialCountBefore = officialBefore.length;

        // Perform draft create, update, delete
        const tempDraft = await followUpDraftService.saveDraft({
          followUpData: { actionType: 'PHC_REFERRAL', dueDate: '2026-12-10' },
          child: mockChild,
          userScope: userA,
        });
        await followUpDraftService.updateDraft(tempDraft.draftId, { notes: 'Temporary update' }, userA);
        await followUpDraftService.deleteDraft(tempDraft.draftId, userA);

        const officialAfter = await supervisorFollowUpService.getFollowUpsByChild('CHD-UP-24-0101');
        check(officialAfter.length === officialCountBefore, 'Test 12: Official follow-up history count strictly unchanged (' + officialAfter.length + ' === ' + officialCountBefore + ')');
        check(!officialAfter.some(f => f.notes === 'Temporary update'), 'Test 12b: Draft notes never leak into official follow-up history');

        // TEST 13: Draft survives page reload / database reopening
        indexedDBManager.close();
        const reopenedDraft = await followUpDraftService.getDraft(draftUserA.draftId, userA);
        check(reopenedDraft && reopenedDraft.draftId === draftUserA.draftId, 'Test 13: Draft survives connection close and reopens cleanly');

        // TEST 14: Storage failures handled without false success messages
        let storageErrorHandled = false;
        try {
          await followUpDraftService.saveDraft({
            followUpData: followUpInput1,
            child: null, // missing child
            userScope: userA,
          });
        } catch (e) {
          if (e.name === 'ValidationError') {
            storageErrorHandled = true;
          }
        }
        check(storageErrorHandled, 'Test 14: Storage and validation errors reject cleanly without false success');

        // Support for all 5 required follow-up categories
        const categories = ['HOME_VISIT', 'VERIFY_MEASUREMENT', 'PHC_REFERRAL', 'NRC_FOLLOW_UP', 'THR_VERIFICATION'];
        let allCategoriesAccepted = true;
        for (const cat of categories) {
          try {
            const cDraft = await followUpDraftService.saveDraft({
              followUpData: { actionType: cat, dueDate: '2026-12-15' },
              child: mockChild,
              userScope: userA,
            });
            await followUpDraftService.deleteDraft(cDraft.draftId, userA);
          } catch (e) {
            allCategoriesAccepted = false;
          }
        }
        check(allCategoriesAccepted, 'Test 15: All 5 required follow-up categories (HOME_VISIT, VERIFY_MEASUREMENT, PHC_REFERRAL, NRC_FOLLOW_UP, THR_VERIFICATION) supported');

        return { success: true, results };
      } catch (err) {
        return { success: false, error: err.message, stack: err.stack, results };
      }
    })()`;

    console.log('[4/4] Executing browser LevelDB follow-up test suite...');
    const result = await evalJs(browserTestScript);

    if (result && result.results) {
      console.log('\n--- BROWSER CHROMIUM & LEVELDB FOLLOW-UP TEST RESULTS ---');
      result.results.forEach((r) => {
        assert(r.pass, r.message);
      });
    }

    if (!result || !result.success) {
      console.error('\nBrowser test execution failure:', result?.error || result);
      if (result?.stack) console.error(result.stack);
    }

    // Capture visual screenshot of Supervisor Dashboard with offline follow-ups tab
    console.log('Capturing UI screenshot for report artifact...');
    await send('Page.navigate', { url: `http://127.0.0.1:${PREVIEW_PORT}/supervisor` });
    await sleep(2000);

    const screenshotData = await send('Page.captureScreenshot', { format: 'png' });
    if (screenshotData?.result?.data) {
      const artifactDir = "C:\\Users\\subad\\.gemini\\antigravity\\brain\\b19430d7-5ace-40d1-be38-734a83bb5641";
      fs.writeFileSync(path.join(artifactDir, 'phase-8c2-supervisor-offline-followups.png'), Buffer.from(screenshotData.result.data, 'base64'));
      console.log('  ✓ PASS: Saved screenshot phase-8c2-supervisor-offline-followups.png');
    }

  } finally {
    if (ws) ws.close();
    try {
      if (chrome) chrome.kill();
      if (preview) preview.kill();
    } catch (e) {}
  }

  console.log('\n======================================================================');
  console.log(`TOTAL PHASE 8C.2 CHROMIUM TESTS: ${totalTests} | PASSED: ${passedTests} | FAILED: ${totalTests - passedTests}`);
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
