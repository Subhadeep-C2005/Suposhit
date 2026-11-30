/**
 * SUPOSHIT – Measurement Draft Repository
 * 
 * Strict account-scoped persistence for offline growth monitoring drafts.
 * Enforces data privacy: zero credentials, user-level isolation, and safe retention.
 */

import {
  OFFLINE_DB_SCHEMA,
  SYNC_STATUS,
  UnauthorizedScopeError,
  NotFoundError,
  ValidationError,
  validateDraftPayload,
  DEFAULT_DRAFT_RETENTION_POLICY,
} from './contracts.js';
import { indexedDBManager } from './indexedDBManager.js';

export class MeasurementDraftRepository {
  /**
   * @param {Object} [options]
   * @param {IndexedDBManager} [options.dbManager]
   */
  constructor(options = {}) {
    this.dbManager = options.dbManager || indexedDBManager;
    this.storeName = OFFLINE_DB_SCHEMA.STORES.MEASUREMENT_DRAFTS;
  }

  /**
   * Validate and assert userScope has a valid userId
   * @param {Object} userScope - { userId: string }
   * @private
   */
  _assertUserScope(userScope) {
    if (!userScope || !userScope.userId || typeof userScope.userId !== 'string') {
      throw new UnauthorizedScopeError('Operation rejected: A valid userId scope is strictly required.');
    }
  }

  /**
   * Create and persist a new measurement draft
   * @param {Object} draft - Draft payload
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<Object>} Persisted draft
   */
  async createDraft(draft, userScope) {
    this._assertUserScope(userScope);
    validateDraftPayload(draft);

    const now = new Date().toISOString();
    const draftId = draft.draftId || `meas_draft_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const record = {
      ...draft,
      draftId,
      userId: userScope.userId,
      status: draft.status || SYNC_STATUS.PENDING,
      createdAt: draft.createdAt || now,
      updatedAt: now,
    };

    await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
      store.add(record);
    });

    return record;
  }

  /**
   * Retrieve a draft by ID with strict user scoping
   * @param {string} draftId
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<Object|null>}
   */
  async getDraftById(draftId, userScope) {
    this._assertUserScope(userScope);
    if (!draftId) return null;

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readonly', (store) => {
          const request = store.get(draftId);
          request.onsuccess = () => {
            const record = request.result;
            // Strict Account Scoping: Never reveal another user's draft
            if (record && record.userId === userScope.userId) {
              resolve(record);
            } else {
              resolve(null);
            }
          };
          request.onerror = () => reject(request.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * List drafts for the scoped user
   * @param {Object} userScope - { userId: string }
   * @param {Object} [options] - Filtering and pagination
   * @returns {Promise<Object[]>}
   */
  async listDraftsByUser(userScope, options = {}) {
    this._assertUserScope(userScope);
    const { status, childRefId, limit = 100 } = options;

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readonly', (store) => {
          const index = store.index(OFFLINE_DB_SCHEMA.INDICES.BY_USER);
          const request = index.getAll(IDBKeyRange.only(userScope.userId));

          request.onsuccess = () => {
            let results = request.result || [];

            // Apply optional in-memory filters for status or child
            if (status) {
              results = results.filter((d) => d.status === status);
            }
            if (childRefId) {
              results = results.filter((d) => d.childRefId === childRefId);
            }

            // Sort by most recently updated
            results.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

            if (limit && limit > 0) {
              results = results.slice(0, limit);
            }

            resolve(results);
          };
          request.onerror = () => reject(request.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Update an existing draft owned by the user
   * @param {string} draftId
   * @param {Object} updates
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<Object>} Updated draft
   */
  async updateDraft(draftId, updates, userScope) {
    this._assertUserScope(userScope);
    if (!draftId) {
      throw new ValidationError('draftId is required for update.');
    }
    validateDraftPayload(updates);

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
          const getReq = store.get(draftId);

          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (!existing || existing.userId !== userScope.userId) {
              return reject(new NotFoundError(`Draft "${draftId}" not found for current user.`));
            }

            const updatedRecord = {
              ...existing,
              ...updates,
              draftId, // Immutable ID
              userId: userScope.userId, // Immutable owner
              createdAt: existing.createdAt, // Preserve original timestamp
              updatedAt: new Date().toISOString(),
            };

            const putReq = store.put(updatedRecord);
            putReq.onsuccess = () => resolve(updatedRecord);
            putReq.onerror = () => reject(putReq.error);
          };

          getReq.onerror = () => reject(getReq.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Delete a draft owned by the user
   * @param {string} draftId
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<boolean>} True if deleted
   */
  async deleteDraft(draftId, userScope) {
    this._assertUserScope(userScope);
    if (!draftId) return false;

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
          const getReq = store.get(draftId);

          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (!existing || existing.userId !== userScope.userId) {
              return resolve(false);
            }

            const deleteReq = store.delete(draftId);
            deleteReq.onsuccess = () => resolve(true);
            deleteReq.onerror = () => reject(deleteReq.error);
          };

          getReq.onerror = () => reject(getReq.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Count pending drafts awaiting network synchronization for the user
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<number>}
   */
  async countPendingDrafts(userScope) {
    this._assertUserScope(userScope);

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readonly', (store) => {
          const index = store.index(OFFLINE_DB_SCHEMA.INDICES.BY_USER_AND_STATUS);
          const countReq = index.count(IDBKeyRange.only([userScope.userId, SYNC_STATUS.PENDING]));

          countReq.onsuccess = () => resolve(countReq.result);
          countReq.onerror = () => reject(countReq.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Cleanup expired or synced drafts based on retention policy
   * @param {Object} [options]
   * @param {number} [options.retentionDays] - Retention window in days (default 30)
   * @param {Object} [options.userScope] - Optional user scope to restrict cleanup
   * @returns {Promise<{ deletedCount: number }>}
   */
  async cleanupExpiredDrafts(options = {}) {
    const retentionDays = options.retentionDays || DEFAULT_DRAFT_RETENTION_POLICY.retentionDays;
    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();
    let deletedCount = 0;

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
          const request = store.openCursor();

          request.onsuccess = (event) => {
            const cursor = event.target.result;
            if (cursor) {
              const record = cursor.value;
              const matchesUser = !options.userScope || record.userId === options.userScope.userId;
              const isExpired = record.createdAt < cutoffDate;
              // Only purge synced or completed drafts beyond retention threshold
              const isSynced = record.status === SYNC_STATUS.SYNCED;

              if (matchesUser && isExpired && isSynced) {
                cursor.delete();
                deletedCount++;
              }
              cursor.continue();
            } else {
              resolve({ deletedCount });
            }
          };

          request.onerror = () => reject(request.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }
}

export const measurementDraftRepository = new MeasurementDraftRepository();
