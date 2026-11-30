/**
 * ============================================================================
 * SUPOSHIT – SUPERVISOR FOLLOW-UP MANAGEMENT SERVICE (PHASE 7C)
 * ============================================================================
 * 
 * Governance & Architecture Notice:
 * Development mock service providing frontline follow-up task assignment,
 * status transitions, due-date monitoring, and audit history for Sector Supervisors.
 * 
 * FRONTEND-ONLY SIMULATION DISCLAIMER:
 * This workflow is a frontend-only decision support module. It manages local follow-up
 * assignments and task statuses. In this demonstrator build, NO automated SMS,
 * external notifications, government Poshan Tracker sync, or clinical referrals
 * are dispatched to external systems.
 * 
 * Backend Interface Specification:
 *   GET    /api/v1/supervisor/follow-ups
 *   POST   /api/v1/supervisor/follow-ups
 *   PATCH  /api/v1/supervisor/follow-ups/:id/status
 *   PATCH  /api/v1/supervisor/follow-ups/:id/assign
 */

export const FOLLOW_UP_STATUS = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  OVERDUE: 'Overdue',
};

export const FOLLOW_UP_ACTION_TYPES = [
  { value: 'HOME_VISIT', label: 'Home Visit & Feeding Assessment' },
  { value: 'CLINICAL_REFERRAL', label: 'PHC Pediatric Referral' },
  { value: 'MEASUREMENT_VERIFICATION', label: 'Measurement Verification & Re-weighing' },
  { value: 'THR_RATION_CHECK', label: 'Take-Home Ration & IFA Compliance Review' },
  { value: 'PARENT_COUNSELLING', label: 'Parent Nutrition Counselling' },
];

export const AVAILABLE_STAFF = [
  { id: 'stf-01', name: 'Suman Devi', role: 'Anganwadi Worker', designation: 'AWW', centreId: 'awc-04', centreName: 'AWC-04 Rampur' },
  { id: 'stf-02', name: 'Meera Yadav', role: 'Anganwadi Worker', designation: 'AWW', centreId: 'awc-02', centreName: 'AWC-02 Shivpur' },
  { id: 'stf-03', name: 'Anita Gupta', role: 'Anganwadi Worker', designation: 'AWW', centreId: 'awc-08', centreName: 'AWC-08 Chitaipur' },
  { id: 'stf-04', name: 'Sunita Patel', role: 'Anganwadi Worker', designation: 'AWW', centreId: 'awc-12', centreName: 'AWC-12 Pindara North' },
  { id: 'stf-05', name: 'Sunita Sharma', role: 'Auxiliary Nurse Midwife', designation: 'ANM', centreId: 'all', centreName: 'Kashi Sector Subcentre' },
  { id: 'stf-06', name: 'Dr. Meena Sen', role: 'Medical Officer', designation: 'MO / Pediatrician', centreId: 'all', centreName: 'PHC Kashi Vidyapeeth' },
  { id: 'stf-07', name: 'Ritu Singh', role: 'Sector Supervisor', designation: 'CDPO Supervisor', centreId: 'all', centreName: 'Sector Headquarters' },
];

