/**
 * SUPOSHIT – Storage Metadata Repository
 * 
 * Manages database initialization state, schema version history,
 * retention markers, and non-sensitive diagnostic storage statistics.
 */

import { OFFLINE_DB_SCHEMA } from './contracts.js';
import { indexedDBManager } from './indexedDBManager.js';

export class StorageMetadataRepository {
  /**
   * @param {Object} [options]
   * @param {IndexedDBManager} [options.dbManager]
   */
  constructor(options = {}) {
    this.dbManager = options.dbManager || indexedDBManager;
    this.storeName = OFFLINE_DB_SCHEMA.STORES.STORAGE_METADATA;
  }

  /**
   * Read metadata item by key
   * @param {string} key
   * @returns {Promise<any|null>}
   */
  async readMetadata(key) {
    if (!key) return null;

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readonly', (store) => {
          const req = store.get(key);
          req.onsuccess = () => {
            resolve(req.result ? req.result.value : null);
          };
          req.onerror = () => reject(req.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Set metadata item
   * @param {string} key
   * @param {any} value
   * @returns {Promise<boolean>}
   */
  async setMetadata(key, value) {
    if (!key) return false;

    const record = {
      key,
      value,
      updatedAt: new Date().toISOString(),
    };

    await this.dbManager.withTransaction(this.storeName, 'readwrite', (store) => {
      store.put(record);
    });

    return true;
  }

  /**
   * Retrieve all metadata records
   * @returns {Promise<Record<string, any>>}
   */
  async getAllMetadata() {
    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(this.storeName, 'readonly', (store) => {
          const req = store.getAll();
          req.onsuccess = () => {
            const records = req.result || [];
            const result = {};
            records.forEach((r) => {
              result[r.key] = r.value;
            });
            resolve(result);
          };
          req.onerror = () => reject(req.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Collect high-level non-sensitive storage diagnostic statistics
   * @returns {Promise<{ dbName: string, version: number, measurementDraftsCount: number, followUpDraftsCount: number }>}
   */
  async getStorageStats() {
    const { STORES } = OFFLINE_DB_SCHEMA;
    const storeNames = [STORES.MEASUREMENT_DRAFTS, STORES.FOLLOW_UP_DRAFTS];

    return new Promise(async (resolve, reject) => {
      try {
        await this.dbManager.withTransaction(storeNames, 'readonly', (stores) => {
          const measCountReq = stores[STORES.MEASUREMENT_DRAFTS].count();
          const fuCountReq = stores[STORES.FOLLOW_UP_DRAFTS].count();

          let measCount = 0;
          let fuCount = 0;
          let pending = 2;

          const checkDone = () => {
            pending--;
            if (pending === 0) {
              resolve({
                dbName: this.dbManager.dbName,
                version: this.dbManager.version,
                measurementDraftsCount: measCount,
                followUpDraftsCount: fuCount,
              });
            }
          };

          measCountReq.onsuccess = () => {
            measCount = measCountReq.result;
            checkDone();
          };
          fuCountReq.onsuccess = () => {
            fuCount = fuCountReq.result;
            checkDone();
          };

          measCountReq.onerror = () => reject(measCountReq.error);
          fuCountReq.onerror = () => reject(fuCountReq.error);
        });
      } catch (err) {
        reject(err);
      }
    });
  }
}

export const storageMetadataRepository = new StorageMetadataRepository();
