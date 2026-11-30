/**
 * SUPOSHIT – Follow-Up Draft Service (Phase 8C.2)
 * 
 * Manages the offline supervisor follow-up draft lifecycle:
 * - Creation of follow-up drafts while offline
 * - Retrieval, editing, and deletion of follow-up drafts
 * - Multi-factor synthetic provenance validation
 * - Account-scoped user isolation
 * - Strict non-interference: drafts are NEVER merged into official follow-up history
 */

import { followUpDraftRepository } from '../offline/followUpDraftRepository.js';
import {
  SYNC_STATUS,
  validateDraftPayload,
  ValidationError,
  UnauthorizedScopeError,
  assertSyntheticChildProvenance,
  REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
} from '../offline/contracts.js';

/**
 * Valid action categories supported for supervisor follow-ups
 */
export const FOLLOW_UP_ACTION_CATEGORIES = [
  { value: 'HOME_VISIT', label: 'Home Visit & Feeding Assessment' },
  { value: 'VERIFY_MEASUREMENT', label: 'Verify Measurement & Re-weighing' },
  { value: 'PHC_REFERRAL', label: 'PHC Pediatric Referral' },
  { value: 'NRC_FOLLOW_UP', label: 'Nutrition Rehabilitation Centre (NRC) Follow-up' },
  { value: 'THR_VERIFICATION', label: 'Take-Home Ration & Nutrition Compliance Check' },
];

export class FollowUpDraftService {
  constructor(repository = followUpDraftRepository) {
    this.repository = repository;
  }

  /**
   * Enforce role-based access control: only supervisors can manage follow-up drafts
   * @param {Object} userScope
   * @throws {UnauthorizedScopeError}
   */
  assertAuthorizedSupervisor(userScope) {
    if (userScope?.role && userScope.role !== 'SUPERVISOR') {
      throw new UnauthorizedScopeError('Access rejected: Only supervisors are authorized for follow-up draft operations.');
    }
  }

  /**
   * Validate follow-up input fields
   * @param {Object} draftData
   * @throws {ValidationError} If required fields are missing
   */
  validateFollowUpFields(draftData) {
    if (!draftData || typeof draftData !== 'object') {
      throw new ValidationError('Follow-up draft payload is required.');
    }
    if (!draftData.childRefId || typeof draftData.childRefId !== 'string') {
      throw new ValidationError('childRefId is required for follow-up draft.');
    }
    if (!draftData.actionType || typeof draftData.actionType !== 'string') {
      throw new ValidationError('actionType is required for follow-up draft.');
    }
    const validActionValues = FOLLOW_UP_ACTION_CATEGORIES.map((c) => c.value);
    // Also accept legacy action labels/codes
    const allowed = [...validActionValues, 'CLINICAL_REFERRAL', 'MEASUREMENT_VERIFICATION', 'THR_RATION_CHECK', 'PARENT_COUNSELLING'];
    if (!allowed.includes(draftData.actionType)) {
      throw new ValidationError(`actionType "${draftData.actionType}" is not an authorized follow-up category.`);
    }
    if (!draftData.dueDate || typeof draftData.dueDate !== 'string') {
      throw new ValidationError('dueDate is required for follow-up draft.');
    }
  }

