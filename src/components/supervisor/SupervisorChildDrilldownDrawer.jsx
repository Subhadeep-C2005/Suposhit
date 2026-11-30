import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  ExternalLink,
  Calendar,
  AlertTriangle,
  AlertOctagon,
  Clock,
  CheckCircle2,
  Scale,
  Ruler,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  Building2,
  User,
  ShieldAlert,
  Info,
  Activity,
  Award,
} from 'lucide-react';
import { getChildProfile } from '../../services/childService';
import { computeLongitudinalTrajectory } from '../../services/growthTrajectoryService';

export const SupervisorChildDrilldownDrawer = ({
  isOpen = false,
  onClose,
  child = null,
  onOpenFollowUpModal,
}) => {
  const [profileData, setProfileData] = useState(null);
  const [trajectoryData, setTrajectoryData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('signals'); // 'signals' | 'trajectory' | 'history'

  useEffect(() => {
    if (child && isOpen) {
      setIsLoading(true);
      setError(null);
      getChildProfile(child.refId)
        .then((data) => {
          setProfileData(data);
          const trajectory = computeLongitudinalTrajectory({
            child: data.child,
            measurements: data.measurements || [],
          });
          setTrajectoryData(trajectory);
        })
        .catch((err) => {
          console.error('[ChildDrilldownDrawer] Failed to fetch profile:', err);
          setError('Unable to retrieve child profile and longitudinal measurements from registry.');
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [child, isOpen]);

  if (!isOpen || !child) return null;

  const measurements = profileData?.measurements || [];
  const signals = trajectoryData?.signals || [];
  const visits = trajectoryData?.visits || [];
  const latestVisit = visits.length > 0 ? visits[visits.length - 1] : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex justify-end animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drilldown-drawer-title"
    >
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col overflow-hidden animate-slideInRight">
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#167D52] text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
              {child.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="drilldown-drawer-title" className="text-base font-bold text-slate-900">
                  {child.name}
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                  {child.refId}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {child.ageDisplay} • {child.gender} • Mother: {child.motherName || 'Unknown'} •{' '}
                <span className="font-medium text-slate-700">{child.centreName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Priority Evidence Banner */}
        <div
          className={`p-4 border-b text-xs flex items-start gap-3 ${
            child.operationalPriority === 'URGENT_HUMAN_REVIEW'
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : child.operationalPriority === 'FOLLOW_UP_ATTENTION'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-indigo-50 border-indigo-200 text-indigo-950'
          }`}
        >
          <div className="p-1 rounded-md bg-white/80 shrink-0 mt-0.5">
            {child.operationalPriority === 'URGENT_HUMAN_REVIEW' ? (
              <AlertOctagon className="w-4 h-4 text-rose-600" />
            ) : child.operationalPriority === 'FOLLOW_UP_ATTENTION' ? (
              <Clock className="w-4 h-4 text-amber-600" />
            ) : (
              <Scale className="w-4 h-4 text-indigo-600" />
            )}
          </div>
          <div className="flex-1">
            <div className="font-bold uppercase tracking-wider text-[11px] mb-0.5">
              Current Review Priority: {child.priorityMeta?.label || child.operationalPriority}
            </div>
            <p className="leading-snug">{child.primaryReason}</p>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-4 gap-2 p-3 bg-slate-50/50 border-b border-slate-200 text-center text-xs">
          <div className="bg-white p-2 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Weight</span>
            <span className="font-bold text-slate-900 text-sm">{child.latestWeightKg} kg</span>
          </div>
          <div className="bg-white p-2 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Height</span>
            <span className="font-bold text-slate-900 text-sm">{child.latestHeightCm} cm</span>
          </div>
          <div className="bg-white p-2 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Indicator</span>
            <span className="font-bold text-[#167D52] text-xs line-clamp-1">
              {child.relevantIndicator}
            </span>
          </div>
          <div className="bg-white p-2 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Trajectory</span>
            <span className="font-bold text-slate-800 text-xs">
              {child.trajectoryPattern}
            </span>
          </div>
        </div>

        {/* Tab Headers */}
        <div className="flex border-b border-slate-200 px-5 pt-2 bg-white text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('signals')}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'signals'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Detected Signals ({signals.length + (child.hasQualityWarning ? 1 : 0)})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('trajectory')}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'trajectory'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Growth Trajectory ({measurements.length} Visits)</span>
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
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Follow-up Status</span>
          </button>
        </div>

        {/* Drawer Body Content */}
        <div className="flex-1 overflow-y-auto p-5 text-xs space-y-4">
          {isLoading ? (
            <div className="py-12 text-center text-slate-400">
              <div className="w-6 h-6 border-2 border-[#167D52] border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              Loading child longitudinal records...
            </div>
          ) : error ? (
            <div className="p-8 text-center text-rose-800 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
              <AlertOctagon className="w-8 h-8 text-rose-600 mx-auto" />
              <p className="font-bold text-sm">Unable to Load Child Profile</p>
              <p className="text-[11px] text-rose-700 max-w-sm mx-auto">
                {error}
              </p>
            </div>
          ) : activeTab === 'signals' ? (
            /* TAB 1: DETECTED SIGNALS & QUALITY WARNINGS */
            <div className="space-y-3">
              {measurements.length === 0 ? (
                <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl space-y-1.5">
                  <Scale className="w-8 h-8 text-slate-400 mx-auto mb-1" />
                  <p className="font-semibold text-slate-800">No Historical Measurements Recorded</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    No growth monitoring visits are recorded for this child. Longitudinal trajectory analysis and faltering signal evaluation cannot be computed without measurements.
                  </p>
                </div>
              ) : measurements.length === 1 ? (
                <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl space-y-1.5">
                  <Info className="w-8 h-8 text-sky-500 mx-auto mb-1" />
                  <p className="font-semibold text-slate-800">Single Baseline Visit Recorded</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Only one monitoring visit is available. Longitudinal trajectory signals, growth velocity, and channel tracking require at least two sequential visits.
                  </p>
                </div>
              ) : signals.length === 0 && !child.hasQualityWarning ? (
                <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl space-y-1">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-1" />
                  <p className="font-semibold text-slate-800">No Concerning Signals Detected</p>
                  <p className="text-[11px] text-slate-500">
                    No concerning signals detected in the available records.
                  </p>
                </div>
              ) : (
                <>
                  {signals.map((sig, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${
                        sig.severity === 'CRITICAL' || sig.operationalPriority === 'URGENT_HUMAN_REVIEW'
                          ? 'bg-rose-50/70 border-rose-300 text-rose-950'
                          : 'bg-amber-50/70 border-amber-300 text-amber-950'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">{sig.title}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-white/80 border">
                          {sig.ruleType || 'Trajectory Engine'}
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug">
                        {sig.context?.detail || sig.criteriaText}
                      </p>
                      {sig.source && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          Source: {sig.source}
                        </div>
                      )}
                      {sig.workerGuidance && (
                        <div className="pt-1.5 border-t border-slate-200/60 text-[11px] font-medium text-slate-700">
                          <strong>Supervisor / Worker Action:</strong> {sig.workerGuidance}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Quality Warnings */}
                  {child.hasQualityWarning && (
                    <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/60 text-indigo-950 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">Phase 6B Measurement Validation Alert</span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-indigo-100 text-indigo-800">
                          Quality Check
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug">
                        A measurement plausibility or technique discrepancy was identified on recent records.
                        Verify equipment calibration and re-measure during the next supervisory visit.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : activeTab === 'trajectory' ? (
            /* TAB 2: GROWTH TRAJECTORY & MEASUREMENTS TABLE */
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-xl text-center">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Visits Monitored</span>
                  <span className="font-bold text-slate-900">{measurements.length}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Net Weight Gain</span>
                  <span className="font-bold text-slate-900">
                    +{trajectoryData?.summary?.netWeightGainKg ?? 0} kg
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Net Height Gain</span>
                  <span className="font-bold text-slate-900">
                    +{trajectoryData?.summary?.netHeightGainCm ?? 0} cm
                  </span>
                </div>
              </div>

              {/* Sequential Measurement History Table */}
              {visits.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <Scale className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="font-semibold text-slate-800">No Historical Measurements Available</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    This child record currently has no sequential anthropometric measurement visits recorded.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                        <th className="py-2 px-3">Date & Age</th>
                        <th className="py-2 px-3">Weight</th>
                        <th className="py-2 px-3">Height</th>
                        <th className="py-2 px-3">Interval Delta</th>
                        <th className="py-2 px-3">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visits.map((v, i) => (
                        <tr key={v.id || i} className="hover:bg-slate-50">
                          <td className="py-2 px-3">
                            <div className="font-bold text-slate-800">{v.date}</div>
                            <div className="text-[10px] text-slate-400">{v.ageDisplay || `${v.ageMonths}m`}</div>
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-800">{v.weightKg} kg</td>
                          <td className="py-2 px-3 text-slate-700">{v.heightCm} cm</td>
                          <td className="py-2 px-3">
                            {v.interval?.hasPrevious ? (
                              <div className="text-[11px]">
                                <span className={v.interval.deltaWeightKg >= 0 ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-bold'}>
                                  {v.interval.deltaWeightKg >= 0 ? '+' : ''}{v.interval.deltaWeightKg} kg
                                </span>
                                <div className="text-[10px] text-slate-400">
                                  {v.interval.daysElapsed} days
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[10px]">Baseline</span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                v.validationStatus === 'VALID'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {v.validationStatus || 'VALID'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            /* TAB 3: FOLLOW-UP STATUS & AUDIT */
            <div className="space-y-4">
              {child.activeFollowUp ? (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">
                      {child.activeFollowUp.actionLabel || child.activeFollowUp.actionType}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-[#167D52]/10 text-[#167D52]">
                      {child.activeFollowUp.effectiveStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] block uppercase font-bold">Assigned To</span>
                      {child.activeFollowUp.assignedTo?.name} ({child.activeFollowUp.assignedTo?.role})
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block uppercase font-bold">Due Date</span>
                      {child.activeFollowUp.dueDate}
                    </div>
                  </div>

                  {child.activeFollowUp.notes && (
                    <div className="p-2.5 bg-white rounded-lg border border-slate-200/80">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Notes:</span>
                      <p className="text-slate-700 italic">"{child.activeFollowUp.notes}"</p>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => onOpenFollowUpModal && onOpenFollowUpModal(child)}
                      className="w-full py-2 bg-[#167D52] hover:bg-[#126340] text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      Update Follow-up Task
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl space-y-3">
                  <p>No active follow-up task has been assigned for this child yet.</p>
                  <button
                    type="button"
                    onClick={() => onOpenFollowUpModal && onOpenFollowUpModal(child)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#167D52] text-white text-xs font-bold rounded-lg hover:bg-[#126340] transition-colors"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    Assign New Follow-up
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <Link
            to={`/children/${child.refId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#167D52] hover:bg-[#EAF6F0] rounded-lg border border-[#167D52]/30 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open Full Profile Page</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SupervisorChildDrilldownDrawer;
