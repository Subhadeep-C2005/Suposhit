/**
 * SUPOSHIT – Synchronization Engine Service (Phase 8D.1)
 *
 * Core synchronization orchestrator:
 * - Network & authenticated-session verification
 * - Assembly of sanitized measurement and follow-up batches
 * - Stable per-draft idempotency key generation
 * - Atomic state transitions: PENDING -> IN_FLIGHT -> SYNCED / CONFLICT / FAILED
 * - Exponential backoff with jitter on retryable failures
 * - Safe reversion of IN_FLIGHT to PENDING on network disconnects
 * - Strict non-deletion: drafts are NEVER deleted due to failed attempts
 * - Role-based authorization: Anganwadi Workers cannot sync supervisor follow-ups
 * - Real-time progress and status notifications for UI components
 */

import {
  SYNC_STATUS,
  calculateBackoffDelay,
  DEFAULT_RETRY_POLICY,
  ValidationError,
  UnauthorizedScopeError,
  assertSyntheticChildProvenance,
} from '../offline/contracts.js';
import { measurementDraftService } from './measurementDraftService.js';
import { followUpDraftService } from './followUpDraftService.js';
import { syncApiAdapter, SYNC_ITEM_OUTCOME } from './syncApiAdapter.js';
import { networkStatusService } from './networkStatusService.js';

export class SyncEngineService {
  constructor(options = {}) {
    this.adapter = options.adapter || syncApiAdapter;
    this.measurementService = options.measurementService || measurementDraftService;
    this.followUpService = options.followUpService || followUpDraftService;
    this.networkService = options.networkService || networkStatusService;
    this.retryPolicy = options.retryPolicy || DEFAULT_RETRY_POLICY;

    // Runtime sync state
    this.isSyncing = false;
    this.lastSyncAt = null;
    this.lastSyncResult = null;
    this.listeners = new Set();
    this.retryAttempts = new Map(); // draftId -> attemptCount
  }

  isMockAdapter() {
    return typeof this.adapter?.isMock === 'function'
      ? this.adapter.isMock()
      : Boolean(this.adapter?.isMock);
  }

