/**
 * SUPOSHIT – Synchronization API Adapter (Phase 8D.1)
 *
 * Provides a pluggable, testable API abstraction conforming to the proposed
 * Phase 8D.0 backend API specification:
 * - POST /api/v1/auth/session/validate
 * - POST /api/v1/sync/measurements/batch
 * - POST /api/v1/sync/followups/batch
 *
 * ARCHITECTURAL HONESTY:
 * The backend REST endpoints are currently PLANNED. This adapter defaults to a
 * clearly labelled MockSyncApiAdapter for tests and development. It never claims
 * mock responses are real server confirmations.
 */

import { apiClient, ApiError } from './apiClient.js';
import { SYNC_STATUS } from '../offline/contracts.js';

/**
 * Standard outcome enumeration for per-item batch results
 */
export const SYNC_ITEM_OUTCOME = {
  SUCCESS: 'SUCCESS',                   // Server committed; official ID returned
  CONFLICT: 'CONFLICT',                 // Conflict detected (same date/duplicate/version)
  VALIDATION_ERROR: 'VALIDATION_ERROR', // Server rejected payload due to validation failure
  UNAUTHORIZED: 'UNAUTHORIZED',         // User lacks permission or facility ownership
  RETRYABLE_ERROR: 'RETRYABLE_ERROR',   // 5xx or transient network timeout; retry eligible
};

/**
 * Base abstract adapter interface
 */
export class BaseSyncApiAdapter {
  /**
   * Validate session token and role claims before starting sync
   * @param {Object} userScope - { userId, role }
   * @returns {Promise<{ valid: boolean, user?: Object, error?: string, code?: string }>}
   */
  async validateSession(userScope) {
    throw new Error('validateSession must be implemented by concrete adapter');
  }

  /**
   * Transmit a batch of measurement drafts
   * @param {Object} batchPayload
   * @param {Object} [options]
   * @returns {Promise<{ success: boolean, batchId: string, results: Array<Object>, isMock: boolean }>}
   */
  async syncMeasurementsBatch(batchPayload, options = {}) {
    throw new Error('syncMeasurementsBatch must be implemented by concrete adapter');
  }

  /**
   * Transmit a batch of supervisor follow-up drafts
   * @param {Object} batchPayload
   * @param {Object} [options]
   * @returns {Promise<{ success: boolean, batchId: string, results: Array<Object>, isMock: boolean }>}
   */
  async syncFollowUpsBatch(batchPayload, options = {}) {
    throw new Error('syncFollowUpsBatch must be implemented by concrete adapter');
  }

  isMock() {
    return Boolean(this.isMock === true);
  }
}

/**
 * Real HTTP API Adapter targeting planned backend endpoints via apiClient
 */
export class HttpSyncApiAdapter extends BaseSyncApiAdapter {
  constructor(client = apiClient) {
    super();
    this.client = client;
    this.isMock = false;
  }

  async validateSession(userScope) {
    try {
      const res = await this.client.post('/auth/session/validate', {
        userId: userScope.userId,
        role: userScope.role,
      });
      return {
        valid: res?.success === true,
        user: res?.user,
        serverTimestamp: res?.serverTimestamp || new Date().toISOString(),
      };
    } catch (err) {
      return {
        valid: false,
        error: err.message || 'Session validation failed.',
        code: err.status === 401 ? 'SESSION_EXPIRED' : 'SESSION_ERROR',
        statusCode: err.status || 0,
      };
    }
  }

  async syncMeasurementsBatch(batchPayload, options = {}) {
    const headers = {};
    if (options.idempotencyKey) {
      headers['X-Idempotency-Key'] = options.idempotencyKey;
    }

    try {
      const response = await this.client.post('/sync/measurements/batch', batchPayload, { headers });
      return {
        success: response?.success ?? true,
        batchId: response?.batchId || batchPayload.batchId,
        serverProcessedAt: response?.serverProcessedAt || new Date().toISOString(),
        summary: response?.summary || { total: batchPayload.measurements?.length || 0 },
        results: Array.isArray(response?.results) ? response.results : [],
        isMock: false,
        rawStatus: 200,
      };
    } catch (err) {
      if (err.status === 409 && err.data?.results) {
        // Multi-status or partial conflict returned under 409
        return {
          success: false,
          batchId: batchPayload.batchId,
          results: err.data.results,
          isMock: false,
          rawStatus: 409,
          error: err.message,
        };
      }
      throw err;
    }
  }

