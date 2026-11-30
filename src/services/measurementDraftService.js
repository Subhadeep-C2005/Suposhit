/**
 * SUPOSHIT – Measurement Draft Service (Phase 8C.1)
 * 
 * Manages the offline measurement draft lifecycle:
 * - Validation reuse from measurementValidation.js
 * - Local persistence via MeasurementDraftRepository (IndexedDB)
 * - Strict user scoping and data privacy governance
 * - Clear separation: drafts are NEVER inserted into official child history
 */

import { measurementDraftRepository } from '../offline/measurementDraftRepository.js';
import { runMeasurementQualityChecks } from '../utils/measurementValidation.js';
import {
  SYNC_STATUS,
  validateDraftPayload,
  ValidationError,
  assertSyntheticChildProvenance,
  REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
} from '../offline/contracts.js';

export class MeasurementDraftService {
  constructor(repository = measurementDraftRepository) {
    this.repository = repository;
  }

  /**
   * Run Phase 6B validation checks on measurement draft data without duplication
   * @param {Object} formData - Form input values
   * @param {Object} child - Child demographic record
   * @param {Object} [previousMeasurement] - Previous measurement record for delta checks
   * @returns {Object} Quality result (status: VALID | NEEDS_REVIEW | INVALID)
   */
  validateDraft(formData, child, previousMeasurement) {
    return runMeasurementQualityChecks(formData, child, previousMeasurement);
  }

  /**
   * Save a local measurement draft into IndexedDB
   * NOTE: A saved draft remains local and is NEVER inserted into official child history.
   * 
   * @param {Object} params
   * @param {Object} params.formData - Form inputs (measurementDate, weightKg, heightCm, method, notes)
   * @param {Object} params.child - Selected child record
   * @param {Object} params.userScope - Current user scope { userId: string }
   * @param {Object} [params.qualityResult] - Precomputed validation result
   * @returns {Promise<Object>} Persisted draft record
   */
  async saveDraft({ formData, child, userScope, qualityResult = null }) {
    if (!child || !child.refId) {
      throw new ValidationError('A selected child record is required to create a measurement draft.');
    }

    // Mandatory synthetic data provenance safeguard (enforced at service layer)
    assertSyntheticChildProvenance(child);

    // Run validation checks if not already provided
    const validation = qualityResult || this.validateDraft(formData, child);

    // Prepare draft record (using synthetic/demo fields only; strictly no real PII)
    const draftPayload = {
      childRefId: child.refId,
      childName: child.name || 'Synthetic Child',
      childGender: child.gender || 'unknown',
      childAgeMonths: child.ageMonths ?? null,
      childDob: child.dob ?? null,
      measurementDate: formData.measurementDate,
      weightKg: formData.weightKg !== '' ? Number(formData.weightKg) : null,
      heightCm: formData.heightCm !== '' ? Number(formData.heightCm) : null,
      method: formData.method || 'recumbent_length',
      recordedBy: formData.recordedBy || 'Frontline Worker',
      notes: formData.notes || '',
      validationStatus: validation.status, // 'VALID' | 'NEEDS_REVIEW' | 'INVALID'
      validationErrors: validation.errors || [],
      validationWarnings: validation.warnings || [],
      validationSummary: validation.summary || {},
      status: SYNC_STATUS.PENDING,
      isOfficialHistoryRecord: false, // Explicit indicator that this is NOT official history
      syncNotice: 'Draft stored locally on device IndexedDB. Not yet submitted to official registry.',
      isSynthetic: true,
      dataEnvironment: 'synthetic_demo',
      syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
    };

    return await this.repository.createDraft(draftPayload, userScope);
  }

