import React from 'react';
import {
  Building2,
  Users,
  AlertTriangle,
  Clock,
  ArrowRight,
  Filter,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';

export const CentreMonitoringOverview = ({
  centreSummary = [],
  selectedCentre = 'all',
  onSelectCentre,
}) => {
  return (
    <div className="space-y-6">
      {/* Notice Banner */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-start gap-2.5">
        <Building2 className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-800">Administrative Monitoring Notice:</span>{' '}
          Centre aggregations reflect operational review priorities and pending follow-up assignments
          to guide supervisory visits. They do not represent worker performance rankings or health outcome claims.
        </div>
      </div>

      {/* Centre Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {centreSummary.map((c) => {
          const isSelected = selectedCentre === c.centreId;
          return (
            <div
              key={c.centreId}
              className={`bg-white rounded-xl border p-4.5 transition-all duration-200 shadow-xs flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-[#167D52] border-[#167D52]/40 bg-[#F4F9F6]'
                  : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {c.centreName}
                    </h3>
                    <div className="text-[11px] text-slate-500">
                      {c.village} • <span className="font-mono text-slate-400">{c.centreCode}</span>
                    </div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600 shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>

                <div className="text-xs text-slate-600 mb-3 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>Worker: <strong className="text-slate-800">{c.workerName}</strong></span>
                </div>

                {/* Key Metrics Breakdown */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Registered Children:
                    </span>
                    <strong className="text-slate-900">{c.totalChildren}</strong>
                  </div>

                  <div className="flex items-center justify-between text-rose-700">
                    <span className="flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                      Requiring Review:
                    </span>
                    <strong className="font-bold">{c.requiringReview}</strong>
                  </div>

                  <div className="flex items-center justify-between text-amber-700">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      Pending Follow-ups:
                    </span>
                    <strong className="font-semibold">{c.pendingFollowUps}</strong>
                  </div>

                  <div className="flex items-center justify-between text-red-700">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                      Overdue Follow-ups:
                    </span>
                    <strong className={`font-bold ${c.overdueFollowUps > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                      {c.overdueFollowUps}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => onSelectCentre && onSelectCentre(isSelected ? 'all' : c.centreId)}
                className={`mt-4 w-full py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-[#167D52] text-white hover:bg-[#126340]'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{isSelected ? 'Viewing Filtered Children' : 'Filter Children in Centre'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Centre Summary Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Sector Centres Supervision Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50/50">
                <th className="py-3 px-4">Centre Name & Code</th>
                <th className="py-3 px-4">Village / Sector</th>
                <th className="py-3 px-4">Assigned Worker</th>
                <th className="py-3 px-4 text-center">Registered</th>
                <th className="py-3 px-4 text-center">Urgent Review</th>
                <th className="py-3 px-4 text-center">Follow-up Due</th>
                <th className="py-3 px-4 text-center">Quality Checks</th>
                <th className="py-3 px-4 text-center">Pending Tasks</th>
                <th className="py-3 px-4 text-center">Overdue Tasks</th>
                <th className="py-3 px-4 text-right">Quick Filter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {centreSummary.map((c) => (
                <tr key={c.centreId} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {c.centreName}
                    <div className="text-[10px] text-slate-400 font-mono font-normal">
                      {c.centreCode}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{c.village}</td>
                  <td className="py-3 px-4 text-slate-700 font-medium">{c.workerName}</td>
                  <td className="py-3 px-4 text-center font-bold text-slate-900">{c.totalChildren}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded font-bold ${c.urgentCount > 0 ? 'bg-rose-100 text-rose-800' : 'text-slate-400'}`}>
                      {c.urgentCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded font-semibold ${c.followUpCount > 0 ? 'bg-amber-100 text-amber-800' : 'text-slate-400'}`}>
                      {c.followUpCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded font-semibold ${c.qualityCount > 0 ? 'bg-indigo-100 text-indigo-800' : 'text-slate-400'}`}>
                      {c.qualityCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center text-slate-700 font-semibold">{c.pendingFollowUps}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`font-bold ${c.overdueFollowUps > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                      {c.overdueFollowUps}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectCentre && onSelectCentre(selectedCentre === c.centreId ? 'all' : c.centreId)}
                      className="px-2.5 py-1 text-xs font-semibold text-[#167D52] hover:bg-[#EAF6F0] rounded transition-colors"
                    >
                      {selectedCentre === c.centreId ? 'Clear Filter' : 'Filter'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CentreMonitoringOverview;
