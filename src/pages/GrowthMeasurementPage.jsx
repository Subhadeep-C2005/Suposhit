/**
 * ============================================================================
 * SUPOSHIT – GROWTH MEASUREMENT ENTRY & QUALITY VALIDATION (PHASE 6A & 6B)
 * ============================================================================
 * 
 * Professional frontline Growth Measurement Entry with Quality Validation:
 * - Child search & selection with real-time matching
 * - Measurement date with automatic age calculation at measurement time
 * - Decimal precision weight (kg) and height (cm) inputs
 * - Reusable 3-tier validation: VALID, NEEDS_REVIEW, INVALID
 * - Historical consistency checks (negative height, large drops/gains, repeat records, short intervals)
 * - Structured warning presentation: What detected, Why needs attention, Worker action
 * - Worker actions: Edit Measurement, Recheck Measurement, Confirm and Continue, Cancel Entry
 * - Interactive Recheck Measurement guidance checklist
 * - Review screen with side-by-side previous visit vs new visit delta comparison
 * - Shared synchronization with Child Profile charts and registry records
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Scale,
  Ruler,
  Calendar,
  User,
  Search,
  Check,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  AlertTriangle,
  AlertCircle,
  Building2,
  Info,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Copy,
  Clock,
  ArrowUpRight,
  TrendingUp,
  FileText,
  UserCheck,
  X,
  ShieldCheck,
  HelpCircle,
  ClipboardCheck,
  Edit3,
  Save,
  FileDown,
  FolderOpen,
  Database,
  WifiOff,
  Trash2,
  History,
  FileCheck,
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
} from '../components/ui';
import { PageTransition, FadeIn } from '../components/motion';
import { childService } from '../services/childService';
import {
  MEASUREMENT_CONFIG,
  calculateAgeAtDate,
  recordGrowthMeasurement,
} from '../services/measurementService';
import {
  runMeasurementQualityChecks,
  VALIDATION_CONFIG,
} from '../utils/measurementValidation';
import { MEASUREMENT_METHODS } from '../data/mockCentresData';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useAuthStore } from '../store/useAuthStore';
import { measurementDraftService } from '../services/measurementDraftService';

export const GrowthMeasurementPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Network and Authentication Scope
  const { isOffline, isOnline } = useNetworkStatus();
  const { user } = useAuthStore();
  const userScope = useMemo(() => ({ userId: user?.id || 'usr_aww_001' }), [user?.id]);

  // Offline Draft States (Phase 8C.1)
  const [localDrafts, setLocalDrafts] = useState([]);
  const [pendingDraftsCount, setPendingDraftsCount] = useState(0);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [savedDraftResult, setSavedDraftResult] = useState(null);
  const [draftsFilter, setDraftsFilter] = useState('ALL');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Child Selection state
  const [searchQuery, setSearchQuery] = useState('');
  const [registeredChildren, setRegisteredChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [previousMeasurement, setPreviousMeasurement] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // Workflow steps: 'select' | 'form' | 'review' | 'success' | 'draft_saved' | 'drafts_list'
  const [step, setStep] = useState('select');

  // Form State
  const [formData, setFormData] = useState({
    measurementDate: new Date().toISOString().split('T')[0],
    weightKg: '',
    heightCm: '',
    method: 'recumbent_length',
    recordedBy: user?.name ? `${user.name} (${user.facility || 'Frontline Worker'})` : 'Suman Devi (AWC-04 Rampur)',
    notes: '',
  });

  // Validation Result State (Phase 6B 3-Tier System)
  const [qualityResult, setQualityResult] = useState({
    status: 'VALID',
    errors: [],
    warnings: [],
    summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 },
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [workerConfirmedReview, setWorkerConfirmedReview] = useState(false);
  const [isRecheckModalOpen, setIsRecheckModalOpen] = useState(false);

  // Submission States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // Load and refresh local drafts from IndexedDB for the current user
  const reloadLocalDrafts = async () => {
    try {
      const drafts = await measurementDraftService.listDrafts(userScope);
      setLocalDrafts(drafts);
      setPendingDraftsCount(drafts.filter((d) => d.status === 'PENDING').length);
    } catch (e) {
      console.warn('Could not load local drafts:', e);
    }
  };

  useEffect(() => {
    reloadLocalDrafts();
  }, [userScope]);

  // 1. Load initial child list from shared registry service
  useEffect(() => {
    async function loadChildren() {
      setIsSearching(true);
      try {
        const res = await childService.getChildren({ pageSize: 50 });
        setRegisteredChildren(res.data);

        // Pre-select child if refId passed in URL query param
        const prefillRef = searchParams.get('refId') || searchParams.get('childId');
        if (prefillRef) {
          const match = res.data.find((c) => c.refId === prefillRef || c.id === prefillRef);
          if (match) {
            handleSelectChild(match);
          }
        }
      } catch (err) {
        console.error('Error loading children for measurement:', err);
      } finally {
        setIsSearching(false);
      }
    }
    loadChildren();
  }, [searchParams]);

  // Filtered children for search
  const filteredChildren = useMemo(() => {
    if (!searchQuery.trim()) {
      return registeredChildren.slice(0, 8);
    }
    const q = searchQuery.trim().toLowerCase();
    return registeredChildren.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.refId.toLowerCase().includes(q) ||
        (c.motherName && c.motherName.toLowerCase().includes(q))
    );
  }, [searchQuery, registeredChildren]);

  // Handle Child Selection
  const handleSelectChild = async (child) => {
    setSelectedChild(child);
    setSearchQuery('');
    setSubmitError(null);
    setWorkerConfirmedReview(false);

    // Fetch previous measurements for this child
    try {
      const profile = await childService.getChildProfile(child.refId);
      const measurements = profile.measurements || [];
      const latest = measurements.length > 0 ? measurements[measurements.length - 1] : null;
      setPreviousMeasurement(latest);

      // Auto-set recommended measurement method based on child age
      const defaultMethod = child.ageMonths < 24 ? 'recumbent_length' : 'standing_height';
      setFormData((prev) => ({
        ...prev,
        method: defaultMethod,
        weightKg: '',
        heightCm: '',
      }));
    } catch (e) {
      console.warn('Could not load profile history for selected child:', e);
    }

    setStep('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Deselect child and return to search
  const handleClearSelectedChild = () => {
    setSelectedChild(null);
    setPreviousMeasurement(null);
    setFieldErrors({});
    setQualityResult({
      status: 'VALID',
      errors: [],
      warnings: [],
      summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 },
    });
    setWorkerConfirmedReview(false);
    setStep('select');
  };

  // Real-time Age Calculation at Measurement Date
  const ageAtMeasurement = useMemo(() => {
    if (!selectedChild) return null;
    return calculateAgeAtDate(
      selectedChild.dob || selectedChild.ageMonths,
      formData.measurementDate
    );
  }, [selectedChild, formData.measurementDate]);

  // Run Phase 6B Validation Checks
  const handleRunValidationAndProceed = () => {
    setSubmitError(null);
    setWorkerConfirmedReview(false);

    const result = runMeasurementQualityChecks(formData, selectedChild, previousMeasurement);
    setQualityResult(result);

    // Map errors to field level for visual indicators
    const fieldErrMap = {};
    result.errors.forEach((e) => {
      fieldErrMap[e.field] = e.message;
    });
    setFieldErrors(fieldErrMap);

    if (result.status === 'INVALID') {
      // Basic input error: keep worker on form with clear errors
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Status is VALID or NEEDS_REVIEW: proceed to review screen
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Save as Local Draft (Phase 8C.1 Offline Storage)
  const handleSaveLocalDraft = async () => {
    if (!selectedChild) return;
    setIsSavingDraft(true);
    setSubmitError(null);

    try {
      // Validate inputs using Phase 6B quality rules without duplication
      const validation = runMeasurementQualityChecks(formData, selectedChild, previousMeasurement);
      setQualityResult(validation);

      let savedRecord;
      if (editingDraftId) {
        // Updating an existing local draft
        savedRecord = await measurementDraftService.updateDraft(
          editingDraftId,
          {
            childRefId: selectedChild.refId,
            childName: selectedChild.name,
            childGender: selectedChild.gender,
            childAgeMonths: selectedChild.ageMonths,
            childDob: selectedChild.dob,
            measurementDate: formData.measurementDate,
            weightKg: formData.weightKg !== '' ? Number(formData.weightKg) : null,
            heightCm: formData.heightCm !== '' ? Number(formData.heightCm) : null,
            method: formData.method,
            recordedBy: formData.recordedBy,
            notes: formData.notes,
          },
          userScope,
          validation
        );
      } else {
        // Creating a new local draft
        savedRecord = await measurementDraftService.saveDraft({
          formData,
          child: selectedChild,
          userScope,
          qualityResult: validation,
        });
      }

      setSavedDraftResult(savedRecord);
      await reloadLocalDrafts();
      setStep('draft_saved');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Failed to save local draft:', err);
      setSubmitError({
        message: err.message || 'Unable to save local draft.',
        code: err.code || 'DRAFT_ERROR',
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  // Resume / Edit an Existing Local Draft
  const handleResumeDraft = async (draft) => {
    setEditingDraftId(draft.draftId);
    let child = registeredChildren.find((c) => c.refId === draft.childRefId);
    if (!child) {
      child = {
        id: draft.childRefId,
        refId: draft.childRefId,
        name: draft.childName || 'Synthetic Child Record',
        gender: draft.childGender || 'male',
        ageMonths: draft.childAgeMonths ?? 12,
        dob: draft.childDob || '2025-01-01',
        isSynthetic: true,
        dataEnvironment: 'synthetic_demo',
        syntheticProvenanceSignature: 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026',
      };
    }
    setSelectedChild(child);

    // Fetch previous measurement for deltas if available
    try {
      const profile = await childService.getChildProfile(child.refId);
      const measurements = profile.measurements || [];
      const latest = measurements.length > 0 ? measurements[measurements.length - 1] : null;
      setPreviousMeasurement(latest);
    } catch (e) {
      setPreviousMeasurement(null);
    }

    setFormData({
      measurementDate: draft.measurementDate || new Date().toISOString().split('T')[0],
      weightKg: draft.weightKg !== null && draft.weightKg !== undefined ? String(draft.weightKg) : '',
      heightCm: draft.heightCm !== null && draft.heightCm !== undefined ? String(draft.heightCm) : '',
      method: draft.method || 'recumbent_length',
      recordedBy: draft.recordedBy || (user?.name ? `${user.name} (${user.facility || 'Frontline Worker'})` : 'Suman Devi (AWC-04 Rampur)'),
      notes: draft.notes || '',
    });

    const validation = runMeasurementQualityChecks(
      {
        measurementDate: draft.measurementDate,
        weightKg: draft.weightKg,
        heightCm: draft.heightCm,
        method: draft.method,
      },
      child,
      null
    );
    setQualityResult(validation);

    setStep('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Resume draft from URL query parameter (draftId or resumeDraftId)
  useEffect(() => {
    const resumeDraftId = searchParams.get('draftId') || searchParams.get('resumeDraftId');
    if (!resumeDraftId) return;

    let isMounted = true;
    async function loadAndResume() {
      try {
        const draft = await measurementDraftService.getDraft(resumeDraftId, userScope);
        if (draft && isMounted) {
          await handleResumeDraft(draft);
        }
      } catch (err) {
        console.warn('Could not auto-resume draft from query param:', err);
      }
    }
    loadAndResume();
    return () => {
      isMounted = false;
    };
  }, [searchParams, userScope]);

  // Delete a Local Draft
  const handleDeleteDraft = async (draftId) => {
    try {
      await measurementDraftService.deleteDraft(draftId, userScope);
      await reloadLocalDrafts();
      setDeleteConfirmId(null);
    } catch (err) {
      console.error('Failed to delete draft:', err);
    }
  };

  // Submit Measurement
  const handleConfirmSubmit = async (allowDuplicate = false) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await recordGrowthMeasurement(
        {
          childId: selectedChild.id,
          refId: selectedChild.refId,
          measurementDate: formData.measurementDate,
          weightKg: formData.weightKg,
          heightCm: formData.heightCm,
          method: formData.method,
          recordedBy: formData.recordedBy,
          notes: formData.notes,
        },
        { allowDuplicate }
      );

      setSubmissionResult(response);
      setStep('success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Measurement submission failed:', err);
      setSubmitError({
        message: err.message || 'Unable to record measurement.',
        code: err.code,
        existingRecord: err.existingRecord,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset for next measurement
  const handleResetForAnother = () => {
    setSelectedChild(null);
    setPreviousMeasurement(null);
    setSubmissionResult(null);
    setSavedDraftResult(null);
    setEditingDraftId(null);
    setFieldErrors({});
    setQualityResult({
      status: 'VALID',
      errors: [],
      warnings: [],
      summary: { hasErrors: false, hasWarnings: false, totalIssues: 0 },
    });
    setWorkerConfirmedReview(false);
    setFormData({
      measurementDate: new Date().toISOString().split('T')[0],
      weightKg: '',
      heightCm: '',
      method: 'recumbent_length',
      recordedBy: user?.name ? `${user.name} (${user.facility || 'Frontline Worker'})` : 'Suman Devi (AWC-04 Rampur)',
      notes: '',
    });
    setStep('select');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Copy measurement ID
  const handleCopyId = (id) => {
    navigator.clipboard?.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Deltas for review screen
  const comparisonDeltas = useMemo(() => {
    if (!previousMeasurement || !formData.weightKg || !formData.heightCm) {
      return null;
    }
    const currentWt = Number(formData.weightKg);
    const prevWt = Number(previousMeasurement.weightKg);
    const wtDelta = currentWt - prevWt;

    const currentHt = Number(formData.heightCm);
    const prevHt = Number(previousMeasurement.heightCm);
    const htDelta = currentHt - prevHt;

    return {
      wtDelta: wtDelta.toFixed(2),
      htDelta: htDelta.toFixed(1),
      isWeightGain: wtDelta >= 0,
      isHeightGain: htDelta >= 0,
    };
  }, [previousMeasurement, formData.weightKg, formData.heightCm]);

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto space-y-6 pb-16">
        {/* =================================================================== */}
        {/* TOP HEADER & BREADCRUMBS                                            */}
        {/* =================================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#163828]">
                Growth Measurement Entry
              </h1>
              <Badge variant="neutral" size="sm" className="hidden sm:inline-flex text-[11px] font-mono">
                Phase 6B Quality Validation
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#4A6356] mt-0.5">
              Rapid anthropometric recording with real-time biological consistency checks and measurement quality review.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <Button
              variant={step === 'drafts_list' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                if (step === 'drafts_list') {
                  setStep('select');
                } else {
                  reloadLocalDrafts();
                  setStep('drafts_list');
                }
              }}
              className={`gap-1.5 text-xs ${
                step === 'drafts_list'
                  ? 'bg-[#167D52] text-white hover:bg-[#126642]'
                  : 'text-[#334155] border-[#CBD5E1] hover:bg-slate-50'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Local Drafts</span>
              {pendingDraftsCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                  {pendingDraftsCount}
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/children')}
              className="gap-1.5 text-xs text-[#334155] border-[#CBD5E1] hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Registry</span>
            </Button>
          </div>
        </div>

        {/* Poshan Quality Framework Notice */}
        <div className="bg-[#EAF6F0] border border-[#BDE0D0] rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-[#167D52]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              <strong>Measurement Quality Assurance:</strong> Identifying suspicious or inconsistent values prior to storage. This is a measurement accuracy audit, not a clinical diagnosis.
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-[#BDE0D0]">
            Poshan Framework v2.4
          </span>
        </div>

        {/* Step 1 Offline Notification */}
        {isOffline && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-amber-900 shadow-2xs">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold">Offline Draft Mode Active:</span>
                <Badge variant="warning" size="sm" className="text-[10px]">No Network Connection</Badge>
              </div>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                You are currently offline. You can select from cached local children or record measurements and click <strong>"Save as Local Draft"</strong>. Local drafts will be stored safely on this device via IndexedDB and can be submitted when connectivity is restored.
              </p>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {submitError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm text-red-900">
                  {submitError.code === 'DUPLICATE_MEASUREMENT'
                    ? 'Measurement Already Recorded for This Date'
                    : 'Measurement Submission Error'}
                </h4>
                <p className="mt-0.5 text-red-700">{submitError.message}</p>
              </div>
            </div>

            {submitError.code === 'DUPLICATE_MEASUREMENT' && (
              <div className="pt-2 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleConfirmSubmit(true)}
                  className="bg-white border-red-300 text-red-800 hover:bg-red-100 text-xs"
                >
                  Override & Save Secondary Measurement
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep('form')}
                  className="bg-white border-slate-300 text-slate-700 text-xs"
                >
                  Change Measurement Date
                </Button>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* STEP 1: CHILD SEARCH & SELECTION                                    */}
        {/* =================================================================== */}
        {step === 'select' && (
          <FadeIn>
            <Card className="bg-white border-[#E2E8F0] shadow-sm">
              <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4 sm:p-5">
                <CardTitle className="text-base font-bold text-[#163828] flex items-center gap-2">
                  <User className="w-4 h-4 text-[#167D52]" />
                  <span>Select Child for Growth Monitoring</span>
                </CardTitle>
                <CardDescription className="text-xs text-[#64748B]">
                  Search by child’s full name, mother’s name, or unique reference ID.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 sm:p-6 space-y-4">
                {/* Search Input Bar */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search child by name, reference ID (CHD-UP-24...), or mother..."
                    className="w-full pl-9 pr-9 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#167D52] transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Candidate Children List */}
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-semibold text-[#4A6356] block">
                    {searchQuery ? `Search Results (${filteredChildren.length})` : 'Enrolled Children at Centre'}
                  </span>

                  {filteredChildren.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredChildren.map((child) => (
                        <div
                          key={child.id}
                          onClick={() => handleSelectChild(child)}
                          className="p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#167D52] hover:bg-[#EAF6F0]/30 transition-all cursor-pointer flex items-center justify-between group shadow-2xs"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                child.gender === 'Female'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {child.name.charAt(0)}
                            </div>
                            <div>
                              <h4 className="font-semibold text-xs sm:text-sm text-[#163828] group-hover:text-[#167D52]">
                                {child.name}
                              </h4>
                              <p className="text-[11px] text-[#64748B]">
                                {child.ageDisplay} • {child.gender} • M: {child.motherName}
                              </p>
                              <span className="font-mono text-[10px] text-slate-500">
                                {child.refId}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <Badge variant={child.growthVariant} size="sm">
                              {child.growthStatusLabel}
                            </Badge>
                            <span className="text-[10px] text-slate-400">
                              {child.weightKg ? `${child.weightKg} kg` : 'No baseline'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-500 border border-dashed rounded-xl">
                      No registered children match the query "{searchQuery}".
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* STEP 2: MEASUREMENT ENTRY FORM                                      */}
        {/* =================================================================== */}
        {step === 'form' && selectedChild && (
          <FadeIn>
            <div className="space-y-5">
              {/* Selected Child Header Card */}
              <div className="p-4 rounded-2xl bg-white border border-[#BDE0D0] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-base shrink-0 ${
                      selectedChild.gender === 'Female'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {selectedChild.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-[#163828]">
                        {selectedChild.name}
                      </h3>
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                        {selectedChild.refId}
                      </span>
                      {editingDraftId && (
                        <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full font-semibold">
                          Editing Offline Draft
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4A6356] mt-0.5">
                      Mother: <strong>{selectedChild.motherName}</strong> • {selectedChild.gender} • {selectedChild.centreName}
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearSelectedChild}
                  className="text-xs border-[#CBD5E1] text-[#475569] hover:bg-slate-50 self-start sm:self-auto"
                >
                  Change Child
                </Button>
              </div>

              {/* Form Validation Errors Callout (If fundamental errors exist) */}
              {qualityResult.errors.length > 0 && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-red-900">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span>Please correct the following input errors before proceeding:</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5 text-red-700">
                    {qualityResult.errors.map((e, idx) => (
                      <li key={idx}><strong>{e.title}:</strong> {e.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Main Measurement Entry Form */}
              <Card className="bg-white border-[#E2E8F0] shadow-sm">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4 sm:p-5">
                  <CardTitle className="text-base font-bold text-[#163828]">
                    Record Monthly Checkup Parameters
                  </CardTitle>
                  <CardDescription className="text-xs text-[#64748B]">
                    Ensure accurate tare calibration before placing the child on the scale or length board.
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-5 sm:p-6 space-y-5">
                  {/* Row 1: Measurement Date & Automatic Age Banner */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                        Measurement Date <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="measurement-date"
                        type="date"
                        max={new Date().toISOString().split('T')[0]}
                        value={formData.measurementDate}
                        onChange={(e) => {
                          setFormData({ ...formData, measurementDate: e.target.value });
                          if (fieldErrors.measurementDate) setFieldErrors({ ...fieldErrors, measurementDate: null });
                        }}
                        error={fieldErrors.measurementDate}
                      />
                    </div>

                    {/* Derived Age at Measurement Date */}
                    {ageAtMeasurement && (
                      <div className="p-3.5 rounded-xl bg-[#EAF6F0]/60 border border-[#BDE0D0] flex flex-col justify-center">
                        <span className="text-[11px] font-semibold text-[#167D52] flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          Age at Measurement Date
                        </span>
                        <span className="text-base font-bold text-[#163828] mt-0.5">
                          {ageAtMeasurement.ageDisplay} ({ageAtMeasurement.totalMonths} months)
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Row 2: Weight & Height Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    {/* Weight (kg) */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-[#163828]">
                          Weight (Kilograms) <span className="text-red-500">*</span>
                        </label>
                        {previousMeasurement && previousMeasurement.weightKg && (
                          <span className="text-[11px] text-slate-500">
                            Prev: <strong>{previousMeasurement.weightKg} kg</strong> ({previousMeasurement.date})
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="weight-input"
                          type="number"
                          step="0.05"
                          placeholder="e.g. 8.45"
                          value={formData.weightKg}
                          onChange={(e) => {
                            setFormData({ ...formData, weightKg: e.target.value });
                            if (fieldErrors.weightKg) setFieldErrors({ ...fieldErrors, weightKg: null });
                          }}
                          className={`w-full pr-10 pl-3 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 ${
                            fieldErrors.weightKg
                              ? 'border-red-400 focus:ring-red-400 bg-red-50/20'
                              : 'border-[#CBD5E1] focus:ring-[#167D52]'
                          }`}
                        />
                        <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-500 text-xs font-semibold">
                          kg
                        </span>
                      </div>
                      {fieldErrors.weightKg && (
                        <p className="text-xs text-red-600 mt-1">{fieldErrors.weightKg}</p>
                      )}
                    </div>

                    {/* Height / Length (cm) */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-[#163828]">
                          Height / Stature (Centimetres) <span className="text-red-500">*</span>
                        </label>
                        {previousMeasurement && previousMeasurement.heightCm && (
                          <span className="text-[11px] text-slate-500">
                            Prev: <strong>{previousMeasurement.heightCm} cm</strong> ({previousMeasurement.date})
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="height-input"
                          type="number"
                          step="0.1"
                          placeholder="e.g. 74.2"
                          value={formData.heightCm}
                          onChange={(e) => {
                            setFormData({ ...formData, heightCm: e.target.value });
                            if (fieldErrors.heightCm) setFieldErrors({ ...fieldErrors, heightCm: null });
                          }}
                          className={`w-full pr-10 pl-3 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 ${
                            fieldErrors.heightCm
                              ? 'border-red-400 focus:ring-red-400 bg-red-50/20'
                              : 'border-[#CBD5E1] focus:ring-[#167D52]'
                          }`}
                        />
                        <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-500 text-xs font-semibold">
                          cm
                        </span>
                      </div>
                      {fieldErrors.heightCm && (
                        <p className="text-xs text-red-600 mt-1">{fieldErrors.heightCm}</p>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Measurement Method */}
                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Measurement Method <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.method}
                      onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                      className="w-full py-2.5 px-3 text-sm bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                    >
                      {MEASUREMENT_METHODS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Row 4: Recorded By */}
                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Recorded By (Anganwadi Worker) <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="recorded-by"
                      type="text"
                      value={formData.recordedBy}
                      onChange={(e) => setFormData({ ...formData, recordedBy: e.target.value })}
                      error={fieldErrors.recordedBy}
                    />
                  </div>

                  {/* Row 5: Optional Observation Notes */}
                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Frontline Observation Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="e.g. Child calm and cooperative, appetite good, mother provided diet counsel..."
                      className="w-full p-3 text-xs bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                    />
                  </div>

                  {/* Bottom Navigation */}
                  <div className="pt-4 border-t border-[#F1F5F9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      onClick={handleClearSelectedChild}
                      className="text-xs border-[#CBD5E1]"
                    >
                      Cancel Entry
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        onClick={handleSaveLocalDraft}
                        disabled={isSavingDraft || !formData.weightKg || !formData.heightCm}
                        className="gap-1.5 text-xs border-[#167D52] text-[#167D52] hover:bg-[#EAF6F0] font-medium"
                      >
                        <Save className="w-4 h-4" />
                        <span>{isSavingDraft ? 'Saving Draft...' : editingDraftId ? 'Update Local Draft' : 'Save as Local Draft'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={handleRunValidationAndProceed}
                        className="gap-1.5 text-xs bg-[#167D52] hover:bg-[#126642] text-white font-medium"
                      >
                        <span>Validate & Review Measurements</span>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* STEP 3: REVIEW & MEASUREMENT QUALITY ASSESSMENT                     */}
        {/* =================================================================== */}
        {step === 'review' && selectedChild && (
          <FadeIn>
            <div className="space-y-5">
              {/* Quality Status Assessment Header Card */}
              <div
                className={`p-4 sm:p-5 rounded-2xl border shadow-xs transition-all ${
                  qualityResult.status === 'VALID'
                    ? 'bg-[#EAF6F0] border-[#BDE0D0]'
                    : 'bg-amber-50/70 border-amber-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        qualityResult.status === 'VALID'
                          ? 'bg-[#167D52] text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {qualityResult.status === 'VALID' ? (
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      ) : (
                        <AlertTriangle className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Data Quality Check Status
                        </span>
                        <Badge
                          variant={qualityResult.status === 'VALID' ? 'success' : 'warning'}
                          size="sm"
                          className="font-bold uppercase tracking-wider"
                        >
                          {qualityResult.status === 'VALID' ? 'Valid' : 'Needs Review'}
                        </Badge>
                      </div>
                      <h3 className="font-bold text-base text-[#163828] mt-0.5">
                        {qualityResult.status === 'VALID'
                          ? 'All Biological Consistency & Quality Checks Passed'
                          : `${qualityResult.warnings.length} Potential Inconsistenc${
                              qualityResult.warnings.length > 1 ? 'ies' : 'y'
                            } Flagged for Attention`}
                      </h3>
                    </div>
                  </div>

                  {qualityResult.status === 'NEEDS_REVIEW' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsRecheckModalOpen(true)}
                      className="gap-1.5 text-xs border-amber-300 bg-white text-amber-900 hover:bg-amber-100 self-start sm:self-auto shrink-0"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Recheck Guidelines</span>
                    </Button>
                  )}
                </div>

                {/* Structured Warning Cards (What detected, Why needs attention, Worker action) */}
                {qualityResult.warnings.length > 0 && (
                  <div className="mt-4 space-y-3 pt-3 border-t border-amber-200/80">
                    {qualityResult.warnings.map((w, idx) => (
                      <div
                        key={idx}
                        className="bg-white p-3.5 sm:p-4 rounded-xl border border-amber-200 text-xs shadow-2xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-amber-900 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>{w.title}</span>
                          </h4>
                          <span className="text-[10px] uppercase font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                            Field: {w.field}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-slate-700 pt-1">
                          {/* What was detected */}
                          <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100">
                            <span className="font-bold text-[11px] text-amber-900 block mb-0.5">
                              1. What Was Detected:
                            </span>
                            <p className="text-[11px] leading-relaxed">{w.whatDetected}</p>
                          </div>

                          {/* Why it needs attention */}
                          <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100">
                            <span className="font-bold text-[11px] text-amber-900 block mb-0.5">
                              2. Why It Needs Attention:
                            </span>
                            <p className="text-[11px] leading-relaxed">{w.whyNeedsAttention}</p>
                          </div>

                          {/* What the worker can do */}
                          <div className="bg-emerald-50/40 p-2.5 rounded-lg border border-emerald-200">
                            <span className="font-bold text-[11px] text-emerald-900 block mb-0.5">
                              3. Recommended Worker Action:
                            </span>
                            <p className="text-[11px] leading-relaxed text-emerald-950">{w.workerAction}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Longitudinal Delta Comparison Card */}
              <Card className="bg-white border-[#E2E8F0] shadow-sm">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-bold text-[#163828]">
                        Measurement Parameters & Progress Summary
                      </CardTitle>
                      <CardDescription className="text-xs text-[#64748B]">
                        Verify entries against previous monitoring data. No measurements are automatically discarded.
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStep('form')}
                      className="gap-1 text-xs border-[#CBD5E1]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Values</span>
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-5 sm:p-6 space-y-6">
                  {/* Child Metadata Snapshot */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-sm text-[#163828] block">
                        {selectedChild.name} ({selectedChild.refId})
                      </span>
                      <span className="text-[#64748B]">
                        Mother: {selectedChild.motherName} • Centre: {selectedChild.centreName}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-slate-700 block">
                        Checkup Date: {formData.measurementDate}
                      </span>
                      <span className="text-[11px] text-[#167D52]">
                        Calculated Age: {ageAtMeasurement?.ageDisplay}
                      </span>
                    </div>
                  </div>

                  {/* Side-by-side Delta Table */}
                  <div className="border border-[#CBD5E1] rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAF8] border-b border-[#CBD5E1] text-[11px] font-semibold text-[#4A6356] uppercase">
                          <th className="py-2.5 px-4">Parameter</th>
                          <th className="py-2.5 px-4">Previous Record</th>
                          <th className="py-2.5 px-4">New Recording</th>
                          <th className="py-2.5 px-4">Progress / Delta</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {/* Weight Row */}
                        <tr>
                          <td className="py-3 px-4 font-semibold text-slate-800">Weight</td>
                          <td className="py-3 px-4 text-slate-600 font-mono">
                            {previousMeasurement?.weightKg ? `${previousMeasurement.weightKg} kg` : 'N/A'}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#167D52] font-mono text-sm">
                            {formData.weightKg} kg
                          </td>
                          <td className="py-3 px-4">
                            {comparisonDeltas ? (
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  comparisonDeltas.isWeightGain ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                <TrendingUp className="w-3.5 h-3.5" />
                                {comparisonDeltas.isWeightGain ? `+${comparisonDeltas.wtDelta} kg` : `${comparisonDeltas.wtDelta} kg`}
                              </span>
                            ) : (
                              <span className="text-slate-400">Baseline Visit</span>
                            )}
                          </td>
                        </tr>

                        {/* Height Row */}
                        <tr>
                          <td className="py-3 px-4 font-semibold text-slate-800">Height / Stature</td>
                          <td className="py-3 px-4 text-slate-600 font-mono">
                            {previousMeasurement?.heightCm ? `${previousMeasurement.heightCm} cm` : 'N/A'}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#0284C7] font-mono text-sm">
                            {formData.heightCm} cm
                          </td>
                          <td className="py-3 px-4">
                            {comparisonDeltas ? (
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  comparisonDeltas.isHeightGain ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                <TrendingUp className="w-3.5 h-3.5" />
                                {comparisonDeltas.isHeightGain ? `+${comparisonDeltas.htDelta} cm` : `${comparisonDeltas.htDelta} cm`}
                              </span>
                            ) : (
                              <span className="text-slate-400">Baseline Visit</span>
                            )}
                          </td>
                        </tr>

                        {/* Method Row */}
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-800">Method</td>
                          <td className="py-2.5 px-4 text-slate-500">
                            {previousMeasurement?.method || 'N/A'}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-800" colSpan={2}>
                            {formData.method === 'recumbent_length' ? 'Recumbent Length' : 'Standing Height'}
                          </td>
                        </tr>

                        {/* Observer Row */}
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-800">Recorded By</td>
                          <td className="py-2.5 px-4 text-slate-500">
                            {previousMeasurement?.recordedBy || 'N/A'}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-800" colSpan={2}>
                            {formData.recordedBy}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Worker Confirmation Checkbox when Needs Review */}
                  {qualityResult.status === 'NEEDS_REVIEW' && (
                    <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 space-y-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={workerConfirmedReview}
                          onChange={(e) => setWorkerConfirmedReview(e.target.checked)}
                          className="w-4 h-4 text-[#167D52] rounded focus:ring-[#167D52] mt-0.5 shrink-0"
                        />
                        <span className="font-semibold leading-relaxed">
                          Confirm and Continue: I have rechecked the scale zero calibration, ensured footwear was removed, and confirm that these values represent the child’s actual physical measurement today.
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Bottom Worker Actions */}
                  <div className="pt-4 border-t border-[#F1F5F9] flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        onClick={() => setStep('form')}
                        disabled={isSubmitting || isSavingDraft}
                        className="text-xs border-[#CBD5E1]"
                      >
                        Edit Measurement
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        onClick={handleSaveLocalDraft}
                        disabled={isSubmitting || isSavingDraft}
                        className="gap-1.5 text-xs border-[#167D52] text-[#167D52] hover:bg-[#EAF6F0] font-medium"
                      >
                        <Save className="w-4 h-4" />
                        <span>{isSavingDraft ? 'Saving Draft...' : editingDraftId ? 'Update Local Draft' : 'Save as Local Draft'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        onClick={handleClearSelectedChild}
                        disabled={isSubmitting || isSavingDraft}
                        className="text-xs border-slate-300 text-slate-600"
                      >
                        Cancel Entry
                      </Button>
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => handleConfirmSubmit(false)}
                      disabled={isOffline || isSubmitting || (qualityResult.status === 'NEEDS_REVIEW' && !workerConfirmedReview)}
                      title={isOffline ? 'Offline: Live submissions require network connectivity. Use "Save as Local Draft".' : undefined}
                      className={`gap-2 text-xs text-white font-semibold min-w-[200px] w-full sm:w-auto ${
                        isOffline || (qualityResult.status === 'NEEDS_REVIEW' && !workerConfirmedReview)
                          ? 'bg-slate-300 cursor-not-allowed text-slate-600'
                          : 'bg-[#167D52] hover:bg-[#126642]'
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Saving Record...</span>
                        </>
                      ) : isOffline ? (
                        <>
                          <WifiOff className="w-4 h-4 text-slate-500" />
                          <span>Submit Disabled (Offline)</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>
                            {qualityResult.status === 'NEEDS_REVIEW'
                              ? 'Confirm & Save Verified Record'
                              : 'Confirm & Save Measurement'}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* STEP 4: SUCCESS CONFIRMATION                                        */}
        {/* =================================================================== */}
        {step === 'success' && submissionResult && (
          <FadeIn>
            <Card className="bg-white border-[#BDE0D0] shadow-sm text-center overflow-hidden">
              <div className="bg-[#EAF6F0] p-6 sm:p-8 border-b border-[#BDE0D0]">
                <div className="w-16 h-16 rounded-full bg-[#167D52] text-white flex items-center justify-center mx-auto mb-4 shadow-sm animate-in zoom-in-75 duration-300">
                  <Check className="w-9 h-9 stroke-[3]" />
                </div>

                <Badge variant="success" size="md" className="mb-2 font-medium">
                  Measurement Synchronized
                </Badge>

                <h2 className="text-2xl sm:text-3xl font-bold text-[#163828]">
                  Growth Record Saved Successfully!
                </h2>
                <p className="text-xs sm:text-sm text-[#4A6356] max-w-md mx-auto mt-1.5">
                  The anthropometric parameters for {submissionResult.child.name} have been quality-checked and integrated into the shared Poshan Tracker child profile.
                </p>
              </div>

              <CardContent className="p-6 sm:p-8 space-y-6 text-left">
                {/* Synthetic Measurement ID Callout */}
                <div className="bg-[#F8FAF8] rounded-xl border border-[#CBD5E1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#64748B] block font-medium">
                      Unique Measurement ID (Synthetic Record)
                    </span>
                    <span className="text-xl font-mono font-bold text-[#167D52] tracking-wide">
                      {submissionResult.measurementId}
                    </span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyId(submissionResult.measurementId)}
                    className="gap-1.5 text-xs border-[#CBD5E1] hover:bg-white text-[#334155] self-start sm:self-auto"
                  >
                    {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
                  </Button>
                </div>

                {/* Record Summary */}
                <div className="grid grid-cols-2 gap-3 text-xs bg-white rounded-xl border border-[#E2E8F0] p-4">
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Child Name</span>
                    <span className="font-semibold text-sm text-[#163828]">{submissionResult.child.name}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Measurement Date</span>
                    <span className="font-medium text-[#1E293B]">{submissionResult.measurement.date}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">New Weight</span>
                    <span className="font-bold text-[#167D52] text-sm">{submissionResult.measurement.weightKg} kg</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">New Height / Length</span>
                    <span className="font-bold text-[#0284C7] text-sm">{submissionResult.measurement.heightCm} cm</span>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-slate-500">Method: {submissionResult.measurement.method}</span>
                    <span className="font-medium text-slate-700">Total Visits on File: {submissionResult.totalMeasurementsCount}</span>
                  </div>
                </div>

                {/* Profile Link and Reset Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate(`/children/${submissionResult.child.refId}`)}
                    className="w-full bg-[#167D52] hover:bg-[#126642] text-white gap-2 font-medium"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>View in Child Profile</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleResetForAnother}
                    className="w-full border-[#D4E2D9] text-[#167D52] hover:bg-[#EAF6F0] gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Record Another Child</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* STEP 5: DRAFT SAVED CONFIRMATION (OFFLINE / LOCAL DRAFT)            */}
        {/* =================================================================== */}
        {step === 'draft_saved' && savedDraftResult && (
          <FadeIn>
            <Card className="bg-white border-[#BDE0D0] shadow-sm text-center overflow-hidden">
              <div className="bg-[#FBF8EF] p-6 sm:p-8 border-b border-amber-200">
                <div className="w-16 h-16 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto mb-4 shadow-sm animate-in zoom-in-75 duration-300">
                  <Save className="w-8 h-8 stroke-[2.5]" />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 mb-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Saved Locally (Pending Synchronization)</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-[#163828]">
                  Measurement Draft Saved to Device
                </h2>
                <p className="text-xs sm:text-sm text-[#4A6356] max-w-lg mx-auto mt-2 leading-relaxed">
                  This anthropometric entry has been saved strictly into local browser storage (IndexedDB). It has <strong>NOT</strong> been uploaded to the server or merged into the official child growth history.
                </p>
              </div>

              <CardContent className="p-6 sm:p-8 space-y-6 text-left">
                {/* Draft Metadata Callout */}
                <div className="bg-[#F8FAF8] rounded-xl border border-[#CBD5E1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#64748B] block font-medium">
                      Local Draft Reference ID (Device Storage)
                    </span>
                    <span className="text-lg font-mono font-bold text-[#167D52] tracking-wide">
                      {savedDraftResult.draftId}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        savedDraftResult.validationStatus === 'VALID'
                          ? 'success'
                          : savedDraftResult.validationStatus === 'NEEDS_REVIEW'
                          ? 'warning'
                          : 'danger'
                      }
                      size="sm"
                    >
                      {savedDraftResult.validationStatus === 'VALID' && 'Valid Input'}
                      {savedDraftResult.validationStatus === 'NEEDS_REVIEW' && 'Requires Field Review'}
                      {savedDraftResult.validationStatus === 'INVALID' && 'Invalid Draft'}
                    </Badge>
                  </div>
                </div>

                {/* Draft Values Summary */}
                <div className="grid grid-cols-2 gap-3 text-xs bg-white rounded-xl border border-[#E2E8F0] p-4">
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Child Name</span>
                    <span className="font-semibold text-sm text-[#163828]">
                      {savedDraftResult.childName || selectedChild?.name}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono block">
                      {savedDraftResult.childRefId}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Draft Measurement Date</span>
                    <span className="font-medium text-[#1E293B]">{savedDraftResult.measurementDate}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Recorded Weight</span>
                    <span className="font-bold text-[#167D52] text-sm">{savedDraftResult.weightKg} kg</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Recorded Height / Length</span>
                    <span className="font-bold text-[#0284C7] text-sm">{savedDraftResult.heightCm} cm</span>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between text-slate-600">
                    <span>Method: {savedDraftResult.method === 'recumbent_length' ? 'Recumbent Length' : 'Standing Height'}</span>
                    <span className="font-mono text-[11px]">Status: {savedDraftResult.status}</span>
                  </div>
                </div>

                {/* Validation Notice */}
                {savedDraftResult.validationWarnings && savedDraftResult.validationWarnings.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                    <span className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Preserved Quality Warnings ({savedDraftResult.validationWarnings.length}):
                    </span>
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-800">
                      {savedDraftResult.validationWarnings.map((w, idx) => (
                        <li key={idx}><strong>{w.title}:</strong> {w.message}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Honest Storage Warning */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <Database className="w-3.5 h-3.5 text-[#167D52]" />
                    <span>Device-Only Storage Contract</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    This draft is stored in plaintext IndexedDB on this browser. Do not enter real clinical PII. This draft will remain available when the device goes offline or reloads until cleared or synchronized.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => {
                      reloadLocalDrafts();
                      setStep('drafts_list');
                    }}
                    className="w-full bg-[#167D52] hover:bg-[#126642] text-white gap-2 font-medium"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>View All Local Drafts ({localDrafts.length + 1})</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      handleResumeDraft(savedDraftResult);
                    }}
                    className="w-full border-[#CBD5E1] text-[#334155] hover:bg-slate-50 gap-2"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Resume / Edit This Draft</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleResetForAnother}
                    className="w-full border-[#D4E2D9] text-[#167D52] hover:bg-[#EAF6F0] gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Record Another Child</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* STEP 6: DRAFTS LIST / MANAGER VIEW                                  */}
        {/* =================================================================== */}
        {step === 'drafts_list' && (
          <FadeIn>
            <Card className="bg-white border-[#E2E8F0] shadow-sm">
              <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-[#163828] flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-[#167D52]" />
                      <span>Local Offline Measurement Drafts</span>
                    </CardTitle>
                    <CardDescription className="text-xs text-[#64748B]">
                      Drafts saved locally in this device’s IndexedDB for worker <strong>{userScope.userId}</strong>.
                    </CardDescription>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      handleResetForAnother();
                    }}
                    className="gap-1.5 text-xs bg-[#167D52] hover:bg-[#126642] text-white self-start sm:self-auto"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>New Measurement Entry</span>
                  </Button>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-2 pt-3 flex-wrap">
                  {['ALL', 'PENDING', 'VALID', 'NEEDS_REVIEW', 'INVALID'].map((filter) => {
                    const count =
                      filter === 'ALL'
                        ? localDrafts.length
                        : filter === 'PENDING'
                        ? localDrafts.filter((d) => d.status === 'PENDING').length
                        : localDrafts.filter((d) => d.validationStatus === filter).length;
                    return (
                      <button
                        key={filter}
                        onClick={() => setDraftsFilter(filter)}
                        className={`text-xs px-3 py-1 rounded-full font-medium transition-all ${
                          draftsFilter === filter
                            ? 'bg-[#167D52] text-white'
                            : 'bg-white border border-[#CBD5E1] text-[#475569] hover:bg-slate-50'
                        }`}
                      >
                        {filter === 'ALL' && 'All Drafts'}
                        {filter === 'PENDING' && 'Pending Sync'}
                        {filter === 'VALID' && 'Valid Input'}
                        {filter === 'NEEDS_REVIEW' && 'Requires Review'}
                        {filter === 'INVALID' && 'Invalid Draft'}
                        <span className="ml-1.5 opacity-80 text-[10px]">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </CardHeader>

              <CardContent className="p-4 sm:p-6 space-y-4">
                {localDrafts.length === 0 ? (
                  <div className="p-12 text-center text-xs text-slate-500 border border-dashed rounded-xl space-y-3">
                    <Database className="w-8 h-8 text-slate-400 mx-auto" />
                    <div>
                      <p className="font-semibold text-slate-700">No Local Measurement Drafts Stored</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Measurements saved with "Save as Local Draft" while online or offline will appear here.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleResetForAnother()}
                      className="text-xs border-[#167D52] text-[#167D52]"
                    >
                      Start Recording
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {localDrafts
                      .filter((draft) => {
                        if (draftsFilter === 'ALL') return true;
                        if (draftsFilter === 'PENDING') return draft.status === 'PENDING';
                        return draft.validationStatus === draftsFilter;
                      })
                      .map((draft) => (
                        <div
                          key={draft.draftId}
                          className="p-4 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#167D52] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-[#163828]">
                                {draft.childName || draft.childRefId}
                              </span>
                              <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                                {draft.childRefId}
                              </span>
                              <Badge
                                variant={
                                  draft.validationStatus === 'VALID'
                                    ? 'success'
                                    : draft.validationStatus === 'NEEDS_REVIEW'
                                    ? 'warning'
                                    : 'danger'
                                }
                                size="sm"
                              >
                                {draft.validationStatus === 'VALID' && 'Valid Input'}
                                {draft.validationStatus === 'NEEDS_REVIEW' && 'Requires Field Review'}
                                {draft.validationStatus === 'INVALID' && 'Invalid Draft'}
                              </Badge>
                              <span className="text-[10px] bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                                Pending Synchronization
                              </span>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                              <span>
                                Date: <strong>{draft.measurementDate}</strong>
                              </span>
                              <span>
                                Weight: <strong>{draft.weightKg !== null ? `${draft.weightKg} kg` : '—'}</strong>
                              </span>
                              <span>
                                Height: <strong>{draft.heightCm !== null ? `${draft.heightCm} cm` : '—'}</strong>
                              </span>
                              <span>
                                Method: <strong>{draft.method === 'recumbent_length' ? 'Length' : 'Height'}</strong>
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono">
                              <span>ID: {draft.draftId}</span>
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
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleResumeDraft(draft)}
                              className="gap-1.5 text-xs bg-[#167D52] hover:bg-[#126642] text-white"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Resume / Edit</span>
                            </Button>

                            {deleteConfirmId === draft.draftId ? (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeleteDraft(draft.draftId)}
                                  className="text-xs bg-red-600 hover:bg-red-700 text-white border-red-600"
                                >
                                  Confirm
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setDeleteConfirmId(null)}
                                  className="text-xs border-slate-300"
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeleteConfirmId(draft.draftId)}
                                className="text-xs text-red-600 border-red-200 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* RECHECK GUIDELINES MODAL (WORKER ACTION: RECHECK MEASUREMENT)        */}
        {/* =================================================================== */}
        {isRecheckModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-[#EAF6F0] text-[#167D52] flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#163828]">
                      Measurement Recheck Guidelines
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Field checklist before confirming anomalous readings.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsRecheckModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5 text-slate-700">
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                  <p><strong>Zero Tare Calibration:</strong> Ensure digital scale displays strictly <code>0.00 kg</code> before laying or standing the child.</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                  <p><strong>Clothing & Diapers:</strong> Remove heavy shoes, thick outerwear, wet diapers, or heavy accessories that add artificial mass.</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
                  <p><strong>Infantometer Knees Straight:</strong> For children &lt; 2 yrs, hold knees gently flat against the board without hyperextending.</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">4</span>
                  <p><strong>Stadiometer Contact Points:</strong> For children ≥ 2 yrs, head, shoulder blades, buttocks, and heels should touch the vertical board.</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsRecheckModalOpen(false);
                    setStep('form');
                  }}
                  className="text-xs border-[#CBD5E1]"
                >
                  Adjust Values on Form
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setWorkerConfirmedReview(true);
                    setIsRecheckModalOpen(false);
                  }}
                  className="text-xs bg-[#167D52] hover:bg-[#126642] text-white"
                >
                  Verified & Ready to Confirm
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default GrowthMeasurementPage;