// Pre-seeded initial follow-ups for demonstration
const INITIAL_FOLLOW_UPS = [
  {
    id: 'fup-2026-001',
    childRefId: 'CHD-UP-24-0101',
    childName: 'Aarav Kumar',
    centreId: 'awc-04',
    centreName: 'AWC-04 Rampur',
    priority: 'URGENT_HUMAN_REVIEW',
    priorityLabel: 'Urgent Human Review',
    actionType: 'CLINICAL_REFERRAL',
    actionLabel: 'PHC Pediatric Referral',
    status: 'In Progress',
    assignedTo: { id: 'stf-01', name: 'Suman Devi', role: 'Anganwadi Worker', designation: 'AWW' },
    assignedBy: 'Ritu Singh (Supervisor)',
    dueDate: '2026-11-28', // Past date relative to 2026-11-29 -> Overdue
    notes: 'Child shows acute deceleration (-0.30 kg gain deficit vs WHO 5th pct) and SAM cutoff transition. Coordinated with PHC pediatrician.',
    createdAt: '2026-11-24T09:30:00Z',
    updatedAt: '2026-11-25T11:00:00Z',
    history: [
      {
        timestamp: '2026-11-24T09:30:00Z',
        action: 'CREATED',
        author: 'Ritu Singh (Supervisor)',
        note: 'Initial urgent follow-up task generated from faltering trajectory trigger.',
      },
      {
        timestamp: '2026-11-25T11:00:00Z',
        action: 'STATUS_UPDATE',
        author: 'Suman Devi (AWW)',
        note: 'Visited mother Savita Devi. Mother confirmed recent viral illness. PHC visit scheduled.',
      },
    ],
  },
  {
    id: 'fup-2026-002',
    childRefId: 'CHD-UP-24-0102',
    childName: 'Pari Sharma',
    centreId: 'awc-04',
    centreName: 'AWC-04 Rampur',
    priority: 'URGENT_HUMAN_REVIEW',
    priorityLabel: 'Urgent Human Review',
    actionType: 'HOME_VISIT',
    actionLabel: 'Home Visit & Feeding Assessment',
    status: 'Pending',
    assignedTo: { id: 'stf-01', name: 'Suman Devi', role: 'Anganwadi Worker', designation: 'AWW' },
    assignedBy: 'Ritu Singh (Supervisor)',
    dueDate: '2026-12-04', // Upcoming
    notes: 'Severe acute malnutrition flag. Review dietary intake frequency and energy density.',
    createdAt: '2026-11-23T14:15:00Z',
    updatedAt: '2026-11-23T14:15:00Z',
    history: [
      {
        timestamp: '2026-11-23T14:15:00Z',
        action: 'CREATED',
        author: 'Ritu Singh (Supervisor)',
        note: 'Follow-up created for SAM evaluation.',
      },
    ],
  },
  {
    id: 'fup-2026-003',
    childRefId: 'CHD-UP-24-0113',
    childName: 'Rudra Pratap',
    centreId: 'awc-08',
    centreName: 'AWC-08 Chitaipur',
    priority: 'URGENT_HUMAN_REVIEW',
    priorityLabel: 'Urgent Human Review',
    actionType: 'MEASUREMENT_VERIFICATION',
    actionLabel: 'Measurement Verification & Re-weighing',
    status: 'Pending',
    assignedTo: { id: 'stf-03', name: 'Anita Gupta', role: 'Anganwadi Worker', designation: 'AWW' },
    assignedBy: 'Ritu Singh (Supervisor)',
    dueDate: '2026-12-02',
    notes: 'Verify recumbent length measurement technique and recalibrate weighing scale.',
    createdAt: '2026-11-24T10:00:00Z',
    updatedAt: '2026-11-24T10:00:00Z',
    history: [
      {
        timestamp: '2026-11-24T10:00:00Z',
        action: 'CREATED',
        author: 'Ritu Singh (Supervisor)',
        note: 'Verification task created after technique warning was flagged.',
      },
    ],
  },
  {
    id: 'fup-2026-004',
    childRefId: 'CHD-UP-24-0103',
    childName: 'Devansh Yadav',
    centreId: 'awc-04',
    centreName: 'AWC-04 Rampur',
    priority: 'FOLLOW_UP_ATTENTION',
    priorityLabel: 'Follow-up Attention',
    actionType: 'THR_RATION_CHECK',
    actionLabel: 'Take-Home Ration & IFA Compliance Review',
    status: 'Completed',
    assignedTo: { id: 'stf-01', name: 'Suman Devi', role: 'Anganwadi Worker', designation: 'AWW' },
    assignedBy: 'Ritu Singh (Supervisor)',
    dueDate: '2026-11-26',
    notes: 'Moderate underweight check. Mother received dietary counselling and supplemental ration distribution.',
    createdAt: '2026-11-20T08:00:00Z',
    updatedAt: '2026-11-26T16:00:00Z',
    history: [
      {
        timestamp: '2026-11-20T08:00:00Z',
        action: 'CREATED',
        author: 'Ritu Singh (Supervisor)',
        note: 'Routine follow-up created.',
      },
      {
        timestamp: '2026-11-26T16:00:00Z',
        action: 'COMPLETED',
        author: 'Suman Devi (AWW)',
        note: 'Completed home visit. Diet diversity score improved to 4 groups.',
      },
    ],
  },
];

