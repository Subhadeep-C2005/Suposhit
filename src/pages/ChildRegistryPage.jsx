/**
 * ============================================================================
 * SUPOSHIT – CHILD REGISTRY PAGE (PHASE 5A)
 * ============================================================================
 * 
 * Professional frontline Child Registry for Anganwadi Workers:
 * - Dynamic data fetching from childService (replaceable by backend REST API)
 * - Multi-parameter search by Child Name, Ref ID, or Mother's Name
 * - Multi-faceted filtering: Age Group, Gender, Growth Status, Follow-up Status
 * - Dynamic sorting: Name (A-Z/Z-A), Age (Youngest/Oldest), Measurement (Recent/Oldest)
 * - Full pagination with range indicator
 * - High-touch responsive layouts: Desktop data table & Mobile touch-optimized cards
 * - Empty states and loading skeletons
 * - Strictly scoped action modals (Phase 5B/5C preparation)
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  RefreshCw,
  RotateCcw,
  UserCheck,
  AlertTriangle,
  HeartPulse,
  Eye,
  Calendar,
  Building2,
  ChevronLeft,
  ChevronRight,
  X,
  FileSpreadsheet,
  CheckCircle2,
  ShieldAlert,
  SearchX,
  Info,
  Scale,
  Ruler,
  User,
} from 'lucide-react';

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  Input,
  PageHeader,
  EmptyState,
} from '../components/ui';
import { PageTransition, FadeIn } from '../components/motion';
import {
  getChildren,
} from '../services/childService';
import {
  AGE_GROUP_OPTIONS,
  GENDER_OPTIONS,
  GROWTH_STATUS_OPTIONS,
  FOLLOW_UP_OPTIONS,
  SORT_OPTIONS,
} from '../data/mockChildRegistryData';

export const ChildRegistryPage = () => {
  const navigate = useNavigate();

  // Query & Filter States
  const [search, setSearch] = useState('');
  const [ageGroup, setAgeGroup] = useState('all');
  const [gender, setGender] = useState('all');
  const [growthStatus, setGrowthStatus] = useState('all');
  const [followUpStatus, setFollowUpStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Data & Async States
  const [childrenData, setChildrenData] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({
    totalRegistered: 0,
    filteredCount: 0,
    samCount: 0,
    mamCount: 0,
    normalCount: 0,
    followUpDueCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch data from service
  const fetchData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const response = await getChildren({
        search,
        ageGroup,
        gender,
        growthStatus,
        followUpStatus,
        sortBy,
        page,
        pageSize,
      });

      setChildrenData(response.data);
      setTotalCount(response.totalCount);
      setTotalPages(response.totalPages);
      setStats(response.stats);
    } catch (error) {
      console.error('Failed to load child registry:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [search, ageGroup, gender, growthStatus, followUpStatus, sortBy, page, pageSize]);

  // Load whenever query parameters change
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Active filter count check
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (ageGroup !== 'all') count++;
    if (gender !== 'all') count++;
    if (growthStatus !== 'all') count++;
    if (followUpStatus !== 'all') count++;
    if (sortBy !== 'name_asc') count++;
    return count;
  }, [search, ageGroup, gender, growthStatus, followUpStatus, sortBy]);

  // Reset all filters handler
  const handleResetFilters = () => {
    setSearch('');
    setAgeGroup('all');
    setGender('all');
    setGrowthStatus('all');
    setFollowUpStatus('all');
    setSortBy('name_asc');
    setPage(1);
  };

  // Quick filter by clicking summary counters
  const handleFilterByGrowth = (statusKey) => {
    if (growthStatus === statusKey) {
      setGrowthStatus('all');
    } else {
      setGrowthStatus(statusKey);
    }
    setPage(1);
  };

  // Calculate record display range
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);

  return (
    <PageTransition>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* =================================================================== */}
        {/* 1. Header & Actions                                                 */}
        {/* =================================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#163828]">
                Child Registry
              </h1>
              <Badge variant="neutral" size="sm" className="hidden sm:inline-flex text-[11px] font-mono">
                AWC-04 Rampur
              </Badge>
            </div>
            <p className="text-sm text-[#4A6356] mt-1">
              Manage assigned children records, track nutritional categories, and monitor required health interventions.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              size="md"
              onClick={() => fetchData(true)}
              disabled={isLoading || isRefreshing}
              className="gap-2 text-[#2A4736] border-[#D4E2D9] hover:bg-[#EAF6F0]"
              aria-label="Refresh Registry"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#167D52]' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/children/register')}
              className="gap-2 bg-[#167D52] hover:bg-[#126642] text-white shadow-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>Register Child</span>
            </Button>
          </div>
        </div>

        {/* Demo Notice Watermark */}
        <div className="bg-[#EAF6F0] border border-[#BDE0D0] rounded-lg px-3.5 py-2 flex items-center justify-between text-xs text-[#167D52]">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0 text-[#167D52]" />
            <span>
              <strong>Frontline Data Architecture:</strong> Synthetic demonstration records compliant with Poshan Tracker anthropometric parameters.
            </span>
          </div>
          <span className="hidden md:inline-block font-mono text-[11px] bg-white/70 px-2 py-0.5 rounded border border-[#BDE0D0]">
            Poshan Framework v2.4
          </span>
        </div>

        {/* =================================================================== */}
        {/* 2. Quick Status Summary Pills / Metric Cards                        */}
        {/* =================================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {/* Card: Total */}
          <div
            onClick={() => { setGrowthStatus('all'); setPage(1); }}
            className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
              growthStatus === 'all'
                ? 'bg-white border-[#167D52] shadow-sm ring-1 ring-[#167D52]/20'
                : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4A6356]">Total Enrolled</span>
              <UserCheck className="w-4 h-4 text-[#167D52]" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#163828]">{stats.totalRegistered}</span>
              <span className="text-xs text-[#64748B]">Children</span>
            </div>
          </div>

          {/* Card: Normal */}
          <div
            onClick={() => handleFilterByGrowth('normal')}
            className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
              growthStatus === 'normal'
                ? 'bg-[#DCFCE7]/40 border-[#15803D] shadow-sm ring-1 ring-[#15803D]/20'
                : 'bg-white border-[#E2E8F0] hover:border-[#86EFAC]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#15803D]">Normal</span>
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#15803D]">{stats.normalCount}</span>
              <span className="text-xs text-[#15803D]/80">Healthy</span>
            </div>
          </div>

          {/* Card: MAM */}
          <div
            onClick={() => handleFilterByGrowth('mam')}
            className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
              growthStatus === 'mam'
                ? 'bg-[#FEF3C7]/40 border-[#B45309] shadow-sm ring-1 ring-[#B45309]/20'
                : 'bg-white border-[#E2E8F0] hover:border-[#FDE68A]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#B45309]">Moderate (MAM)</span>
              <AlertTriangle className="w-4 h-4 text-[#B45309]" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#B45309]">{stats.mamCount}</span>
              <span className="text-xs text-[#B45309]/80">Attention</span>
            </div>
          </div>

          {/* Card: SAM */}
          <div
            onClick={() => handleFilterByGrowth('sam')}
            className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
              growthStatus === 'sam'
                ? 'bg-[#FEE2E2]/40 border-[#DC2626] shadow-sm ring-1 ring-[#DC2626]/20'
                : 'bg-white border-[#E2E8F0] hover:border-[#FECACA]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#991B1B]">Severe (SAM)</span>
              <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#991B1B]">{stats.samCount}</span>
              <span className="text-xs text-[#991B1B]/80">Critical</span>
            </div>
          </div>
        </div>

        {/* =================================================================== */}
        {/* 3. Search, Filters, and Sorting Control Bar                          */}
        {/* =================================================================== */}
        <Card className="bg-white border-[#E2E8F0] shadow-sm">
          <CardContent className="p-4 sm:p-5 space-y-4">
            {/* Top row: Search input & Sort */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
              {/* Search Bar */}
              <div className="md:col-span-8 lg:col-span-9 relative">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by child name, reference ID (CHD-UP-24...), or mother..."
                    className="w-full pl-9 pr-9 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] focus:border-transparent transition-all placeholder:text-[#94A3B8]"
                  />
                  {search && (
                    <button
                      onClick={() => {
                        setSearch('');
                        setPage(1);
                      }}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#94A3B8] hover:text-[#334155]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sort By Dropdown */}
              <div className="md:col-span-4 lg:col-span-3">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[#64748B]">
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-8 pr-8 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] focus:border-transparent transition-all text-[#1E293B]"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Filter Dropdowns Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-1 border-t border-[#F1F5F9]">
              {/* Age Group Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Age Group
                </label>
                <select
                  value={ageGroup}
                  onChange={(e) => {
                    setAgeGroup(e.target.value);
                    setPage(1);
                  }}
                  className="w-full py-1.5 px-2 text-xs bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-1 focus:ring-[#167D52] text-[#334155]"
                >
                  {AGE_GROUP_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Gender Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => {
                    setGender(e.target.value);
                    setPage(1);
                  }}
                  className="w-full py-1.5 px-2 text-xs bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-1 focus:ring-[#167D52] text-[#334155]"
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Growth Category Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Growth Status
                </label>
                <select
                  value={growthStatus}
                  onChange={(e) => {
                    setGrowthStatus(e.target.value);
                    setPage(1);
                  }}
                  className="w-full py-1.5 px-2 text-xs bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-1 focus:ring-[#167D52] text-[#334155]"
                >
                  {GROWTH_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Follow-up State Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Follow-up Status
                </label>
                <select
                  value={followUpStatus}
                  onChange={(e) => {
                    setFollowUpStatus(e.target.value);
                    setPage(1);
                  }}
                  className="w-full py-1.5 px-2 text-xs bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-1 focus:ring-[#167D52] text-[#334155]"
                >
                  {FOLLOW_UP_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter Summary Bar & Reset Action */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-xs">
              <div className="flex items-center gap-2 text-[#475569]">
                <span className="font-medium">
                  Showing <strong className="text-[#163828]">{rangeStart}–{rangeEnd}</strong> of <strong className="text-[#163828]">{totalCount}</strong> children
                </span>
                {activeFiltersCount > 0 && (
                  <Badge variant="primary" size="sm" className="font-normal text-[11px]">
                    {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active
                  </Badge>
                )}
              </div>

              {activeFiltersCount > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#167D52] hover:text-[#0F5A3A] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear All Filters</span>
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* =================================================================== */}
        {/* 4. Child Records Presentation (Table on Desktop, Cards on Mobile)  */}
        {/* =================================================================== */}
        {isLoading ? (
          /* Loading Skeleton View */
          <div className="space-y-3">
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
              <div className="h-6 bg-slate-100 rounded w-1/4 animate-pulse" />
              <div className="space-y-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-12 bg-slate-50 rounded-lg animate-pulse" />
                ))}
              </div>
            </div>
          </div>
        ) : childrenData.length === 0 ? (
          /* Empty State View */
          <Card className="bg-white border-[#E2E8F0]">
            <CardContent className="p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-[#F1F5F0] text-[#4A6356] mx-auto flex items-center justify-center mb-4">
                <SearchX className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-[#163828]">No children records found</h3>
              <p className="text-sm text-[#64748B] max-w-md mx-auto mt-1 mb-5">
                No enrolled children match the selected search or filter criteria. Try adjusting your query or resetting all filters.
              </p>
              <Button
                variant="outline"
                size="md"
                onClick={handleResetFilters}
                className="gap-2 border-[#D4E2D9] text-[#167D52] hover:bg-[#EAF6F0]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset All Filters</span>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div>
            {/* --- DESKTOP & TABLET VIEW: STRUCTURED TABLE --- */}
            <div className="hidden md:block bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F8FAF8] border-b border-[#E2E8F0] text-xs font-semibold text-[#4A6356] uppercase tracking-wider">
                      <th className="py-3.5 px-4">Child & Parent</th>
                      <th className="py-3.5 px-4">Reference ID</th>
                      <th className="py-3.5 px-4">Age / Gender</th>
                      <th className="py-3.5 px-4">Centre</th>
                      <th className="py-3.5 px-4">Last Measurement</th>
                      <th className="py-3.5 px-4">Growth Status</th>
                      <th className="py-3.5 px-4">Follow-up</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {childrenData.map((child) => (
                      <tr
                        key={child.id}
                        className="hover:bg-[#F8FAF8] transition-colors group"
                      >
                        {/* Child & Parent */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                              child.gender === 'Female'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                              {child.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-medium text-[#163828] group-hover:text-[#167D52] transition-colors">
                                {child.name}
                              </div>
                              <div className="text-xs text-[#64748B]">
                                M: {child.motherName}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Reference ID */}
                        <td className="py-3.5 px-4 font-mono text-xs text-[#334155]">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {child.refId}
                          </span>
                        </td>

                        {/* Age / Gender */}
                        <td className="py-3.5 px-4 text-xs text-[#334155]">
                          <div className="font-medium">{child.ageDisplay}</div>
                          <div className="text-[#64748B]">{child.gender}</div>
                        </td>

                        {/* Centre */}
                        <td className="py-3.5 px-4 text-xs text-[#475569]">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-[#94A3B8]" />
                            <span>{child.centreName}</span>
                          </div>
                        </td>

                        {/* Last Measurement */}
                        <td className="py-3.5 px-4 text-xs">
                          <div className="font-medium text-[#1E293B] flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                            <span>{child.lastMeasurementDate}</span>
                          </div>
                          <div className="text-[#64748B] text-[11px] mt-0.5">
                            {child.weightKg} kg • {child.heightCm} cm
                          </div>
                        </td>

                        {/* Growth Status Badge */}
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={child.growthVariant}
                            size="sm"
                            dot
                            className="font-medium text-[11px]"
                          >
                            {child.growthStatusLabel}
                          </Badge>
                        </td>

                        {/* Follow-up Status Badge */}
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={child.followUpVariant}
                            size="sm"
                            className="text-[11px]"
                          >
                            {child.followUpLabel}
                          </Badge>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/children/${child.refId}`)}
                            className="gap-1.5 text-xs text-[#167D52] border-[#D4E2D9] hover:bg-[#EAF6F0]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Profile</span>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* --- MOBILE VIEW: TOUCH-OPTIMIZED CARD STACK --- */}
            <div className="block md:hidden space-y-3">
              {childrenData.map((child) => (
                <div
                  key={child.id}
                  className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-sm space-y-3"
                >
                  {/* Card Header: Child Name, Age & Ref ID */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                        child.gender === 'Female'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {child.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm text-[#163828]">
                          {child.name}
                        </h4>
                        <p className="text-xs text-[#64748B]">
                          Mother: {child.motherName}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[#334155]">
                      {child.refId}
                    </span>
                  </div>

                  {/* Demographic & Metric Strip */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8FAF8] rounded-lg p-2.5 text-[#334155]">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Age & Gender</span>
                      <span className="font-medium">{child.ageDisplay} • {child.gender}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Last Measured</span>
                      <span className="font-medium">{child.lastMeasurementDate}</span>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-[#475569]">
                      <span>{child.centreName}</span>
                      <span className="font-medium text-[#1E293B]">
                        {child.weightKg} kg • {child.heightCm} cm
                      </span>
                    </div>
                  </div>

                  {/* Badges & Action */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={child.growthVariant} size="sm" dot>
                        {child.growthStatusLabel}
                      </Badge>
                      <Badge variant={child.followUpVariant} size="sm">
                        {child.followUpLabel}
                      </Badge>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/children/${child.refId}`)}
                      className="w-full sm:w-auto min-h-[40px] text-xs font-medium text-[#167D52] border-[#D4E2D9] hover:bg-[#EAF6F0]"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      <span>View Profile</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* =============================================================== */}
            {/* 5. Pagination Controls                                          */}
            {/* =============================================================== */}
            <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-3.5 sm:p-4 rounded-xl border border-[#E2E8F0]">
              {/* Left: Range and Page Size */}
              <div className="flex items-center gap-3 text-xs text-[#475569]">
                <span>
                  Showing <strong className="text-[#163828]">{rangeStart}–{rangeEnd}</strong> of <strong className="text-[#163828]">{totalCount}</strong> children
                </span>

                <div className="flex items-center gap-1.5 pl-3 border-l border-[#E2E8F0]">
                  <span className="text-[#64748B]">Per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="py-1 px-1.5 text-xs bg-white border border-[#CBD5E1] rounded focus:outline-none focus:ring-1 focus:ring-[#167D52] text-[#334155]"
                  >
                    <option value={8}>8</option>
                    <option value={12}>12</option>
                    <option value={20}>20</option>
                  </select>
                </div>
              </div>

              {/* Right: Page Navigation Buttons */}
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-2.5 py-1 text-xs border-[#CBD5E1] disabled:opacity-40"
                  aria-label="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  <span>Prev</span>
                </Button>

                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      onClick={() => setPage(pNum)}
                      className={`w-7 h-7 rounded text-xs font-medium transition-colors ${
                        pNum === page
                          ? 'bg-[#167D52] text-white shadow-xs'
                          : 'text-[#475569] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-2.5 py-1 text-xs border-[#CBD5E1] disabled:opacity-40"
                  aria-label="Next Page"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default ChildRegistryPage;
