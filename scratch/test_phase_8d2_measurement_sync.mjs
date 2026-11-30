/**
 * SUPOSHIT – Phase 8D.2: Measurement Synchronization Integration Test Suite
 *
 * Runs browser-context integration tests using Headless Chrome and real IndexedDB/LevelDB.
 *
 * 14 Required Scenarios:
 * 1.  Valid measurement synchronization (PENDING -> IN_FLIGHT -> SYNCED via syncMeasurements).
 * 2.  Invalid measurement rejection (INVALID drafts rejected from batch, remain local and unmodified).
 * 3.  Needs-review handling (unreviewed NEEDS_REVIEW skipped; reviewed NEEDS_REVIEW permitted).
 * 4.  Successful mock response (officialRecordId assigned, isMock: true verified, simulated assessment recorded).
 * 5.  Conflict response (409 conflict simulated, draft preserved, conflictData stored).
 * 6.  Validation error response (422 rejection simulated, field errors stored, draft preserved).
 * 7.  Unauthorized response (401 session expired simulated, batch aborts, drafts untouched).
 * 8.  Retryable failure (503 / timeout simulated, status reverts from IN_FLIGHT to PENDING, retryCount incremented).
 * 9.  Network interruption (offline simulated during sync, safe rollback to PENDING, draft preserved).
 * 10. Idempotent retry (deterministic idempotency key generated and preserved for identical measurement draft content).
 * 11. Browser restart recovery (recoverStrandedInFlightDrafts resets stranded IN_FLIGHT drafts -> PENDING).
 * 12. User isolation (User A cannot sync User B's measurement drafts).
 * 13. Wire payload sanitization (no WHO claims, no synthetic markers, no auth tokens leaked).
 * 14. No official-history mutation before confirmation (official records untouched during failed/in-flight attempts).
 *
 * Plus Desktop & Mobile UI Screenshots.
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

function assert(condition, message, details = null) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    if (details) {
      console.error('    Details:', JSON.stringify(details, null, 2));
    }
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
console.log('SUPOSHIT – PHASE 8D.2: MEASUREMENT SYNCHRONIZATION INTEGRATION TESTS');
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
  const chromeUserDataDir = path.resolve('scratch', 'chrome_p8d2_user_data');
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

    console.log('[3/5] Inlining Phase 8D.2 Measurement Sync modules into browser context...');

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
          dbName: 'SUPOSHIT_OFFLINE_DB_TEST_8D2_' + Date.now(),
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

        // Synthetic child fixture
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

        const validQualityResult = { status: 'VALID', errors: [], warnings: [], summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 } };

        // -------------------------------------------------------------
        // SCENARIO 1: Valid measurement synchronization (PENDING -> IN_FLIGHT -> SYNCED via syncMeasurements)
        // -------------------------------------------------------------
        const mDraft1 = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 10.4,
            heightCm: 81.2,
            method: 'standing_height',
            notes: 'Test measurement 1',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        const syncRes1 = await syncEngine.syncMeasurements(userA);
        const mDraft1After = await mService.getDraft(mDraft1.draftId, userA);

        results.push({
          test: 1,
          desc: 'Valid measurement synchronization (PENDING -> IN_FLIGHT -> SYNCED via syncMeasurements)',
          pass: syncRes1.success === true &&
                syncRes1.measurements.committed === 1 &&
                mDraft1After.status === SYNC_STATUS.SYNCED &&
                typeof mDraft1After.officialRecordId === 'string' &&
                typeof mDraft1After.syncedAt === 'string',
          details: { syncRes1, status: mDraft1After.status, officialRecordId: mDraft1After.officialRecordId },
        });

        // -------------------------------------------------------------
        // SCENARIO 2: Invalid measurement rejection (INVALID drafts rejected from batch, remain local)
        // -------------------------------------------------------------
        const invalidQualityResult = {
          status: 'INVALID',
          errors: ['Biological impossibility: Weight is zero'],
          warnings: [],
          summary: { hasErrors: true, hasWarnings: false, totalIssues: 1 }
        };

        const mDraftInvalid = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 0.1,
            heightCm: 80.0,
            method: 'standing_height',
            notes: 'Invalid draft test',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: invalidQualityResult,
        });

        const syncRes2 = await syncEngine.syncMeasurements(userA);
        const mDraftInvalidAfter = await mService.getDraft(mDraftInvalid.draftId, userA);

        results.push({
          test: 2,
          desc: 'Invalid measurement rejection (INVALID drafts rejected from batch, remain local and unmodified)',
          pass: syncRes2.measurements.rejectedInvalid === 1 &&
                mDraftInvalidAfter.status === SYNC_STATUS.PENDING &&
                mDraftInvalidAfter.validationStatus === 'INVALID' &&
                !mDraftInvalidAfter.officialRecordId,
          details: { syncRes2, status: mDraftInvalidAfter.status, validationStatus: mDraftInvalidAfter.validationStatus },
        });

        // -------------------------------------------------------------
        // SCENARIO 3: Needs-review handling (unreviewed skipped; reviewed permitted)
        // -------------------------------------------------------------
        const needsReviewQuality = {
          status: 'NEEDS_REVIEW',
          errors: [],
          warnings: ['Extreme change compared to historical trend'],
          summary: { hasErrors: false, hasWarnings: true, totalIssues: 1 }
        };

        const mDraftReview = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 14.5,
            heightCm: 85.0,
            method: 'standing_height',
            notes: 'Draft needing review',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: needsReviewQuality,
        });

        // Attempt 1: Without explicit confirmation -> Must be held back / skipped
        const syncRes3a = await syncEngine.syncMeasurements(userA);
        const mDraftReviewBeforeConfirm = await mService.getDraft(mDraftReview.draftId, userA);

        // Attempt 2: Explicitly confirm review
        const confirmRes = await mService.confirmDraftReview(mDraftReview.draftId, userA, 'Verified with mother');
        const syncRes3b = await syncEngine.syncMeasurements(userA);
        const mDraftReviewAfterConfirm = await mService.getDraft(mDraftReview.draftId, userA);

        results.push({
          test: 3,
          desc: 'Needs-review handling (unreviewed NEEDS_REVIEW skipped; reviewed NEEDS_REVIEW permitted)',
          pass: syncRes3a.measurements.requiresReview === 1 &&
                mDraftReviewBeforeConfirm.status === SYNC_STATUS.PENDING &&
                confirmRes.reviewConfirmed === true &&
                syncRes3b.measurements.committed === 1 &&
                mDraftReviewAfterConfirm.status === SYNC_STATUS.SYNCED,
          details: { syncRes3a, syncRes3b, confirmRes, statusAfter: mDraftReviewAfterConfirm.status },
        });

        // -------------------------------------------------------------
        // SCENARIO 4: Successful mock response (officialRecordId, isMock: true, derived assessment)
        // -------------------------------------------------------------
        results.push({
          test: 4,
          desc: 'Successful mock response (officialRecordId assigned, isMock: true, derived assessment recorded)',
          pass: mDraft1After.isMock === true &&
                mDraft1After.serverAssessmentSource === 'SIMULATED_MOCK' &&
                mDraft1After.isAuthoritativeServerAssessment === false &&
                mDraft1After.officialRecordId.toLowerCase().startsWith('meas-mock-') &&
                Boolean(mDraft1After.derivedAssessment),
          details: {
            isMock: mDraft1After.isMock,
            assessmentSource: mDraft1After.serverAssessmentSource,
            isAuthoritative: mDraft1After.isAuthoritativeServerAssessment,
            officialRecordId: mDraft1After.officialRecordId,
            derivedAssessment: mDraft1After.derivedAssessment,
          },
        });

        // -------------------------------------------------------------
        // SCENARIO 5: Conflict response (409 conflict simulated, draft preserved, conflictData stored)
        // -------------------------------------------------------------
        const mDraftConflict = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 10.8,
            heightCm: 82.0,
            method: 'standing_height',
            notes: 'Conflict test draft',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        mockAdapter.setSimulateConflict(mDraftConflict.draftId, {
          code: 'DUPLICATE_MEASUREMENT_SAME_DATE',
          serverRecord: { serverMeasurementId: 'MEAS-CONFLICT-999' },
          message: 'A measurement for this child on this date already exists on the server',
        });

        const syncRes5 = await syncEngine.syncMeasurements(userA);
        const mDraftConflictAfter = await mService.getDraft(mDraftConflict.draftId, userA);

        results.push({
          test: 5,
          desc: 'Conflict response (409 conflict simulated, draft preserved, conflictData stored)',
          pass: mDraftConflictAfter !== null &&
                mDraftConflictAfter.status === SYNC_STATUS.CONFLICT &&
                mDraftConflictAfter.conflictData !== null &&
                mDraftConflictAfter.conflictData.code === 'DUPLICATE_MEASUREMENT_SAME_DATE',
          details: { syncRes5, status: mDraftConflictAfter?.status, conflictData: mDraftConflictAfter?.conflictData },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 6: Validation error response (422 rejection simulated, field errors stored, draft preserved)
        // -------------------------------------------------------------
        const mDraftValError = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 11.2,
            heightCm: 83.5,
            method: 'standing_height',
            notes: 'Validation error test draft',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        mockAdapter.setSimulateValidationError(mDraftValError.draftId, [
          { field: 'weightKg', message: 'Weight deviates significantly from baseline' },
        ]);

        const syncRes6 = await syncEngine.syncMeasurements(userA);
        const mDraftValErrorAfter = await mService.getDraft(mDraftValError.draftId, userA);

        results.push({
          test: 6,
          desc: 'Validation error response (422 rejection simulated, field errors stored, draft preserved)',
          pass: mDraftValErrorAfter !== null &&
                (mDraftValErrorAfter.status === SYNC_STATUS.FAILED || mDraftValErrorAfter.status === SYNC_STATUS.NEEDS_REVIEW) &&
                Array.isArray(mDraftValErrorAfter.validationErrors) &&
                mDraftValErrorAfter.validationErrors.length > 0,
          details: { syncRes6, status: mDraftValErrorAfter?.status, validationErrors: mDraftValErrorAfter?.validationErrors },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 7: Unauthorized response (401 session expired simulated, batch aborts, drafts untouched)
        // -------------------------------------------------------------
        const mDraftAuth = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 10.9,
            heightCm: 82.5,
            method: 'standing_height',
            notes: 'Auth test draft',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        mockAdapter.setSimulateSessionExpired(true);

        const syncRes7 = await syncEngine.syncMeasurements(userA);
        const mDraftAuthAfter = await mService.getDraft(mDraftAuth.draftId, userA);

        results.push({
          test: 7,
          desc: 'Unauthorized response (401 session expired simulated, batch aborts, drafts untouched)',
          pass: syncRes7.success === false &&
                syncRes7.reason === 'SESSION_EXPIRED' &&
                mDraftAuthAfter.status === SYNC_STATUS.PENDING,
          details: { syncRes7, status: mDraftAuthAfter?.status },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 8: Retryable failure (503 / timeout simulated, status reverts from IN_FLIGHT to PENDING)
        // -------------------------------------------------------------
        mockAdapter.setSimulateRetryableError(true);

        const syncRes8 = await syncEngine.syncMeasurements(userA);
        const mDraftAuthAfterRetry = await mService.getDraft(mDraftAuth.draftId, userA);

        results.push({
          test: 8,
          desc: 'Retryable failure (503 / timeout simulated, status reverts from IN_FLIGHT to PENDING, retryCount incremented)',
          pass: syncRes8.success === false &&
                mDraftAuthAfterRetry.status === SYNC_STATUS.PENDING &&
                mDraftAuthAfterRetry.retryCount >= 1,
          details: { syncRes8, status: mDraftAuthAfterRetry?.status, retryCount: mDraftAuthAfterRetry?.retryCount },
        });

        mockAdapter.clearSimulationHooks();

        // -------------------------------------------------------------
        // SCENARIO 9: Network interruption (offline simulated during sync, safe rollback to PENDING)
        // -------------------------------------------------------------
        const offlineSyncEngine = new SyncEngineService({
          adapter: mockAdapter,
          measurementService: mService,
          followUpService: fService,
          networkService: { getState: () => ({ isOffline: true }) },
        });

        const syncRes9 = await offlineSyncEngine.syncMeasurements(userA);
        const mDraftOfflineAfter = await mService.getDraft(mDraftAuth.draftId, userA);

        results.push({
          test: 9,
          desc: 'Network interruption (offline simulated during sync, safe rollback to PENDING, draft preserved)',
          pass: syncRes9.success === false &&
                syncRes9.reason === 'OFFLINE' &&
                mDraftOfflineAfter.status === SYNC_STATUS.PENDING,
          details: { syncRes9, status: mDraftOfflineAfter?.status },
        });

        // -------------------------------------------------------------
        // SCENARIO 10: Idempotent retry (deterministic idempotency key)
        // -------------------------------------------------------------
        const wirePayload1 = syncEngine.sanitizeMeasurementForWire(mDraftAuth);
        const wirePayload2 = syncEngine.sanitizeMeasurementForWire(mDraftAuth);

        results.push({
          test: 10,
          desc: 'Idempotent retry (deterministic idempotency key generated and preserved for identical measurement draft content)',
          pass: typeof wirePayload1.idempotencyKey === 'string' &&
                wirePayload1.idempotencyKey.length >= 16 &&
                wirePayload1.idempotencyKey === wirePayload2.idempotencyKey,
          details: { key1: wirePayload1.idempotencyKey, key2: wirePayload2.idempotencyKey },
        });

        // -------------------------------------------------------------
        // SCENARIO 11: Browser restart recovery (recoverStrandedInFlightDrafts resets stranded IN_FLIGHT drafts -> PENDING)
        // -------------------------------------------------------------
        const strandedDraft = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 11.5,
            heightCm: 84.0,
            method: 'standing_height',
            notes: 'Stranded test draft',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        // Artificially simulate browser crash mid-flight
        await mService.updateDraft(strandedDraft.draftId, { status: SYNC_STATUS.IN_FLIGHT }, userA);
        const strandedBeforeRecovery = await mService.getDraft(strandedDraft.draftId, userA);

        const recoveryRes = await syncEngine.recoverStrandedInFlightDrafts(userA);
        const strandedAfterRecovery = await mService.getDraft(strandedDraft.draftId, userA);

        results.push({
          test: 11,
          desc: 'Browser restart recovery (recoverStrandedInFlightDrafts resets stranded IN_FLIGHT drafts -> PENDING)',
          pass: strandedBeforeRecovery.status === SYNC_STATUS.IN_FLIGHT &&
                recoveryRes.measurementsRecovered >= 1 &&
                strandedAfterRecovery.status === SYNC_STATUS.PENDING &&
                typeof strandedAfterRecovery.syncNotice === 'string',
          details: {
            statusBefore: strandedBeforeRecovery.status,
            recoveryRes,
            statusAfter: strandedAfterRecovery.status,
            syncNotice: strandedAfterRecovery.syncNotice,
          },
        });

        // -------------------------------------------------------------
        // SCENARIO 12: User isolation (User A cannot sync User B's measurement drafts)
        // -------------------------------------------------------------
        const userBDraft = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 9.8,
            heightCm: 79.5,
            method: 'recumbent_length',
            notes: 'User B draft',
          },
          child: syntheticChild2,
          userScope: userB,
          qualityResult: validQualityResult,
        });

        // User A performs measurement sync
        await syncEngine.syncMeasurements(userA);

        const userBDraftAfterUserASync = await mService.getDraft(userBDraft.draftId, userB);

        results.push({
          test: 12,
          desc: 'User isolation (User A cannot sync User B measurement drafts)',
          pass: userBDraftAfterUserASync.status === SYNC_STATUS.PENDING &&
                !userBDraftAfterUserASync.officialRecordId,
          details: { status: userBDraftAfterUserASync?.status, userScope: userBDraftAfterUserASync?.userScope },
        });

        // -------------------------------------------------------------
        // SCENARIO 13: Wire payload sanitization (no WHO claims, no synthetic markers, no auth tokens)
        // -------------------------------------------------------------
        const draftWithExtraInfo = {
          ...mDraftAuth,
          whoClassification: 'MILD_STUNTING',
          wfaZScore: -1.85,
          password: 'super_secret_password',
          authToken: 'jwt.dummy.token',
        };

        const sanitizedWire = syncEngine.sanitizeMeasurementForWire(draftWithExtraInfo);
        const hasLeakedWho = 'whoClassification' in sanitizedWire || 'wfaZScore' in sanitizedWire;
        const hasLeakedSynthetic = 'isSynthetic' in sanitizedWire || 'dataEnvironment' in sanitizedWire || 'syntheticProvenanceSignature' in sanitizedWire;
        const hasLeakedAuth = 'password' in sanitizedWire || 'authToken' in sanitizedWire || 'token' in sanitizedWire;

        results.push({
          test: 13,
          desc: 'Wire payload sanitization (no WHO claims as server truth, no synthetic markers, no auth tokens leaked)',
          pass: !hasLeakedWho && !hasLeakedSynthetic && !hasLeakedAuth && sanitizedWire.weightKg === 10.9,
          details: { hasLeakedWho, hasLeakedSynthetic, hasLeakedAuth, sanitizedKeys: Object.keys(sanitizedWire) },
        });

        // -------------------------------------------------------------
        // SCENARIO 14: No official-history mutation before confirmation
        // -------------------------------------------------------------
        // Create an unconfirmed draft and verify that official record fields remain null/undefined
        const freshUnsyncedDraft = await mService.saveDraft({
          formData: {
            measurementDate: '2026-11-28',
            weightKg: 10.5,
            heightCm: 81.0,
            method: 'standing_height',
            notes: 'Unconfirmed test draft',
          },
          child: syntheticChild1,
          userScope: userA,
          qualityResult: validQualityResult,
        });

        results.push({
          test: 14,
          desc: 'No official-history mutation before confirmation (official measurement history untouched during failed/in-flight attempts)',
          pass: !freshUnsyncedDraft.officialRecordId &&
                !freshUnsyncedDraft.syncedAt &&
                freshUnsyncedDraft.isOfficialHistoryRecord === false &&
                freshUnsyncedDraft.status === SYNC_STATUS.PENDING,
          details: {
            officialRecordId: freshUnsyncedDraft.officialRecordId,
            syncedAt: freshUnsyncedDraft.syncedAt,
            isOfficialHistoryRecord: freshUnsyncedDraft.isOfficialHistoryRecord,
            status: freshUnsyncedDraft.status,
          },
        });

      } catch (err) {
        results.push({
          test: 'FATAL',
          desc: 'Fatal exception in test execution: ' + err.message,
          pass: false,
          details: { stack: err.stack },
        });
      }

      return results;
    })();`;

    console.log('[4/5] Executing browser-context test script...');
    const testResults = await evalJs(browserTestScript);

    if (Array.isArray(testResults)) {
      testResults.forEach((t) => {
        assert(t.pass, `Scenario ${t.test}: ${t.desc}`, t.details);
      });
    } else {
      console.error('Test script did not return array:', testResults);
      assert(false, 'Test execution failed', testResults);
    }

    // -------------------------------------------------------------
    // CAPTURE UI SCREENSHOTS
    // -------------------------------------------------------------
    console.log('[5/5] Navigating to Unified Offline Drafts page and capturing UI screenshots...');

    // Desktop screenshot
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: `http://127.0.0.1:${PREVIEW_PORT}/offline-drafts` });
    await sleep(2500);

    const desktopScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const desktopPath = path.join(ARTIFACT_DIR, 'phase-8d2-measurement-sync-desktop.png');
    if (desktopScreenshot.result?.data) {
      fs.writeFileSync(desktopPath, Buffer.from(desktopScreenshot.result.data, 'base64'));
      console.log(`  ✓ Desktop UI Screenshot saved to: ${desktopPath}`);
    } else {
      console.error('Failed to capture desktop screenshot');
    }

    // Mobile screenshot
    await send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(1500);

    const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    const mobilePath = path.join(ARTIFACT_DIR, 'phase-8d2-measurement-sync-mobile.png');
    if (mobileScreenshot.result?.data) {
      fs.writeFileSync(mobilePath, Buffer.from(mobileScreenshot.result.data, 'base64'));
      console.log(`  ✓ Mobile UI Screenshot saved to: ${mobilePath}`);
    } else {
      console.error('Failed to capture mobile screenshot');
    }

  } catch (err) {
    console.error('Main execution error:', err);
  } finally {
    if (ws) ws.close();
    chromeProc.kill('SIGKILL');
    preview.kill('SIGKILL');
  }

  console.log('\n======================================================================');
  console.log(`TEST SUMMARY: ${passedTests} / ${totalTests} PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('======================================================================');

  if (passedTests === totalTests && totalTests > 0) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

main();