const STORAGE_KEY = 'suposhit_supervisor_followups';

let memoryStorage = null;

function loadFromStorage() {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
  } catch {}
  if (memoryStorage !== null) {
    return [...memoryStorage];
  }
  return [...INITIAL_FOLLOW_UPS];
}

function saveToStorage(items) {
  memoryStorage = [...items];
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  } catch (e) {
    console.warn('[FollowUpService] Failed to save follow-ups to localStorage:', e);
  }
}

// In-memory working copy
let followUpsStore = loadFromStorage();

/**
 * Check if a follow-up is overdue relative to reference date.
 * Default reference date is today (2026-11-29).
 */
export function checkIsOverdue(followUp, referenceDate = '2026-11-29') {
  if (!followUp || followUp.status === FOLLOW_UP_STATUS.COMPLETED) return false;
  if (!followUp.dueDate) return false;

  const due = new Date(followUp.dueDate);
  due.setHours(23, 59, 59, 999);
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);

  return due.getTime() < ref.getTime();
}

/**
 * Compute the effective status of a follow-up, accounting for overdue dates.
 */
export function getEffectiveStatus(followUp, referenceDate = '2026-11-29') {
  if (!followUp) return 'None';
  if (followUp.status === FOLLOW_UP_STATUS.COMPLETED) {
    return FOLLOW_UP_STATUS.COMPLETED;
  }
  if (checkIsOverdue(followUp, referenceDate)) {
    return FOLLOW_UP_STATUS.OVERDUE;
  }
  return followUp.status || FOLLOW_UP_STATUS.PENDING;
}