  async syncFollowUpsBatch(batchPayload, options = {}) {
    const headers = {};
    if (options.idempotencyKey) {
      headers['X-Idempotency-Key'] = options.idempotencyKey;
    }

    try {
      const response = await this.client.post('/sync/followups/batch', batchPayload, { headers });
      return {
        success: response?.success ?? true,
        batchId: response?.batchId || batchPayload.batchId,
        serverProcessedAt: response?.serverProcessedAt || new Date().toISOString(),
        summary: response?.summary || { total: batchPayload.followUps?.length || 0 },
        results: Array.isArray(response?.results) ? response.results : [],
        isMock: false,
        rawStatus: 200,
      };
    } catch (err) {
      if (err.status === 409 && err.data?.results) {
        return {
          success: false,
          batchId: batchPayload.batchId,
          results: err.data.results,
          isMock: false,
          rawStatus: 409,
          error: err.message,
        };
      }
      throw err;
    }
  }
}

/**
 * Mock Simulation Sync Adapter
 *
 * Implements full planned contract semantics in memory for development and tests.
 * Never claims to be real server confirmation; outputs isMock: true and simulated markers.
 *
 * IDEMPOTENCY SIMULATION:
 *   The mock adapter simulates backend idempotency enforcement by tracking committed
 *   idempotency keys. If the same key is submitted again (e.g. after a lost-response
 *   scenario where the client did not receive the first confirmation), the adapter
 *   returns the previously-committed result rather than creating a duplicate record.
 *
 *   This models the behaviour required from the production backend.
 *   The real backend MUST implement server-side idempotency for duplicate-prevention
 *   to be guaranteed. Client-side key stability alone is insufficient.
 */
export class MockSyncApiAdapter extends BaseSyncApiAdapter {
  constructor() {
    super();
    this.isMock = true;

    // Programmable failure and simulation hooks
    this.simulateSessionExpired = false;
    this.simulateNetworkOutage = false;
    this.simulateRetryableError = false;
    this.simulatePartialFailure = false;
    this.conflictsByDraftId = new Map();
    this.validationErrorsByDraftId = new Map();
    this.latencyMs = 50; // Fast for tests, adjustable for UX

    // Idempotency store: maps idempotencyKey -> committed result
    // Simulates server-side idempotency enforcement
    this._committedIdempotencyKeys = new Map();
  }

  // --- Configuration Helpers for Testing ---
  setSimulateSessionExpired(val) { this.simulateSessionExpired = Boolean(val); }
  setSimulateNetworkOutage(val) { this.simulateNetworkOutage = Boolean(val); }
  setSimulateRetryableError(val) { this.simulateRetryableError = Boolean(val); }
  setSimulatePartialFailure(val) { this.simulatePartialFailure = Boolean(val); }
  setSimulateConflict(draftId, details) { this.conflictsByDraftId.set(draftId, details); }
  setSimulateValidationError(draftId, fieldErrors) { this.validationErrorsByDraftId.set(draftId, fieldErrors); }
  clearSimulationHooks() {
    this.simulateSessionExpired = false;
    this.simulateNetworkOutage = false;
    this.simulateRetryableError = false;
    this.simulatePartialFailure = false;
    this.conflictsByDraftId.clear();
    this.validationErrorsByDraftId.clear();
  }

  async _delay() {
    if (this.latencyMs > 0) {
      await new Promise((r) => setTimeout(r, this.latencyMs));
    }
  }

  async validateSession(userScope) {
    await this._delay();

    if (this.simulateNetworkOutage) {
      return {
        valid: false,
        error: 'Network connection failed while reaching auth gateway.',
        code: 'NETWORK_ERROR',
        statusCode: 0,
      };
    }

    if (this.simulateSessionExpired) {
      return {
        valid: false,
        error: 'Bearer token expired. Re-authentication required before sync.',
        code: 'SESSION_EXPIRED',
        statusCode: 401,
      };
    }

    if (!userScope || !userScope.userId) {
      return {
        valid: false,
        error: 'Missing userId in user scope.',
        code: 'UNAUTHORIZED_SCOPE',
        statusCode: 401,
      };
    }

    return {
      valid: true,
      user: {
        id: userScope.userId,
        role: userScope.role || 'anganwadi_worker',
      },
      serverTimestamp: new Date().toISOString(),
      isMock: true,
    };
  }

