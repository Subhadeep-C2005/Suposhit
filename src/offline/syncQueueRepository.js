/**
 * SUPOSHIT – Synchronization Queue Repository (Phase 8D.1)
 *
 * Manages the offline_sync_queue store in IndexedDB:
 * - Queueing pending drafts for background transmission
 * - Tracking retry attempts, backoff schedules, and sync results
 * - Strict user-scope isolation
 */

import {
  OFFLINE_DB_SCHEMA,
  SYNC_STATUS,
  UnauthorizedScopeError,
  ValidationError,
} from './contracts.js';
import { indexedDBManager } from './indexedDBManager.js';

export class SyncQueueRepository {
  /**
   * @param {Object} [options]
   * @param {IndexedDBManager} [options.dbManager]
   */
  constructor(options = {}) {
    this.dbManager = options.dbManager || indexedDBManager;
    this.storeName = OFFLINE_DB_SCHEMA.STORES.SYNC_QUEUE;
  }

  _assertUserScope(userScope) {
    if (!userScope || !userScope.userId || typeof userScope.userId !== 'string') {
      throw new UnauthorizedScopeError('Operation rejected: A valid userId scope is strictly required.');
    }
  }

  /**
   * Enqueue a draft for synchronization
   * @param {Object} item
   * @param {string} item.draftId
   * @param {'MEASUREMENT'|'FOLLOW_UP'} item.draftType
   * @param {Object} item.payload
   * @param {Object} userScope
   * @returns {Promise<Object>} Persisted queue record with auto-incremented queueId
   */
  async enqueue(item, userScope) {
    this._assertUserScope(userScope);

    if (!item.draftId || !item.draftType) {
      throw new ValidationError('draftId and draftType are required to enqueue sync item.');
    }

    const queueRecord = {
      draftId: item.draftId,
      draftType: item.draftType,
      payload: item.payload || {},
      userId: userScope.userId,
      status: SYNC_STATUS.PENDING,
      retryCount: 0,
      lastAttemptAt: null,
      nextAttemptAt: null,
      lastError: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
      const addReq = store.add(queueRecord);
      return new Promise((resolve, reject) => {
        addReq.onsuccess = () => {
          resolve({ ...queueRecord, queueId: addReq.result });
        };
        addReq.onerror = () => reject(addReq.error);
      });
    });
  }

  /**
   * List pending items in the queue for a user
   * @param {Object} userScope
   * @param {string} [status]
   * @returns {Promise<Array<Object>>}
   */
  async listQueueByUser(userScope, status = null) {
    this._assertUserScope(userScope);

    return await this.dbManager.withTransaction(this.storeName, 'readonly', (store) => {
      const index = store.index(OFFLINE_DB_SCHEMA.INDICES.BY_USER);
      const request = index.getAll(IDBKeyRange.only(userScope.userId));

      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const list = request.result || [];
          if (status) {
            resolve(list.filter((q) => q.status === status));
          } else {
            resolve(list);
          }
        };
        request.onerror = () => reject(request.error);
      });
    });
  }

  /**
   * Update a queue item (status, retryCount, errors)
   * @param {number} queueId
   * @param {Object} updates
   * @param {Object} userScope
   * @returns {Promise<Object>}
   */
  async updateQueueItem(queueId, updates, userScope) {
    this._assertUserScope(userScope);

    return await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
      const getReq = store.get(queueId);

      return new Promise((resolve, reject) => {
        getReq.onsuccess = () => {
          const item = getReq.result;
          if (!item || item.userId !== userScope.userId) {
            return reject(new UnauthorizedScopeError('Queue item not found or unauthorized.'));
          }

          const updated = {
            ...item,
            ...updates,
            queueId,
            userId: userScope.userId,
            updatedAt: new Date().toISOString(),
          };

          const putReq = store.put(updated);
          putReq.onsuccess = () => resolve(updated);
          putReq.onerror = () => reject(putReq.error);
        };
        getReq.onerror = () => reject(getReq.error);
      });
    });
  }

  /**
   * Remove an item from the sync queue
   * @param {number} queueId
   * @param {Object} userScope
   * @returns {Promise<boolean>}
   */
  async deleteQueueItem(queueId, userScope) {
    this._assertUserScope(userScope);

    return await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
      const getReq = store.get(queueId);

      return new Promise((resolve, reject) => {
        getReq.onsuccess = () => {
          const item = getReq.result;
          if (!item || item.userId !== userScope.userId) {
            return resolve(false);
          }
          const delReq = store.delete(queueId);
          delReq.onsuccess = () => resolve(true);
          delReq.onerror = () => reject(delReq.error);
        };
        getReq.onerror = () => reject(getReq.error);
      });
    });
  }
}

export const syncQueueRepository = new SyncQueueRepository();
export default syncQueueRepository;
