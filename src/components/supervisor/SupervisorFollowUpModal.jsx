import React, { useState, useEffect } from 'react';
import {
  X,
  ClipboardList,
  Calendar,
  User,
  Clock,
  CheckCircle2,
  AlertTriangle,
  History,
  Send,
  Building2,
  ShieldAlert,
  Save,
  WifiOff,
  Trash2,
  Edit3,
  Check,
} from 'lucide-react';
import {
  supervisorFollowUpService,
  FOLLOW_UP_STATUS,
  FOLLOW_UP_ACTION_TYPES,
  AVAILABLE_STAFF,
} from '../../services/supervisorFollowUpService';
import { followUpDraftService, FOLLOW_UP_ACTION_CATEGORIES } from '../../services/followUpDraftService';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useAuthStore } from '../../store/useAuthStore';

export const SupervisorFollowUpModal = ({
  isOpen = false,
  onClose,
  child = null,
  onFollowUpSaved,
  initialDraft = null,
}) => {
  const { isOffline } = useNetworkStatus();
  const { user } = useAuthStore();
  const userScope = { userId: user?.id || 'usr_supervisor_001' };

  const [staffId, setStaffId] = useState('');
  const [actionType, setActionType] = useState('HOME_VISIT');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Pending');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [existingFollowUps, setExistingFollowUps] = useState([]);
  const [activeTab, setActiveTab] = useState('form'); // 'form' | 'history' | 'draft_saved'
  const [savedDraftInfo, setSavedDraftInfo] = useState(null);
  const [draftError, setDraftError] = useState(null);
  const [editingDraftId, setEditingDraftId] = useState(null);

  useEffect(() => {
    if (child && isOpen) {
      setDraftError(null);
      setSavedDraftInfo(null);

      if (initialDraft) {
        // Resuming an existing draft
        setEditingDraftId(initialDraft.draftId);
        setStaffId(initialDraft.assignedTo?.id || AVAILABLE_STAFF[0].id);
        setActionType(initialDraft.actionType || 'HOME_VISIT');
        setDueDate(initialDraft.dueDate || '');
        setStatus(initialDraft.status || 'Pending');
        setNotes(initialDraft.notes || '');
        setActiveTab('form');
      } else {
        setEditingDraftId(null);
        // Find staff in child's centre if available
        const staffInCentre = AVAILABLE_STAFF.find((s) => s.centreId === child.centreId);
        setStaffId(staffInCentre ? staffInCentre.id : AVAILABLE_STAFF[0].id);

        // Default due date: 7 days from reference date (2026-12-06)
        const d = new Date('2026-11-29');
        d.setDate(d.getDate() + 7);
        setDueDate(d.toISOString().split('T')[0]);

        setActionType('HOME_VISIT');
        setStatus(child.activeFollowUp?.status || 'Pending');
        setNotes('');
        setActiveTab('form');
      }

      // Load existing child follow-up tasks & history
      supervisorFollowUpService.getFollowUpsByChild(child.refId).then((list) => {
        setExistingFollowUps(list);
        if (!initialDraft && list.length > 0 && list[0].status !== FOLLOW_UP_STATUS.COMPLETED) {
          const current = list[0];
          setStaffId(current.assignedTo?.id || AVAILABLE_STAFF[0].id);
          setActionType(current.actionType || 'HOME_VISIT');
          setDueDate(current.dueDate || '');
          setStatus(current.status || 'Pending');
        }
      });
    }
  }, [child, isOpen, initialDraft]);

  if (!isOpen || !child) return null;

  const currentTask = existingFollowUps.length > 0 ? existingFollowUps[0] : null;

  // Handle Save as Offline Local Draft
  const handleSaveLocalDraft = async () => {
    setIsSavingDraft(true);
    setDraftError(null);

    try {
      const selectedStaff = AVAILABLE_STAFF.find((s) => s.id === staffId) || AVAILABLE_STAFF[0];
      const selectedCategory = FOLLOW_UP_ACTION_CATEGORIES.find((c) => c.value === actionType);

      const followUpData = {
        actionType,
        actionLabel: selectedCategory ? selectedCategory.label : actionType,
        dueDate,
        priority: child.operationalPriority || 'FOLLOW_UP_ATTENTION',
        priorityLabel: child.priorityMeta?.label || 'Follow-up Attention',
        assignedTo: selectedStaff,
        assignedBy: user?.name ? `${user.name} (Supervisor)` : 'Ritu Singh (Supervisor)',
        notes,
      };

      // Ensure child object has demo metadata
      const childWithProvenance = {
        ...child,
        isSynthetic: true,
        dataEnvironment: 'synthetic_demo',
        syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
      };

      let result;
      if (editingDraftId) {
        result = await followUpDraftService.updateDraft(
          editingDraftId,
          {
            ...followUpData,
            childRefId: child.refId,
          },
          userScope
        );
      } else {
        result = await followUpDraftService.saveDraft({
          followUpData,
          child: childWithProvenance,
          userScope,
        });
      }

      setSavedDraftInfo(result);
      setActiveTab('draft_saved');
      if (onFollowUpSaved) {
        onFollowUpSaved();
      }
    } catch (err) {
      console.error('[FollowUpModal] Local draft save failed:', err);
      setDraftError(err.message || 'Unable to save follow-up draft to local storage.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const selectedStaff = AVAILABLE_STAFF.find((s) => s.id === staffId) || AVAILABLE_STAFF[0];

      if (currentTask && currentTask.status !== FOLLOW_UP_STATUS.COMPLETED) {
        // Update existing task
        await supervisorFollowUpService.updateFollowUpStatus(currentTask.id, {
          status,
          note: notes || `Follow-up updated by Sector Supervisor. Action: ${actionType}. Due: ${dueDate}.`,
          updatedBy: 'Ritu Singh (Supervisor)',
        });
        if (currentTask.assignedTo?.id !== staffId) {
          await supervisorFollowUpService.assignStaff(currentTask.id, {
            staffMember: selectedStaff,
            updatedBy: 'Ritu Singh (Supervisor)',
            note: `Reassigned to ${selectedStaff.name} (${selectedStaff.role}).`,
          });
        }
      } else {
        // Create new task
        await supervisorFollowUpService.createFollowUp({
          childRefId: child.refId,
          childName: child.name,
          centreId: child.centreId,
          centreName: child.centreName,
          priority: child.operationalPriority,
          priorityLabel: child.priorityMeta?.label || 'Follow-up Attention',
          actionType,
          assignedTo: selectedStaff,
          assignedBy: 'Ritu Singh (Supervisor)',
          dueDate,
          notes: notes || `Follow-up initiated for ${child.name}. Reason: ${child.primaryReason}`,
        });
      }

      if (onFollowUpSaved) {
        onFollowUpSaved();
      }
      onClose();
    } catch (err) {
      console.error('[FollowUpModal] Submission failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="followup-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#167D52]/10 text-[#167D52]">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 id="followup-modal-title" className="text-base font-bold text-slate-900">
                Supervisor Follow-up Management
              </h2>
              <p className="text-xs text-slate-500">
                Assign and trace frontline supervisory actions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Child Context Banner */}
        <div className="px-6 py-3 bg-[#EAF6F0] border-b border-[#9DD2BC]/40 flex items-center justify-between text-xs">
          <div>
            <div className="font-bold text-slate-900">
              {child.name} <span className="font-mono text-[#167D52]">({child.refId})</span>
            </div>
            <div className="text-slate-600">
              {child.ageDisplay} • {child.centreName}
            </div>
          </div>
          <div className="text-right">
            <span className="font-bold text-slate-800 uppercase text-[10px] block">
              Priority Status
            </span>
            <span className="font-semibold text-rose-700">
              {child.priorityMeta?.label || child.operationalPriority}
            </span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 px-6 pt-2 bg-white text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'form'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {editingDraftId ? 'Edit Local Draft' : currentTask ? 'Update Action Task' : 'New Follow-up Task'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Audit History ({existingFollowUps.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs">
          {activeTab === 'form' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Prioritization Explanation Alert */}
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 leading-snug">
                <span className="font-bold block mb-0.5">Evidence for Review:</span>
                {child.primaryReason}
              </div>

              {/* Action Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Required Action Type
                </label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                >
                  {FOLLOW_UP_ACTION_TYPES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Staff Member Assignment */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Assign Frontline Staff Member
                </label>
                <select
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                >
                  {AVAILABLE_STAFF.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.designation} – {s.centreName})
                    </option>
                  ))}
                </select>
              </div>

              {/* Grid: Due Date & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                    className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Workflow Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>

              {/* Action Notes / Supervisor Guidance */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Supervisor Notes & Instructions
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record specific feeding counselling advice, home visit instructions, or pediatrician checkup notes..."
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                />
              </div>

              {/* Simulation Notice Disclaimer */}
              <div className="p-2.5 rounded-lg bg-slate-100 text-[11px] text-slate-500 leading-normal">
                <span className="font-semibold text-slate-700">Frontend Workflow Notice:</span>{' '}
                This form records local follow-up actions and audit history. In this demonstrator build,
                no automated SMS alerts or external notifications are dispatched to workers or parents.
              </div>

              {/* Draft Error Callout */}
              {draftError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Draft Storage Error</span>
                    <span>{draftError}</span>
                  </div>
                </div>
              )}

              {/* Form Actions */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSaveLocalDraft}
                  disabled={isSubmitting || isSavingDraft || !dueDate}
                  className="w-full sm:w-auto px-3.5 py-2 border border-[#167D52] text-[#167D52] hover:bg-[#EAF6F0] font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingDraft ? 'Saving Draft...' : editingDraftId ? 'Update Local Draft' : 'Save as Local Draft'}</span>
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isOffline || isSubmitting}
                    title={isOffline ? 'Offline: Live submission requires internet. Use "Save as Local Draft".' : undefined}
                    className={`w-full sm:w-auto px-4 py-2 font-bold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-1.5 text-white ${
                      isOffline
                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                        : 'bg-[#167D52] hover:bg-[#126340]'
                    }`}
                  >
                    {isOffline ? (
                      <>
                        <WifiOff className="w-4 h-4 text-slate-400" />
                        <span>Submit (Offline)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isSubmitting ? 'Saving...' : 'Save Follow-up'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : activeTab === 'draft_saved' && savedDraftInfo ? (
            /* Local Draft Saved Confirmation State */
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-[#FBF8EF] border border-amber-300 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto shadow-sm">
                  <Save className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Saved Locally (Pending Synchronization)
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Follow-Up Draft Saved to Device
                </h3>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  This supervisory task draft is stored locally in IndexedDB. It has <strong>NOT</strong> been dispatched to frontline workers or added to official supervisor history.
                </p>
              </div>

              {/* Draft Overview Table */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Draft Reference ID:</span>
                  <span className="font-mono font-bold text-[#167D52]">{savedDraftInfo.draftId}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Action Type:</span>
                  <span className="font-semibold text-slate-800">{savedDraftInfo.actionLabel || savedDraftInfo.actionType}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Target Child:</span>
                  <span className="font-semibold text-slate-800">{savedDraftInfo.childName} ({savedDraftInfo.childRefId})</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Scheduled Due Date:</span>
                  <span className="font-mono text-slate-800">{savedDraftInfo.dueDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Assigned Frontline Staff:</span>
                  <span className="font-semibold text-slate-800">{savedDraftInfo.assignedTo?.name}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('form')}
                  className="px-3.5 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Resume Editing
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-[#167D52] hover:bg-[#126340] text-white font-bold rounded-lg transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* Audit Log View */
            <div className="space-y-4">
              {existingFollowUps.length === 0 ? (
                <p className="text-center text-slate-500 py-6">
                  No previous follow-up records found for this child.
                </p>
              ) : (
                existingFollowUps.map((task) => (
                  <div key={task.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs">
                        {task.actionLabel || task.actionType}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-200 text-slate-700">
                        {task.effectiveStatus || task.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600">
                      Assigned to: <strong className="text-slate-800">{task.assignedTo?.name}</strong> ({task.assignedTo?.role})
                      <br />
                      Due Date: <span className="font-mono text-slate-700">{task.dueDate}</span>
                    </div>

                    {task.notes && (
                      <p className="text-[11px] text-slate-600 italic bg-white p-2 rounded border border-slate-100">
                        "{task.notes}"
                      </p>
                    )}

                    {/* Timeline History */}
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Audit Trail:</span>
                      {(task.history || []).map((h, i) => (
                        <div key={i} className="text-[10px] text-slate-500 flex items-start gap-1.5">
                          <span className="font-mono text-slate-400 shrink-0">
                            {new Date(h.timestamp).toLocaleDateString()}
                          </span>
                          <span>
                            <strong>{h.author}:</strong> {h.note}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupervisorFollowUpModal;
