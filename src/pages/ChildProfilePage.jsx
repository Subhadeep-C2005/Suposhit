/**
 * ============================================================================
 * SUPOSHIT – COMPREHENSIVE CHILD PROFILE (PHASE 5C)
 * ============================================================================
 * 
 * Professional frontline Child Profile presenting longitudinal health records:
 * - Dynamic data loaded via childService (by reference ID or unique ID)
 * - Profile header with calculated age, masked contact, centre, and status badges
 * - Overview KPI metric strip (measurements count, latest weight/height, follow-up)
 * - Longitudinal Growth History with Recharts Weight & Height trajectory charts
 * - Historical measurement records table with method and observer metadata
 * - Nutrition overview: THR distribution, dietary diversity, and supplementation
 * - Health monitoring: pallor & edema screenings, equipment calibration verification
 * - Referrals & Follow-ups: facility, assigned pediatrician, reason, and outcomes
 * - Graceful handling of newly registered children with appropriate empty states
 * - Fully responsive for mobile, tablet, and desktop
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowLeft,
  User,
  Calendar,
  Building2,
  Phone,
  Scale,
  Ruler,
  HeartPulse,
  Apple,
  ShieldCheck,
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronRight,
  Info,
  Copy,
  Check,
  FileText,
  Activity,
  Layers,
  Lock,
  SearchX,
  RefreshCw,
  Plus,
  History,
  FileCheck,
  Filter,
  Edit3,
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  RotateCcw,
  ExternalLink,
  X,
  Award,
  BarChart2,
  Sliders,
  HelpCircle,
  AlertCircle,
} from 'lucide-react';

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  EmptyState,
  Input,
  Label,
} from '../components/ui';
import { PageTransition, FadeIn } from '../components/motion';
import { getChildProfile } from '../services/childService';
import {
  measurementAuditService,
  CORRECTION_REASONS,
  computeMeasurementDelta,
  assessChildMeasurement,
  generateReferenceCurveData,
  INDICATOR_DEFINITIONS,
  WHO_STANDARDS_METADATA,
  growthTrajectoryService,
} from '../services';
import { GrowthTrajectorySection } from '../components/profile/GrowthTrajectorySection';
import { runMeasurementQualityChecks } from '../utils/measurementValidation';

export const ChildProfilePage = () => {
  const { refId } = useParams();
  const navigate = useNavigate();

  // Profile data & loading states
  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('growth'); // 'growth' | 'nutrition' | 'health' | 'referrals' | 'audit'
  const [copiedRefId, setCopiedRefId] = useState(false);

  // Phase 6C Audit Trail & History state
  const [auditFilters, setAuditFilters] = useState({
    dateFrom: '',
    dateTo: '',
    method: 'all',
    validationStatus: 'all',
    search: '',
  });
  const [selectedMeasurementDetail, setSelectedMeasurementDetail] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);
  const [correctionForm, setCorrectionForm] = useState({
    revisedWeightKg: '',
    revisedHeightCm: '',
    revisedMethod: 'Recumbent Length',
    revisedNotes: '',
    reasonCategory: 'DATA_ENTRY_TYPO',
    reasonDetails: '',
    correctedBy: 'Suman Devi (Anganwadi Worker)',
  });
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);
  const [correctionError, setCorrectionError] = useState(null);
  const [correctionSuccessMsg, setCorrectionSuccessMsg] = useState(null);

  // Phase 7A Growth Assessment State
  const [selectedAssessmentMeasurementId, setSelectedAssessmentMeasurementId] = useState('');
  const [activeCurveIndicator, setActiveCurveIndicator] = useState('wfa'); // 'wfa' | 'hfa' | 'baz'

  // Fetch child profile by refId or id
  useEffect(() => {
    let isMounted = true;
    async function loadProfile() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getChildProfile(refId);
        if (isMounted) {
          setProfileData(data);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load child profile:', err);
          setError(err.message || 'Unable to retrieve child health profile.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    if (refId) {
      loadProfile();
    }
    return () => {
      isMounted = false;
    };
  }, [refId]);

  // Copy reference ID
  const handleCopyRefId = (id) => {
    navigator.clipboard?.writeText(id);
    setCopiedRefId(true);
    setTimeout(() => setCopiedRefId(false), 2000);
  };

  // Mask phone number for healthcare privacy (+91 98765 •••••)
  const maskedPhone = useMemo(() => {
    if (!profileData?.child?.mobileNumber) return 'Not registered';
    const num = profileData.child.mobileNumber;
    if (num.length >= 10) {
      return `+91 ${num.slice(0, 5)} •••••`;
    }
    return '+91 ••••••••••';
  }, [profileData]);

  // Format chart data for Recharts
  const chartData = useMemo(() => {
    if (!profileData?.measurements || profileData.measurements.length === 0) {
      return [];
    }
    return profileData.measurements.map((m) => {
      const d = new Date(m.date);
      const shortDate = isNaN(d.getTime())
        ? m.date
        : d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      return {
        date: shortDate,
        fullDate: m.date,
        weight: m.weightKg,
        height: m.heightCm,
        status: m.status,
      };
    });
  }, [profileData?.measurements]);

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-md text-xs space-y-1">
          <p className="font-semibold text-slate-800">{item.fullDate}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="font-medium">
              {entry.name}: {entry.value} {entry.name === 'Weight' ? 'kg' : 'cm'}
            </p>
          ))}
          {item.status && (
            <p className="text-[10px] text-slate-500 border-t border-slate-100 pt-1">
              Status: {item.status}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  // =========================================================================
  // PHASE 6C AUDIT TRAIL COMPUTATIONS & LOGIC
  // =========================================================================

  // Enriched measurements with sequential deltas in chronological order
  const chronologicalMeasurements = useMemo(() => {
    if (!profileData?.measurements) return [];
    const sorted = [...profileData.measurements].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return sorted.map((m, idx) => {
      const prev = idx > 0 ? sorted[idx - 1] : null;
      const delta = computeMeasurementDelta(m, prev);
      return {
        ...m,
        visitIndex: idx + 1,
        delta,
      };
    });
  }, [profileData?.measurements]);

  // Reverse chronological list (newest first) with filters applied
  const filteredAuditMeasurements = useMemo(() => {
    let list = [...chronologicalMeasurements];

    // Filter by dateFrom
    if (auditFilters.dateFrom) {
      const fromTime = new Date(auditFilters.dateFrom).getTime();
      list = list.filter((m) => new Date(m.date).getTime() >= fromTime);
    }
    // Filter by dateTo
    if (auditFilters.dateTo) {
      const toTime = new Date(auditFilters.dateTo).getTime();
      list = list.filter((m) => new Date(m.date).getTime() <= toTime);
    }
    // Filter by method
    if (auditFilters.method && auditFilters.method !== 'all') {
      const q = auditFilters.method.toLowerCase().replace(/_/g, ' ');
      list = list.filter((m) => {
        const mMethod = (m.method || '').toLowerCase();
        return (
          mMethod.includes(q) ||
          (auditFilters.method === 'recumbent_length' && mMethod.includes('recumbent')) ||
          (auditFilters.method === 'standing_height' && mMethod.includes('standing'))
        );
      });
    }
    // Filter by validation status
    if (auditFilters.validationStatus && auditFilters.validationStatus !== 'all') {
      list = list.filter((m) => m.validationStatus === auditFilters.validationStatus);
    }
    // Search query
    if (auditFilters.search && auditFilters.search.trim()) {
      const q = auditFilters.search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          (m.measurementId && m.measurementId.toLowerCase().includes(q)) ||
          (m.recordedBy && m.recordedBy.toLowerCase().includes(q)) ||
          (m.centreName && m.centreName.toLowerCase().includes(q)) ||
          (m.notes && m.notes.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [chronologicalMeasurements, auditFilters]);

  // Total revision count in this profile
  const totalRevisionsCount = useMemo(() => {
    if (!profileData?.measurements) return 0;
    return profileData.measurements.reduce((sum, m) => sum + (m.revisions?.length || 0), 0);
  }, [profileData?.measurements]);

  const validCleanCount = useMemo(() => {
    if (!profileData?.measurements) return 0;
    return profileData.measurements.filter((m) => m.validationStatus === 'VALID').length;
  }, [profileData?.measurements]);

  const needsReviewCount = useMemo(() => {
    if (!profileData?.measurements) return 0;
    return profileData.measurements.filter((m) => m.validationStatus === 'NEEDS_REVIEW').length;
  }, [profileData?.measurements]);

  const handleResetFilters = () => {
    setAuditFilters({
      dateFrom: '',
      dateTo: '',
      method: 'all',
      validationStatus: 'all',
      search: '',
    });
  };

  const handleOpenDetailModal = (measurement) => {
    setSelectedMeasurementDetail(measurement);
    setIsDetailModalOpen(true);
  };

  const handleOpenCorrectionModal = (measurement) => {
    setCorrectionTarget(measurement);
    setCorrectionForm({
      revisedWeightKg: measurement.weightKg ? String(measurement.weightKg) : '',
      revisedHeightCm: measurement.heightCm ? String(measurement.heightCm) : '',
      revisedMethod: measurement.method || 'Recumbent Length',
      revisedNotes: measurement.notes || '',
      reasonCategory: 'DATA_ENTRY_TYPO',
      reasonDetails: '',
      correctedBy: 'Suman Devi (Anganwadi Worker)',
    });
    setCorrectionError(null);
    setIsCorrectionModalOpen(true);
    setIsDetailModalOpen(false);
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    setCorrectionError(null);
    setCorrectionSubmitting(true);
    try {
      const res = await measurementAuditService.correctMeasurement({
        childRefId: profileData.child.refId,
        measurementId: correctionTarget.measurementId || correctionTarget.id,
        revisedWeightKg: correctionForm.revisedWeightKg,
        revisedHeightCm: correctionForm.revisedHeightCm,
        revisedMethod: correctionForm.revisedMethod,
        revisedNotes: correctionForm.revisedNotes,
        reasonCategory: correctionForm.reasonCategory,
        reasonDetails: correctionForm.reasonDetails,
        correctedBy: correctionForm.correctedBy,
      });

      // Update state in place
      setProfileData((prev) => {
        const updatedMeasurements = prev.measurements.map((m) =>
          (m.measurementId === res.measurement.measurementId || m.id === res.measurement.id)
            ? res.measurement
            : m
        );
        return {
          ...prev,
          child: {
            ...prev.child,
            ...res.child,
          },
          measurements: updatedMeasurements,
        };
      });

      setIsCorrectionModalOpen(false);
      setCorrectionSuccessMsg(
        `Measurement ${res.measurement.measurementId} successfully corrected with permanent audit revision #${res.revision.revisionNumber}.`
      );
      setTimeout(() => setCorrectionSuccessMsg(null), 5000);
    } catch (err) {
      setCorrectionError(err.message || 'Failed to submit correction.');
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  // Live quality check preview on revised values
  const liveCorrectionQuality = useMemo(() => {
    if (!correctionTarget || !profileData?.child) return null;
    const w = parseFloat(correctionForm.revisedWeightKg);
    const h = parseFloat(correctionForm.revisedHeightCm);
    if (isNaN(w) || isNaN(h)) return null;

    const sorted = [...profileData.measurements].sort((a, b) => new Date(a.date) - new Date(b.date));
    const targetIdx = sorted.findIndex(
      (m) => m.measurementId === correctionTarget.measurementId || m.id === correctionTarget.id
    );
    const prevM = targetIdx > 0 ? sorted[targetIdx - 1] : null;

    return runMeasurementQualityChecks(
      {
        weightKg: w,
        heightCm: h,
        method: correctionForm.revisedMethod.toLowerCase().includes('standing')
          ? 'standing_height'
          : 'recumbent_length',
        measurementDate: correctionTarget.date,
      },
      profileData.child,
      prevM
    );
  }, [
    correctionTarget,
    profileData,
    correctionForm.revisedWeightKg,
    correctionForm.revisedHeightCm,
    correctionForm.revisedMethod,
  ]);

  // =========================================================================
  // PHASE 7A WHO GROWTH ASSESSMENT COMPUTATIONS
  // =========================================================================

  // The active measurement selected for assessment (defaults to latest)
  const assessmentTargetMeasurement = useMemo(() => {
    if (!profileData?.measurements || profileData.measurements.length === 0) return null;
    if (selectedAssessmentMeasurementId) {
      return (
        profileData.measurements.find(
          (m) =>
            m.measurementId === selectedAssessmentMeasurementId ||
            m.id === selectedAssessmentMeasurementId
        ) || profileData.measurements[profileData.measurements.length - 1]
      );
    }
    return profileData.measurements[profileData.measurements.length - 1];
  }, [profileData?.measurements, selectedAssessmentMeasurementId]);

  // Comprehensive WHO Assessment
  const whoAssessment = useMemo(() => {
    if (!profileData?.child || !assessmentTargetMeasurement) return null;
    return assessChildMeasurement({
      child: profileData.child,
      measurement: assessmentTargetMeasurement,
    });
  }, [profileData?.child, assessmentTargetMeasurement]);

  // Reference Curve points for Recharts
  const referenceCurvePoints = useMemo(() => {
    if (!whoAssessment || !profileData?.child) return [];
    let childVal = null;
    if (activeCurveIndicator === 'wfa') {
      childVal = whoAssessment.recordedValues.weightKg;
    } else if (activeCurveIndicator === 'hfa') {
      childVal = whoAssessment.recordedValues.heightAdjustment.effectiveHeightCm;
    } else if (activeCurveIndicator === 'baz') {
      childVal = whoAssessment.recordedValues.bmi;
    }

    return generateReferenceCurveData({
      indicator: activeCurveIndicator,
      sex: profileData.child.gender,
      currentAgeMonths: whoAssessment.ageMonths,
      childValue: childVal,
    });
  }, [whoAssessment, profileData?.child, activeCurveIndicator]);

  // =========================================================================
  // PHASE 7B LONGITUDINAL GROWTH TRAJECTORY & EARLY FALTERING SIGNALS
  // =========================================================================
  const trajectoryData = useMemo(() => {
    if (!profileData?.child || !profileData?.measurements) return null;
    try {
      return growthTrajectoryService.computeLongitudinalTrajectory({
        child: profileData.child,
        measurements: profileData.measurements,
      });
    } catch (err) {
      console.error('[Trajectory] Error computing trajectory:', err);
      return null;
    }
  }, [profileData?.child, profileData?.measurements]);

  // Technical helpers for Phase 7A Growth Assessment
  const WHOCurveTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-md text-xs space-y-1">
          <p className="font-semibold text-slate-800">Age: {label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="font-medium text-[11px]">
              {entry.name}: {entry.value !== null && entry.value !== undefined ? entry.value : 'N/A'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderIndicatorCard = (indData, testKey) => {
    if (!indData) return null;

    if (!indData.available) {
      return (
        <Card key={testKey} data-testid={`card-indicator-${testKey}`} className="bg-slate-50/70 border-slate-200 border-dashed">
          <CardHeader className="p-4 border-b border-slate-200/60 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-700">
                {indData.name}
              </CardTitle>
              <Badge variant="neutral" size="sm" className="bg-slate-200/80 text-slate-700 text-[10px]">
                Unavailable for Age
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 text-xs space-y-2">
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-start gap-2 text-slate-600">
              <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-700 font-semibold mb-0.5">WHO Protocol Boundary:</strong>
                <p className="text-[11px] leading-relaxed">{indData.reason}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    const { measuredValue, unit, zScore, classification, referenceBands, explanation, plausibility } = indData;
    const gaugePct = Math.min(97, Math.max(3, ((zScore + 4) / 8) * 100));

    return (
      <Card
        key={testKey}
        data-testid={`card-indicator-${testKey}`}
        className="bg-white border-[#E2E8F0] shadow-2xs hover:shadow-xs transition-shadow"
      >
        <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-[#163828]">
                {indData.name}
              </CardTitle>
              <span className="text-[10px] font-mono text-[#64748B]">
                Ref: {indData.referenceName}
              </span>
            </div>
            <Badge variant={classification.variant || 'neutral'} size="md" dot className="font-semibold text-xs">
              {classification.label}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4 text-xs">
          {/* Main KPI: Value & Z-Score */}
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-[11px] text-[#64748B] block">Measured Parameter</span>
              <span className="text-xl font-bold text-slate-900">
                {measuredValue} <span className="text-xs font-normal text-slate-500">{unit}</span>
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[#64748B] block">Evaluated Z-Score</span>
              <span
                className={`text-xl font-extrabold font-mono ${
                  classification.variant === 'danger'
                    ? 'text-rose-600'
                    : classification.variant === 'warning'
                    ? 'text-amber-600'
                    : 'text-[#167D52]'
                }`}
              >
                {zScore > 0 ? `+${zScore}` : zScore} <span className="text-xs font-semibold">SD</span>
              </span>
            </div>
          </div>

          {/* Visual Z-Score Distribution Gauge */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>-4 SD</span>
              <span>-3 SD (Severe)</span>
              <span>-2 SD (Moderate)</span>
              <span>0 (Median)</span>
              <span>+2 SD</span>
              <span>+4 SD</span>
            </div>
            <div className="relative h-2 rounded-full overflow-hidden flex bg-slate-100">
              <div className="w-[12.5%] bg-rose-500" title="< -3 SD (Severe Deficit)" />
              <div className="w-[12.5%] bg-amber-400" title="-3 to -2 SD (Moderate Deficit)" />
              <div className="w-[37.5%] bg-emerald-500" title="-2 to +1 SD (Normal Range)" />
              <div className="w-[12.5%] bg-amber-400" title="+1 to +2 SD (Risk of Overweight)" />
              <div className="w-[25%] bg-rose-500" title="> +2 SD (Overweight/Obese)" />
            </div>

            {/* Position Pin Marker */}
            <div className="relative h-4">
              <div
                style={{ left: `${gaugePct}%` }}
                className="absolute -top-0.5 -translate-x-1/2 flex flex-col items-center"
              >
                <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-800" />
                <span className="text-[9px] font-bold text-slate-800 bg-white px-1 rounded shadow-2xs border border-slate-300 font-mono -mt-0.5">
                  {zScore > 0 ? `+${zScore}` : zScore}
                </span>
              </div>
            </div>
          </div>

          {/* Reference Median & Thresholds */}
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div>
              <span className="text-[#64748B] block text-[10px]">Reference Median</span>
              <strong className="text-slate-800">{referenceBands.median} {unit}</strong>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px]">-2 SD Cutoff</span>
              <strong className="text-amber-700">{referenceBands.sdNeg2} {unit}</strong>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px]">+2 SD Cutoff</span>
              <strong className="text-slate-700">{referenceBands.sdPos2} {unit}</strong>
            </div>
          </div>

          {/* Clinical Explanation & Plausibility */}
          <div className="space-y-1.5">
            <p className="text-[11px] text-slate-700 leading-relaxed bg-[#F8FAF8] p-2.5 rounded-lg border border-[#E2E8F0]">
              {explanation}
            </p>

            {plausibility && !plausibility.isPlausible ? (
              <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[10px] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>{plausibility.warning}</span>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
                <Check className="w-3 h-3 text-emerald-600" />
                <span>Within epidemiological plausibility cutoffs (-5 to +5 SD)</span>
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // =========================================================================
  // LOADING STATE
  // =========================================================================
  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-7xl mx-auto space-y-6 pb-16">
          <div className="h-5 bg-slate-200 rounded w-40 animate-pulse" />
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 animate-pulse" />
              <div className="space-y-2 flex-1">
                <div className="h-6 bg-slate-200 rounded w-1/3 animate-pulse" />
                <div className="h-4 bg-slate-100 rounded w-1/4 animate-pulse" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white rounded-xl border border-slate-200 p-4 animate-pulse" />
            ))}
          </div>
        </div>
      </PageTransition>
    );
  }

  // =========================================================================
  // ERROR / NOT FOUND STATE
  // =========================================================================
  if (error || !profileData) {
    return (
      <PageTransition>
        <div className="max-w-xl mx-auto py-16 px-4">
          <Card className="bg-white border-slate-200 text-center p-8">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <SearchX className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Child Record Not Found</h3>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              {error || `No child record found matching reference ID "${refId}".`}
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/children')}
              className="bg-[#167D52] hover:bg-[#126642] text-white gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Child Registry</span>
            </Button>
          </Card>
        </div>
      </PageTransition>
    );
  }

  const { child, measurements, nutrition, healthMonitoring, referrals } = profileData;
  const latestMeasurement = measurements.length > 0 ? measurements[measurements.length - 1] : null;

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto space-y-6 pb-16">
        {/* =================================================================== */}
        {/* TOP BREADCRUMB & BACK ACTION                                        */}
        {/* =================================================================== */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/children')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6356] hover:text-[#167D52] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Child Registry</span>
          </button>

          <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
            Poshan Record • Longitudinal View
          </span>
        </div>

        {/* =================================================================== */}
        {/* 1. CHILD PROFILE HEADER                                             */}
        {/* =================================================================== */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Child Identity & Avatar */}
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-bold text-xl shrink-0 shadow-xs ${
                  child.gender === 'Female'
                    ? 'bg-rose-50 text-rose-700 border-2 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-2 border-emerald-200'
                }`}
              >
                {child.name.charAt(0)}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#163828]">
                    {child.name}
                  </h1>

                  {/* Reference ID Pill with Copy */}
                  <div className="inline-flex items-center gap-1 bg-slate-100 text-[#334155] px-2.5 py-0.5 rounded-md border border-slate-200 text-xs font-mono font-medium">
                    <span>{child.refId}</span>
                    <button
                      onClick={() => handleCopyRefId(child.refId)}
                      title="Copy Reference ID"
                      className="text-slate-400 hover:text-slate-700 p-0.5"
                    >
                      {copiedRefId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-[#4A6356]">
                  <span>
                    Age: <strong>{child.ageDisplay}</strong> ({child.ageMonths} mos)
                  </span>
                  <span>•</span>
                  <span>
                    Gender: <strong>{child.gender}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Mother: <strong>{child.motherName}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Status Badges & Quick Action */}
            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              <Badge variant={child.growthVariant} size="md" dot className="font-semibold">
                {child.growthStatusLabel}
              </Badge>
              <Badge variant={child.followUpVariant} size="md" className="font-medium">
                {child.followUpLabel}
              </Badge>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(`/growth-entry?refId=${child.refId}`)}
                className="gap-1.5 text-xs bg-[#167D52] hover:bg-[#126642] text-white"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Record Visit</span>
              </Button>
            </div>
          </div>

          {/* Demographic & Centre Metadata Strip */}
          <div className="pt-4 border-t border-[#F1F5F9] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-[#334A3E]">
            <div>
              <span className="text-[#64748B] block text-[11px] mb-0.5">Assigned Centre</span>
              <div className="flex items-center gap-1.5 font-medium">
                <Building2 className="w-3.5 h-3.5 text-[#167D52]" />
                <span className="truncate">{child.centreName}</span>
              </div>
            </div>

            <div>
              <span className="text-[#64748B] block text-[11px] mb-0.5">Parent Contact (Privacy Masked)</span>
              <div className="flex items-center gap-1.5 font-mono text-[#1E293B]">
                <Lock className="w-3 h-3 text-[#64748B]" />
                <span>{maskedPhone}</span>
              </div>
            </div>

            <div>
              <span className="text-[#64748B] block text-[11px] mb-0.5">Registration Date</span>
              <div className="flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-[#167D52]" />
                <span>{child.registrationDate || '24 Nov 2026'}</span>
              </div>
            </div>

            <div>
              <span className="text-[#64748B] block text-[11px] mb-0.5">Poshan Verification</span>
              <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Enrolled & Verified</span>
              </div>
            </div>
          </div>
        </div>

        {/* Demo Data Notice */}
        <div className="bg-[#EAF6F0] border border-[#BDE0D0] rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-[#167D52]">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>
              <strong>Healthcare Demonstration Notice:</strong> Synthetic longitudinal profile illustrating anthropometric trajectories, nutrition history, and referral workflows. Contains zero real PII.
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-[#BDE0D0]">
            Poshan Framework v2.4
          </span>
        </div>

        {/* =================================================================== */}
        {/* 2. OVERVIEW METRIC CARDS (DYNAMIC FROM CHILD SERVICE)                */}
        {/* =================================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {/* Metric 1: Total Measurements */}
          <Card className="bg-white border-[#E2E8F0]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4A6356]">Total Recorded Visits</span>
                <Clock className="w-4 h-4 text-[#167D52]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#163828]">{measurements.length}</span>
                <span className="text-xs text-[#64748B]">{measurements.length === 1 ? 'Visit' : 'Visits'}</span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-1">
                {measurements.length > 1 ? 'Longitudinal trend active' : 'Initial baseline only'}
              </p>
            </CardContent>
          </Card>

          {/* Metric 2: Latest Weight */}
          <Card className="bg-white border-[#E2E8F0]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4A6356]">Latest Weight</span>
                <Scale className="w-4 h-4 text-[#167D52]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#163828]">
                  {latestMeasurement?.weightKg ? `${latestMeasurement.weightKg} kg` : 'N/A'}
                </span>
                <span className="text-xs text-[#64748B]">Weight</span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-1 truncate">
                Measured: {latestMeasurement?.date || 'Pending'}
              </p>
            </CardContent>
          </Card>

          {/* Metric 3: Latest Height */}
          <Card className="bg-white border-[#E2E8F0]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4A6356]">Latest Height / Length</span>
                <Ruler className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#163828]">
                  {latestMeasurement?.heightCm ? `${latestMeasurement.heightCm} cm` : 'N/A'}
                </span>
                <span className="text-xs text-[#64748B]">Stature</span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-1 truncate">
                Method: {latestMeasurement?.method || 'N/A'}
              </p>
            </CardContent>
          </Card>

          {/* Metric 4: Follow-up & Referral */}
          <Card className="bg-white border-[#E2E8F0]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4A6356]">Follow-up State</span>
                <HeartPulse className="w-4 h-4 text-rose-600" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#163828] truncate">
                  {referrals.length > 0 ? 'PHC Referral Active' : child.followUpLabel}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-1 truncate">
                {referrals.length > 0 ? `Next: ${referrals[0].followUpDate}` : 'Routine centre visit'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* =================================================================== */}
        {/* SECTION NAVIGATION TABS                                             */}
        {/* =================================================================== */}
        <div className="border-b border-[#E2E8F0] flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('growth')}
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'growth'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Growth History</span>
            <Badge variant="neutral" size="sm" className="text-[10px] ml-1">
              {measurements.length}
            </Badge>
          </button>

          <button
            onClick={() => setActiveTab('nutrition')}
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'nutrition'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <Apple className="w-4 h-4" />
            <span>Nutrition Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('health')}
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'health'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>Health Monitoring</span>
          </button>

          <button
            onClick={() => setActiveTab('referrals')}
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'referrals'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <HeartPulse className="w-4 h-4" />
            <span>Referrals & Follow-ups</span>
            {referrals.length > 0 && (
              <Badge variant="danger" size="sm" className="text-[10px] ml-1">
                {referrals.length}
              </Badge>
            )}
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            data-testid="tab-audit-trail"
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Trail</span>
            <Badge
              variant={totalRevisionsCount > 0 ? 'warning' : 'neutral'}
              size="sm"
              className="text-[10px] ml-1"
            >
              {measurements.length}
            </Badge>
          </button>

          <button
            onClick={() => setActiveTab('assessment')}
            data-testid="tab-growth-assessment"
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'assessment'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Growth Assessment</span>
            <Badge
              variant="success"
              size="sm"
              className="text-[10px] ml-1 bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold"
            >
              WHO
            </Badge>
          </button>

          <button
            onClick={() => setActiveTab('trajectory')}
            data-testid="tab-growth-trajectory"
            className={`py-3 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'trajectory'
                ? 'border-[#167D52] text-[#167D52]'
                : 'border-transparent text-[#64748B] hover:text-[#163828]'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Trajectory & Signals</span>
            {trajectoryData?.counts?.critical > 0 ? (
              <Badge variant="danger" size="sm" className="text-[10px] ml-1 font-bold">
                {trajectoryData.counts.critical} Alert
              </Badge>
            ) : trajectoryData?.counts?.warning > 0 ? (
              <Badge variant="warning" size="sm" className="text-[10px] ml-1 font-bold">
                {trajectoryData.counts.warning} Watch
              </Badge>
            ) : (
              <Badge
                variant="neutral"
                size="sm"
                className="text-[10px] ml-1 bg-slate-100 text-slate-600 font-semibold"
              >
                {trajectoryData?.summary?.totalVisits || 0}
              </Badge>
            )}
          </button>
        </div>

        {/* Success Alert Banner for Audits */}
        {correctionSuccessMsg && (
          <div className="bg-[#EAF6F0] border border-[#BDE0D0] rounded-xl p-4 flex items-center justify-between text-xs text-[#167D52] shadow-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="font-medium">{correctionSuccessMsg}</span>
            </div>
            <button
              onClick={() => setCorrectionSuccessMsg(null)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* =================================================================== */}
        {/* 3. TAB 1: GROWTH HISTORY (LONGITUDINAL CHARTS & RECORDS)            */}
        {/* =================================================================== */}
        {activeTab === 'growth' && (
          <FadeIn>
            <div className="space-y-6">
              {/* Longitudinal Charts Grid */}
              {chartData.length >= 2 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Weight History Chart */}
                  <Card className="bg-white border-[#E2E8F0] shadow-sm">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-bold text-[#163828] flex items-center gap-2">
                          <Scale className="w-4 h-4 text-[#167D52]" />
                          <span>Weight Velocity Trajectory (kg)</span>
                        </CardTitle>
                        <span className="text-xs font-mono text-slate-500">Monthly Recordings</span>
                      </div>
                      <CardDescription className="text-xs text-[#64748B]">
                        Observed weight progression across checkups.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                      <div className="h-60 sm:h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#167D52" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="#167D52" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area
                              type="monotone"
                              dataKey="weight"
                              name="Weight"
                              stroke="#167D52"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#weightGrad)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Height History Chart */}
                  <Card className="bg-white border-[#E2E8F0] shadow-sm">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-bold text-[#163828] flex items-center gap-2">
                          <Ruler className="w-4 h-4 text-[#0284C7]" />
                          <span>Height / Length Trajectory (cm)</span>
                        </CardTitle>
                        <span className="text-xs font-mono text-slate-500">Stature Growth</span>
                      </div>
                      <CardDescription className="text-xs text-[#64748B]">
                        Linear growth progression measured via length board/stadiometer.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                      <div className="h-60 sm:h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Line
                              type="monotone"
                              dataKey="height"
                              name="Height"
                              stroke="#0284C7"
                              strokeWidth={2.5}
                              dot={{ r: 4, fill: '#0284C7' }}
                              activeDot={{ r: 6 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* Information card when fewer than 2 measurements exist (e.g. newly registered child) */
                <Card className="bg-white border-[#E2E8F0]">
                  <CardContent className="p-8 text-center">
                    <div className="w-12 h-12 rounded-full bg-[#EAF6F0] text-[#167D52] flex items-center justify-center mx-auto mb-3">
                      <Activity className="w-6 h-6" />
                    </div>
                    <h4 className="text-base font-bold text-[#163828]">
                      Longitudinal Trend Requires Multiple Visits
                    </h4>
                    <p className="text-xs text-[#64748B] max-w-md mx-auto mt-1 mb-4">
                      {measurements.length === 1
                        ? '1 initial baseline measurement is recorded. Visual velocity curves will automatically populate once subsequent monthly visits are recorded.'
                        : 'No anthropometric measurements recorded yet. Record initial weight and height during the next Anganwadi session.'}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Historical Measurement Records Table */}
              <Card className="bg-white border-[#E2E8F0] shadow-sm overflow-hidden">
                <CardHeader className="border-b border-[#F1F5F9] bg-[#F8FAF8] p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-bold text-[#163828]">
                        Historical Anthropometric Records
                      </CardTitle>
                      <CardDescription className="text-xs text-[#64748B]">
                        Chronological measurement log recorded by Anganwadi workers.
                      </CardDescription>
                    </div>
                    <Badge variant="neutral" size="sm">
                      {measurements.length} Record{measurements.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>
                </CardHeader>

                {measurements.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#4A6356] uppercase tracking-wider">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Weight</th>
                          <th className="py-3 px-4">Height / Length</th>
                          <th className="py-3 px-4">Method</th>
                          <th className="py-3 px-4">Recorded By</th>
                          <th className="py-3 px-4">Observation Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {[...measurements].reverse().map((record, idx) => (
                          <tr key={idx} className="hover:bg-[#F8FAF8] transition-colors">
                            <td className="py-3 px-4 font-medium text-[#1E293B]">
                              {record.date}
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#167D52]">
                              {record.weightKg} kg
                            </td>
                            <td className="py-3 px-4 text-[#0284C7] font-medium">
                              {record.heightCm} cm
                            </td>
                            <td className="py-3 px-4 text-[#64748B] text-xs">
                              {record.method}
                            </td>
                            <td className="py-3 px-4 text-[#475569] text-xs">
                              {record.recordedBy}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                {record.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No historical measurements found for this child record.
                  </div>
                )}
              </Card>
            </div>
          </FadeIn>
        )}


        {/* =================================================================== */}
        {/* 4. TAB 2: NUTRITION OVERVIEW                                        */}
        {/* =================================================================== */}
        {activeTab === 'nutrition' && (
          <FadeIn>
            <div className="space-y-5">
              {/* Top Nutrition & THR Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* THR / Ration Card */}
                <Card className="bg-white border-[#E2E8F0]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-[#163828] flex items-center gap-2">
                      <Apple className="w-4 h-4 text-[#167D52]" />
                      <span>Supplementary Nutrition (THR / HCM)</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="p-3 rounded-lg bg-[#F8FAF8] border border-slate-200 space-y-1">
                      <span className="text-[#64748B] block text-[11px]">Enrollment Entitlement</span>
                      <p className="font-semibold text-sm text-[#163828]">{nutrition.thrStatus}</p>
                      {nutrition.thrLastDate && (
                        <p className="text-[#64748B] text-[11px]">
                          Last Disbursed: <strong>{nutrition.thrLastDate}</strong>
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Dietary Profile Card */}
                <Card className="bg-white border-[#E2E8F0]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-[#163828] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#167D52]" />
                      <span>Dietary Intake Information</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-[#64748B]">Feeding Category:</span>
                      <span className="font-medium text-[#1E293B]">{nutrition.dietaryCategory}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-[#64748B]">Feeding Frequency:</span>
                      <span className="font-medium text-[#1E293B]">{nutrition.mealsPerDay}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[#64748B]">Diet Diversity:</span>
                      <span className="font-medium text-[#167D52]">{nutrition.dietDiversityScore}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Micronutrient Supplementation Table */}
              <Card className="bg-white border-[#E2E8F0] overflow-hidden">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4">
                  <CardTitle className="text-sm font-bold text-[#163828]">
                    Micronutrient Supplementation Tracking
                  </CardTitle>
                  <CardDescription className="text-xs text-[#64748B]">
                    Iron-Folic Acid, Vitamin A, and deworming administration records.
                  </CardDescription>
                </CardHeader>

                {nutrition.supplementation && nutrition.supplementation.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#4A6356] uppercase tracking-wider bg-white">
                          <th className="py-2.5 px-4">Supplement</th>
                          <th className="py-2.5 px-4">Dose / Schedule</th>
                          <th className="py-2.5 px-4">Administration Status</th>
                          <th className="py-2.5 px-4">Last Dispensed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {nutrition.supplementation.map((sup, idx) => (
                          <tr key={idx} className="hover:bg-[#F8FAF8]">
                            <td className="py-2.5 px-4 font-semibold text-[#163828]">
                              {sup.name}
                            </td>
                            <td className="py-2.5 px-4 text-[#475569]">{sup.dose}</td>
                            <td className="py-2.5 px-4">
                              <Badge
                                variant={
                                  sup.status === 'Ongoing' || sup.status === 'Administered'
                                    ? 'success'
                                    : 'neutral'
                                }
                                size="sm"
                              >
                                {sup.status}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-4 text-slate-500 font-mono text-xs">
                              {sup.lastDispensed}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No supplementation records logged yet for this child.
                  </div>
                )}
              </Card>

              {/* Counselling History */}
              <Card className="bg-white border-[#E2E8F0]">
                <CardHeader className="p-4 border-b border-[#F1F5F9]">
                  <CardTitle className="text-sm font-bold text-[#163828]">
                    Nutrition Counselling Log
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  {nutrition.counselling && nutrition.counselling.length > 0 ? (
                    nutrition.counselling.map((c, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-[#F8FAF8] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#163828]">{c.topic}</p>
                          <p className="text-slate-500 text-[11px]">Counsellor: {c.counsellor}</p>
                        </div>
                        <span className="font-mono text-xs text-slate-500">{c.date}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 text-center py-4">
                      Initial nutrition counselling scheduled during next home visit.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </FadeIn>
        )}


        {/* =================================================================== */}
        {/* 5. TAB 3: HEALTH MONITORING                                         */}
        {/* =================================================================== */}
        {activeTab === 'health' && (
          <FadeIn>
            <div className="space-y-5">
              {/* Top Growth Assessment Summary */}
              <div className="p-4 rounded-xl border border-[#BDE0D0] bg-[#EAF6F0]/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#167D52] flex items-center gap-1.5">
                    <Activity className="w-4 h-4" />
                    Observed Growth Category Assessment
                  </span>
                  <span className="text-xs text-slate-500">
                    Assessed: {healthMonitoring.assessmentDate}
                  </span>
                </div>
                <p className="text-base font-bold text-[#163828]">
                  {healthMonitoring.growthCategoryAssessment}
                </p>
                <p className="text-xs text-[#4A6356]">
                  Frontline screening summary based on sequential measurements. Clinical diagnosis is deferred to Medical Officers.
                </p>
              </div>

              {/* Clinical Pallor & Edema Screening Records */}
              <Card className="bg-white border-[#E2E8F0] overflow-hidden">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4">
                  <CardTitle className="text-sm font-bold text-[#163828]">
                    Screening & Physical Checks Log
                  </CardTitle>
                </CardHeader>
                {healthMonitoring.screeningRecords && healthMonitoring.screeningRecords.length > 0 ? (
                  <div className="divide-y divide-[#F1F5F9] text-xs">
                    {healthMonitoring.screeningRecords.map((scr, idx) => (
                      <div key={idx} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800">{scr.type}</p>
                          <p className="text-slate-600 mt-0.5">{scr.result}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="neutral" size="sm">
                            {scr.status}
                          </Badge>
                          <span className="font-mono text-slate-400 text-xs">{scr.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No physical screening checks logged yet.
                  </div>
                )}
              </Card>

              {/* Equipment Calibration & Observations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Calibration */}
                <Card className="bg-white border-[#E2E8F0]">
                  <CardHeader className="p-4 border-b border-[#F1F5F9]">
                    <CardTitle className="text-xs font-bold text-[#163828] uppercase">
                      Measurement Equipment Verification
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-2 text-xs">
                    {healthMonitoring.verificationFlags && healthMonitoring.verificationFlags.length > 0 ? (
                      healthMonitoring.verificationFlags.map((v, i) => (
                        <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                          <span className="text-slate-700">{v.label}</span>
                          <Badge variant="success" size="sm">
                            Verified ({v.status})
                          </Badge>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-500 text-center py-2">Standard calibration verified during session.</p>
                    )}
                  </CardContent>
                </Card>

                {/* Health Observations */}
                <Card className="bg-white border-[#E2E8F0]">
                  <CardHeader className="p-4 border-b border-[#F1F5F9]">
                    <CardTitle className="text-xs font-bold text-[#163828] uppercase">
                      Frontline Observations & Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-700">
                      {healthMonitoring.observations && healthMonitoring.observations.map((obs, i) => (
                        <li key={i}>{obs}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </FadeIn>
        )}


        {/* =================================================================== */}
        {/* 6. TAB 4: REFERRALS & FOLLOW-UPS                                    */}
        {/* =================================================================== */}
        {activeTab === 'referrals' && (
          <FadeIn>
            <div className="space-y-5">
              {referrals.length > 0 ? (
                referrals.map((refItem) => (
                  <Card key={refItem.id} className="bg-white border-[#E2E8F0] shadow-sm overflow-hidden">
                    <div className="bg-[#FEE2E2]/60 p-4 border-b border-[#FECACA] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                        <h4 className="font-bold text-sm text-[#991B1B]">
                          Active Healthcare Referral (PHC / NRC)
                        </h4>
                      </div>
                      <Badge variant="danger" size="md">
                        {refItem.statusLabel}
                      </Badge>
                    </div>

                    <CardContent className="p-5 space-y-4 text-xs sm:text-sm">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <span className="text-slate-500 block text-xs">Referral Facility</span>
                          <span className="font-semibold text-slate-800">{refItem.facility}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-xs">Attending Physician</span>
                          <span className="font-semibold text-slate-800">{refItem.assignedDoctor}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-xs">Referral Date</span>
                          <span className="font-medium text-slate-800">{refItem.referralDate}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-xs">Follow-up Due Date</span>
                          <span className="font-semibold text-red-700">{refItem.followUpDate}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-xs font-semibold text-slate-600 block mb-1">
                          Referral Clinical Rationale:
                        </span>
                        <p className="text-xs text-slate-800">{refItem.reason}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-[#EAF6F0] border border-[#BDE0D0]">
                        <span className="text-xs font-semibold text-[#167D52] block mb-1">
                          Documented Evaluation & Care Plan:
                        </span>
                        <p className="text-xs text-[#163828]">{refItem.documentedOutcome}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                /* No referrals active: Healthy empty state */
                <Card className="bg-white border-[#E2E8F0]">
                  <CardContent className="p-10 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h4 className="text-base font-bold text-slate-800">
                      No Active Referrals
                    </h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      This child is thriving under regular community-level monitoring at {child.centreName}. No specialized PHC or Nutrition Rehabilitation Centre referral is currently required.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </FadeIn>
        )}


        {/* =================================================================== */}
        {/* 5. TAB 5: MEASUREMENT AUDIT TRAIL & REVISION LOG (PHASE 6C)          */}
        {/* =================================================================== */}
        {activeTab === 'audit' && (
          <FadeIn>
            <div className="space-y-6">
              {/* Header & Overview Metric Strip */}
              <Card className="bg-white border-[#E2E8F0] shadow-sm overflow-hidden">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-lg font-bold text-[#163828] flex items-center gap-2">
                        <History className="w-5 h-5 text-[#167D52]" />
                        <span>Measurement Audit Trail & Revision History</span>
                      </CardTitle>
                      <CardDescription className="text-xs text-[#64748B] mt-1">
                        Comprehensive reverse-chronological record of all clinical visits, automated validation outcomes, and authorized historical revisions.
                      </CardDescription>
                    </div>

                    {/* Summary KPI Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium text-slate-700 shadow-2xs">
                        <span className="text-[#64748B]">Total Visits:</span>
                        <strong className="text-[#163828]">{measurements.length}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Clean:</span>
                        <strong>{validCleanCount}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800 shadow-2xs">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Needs Review:</span>
                        <strong>{needsReviewCount}</strong>
                      </span>
                      {totalRevisionsCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-medium text-indigo-800 shadow-2xs">
                          <Clock className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Revised Records:</span>
                          <strong>{totalRevisionsCount}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </CardHeader>

                {/* Filter & Search Bar */}
                <CardContent className="p-4 sm:p-5 border-b border-[#F1F5F9] bg-white">
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {/* Date From */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A6356] mb-1">
                          Date From
                        </label>
                        <input
                          type="date"
                          data-testid="filter-date-from"
                          value={auditFilters.dateFrom}
                          onChange={(e) => setAuditFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                          className="w-full text-xs rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                        />
                      </div>

                      {/* Date To */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A6356] mb-1">
                          Date To
                        </label>
                        <input
                          type="date"
                          data-testid="filter-date-to"
                          value={auditFilters.dateTo}
                          onChange={(e) => setAuditFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                          className="w-full text-xs rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                        />
                      </div>

                      {/* Method Filter */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A6356] mb-1">
                          Measurement Method
                        </label>
                        <select
                          data-testid="filter-method"
                          value={auditFilters.method}
                          onChange={(e) => setAuditFilters((prev) => ({ ...prev, method: e.target.value }))}
                          className="w-full text-xs rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                        >
                          <option value="all">All Methods</option>
                          <option value="recumbent_length">Recumbent Length (Infant)</option>
                          <option value="standing_height">Standing Height (Child)</option>
                        </select>
                      </div>

                      {/* Validation Status Filter */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A6356] mb-1">
                          Validation Outcome
                        </label>
                        <select
                          data-testid="filter-status"
                          value={auditFilters.validationStatus}
                          onChange={(e) => setAuditFilters((prev) => ({ ...prev, validationStatus: e.target.value }))}
                          className="w-full text-xs rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                        >
                          <option value="all">All Outcomes</option>
                          <option value="VALID">Valid (No Warnings)</option>
                          <option value="NEEDS_REVIEW">Needs Review (Warnings)</option>
                        </select>
                      </div>

                      {/* Free Search & Reset Button */}
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A6356] mb-1">
                          Search Records
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            data-testid="filter-search"
                            placeholder="Search ID, worker, notes..."
                            value={auditFilters.search}
                            onChange={(e) => setAuditFilters((prev) => ({ ...prev, search: e.target.value }))}
                            className="w-full text-xs rounded-lg border border-[#CBD5E1] pl-8 pr-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                          />
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                        </div>
                      </div>
                    </div>

                    {/* Active Filters Bar & Reset Action */}
                    {(auditFilters.dateFrom ||
                      auditFilters.dateTo ||
                      auditFilters.method !== 'all' ||
                      auditFilters.validationStatus !== 'all' ||
                      auditFilters.search) && (
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                        <span className="text-[#64748B]">
                          Showing <strong>{filteredAuditMeasurements.length}</strong> of{' '}
                          <strong>{measurements.length}</strong> recorded visits
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid="btn-reset-filters"
                          onClick={handleResetFilters}
                          className="text-[#167D52] hover:bg-[#EAF6F0] gap-1.5 text-xs h-7 px-2.5"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset All Filters</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>

                {/* Audit Records List */}
                {filteredAuditMeasurements.length > 0 ? (
                  <>
                    {/* Desktop View Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F8FAF8] text-[11px] font-semibold text-[#4A6356] uppercase tracking-wider">
                            <th className="py-3 px-4">Measurement ID</th>
                            <th className="py-3 px-4">Visit Date & Age</th>
                            <th className="py-3 px-4">Weight (kg)</th>
                            <th className="py-3 px-4">Height (cm)</th>
                            <th className="py-3 px-4">Method</th>
                            <th className="py-3 px-4">Recorded By / Centre</th>
                            <th className="py-3 px-4">Validation Status</th>
                            <th className="py-3 px-4">Audit State</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {filteredAuditMeasurements.map((record) => (
                            <tr
                              key={record.measurementId || record.id}
                              data-testid={`row-measurement-${record.measurementId || record.id}`}
                              className="hover:bg-[#F8FAF8] transition-colors"
                            >
                              {/* Measurement ID */}
                              <td className="py-3 px-4">
                                <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                  {record.measurementId || 'MSR-2026-XXXX'}
                                </span>
                              </td>

                              {/* Date & Age */}
                              <td className="py-3 px-4">
                                <span className="font-semibold text-[#163828] block">{record.date}</span>
                                <span className="text-[11px] text-[#64748B]">
                                  {record.ageDisplay || `${record.ageMonths || 12} mos`}
                                </span>
                              </td>

                              {/* Weight with delta */}
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-[#167D52]">{record.weightKg} kg</span>
                                  {record.delta?.hasPrevious && (
                                    <span
                                      className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.2 rounded ${
                                        record.delta.weightDeltaKg > 0
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : record.delta.weightDeltaKg < 0
                                          ? 'bg-rose-50 text-rose-700'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {record.delta.weightDeltaKg > 0 ? (
                                        <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                                      ) : record.delta.weightDeltaKg < 0 ? (
                                        <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
                                      ) : (
                                        <Minus className="w-2.5 h-2.5 mr-0.5" />
                                      )}
                                      {record.delta.weightDeltaKg > 0 ? `+${record.delta.weightDeltaKg}` : record.delta.weightDeltaKg}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Height with delta */}
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium text-[#0284C7]">{record.heightCm} cm</span>
                                  {record.delta?.hasPrevious && (
                                    <span
                                      className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.2 rounded ${
                                        record.delta.heightDeltaKg > 0
                                          ? 'bg-sky-50 text-sky-700'
                                          : record.delta.heightDeltaKg < 0
                                          ? 'bg-rose-50 text-rose-700'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {record.delta.heightDeltaKg > 0 ? `+${record.delta.heightDeltaKg}` : record.delta.heightDeltaKg}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Method */}
                              <td className="py-3 px-4 text-slate-600 text-xs">
                                {record.method}
                              </td>

                              {/* Observer & Centre */}
                              <td className="py-3 px-4">
                                <span className="font-medium text-slate-800 block truncate max-w-[140px]">
                                  {record.recordedBy}
                                </span>
                                <span className="text-[11px] text-[#64748B] block truncate max-w-[140px]">
                                  {record.centreName}
                                </span>
                              </td>

                              {/* Validation Status */}
                              <td className="py-3 px-4">
                                {record.validationStatus === 'VALID' ? (
                                  <Badge variant="success" size="sm" dot>
                                    Valid Check
                                  </Badge>
                                ) : (
                                  <Badge variant="warning" size="sm" dot>
                                    Needs Review ({record.validationWarnings?.length || 1})
                                  </Badge>
                                )}
                              </td>

                              {/* Revision State */}
                              <td className="py-3 px-4">
                                {record.isCorrected || (record.revisions && record.revisions.length > 0) ? (
                                  <Badge
                                    variant="info"
                                    size="sm"
                                    className="bg-indigo-50 text-indigo-700 border-indigo-200"
                                  >
                                    <Clock className="w-3 h-3 mr-1" />
                                    Rev #{record.revisions?.length || 1}
                                  </Badge>
                                ) : (
                                  <span className="text-[11px] text-slate-400 font-medium">Original</span>
                                )}
                              </td>

                              {/* Actions */}
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    data-testid={`btn-view-detail-${record.measurementId || record.id}`}
                                    onClick={() => handleOpenDetailModal(record)}
                                    className="h-7 px-2.5 text-xs text-[#167D52] border-[#BDE0D0] hover:bg-[#EAF6F0]"
                                  >
                                    <FileText className="w-3 h-3 mr-1" />
                                    <span>Details</span>
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    data-testid={`btn-correct-${record.measurementId || record.id}`}
                                    onClick={() => handleOpenCorrectionModal(record)}
                                    className="h-7 px-2 text-xs text-slate-600 hover:text-[#167D52] hover:bg-slate-100"
                                  >
                                    <Edit3 className="w-3 h-3 mr-1" />
                                    <span>Correct</span>
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Card Stack */}
                    <div className="md:hidden divide-y divide-[#F1F5F9] p-3 space-y-3">
                      {filteredAuditMeasurements.map((record) => (
                        <div
                          key={record.measurementId || record.id}
                          data-testid={`card-measurement-${record.measurementId || record.id}`}
                          className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3 shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {record.measurementId || 'MSR-2026-XXXX'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {record.validationStatus === 'VALID' ? (
                                <Badge variant="success" size="sm" dot>
                                  Valid
                                </Badge>
                              ) : (
                                <Badge variant="warning" size="sm" dot>
                                  Needs Review
                                </Badge>
                              )}
                              {record.isCorrected && (
                                <Badge variant="info" size="sm" className="bg-indigo-50 text-indigo-700">
                                  Rev #{record.revisions?.length || 1}
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-[#64748B] block text-[11px]">Visit Date</span>
                              <span className="font-semibold text-slate-800">{record.date}</span>
                            </div>
                            <div>
                              <span className="text-[#64748B] block text-[11px]">Age on Date</span>
                              <span className="font-medium text-slate-700">
                                {record.ageDisplay || `${record.ageMonths || 12} mos`}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#64748B] block text-[11px]">Weight</span>
                              <span className="font-bold text-[#167D52]">
                                {record.weightKg} kg
                                {record.delta?.hasPrevious && (
                                  <span className="ml-1 text-[10px] text-slate-500 font-normal">
                                    ({record.delta.weightDeltaKg > 0 ? `+${record.delta.weightDeltaKg}` : record.delta.weightDeltaKg} kg)
                                  </span>
                                )}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#64748B] block text-[11px]">Height</span>
                              <span className="font-medium text-[#0284C7]">
                                {record.heightCm} cm
                                {record.delta?.hasPrevious && (
                                  <span className="ml-1 text-[10px] text-slate-500 font-normal">
                                    ({record.delta.heightDeltaKg > 0 ? `+${record.delta.heightDeltaKg}` : record.delta.heightDeltaKg} cm)
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="text-xs text-[#64748B] border-t border-slate-100 pt-2 flex items-center justify-between">
                            <span className="truncate max-w-[180px]">By {record.recordedBy}</span>
                            <span>{record.method}</span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <Button
                              variant="outline"
                              size="sm"
                              data-testid={`mobile-btn-detail-${record.measurementId || record.id}`}
                              onClick={() => handleOpenDetailModal(record)}
                              className="text-xs text-[#167D52] border-[#BDE0D0]"
                            >
                              <FileText className="w-3.5 h-3.5 mr-1" />
                              <span>Details & Diff</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              data-testid={`mobile-btn-correct-${record.measurementId || record.id}`}
                              onClick={() => handleOpenCorrectionModal(record)}
                              className="text-xs text-slate-700 hover:text-[#167D52] bg-slate-50 border border-slate-200"
                            >
                              <Edit3 className="w-3.5 h-3.5 mr-1" />
                              <span>Correct</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  /* Empty state for filtered audit results */
                  <div className="p-8">
                    <EmptyState
                      icon={SearchX}
                      title="No Measurement Records Matched"
                      description="No recorded anthropometric visits match your current date range, method, or validation status filter."
                      actionLabel="Clear Filter Settings"
                      onAction={handleResetFilters}
                    />
                  </div>
                )}
              </Card>
            </div>
          </FadeIn>
        )}


        {/* =================================================================== */}
        {/* 6. TAB 6: WHO GROWTH ASSESSMENT ENGINE (PHASE 7A)                   */}
        {/* =================================================================== */}
        {activeTab === 'assessment' && whoAssessment && (
          <FadeIn>
            <div className="space-y-6">
              {/* Header & Visit Selection Bar */}
              <Card className="bg-white border-[#E2E8F0] shadow-sm overflow-hidden">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-lg font-bold text-[#163828] flex items-center gap-2">
                        <Award className="w-5 h-5 text-[#167D52]" />
                        <span>WHO Child Growth Assessment</span>
                      </CardTitle>
                      <CardDescription className="text-xs text-[#64748B] mt-1">
                        Deterministic anthropometric evaluation using sex-specific WHO reference LMS distributions. Zero ML black-box predictions.
                      </CardDescription>
                    </div>

                    {/* Historical Visit Selector */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                        <Calendar className="w-3.5 h-3.5 text-[#167D52]" />
                        <span className="text-[#64748B] font-medium">Selected Visit:</span>
                        <select
                          data-testid="select-assessment-visit"
                          value={selectedAssessmentMeasurementId || (assessmentTargetMeasurement?.measurementId || '')}
                          onChange={(e) => setSelectedAssessmentMeasurementId(e.target.value)}
                          className="bg-transparent font-semibold text-[#163828] focus:outline-none cursor-pointer"
                        >
                          {measurements.slice().reverse().map((m, idx) => (
                            <option key={m.measurementId || m.id} value={m.measurementId || m.id}>
                              {m.date} — {m.measurementId} ({m.weightKg} kg, {m.heightCm} cm){idx === 0 ? ' [Latest]' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 shadow-2xs">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{whoAssessment.activeReference.name}</span>
                      </span>
                    </div>
                  </div>
                </CardHeader>

                {/* Evaluated Checkup Context Strip */}
                <CardContent className="p-4 sm:p-5 bg-white border-b border-[#F1F5F9]">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">Measurement Date & ID</span>
                      <strong className="text-slate-800 block">{whoAssessment.measurementDate}</strong>
                      <span className="font-mono text-[10px] text-slate-500">{whoAssessment.measurementId}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">Evaluated Chronological Age</span>
                      <strong className="text-slate-800 block">{whoAssessment.ageDisplay}</strong>
                      <span className="text-[10px] text-slate-500">{whoAssessment.ageMonths} completed months</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">Recorded Anthropometrics</span>
                      <strong className="text-[#167D52] block">
                        {whoAssessment.recordedValues.weightKg} kg • {whoAssessment.recordedValues.heightCm} cm
                      </strong>
                      <span className="text-[10px] text-slate-500">Method: {whoAssessment.recordedValues.method}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[#64748B] block text-[11px]">Calculated BMI (Adiposity)</span>
                      <strong className="text-[#0284C7] block">
                        {whoAssessment.recordedValues.bmi ? `${whoAssessment.recordedValues.bmi} kg/m²` : 'N/A'}
                      </strong>
                      <span className="text-[10px] text-slate-500">wt (kg) / [ht (m)]²</span>
                    </div>
                  </div>

                  {/* Length vs Height Protocol Convention Callout */}
                  {whoAssessment.recordedValues.heightAdjustment.adjusted && (
                    <div className="mt-3 p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
                      <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>WHO Measurement Protocol Convention Applied:</strong>{' '}
                        {whoAssessment.recordedValues.heightAdjustment.rationale}
                        <span className="block text-[11px] text-blue-700 mt-0.5 font-medium">
                          Original stature: {whoAssessment.recordedValues.heightAdjustment.originalHeightCm} cm → Standardized evaluation stature: {whoAssessment.recordedValues.heightAdjustment.effectiveHeightCm} cm
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Clinical Safety Disclaimer */}
                  <div className="mt-3 p-3 rounded-xl bg-[#EAF6F0] border border-[#BDE0D0] text-xs text-[#167D52] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#167D52] shrink-0 mt-0.5" />
                    <div>
                      <strong>Clinical Governance Notice:</strong> Anthropometric z-scores indicate statistical distributions relative to healthy reference populations. They do not constitute an automated medical diagnosis or prescription. Frontline workers must evaluate findings alongside clinical pallor, edema checks, and dietary counseling.
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Indicator Results Grid (4 Core Indicators) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 1. Weight-for-Age (WFA) */}
                {renderIndicatorCard(whoAssessment.indicators.WFA, 'wfa')}

                {/* 2. Height/Length-for-Age (HAZ/LFA) */}
                {renderIndicatorCard(whoAssessment.indicators.HAZ, 'hfa')}

                {/* 3. Weight-for-Length/Height (WFH/WFL) */}
                {renderIndicatorCard(whoAssessment.indicators.WFH, 'wfh')}

                {/* 4. BMI-for-Age (BAZ) */}
                {renderIndicatorCard(whoAssessment.indicators.BAZ, 'baz')}
              </div>

              {/* Reference Curve Visualization (Recharts) */}
              <Card className="bg-white border-[#E2E8F0] shadow-sm overflow-hidden">
                <CardHeader className="bg-[#F8FAF8] border-b border-[#F1F5F9] p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-base font-bold text-[#163828] flex items-center gap-2">
                        <BarChart2 className="w-4 h-4 text-[#167D52]" />
                        <span>WHO Reference Distribution Trajectory</span>
                      </CardTitle>
                      <CardDescription className="text-xs text-[#64748B]">
                        Observed measurement plotted against published standard deviation percentile bands.
                      </CardDescription>
                    </div>

                    {/* Indicator Curve Switcher */}
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                      <button
                        onClick={() => setActiveCurveIndicator('wfa')}
                        data-testid="curve-btn-wfa"
                        className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                          activeCurveIndicator === 'wfa'
                            ? 'bg-white text-[#167D52] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Weight-for-Age
                      </button>
                      <button
                        onClick={() => setActiveCurveIndicator('hfa')}
                        data-testid="curve-btn-hfa"
                        className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                          activeCurveIndicator === 'hfa'
                            ? 'bg-white text-[#167D52] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Height-for-Age
                      </button>
                      <button
                        onClick={() => setActiveCurveIndicator('baz')}
                        data-testid="curve-btn-baz"
                        className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                          activeCurveIndicator === 'baz'
                            ? 'bg-white text-[#167D52] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        BMI-for-Age
                      </button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-5 sm:p-6 space-y-4">
                  {/* Recharts Curve */}
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={referenceCurvePoints} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                        <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip content={<WHOCurveTooltip />} />
                        {/* Bands */}
                        <Line type="monotone" dataKey="sdPos2" stroke="#F59E0B" strokeDasharray="4 4" dot={false} name="+2 SD" />
                        <Line type="monotone" dataKey="sdPos1" stroke="#94A3B8" strokeDasharray="2 2" dot={false} name="+1 SD" />
                        <Line type="monotone" dataKey="median" stroke="#167D52" strokeWidth={2.5} dot={false} name="Median (0 SD)" />
                        <Line type="monotone" dataKey="sdNeg1" stroke="#94A3B8" strokeDasharray="2 2" dot={false} name="-1 SD" />
                        <Line type="monotone" dataKey="sdNeg2" stroke="#F59E0B" strokeDasharray="4 4" dot={false} name="-2 SD" />
                        <Line type="monotone" dataKey="sdNeg3" stroke="#EF4444" strokeDasharray="4 4" dot={false} name="-3 SD" />
                        {/* Child Measurement Highlight Point */}
                        <Line
                          type="monotone"
                          dataKey="childValue"
                          stroke="#0284C7"
                          strokeWidth={0}
                          dot={{ r: 6, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 2 }}
                          name="Child Record"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Curve Legend & Transparency Note */}
                  <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-[#64748B] pt-2 border-t border-slate-100 gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-0.5 bg-[#167D52]" />
                        <span>WHO Median (0 SD)</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-0.5 bg-amber-500 border-t border-dashed" />
                        <span>±2 SD Cutoffs</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-0.5 bg-red-500 border-t border-dashed" />
                        <span>-3 SD Severe Cutoff</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" />
                        <strong className="text-slate-800">Child's Evaluated Value</strong>
                      </span>
                    </div>

                    <span className="text-[11px] font-mono text-slate-500">
                      Standard: {whoAssessment.activeReference.name}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Technical Transparency & Provenance Card */}
              <Card className="bg-white border-[#E2E8F0]">
                <CardHeader className="p-4 border-b border-[#F1F5F9]">
                  <CardTitle className="text-sm font-bold text-[#163828] flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#167D52]" />
                    <span>Calculation Methodology & Standards Provenance</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-2 text-xs text-slate-600">
                  <p>
                    <strong>LMS Formula Implementation:</strong> For non-zero Box-Cox parameter L ≠ 0, z-score is calculated as z = [(y/M)^L - 1] / (L * S). When L = 0 (log-normal distribution), the formula evaluates to z = ln(y/M) / S. Extreme tail adjustments are applied per WHO Anthro macro guidelines when |z| &gt; 3 on weight-based distributions.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    <strong>Reference Provenance:</strong> {whoAssessment.activeReference.description} Citation: {whoAssessment.activeReference.citation} ({whoAssessment.activeReference.license}).
                  </p>
                </CardContent>
              </Card>
            </div>
          </FadeIn>
        )}

        {/* =================================================================== */}
        {/* PHASE 7B LONGITUDINAL GROWTH TRAJECTORY & EARLY FALTERING SIGNALS   */}
        {/* =================================================================== */}
        {activeTab === 'trajectory' && trajectoryData && (
          <FadeIn>
            <GrowthTrajectorySection
              child={profileData.child}
              trajectoryData={trajectoryData}
              onSelectVisit={(m) => {
                setSelectedAssessmentMeasurementId(m.measurementId || m.id);
                setActiveTab('assessment');
              }}
              onOpenCorrection={(m) => handleOpenCorrectionModal(m)}
            />
          </FadeIn>
        )}


        {/* =================================================================== */}
        {/* MEASUREMENT DETAIL & AUDIT DIFF MODAL                               */}
        {/* =================================================================== */}
        {isDetailModalOpen && selectedMeasurementDetail && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
          >
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
              {/* Modal Header */}
              <div className="bg-[#F8FAF8] border-b border-[#E2E8F0] p-4 sm:p-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EAF6F0] text-[#167D52] flex items-center justify-center">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#163828] flex items-center gap-2">
                      <span>Measurement Record</span>
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                        {selectedMeasurementDetail.measurementId || 'MSR-2026-XXXX'}
                      </span>
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Recorded on {selectedMeasurementDetail.date} for {child.name} ({child.refId})
                    </p>
                  </div>
                </div>
                <button
                  data-testid="btn-close-detail-modal"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
                {/* 1. Core Anthropometrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-[#F8FAF8] border border-slate-200">
                    <span className="text-[11px] text-[#64748B] block">Weight</span>
                    <span className="text-base font-bold text-[#167D52]">
                      {selectedMeasurementDetail.weightKg} kg
                    </span>
                    {selectedMeasurementDetail.delta?.hasPrevious && (
                      <span className="text-[10px] text-slate-500 block">
                        {selectedMeasurementDetail.delta.weightDeltaKg > 0
                          ? `+${selectedMeasurementDetail.delta.weightDeltaKg} kg gain`
                          : `${selectedMeasurementDetail.delta.weightDeltaKg} kg change`}
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAF8] border border-slate-200">
                    <span className="text-[11px] text-[#64748B] block">Height / Length</span>
                    <span className="text-base font-bold text-[#0284C7]">
                      {selectedMeasurementDetail.heightCm} cm
                    </span>
                    {selectedMeasurementDetail.delta?.hasPrevious && (
                      <span className="text-[10px] text-slate-500 block">
                        {selectedMeasurementDetail.delta.heightDeltaKg > 0
                          ? `+${selectedMeasurementDetail.delta.heightDeltaKg} cm gain`
                          : `${selectedMeasurementDetail.delta.heightDeltaKg} cm change`}
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAF8] border border-slate-200">
                    <span className="text-[11px] text-[#64748B] block">Method</span>
                    <span className="text-xs font-semibold text-slate-800 block truncate">
                      {selectedMeasurementDetail.method}
                    </span>
                    <span className="text-[10px] text-slate-500 block">Standard Protocol</span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAF8] border border-slate-200">
                    <span className="text-[11px] text-[#64748B] block">Age on Date</span>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {selectedMeasurementDetail.ageDisplay || `${selectedMeasurementDetail.ageMonths} mos`}
                    </span>
                    <span className="text-[10px] text-slate-500 block">Computed from DOB</span>
                  </div>
                </div>

                {/* 2. Metadata & Visit Context */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Recorded By</span>
                      <strong className="text-slate-800">{selectedMeasurementDetail.recordedBy}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Anganwadi Centre</span>
                      <strong className="text-slate-800">{selectedMeasurementDetail.centreName}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Created At</span>
                      <span className="font-mono text-slate-600">
                        {selectedMeasurementDetail.createdAt || `${selectedMeasurementDetail.date}T09:30:00Z`}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Interval Since Previous Check</span>
                      <span className="text-slate-800">
                        {selectedMeasurementDetail.delta?.hasPrevious
                          ? `${selectedMeasurementDetail.delta.daysElapsed} days elapsed`
                          : 'Initial baseline record'}
                      </span>
                    </div>
                  </div>

                  {selectedMeasurementDetail.notes && (
                    <div className="pt-2 border-t border-slate-200/60">
                      <span className="text-[11px] text-[#64748B] block font-medium">Field Observation Notes:</span>
                      <p className="text-xs text-slate-800 italic mt-0.5">{selectedMeasurementDetail.notes}</p>
                    </div>
                  )}
                </div>

                {/* 3. Validation & Clinical Quality Outcome */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                    <span>Validation & Quality Report</span>
                    {selectedMeasurementDetail.validationStatus === 'VALID' ? (
                      <Badge variant="success" size="sm" dot>
                        Passed Validation
                      </Badge>
                    ) : (
                      <Badge variant="warning" size="sm" dot>
                        Needs Review ({selectedMeasurementDetail.validationWarnings?.length || 1})
                      </Badge>
                    )}
                  </h4>

                  {selectedMeasurementDetail.validationStatus === 'VALID' ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block text-emerald-950 font-semibold">
                          Optimal Measurement Verification
                        </strong>
                        <p className="text-emerald-800 text-[11px] mt-0.5">
                          Values conform to physiological expectations for age and align cleanly with previous anthropometric growth velocity.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(selectedMeasurementDetail.validationWarnings || []).map((w, wIdx) => (
                        <div
                          key={wIdx}
                          className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5 text-xs text-amber-950"
                        >
                          <div className="flex items-center gap-2 text-amber-900 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>{w.title}</span>
                          </div>
                          <p className="text-[11px] text-amber-800">
                            <strong>Observed Finding:</strong> {w.whatDetected}
                          </p>
                          {w.whyNeedsAttention && (
                            <p className="text-[11px] text-amber-800">
                              <strong>Clinical Attention:</strong> {w.whyNeedsAttention}
                            </p>
                          )}
                          {w.workerAction && (
                            <p className="text-[11px] text-[#167D52] bg-white/70 p-2 rounded border border-amber-100 font-medium">
                              <strong>Recommended Field Action:</strong> {w.workerAction}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Immutable Revision History & Visual Diff */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                    <span>Audit Trail & Revisions</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      {selectedMeasurementDetail.revisions?.length || 0} Revision(s) Recorded
                    </span>
                  </h4>

                  {selectedMeasurementDetail.revisions && selectedMeasurementDetail.revisions.length > 0 ? (
                    <div className="space-y-3">
                      {selectedMeasurementDetail.revisions.map((rev, rIdx) => (
                        <div
                          key={rIdx}
                          className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2">
                            <span className="font-semibold text-indigo-950 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Revision #{rev.revisionNumber}</span>
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {rev.revisedAt ? new Date(rev.revisedAt).toLocaleString() : 'Recent'}
                            </span>
                          </div>

                          <div className="text-xs space-y-1">
                            <div className="flex items-center gap-1 text-slate-700">
                              <span className="text-[#64748B]">Revised By:</span>
                              <strong>{rev.revisedBy}</strong>
                            </div>
                            <div className="text-slate-800 bg-white p-2.5 rounded-lg border border-indigo-100">
                              <span className="text-[11px] font-semibold text-indigo-900 block mb-0.5">
                                Documented Justification:
                              </span>
                              <span>{rev.reason}</span>
                            </div>
                          </div>

                          {/* Visual Diff Table */}
                          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-semibold text-slate-600">
                                  <th className="py-1.5 px-3">Field</th>
                                  <th className="py-1.5 px-3">Pre-Correction Value</th>
                                  <th className="py-1.5 px-3">Post-Correction Value</th>
                                  <th className="py-1.5 px-3 text-right">Variance</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                <tr>
                                  <td className="py-2 px-3 font-medium text-slate-700">Weight</td>
                                  <td className="py-2 px-3 line-through text-slate-400">
                                    {rev.previousValues?.weightKg} kg
                                  </td>
                                  <td className="py-2 px-3 font-bold text-emerald-700">
                                    {rev.newValues?.weightKg} kg
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono text-[11px] text-slate-600">
                                    {Number((rev.newValues?.weightKg - rev.previousValues?.weightKg).toFixed(2)) > 0
                                      ? `+${(rev.newValues?.weightKg - rev.previousValues?.weightKg).toFixed(2)} kg`
                                      : `${(rev.newValues?.weightKg - rev.previousValues?.weightKg).toFixed(2)} kg`}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="py-2 px-3 font-medium text-slate-700">Height / Length</td>
                                  <td className="py-2 px-3 line-through text-slate-400">
                                    {rev.previousValues?.heightCm} cm
                                  </td>
                                  <td className="py-2 px-3 font-bold text-sky-700">
                                    {rev.newValues?.heightCm} cm
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono text-[11px] text-slate-600">
                                    {Number((rev.newValues?.heightCm - rev.previousValues?.heightCm).toFixed(1)) > 0
                                      ? `+${(rev.newValues?.heightCm - rev.previousValues?.heightCm).toFixed(1)} cm`
                                      : `${(rev.newValues?.heightCm - rev.previousValues?.heightCm).toFixed(1)} cm`}
                                  </td>
                                </tr>
                                {rev.previousValues?.method !== rev.newValues?.method && (
                                  <tr>
                                    <td className="py-2 px-3 font-medium text-slate-700">Method</td>
                                    <td className="py-2 px-3 line-through text-slate-400">
                                      {rev.previousValues?.method}
                                    </td>
                                    <td className="py-2 px-3 font-medium text-slate-800">
                                      {rev.newValues?.method}
                                    </td>
                                    <td className="py-2 px-3 text-right text-[10px] text-indigo-700">
                                      Protocol Updated
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs">
                      <p className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Original Record Untouched</span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Zero historical revisions or retroactive corrections have been applied to this measurement entry.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="bg-[#F8FAF8] border-t border-[#E2E8F0] p-4 flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="btn-modal-open-correct"
                  onClick={() => handleOpenCorrectionModal(selectedMeasurementDetail)}
                  className="text-xs text-slate-700 hover:text-[#167D52] gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Submit Correction</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  data-testid="btn-modal-close"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="text-xs bg-[#167D52] hover:bg-[#126642] text-white px-5"
                >
                  <span>Close</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* SAFE CORRECTION MODAL WITH IMMUTABLE REVISION LOG                   */}
        {/* =================================================================== */}
        {isCorrectionModalOpen && correctionTarget && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
          >
            <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
              {/* Header */}
              <div className="bg-[#F8FAF8] border-b border-[#E2E8F0] p-4 sm:p-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
                    <Edit3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#163828]">
                      Submit Measurement Correction
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      {correctionTarget.measurementId} • Recorded on {correctionTarget.date}
                    </p>
                  </div>
                </div>
                <button
                  data-testid="btn-cancel-correction-x"
                  onClick={() => setIsCorrectionModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleCorrectionSubmit} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
                  {/* Healthcare Audit Notice */}
                  <div className="p-3 rounded-xl bg-[#EAF6F0] border border-[#BDE0D0] text-xs text-[#167D52] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#167D52] shrink-0 mt-0.5" />
                    <div>
                      <strong>Permanent Audit Trail Requirement:</strong> Under Poshan clinical data governance, original measurements are preserved immutably. Your correction will append a permanent revision diff.
                    </div>
                  </div>

                  {/* Existing Recorded Context */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Recorded Weight</span>
                      <strong className="text-slate-800">{correctionTarget.weightKg} kg</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Recorded Height</span>
                      <strong className="text-slate-800">{correctionTarget.heightCm} cm</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Method</span>
                      <strong className="text-slate-800 truncate block">{correctionTarget.method}</strong>
                    </div>
                  </div>

                  {/* 1. Mandatory Correction Reason Category */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#163828]">
                      Mandatory Correction Reason <span className="text-red-500">*</span>
                    </label>
                    <select
                      data-testid="correction-reason-select"
                      value={correctionForm.reasonCategory}
                      onChange={(e) => setCorrectionForm((prev) => ({ ...prev, reasonCategory: e.target.value }))}
                      required
                      className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                    >
                      {CORRECTION_REASONS.map((r) => (
                        <option key={r.id} value={r.label}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Detailed Justification Notes */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#163828]">
                      Audit Justification Details <span className="text-[#64748B] font-normal">(Optional context)</span>
                    </label>
                    <textarea
                      data-testid="correction-reason-details"
                      rows={2}
                      placeholder="e.g. Corrected transposed decimal digits following MCP register spot-check..."
                      value={correctionForm.reasonDetails}
                      onChange={(e) => setCorrectionForm((prev) => ({ ...prev, reasonDetails: e.target.value }))}
                      className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white resize-none"
                    />
                  </div>

                  {/* 3. Revised Anthropometric Inputs */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-[#163828]">
                        Revised Weight (kg) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="1.0"
                        max="40.0"
                        required
                        data-testid="correction-revised-weight"
                        value={correctionForm.revisedWeightKg}
                        onChange={(e) => setCorrectionForm((prev) => ({ ...prev, revisedWeightKg: e.target.value }))}
                        className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-[#163828]">
                        Revised Height (cm) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="35.0"
                        max="140.0"
                        required
                        data-testid="correction-revised-height"
                        value={correctionForm.revisedHeightCm}
                        onChange={(e) => setCorrectionForm((prev) => ({ ...prev, revisedHeightCm: e.target.value }))}
                        className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* 4. Revised Method & Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-[#163828]">
                        Measurement Method
                      </label>
                      <select
                        data-testid="correction-revised-method"
                        value={correctionForm.revisedMethod}
                        onChange={(e) => setCorrectionForm((prev) => ({ ...prev, revisedMethod: e.target.value }))}
                        className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                      >
                        <option value="Recumbent Length">Recumbent Length (Infantometer)</option>
                        <option value="Standing Height">Standing Height (Stadiometer)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-[#163828]">
                        Corrected By (Modifier Name) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        data-testid="correction-corrected-by"
                        value={correctionForm.correctedBy}
                        onChange={(e) => setCorrectionForm((prev) => ({ ...prev, correctedBy: e.target.value }))}
                        className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white"
                      />
                    </div>
                  </div>

                  {/* Field Notes */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#163828]">
                      Updated Field Observation Notes
                    </label>
                    <textarea
                      data-testid="correction-revised-notes"
                      rows={2}
                      value={correctionForm.revisedNotes}
                      onChange={(e) => setCorrectionForm((prev) => ({ ...prev, revisedNotes: e.target.value }))}
                      className="w-full text-xs rounded-lg border border-[#CBD5E1] p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#167D52] bg-white resize-none"
                    />
                  </div>

                  {/* Live Quality Check Preview */}
                  {liveCorrectionQuality && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <span className="text-[11px] font-semibold text-[#64748B] block">
                        Live Validation Outcome Preview:
                      </span>
                      <div className="flex items-center gap-2">
                        {liveCorrectionQuality.status === 'VALID' ? (
                          <Badge variant="success" size="sm" dot>
                            Will Pass Cleanly as Valid
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm" dot>
                            Will Trigger Needs Review ({liveCorrectionQuality.warnings.length} warning(s))
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Error Notification */}
                  {correctionError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{correctionError}</span>
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="bg-[#F8FAF8] border-t border-[#E2E8F0] p-4 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="btn-cancel-correction"
                    onClick={() => setIsCorrectionModalOpen(false)}
                    className="text-xs text-slate-600 hover:text-slate-800"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    data-testid="btn-submit-correction"
                    disabled={correctionSubmitting}
                    className="text-xs bg-[#167D52] hover:bg-[#126642] text-white px-5 gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{correctionSubmitting ? 'Saving Revision...' : 'Save & Apply Correction'}</span>
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default ChildProfilePage;