  /**
   * Update an existing draft in IndexedDB
   * @param {string} draftId
   * @param {Object} updates - Updated fields
   * @param {Object} userScope - Current user scope { userId: string }
   * @param {Object} [qualityResult] - Optional updated validation result
   * @returns {Promise<Object>} Updated draft record
   */
  async updateDraft(draftId, updates, userScope, qualityResult = null) {
    const updatePayload = {
      ...updates,
      weightKg: updates.weightKg !== undefined && updates.weightKg !== '' ? Number(updates.weightKg) : updates.weightKg,
      heightCm: updates.heightCm !== undefined && updates.heightCm !== '' ? Number(updates.heightCm) : updates.heightCm,
      isSynthetic: true,
      dataEnvironment: 'synthetic_demo',
      syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
    };

    if (qualityResult) {
      updatePayload.validationStatus = qualityResult.status;
      updatePayload.validationErrors = qualityResult.errors || [];
      updatePayload.validationWarnings = qualityResult.warnings || [];
      updatePayload.validationSummary = qualityResult.summary || {};
    }

    return await this.repository.updateDraft(draftId, updatePayload, userScope);
  }

  /**
   * Confirm that a NEEDS_REVIEW measurement draft has been verified before synchronization.
   *
   * IMPORTANT – WHAT THIS APPROVAL REPRESENTS:
   *   This confirmation means the frontline worker has re-checked the measurement values
   *   (e.g. re-verified the scale reading, confirmed the child's posture during length/height
   *   measurement, or cross-checked against a previous visit record) and considers them
   *   accurately recorded. It is a measurement verification step — NOT a clinical diagnosis
   *   or nutritional assessment. All clinical interpretation of growth status remains solely
   *   the responsibility of qualified health professionals.
   *
   * CONSTRAINTS:
   *   • INVALID drafts (biological impossibility or critical data errors) CANNOT be approved
   *     through this method. They must be corrected and re-validated first.
   *   • Original validation warnings and flags are preserved; approval does NOT erase them.
   *   • Reviewer identity and timestamp are recorded with the draft for traceability.
   *
   * @param {string} draftId
   * @param {Object} userScope - Current user scope { userId: string }
   * @param {string} [verificationNote] - Worker's re-verification note (e.g. "Re-checked on scale")
   * @returns {Promise<Object>} Updated draft record
   */
  async confirmDraftReview(draftId, userScope, verificationNote = '') {
    const draft = await this.getDraft(draftId, userScope);
    if (!draft) {
      throw new Error(`Draft "${draftId}" not found for current user.`);
    }

    // Block INVALID drafts — biological errors must be corrected before approval
    if (draft.validationStatus === 'INVALID') {
      throw new ValidationError(
        `Cannot approve draft "${draftId}" for synchronization: measurement has biological ` +
        `quality errors (INVALID) that must be corrected before submission.`
      );
    }

    const noteText = verificationNote.trim() ||
      'Measurement values re-verified by worker prior to submission.';

    return await this.updateDraft(
      draftId,
      {
        reviewConfirmed: true,
        reviewedByWorker: true,
        reviewedAt: new Date().toISOString(),
        reviewerUserId: userScope.userId,
        reviewerNote: noteText,
        // Preserve original quality flags in a separate field — approval does NOT overwrite them
        workerAcknowledgedWarnings: Array.isArray(draft.validationWarnings)
          ? [...draft.validationWarnings]
          : [],
        syncNotice:
          'Measurement values verified by worker before submission. ' +
          'Original quality flags are preserved. ' +
          'This approval confirms accurate recording, not a clinical assessment.',
      },
      userScope
    );
  }

  /**
   * Retrieve a draft by ID for the current user
   * @param {string} draftId
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<Object|null>}
   */
  async getDraft(draftId, userScope) {
    return await this.repository.getDraftById(draftId, userScope);
  }

  /**
   * Delete a draft by ID for the current user
   * @param {string} draftId
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<boolean>}
   */
  async deleteDraft(draftId, userScope) {
    return await this.repository.deleteDraft(draftId, userScope);
  }

  /**
   * List all drafts belonging to the current user
   * @param {Object} userScope - { userId: string }
   * @param {Object} [options]
   * @returns {Promise<Object[]>}
   */
  async listDrafts(userScope, options = {}) {
    return await this.repository.listDraftsByUser(userScope, options);
  }

  /**
   * Count pending drafts for the current user
   * @param {Object} userScope - { userId: string }
   * @returns {Promise<number>}
   */
  async countPendingDrafts(userScope) {
    return await this.repository.countPendingDrafts(userScope);
  }
}

export const measurementDraftService = new MeasurementDraftService();
