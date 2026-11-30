/**
 * SUPOSHIT – IndexedDB Database Connection & Transaction Manager
 * 
 * Provides robust connection lifecycle, version migration, transaction execution,
 * and multi-tab versionchange coordination.
 */

import {
  OFFLINE_DB_SCHEMA,
  StorageError,
  DatabaseUnavailableError,
  QuotaExceededError,
  TransactionError,
} from './contracts.js';

export class IndexedDBManager {
  /**
   * @param {Object} [options]
   * @param {string} [options.dbName] - Database name (defaults to SUPOSHIT_OFFLINE_DB)
   * @param {number} [options.version] - Schema version (defaults to 1)
   * @param {IDBFactory} [options.idbFactory] - Custom IndexedDB factory (for testing or SSR)
   */
  constructor(options = {}) {
    this.dbName = options.dbName || OFFLINE_DB_SCHEMA.DB_NAME;
    this.version = options.version || OFFLINE_DB_SCHEMA.DB_VERSION;
    this.customFactory = 'idbFactory' in options ? options.idbFactory : undefined;
    this.db = null;
    this.connectingPromise = null;
    this.onBlockedCallbacks = new Set();
  }

  /**
   * Get the active IDBFactory instance (window.indexedDB or custom/injected factory)
   * @returns {IDBFactory|null}
   */
  getFactory() {
    if (this.customFactory !== undefined) return this.customFactory;
    if (typeof window !== 'undefined' && window.indexedDB) {
      return window.indexedDB;
    }
    if (typeof globalThis !== 'undefined' && globalThis.indexedDB) {
      return globalThis.indexedDB;
    }
    return null;
  }

  /**
   * Check if IndexedDB is available and usable in the current environment
   * @returns {boolean}
   */
  isAvailable() {
    return Boolean(this.getFactory());
  }

  /**
   * Register a callback triggered when a database upgrade is blocked by another tab
   * @param {Function} cb
   * @returns {Function} Unsubscribe function
   */
  onBlocked(cb) {
    this.onBlockedCallbacks.add(cb);
    return () => this.onBlockedCallbacks.delete(cb);
  }

  /**
   * Open or reuse connection to the database
   * @returns {Promise<IDBDatabase>}
   */
  async getDatabase() {
    if (this.db) {
      return this.db;
    }

    if (this.connectingPromise) {
      return this.connectingPromise;
    }

    const factory = this.getFactory();
    if (!factory) {
      throw new DatabaseUnavailableError(
        'IndexedDB is not supported or is restricted in this runtime environment.'
      );
    }

    this.connectingPromise = new Promise((resolve, reject) => {
      let openRequest;
      try {
        openRequest = factory.open(this.dbName, this.version);
      } catch (err) {
        this.connectingPromise = null;
        return reject(
          new DatabaseUnavailableError(
            `Failed to initiate IndexedDB connection: ${err.message}`
          )
        );
      }

      openRequest.onupgradeneeded = (event) => {
        const db = openRequest.result;
        this.handleUpgrade(db, event.oldVersion, event.newVersion);
      };

      openRequest.onblocked = (event) => {
        console.warn(
          `[IndexedDB] Upgrade to version ${this.version} is blocked by another open tab/connection.`
        );
        this.onBlockedCallbacks.forEach((cb) => {
          try {
            cb(event);
          } catch {}
        });
      };

      openRequest.onsuccess = () => {
        const db = openRequest.result;
        this.db = db;
        this.connectingPromise = null;

        // Multi-tab coordination: close if another tab wants to upgrade
        db.onversionchange = () => {
          console.warn(
            '[IndexedDB] Another tab is upgrading the database. Closing current connection.'
          );
          this.close();
        };

        db.onerror = (errEvent) => {
          console.error('[IndexedDB] Unhandled database error:', errEvent?.target?.error);
        };

        resolve(db);
      };

      openRequest.onerror = () => {
        this.connectingPromise = null;
        const err = openRequest.error;
        if (err && err.name === 'QuotaExceededError') {
          reject(new QuotaExceededError(err.message));
        } else {
          reject(
            new StorageError(
              `Failed to open IndexedDB "${this.dbName}": ${err?.message || 'Unknown error'}`,
              'DATABASE_OPEN_FAILED',
              err
            )
          );
        }
      };
    });

    return this.connectingPromise;
  }

