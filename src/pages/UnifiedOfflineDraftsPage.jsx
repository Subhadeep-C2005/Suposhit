/**
 * SUPOSHIT – Unified Offline Drafts Dashboard (Phase 8C.3)
 * 
 * Central management view for all locally stored offline drafts:
 * - Combined measurement drafts and supervisor follow-up drafts
 * - Dynamically computed KPI summary metrics (zero hardcoded numbers)
 * - Multi-criteria filtering (Type, Validation/Sync Status) and search by childRefId/name
 * - Resume/edit integration with GrowthMeasurementPage and SupervisorFollowUpModal
 * - Two-step deletion confirmation
 * - Network status and IndexedDB storage health monitoring
 * - Transparent offline disclaimer: zero false claims of synchronization
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FileText,
  Scale,
  ClipboardList,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  Trash2,
  Edit3,
  RotateCcw,
  Wifi,
  WifiOff,
  Database,
  ArrowRight,
  PlusCircle,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Layers,
  ChevronRight,
  Calendar,
  User,
  Building2,
  Info,
  UploadCloud,
  CheckCheck,
  AlertOctagon,
  Loader2,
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
  EmptyState,
} from '../components/ui';
import { PageTransition, FadeIn } from '../components/motion';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useAuthStore } from '../store/useAuthStore';
import { ROLES } from '../constants/roles';
import { measurementDraftService } from '../services/measurementDraftService';
import { followUpDraftService, FOLLOW_UP_ACTION_CATEGORIES } from '../services/followUpDraftService';
import { indexedDBManager } from '../offline/indexedDBManager';
import { SupervisorFollowUpModal } from '../components/supervisor/SupervisorFollowUpModal';
import { childService } from '../services/childService';
import { syncEngineService } from '../services/syncEngineService';
import { syncApiAdapter, SYNC_ITEM_OUTCOME } from '../services/syncApiAdapter';
import { cn } from '../utils/cn';

export const UnifiedOfflineDraftsPage = () => {
  const navigate = useNavigate();
  const { isOffline, isOnline } = useNetworkStatus();
  const { user, userRole } = useAuthStore();

  // Role resolution: Anganwadi workers must not access supervisor follow-up drafts
  const currentRole = userRole || ROLES.ANGANWADI_WORKER;
  const isSupervisor = currentRole === ROLES.SUPERVISOR;

  const userScope = useMemo(
    () => ({
      userId: user?.id || (isSupervisor ? 'usr_supervisor_001' : 'usr_aww_001'),
      role: currentRole,
    }),
    [user?.id, currentRole, isSupervisor]
  );

  // Storage State
  const [measurementDrafts, setMeasurementDrafts] = useState([]);
  const [followUpDrafts, setFollowUpDrafts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState(null);
  const [isStorageAvailable, setIsStorageAvailable] = useState(true);

  // Filter & Search States
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'MEASUREMENT' | 'FOLLOW_UP'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'VALID' | 'NEEDS_REVIEW' | 'INVALID'
  const [searchQuery, setSearchQuery] = useState('');

  // Delete Confirmation State
  const [deleteTarget, setDeleteTarget] = useState(null); // { draftId, type, childRefId, childName }
  const [isDeleting, setIsDeleting] = useState(false);

  // Resuming Follow-Up Modal State
  const [activeFollowUpDraft, setActiveFollowUpDraft] = useState(null);
  const [activeFollowUpChild, setActiveFollowUpChild] = useState(null);
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);

  // Sync Engine State (Phase 8D.1)
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState(null);
  const [syncSummaryResult, setSyncSummaryResult] = useState(null);
  const [conflictModalDraft, setConflictModalDraft] = useState(null);

  // Subscribe to real-time sync engine notifications
  useEffect(() => {
    const unsubscribe = syncEngineService.subscribe((event) => {
      setIsSyncing(event.isSyncing);
      if (event.type === 'SYNC_STARTED') {
        setSyncStatusMessage('Validating session and checking drafts...');
      } else if (event.type === 'TRANSMITTING_BATCH') {
        setSyncStatusMessage(`Transmitting ${event.count} ${event.entity?.toLowerCase()} draft(s)...`);
      } else if (event.type === 'SYNC_COMPLETED') {
        setSyncStatusMessage(null);
        setSyncSummaryResult(event.summary);
      } else if (event.type === 'SYNC_FAILED') {
        setSyncStatusMessage(event.message || 'Sync failed.');
      }
    });

    return unsubscribe;
  }, []);

  // Load drafts from both IndexedDB repositories
  const loadAllDrafts = useCallback(async () => {
    setIsLoading(true);
    setStorageError(null);

    const available = indexedDBManager.isAvailable();
    setIsStorageAvailable(available);

    if (!available) {
      setStorageError('IndexedDB local storage is unavailable in this browser environment.');
      setIsLoading(false);
      return;
    }

    try {
      // Safe recovery for drafts left stranded in IN_FLIGHT on browser crash or restart (Phase 8D.2)
      await syncEngineService.recoverStrandedInFlightDrafts(userScope).catch(() => {});

      // Role protection: Anganwadi workers must not access supervisor-only follow-up drafts
      const [mDrafts, fDrafts] = await Promise.all([
        measurementDraftService.listDrafts(userScope).catch((err) => {
          console.error('Error fetching measurement drafts:', err);
          return [];
        }),
        isSupervisor
          ? followUpDraftService.listDrafts(userScope).catch((err) => {
              console.error('Error fetching follow-up drafts:', err);
              return [];
            })
          : Promise.resolve([]),
      ]);

      setMeasurementDrafts(Array.isArray(mDrafts) ? mDrafts : []);
      setFollowUpDrafts(Array.isArray(fDrafts) ? fDrafts : []);
    } catch (err) {
      console.error('Failed to load unified offline drafts:', err);
      setStorageError(err.message || 'Failed to read local drafts from IndexedDB.');
    } finally {
      setIsLoading(false);
    }
  }, [userScope, isSupervisor]);

  useEffect(() => {
    loadAllDrafts();
  }, [loadAllDrafts]);

  // Combined Drafts Collection with Normalized Schema & Malformed Record Defenses
  const allDrafts = useMemo(() => {
    // Filter out null, non-object, or corrupt records missing essential identifiers
    const validMDrafts = (Array.isArray(measurementDrafts) ? measurementDrafts : [])
      .filter((d) => d && typeof d === 'object' && d.draftId);
    const validFDrafts = (Array.isArray(followUpDrafts) ? followUpDrafts : [])
      .filter((d) => d && typeof d === 'object' && d.draftId);

    const normalizedMeasurements = validMDrafts.map((d) => {
      const ts = new Date(d.updatedAt || d.createdAt || 0).getTime();
      return {
        ...d,
        draftType: 'MEASUREMENT',
        typeLabel: 'Growth Measurement',
        displayStatus: d.validationStatus || 'PENDING',
        sortTimestamp: isNaN(ts) ? 0 : ts,
      };
    });

    const normalizedFollowUps = isSupervisor
      ? validFDrafts.map((d) => {
          const ts = new Date(d.updatedAt || d.createdAt || 0).getTime();
          return {
            ...d,
            draftType: 'FOLLOW_UP',
            typeLabel: 'Supervisor Follow-Up',
            displayStatus: d.status || 'PENDING',
            sortTimestamp: isNaN(ts) ? 0 : ts,
          };
        })
      : [];

    const merged = [...normalizedMeasurements, ...normalizedFollowUps];
    return merged.sort((a, b) => b.sortTimestamp - a.sortTimestamp);
  }, [measurementDrafts, followUpDrafts, isSupervisor]);

  // Dynamic KPI Metrics derived directly from local repositories
  const metrics = useMemo(() => {
    const totalCount = allDrafts.length;
    const pendingCount = allDrafts.filter((d) => d.status === 'PENDING').length;
    const measurementCount = measurementDrafts.length;
    const followUpCount = followUpDrafts.length;

    const needsReviewCount = measurementDrafts.filter(
      (d) => d.validationStatus === 'NEEDS_REVIEW'
    ).length;

    const invalidCount = measurementDrafts.filter(
      (d) => d.validationStatus === 'INVALID'
    ).length;

    const validCount = measurementDrafts.filter(
      (d) => d.validationStatus === 'VALID'
    ).length;

    const syncedCount = allDrafts.filter((d) => d.status === 'SYNCED').length;
    const conflictCount = allDrafts.filter((d) => d.status === 'CONFLICT').length;

    // Find latest timestamp across both repositories
    const latestTimestamp = allDrafts.length > 0 ? allDrafts[0].updatedAt || allDrafts[0].createdAt : null;

    return {
      totalCount,
      pendingCount,
      syncedCount,
      conflictCount,
      measurementCount,
      followUpCount,
      needsReviewCount,
      invalidCount,
      validCount,
      latestTimestamp,
    };
  }, [allDrafts, measurementDrafts, followUpDrafts]);

  // Filtered and Searched Drafts List
  const filteredDrafts = useMemo(() => {
    return allDrafts.filter((draft) => {
      // 1. Filter by Type
      if (typeFilter !== 'ALL' && draft.draftType !== typeFilter) {
        return false;
      }

      // 2. Filter by Status
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'PENDING') {
          if (draft.status !== 'PENDING') return false;
        } else if (statusFilter === 'IN_FLIGHT') {
          if (draft.status !== 'IN_FLIGHT') return false;
        } else if (statusFilter === 'SYNCED') {
          if (draft.status !== 'SYNCED') return false;
        } else if (statusFilter === 'CONFLICT') {
          if (draft.status !== 'CONFLICT') return false;
        } else if (statusFilter === 'VALID') {
          if (draft.validationStatus !== 'VALID') return false;
        } else if (statusFilter === 'NEEDS_REVIEW') {
          if (draft.validationStatus !== 'NEEDS_REVIEW') return false;
        } else if (statusFilter === 'INVALID') {
          if (draft.validationStatus !== 'INVALID') return false;
        }
      }

      // 3. Search Query (matches childRefId, childName, or actionType)
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const refMatch = (draft.childRefId || '').toLowerCase().includes(q);
        const nameMatch = (draft.childName || '').toLowerCase().includes(q);
        const actionMatch = (draft.actionType || '').toLowerCase().includes(q);
        if (!refMatch && !nameMatch && !actionMatch) {
          return false;
        }
      }

      return true;
    });
  }, [allDrafts, typeFilter, statusFilter, searchQuery]);

  // Actions: Synchronize All Pending Drafts
  const handleSyncAll = async () => {
    try {
      setSyncStatusMessage('Initiating batch synchronization...');
      const res = await syncEngineService.syncAll(userScope);
      await loadAllDrafts();
      if (!res.success && res.reason === 'OFFLINE') {
        alert('Device is currently offline. All drafts remain safely in local storage.');
      }
    } catch (err) {
      console.error('Sync failed:', err);
      alert(`Sync failed: ${err.message}`);
    }
  };

  // Actions: Synchronize Measurement Drafts Only (Phase 8D.2)
  const handleSyncMeasurementsOnly = async () => {
    try {
      setSyncStatusMessage('Synchronizing measurement drafts...');
      const res = await syncEngineService.syncMeasurements(userScope);
      await loadAllDrafts();
      if (!res.success && res.reason === 'OFFLINE') {
        alert('Device is currently offline. Stored measurement drafts remain safely in local storage.');
      }
    } catch (err) {
      console.error('Measurement sync failed:', err);
      alert(`Measurement sync failed: ${err.message}`);
    }
  };

  // Actions: Confirm and Approve Flagged NEEDS_REVIEW Draft for Sync (Phase 8D.2)
  const handleConfirmReview = async (draft) => {
    try {
      await measurementDraftService.confirmDraftReview(draft.draftId, userScope);
      await loadAllDrafts();
    } catch (err) {
      console.error('Failed to confirm draft review:', err);
      alert(`Could not confirm review: ${err.message}`);
    }
  };

  // Actions: Synchronize Single Selected Draft
  const handleSyncSingle = async (draft) => {
    try {
      setSyncStatusMessage(`Syncing ${draft.draftType?.toLowerCase()} draft...`);
      const res = await syncEngineService.syncSingleDraft(draft.draftId, draft.draftType, userScope);
      await loadAllDrafts();
      if (!res.success && res.reason === 'OFFLINE') {
        alert('Device is offline. Draft remains in local storage.');
      } else if (!res.success && res.reason === 'VALIDATION_ERROR') {
        alert('Cannot sync invalid measurement draft. Please edit and correct validation errors first.');
      }
    } catch (err) {
      console.error('Single sync failed:', err);
      alert(`Sync failed: ${err.message}`);
    }
  };

  // Actions: Resume Measurement Draft
  const handleResumeMeasurementDraft = (draft) => {
    navigate(`/measurements?draftId=${draft.draftId}`);
  };

  // Actions: Resume Follow-Up Draft (Supervisor Only)
  const handleResumeFollowUpDraft = async (draft) => {
    if (!isSupervisor) {
      console.warn('Unauthorized action: Only supervisors are permitted to access follow-up drafts.');
      return;
    }

    try {
      // Prepare synthetic child context for the modal
      const child = {
        refId: draft.childRefId,
        id: draft.childRefId,
        name: draft.childName || 'Synthetic Child',
        centreId: draft.centreId || 'awc-demo',
        centreName: draft.centreName || 'Demonstration Anganwadi Centre',
        operationalPriority: draft.priority || 'FOLLOW_UP_ATTENTION',
        isSynthetic: true,
        dataEnvironment: 'synthetic_demo',
        syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
      };
      setActiveFollowUpChild(child);
      setActiveFollowUpDraft(draft);
      setIsFollowUpModalOpen(true);
    } catch (err) {
      console.error('Failed to prepare follow-up draft for resumption:', err);
    }
  };

  // Actions: Delete Draft with Confirmation
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      if (deleteTarget.draftType === 'MEASUREMENT') {
        await measurementDraftService.deleteDraft(deleteTarget.draftId, userScope);
      } else {
        if (!isSupervisor) {
          throw new Error('Unauthorized action: Only supervisors are permitted to delete follow-up drafts.');
        }
        await followUpDraftService.deleteDraft(deleteTarget.draftId, userScope);
      }
      setDeleteTarget(null);
      await loadAllDrafts();
    } catch (err) {
      console.error('Failed to delete offline draft:', err);
      alert(`Could not delete draft: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Format Helper
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? dateStr : d.toLocaleString('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Header & Context */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E8EEE6]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/60">
                Phase 8D.2 Measurement Synchronization
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border',
                  isOffline
                    ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                    : 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                )}
              >
                {isOffline ? (
                  <>
                    <WifiOff className="w-3 h-3 text-[#D97706]" />
                    <span>Offline Shell Active</span>
                  </>
                ) : (
                  <>
                    <Wifi className="w-3 h-3 text-[#16A34A]" />
                    <span>Online (Local Persistence Only)</span>
                  </>
                )}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#132A1E] tracking-tight flex items-center gap-2">
              <Layers className="w-6 h-6 text-[#167D52]" />
              Unified Offline Drafts
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Locally stored growth measurements and supervisor follow-up drafts persisted on this device in IndexedDB.
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={loadAllDrafts}
              className="text-xs flex items-center gap-1.5"
              disabled={isLoading || isSyncing}
            >
              <RefreshCw className={cn('w-3.5 h-3.5', (isLoading || isSyncing) && 'animate-spin')} />
              <span>Refresh</span>
            </Button>

            {/* Sync Measurements Only Button (Phase 8D.2) */}
            <Button
              size="sm"
              variant="outline"
              onClick={handleSyncMeasurementsOnly}
              disabled={isSyncing || isLoading || metrics.measurementCount === 0 || isOffline}
              className="text-xs flex items-center gap-1.5 border-[#167D52] text-[#167D52] hover:bg-[#EAF6F0]"
              title={isOffline ? 'Sync paused while offline' : 'Synchronize pending growth measurement drafts only'}
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              <span>Sync Measurements</span>
            </Button>

            {/* Sync All Pending Drafts Button */}
            <Button
              size="sm"
              onClick={handleSyncAll}
              disabled={isSyncing || isLoading || metrics.pendingCount === 0 || isOffline}
              className="bg-[#167D52] hover:bg-[#126642] text-xs flex items-center gap-1.5 shadow-xs"
              title={isOffline ? 'Sync paused while offline' : 'Synchronize pending drafts using Phase 8D API adapter'}
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              <span>{isSyncing ? 'Syncing...' : `Sync All (${metrics.pendingCount})`}</span>
            </Button>

            <Link to="/growth-entry">
              <Button size="sm" variant="outline" className="text-xs flex items-center gap-1.5 border-[#167D52] text-[#167D52] hover:bg-[#EAF6F0]">
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Measurement</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Sync Progress / Status Notification Banner */}
        {syncStatusMessage && (
          <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/90 text-blue-900 text-xs sm:text-sm flex items-center gap-2.5 shadow-xs">
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
            <span className="font-medium">{syncStatusMessage}</span>
          </div>
        )}

        {/* Sync Summary Result Banner */}
        {syncSummaryResult && (
          <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Sync Complete (Simulation):</strong> {syncSummaryResult.committed} committed, {syncSummaryResult.conflicted} conflict(s), {syncSummaryResult.failed} failed.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSyncSummaryResult(null)}
              className="text-xs text-emerald-700 hover:text-emerald-950 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Prominent Offline & Storage Transparency Notice */}
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/80 text-amber-900 text-xs sm:text-sm space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 font-semibold text-amber-950">
              <Info className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Phase 8D.1 Synchronization Architecture Notice</span>
            </div>
            <Badge variant="outline" className="text-[10px] bg-amber-100/60 text-amber-800 border-amber-300">
              {syncApiAdapter.isMock() ? 'Mock Simulation Mode' : 'Live Server Mode'}
            </Badge>
          </div>
          <p className="text-amber-800 leading-relaxed text-xs">
            Backend REST endpoints are currently PLANNED. The sync engine operates via a pluggable API adapter conforming to the proposed Phase 8D contract. When triggered, <strong>mock simulation confirmations</strong> verify batching, idempotency keys, and state transitions locally without claiming unverified real government server synchronization.
          </p>
        </div>

        {/* Storage Error Alert */}
        {storageError && (
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-xs sm:text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-rose-950">Storage Access Error</p>
              <p className="text-rose-800 text-xs">{storageError}</p>
            </div>
          </div>
        )}

        {/* Dynamic KPI Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* 1. Total Pending Drafts */}
          <Card className="border border-[#CBD5E1] bg-white shadow-2xs">
            <CardContent className="p-3.5 space-y-1">
              <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                Total Pending
              </p>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#132A1E]">
                  {metrics.pendingCount}
                </span>
                <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                  Pending Sync
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* 2. Measurement Drafts */}
          <Card className="border border-[#CBD5E1] bg-white shadow-2xs">
            <CardContent className="p-3.5 space-y-1">
              <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                Measurements
              </p>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#167D52]">
                  {metrics.measurementCount}
                </span>
                <Scale className="w-4 h-4 text-[#167D52]/60" />
              </div>
            </CardContent>
          </Card>

          {/* 3. Follow-Up Drafts (Supervisor Only) */}
          {isSupervisor ? (
            <Card className="border border-[#CBD5E1] bg-white shadow-2xs">
              <CardContent className="p-3.5 space-y-1">
                <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                  Follow-Ups
                </p>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-sky-700">
                    {metrics.followUpCount}
                  </span>
                  <ClipboardList className="w-4 h-4 text-sky-700/60" />
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-[#CBD5E1] bg-white shadow-2xs opacity-60">
              <CardContent className="p-3.5 space-y-1">
                <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                  Follow-Ups
                </p>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-slate-400">
                    Supervisor Only
                  </span>
                  <ClipboardList className="w-4 h-4 text-slate-300" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* 4. Requires Review */}
          <Card className="border border-[#CBD5E1] bg-white shadow-2xs">
            <CardContent className="p-3.5 space-y-1">
              <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                Needs Review
              </p>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-amber-600">
                  {metrics.needsReviewCount}
                </span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
            </CardContent>
          </Card>

          {/* 5. Invalid Drafts */}
          <Card className="border border-[#CBD5E1] bg-white shadow-2xs">
            <CardContent className="p-3.5 space-y-1">
              <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                Invalid Inputs
              </p>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-rose-600">
                  {metrics.invalidCount}
                </span>
                <AlertCircle className="w-4 h-4 text-rose-500" />
              </div>
            </CardContent>
          </Card>

          {/* 6. Last Updated */}
          <Card className="border border-[#CBD5E1] bg-white shadow-2xs col-span-2 sm:col-span-1">
            <CardContent className="p-3.5 space-y-1">
              <p className="text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                Last Activity
              </p>
              <div className="flex items-center gap-1.5 text-xs text-[#132A1E] font-medium pt-1">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {metrics.latestTimestamp ? formatDate(metrics.latestTimestamp) : 'No drafts'}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter and Search Controls */}
        <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] space-y-3 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by Child ID (CHD-...) or Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#167D52] focus:border-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-semibold"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Type Filter */}
            <div className="sm:col-span-4 flex items-center gap-1 bg-[#F5F7F2] p-1 rounded-lg border border-[#E8EEE6]">
              <button
                type="button"
                onClick={() => setTypeFilter('ALL')}
                className={cn(
                  'flex-1 py-1.5 text-xs font-medium rounded-md transition-colors text-center',
                  typeFilter === 'ALL'
                    ? 'bg-white text-[#132A1E] shadow-2xs font-semibold'
                    : 'text-[#64748B] hover:text-[#132A1E]'
                )}
              >
                All ({metrics.totalCount})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('MEASUREMENT')}
                className={cn(
                  'flex-1 py-1.5 text-xs font-medium rounded-md transition-colors text-center',
                  typeFilter === 'MEASUREMENT'
                    ? 'bg-[#167D52] text-white shadow-2xs font-semibold'
                    : 'text-[#64748B] hover:text-[#132A1E]'
                )}
              >
                Measurements ({metrics.measurementCount})
              </button>
              {isSupervisor && (
                <button
                  type="button"
                  onClick={() => setTypeFilter('FOLLOW_UP')}
                  className={cn(
                    'flex-1 py-1.5 text-xs font-medium rounded-md transition-colors text-center',
                    typeFilter === 'FOLLOW_UP'
                      ? 'bg-sky-700 text-white shadow-2xs font-semibold'
                      : 'text-[#64748B] hover:text-[#132A1E]'
                  )}
                >
                  Follow-Ups ({metrics.followUpCount})
                </button>
              )}
            </div>

            {/* Status Filter */}
            <div className="sm:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full py-2 px-3 text-xs sm:text-sm rounded-lg border border-[#CBD5E1] bg-white text-[#132A1E] focus:outline-none focus:ring-2 focus:ring-[#167D52]"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending Sync</option>
                <option value="VALID">Valid Drafts</option>
                <option value="NEEDS_REVIEW">Requires Review</option>
                <option value="INVALID">Invalid Measurements</option>
              </select>
            </div>
          </div>

          {/* Active Filter Indicators */}
          {(typeFilter !== 'ALL' || statusFilter !== 'ALL' || searchQuery.trim()) && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-medium">Active Filters:</span>
                {typeFilter !== 'ALL' && (
                  <Badge variant="outline" className="text-[11px] bg-slate-100">
                    Type: {typeFilter === 'MEASUREMENT' ? 'Measurements' : 'Follow-Ups'}
                  </Badge>
                )}
                {statusFilter !== 'ALL' && (
                  <Badge variant="outline" className="text-[11px] bg-slate-100">
                    Status: {statusFilter}
                  </Badge>
                )}
                {searchQuery.trim() && (
                  <Badge variant="outline" className="text-[11px] bg-slate-100">
                    Query: "{searchQuery.trim()}"
                  </Badge>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('ALL');
                  setStatusFilter('ALL');
                  setSearchQuery('');
                }}
                className="text-[#167D52] hover:underline font-medium"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>

        {/* Drafts List / Cards */}
        {isLoading ? (
          <div className="p-12 text-center space-y-3 bg-white rounded-xl border border-[#CBD5E1]">
            <RefreshCw className="w-8 h-8 text-[#167D52] animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#132A1E]">Loading offline drafts from IndexedDB...</p>
            <p className="text-xs text-slate-400">Querying local device storage stores.</p>
          </div>
        ) : filteredDrafts.length === 0 ? (
          allDrafts.length === 0 ? (
            /* Global Empty State: No drafts exist at all */
            <EmptyState
              icon={Database}
              title="No Offline Drafts Found"
              description="You have no locally saved measurement or follow-up drafts on this device. Any drafts created while offline will appear here."
              action={
                <div className="flex items-center gap-2 pt-2">
                  <Link to="/growth-entry">
                    <Button size="sm" className="bg-[#167D52] hover:bg-[#126642] text-xs">
                      Record Measurement
                    </Button>
                  </Link>
                  <Link to="/supervisor">
                    <Button size="sm" variant="outline" className="text-xs">
                      Supervisor Dashboard
                    </Button>
                  </Link>
                </div>
              }
            />
          ) : (
            /* Filtered Empty State: Drafts exist, but none match current filter */
            <EmptyState
              icon={Filter}
              title="No Drafts Match Filter"
              description="Try selecting a different filter option or clear your search query to see other pending local drafts."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTypeFilter('ALL');
                    setStatusFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="text-xs"
                >
                  Clear All Filters
                </Button>
              }
            />
          )
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span>Showing <strong>{filteredDrafts.length}</strong> of {allDrafts.length} total local drafts</span>
              <span>Sorted by most recently updated</span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {filteredDrafts.map((draft) => {
                const isMeasurement = draft.draftType === 'MEASUREMENT';
                return (
                  <Card
                    key={draft.draftId}
                    className="border border-[#CBD5E1] hover:border-[#9DD2BC] transition-all bg-white shadow-2xs overflow-hidden"
                  >
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Left: Type Icon + Child Metadata */}
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs',
                              isMeasurement
                                ? 'bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/40'
                                : 'bg-sky-50 text-sky-700 border border-sky-200'
                            )}
                          >
                            {isMeasurement ? (
                              <Scale className="w-5 h-5" />
                            ) : (
                              <ClipboardList className="w-5 h-5" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-[#132A1E]">
                                {draft.childName || 'Synthetic Child'}
                              </span>
                              <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {draft.childRefId}
                              </span>

                              {/* Draft Type Badge */}
                              <Badge
                                variant="outline"
                                className={cn(
                                  'text-[10px] font-semibold',
                                  isMeasurement
                                    ? 'bg-[#EAF6F0] text-[#167D52] border-[#9DD2BC]'
                                    : 'bg-sky-50 text-sky-800 border-sky-300'
                                )}
                              >
                                {draft.typeLabel}
                              </Badge>

                              {/* Validation / Action Status Badge */}
                              {isMeasurement ? (
                                draft.validationStatus === 'VALID' ? (
                                  <Badge className="bg-[#DCFCE7] text-[#15803D] border-[#86EFAC] text-[10px] flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Valid</span>
                                  </Badge>
                                ) : draft.validationStatus === 'NEEDS_REVIEW' ? (
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />
                                    <span>Requires Review</span>
                                  </Badge>
                                ) : (
                                  <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[10px] flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    <span>Invalid Data</span>
                                  </Badge>
                                )
                              ) : (
                                <Badge className="bg-sky-100 text-sky-800 border-sky-300 text-[10px]">
                                  {draft.actionLabel || draft.actionType}
                                </Badge>
                              )}

                              {/* Sync Lifecycle Status Badge */}
                              {draft.status === 'PENDING' ? (
                                <Badge variant="outline" className="text-[10px] font-medium bg-amber-50 text-amber-700 border-amber-300">
                                  Pending Sync
                                </Badge>
                              ) : draft.status === 'IN_FLIGHT' ? (
                                <Badge className="text-[10px] font-medium bg-blue-100 text-blue-800 border-blue-300 animate-pulse">
                                  Syncing In Flight...
                                </Badge>
                              ) : draft.status === 'SYNCED' ? (
                                <Badge className="text-[10px] font-medium bg-emerald-100 text-emerald-800 border-emerald-300 flex items-center gap-1">
                                  <CheckCheck className="w-3 h-3 text-emerald-600" />
                                  <span>Simulated Synced</span>
                                </Badge>
                              ) : draft.status === 'CONFLICT' ? (
                                <Badge className="text-[10px] font-medium bg-purple-100 text-purple-800 border-purple-300 flex items-center gap-1">
                                  <AlertOctagon className="w-3 h-3 text-purple-600" />
                                  <span>Sync Conflict</span>
                                </Badge>
                              ) : (
                                <Badge className="text-[10px] font-medium bg-rose-100 text-rose-800 border-rose-300">
                                  Sync Failed
                                </Badge>
                              )}
                            </div>

                            {/* Payload Details Preview */}
                            <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                              {isMeasurement ? (
                                <>
                                  <span>
                                    Weight: <strong>{draft.weightKg !== null && draft.weightKg !== undefined ? `${draft.weightKg} kg` : '—'}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    Height: <strong>{draft.heightCm !== null && draft.heightCm !== undefined ? `${draft.heightCm} cm` : '—'}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    Method: <span className="capitalize">{draft.method?.replace('_', ' ') || 'Length'}</span>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    Date: {draft.measurementDate || 'N/A'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span>
                                    Priority: <strong className="text-amber-800">{draft.priorityLabel || draft.priority}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    Due Date: <strong>{draft.dueDate || 'N/A'}</strong>
                                  </span>
                                  {draft.notes && (
                                    <>
                                      <span>•</span>
                                      <span className="italic truncate max-w-xs text-slate-500">
                                        "{draft.notes}"
                                      </span>
                                    </>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Storage & Timestamp Metadata */}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 pt-0.5">
                              <Database className="w-3 h-3 text-slate-400" />
                              <span>IndexedDB Local Storage</span>
                              <span>•</span>
                              <span>Updated {formatDate(draft.updatedAt || draft.createdAt)}</span>
                              {draft.officialRecordId && (
                                <>
                                  <span>•</span>
                                  <span className="text-emerald-700 font-mono font-medium">
                                    Official Ref: {draft.officialRecordId}
                                  </span>
                                </>
                              )}
                              {draft.officialTaskId && (
                                <>
                                  <span>•</span>
                                  <span className="text-emerald-700 font-mono font-medium">
                                    Task Ref: {draft.officialTaskId}
                                  </span>
                                </>
                              )}
                              {draft.syncNotice && (
                                <>
                                  <span>•</span>
                                  <span className="text-slate-500 italic">
                                    {draft.syncNotice}
                                  </span>
                                </>
                              )}
                              {draft.derivedAssessment && (
                                <>
                                  <span>•</span>
                                  <span className={`text-[11px] font-medium ${
                                    draft.isAuthoritativeServerAssessment
                                      ? 'text-emerald-700'
                                      : 'text-amber-700'
                                  }`}>
                                    {draft.isAuthoritativeServerAssessment
                                      ? 'Server Growth Assessment'
                                      : 'Simulated Assessment'}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0">
                          {/* Needs Review Approval Button (Phase 8D.2) */}
                          {isMeasurement && draft.validationStatus === 'NEEDS_REVIEW' && !draft.reviewConfirmed && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleConfirmReview(draft)}
                              className="text-xs flex items-center gap-1.5 border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              title="Confirm clinical measurement review and permit synchronization"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                              <span>Approve Sync</span>
                            </Button>
                          )}

                          {/* Conflict Resolution Button */}
                          {draft.status === 'CONFLICT' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConflictModalDraft(draft)}
                              className="text-xs flex items-center gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50"
                              title="Resolve Server Conflict"
                            >
                              <AlertOctagon className="w-3.5 h-3.5" />
                              <span>Resolve Conflict</span>
                            </Button>
                          )}

                          {/* Individual Sync / Retry Button */}
                          {draft.status !== 'SYNCED' && draft.status !== 'IN_FLIGHT' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSyncSingle(draft)}
                              disabled={isSyncing}
                              className="text-xs flex items-center gap-1.5 border-[#167D52] text-[#167D52] hover:bg-[#EAF6F0]"
                              title={draft.status === 'FAILED' ? 'Retry Synchronization' : 'Sync Draft Now'}
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              <span>{draft.status === 'FAILED' ? 'Retry Sync' : 'Sync'}</span>
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              isMeasurement
                                ? handleResumeMeasurementDraft(draft)
                                : handleResumeFollowUpDraft(draft)
                            }
                            className="text-xs flex items-center gap-1.5 border-slate-300 text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Resume / Edit</span>
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(draft)}
                            className="text-xs text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2"
                            title="Delete Draft"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Two-Step Deletion Confirmation Modal */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  Delete Locally Saved Draft?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Are you sure you want to delete this {deleteTarget.typeLabel?.toLowerCase()} for{' '}
                  <strong>{deleteTarget.childName}</strong> ({deleteTarget.childRefId})? This action will permanently remove it from your device's IndexedDB storage and cannot be undone.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setDeleteTarget(null)}
                  disabled={isDeleting}
                  className="flex-1 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  {isDeleting ? 'Deleting...' : 'Confirm Deletion'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Conflict Resolution Modal */}
        {conflictModalDraft && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-rose-200">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertOctagon className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  Server Conflict Detected
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  The backend reported a conflict (409) for{' '}
                  <strong>{conflictModalDraft.childName}</strong> ({conflictModalDraft.childRefId}).
                </p>
              </div>

              <div className="p-3.5 bg-rose-50/70 border border-rose-200/60 rounded-xl space-y-2 text-xs">
                <div className="flex items-center justify-between text-rose-800 font-medium">
                  <span>Conflict Detail:</span>
                  <span className="font-mono text-[11px] bg-rose-100 px-1.5 py-0.5 rounded">
                    {conflictModalDraft.conflictData?.code || 'RESOURCE_CONFLICT'}
                  </span>
                </div>
                <p className="text-rose-700 text-xs leading-relaxed">
                  {conflictModalDraft.syncError ||
                    conflictModalDraft.conflictData?.message ||
                    'A newer record exists on the server. Please inspect and update your local observations before resubmitting.'}
                </p>
                {conflictModalDraft.conflictData?.serverTimestamp && (
                  <div className="text-[11px] text-rose-600">
                    Server Timestamp: {formatDate(conflictModalDraft.conflictData.serverTimestamp)}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setConflictModalDraft(null)}
                  className="w-full sm:w-auto flex-1 text-xs text-slate-600"
                >
                  Keep in Local Storage
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const target = conflictModalDraft;
                    setConflictModalDraft(null);
                    setDeleteTarget(target);
                  }}
                  className="w-full sm:w-auto text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  Discard Draft
                </Button>
                <Button
                  onClick={() => {
                    const target = conflictModalDraft;
                    setConflictModalDraft(null);
                    if (target.draftType === 'MEASUREMENT') {
                      handleResumeMeasurementDraft(target);
                    } else {
                      handleResumeFollowUpDraft(target);
                    }
                  }}
                  className="w-full sm:w-auto flex-1 bg-[#167D52] hover:bg-[#126642] text-white text-xs font-semibold"
                >
                  Edit & Resolve
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Resumed Supervisor Follow-Up Modal */}
        {isFollowUpModalOpen && activeFollowUpChild && (
          <SupervisorFollowUpModal
            isOpen={isFollowUpModalOpen}
            child={activeFollowUpChild}
            initialDraft={activeFollowUpDraft}
            onClose={() => {
              setIsFollowUpModalOpen(false);
              setActiveFollowUpDraft(null);
              setActiveFollowUpChild(null);
            }}
            onFollowUpSaved={async () => {
              setIsFollowUpModalOpen(false);
              setActiveFollowUpDraft(null);
              setActiveFollowUpChild(null);
              await loadAllDrafts();
            }}
          />
        )}
      </div>
    </PageTransition>
  );
};

export default UnifiedOfflineDraftsPage;