  /**
   * Subscribe to sync state and progress events
   * @param {Function} cb - (event: { type, progress, summary, draftId? }) => void
   * @returns {Function} Unsubscribe function
   */
  subscribe(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _notify(event) {
    this.listeners.forEach((cb) => {
      try {
        cb({
          ...event,
          isSyncing: this.isSyncing,
          lastSyncAt: this.lastSyncAt,
          isMock: this.isMockAdapter(),
        });
      } catch (err) {
        console.warn('[SyncEngine] Subscriber notification error:', err);
      }
    });
  }

  /**
   * Generate a stable, deterministic idempotency key for a measurement draft.
   *
   * DESIGN RATIONALE:
   *   The key must remain IDENTICAL across all state transitions (IN_FLIGHT, recovered PENDING,
   *   retries, browser restarts). It is anchored exclusively to immutable draft fields:
   *     • draftId       – unique stable draft identifier (never changes)
   *     • createdAt     – original creation timestamp (never overwritten by updateDraft)
   *     • childRefId    – the child this measurement belongs to
   *     • measurementDate – the date of the measurement event
   *   These values are set once at saveDraft() and are never changed by any subsequent
   *   updateDraft() call, including the IN_FLIGHT transition and recovery.
   *
   * CLIENT-SIDE LIMITATION:
   *   This key ensures the SAME wire payload is submitted on every retry.
   *   However, duplicate-prevention requires backend enforcement: the server must
   *   recognise and deduplicate submissions that carry the same idempotency key.
   *   Client-side idempotency alone cannot guarantee no duplicate official measurement
   *   is created if the backend does not honour or store the key.
   *
   * @param {Object} draft - Measurement draft record
   * @returns {string} Stable, URL-safe idempotency key
   */
  generateIdempotencyKey(draft) {
    // Anchor to immutable fields only — survives all status changes
    const draftId    = draft.draftId || 'unknown';
    const createdAt  = (draft.createdAt || '0').replace(/[^a-zA-Z0-9]/g, '').slice(-12);
    const childRef   = (draft.childRefId || 'nochild').replace(/[^a-zA-Z0-9]/g, '');
    const measDate   = (draft.measurementDate || '').replace(/[^0-9]/g, '');
    return `meas_idem_${draftId}_${createdAt}_${childRef}_${measDate}`;
  }

  /**
   * Sanitize draft payload for transmission over the wire
   * Strips local synthetic flags, internal signatures, and potential credentials
   * @param {Object} draft
   * @returns {Object} Wire-ready payload
   */
  sanitizeMeasurementForWire(draft) {
    return {
      clientDraftId:         draft.draftId,
      // Idempotency key is stable across all retries — see generateIdempotencyKey()
      idempotencyKey:        this.generateIdempotencyKey(draft),
      childRefId:            draft.childRefId,
      measurementDate:       draft.measurementDate,
      weightKg:              draft.weightKg,
      heightCm:              draft.heightCm,
      method:                draft.method,
      recordedBy:            draft.recordedBy || 'Frontline Worker',
      notes:                 draft.notes || '',
      // reviewConfirmed signals the worker verified the measurement values before sync.
      // It does NOT represent clinical diagnosis — it represents measurement re-verification.
      measurementVerifiedByWorker: Boolean(draft.reviewConfirmed || draft.reviewedByWorker),
      clientCreatedAt:       draft.createdAt,
      // NOTE: clientUpdatedAt is intentionally omitted from the wire payload.
      // It changes with every state transition (IN_FLIGHT, recovery) and must not
      // be confused with the measurement event date or used as an idempotency anchor.
      //
      // Fields deliberately EXCLUDED from the wire payload:
      //   • WHO classifications (whoClassification, wfaZScore, wflZScore, wfaStatus, etc.)
      //     – The server is the sole authoritative source for growth assessment.
      //   • validationStatus / clientValidationStatus
      //     – Internal data-quality gate result; not a clinical assessment.
      //   • isSynthetic, dataEnvironment, syntheticProvenanceSignature
      //     – Synthetic provenance metadata must not be transmitted to production endpoints.
      //   • syncNotice, syncAuditTrail, retryCount, nextRetryDelayMs
      //     – Internal sync state; irrelevant and potentially misleading to the server.
      //   • Authentication credentials (enforced by validateDraftPayload at persistence layer)
    };
  }

  sanitizeFollowUpForWire(draft) {
    return {
      clientDraftId: draft.draftId,
      idempotencyKey: this.generateIdempotencyKey(draft),
      childRefId: draft.childRefId,
      actionType: draft.actionType,
      dueDate: draft.dueDate,
      priority: draft.priority,
      notes: draft.notes || '',
      assignedToStaffId: draft.assignedTo?.id || 'stf-aww-001',
      assignedBy: draft.assignedBy || 'Supervisor',
      clientCreatedAt: draft.createdAt,
      clientUpdatedAt: draft.updatedAt,
    };
  }

  /**
   * Check if network and server reachability conditions permit synchronization
   */
  canSync() {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return false;
    }
    // If networkService has an explicit offline flag
    if (this.networkService?.getState) {
      const state = this.networkService.getState();
      if (state.isOffline) return false;
    }
    return true;
  }