  async syncMeasurementsBatch(batchPayload, options = {}) {
    await this._delay();

    if (this.simulateNetworkOutage) {
      const err = new Error('Network connection timeout. Backend server unreachable.');
      err.code = 'NETWORK_ERROR';
      err.status = 0;
      throw err;
    }

    if (this.simulateRetryableError) {
      const err = new Error('HTTP 503 Service Unavailable: Gateway overload. Eligible for backoff retry.');
      err.code = 'SERVICE_UNAVAILABLE';
      err.status = 503;
      throw err;
    }

    const items = batchPayload.measurements || [];
    const results = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      // 0. Idempotency check: if this key was already committed, return the same result
      //    This simulates backend idempotency enforcement for lost-response scenarios.
      if (item.idempotencyKey && this._committedIdempotencyKeys.has(item.idempotencyKey)) {
        const previousResult = this._committedIdempotencyKeys.get(item.idempotencyKey);
        results.push({
          ...previousResult,
          idempotencyKey: item.idempotencyKey,
          idempotencyHit: true,
          syncNotice: 'Idempotent retry: server returned previous commitment result (no duplicate created).',
        });
        continue;
      }

      // 1. Programmed Conflict check
      if (this.conflictsByDraftId.has(item.clientDraftId)) {
        const conflict = this.conflictsByDraftId.get(item.clientDraftId);
        results.push({
          clientDraftId: item.clientDraftId,
          idempotencyKey: item.idempotencyKey,
          outcome: SYNC_ITEM_OUTCOME.CONFLICT,
          conflictCode: conflict.code || 'DUPLICATE_MEASUREMENT_SAME_DATE',
          conflictMessage: conflict.message || 'Measurement conflict detected on server.',
          serverRecord: conflict.serverRecord || null,
          resolutionOptions: ['KEEP_SERVER', 'KEEP_CLIENT', 'MANUAL_MERGE'],
        });
        continue;
      }

      // 2. Programmed Validation Error check
      if (this.validationErrorsByDraftId.has(item.clientDraftId)) {
        const errors = this.validationErrorsByDraftId.get(item.clientDraftId);
        results.push({
          clientDraftId: item.clientDraftId,
          idempotencyKey: item.idempotencyKey,
          outcome: SYNC_ITEM_OUTCOME.VALIDATION_ERROR,
          fieldErrors: errors,
          rejectionReason: 'Server validation failed on submitted anthropometric values.',
        });
        continue;
      }

      // 3. Partial Failure simulation (fail odd items)
      if (this.simulatePartialFailure && i % 2 !== 0) {
        results.push({
          clientDraftId: item.clientDraftId,
          idempotencyKey: item.idempotencyKey,
          outcome: SYNC_ITEM_OUTCOME.RETRYABLE_ERROR,
          rejectionReason: 'Temporary processing failure on record. Eligible for retry.',
        });
        continue;
      }

      // 4. Default: Successful simulated commitment
      const fakeOfficialId = `MEAS-MOCK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const committedResult = {
        clientDraftId: item.clientDraftId,
        idempotencyKey: item.idempotencyKey,
        outcome: SYNC_ITEM_OUTCOME.SUCCESS,
        officialRecordId: fakeOfficialId,
        serverCommittedAt: new Date().toISOString(),
        derivedAssessment: {
          classification: 'normal',
          evaluatedZScores: true,
          isAuthoritative: false,
          assessmentSource: 'SIMULATED_MOCK',
        },
        syncNotice: 'Locally simulated sync (Mock Adapter). No live backend connected.',
      };

      // Store in idempotency registry — same key on retry returns this result
      if (item.idempotencyKey) {
        this._committedIdempotencyKeys.set(item.idempotencyKey, committedResult);
      }

      results.push(committedResult);
    }

    const hasAnySuccess = results.some((r) => r.outcome === SYNC_ITEM_OUTCOME.SUCCESS);
    const hasAnyConflictOrError = results.some((r) => r.outcome !== SYNC_ITEM_OUTCOME.SUCCESS);

    return {
      success: !hasAnyConflictOrError,
      batchId: batchPayload.batchId || `batch_m_mock_${Date.now()}`,
      serverProcessedAt: new Date().toISOString(),
      summary: {
        total: items.length,
        committed: results.filter((r) => r.outcome === SYNC_ITEM_OUTCOME.SUCCESS).length,
        conflicted: results.filter((r) => r.outcome === SYNC_ITEM_OUTCOME.CONFLICT).length,
        rejected: results.filter((r) => r.outcome === SYNC_ITEM_OUTCOME.VALIDATION_ERROR).length,
      },
      results,
      isMock: true,
      rawStatus: hasAnySuccess && hasAnyConflictOrError ? 207 : (hasAnyConflictOrError ? 409 : 200),
    };
  }

  async syncFollowUpsBatch(batchPayload, options = {}) {
    await this._delay();

    if (this.simulateNetworkOutage) {
      const err = new Error('Network connection timeout. Backend server unreachable.');
      err.code = 'NETWORK_ERROR';
      err.status = 0;
      throw err;
    }

    if (this.simulateRetryableError) {
      const err = new Error('HTTP 503 Service Unavailable: Gateway overload.');
      err.code = 'SERVICE_UNAVAILABLE';
      err.status = 503;
      throw err;
    }

    const items = batchPayload.followUps || [];
    const results = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (this.conflictsByDraftId.has(item.clientDraftId)) {
        const conflict = this.conflictsByDraftId.get(item.clientDraftId);
        results.push({
          clientDraftId: item.clientDraftId,
          idempotencyKey: item.idempotencyKey,
          outcome: SYNC_ITEM_OUTCOME.CONFLICT,
          conflictCode: conflict.code || 'TASK_ALREADY_UPDATED',
          conflictMessage: conflict.message || 'Follow-up task was updated by another supervisor.',
          serverRecord: conflict.serverRecord || null,
        });
        continue;
      }

      if (this.validationErrorsByDraftId.has(item.clientDraftId)) {
        const errors = this.validationErrorsByDraftId.get(item.clientDraftId);
        results.push({
          clientDraftId: item.clientDraftId,
          idempotencyKey: item.idempotencyKey,
          outcome: SYNC_ITEM_OUTCOME.VALIDATION_ERROR,
          fieldErrors: errors,
        });
        continue;
      }

      const fakeOfficialId = `fup-mock-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      results.push({
        clientDraftId: item.clientDraftId,
        idempotencyKey: item.idempotencyKey,
        outcome: SYNC_ITEM_OUTCOME.SUCCESS,
        officialTaskId: fakeOfficialId,
        dispatchStatus: 'DISPATCHED_TO_WORKER',
        serverCommittedAt: new Date().toISOString(),
        syncNotice: 'Locally simulated sync (Mock Adapter). No live backend connected.',
      });
    }

