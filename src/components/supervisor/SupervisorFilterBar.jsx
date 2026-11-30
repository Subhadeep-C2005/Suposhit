import React, { useState } from 'react';
import {
  Search,
  Filter,
  RotateCcw,
  Calendar,
  Building2,
  ChevronDown,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { AGE_GROUP_OPTIONS } from '../../data/mockChildRegistryData';

export const SupervisorFilterBar = ({
  filters,
  onChangeFilter,
  onResetFilters,
  availableCentres = [],
  availableSignalTypes = [],
  totalFiltered = 0,
  totalUnfiltered = 0,
}) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const priorityOptions = [
    { value: 'all', label: 'All Review Priorities' },
    { value: 'URGENT_HUMAN_REVIEW', label: 'Urgent Human Review' },
    { value: 'FOLLOW_UP_ATTENTION', label: 'Follow-up Attention' },
    { value: 'REVIEW_RECOMMENDED', label: 'Review Recommended' },
    { value: 'INFORMATIONAL', label: 'Informational Notice' },
    { value: 'ROUTINE_MONITORING', label: 'Routine Monitoring' },
  ];

  const followUpStatusOptions = [
    { value: 'all', label: 'All Follow-up States' },
    { value: 'Pending', label: 'Pending' },
    { value: 'In Progress', label: 'In Progress' },
    { value: 'Completed', label: 'Completed' },
    { value: 'Overdue', label: 'Overdue' },
    { value: 'Unassigned', label: 'Unassigned' },
  ];

  // Count active non-default filters
  const activeCount = [
    filters.search,
    filters.centre !== 'all' ? filters.centre : null,
    filters.ageGroup !== 'all' ? filters.ageGroup : null,
    filters.priority !== 'all' ? filters.priority : null,
    filters.signalType !== 'all' ? filters.signalType : null,
    filters.followUpStatus !== 'all' ? filters.followUpStatus : null,
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs mb-6">
      {/* Primary Toolbar Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChangeFilter('search', e.target.value)}
            placeholder="Search by child name, reference ID (e.g. CHD-UP-24-0101), or mother's name..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#167D52] focus:border-transparent transition-all"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChangeFilter('search', '')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              aria-label="Clear search query"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Dropdown: Centre */}
        <div className="w-full md:w-56 shrink-0">
          <select
            value={filters.centre}
            onChange={(e) => onChangeFilter('centre', e.target.value)}
            className="w-full py-2 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#167D52]"
            aria-label="Filter by Anganwadi Centre"
          >
            {availableCentres.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Dropdown: Priority */}
        <div className="w-full md:w-52 shrink-0">
          <select
            value={filters.priority}
            onChange={(e) => onChangeFilter('priority', e.target.value)}
            className="w-full py-2 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#167D52]"
            aria-label="Filter by Operational Review Priority"
          >
            {priorityOptions.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Toggle Advanced Filters Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border transition-colors ${
              isAdvancedOpen || activeCount > 0
                ? 'bg-[#EAF6F0] border-[#9DD2BC] text-[#167D52]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>More Filters</span>
            {activeCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#167D52] text-white text-[11px] font-bold flex items-center justify-center ml-0.5">
                {activeCount}
              </span>
            )}
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-sm text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="Reset all filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs font-semibold">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filters Expandable Drawer */}
      {isAdvancedOpen && (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-fadeIn">
          {/* Follow-up Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Follow-up Status
            </label>
            <select
              value={filters.followUpStatus}
              onChange={(e) => onChangeFilter('followUpStatus', e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
            >
              {followUpStatusOptions.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Age Group */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Age Group
            </label>
            <select
              value={filters.ageGroup}
              onChange={(e) => onChangeFilter('ageGroup', e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
            >
              {AGE_GROUP_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          {/* Signal Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Specific Growth Signal
            </label>
            <select
              value={filters.signalType}
              onChange={(e) => onChangeFilter('signalType', e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
            >
              {availableSignalTypes.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Latest Measurement Date
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => onChangeFilter('dateFrom', e.target.value)}
                className="w-1/2 py-1 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                title="Date From"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => onChangeFilter('dateTo', e.target.value)}
                className="w-1/2 py-1 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                title="Date To"
              />
            </div>
          </div>
        </div>
      )}

      {/* Active Filter Tags & Count Bar */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-700">
            Showing <strong className="text-slate-900">{totalFiltered}</strong> of{' '}
            <strong>{totalUnfiltered}</strong> children
          </span>
          {totalFiltered < totalUnfiltered && (
            <span className="text-[11px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md border border-amber-200">
              Filtered subset
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {filters.centre !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px]">
                Centre: {availableCentres.find((c) => c.id === filters.centre)?.name || filters.centre}
                <X className="w-3 h-3 cursor-pointer hover:text-slate-900" onClick={() => onChangeFilter('centre', 'all')} />
              </span>
            )}
            {filters.priority !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px]">
                Priority: {priorityOptions.find((p) => p.value === filters.priority)?.label}
                <X className="w-3 h-3 cursor-pointer hover:text-slate-900" onClick={() => onChangeFilter('priority', 'all')} />
              </span>
            )}
            {filters.followUpStatus !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px]">
                Status: {filters.followUpStatus}
                <X className="w-3 h-3 cursor-pointer hover:text-slate-900" onClick={() => onChangeFilter('followUpStatus', 'all')} />
              </span>
            )}
            {filters.signalType !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px]">
                Signal: {availableSignalTypes.find((s) => s.code === filters.signalType)?.label}
                <X className="w-3 h-3 cursor-pointer hover:text-slate-900" onClick={() => onChangeFilter('signalType', 'all')} />
              </span>
            )}
            {filters.dateFrom && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px]">
                From: {filters.dateFrom}
                <X className="w-3 h-3 cursor-pointer hover:text-slate-900" onClick={() => onChangeFilter('dateFrom', '')} />
              </span>
            )}
            {filters.dateTo && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px]">
                To: {filters.dateTo}
                <X className="w-3 h-3 cursor-pointer hover:text-slate-900" onClick={() => onChangeFilter('dateTo', '')} />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SupervisorFilterBar;
