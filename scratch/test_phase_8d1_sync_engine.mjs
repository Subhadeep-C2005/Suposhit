/**
 * SUPOSHIT – Phase 8D.1: Synchronization Engine Foundation Test Suite
 *
 * Runs browser-context and integration tests using Headless Chrome & real IndexedDB/LevelDB.
 *
 * 15 Required Scenarios:
 * 1.  Measurement batch preparation & wire sanitization (no synthetic markers, no credentials).
 * 2.  Follow-up batch preparation & wire sanitization.
 * 3.  Session validation failure (aborts without touching drafts).
 * 4.  Offline synchronization prevention (aborts safely when offline).
 * 5.  Successful mock response (PENDING -> IN_FLIGHT -> SYNCED).
 * 6.  Partial batch success (207 Multi-Status handling).
 * 7.  Conflict handling (status: CONFLICT, resolution payload stored).
 * 8.  Validation failure handling (server validation failure sets NEEDS_REVIEW/FAILED).
 * 9.  Retryable network failure (reverts IN_FLIGHT -> PENDING).
 * 10. Exponential backoff calculation & retry attempt tracking.
 * 11. Duplicate submission prevention (isSyncing mutex / atomic transition).
 * 12. User-scope isolation (User A cannot sync User B's drafts).
 * 13. Credential exclusion (payloads validated free of tokens/passwords).
 * 14. Draft preservation after failed requests (zero records deleted on failure).
 * 15. No false server-success indicators (isMock: true verified, honest labeling).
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
console.log('SUPOSHIT – PHASE 8D.1: SYNCHRONIZATION ENGINE FOUNDATION TESTS');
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

  const chromeProc = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${chromeUserDataDir}`,
      '--no-sandbox',
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1280,800',
      `http://127.0.0.1:${PREVIEW_PORT}/offline-drafts`,
    ]
  );

  let ws;
  let reqId = 1;
  const pendingRequests = new Map();

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const id = reqId++;
      pendingRequests.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evalJs(expr) {
    const res = await send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.result?.exceptionDetails) {
      console.error('Browser eval error:', res.result.exceptionDetails);
      return { error: res.result.exceptionDetails };
    }
    return res.result?.result?.value;
  }

  try {
    let list = null;
    for (let attempt = 1; attempt <= 20; attempt++) {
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
    await sleep(2000);

    // Read and inline source dependencies
    const contractsCode = prepareForBrowserInlining(fs.readFileSync('src/offline/contracts.js', 'utf8'));
    const managerCode = prepareForBrowserInlining(fs.readFileSync('src/offline/indexedDBManager.js', 'utf8'));
    const queueRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/syncQueueRepository.js', 'utf8'));
    const measurementRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/measurementDraftRepository.js', 'utf8'));
    const followUpRepoCode = prepareForBrowserInlining(fs.readFileSync('src/offline/followUpDraftRepository.js', 'utf8'));
    const measurementValidationCode = prepareForBrowserInlining(fs.readFileSync('src/utils/measurementValidation.js', 'utf8'));
    const measurementDraftServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/measurementDraftService.js', 'utf8'));
    const followUpDraftServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/followUpDraftService.js', 'utf8'));
    const networkStatusCode = prepareForBrowserInlining(fs.readFileSync('src/services/networkStatusService.js', 'utf8'));
    const syncApiAdapterCode = prepareForBrowserInlining(fs.readFileSync('src/services/syncApiAdapter.js', 'utf8'));
    const syncEngineServiceCode = prepareForBrowserInlining(fs.readFileSync('src/services/syncEngineService.js', 'utf8'));

    console.log('[3/5] Inlining Phase 8D.1 Sync Engine modules into browser context...');

    const browserTestScript = `(async () => {
      const results = [];

      try {
        const ApiError = class extends Error {
          constructor(message, status = 500, data = null) {
            super(message);
            this.status = status;
            this.data = data;
          }
        };
        const apiClient = {
          post: async () => ({ success: true })
        };

        ${contractsCode}
        ${managerCode}
        ${queueRepoCode}
        ${measurementRepoCode}
        ${followUpRepoCode}
        ${measurementValidationCode}
        ${measurementDraftServiceCode}
        ${followUpDraftServiceCode}
        ${networkStatusCode}
        ${syncApiAdapterCode}
        ${syncEngineServiceCode}

        // Initialize managers and services
        const manager = new IndexedDBManager({
          dbName: 'SUPOSHIT_OFFLINE_DB_TEST_8D1_' + Date.now(),
          version: 1,
        });

        const mRepo = new MeasurementDraftRepository({ dbManager: manager });
        const fRepo = new FollowUpDraftRepository({ dbManager: manager });
        const qRepo = new SyncQueueRepository({ dbManager: manager });
        const mService = new MeasurementDraftService(mRepo);
        const fService = new FollowUpDraftService(fRepo);

        const mockAdapter = new MockSyncApiAdapter();
        const syncEngine = new SyncEngineService({
          adapter: mockAdapter,
          measurementService: mService,
          followUpService: fService,
          queueRepository: qRepo,
        });

        const userA = { userId: 'usr_frontline_user_a', role: 'SUPERVISOR' };
        const userB = { userId: 'usr_frontline_user_b', role: 'supervisor' };

        // Synthetic child fixtures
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

        // Create sample drafts
        const validQualityResult = { status: 'VALID', errors: [], warnings: [], summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 } };

        const mDraft1 = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 10.4,
            heightCm: 81.2,
            method: 'standing_height',
            notes: 'Test measurement draft 1',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        const fDraft1 = await fService.saveDraft({
          followUpData: {
            actionType: 'HOME_VISIT',
            dueDate: '2026-12-05',
            priority: 'FOLLOW_UP_ATTENTION',
            notes: 'Test follow-up draft 1',
          },
          child: syntheticChild1,
          userScope: userA,
        });

        // -------------------------------------------------------------
        // SCENARIO 1: Measurement batch preparation & wire sanitization
        // -------------------------------------------------------------
        const mWirePayload = syncEngine.sanitizeMeasurementForWire(mDraft1);
        const mHasSynthetic = 'isSynthetic' in mWirePayload || 'dataEnvironment' in mWirePayload || 'syntheticProvenanceSignature' in mWirePayload;
        const mHasCredentials = 'password' in mWirePayload || 'token' in mWirePayload || 'jwt' in mWirePayload;
        const mHasRequiredFields = mWirePayload.clientDraftId === mDraft1.draftId &&
                                   mWirePayload.childRefId === 'CHD-UP-24-0101' &&
                                   mWirePayload.weightKg === 10.4 &&
                                   mWirePayload.heightCm === 81.2 &&
                                   typeof mWirePayload.idempotencyKey === 'string';

        results.push({
          test: 1,
          desc: 'Measurement batch preparation & wire sanitization (no synthetic markers, no credentials)',
          pass: !mHasSynthetic && !mHasCredentials && mHasRequiredFields,
          details: { mHasSynthetic, mHasCredentials, mHasRequiredFields, keys: Object.keys(mWirePayload) },
        });

        // -------------------------------------------------------------
        // SCENARIO 2: Follow-up batch preparation & wire sanitization
        // -------------------------------------------------------------
        const fWirePayload = syncEngine.sanitizeFollowUpForWire(fDraft1);
        const fHasSynthetic = 'isSynthetic' in fWirePayload || 'dataEnvironment' in fWirePayload || 'syntheticProvenanceSignature' in fWirePayload;
        const fHasCredentials = 'password' in fWirePayload || 'token' in fWirePayload || 'jwt' in fWirePayload;
        const fHasRequiredFields = fWirePayload.clientDraftId === fDraft1.draftId &&
                                   fWirePayload.childRefId === 'CHD-UP-24-0101' &&
                                   fWirePayload.actionType === 'HOME_VISIT' &&
                                   fWirePayload.dueDate === '2026-12-05' &&
                                   typeof fWirePayload.idempotencyKey === 'string';

        results.push({
          test: 2,
          desc: 'Follow-up batch preparation & wire sanitization (sanitized wire payload)',
          pass: !fHasSynthetic && !fHasCredentials && fHasRequiredFields,
          details: { fHasSynthetic, fHasCredentials, fHasRequiredFields, keys: Object.keys(fWirePayload) },
        });

        // -------------------------------------------------------------
        // SCENARIO 3: Session validation failure (aborts without touching drafts)
        // -------------------------------------------------------------
        mockAdapter.setSimulateSessionExpired(true);

        const authFailResult = await syncEngine.syncAll(userA);
        const mDraftAfterAuthFail = await mService.getDraft(mDraft1.draftId, userA);
        const fDraftAfterAuthFail = await fService.getDraft(fDraft1.draftId, userA);

        results.push({
          test: 3,
          desc: 'Session validation failure aborts sync safely without touching drafts',
          pass: authFailResult.success === false &&
                authFailResult.reason === 'SESSION_EXPIRED' &&
                mDraftAfterAuthFail.status === SYNC_STATUS.PENDING &&
                fDraftAfterAuthFail.status === SYNC_STATUS.PENDING,
          details: { authFailResult, mStatus: mDraftAfterAuthFail.status, fStatus: fDraftAfterAuthFail.status },
        });

        // Restore valid session override
        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 4: Offline synchronization prevention
        // -------------------------------------------------------------
        const fakeOfflineSyncEngine = new SyncEngineService({
          adapter: mockAdapter,
          measurementService: mService,
          followUpService: fService,
          networkService: { getState: () => ({ isOffline: true }) },
        });

        const offlineResult = await fakeOfflineSyncEngine.syncAll(userA);
        const mDraftAfterOffline = await mService.getDraft(mDraft1.draftId, userA);

        results.push({
          test: 4,
          desc: 'Offline synchronization prevention (aborts safely when offline)',
          pass: offlineResult.success === false &&
                offlineResult.reason === 'OFFLINE' &&
                mDraftAfterOffline.status === SYNC_STATUS.PENDING,
          details: { offlineResult, status: mDraftAfterOffline.status },
        });

        // -------------------------------------------------------------
        // SCENARIO 5: Successful mock response (PENDING -> IN_FLIGHT -> SYNCED)
        // -------------------------------------------------------------
        const syncSuccessResult = await syncEngine.syncAll(userA);
        const mDraftSynced = await mService.getDraft(mDraft1.draftId, userA);
        const fDraftSynced = await fService.getDraft(fDraft1.draftId, userA);

        results.push({
          test: 5,
          desc: 'Successful mock response transitions drafts to SYNCED with official IDs',
          pass: syncSuccessResult.success === true &&
                syncSuccessResult.summary.committed === 2 &&
                mDraftSynced.status === SYNC_STATUS.SYNCED &&
                typeof mDraftSynced.officialRecordId === 'string' &&
                fDraftSynced.status === SYNC_STATUS.SYNCED &&
                typeof fDraftSynced.officialTaskId === 'string',
          details: {
            committed: syncSuccessResult.summary?.committed,
            mStatus: mDraftSynced.status,
            mOfficialId: mDraftSynced.officialRecordId,
            fStatus: fDraftSynced.status,
            fOfficialId: fDraftSynced.officialTaskId,
          },
        });

        // -------------------------------------------------------------
        // SCENARIO 6: Partial batch success (207 Multi-Status handling)
        // -------------------------------------------------------------
        // Create 2 new drafts: one will succeed, one will error
        const mDraft2 = await mService.saveDraft({
          formData: { measurementDate: '2026-11-29', weightKg: 11.0, heightCm: 84.0, method: 'standing_height' },
          child: syntheticChild2,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        const mDraft3 = await mService.saveDraft({
          formData: { measurementDate: '2026-11-30', weightKg: 12.0, heightCm: 86.0, method: 'standing_height' },
          child: syntheticChild2,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        mockAdapter.setSimulateValidationError(mDraft3.draftId, ['Weight exceeds plausible biological threshold']);

        const partialSyncRes = await syncEngine.syncAll(userA);
        const mDraft2After = await mService.getDraft(mDraft2.draftId, userA);
        const mDraft3After = await mService.getDraft(mDraft3.draftId, userA);

        results.push({
          test: 6,
          desc: 'Partial batch success (207 Multi-Status handles mixed individual outcomes)',
          pass: partialSyncRes.summary.committed === 1 &&
                partialSyncRes.summary.failed === 1 &&
                mDraft2After.status === SYNC_STATUS.SYNCED &&
                (mDraft3After.status === 'NEEDS_REVIEW' || mDraft3After.status === SYNC_STATUS.FAILED),
          details: {
            committed: partialSyncRes.summary.committed,
            failed: partialSyncRes.summary.failed,
            m2Status: mDraft2After.status,
            m3Status: mDraft3After.status,
          },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 7: Conflict handling (status: CONFLICT, resolution payload stored)
        // -------------------------------------------------------------
        const mDraftConflict = await mService.saveDraft({
          formData: { measurementDate: '2026-11-25', weightKg: 9.8, heightCm: 79.5, method: 'recumbent_length' },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        mockAdapter.setSimulateConflict(mDraftConflict.draftId, {
          code: 'CONCURRENT_UPDATE_CONFLICT',
          message: 'A newer official measurement was committed for this child on the same date.',
          serverRecord: { serverVersion: 3 },
        });

        const conflictSyncRes = await syncEngine.syncAll(userA);
        const mDraftConflictAfter = await mService.getDraft(mDraftConflict.draftId, userA);

        results.push({
          test: 7,
          desc: 'Conflict handling (status: CONFLICT, conflict details stored, draft preserved)',
          pass: conflictSyncRes.summary.conflicted === 1 &&
                mDraftConflictAfter.status === SYNC_STATUS.CONFLICT &&
                mDraftConflictAfter.conflictData !== null &&
                mDraftConflictAfter.conflictData?.code === 'CONCURRENT_UPDATE_CONFLICT',
          details: {
            conflicted: conflictSyncRes.summary.conflicted,
            status: mDraftConflictAfter.status,
            conflictData: mDraftConflictAfter.conflictData,
          },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 8: Validation failure handling
        // -------------------------------------------------------------
        const fDraftValidation = await fService.saveDraft({
          followUpData: { actionType: 'HOME_VISIT', dueDate: '2026-12-10', priority: 'REVIEW_RECOMMENDED' },
          child: syntheticChild2,
          userScope: userA,
        });

        mockAdapter.setSimulateValidationError(fDraftValidation.draftId, ['Assigned staff is inactive or transferred.']);

        const valFailRes = await syncEngine.syncAll(userA);
        const fDraftValAfter = await fService.getDraft(fDraftValidation.draftId, userA);

        results.push({
          test: 8,
          desc: 'Validation failure handling (server validation failure sets NEEDS_REVIEW/FAILED)',
          pass: valFailRes.summary.failed === 1 &&
                (fDraftValAfter.status === 'NEEDS_REVIEW' || fDraftValAfter.status === SYNC_STATUS.FAILED) &&
                (fDraftValAfter.syncError?.includes('Assigned staff is inactive') || fDraftValAfter.syncNotice?.includes('Assigned staff is inactive')),
          details: {
            failed: valFailRes.summary.failed,
            status: fDraftValAfter.status,
            syncError: fDraftValAfter.syncError,
            syncNotice: fDraftValAfter.syncNotice,
          },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 9: Retryable network failure (reverts IN_FLIGHT -> PENDING)
        // -------------------------------------------------------------
        const mDraftNetworkFail = await mService.saveDraft({
          formData: { measurementDate: '2026-11-27', weightKg: 10.1, heightCm: 80.5, method: 'standing_height' },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        mockAdapter.setSimulateRetryableError(true);

        const netFailRes = await syncEngine.syncAll(userA);
        const mDraftNetAfter = await mService.getDraft(mDraftNetworkFail.draftId, userA);

        results.push({
          test: 9,
          desc: 'Retryable network failure safely reverts IN_FLIGHT to PENDING without deleting drafts',
          pass: netFailRes.success === false &&
                mDraftNetAfter.status === SYNC_STATUS.PENDING &&
                mDraftNetAfter.retryCount >= 1,
          details: {
            netFailRes,
            status: mDraftNetAfter.status,
            retryCount: mDraftNetAfter.retryCount,
          },
        });

        mockAdapter.setSimulateRetryableError(false);

        // -------------------------------------------------------------
        // SCENARIO 10: Exponential backoff calculation & retry attempt tracking
        // -------------------------------------------------------------
        const testPolicy = { initialDelayMs: 1000, maxDelayMs: 30000, backoffFactor: 2, useJitter: false };
        const delay1 = calculateBackoffDelay(1, testPolicy);
        const delay2 = calculateBackoffDelay(2, testPolicy);
        const delay3 = calculateBackoffDelay(3, testPolicy);
        const delay4 = calculateBackoffDelay(4, testPolicy);

        results.push({
          test: 10,
          desc: 'Exponential backoff calculation & retry attempt tracking (delays increase exponentially)',
          pass: delay1 === 1000 &&
                delay2 === 2000 &&
                delay3 === 4000 &&
                delay4 === 8000,
          details: { delay1, delay2, delay3, delay4 },
        });

        // -------------------------------------------------------------
        // SCENARIO 11: Duplicate submission prevention (isSyncing mutex)
        // -------------------------------------------------------------
        syncEngine.isSyncing = true;
        const dupAttemptRes = await syncEngine.syncAll(userA);
        syncEngine.isSyncing = false;

        results.push({
          test: 11,
          desc: 'Duplicate submission prevention (isSyncing mutex blocks concurrent requests)',
          pass: dupAttemptRes.inProgress === true &&
                dupAttemptRes.message.includes('already in progress'),
          details: { dupAttemptRes },
        });

        // -------------------------------------------------------------
        // SCENARIO 12: User-scope isolation
        // -------------------------------------------------------------
        // User B creates a draft
        const userBDraft = await mService.saveDraft({
          formData: { measurementDate: '2026-11-26', weightKg: 10.8, heightCm: 82.0, method: 'standing_height' },
          child: syntheticChild2,
          userScope: userB,
          qualityResult: validQualityResult,
        });

        // User A syncs all drafts
        await syncEngine.syncAll(userA);

        // Verify User B's draft was untouched and remains PENDING
        const userBDraftAfterSyncA = await mService.getDraft(userBDraft.draftId, userB);

        results.push({
          test: 12,
          desc: 'User-scope isolation (User A sync never processes or alters User B drafts)',
          pass: userBDraftAfterSyncA.status === SYNC_STATUS.PENDING &&
                userBDraftAfterSyncA.userId === userB.userId,
          details: { userBStatus: userBDraftAfterSyncA.status, userId: userBDraftAfterSyncA.userId },
        });

        // -------------------------------------------------------------
        // SCENARIO 13: Credential exclusion
        // -------------------------------------------------------------
        const allPayloadsSanitized = [mWirePayload, fWirePayload].every((p) => {
          const str = JSON.stringify(p).toLowerCase();
          return !str.includes('bearer') && !str.includes('password') && !str.includes('jwt') && !str.includes('authheader');
        });

        results.push({
          test: 13,
          desc: 'Credential exclusion (wire payloads verified free of tokens, headers, and secrets)',
          pass: allPayloadsSanitized === true,
          details: { allPayloadsSanitized },
        });

        // -------------------------------------------------------------
        // SCENARIO 14: Draft preservation after failed requests
        // -------------------------------------------------------------
        const allUserADraftsBefore = await mService.listDrafts(userA);
        const countBefore = allUserADraftsBefore.length;

        // Force an aborted sync
        mockAdapter.setSimulateNetworkOutage(true);
        await syncEngine.syncAll(userA);
        mockAdapter.setSimulateNetworkOutage(false);

        const allUserADraftsAfter = await mService.listDrafts(userA);
        const countAfter = allUserADraftsAfter.length;

        results.push({
          test: 14,
          desc: 'Draft preservation after failed requests (zero records deleted on failure)',
          pass: countBefore === countAfter && countBefore > 0,
          details: { countBefore, countAfter },
        });

        // -------------------------------------------------------------
        // SCENARIO 15: No false server-success indicators (honest labeling)
        // -------------------------------------------------------------
        const mDraftSyncedFinal = await mService.getDraft(mDraft1.draftId, userA);
        const syncNoticeCheck = mDraftSyncedFinal?.syncNotice || '';
        const adapterIsMock = typeof mockAdapter.isMock === 'function' ? mockAdapter.isMock() : Boolean(mockAdapter.isMock);

        results.push({
          test: 15,
          desc: 'No false server-success indicators (honest labeling: isMock=true, simulation notices)',
          pass: adapterIsMock === true &&
                syncNoticeCheck.includes('Mock Simulation Synchronized'),
          details: { adapterIsMock, syncNoticeCheck },
        });

        await manager.close();
        return results;
      } catch (err) {
        return { error: err.message, stack: err.stack };
      }
    })();`;

    console.log('[4/5] Executing Phase 8D.1 browser evaluation...');
    const testResults = await evalJs(browserTestScript);

    if (testResults?.error) {
      console.error('Fatal in-browser execution error:', testResults.error, testResults.stack);
      process.exitCode = 1;
    } else if (Array.isArray(testResults)) {
      console.log('\n--- In-Browser Test Results (15/15 Scenarios) ---');
      for (const t of testResults) {
        assert(t.pass, `${t.test}. ${t.desc}`);
        if (!t.pass) {
          console.error('   Details:', JSON.stringify(t.details));
        }
      }
    }

    // Capture screenshots of the Unified Offline Drafts UI with Sync Engine
    console.log('\n[5/5] Capturing UI screenshots (Desktop and Mobile)...');

    // 1. Desktop Screenshot (1280x800)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: `http://127.0.0.1:${PREVIEW_PORT}/offline-drafts` });
    await sleep(2500);

    const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    if (desktopScreenshot.result?.data) {
      const desktopPath = path.join(ARTIFACT_DIR, 'phase-8d1-sync-engine-desktop.png');
      fs.writeFileSync(desktopPath, Buffer.from(desktopScreenshot.result.data, 'base64'));
      console.log('  ✓ Saved desktop screenshot:', desktopPath);
    }

    // 2. Mobile Screenshot (390x844 - iPhone 12/13/14 size)
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(1500);

    const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    if (mobileScreenshot.result?.data) {
      const mobilePath = path.join(ARTIFACT_DIR, 'phase-8d1-sync-engine-mobile.png');
      fs.writeFileSync(mobilePath, Buffer.from(mobileScreenshot.result.data, 'base64'));
      console.log('  ✓ Saved mobile screenshot:', mobilePath);
    }

  } catch (err) {
    console.error('Test suite runner failed:', err);
    process.exitCode = 1;
  } finally {
    if (ws) {
      try { ws.close(); } catch (e) {}
    }
    try { chromeProc.kill(); } catch (e) {}
    try { preview.kill(); } catch (e) {}
  }

  console.log('\n======================================================================');
  console.log(`TEST SUMMARY: ${passedTests} / ${totalTests} passed`);
  console.log('======================================================================\n');

  if (passedTests !== totalTests || totalTests < 15) {
    process.exitCode = 1;
  }
}

main();