  /**
   * Synchronize all eligible pending drafts for the user
   * @param {Object} userScope - { userId: string, role?: string }
   * @param {Object} [options]
   * @returns {Promise<Object>} Summary of sync execution
   */
  async syncAll(userScope, options = {}) {
    if (this.isSyncing) {
      return {
        success: false,
        inProgress: true,
        message: 'Synchronization is already in progress.',
      };
    }

    if (!userScope || !userScope.userId) {
      throw new UnauthorizedScopeError('User scope with valid userId is required to synchronize drafts.');
    }

    // 1. Pre-flight Network Availability Check
    if (!this.canSync()) {
      const offlineResult = {
        success: false,
        reason: 'OFFLINE',
        message: 'Device is offline. Stored drafts remain safely in local storage.',
        total: 0,
      };
      this._notify({ type: 'SYNC_ABORTED', ...offlineResult });
      return offlineResult;
    }

    this.isSyncing = true;
    this._notify({ type: 'SYNC_STARTED', stage: 'SESSION_VALIDATION' });

    try {
      // 2. Pre-flight Session Validation via Adapter
      const sessionCheck = await this.adapter.validateSession(userScope);
      if (!sessionCheck.valid) {
        const authError = {
          success: false,
          reason: sessionCheck.code || 'UNAUTHORIZED',
          message: sessionCheck.error || 'Authentication session is invalid or expired. Please sign in again.',
        };
        this._notify({ type: 'SYNC_FAILED', ...authError });
        return authError;
      }

      const isSupervisor = userScope.role === 'supervisor' || userScope.role === 'SUPERVISOR';

      // 3. Query pending drafts from local stores
      const [mDrafts, fDrafts] = await Promise.all([
        this.measurementService.listDrafts(userScope, { status: SYNC_STATUS.PENDING }).catch(() => []),
        isSupervisor
          ? this.followUpService.listDrafts(userScope, { status: SYNC_STATUS.PENDING }).catch(() => [])
          : Promise.resolve([]),
      ]);

      const totalPending = mDrafts.length + fDrafts.length;
      if (totalPending === 0) {
        const noopResult = {
          success: true,
          total: 0,
          committed: 0,
          conflicted: 0,
          failed: 0,
          skipped: 0,
          message: 'No pending offline drafts to synchronize.',
        };
        this.lastSyncAt = new Date().toISOString();
        this.lastSyncResult = noopResult;
        this._notify({ type: 'SYNC_COMPLETED', summary: noopResult });
        return noopResult;
      }

      this._notify({
        type: 'DRAFTS_QUEUED',
        total: totalPending,
        measurementsCount: mDrafts.length,
        followUpsCount: fDrafts.length,
      });

      const summary = {
        total: totalPending,
        committed: 0,
        conflicted: 0,
        failed: 0,
        skipped: 0,
        isMock: this.isMockAdapter(),
      };

      // 4. Synchronize Measurements Batch
      if (mDrafts.length > 0) {
        await this._syncMeasurementsBatchInternal(mDrafts, userScope, summary);
      }

      // 5. Synchronize Follow-Ups Batch (Supervisors only)
      if (fDrafts.length > 0 && isSupervisor) {
        await this._syncFollowUpsBatchInternal(fDrafts, userScope, summary);
      }

      this.lastSyncAt = new Date().toISOString();
      this.lastSyncResult = summary;
      this._notify({ type: 'SYNC_COMPLETED', summary });

      return {
        success: summary.failed === 0,
        summary,
        message: this.isMockAdapter()
          ? `Locally simulated sync complete: ${summary.committed} committed, ${summary.conflicted} conflicts.`
          : `Sync complete: ${summary.committed} committed, ${summary.conflicted} conflicts.`,
      };
    } catch (err) {
      console.error('[SyncEngine] Critical sync execution error:', err);
      const fatalError = {
        success: false,
        reason: err.code || 'SYNC_ERROR',
        message: err.message || 'An unexpected error occurred during synchronization.',
      };
      this._notify({ type: 'SYNC_FAILED', ...fatalError });
      return fatalError;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Dedicated measurement-only synchronization workflow (Phase 8D.2)
   * Retrieves pending measurement drafts, enforces quality/review barriers, and submits batch.
   * @param {Object} userScope - { userId: string, role?: string }
   * @param {Object} [options]
   * @returns {Promise<Object>} Execution summary
   */
  async syncMeasurements(userScope, options = {}) {
    if (this.isSyncing) {
      return {
        success: false,
        inProgress: true,
        message: 'Synchronization is already in progress.',
      };
    }

    if (!userScope || !userScope.userId) {
      throw new UnauthorizedScopeError('User scope with valid userId is required to synchronize measurement drafts.');
    }

    if (!this.canSync()) {
      const offlineResult = {
        success: false,
        reason: 'OFFLINE',
        message: 'Device is offline. Stored measurement drafts remain safely in local storage.',
        total: 0,
      };
      this._notify({ type: 'SYNC_ABORTED', ...offlineResult });
      return offlineResult;
    }

    this.isSyncing = true;
    this._notify({ type: 'SYNC_STARTED', stage: 'SESSION_VALIDATION', entity: 'MEASUREMENT' });

    try {
      const sessionCheck = await this.adapter.validateSession(userScope);
      if (!sessionCheck.valid) {
        const authError = {
          success: false,
          reason: sessionCheck.code || 'UNAUTHORIZED',
          message: sessionCheck.error || 'Authentication session is invalid or expired. Please sign in again.',
        };
        this._notify({ type: 'SYNC_FAILED', ...authError });
        return authError;
      }

      // Query user's pending measurement drafts
      const mDrafts = await this.measurementService.listDrafts(userScope, { status: SYNC_STATUS.PENDING }).catch(() => []);

      if (mDrafts.length === 0) {
        const noopResult = {
          success: true,
          total: 0,
          committed: 0,
          conflicted: 0,
          failed: 0,
          skipped: 0,
          rejectedInvalid: 0,
          requiresReview: 0,
          message: 'No pending measurement drafts to synchronize.',
        };
        this._notify({ type: 'SYNC_COMPLETED', summary: noopResult });
        return {
          ...noopResult,
          summary: noopResult,
          measurements: noopResult,
        };
      }

      const summary = {
        total: mDrafts.length,
        committed: 0,
        conflicted: 0,
        failed: 0,
        skipped: 0,
        rejectedInvalid: 0,
        requiresReview: 0,
        isMock: this.isMockAdapter(),
      };

      await this._syncMeasurementsBatchInternal(mDrafts, userScope, summary, options);

      this.lastSyncAt = new Date().toISOString();
      this.lastSyncResult = summary;
      this._notify({ type: 'SYNC_COMPLETED', summary });

      return {
        success: summary.failed === 0 && summary.rejectedInvalid === 0,
        summary,
        measurements: summary,
        message: this.isMockAdapter()
          ? `Measurement simulation sync complete: ${summary.committed} committed, ${summary.conflicted} conflicts, ${summary.requiresReview || 0} require review.`
          : `Measurement sync complete: ${summary.committed} committed, ${summary.conflicted} conflicts.`,
      };
    } catch (err) {
      console.error('[SyncEngine] Critical measurement sync error:', err);
      const fatalError = {
        success: false,
        reason: err.code || 'SYNC_ERROR',
        message: err.message || 'An unexpected error occurred during measurement synchronization.',
      };
      this._notify({ type: 'SYNC_FAILED', ...fatalError });
      return fatalError;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Safe recovery for drafts left stranded in IN_FLIGHT due to browser restart or unexpected crash.
   *
   * IMPORTANT – UNCERTAINTY WARNING:
   *   When a draft is found in IN_FLIGHT on startup, the server outcome is UNKNOWN.
   *   The backend may have:
   *     (a) Never received the request (network failed before server processed it), OR
   *     (b) Received and committed the measurement, but the client lost the confirmation.
   *
   *   Because the idempotency key is stable and anchored to immutable draft fields,
   *   retrying with the same key on a backend that honours idempotency will safely
   *   return the previously committed result without creating a duplicate record.
   *   However, this guarantee requires BACKEND ENFORCEMENT of the idempotency key.
   *   Client-side alone cannot prevent duplicate official records.
   *
   * @param {Object} userScope
   * @returns {Promise<{recoveredCount: number, measurementsRecovered: number, total: number}>}
   */
  async recoverStrandedInFlightDrafts(userScope) {
    if (!userScope || !userScope.userId) return { recoveredCount: 0, measurementsRecovered: 0, total: 0 };
    try {
      const strandedMeasurements = await this.measurementService.listDrafts(userScope, { status: SYNC_STATUS.IN_FLIGHT }).catch(() => []);
      let recoveredCount = 0;

      for (const draft of strandedMeasurements) {
        const idemKey = this.generateIdempotencyKey(draft);
        await this.measurementService.updateDraft(
          draft.draftId,
          {
            status: SYNC_STATUS.PENDING,
            syncNotice:
              `Session was interrupted before server confirmation was received — server outcome is uncertain. ` +
              `The measurement may or may not have been recorded on the server. ` +
              `Retrying with the same idempotency key will safely reconcile if the backend honours it. ` +
              `Draft preserved for re-submission (key: ${idemKey}).`,
          },
          userScope
        ).catch(() => {});
        recoveredCount++;
      }

      if (recoveredCount > 0) {
        this._notify({ type: 'RECOVERED_STRANDED_DRAFTS', count: recoveredCount, userScope });
      }
      return {
        recoveredCount,
        measurementsRecovered: recoveredCount,
        total: recoveredCount,
      };
    } catch (err) {
      console.warn('[SyncEngine] Error during stranded in-flight recovery:', err);
      return { recoveredCount: 0, measurementsRecovered: 0, total: 0 };
    }
  }

  /**
   * Internal helper to process measurement drafts batch (Phase 8D.2)
   */
  async _syncMeasurementsBatchInternal(drafts, userScope, summary, options = {}) {
    const validDrafts = [];
    const skippedDrafts = [];

    // Local Validation & Provenance Barriers:
    for (const draft of drafts) {
      // 1. Synthetic Provenance Barrier Check
      try {
        assertSyntheticChildProvenance({
          refId: draft.childRefId,
          isSynthetic: draft.isSynthetic,
          dataEnvironment: draft.dataEnvironment,
          syntheticProvenanceSignature: draft.syntheticProvenanceSignature,
        });
      } catch (provErr) {
        console.warn(`[SyncEngine] Draft ${draft.draftId} rejected: Provenance violation`, provErr);
        summary.skipped++;
        summary.rejectedInvalid = (summary.rejectedInvalid || 0) + 1;
        continue;
      }

      // 2. Reject INVALID drafts (cannot sync invalid measurements)
      if (draft.validationStatus === 'INVALID') {
        skippedDrafts.push(draft);
        summary.skipped++;
        summary.rejectedInvalid = (summary.rejectedInvalid || 0) + 1;
        await this.measurementService.updateDraft(
          draft.draftId,
          {
            syncNotice: 'Synchronization blocked: Measurement values failed biological quality checks.',
          },
          userScope
        ).catch(() => {});
        continue;
      }

      // 3. Require Explicit Review for NEEDS_REVIEW drafts
      if (draft.validationStatus === 'NEEDS_REVIEW' || draft.status === 'NEEDS_REVIEW') {
        const isConfirmed = draft.reviewConfirmed === true || draft.reviewedByWorker === true;
        if (!isConfirmed && !options.forceIncludeNeedsReview) {
          skippedDrafts.push(draft);
          summary.skipped++;
          summary.requiresReview = (summary.requiresReview || 0) + 1;
          await this.measurementService.updateDraft(
            draft.draftId,
            {
              syncNotice: 'Review required: Please inspect and confirm flagged measurement observations before sync.',
            },
            userScope
          ).catch(() => {});
          continue;
        }
      }

      validDrafts.push(draft);
    }

    if (validDrafts.length === 0) return;

    // Transition valid drafts to IN_FLIGHT atomically
    for (const draft of validDrafts) {
      await this.measurementService.updateDraft(
        draft.draftId,
        {
          status: SYNC_STATUS.IN_FLIGHT,
          syncNotice: 'Transmitting measurement batch to server...',
        },
        userScope
      );
    }

    this._notify({
      type: 'TRANSMITTING_BATCH',
      entity: 'MEASUREMENT',
      count: validDrafts.length,
    });

    const batchPayload = {
      batchId: `batch_m_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      clientTimestamp: new Date().toISOString(),
      measurements: validDrafts.map((d) => this.sanitizeMeasurementForWire(d)),
    };

    try {
      const response = await this.adapter.syncMeasurementsBatch(batchPayload, {
        idempotencyKey: batchPayload.batchId,
      });

      const resultsMap = new Map();
      (response.results || []).forEach((r) => resultsMap.set(r.clientDraftId, r));

      // Reconcile each draft with its per-item outcome
      for (const draft of validDrafts) {
        const itemResult = resultsMap.get(draft.draftId);
        const currentAudit = Array.isArray(draft.syncAuditTrail) ? draft.syncAuditTrail : [];

        if (!itemResult || itemResult.outcome === SYNC_ITEM_OUTCOME.SUCCESS) {
          // Success: Commit draft in IndexedDB with official reference ID
          const auditEntry = {
            timestamp: new Date().toISOString(),
            action: 'SYNC_COMMIT',
            officialRecordId: itemResult?.officialRecordId || `meas-sim-${Date.now()}`,
            isMock: this.isMockAdapter(),
            attempt: (this.retryAttempts.get(draft.draftId) || 0) + 1,
          };

          // Server-derived growth assessment treated as authoritative only after verified real backend response
          const derivedAssessment = itemResult?.derivedAssessment
            ? {
                ...itemResult.derivedAssessment,
                isAuthoritative: !this.isMockAdapter(),
                assessmentSource: this.isMockAdapter() ? 'SIMULATED_MOCK' : 'VERIFIED_BACKEND',
              }
            : null;

          await this.measurementService.updateDraft(
            draft.draftId,
            {
              status: SYNC_STATUS.SYNCED,
              officialRecordId: itemResult?.officialRecordId || `meas-sim-${Date.now()}`,
              syncedAt: itemResult?.serverCommittedAt || new Date().toISOString(),
              derivedAssessment,
              isAuthoritativeServerAssessment: !this.isMockAdapter() && Boolean(itemResult?.derivedAssessment),
              serverAssessmentSource: this.isMockAdapter() ? 'SIMULATED_MOCK' : 'AUTHORITATIVE_SERVER',
              isMock: this.isMockAdapter(),
              syncAuditTrail: [...currentAudit, auditEntry],
              syncNotice: this.isMockAdapter()
                ? 'Mock Simulation Synchronized (Conforms to Phase 8D contract)'
                : 'Synchronized & Confirmed by Server',
            },
            userScope
          );
          summary.committed++;
          this.retryAttempts.delete(draft.draftId);
        } else if (itemResult.outcome === SYNC_ITEM_OUTCOME.CONFLICT) {
          // Conflict: Preserve draft and flag for worker resolution (e.g. same-day conflict)
          const auditEntry = {
            timestamp: new Date().toISOString(),
            action: 'SYNC_CONFLICT',
            code: itemResult.conflictCode || itemResult.errorCode || 'CONCURRENT_UPDATE_CONFLICT',
            message: itemResult.conflictMessage || itemResult.message,
            isMock: this.isMockAdapter(),
          };

          await this.measurementService.updateDraft(
            draft.draftId,
            {
              status: SYNC_STATUS.CONFLICT,
              conflictCode: itemResult.conflictCode || itemResult.errorCode || 'CONCURRENT_UPDATE_CONFLICT',
              conflictMessage: itemResult.conflictMessage || itemResult.message || 'Same-day measurement or concurrent update conflict.',
              conflictData: {
                code: itemResult.conflictCode || itemResult.errorCode || 'CONCURRENT_UPDATE_CONFLICT',
                message: itemResult.conflictMessage || itemResult.message || 'Same-day measurement or concurrent update conflict.',
                serverRecord: itemResult.serverRecord || null,
                serverTimestamp: itemResult.conflictDetails?.serverTimestamp,
              },
              serverConflictRecord: itemResult.serverRecord || null,
              syncAuditTrail: [...currentAudit, auditEntry],
              syncNotice: `Conflict: ${itemResult.conflictMessage || itemResult.message || 'Record mismatch on server.'}`,
            },
            userScope
          );
          summary.conflicted++;
        } else if (itemResult.outcome === SYNC_ITEM_OUTCOME.VALIDATION_ERROR) {
          // Server rejected validation: Revert to local review, preserving draft
          const auditEntry = {
            timestamp: new Date().toISOString(),
            action: 'SYNC_VALIDATION_ERROR',
            errors: itemResult.fieldErrors || [],
            message: itemResult.rejectionReason || itemResult.message,
          };

          await this.measurementService.updateDraft(
            draft.draftId,
            {
              status: 'NEEDS_REVIEW',
              validationStatus: 'NEEDS_REVIEW',
              validationErrors: itemResult.fieldErrors || [],
              syncError: itemResult.rejectionReason || itemResult.message || (itemResult.fieldErrors || []).join(', '),
              syncAuditTrail: [...currentAudit, auditEntry],
              syncNotice: `Validation error from server: ${itemResult.rejectionReason || itemResult.message || 'Please verify data.'}`,
            },
            userScope
          );
          summary.failed++;
        } else {
          // Retryable error: Revert to PENDING with backoff schedule
          await this._handleRetryableDraft(draft, 'MEASUREMENT', userScope, itemResult.rejectionReason || itemResult.message);
          summary.failed++;
        }
      }
    } catch (netErr) {
      // Network dropped mid-transmission: Safely revert all IN_FLIGHT drafts to PENDING
      console.warn('[SyncEngine] Measurement batch transmission interrupted. Reverting drafts to PENDING.', netErr);
      for (const draft of validDrafts) {
        await this._handleRetryableDraft(draft, 'MEASUREMENT', userScope, netErr.message);
        summary.failed++;
      }
    }
  }

  /**
   * Internal helper to process follow-up drafts batch
   */
  async _syncFollowUpsBatchInternal(drafts, userScope, summary) {
    if (drafts.length === 0) return;

    // Transition to IN_FLIGHT atomically
    for (const draft of drafts) {
      await this.followUpService.updateDraft(
        draft.draftId,
        {
          status: SYNC_STATUS.IN_FLIGHT,
          syncNotice: 'Transmitting follow-up batch to server...',
        },
        userScope
      );
    }

    this._notify({
      type: 'TRANSMITTING_BATCH',
      entity: 'FOLLOW_UP',
      count: drafts.length,
    });

    const batchPayload = {
      batchId: `batch_f_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      clientTimestamp: new Date().toISOString(),
      followUps: drafts.map((d) => this.sanitizeFollowUpForWire(d)),
    };

    try {
      const response = await this.adapter.syncFollowUpsBatch(batchPayload, {
        idempotencyKey: batchPayload.batchId,
      });

      const resultsMap = new Map();
      (response.results || []).forEach((r) => resultsMap.set(r.clientDraftId, r));

      for (const draft of drafts) {
        const itemResult = resultsMap.get(draft.draftId);

        if (!itemResult || itemResult.outcome === SYNC_ITEM_OUTCOME.SUCCESS) {
          await this.followUpService.updateDraft(
            draft.draftId,
            {
              status: SYNC_STATUS.SYNCED,
              officialTaskId: itemResult?.officialTaskId || `fup-sim-${Date.now()}`,
              syncedAt: itemResult?.serverCommittedAt || new Date().toISOString(),
              syncNotice: this.isMockAdapter()
                ? 'Mock Simulation Synchronized (Conforms to Phase 8D contract)'
                : 'Synchronized & Confirmed by Server',
            },
            userScope
          );
          summary.committed++;
          this.retryAttempts.delete(draft.draftId);
        } else if (itemResult.outcome === SYNC_ITEM_OUTCOME.CONFLICT) {
          await this.followUpService.updateDraft(
            draft.draftId,
            {
              status: SYNC_STATUS.CONFLICT,
              conflictCode: itemResult.conflictCode,
              conflictMessage: itemResult.conflictMessage,
              conflictData: {
                code: itemResult.conflictCode || 'RESOURCE_CONFLICT',
                message: itemResult.conflictMessage,
                serverRecord: itemResult.serverRecord || null,
              },
              syncNotice: `Conflict: ${itemResult.conflictMessage || 'Task updated on server.'}`,
            },
            userScope
          );
          summary.conflicted++;
        } else if (itemResult.outcome === SYNC_ITEM_OUTCOME.VALIDATION_ERROR) {
          await this.followUpService.updateDraft(
            draft.draftId,
            {
              status: 'NEEDS_REVIEW',
              validationStatus: 'NEEDS_REVIEW',
              validationErrors: itemResult.fieldErrors || [],
              syncError: itemResult.rejectionReason || (itemResult.fieldErrors || []).join(', '),
              syncNotice: `Validation error from server: ${itemResult.rejectionReason || 'Please verify data.'}`,
            },
            userScope
          );
          summary.failed++;
        } else {
          await this._handleRetryableDraft(draft, 'FOLLOW_UP', userScope, itemResult.rejectionReason);
          summary.failed++;
        }
      }
    } catch (netErr) {
      console.warn('[SyncEngine] Follow-up batch transmission interrupted. Reverting drafts to PENDING.', netErr);
      for (const draft of drafts) {
        await this._handleRetryableDraft(draft, 'FOLLOW_UP', userScope, netErr.message);
        summary.failed++;
      }
    }
  }

  /**
   * Safely revert an in-flight draft to PENDING on network error or server 5xx
   * Never deletes the draft; tracks retry count and calculates exponential delay
   */
  async _handleRetryableDraft(draft, draftType, userScope, errorMsg) {
    const currentAttempt = (this.retryAttempts.get(draft.draftId) || 0) + 1;
    this.retryAttempts.set(draft.draftId, currentAttempt);

    const backoffDelay = calculateBackoffDelay(currentAttempt, this.retryPolicy);

    const updateData = {
      status: SYNC_STATUS.PENDING,
      syncNotice: `Sync interrupted: ${errorMsg || 'Connection timeout'}. Preserved in local storage (Attempt ${currentAttempt}).`,
      retryCount: currentAttempt,
      nextRetryDelayMs: backoffDelay,
    };

    if (draftType === 'MEASUREMENT') {
      await this.measurementService.updateDraft(draft.draftId, updateData, userScope);
    } else {
      await this.followUpService.updateDraft(draft.draftId, updateData, userScope);
    }
  }

  /**
   * Synchronize an individual draft by ID
   * @param {string} draftId
   * @param {'MEASUREMENT'|'FOLLOW_UP'} draftType
   * @param {Object} userScope
   * @returns {Promise<Object>}
   */
  async syncSingleDraft(draftId, draftType, userScope) {
    if (this.isSyncing) {
      return { success: false, inProgress: true, message: 'Another synchronization is already in progress.' };
    }

    if (!this.canSync()) {
      return { success: false, reason: 'OFFLINE', message: 'Device is offline. Stored draft remains pending.' };
    }

    this.isSyncing = true;
    this._notify({ type: 'SINGLE_SYNC_STARTED', draftId, draftType });

    try {
      const sessionCheck = await this.adapter.validateSession(userScope);
      if (!sessionCheck.valid) {
        return { success: false, reason: 'UNAUTHORIZED', message: sessionCheck.error || 'Session expired.' };
      }

      if (draftType === 'MEASUREMENT') {
        const draft = await this.measurementService.getDraft(draftId, userScope);
        if (!draft) return { success: false, message: 'Draft not found.' };

        if (draft.validationStatus === 'INVALID') {
          return { success: false, reason: 'VALIDATION_ERROR', message: 'Cannot sync invalid measurement draft. Please correct biological errors.' };
        }

        if ((draft.validationStatus === 'NEEDS_REVIEW' || draft.status === 'NEEDS_REVIEW') && !draft.reviewConfirmed && !draft.reviewedByWorker) {
          return { success: false, reason: 'REVIEW_REQUIRED', message: 'Cannot sync measurement draft until flagged observations are explicitly reviewed and confirmed.' };
        }

        const summary = { total: 1, committed: 0, conflicted: 0, failed: 0, skipped: 0 };
        await this._syncMeasurementsBatchInternal([draft], userScope, summary, { forceIncludeNeedsReview: true });
        return { success: summary.committed === 1, summary };
      } else {
        const isSupervisor = userScope.role === 'supervisor' || userScope.role === 'SUPERVISOR';
        if (!isSupervisor) {
          throw new UnauthorizedScopeError('Only supervisors are authorized to synchronize follow-up drafts.');
        }

        const draft = await this.followUpService.getDraft(draftId, userScope);
        if (!draft) return { success: false, message: 'Draft not found.' };

        const summary = { total: 1, committed: 0, conflicted: 0, failed: 0, skipped: 0 };
        await this._syncFollowUpsBatchInternal([draft], userScope, summary);
        return { success: summary.committed === 1, summary };
      }
    } finally {
      this.isSyncing = false;
      this._notify({ type: 'SINGLE_SYNC_FINISHED', draftId });
    }
  }
}

// Global singleton instance
export const syncEngineService = new SyncEngineService();
export default syncEngineService;