export const supervisorFollowUpService = {
  /**
   * Retrieve all follow-up tasks with dynamic overdue resolution.
   */
  async getAllFollowUps(referenceDate = '2026-11-29') {
    await new Promise((r) => setTimeout(r, 60));
    return followUpsStore.map((f) => ({
      ...f,
      effectiveStatus: getEffectiveStatus(f, referenceDate),
      isOverdue: checkIsOverdue(f, referenceDate),
    }));
  },

  /**
   * Retrieve follow-up tasks for a specific child.
   */
  async getFollowUpsByChild(childRefId, referenceDate = '2026-11-29') {
    await new Promise((r) => setTimeout(r, 40));
    return followUpsStore
      .filter((f) => f.childRefId === childRefId)
      .map((f) => ({
        ...f,
        effectiveStatus: getEffectiveStatus(f, referenceDate),
        isOverdue: checkIsOverdue(f, referenceDate),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Retrieve follow-up tasks for a specific centre.
   */
  async getFollowUpsByCentre(centreId, referenceDate = '2026-11-29') {
    await new Promise((r) => setTimeout(r, 50));
    return followUpsStore
      .filter((f) => f.centreId === centreId)
      .map((f) => ({
        ...f,
        effectiveStatus: getEffectiveStatus(f, referenceDate),
        isOverdue: checkIsOverdue(f, referenceDate),
      }));
  },

  /**
   * Force reload store from localStorage (or fallback).
   */
  reloadFromStorage() {
    followUpsStore = loadFromStorage();
    return followUpsStore;
  },

  /**
   * Reset store to initial mock state (useful for test resets).
   */
  resetStore() {
    memoryStorage = null;
    followUpsStore = [...INITIAL_FOLLOW_UPS];
    saveToStorage(followUpsStore);
    return followUpsStore;
  },

  /**
   * Create a new follow-up task.
   */
  async createFollowUp(payload) {
    await new Promise((r) => setTimeout(r, 120));
    const {
      childRefId,
      childName,
      centreId,
      centreName,
      priority = 'FOLLOW_UP_ATTENTION',
      priorityLabel = 'Follow-up Attention',
      actionType = 'HOME_VISIT',
      assignedTo,
      assignedBy = 'Supervisor',
      dueDate,
      notes = '',
    } = payload;

    const actionMeta = FOLLOW_UP_ACTION_TYPES.find((a) => a.value === actionType);

    const newFollowUp = {
      id: `fup-${Date.now()}`,
      childRefId,
      childName,
      centreId,
      centreName,
      priority,
      priorityLabel,
      actionType,
      actionLabel: actionMeta ? actionMeta.label : actionType,
      status: FOLLOW_UP_STATUS.PENDING,
      assignedTo: assignedTo || AVAILABLE_STAFF[0],
      assignedBy,
      dueDate,
      notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [
        {
          timestamp: new Date().toISOString(),
          action: 'CREATED',
          author: assignedBy,
          note: notes || 'Follow-up task created.',
        },
      ],
    };

    followUpsStore = [newFollowUp, ...followUpsStore];
    saveToStorage(followUpsStore);

    return {
      ...newFollowUp,
      effectiveStatus: getEffectiveStatus(newFollowUp),
      isOverdue: checkIsOverdue(newFollowUp),
    };
  },

  /**
   * Update follow-up status (e.g. Pending -> In Progress -> Completed).
   */
  async updateFollowUpStatus(followUpId, { status, note, updatedBy = 'Supervisor' }) {
    await new Promise((r) => setTimeout(r, 100));
    const idx = followUpsStore.findIndex((f) => f.id === followUpId);
    if (idx === -1) {
      throw new Error(`Follow-up record not found for id: ${followUpId}`);
    }

    const current = followUpsStore[idx];
    const updated = {
      ...current,
      status,
      updatedAt: new Date().toISOString(),
      history: [
        ...current.history,
        {
          timestamp: new Date().toISOString(),
          action: `STATUS_CHANGE_TO_${status.toUpperCase().replace(/\s+/g, '_')}`,
          author: updatedBy,
          note: note || `Status changed from ${current.status} to ${status}.`,
        },
      ],
    };

    followUpsStore[idx] = updated;
    saveToStorage(followUpsStore);

    return {
      ...updated,
      effectiveStatus: getEffectiveStatus(updated),
      isOverdue: checkIsOverdue(updated),
    };
  },

  /**
   * Reassign staff member to follow-up task.
   */
  async assignStaff(followUpId, { staffMember, updatedBy = 'Supervisor', note }) {
    await new Promise((r) => setTimeout(r, 100));
    const idx = followUpsStore.findIndex((f) => f.id === followUpId);
    if (idx === -1) {
      throw new Error(`Follow-up record not found for id: ${followUpId}`);
    }

    const current = followUpsStore[idx];
    const updated = {
      ...current,
      assignedTo: staffMember,
      updatedAt: new Date().toISOString(),
      history: [
        ...current.history,
        {
          timestamp: new Date().toISOString(),
          action: 'STAFF_REASSIGNMENT',
          author: updatedBy,
          note: note || `Reassigned to ${staffMember.name} (${staffMember.role}).`,
        },
      ],
    };

    followUpsStore[idx] = updated;
    saveToStorage(followUpsStore);

    return {
      ...updated,
      effectiveStatus: getEffectiveStatus(updated),
      isOverdue: checkIsOverdue(updated),
    };
  },

  /**
   * Get available staff members for assignment.
   */
  getAvailableStaff(centreId = null) {
    if (!centreId || centreId === 'all') {
      return [...AVAILABLE_STAFF];
    }
    return AVAILABLE_STAFF.filter((s) => s.centreId === centreId || s.centreId === 'all');
  },

  /**
   * Compute follow-up summary statistics.
   */
  async getFollowUpStats(centreId = null) {
    const list = centreId && centreId !== 'all'
      ? followUpsStore.filter((f) => f.centreId === centreId)
      : followUpsStore;

    const total = list.length;
    const completed = list.filter((f) => f.status === FOLLOW_UP_STATUS.COMPLETED).length;
    const pending = list.filter((f) => f.status === FOLLOW_UP_STATUS.PENDING && !checkIsOverdue(f)).length;
    const inProgress = list.filter((f) => f.status === FOLLOW_UP_STATUS.IN_PROGRESS && !checkIsOverdue(f)).length;
    const overdue = list.filter((f) => checkIsOverdue(f)).length;
    const unresolved = pending + inProgress + overdue;

    return {
      total,
      completed,
      pending,
      inProgress,
      overdue,
      unresolved,
    };
  },

  /**
   * Reset store to initial mock state (useful for tests or demo resets).
   */
  resetStore() {
    followUpsStore = [...INITIAL_FOLLOW_UPS];
    saveToStorage(followUpsStore);
  },
};

export default supervisorFollowUpService;