  /**
   * Save a local supervisor follow-up draft into IndexedDB
   * NOTE: A saved draft remains local and is NEVER inserted into official follow-up records.
   * 
   * @param {Object} params
   * @param {Object} params.followUpData - Follow-up form inputs (actionType, dueDate, priority, notes, assignedTo)
   * @param {Object} params.child - Selected child demographic record (must satisfy synthetic provenance)
   * @param {Object} params.userScope - Current user scope { userId: string }
   * @returns {Promise<Object>} Persisted follow-up draft record
   */
  async saveDraft({ followUpData, child, userScope }) {
    this.assertAuthorizedSupervisor(userScope);

    if (!child || !child.refId) {
      throw new ValidationError('A selected child record is required to create a follow-up draft.');
    }

    // Enforce synthetic data provenance safeguard (Service Layer Barrier)
    assertSyntheticChildProvenance(child);

    // Validate required fields
    this.validateFollowUpFields({
      childRefId: child.refId,
      ...followUpData,
    });

    const draftPayload = {
      childRefId: child.refId,
      childName: child.name || 'Synthetic Child',
      centreId: child.centreId || 'awc-demo',
      centreName: child.centreName || 'Demonstration Anganwadi Centre',
      priority: followUpData.priority || child.operationalPriority || 'FOLLOW_UP_ATTENTION',
      priorityLabel: followUpData.priorityLabel || 'Follow-up Attention',
      actionType: followUpData.actionType,
      actionLabel: followUpData.actionLabel || followUpData.actionType,
      dueDate: followUpData.dueDate,
      notes: followUpData.notes || '',
      assignedTo: followUpData.assignedTo || {
        id: 'stf-aww-demo',
        name: 'Anganwadi Worker',
        role: 'Frontline Worker',
      },
      assignedBy: followUpData.assignedBy || 'Supervisor (Offline)',
      status: SYNC_STATUS.PENDING,
      isOfficialFollowUpRecord: false, // Strict separation indicator
      syncNotice: 'Follow-up draft stored locally on device. No official task dispatched.',
      isSynthetic: true,
      dataEnvironment: 'synthetic_demo',
      syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
    };

    return await this.repository.createDraft(draftPayload, userScope);
  }

  /**
   * Update an existing follow-up draft
   * @param {string} draftId
   * @param {Object} updates
   * @param {Object} userScope
   * @returns {Promise<Object>}
   */
  async updateDraft(draftId, updates, userScope) {
    this.assertAuthorizedSupervisor(userScope);

    if (updates.actionType || updates.dueDate) {
      this.validateFollowUpFields({
        childRefId: updates.childRefId || 'CHD-UPDATE-CHECK',
        actionType: updates.actionType || 'HOME_VISIT',
        dueDate: updates.dueDate || '2026-12-01',
      });
    }

    const updatePayload = {
      ...updates,
      isSynthetic: true,
      dataEnvironment: 'synthetic_demo',
      syntheticProvenanceSignature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE,
    };

    return await this.repository.updateDraft(draftId, updatePayload, userScope);
  }

  /**
   * Retrieve a follow-up draft by ID
   * @param {string} draftId
   * @param {Object} userScope
   * @returns {Promise<Object|null>}
   */
  async getDraft(draftId, userScope) {
    this.assertAuthorizedSupervisor(userScope);
    return await this.repository.getDraftById(draftId, userScope);
  }

  /**
   * Delete a follow-up draft by ID
   * @param {string} draftId
   * @param {Object} userScope
   * @returns {Promise<boolean>}
   */
  async deleteDraft(draftId, userScope) {
    this.assertAuthorizedSupervisor(userScope);
    return await this.repository.deleteDraft(draftId, userScope);
  }

  /**
   * List all follow-up drafts for the current user
   * @param {Object} userScope
   * @param {Object} [options]
   * @returns {Promise<Object[]>}
   */
  async listDrafts(userScope, options = {}) {
    if (userScope?.role && userScope.role !== 'SUPERVISOR') {
      return [];
    }
    return await this.repository.listDraftsByUser(userScope, options);
  }

  /**
   * Count pending follow-up drafts for current user
   * @param {Object} userScope
   * @returns {Promise<number>}
   */
  async countPendingDrafts(userScope) {
    if (userScope?.role && userScope.role !== 'SUPERVISOR') {
      return 0;
    }
    const list = await this.repository.listDraftsByUser(userScope, { status: SYNC_STATUS.PENDING });
    return list.length;
  }
}

export const followUpDraftService = new FollowUpDraftService();
export default followUpDraftService;
