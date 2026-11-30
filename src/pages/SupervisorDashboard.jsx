import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield,
  Building2,
  Users,
  RefreshCw,
  AlertTriangle,
  Clock,
  Layers,
  Filter,
  CheckCircle2,
  Calendar,
  Sparkles,
  Info,
  ChevronRight,
  ClipboardList,
  WifiOff,
  FolderOpen,
  Save,
  Trash2,
  Edit3,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { PageTransition } from '../components/motion';
import { supervisorDashboardService } from '../services/supervisorDashboardService';
import { followUpDraftService } from '../services/followUpDraftService';
import { SupervisorKpiCards } from '../components/supervisor/SupervisorKpiCards';
import { SupervisorFilterBar } from '../components/supervisor/SupervisorFilterBar';
import { PrioritizedChildList } from '../components/supervisor/PrioritizedChildList';
import { CentreMonitoringOverview } from '../components/supervisor/CentreMonitoringOverview';
import { SupervisorFollowUpModal } from '../components/supervisor/SupervisorFollowUpModal';
import { SupervisorChildDrilldownDrawer } from '../components/supervisor/SupervisorChildDrilldownDrawer';

export const SupervisorDashboard = () => {
  const { user, userRole } = useAuthStore();
  const { isOffline, isOnline } = useNetworkStatus();
  const userScope = useMemo(() => ({ userId: user?.id || 'usr_supervisor_001' }), [user?.id]);

  const [activeTab, setActiveTab] = useState('prioritized'); // 'prioritized' | 'centres' | 'drafts'
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Offline Follow-Up Drafts State (Phase 8C.2)
  const [followUpDrafts, setFollowUpDrafts] = useState([]);
  const [pendingDraftsCount, setPendingDraftsCount] = useState(0);
  const [selectedDraftForEdit, setSelectedDraftForEdit] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const reloadFollowUpDrafts = useCallback(async () => {
    try {
      const drafts = await followUpDraftService.listDrafts(userScope);
      setFollowUpDrafts(drafts);
      setPendingDraftsCount(drafts.filter((d) => d.status === 'PENDING').length);
    } catch (e) {
      console.warn('Could not load local follow-up drafts:', e);
    }
  }, [userScope]);

  useEffect(() => {
    reloadFollowUpDrafts();
  }, [reloadFollowUpDrafts]);

  // Filters state
  const [filters, setFilters] = useState({
    search: '',
    centre: 'all',
    ageGroup: 'all',
    priority: 'all',
    signalType: 'all',
    followUpStatus: 'all',
    dateFrom: '',
    dateTo: '',
  });

  // Modal & Drawer State
  const [selectedChildForDrilldown, setSelectedChildForDrilldown] = useState(null);
  const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);
  const [selectedChildForFollowUp, setSelectedChildForFollowUp] = useState(null);
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);

  // Load dashboard data
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await supervisorDashboardService.getSupervisorDashboardData(filters);
      setDashboardData(result);
    } catch (err) {
      console.error('[SupervisorDashboard] Error loading data:', err);
      setError('Unable to load supervisor dashboard records. Please check connectivity and retry.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleChangeFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      centre: 'all',
      ageGroup: 'all',
      priority: 'all',
      signalType: 'all',
      followUpStatus: 'all',
      dateFrom: '',
      dateTo: '',
    });
  };

  const handleSelectCentreFromOverview = (centreId) => {
    handleChangeFilter('centre', centreId);
    setActiveTab('prioritized');
  };

  const handleOpenDrilldown = (child) => {
    setSelectedChildForDrilldown(child);
    setIsDrilldownOpen(true);
  };

  const handleOpenFollowUpModal = (child) => {
    setSelectedDraftForEdit(null);
    setSelectedChildForFollowUp(child);
    setIsFollowUpModalOpen(true);
  };

  const handleEditDraft = (draft) => {
    setSelectedDraftForEdit(draft);
    const mockChild = {
      id: draft.childRefId,
      refId: draft.childRefId,
      name: draft.childName,
      centreId: draft.centreId,
      centreName: draft.centreName,
      operationalPriority: draft.priority,
      ageDisplay: 'Synthetic Record',
      isSynthetic: true,
      dataEnvironment: 'synthetic_demo',
      syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
    };
    setSelectedChildForFollowUp(mockChild);
    setIsFollowUpModalOpen(true);
  };

  const handleDeleteDraft = async (draftId) => {
    try {
      await followUpDraftService.deleteDraft(draftId, userScope);
      await reloadFollowUpDrafts();
      setDeleteConfirmId(null);
    } catch (e) {
      console.error('Failed to delete follow-up draft:', e);
    }
  };

  const handleFollowUpSaved = () => {
    loadData();
    reloadFollowUpDrafts();
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Synthetic Demo Data Disclaimer Banner */}
        <div className="bg-[#EAF6F0] border border-[#9DD2BC]/60 rounded-xl px-4 py-3 text-xs text-[#167D52] flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 shrink-0 text-[#167D52]" />
            <div>
              <span className="font-bold">Synthetic Demonstrator Environment:</span>{' '}
              All child records, growth trajectories, and supervisory follow-ups are simulated demonstration data.
              No live Poshan Tracker synchronizations or SMS alerts are sent.
            </div>
          </div>
          <span className="hidden sm:inline-block font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-[#9DD2BC]/40 font-semibold">
            Phase 7C Decision Support
          </span>
        </div>

        {/* Supervisor Sector Header */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#167D52] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#167D52]/20">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Sector Early-Warning & Supervision Dashboard
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/40">
                  Sector Supervisor
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Kashi Vidyapeeth Sector • 4 Anganwadi Centres Monitored • Varanasi District
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadData}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              title="Refresh supervisor dashboard statistics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Offline Supervisor Banner */}
        {isOffline && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-amber-900 shadow-2xs">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold">Offline Supervision Mode:</span>
                <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-semibold">
                  Working Locally
                </span>
              </div>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                Device is offline. You can review cached child triage priority lists and save follow-up actions as <strong>Local Drafts</strong>. Drafts are safely stored in IndexedDB and can be submitted when network connectivity is re-established.
              </p>
            </div>
          </div>
        )}

        {/* Dynamic Sector KPI Strip */}
        <SupervisorKpiCards
          kpis={dashboardData?.kpis}
          activeFilter={filters}
          onSelectFilter={handleChangeFilter}
        />

        {/* Navigation Tabs (Prioritized Children Directory vs Centre Overview) */}
        <div className="flex items-center justify-between border-b border-slate-200">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('prioritized')}
              className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'prioritized'
                  ? 'border-[#167D52] text-[#167D52]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Prioritized Children</span>
              {dashboardData && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                  {dashboardData.totalFiltered}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('centres')}
              className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'centres'
                  ? 'border-[#167D52] text-[#167D52]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Centre Monitoring Overview</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                4 Centres
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                reloadFollowUpDrafts();
                setActiveTab('drafts');
              }}
              className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'drafts'
                  ? 'border-[#167D52] text-[#167D52]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Offline Follow-Up Drafts</span>
              {pendingDraftsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  {pendingDraftsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Content View Switching */}
        {error ? (
          <div className="p-8 text-center bg-white rounded-xl border border-rose-200 text-rose-800">
            <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="mt-3 px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg"
            >
              Retry
            </button>
          </div>
        ) : activeTab === 'prioritized' ? (
          <div>
            {/* Filter and Search Toolbar */}
            <SupervisorFilterBar
              filters={filters}
              onChangeFilter={handleChangeFilter}
              onResetFilters={handleResetFilters}
              availableCentres={dashboardData?.availableCentres}
              availableSignalTypes={dashboardData?.availableSignalTypes}
              totalFiltered={dashboardData?.totalFiltered ?? 0}
              totalUnfiltered={dashboardData?.totalUnfiltered ?? 0}
            />

            {/* Prioritized Child List */}
            {isLoading ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
                <div className="w-8 h-8 border-2 border-[#167D52] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                Computing trajectory faltering signals and sorting supervisor priorities...
              </div>
            ) : (
              <PrioritizedChildList
                children={dashboardData?.children}
                onOpenDrilldown={handleOpenDrilldown}
                onOpenFollowUpModal={handleOpenFollowUpModal}
                onResetFilters={handleResetFilters}
              />
            )}
          </div>
        ) : activeTab === 'centres' ? (
          /* Centre Monitoring Overview Tab */
          <div>
            <CentreMonitoringOverview
              centreSummary={dashboardData?.centreSummary}
              selectedCentre={filters.centre}
              onSelectCentre={handleSelectCentreFromOverview}
            />
          </div>
        ) : (
          /* Offline Follow-Up Drafts View (Phase 8C.2) */
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#167D52]" />
                  <span>Offline Supervisor Follow-Up Drafts</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Follow-up task drafts saved locally in IndexedDB for supervisor <strong>{userScope.userId}</strong>.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                  {followUpDrafts.length} Local Draft{followUpDrafts.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {followUpDrafts.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500 border border-dashed rounded-xl space-y-2">
                  <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="font-bold text-slate-700">No Offline Follow-Up Drafts Stored</p>
                  <p className="text-slate-500 max-w-sm mx-auto">
                    When you review prioritized children and click "Save as Local Draft" in the follow-up modal, local drafts will appear here for editing or review.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('prioritized')}
                    className="mt-2 px-3.5 py-1.5 bg-[#167D52] text-white font-semibold rounded-lg text-xs"
                  >
                    View Prioritized Children
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {followUpDrafts.map((draft) => (
                    <div
                      key={draft.draftId}
                      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-[#167D52] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">{draft.childName}</span>
                          <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                            {draft.childRefId}
                          </span>
                          <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full font-bold">
                            Pending Sync
                          </span>
                          <span className="text-xs font-semibold text-[#167D52] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            {draft.actionLabel || draft.actionType}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                          <span>Centre: <strong>{draft.centreName}</strong></span>
                          <span>Due: <strong className="font-mono">{draft.dueDate}</strong></span>
                          <span>Assigned: <strong>{draft.assignedTo?.name}</strong></span>
                        </div>

                        {draft.notes && (
                          <p className="text-[11px] text-slate-500 italic">"{draft.notes}"</p>
                        )}

                        <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono pt-1">
                          <span>Draft ID: {draft.draftId}</span>
                          <span>•</span>
                          <span>Created: {new Date(draft.createdAt).toLocaleString()}</span>
                          {draft.updatedAt && draft.updatedAt !== draft.createdAt && (
                            <>
                              <span>•</span>
                              <span>Updated: {new Date(draft.updatedAt).toLocaleString()}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditDraft(draft)}
                          className="px-3 py-1.5 bg-[#167D52] hover:bg-[#126340] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Resume / Edit</span>
                        </button>

                        {deleteConfirmId === draft.draftId ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteDraft(draft.draftId)}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2.5 py-1.5 border border-slate-300 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(draft.draftId)}
                            className="p-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete follow-up draft"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Supervisor Child Drilldown Slide-Over Drawer */}
        <SupervisorChildDrilldownDrawer
          isOpen={isDrilldownOpen}
          onClose={() => setIsDrilldownOpen(false)}
          child={selectedChildForDrilldown}
          onOpenFollowUpModal={(child) => {
            setIsDrilldownOpen(false);
            handleOpenFollowUpModal(child);
          }}
        />

        {/* Supervisor Follow-up Task Assignment & Update Modal */}
        <SupervisorFollowUpModal
          isOpen={isFollowUpModalOpen}
          onClose={() => setIsFollowUpModalOpen(false)}
          child={selectedChildForFollowUp}
          onFollowUpSaved={handleFollowUpSaved}
        />
      </div>
    </PageTransition>
  );
};

export default SupervisorDashboard;