  /**
   * Schema upgrade handler for version migration
   * @param {IDBDatabase} db
   * @param {number} oldVersion
   * @param {number} newVersion
   */
  handleUpgrade(db, oldVersion, newVersion) {
    const { STORES, INDICES } = OFFLINE_DB_SCHEMA;

    // 1. Measurement Drafts Object Store
    if (!db.objectStoreNames.contains(STORES.MEASUREMENT_DRAFTS)) {
      const store = db.createObjectStore(STORES.MEASUREMENT_DRAFTS, {
        keyPath: 'draftId',
      });
      store.createIndex(INDICES.BY_USER, 'userId', { unique: false });
      store.createIndex(INDICES.BY_CHILD, 'childRefId', { unique: false });
      store.createIndex(INDICES.BY_STATUS, 'status', { unique: false });
      store.createIndex(INDICES.BY_CREATED, 'createdAt', { unique: false });
      store.createIndex(INDICES.BY_USER_AND_STATUS, ['userId', 'status'], { unique: false });
    }

    // 2. Follow-Up Drafts Object Store
    if (!db.objectStoreNames.contains(STORES.FOLLOW_UP_DRAFTS)) {
      const store = db.createObjectStore(STORES.FOLLOW_UP_DRAFTS, {
        keyPath: 'draftId',
      });
      store.createIndex(INDICES.BY_USER, 'userId', { unique: false });
      store.createIndex(INDICES.BY_FOLLOWUP, 'followUpId', { unique: false });
      store.createIndex(INDICES.BY_CHILD, 'childRefId', { unique: false });
      store.createIndex(INDICES.BY_STATUS, 'status', { unique: false });
      store.createIndex(INDICES.BY_CREATED, 'createdAt', { unique: false });
      store.createIndex(INDICES.BY_USER_AND_STATUS, ['userId', 'status'], { unique: false });
    }

    // 3. Storage Metadata Object Store
    if (!db.objectStoreNames.contains(STORES.STORAGE_METADATA)) {
      db.createObjectStore(STORES.STORAGE_METADATA, {
        keyPath: 'key',
      });
    }

    // 4. Future Sync Queue Placeholder (Phase 8C)
    if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
      const store = db.createObjectStore(STORES.SYNC_QUEUE, {
        keyPath: 'queueId',
        autoIncrement: true,
      });
      store.createIndex(INDICES.BY_USER, 'userId', { unique: false });
      store.createIndex(INDICES.BY_STATUS, 'status', { unique: false });
    }
  }

  /**
   * Execute an operation inside a controlled IndexedDB transaction with safe promise lifecycle
   * @param {string|string[]} storeNames
   * @param {'readonly'|'readwrite'} mode
   * @param {Function} operationFn - Function receiving the transaction and store(s)
   * @returns {Promise<any>}
   */
  async withTransaction(storeNames, mode, operationFn) {
    const db = await this.getDatabase();
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];

    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(names, mode);
      } catch (err) {
        if (err.name === 'QuotaExceededError') {
          return reject(new QuotaExceededError(err.message));
        }
        return reject(new TransactionError(`Failed to start transaction: ${err.message}`));
      }

      let operationResult;
      let hasOperationCompleted = false;

      tx.oncomplete = () => {
        resolve(operationResult);
      };

      tx.onerror = () => {
        const err = tx.error;
        if (err && err.name === 'QuotaExceededError') {
          reject(new QuotaExceededError(err.message));
        } else {
          reject(
            new TransactionError(
              `Transaction failed: ${err?.message || 'Unknown transaction error'}`
            )
          );
        }
      };

      tx.onabort = () => {
        if (!hasOperationCompleted) {
          reject(new TransactionError('Transaction was aborted.'));
        }
      };

      try {
        const storeMap = {};
        for (const name of names) {
          storeMap[name] = tx.objectStore(name);
        }
        const targetStore = names.length === 1 ? storeMap[names[0]] : storeMap;
        operationResult = operationFn(targetStore, tx);
        hasOperationCompleted = true;
      } catch (syncErr) {
        try {
          tx.abort();
        } catch {}
        reject(syncErr);
      }
    });
  }

  /**
   * Close active database connection
   */
  close() {
    if (this.db) {
      try {
        this.db.close();
      } catch {}
      this.db = null;
    }
    this.connectingPromise = null;
  }

  /**
   * Delete the database completely
   * @returns {Promise<boolean>}
   */
  async deleteDatabase() {
    this.close();
    const factory = this.getFactory();
    if (!factory) {
      throw new DatabaseUnavailableError('IndexedDB is not available for deletion.');
    }

    return new Promise((resolve, reject) => {
      const deleteRequest = factory.deleteDatabase(this.dbName);

      deleteRequest.onsuccess = () => resolve(true);
      deleteRequest.onerror = () => {
        reject(
          new StorageError(
            `Failed to delete database "${this.dbName}": ${deleteRequest.error?.message}`,
            'DATABASE_DELETE_FAILED'
          )
        );
      };
      deleteRequest.onblocked = () => {
        console.warn(`[IndexedDB] Deletion of "${this.dbName}" was blocked.`);
      };
    });
  }
}

export const indexedDBManager = new IndexedDBManager();
