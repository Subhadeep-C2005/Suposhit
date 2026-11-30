/**
 * SUPOSHIT – Offline Storage Service Facade
 * 
 * High-level orchestration facade providing unified access to
 * IndexedDB connection management, measurement drafts, follow-up drafts,
 * and storage metadata repositories.
 */

import {
  OFFLINE_DB_SCHEMA,
  SYNC_STATUS,
  validateDraftPayload,
  REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
  ValidationError,
} from './contracts.js';
import { indexedDBManager } from './indexedDBManager.js';
import { measurementDraftRepository } from './measurementDraftRepository.js';
import { followUpDraftRepository } from './followUpDraftRepository.js';
import { storageMetadataRepository } from './storageMetadataRepository.js';

export class OfflineStorageService {
  constructor(options = {}) {
    this.manager = options.dbManager || indexedDBManager;
    this.measurementRepo = options.measurementRepo || measurementDraftRepository;
    this.followUpRepo = options.followUpRepo || followUpDraftRepository;
    this.metadataRepo = options.metadataRepo || storageMetadataRepository;
  }

  /**
   * Check if IndexedDB storage is available in current browser context
   */
  isSupported() {
    return this.manager.isAvailable();
  }

  /**
   * Initialize offline database connection and write initialization metadata
   */
  async initDatabase() {
    if (!this.isSupported()) {
      return false;
    }

    try {
      const db = await this.manager.getDatabase();
      await this.metadataRepo.setMetadata('initialized_at', new Date().toISOString());
      await this.metadataRepo.setMetadata('schema_version', this.manager.version);
      return Boolean(db);
    } catch (err) {
      console.warn('[OfflineStorage] Database initialization notice:', err?.message);
      return false;
    }
  }

  /**
   * Save a measurement draft with user scoping
   * @param {Object} draft
   * @param {Object} userScope - { userId: string }
   */
  async saveMeasurementDraft(draft, userScope) {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'IndexedDB is unavailable in this environment.',
      };
    }

    try {
      const saved = await this.measurementRepo.createDraft(draft, userScope);
      return {
        success: true,
        draftId: saved.draftId,
        status: saved.status,
        data: saved,
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
        code: err.code || 'STORAGE_ERROR',
      };
    }
  }

  /**
   * Save a supervisor follow-up draft with user scoping
   * @param {Object} draft
   * @param {Object} userScope - { userId: string }
   */
  async saveFollowUpDraft(draft, userScope) {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'IndexedDB is unavailable in this environment.',
      };
    }

    const saved = await this.followUpRepo.createDraft(draft, userScope);
    return {
      success: true,
      draftId: saved.draftId,
      status: saved.status,
      data: saved,
    };
  }

  /**
   * Get total pending drafts across measurement and follow-up stores
   * @param {Object} userScope - { userId: string }
   */
  async getPendingDraftsSummary(userScope) {
    if (!this.isSupported()) {
      return { measurements: 0, followUps: 0, total: 0 };
    }

    const [measCount, fuCount] = await Promise.all([
      this.measurementRepo.countPendingDrafts(userScope),
      this.followUpRepo.countPendingDrafts(userScope),
    ]);

    return {
      measurements: measCount,
      followUps: fuCount,
      total: measCount + fuCount,
    };
  }

  /**
   * Execute scheduled draft retention cleanup
   * @param {Object} [options]
   */
  async runRetentionCleanup(options = {}) {
    if (!this.isSupported()) {
      return { deletedCount: 0 };
    }

    const [measResult, fuResult] = await Promise.all([
      this.measurementRepo.cleanupExpiredDrafts(options),
      this.followUpRepo.cleanupExpiredDrafts(options),
    ]);

    const totalDeleted = (measResult?.deletedCount || 0) + (fuResult?.deletedCount || 0);
    await this.metadataRepo.setMetadata('last_retention_cleanup_at', new Date().toISOString());

    return {
      measurementsDeleted: measResult?.deletedCount || 0,
      followUpsDeleted: fuResult?.deletedCount || 0,
      totalDeleted,
    };
  }

  /**
   * Extension point for Phase 8C background sync queue
   */
  async getPendingSyncQueue() {
    return [];
  }

  /**
   * Extension point for Phase 8C sync processor
   */
  async processSyncQueue() {
    return { processed: 0, pending: 0, failed: 0 };
  }
}

export const offlineStorageService = new OfflineStorageService();
// Backwards compatibility alias for Phase 8A references
export const offlineStorageManager = offlineStorageService;
