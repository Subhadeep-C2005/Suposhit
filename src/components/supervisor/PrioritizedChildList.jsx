import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  AlertOctagon,
  Clock,
  CheckCircle2,
  Info,
  Calendar,
  ExternalLink,
  ChevronRight,
  ClipboardList,
  Eye,
  Building2,
  Scale,
  Sparkles,
} from 'lucide-react';
import { SUPERVISOR_REVIEW_PRIORITY } from '../../services/supervisorDashboardService';
import { FOLLOW_UP_STATUS } from '../../services/supervisorFollowUpService';

export const PrioritizedChildList = ({
  children = [],
  onOpenDrilldown,
  onOpenFollowUpModal,
  onResetFilters,
}) => {
  if (!children || children.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center mb-3">
          <ClipboardList className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-800 mb-1">
          No Children Match Current Filters
        </h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
          No child records in your sector currently match the specified combination of centre, priority, signal type, and follow-up criteria.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#167D52] hover:bg-[#126340] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            Clear All Filters
          </button>
        )}
      </div>
    );
  }

  const getPriorityBadge = (priorityMeta) => {
    if (!priorityMeta) return null;
    switch (priorityMeta.code) {
      case 'URGENT_HUMAN_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertOctagon className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            Urgent Review
          </span>
        );
      case 'FOLLOW_UP_ATTENTION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            Follow-up Due
          </span>
        );
      case 'REVIEW_RECOMMENDED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200">
            <Scale className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            Quality Check
          </span>
        );
      case 'INFORMATIONAL':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-200">
            <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            Notice
          </span>
        );
      case 'ROUTINE_MONITORING':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Routine
          </span>
        );
    }
  };

  const getFollowUpStatusPill = (status) => {
    switch (status) {
      case FOLLOW_UP_STATUS.OVERDUE:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-300">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
            Overdue
          </span>
        );
      case FOLLOW_UP_STATUS.IN_PROGRESS:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
            In Progress
          </span>
        );
      case FOLLOW_UP_STATUS.PENDING:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            Pending
          </span>
        );
      case FOLLOW_UP_STATUS.COMPLETED:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Completed
          </span>
        );
      case 'Unassigned':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
            Unassigned
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Table Header Controls */}
      <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Prioritized Children Directory
          </h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#167D52]/10 text-[#167D52] font-semibold">
            {children.length} Records
          </span>
        </div>
        <p className="text-xs text-slate-500 hidden sm:block">
          Ordered by operational supervisory urgency & latest measurement date
        </p>
      </div>

      {/* Desktop / Tablet Data Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50/50">
              <th className="py-3 px-4">Priority</th>
              <th className="py-3 px-4">Child & Reference ID</th>
              <th className="py-3 px-4">Age / Sex</th>
              <th className="py-3 px-4">Centre</th>
              <th className="py-3 px-4">Latest Visit</th>
              <th className="py-3 px-4">Indicator</th>
              <th className="py-3 px-4">Follow-up</th>
              <th className="py-3 px-4">Reason for Prioritization</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {children.map((child) => (
              <tr
                key={child.id}
                className={`hover:bg-slate-50/80 transition-colors ${
                  child.operationalPriority === 'URGENT_HUMAN_REVIEW'
                    ? 'bg-rose-50/20'
                    : child.operationalPriority === 'FOLLOW_UP_ATTENTION'
                    ? 'bg-amber-50/15'
                    : ''
                }`}
              >
                {/* 1. Review Priority Badge */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {getPriorityBadge(child.priorityMeta)}
                </td>

                {/* 2. Child Name & Reference ID */}
                <td className="py-3.5 px-4">
                  <div className="font-bold text-slate-900 line-clamp-1">
                    {child.name}
                  </div>
                  <div className="text-[11px] text-[#167D52] font-mono font-medium">
                    {child.refId}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    M: {child.motherName || 'Unknown'}
                  </div>
                </td>

                {/* 3. Age & Gender */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="font-medium text-slate-700">{child.ageDisplay}</span>
                  <div className="text-[11px] text-slate-500">{child.gender}</div>
                </td>

                {/* 4. Centre */}
                <td className="py-3.5 px-4">
                  <div className="font-medium text-slate-800 line-clamp-1">
                    {child.centreName}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {child.centreId}
                  </div>
                </td>

                {/* 5. Latest Measurement Date & Values */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <div className="font-medium text-slate-800">
                    {child.lastMeasurementDate}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {child.latestWeightKg} kg • {child.latestHeightCm} cm
                  </div>
                </td>

                {/* 6. Relevant Indicator */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                    {child.relevantIndicator}
                  </span>
                </td>

                {/* 7. Follow-up Status */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {getFollowUpStatusPill(child.followUpStatus)}
                  {child.activeFollowUp?.dueDate && (
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Due: {child.activeFollowUp.dueDate}
                    </div>
                  )}
                </td>

                {/* 8. Reason for Prioritization (Transparent Explanation) */}
                <td className="py-3.5 px-4 max-w-xs">
                  <p className="text-[11px] text-slate-600 leading-snug line-clamp-2" title={child.primaryReason}>
                    {child.primaryReason}
                  </p>
                  {child.hasQualityWarning && (
                    <span className="inline-block mt-1 text-[10px] text-indigo-700 font-medium bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                      Measurement Check Flagged
                    </span>
                  )}
                </td>

                {/* 9. Actions */}
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenDrilldown && onOpenDrilldown(child)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-[#167D52] hover:bg-[#EAF6F0] rounded-md transition-colors"
                      title="Open Supervisor Drilldown Drawer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenFollowUpModal && onOpenFollowUpModal(child)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                      title="Assign or update follow-up task"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-slate-500" />
                      <span>Task</span>
                    </button>

                    <Link
                      to={`/children/${child.refId}`}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                      title="Open Full Profile Page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List View (< md viewport) */}
      <div className="block md:hidden divide-y divide-slate-100">
        {children.map((child) => (
          <div key={child.id} className="p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900 text-sm">{child.name}</div>
                <div className="text-xs font-mono text-[#167D52]">{child.refId}</div>
              </div>
              <div className="flex flex-col items-end gap-1">
                {getPriorityBadge(child.priorityMeta)}
                {getFollowUpStatusPill(child.followUpStatus)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg">
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Age & Gender</span>
                {child.ageDisplay} • {child.gender}
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Centre</span>
                {child.centreName}
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Latest Visit</span>
                {child.lastMeasurementDate}
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block uppercase font-bold">Indicator</span>
                {child.relevantIndicator}
              </div>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50/50 p-2 rounded border border-slate-100">
              <span className="text-[10px] font-bold text-slate-500 block uppercase mb-0.5">
                Prioritization Reason:
              </span>
              <p className="line-clamp-3">{child.primaryReason}</p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => onOpenDrilldown && onOpenDrilldown(child)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#EAF6F0] text-[#167D52] rounded-lg"
              >
                <Eye className="w-3.5 h-3.5" />
                Review Details
              </button>

              <button
                type="button"
                onClick={() => onOpenFollowUpModal && onOpenFollowUpModal(child)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                Follow-up Task
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PrioritizedChildList;