    return {
      success: results.every((r) => r.outcome === SYNC_ITEM_OUTCOME.SUCCESS),
      batchId: batchPayload.batchId || `batch_f_mock_${Date.now()}`,
      serverProcessedAt: new Date().toISOString(),
      results,
      isMock: true,
      rawStatus: 200,
    };
  }
}

/**
 * Adapter Manager allowing runtime substitution of API adapters
 */
export class SyncApiAdapterManager {
  constructor(defaultAdapter = new MockSyncApiAdapter()) {
    this.currentAdapter = defaultAdapter;
  }

  setAdapter(adapter) {
    if (!adapter || typeof adapter.syncMeasurementsBatch !== 'function') {
      throw new Error('Invalid SyncApiAdapter provided.');
    }
    this.currentAdapter = adapter;
  }

  getAdapter() {
    return this.currentAdapter;
  }

  isMock() {
    return Boolean(this.currentAdapter.isMock);
  }

  // Delegate interface
  async validateSession(userScope) {
    return await this.currentAdapter.validateSession(userScope);
  }

  async syncMeasurementsBatch(batchPayload, options = {}) {
    return await this.currentAdapter.syncMeasurementsBatch(batchPayload, options);
  }

  async syncFollowUpsBatch(batchPayload, options = {}) {
    return await this.currentAdapter.syncFollowUpsBatch(batchPayload, options);
  }
}

// Global singleton instance defaulting to MockSyncApiAdapter
export const syncApiAdapter = new SyncApiAdapterManager();
export default syncApiAdapter;
