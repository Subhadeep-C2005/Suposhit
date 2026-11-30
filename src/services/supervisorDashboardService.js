/**
 * ============================================================================
 * SUPOSHIT – SUPERVISOR DASHBOARD & PRIORITIZATION SERVICE (PHASE 7C)
 * ============================================================================
 * 
 * Clinical Governance & Operational Ethics Notice:
 * This service aggregates frontline growth-monitoring signals across Anganwadi
 * centres to help Sector Supervisors prioritize human review and supervisory follow-up.
 * 
 * - OPERATIONAL REVIEW PRIORITIES: Urgent Human Review, Follow-up Attention,
 *   Review Recommended, Informational Notice, Routine Monitoring.
 * - NON-DIAGNOSTIC: Operational administrative categories to guide supervisor time;
 *   NOT medical or clinical diagnoses.
 * - TRANSPARENT EXPLANATIONS: Every prioritized child displays its underlying
 *   evidence directly sourced from Phase 7A WHO assessments, Phase 7B trajectory signals,
 *   and Phase 6B measurement validation checks.
 * - ZERO ARBITRARY SCORING: No black-box ML risk scores or additive point systems.
 * - DYNAMIC STATS: All dashboard metrics are dynamically computed from shared data.
 */

import { getChildren, getChildProfile } from './childService.js';
import { computeLongitudinalTrajectory } from './growthTrajectoryService.js';
import { supervisorFollowUpService, FOLLOW_UP_STATUS } from './supervisorFollowUpService.js';
import { MOCK_CENTRES } from '../data/mockCentresData.js';

export const SUPERVISOR_REVIEW_PRIORITY = {
  URGENT_HUMAN_REVIEW: {
    code: 'URGENT_HUMAN_REVIEW',
    rank: 1,
    label: 'Urgent Human Review',
    badgeVariant: 'danger',
    borderClass: 'border-rose-400 bg-rose-50/70 text-rose-950',
    iconColor: 'text-rose-600',
    description: 'Requires prompt frontline supervisory review and clinical referral check (e.g., severe acute wasting transition or critical loss).',
  },
  FOLLOW_UP_ATTENTION: {
    code: 'FOLLOW_UP_ATTENTION',
    rank: 2,
    label: 'Follow-up Attention',
    badgeVariant: 'warning',
    borderClass: 'border-amber-400 bg-amber-50/70 text-amber-950',
    iconColor: 'text-amber-600',
    description: 'Growth faltering, stagnation, or sub-benchmark velocity detected; needs targeted dietary review.',
  },
  REVIEW_RECOMMENDED: {
    code: 'REVIEW_RECOMMENDED',
    rank: 3,
    label: 'Review Recommended',
    badgeVariant: 'warning',
    borderClass: 'border-amber-300 bg-amber-50/50 text-amber-900',
    iconColor: 'text-amber-500',
    description: 'Potential measurement technique discrepancy or quality check alert flagged for verification.',
  },
  INFORMATIONAL: {
    code: 'INFORMATIONAL',
    rank: 4,
    label: 'Informational Notice',
    badgeVariant: 'info',
    borderClass: 'border-sky-300 bg-sky-50/60 text-sky-900',
    iconColor: 'text-sky-600',
    description: 'Visit timing alert (e.g. visit gap > 120 days or < 14 days) or data context notice.',
  },
  ROUTINE_MONITORING: {
    code: 'ROUTINE_MONITORING',
    rank: 5,
    label: 'Routine Monitoring',
    badgeVariant: 'success',
    borderClass: 'border-emerald-300 bg-emerald-50/50 text-emerald-900',
    iconColor: 'text-emerald-600',
    description: 'Steady or thriving trajectory along established growth channels.',
  },
};

/**
 * Evaluate operational review priority and assemble transparent explanations
 * based on Phase 7B trajectory results, Phase 7A assessments, and Phase 6B validation.
 */
export function evaluateChildOperationalPriority(trajectoryResult, child, latestMeasurement) {
  const signals = trajectoryResult?.signals || [];
  const urgentCount = trajectoryResult?.counts?.urgentReview || 0;
  const followUpCount = trajectoryResult?.counts?.followUp || 0;
  const reviewCount = trajectoryResult?.counts?.reviewRecommended || 0;

  // Check measurement validation quality warnings on latest measurement
  const validationWarnings = latestMeasurement?.validationWarnings || [];
  const hasQualityWarning = validationWarnings.length > 0 || latestMeasurement?.validationStatus === 'NEEDS_REVIEW';

  // Build transparent explanation strings directly from underlying signals
  const explanations = [];
  const signalCodes = new Set();

  signals.forEach((s) => {
    signalCodes.add(s.code);
    if (s.context?.detail) {
      explanations.push(s.context.detail);
    } else if (s.title) {
      explanations.push(`${s.title}: ${s.context?.detail || s.whyImportant || 'Identified by trajectory engine.'}`);
    }
  });

  if (hasQualityWarning) {
    signalCodes.add('MEASUREMENT_QUALITY_FLAG');
    validationWarnings.forEach((w) => {
      explanations.push(`Quality Warning (${w.field || 'measurement'}): ${w.whatDetected || w.title || 'Check flagged by measurement validation.'}`);
    });
  }

  // Determine Primary Relevant Growth Indicator
  let relevantIndicator = 'WFA (Weight-for-Age)';
  const lastVisit = trajectoryResult?.visits?.[trajectoryResult.visits.length - 1];
  const inds = lastVisit?.whoAssessment?.indicators;

  const wfhZ = inds?.WFH?.zScore ?? inds?.wfh?.zScore ?? null;
  const bazZ = inds?.BAZ?.zScore ?? inds?.baz?.zScore ?? null;
  const wfaZ = inds?.WFA?.zScore ?? inds?.wfa?.zScore ?? null;
  const hazZ = inds?.HAZ?.zScore ?? inds?.haz?.zScore ?? null;

  if (wfhZ !== null && wfhZ !== undefined && !isNaN(wfhZ)) {
    relevantIndicator = `WHZ: ${wfhZ > 0 ? '+' : ''}${wfhZ} SD`;
  } else if (wfaZ !== null && wfaZ !== undefined && !isNaN(wfaZ)) {
    relevantIndicator = `WAZ: ${wfaZ > 0 ? '+' : ''}${wfaZ} SD`;
  } else if (hazZ !== null && hazZ !== undefined && !isNaN(hazZ)) {
    relevantIndicator = `HAZ: ${hazZ > 0 ? '+' : ''}${hazZ} SD`;
  } else if (bazZ !== null && bazZ !== undefined && !isNaN(bazZ)) {
    relevantIndicator = `BAZ: ${bazZ > 0 ? '+' : ''}${bazZ} SD`;
  } else if (lastVisit?.interval?.weightVelocityKgMo !== null && lastVisit?.interval?.weightVelocityKgMo !== undefined) {
    relevantIndicator = `Velocity: ${lastVisit.interval.weightVelocityKgMo > 0 ? '+' : ''}${lastVisit.interval.weightVelocityKgMo} kg/mo`;
  }

  // 1. Age applicability safeguards: Do not default missing age to zero or assume under-five eligibility
  const rawAge = child?.ageMonths ?? latestMeasurement?.ageMonths;
  const hasValidKnownAge = typeof rawAge === 'number' && !isNaN(rawAge) && rawAge >= 0;
  const ageMonths = hasValidKnownAge ? rawAge : null;
  const isUnderFive = hasValidKnownAge && ageMonths <= 60;

  // 2. Measurement validity safeguards: Confirm valid measurement record exists; reject INVALID records
  const hasMeasurements = Boolean(latestMeasurement && trajectoryResult?.visits?.length > 0);
  const isMeasurementValid = hasMeasurements &&
    latestMeasurement.validationStatus !== 'INVALID' &&
    latestMeasurement.status !== 'INVALID';

  // 3. Biological Plausibility Limits (WHO Anthro flag thresholds: WFH [-5, +5], WFA [-6, +5], BAZ [-5, +5])
  const isWfhPlausible = typeof wfhZ === 'number' && !isNaN(wfhZ) && wfhZ >= -5.0 && wfhZ <= 5.0;
  const isWfhImplausible = typeof wfhZ === 'number' && !isNaN(wfhZ) && (wfhZ < -5.0 || wfhZ > 5.0);

  const isWfaPlausible = typeof wfaZ === 'number' && !isNaN(wfaZ) && wfaZ >= -6.0 && wfaZ <= 5.0;
  const isBazPlausible = typeof bazZ === 'number' && !isNaN(bazZ) && bazZ >= -5.0 && bazZ <= 5.0;

  // If WFH z-score is biologically implausible, flag quality check rather than verified clinical wasting
  if (isWfhImplausible) {
    signalCodes.add('MEASUREMENT_PLAUSIBILITY_ALERT');
    explanations.push(`Quality Warning (WFH/WFL): Z-score of ${wfhZ > 0 ? '+' : ''}${wfhZ} SD is outside WHO biological plausibility limits (-5.0 to +5.0 SD). Requires recalibration and re-measurement.`);
  }

  if (hasMeasurements && !isMeasurementValid) {
    signalCodes.add('MEASUREMENT_INVALID_ALERT');
    explanations.push('Measurement Alert: Measurement record is marked INVALID by quality validation checks.');
  }

  // 4. Indicator-Specific Verified Classifications:
  // - WFH/WFL: Wasting / SAM / MAM ONLY when child is within applicable WHO reference age (0–60m) AND measurement is valid & plausible
  const isVerifiedSevereWasting = isUnderFive && isMeasurementValid && isWfhPlausible && wfhZ < -3.0;
  const isVerifiedModerateWasting = isUnderFive && isMeasurementValid && isWfhPlausible && wfhZ >= -3.0 && wfhZ < -2.0;

  // - BAZ: Moderate / Severe Thinness ONLY. Never establishes SAM or MAM.
  const isVerifiedSevereThinness = isMeasurementValid && isBazPlausible && bazZ < -3.0;
  const isVerifiedModerateThinness = isMeasurementValid && isBazPlausible && bazZ >= -3.0 && bazZ < -2.0;

  // - WFA: Underweight / Severe Underweight ONLY. Never establishes SAM or MAM.
  const isVerifiedSevereUnderweight = isMeasurementValid && isWfaPlausible && wfaZ < -3.0;
  const isVerifiedModerateUnderweight = isMeasurementValid && isWfaPlausible && wfaZ >= -3.0 && wfaZ < -2.0;

  // 5. Derive growth status label from verified indicator-specific calculations
  let derivedGrowthStatus = 'normal';
  let derivedGrowthStatusLabel = 'Normal Growth';

  if (!hasMeasurements || !hasValidKnownAge) {
    derivedGrowthStatus = 'unassessed';
    derivedGrowthStatusLabel = 'Unassessed / Insufficient Data';
  } else if (!isMeasurementValid || isWfhImplausible) {
    derivedGrowthStatus = 'quality_check_required';
    derivedGrowthStatusLabel = 'Quality Check Flagged';
  } else if (isVerifiedSevereWasting) {
    derivedGrowthStatus = 'sam';
    derivedGrowthStatusLabel = 'Severe Wasting (SAM)';
  } else if (isVerifiedModerateWasting) {
    derivedGrowthStatus = 'mam';
    derivedGrowthStatusLabel = 'Moderate Wasting (MAM)';
  } else if (isVerifiedSevereThinness) {
    derivedGrowthStatus = 'severe_thinness';
    derivedGrowthStatusLabel = 'Severe Thinness';
  } else if (isVerifiedModerateThinness) {
    derivedGrowthStatus = 'thinness';
    derivedGrowthStatusLabel = 'Moderate Thinness';
  } else if (isVerifiedSevereUnderweight) {
    derivedGrowthStatus = 'severe_underweight';
    derivedGrowthStatusLabel = 'Severely Underweight';
  } else if (isVerifiedModerateUnderweight) {
    derivedGrowthStatus = 'underweight';
    derivedGrowthStatusLabel = 'Underweight';
  }

  // 6. Check approved Phase 7B trajectory conditions
  const hasConsecutiveWeightLoss = signalCodes.has('CONSECUTIVE_WEIGHT_LOSS');
  const hasSevereWastingTransition = signals.some(
    (s) => s.code === 'CLINICAL_TIER_DETERIORATION' && s.context?.isSevereWastingTransition
  );

  // 7. Priority Decision Tree (Strict waterfall, mutually exclusive)
  let priority = SUPERVISOR_REVIEW_PRIORITY.ROUTINE_MONITORING;

  // 1. Urgent Human Review:
  // Approved Phase 7B conditions: Consecutive weight loss OR verified transition into severe wasting OR verified severe wasting
  if (hasConsecutiveWeightLoss || hasSevereWastingTransition || isVerifiedSevereWasting) {
    priority = SUPERVISOR_REVIEW_PRIORITY.URGENT_HUMAN_REVIEW;
  }
  // 2. Follow-up Attention:
  // Verified moderate wasting (MAM) OR severe/moderate thinness (BAZ) OR severe/moderate underweight (WFA)
  // OR sub-benchmark velocity OR linear stagnation OR extended weight stagnation OR asymmetric growth
  else if (
    isVerifiedModerateWasting ||
    isVerifiedSevereThinness ||
    isVerifiedModerateThinness ||
    isVerifiedSevereUnderweight ||
    isVerifiedModerateUnderweight ||
    signalCodes.has('SUB_BENCHMARK_VELOCITY') ||
    signalCodes.has('WEIGHT_STAGNATION_PROLONGED') ||
    signalCodes.has('WEIGHT_STAGNATION_EXTENDED') ||
    signalCodes.has('LINEAR_GROWTH_STAGNATION') ||
    signalCodes.has('ASYMMETRIC_GROWTH') ||
    signals.some((s) => s.operationalPriority === 'FOLLOW_UP_ATTENTION')
  ) {
    priority = SUPERVISOR_REVIEW_PRIORITY.FOLLOW_UP_ATTENTION;
  }
  // 3. Review Recommended:
  // Isolated acute weight drop (provisional ACUTE_WEIGHT_LOSS) OR measurement quality flag OR implausible z-score OR invalid record OR centile channel crossing
  else if (
    signalCodes.has('ACUTE_WEIGHT_LOSS') ||
    hasQualityWarning ||
    isWfhImplausible ||
    (hasMeasurements && !isMeasurementValid) ||
    signalCodes.has('MEASUREMENT_PLAUSIBILITY_ALERT') ||
    signalCodes.has('MEASUREMENT_INVALID_ALERT') ||
    signalCodes.has('POSTURE_DISCREPANCY_ALERT') ||
    signalCodes.has('CENTILE_CHANNEL_CROSSING') ||
    signalCodes.has('CHANNEL_CROSSING_DOWN') ||
    signals.some((s) => s.operationalPriority === 'REVIEW_RECOMMENDED')
  ) {
    priority = SUPERVISOR_REVIEW_PRIORITY.REVIEW_RECOMMENDED;
  }
  // 4. Informational Notice:
  // Timing reminders: short interval (< 14 days) or extended gap (> 120 days) OR insufficient/unassessed baseline data
  else if (
    !hasValidKnownAge ||
    !hasMeasurements ||
    signalCodes.has('INTERVAL_TOO_SHORT') ||
    signalCodes.has('SHORT_INTERVAL_SUPPRESSION') ||
    signalCodes.has('EXTENDED_VISIT_GAP') ||
    signals.some((s) => s.operationalPriority === 'INFORMATIONAL')
  ) {
    priority = SUPERVISOR_REVIEW_PRIORITY.INFORMATIONAL;
  }
  // 5. Routine Monitoring
  else {
    priority = SUPERVISOR_REVIEW_PRIORITY.ROUTINE_MONITORING;
  }

  let primaryReason = explanations.length > 0 ? explanations[0] : '';
  if (!primaryReason) {
    if (!hasMeasurements || (trajectoryResult?.visits?.length || 0) === 0) {
      primaryReason = 'No measurement visits recorded in registry; pending baseline growth monitoring.';
    } else if (!hasValidKnownAge) {
      primaryReason = 'Child age is missing or unspecified; pending age verification for growth assessment.';
    } else if (trajectoryResult.visits.length === 1) {
      primaryReason = 'Single baseline measurement recorded; awaiting sequential follow-up visit for trajectory analysis.';
    } else {
      primaryReason = 'No concerning signals detected in available longitudinal records; routine monthly monitoring.';
    }
  }

  return {
    priority,
    primaryReason,
    allReasons: explanations,
    signalCodes: Array.from(signalCodes),
    relevantIndicator,
    hasQualityWarning: hasQualityWarning || isWfhImplausible || (hasMeasurements && !isMeasurementValid),
    qualityWarningsCount: validationWarnings.length + (isWfhImplausible ? 1 : 0) + (!isMeasurementValid && hasMeasurements ? 1 : 0),
    derivedGrowthStatus,
    derivedGrowthStatusLabel,
    isVerifiedSevereWasting,
    isVerifiedModerateWasting,
    isVerifiedSevereUnderweight,
    isVerifiedModerateUnderweight,
    isVerifiedSevereThinness,
    isVerifiedModerateThinness,
    isWfhPlausible,
    isWfhImplausible,
    isMeasurementValid,
    hasMeasurements,
    hasValidKnownAge,
    isUnderFive,
  };
}

export const supervisorDashboardService = {
  /**
   * Fetch comprehensive, multi-centre supervisor dashboard data.
   */
  async getSupervisorDashboardData(filters = {}) {
    // 1. Fetch all children across registry
    const registryResponse = await getChildren({ pageSize: 100 });
    const rawChildren = registryResponse.data || [];

    // 2. Fetch all follow-up tasks
    const allFollowUps = await supervisorFollowUpService.getAllFollowUps();

    // 3. Enrich each child with longitudinal trajectory, validation warnings, and priorities
    const enrichedChildren = await Promise.all(
      rawChildren.map(async (child) => {
        let profile = null;
        try {
          profile = await getChildProfile(child.refId);
        } catch {
          profile = { child, measurements: [] };
        }

        const measurements = profile?.measurements || [];
        const trajectoryResult = computeLongitudinalTrajectory({ child, measurements });
        const latestMeasurement = measurements.length > 0 ? measurements[measurements.length - 1] : null;

        const evalResult = evaluateChildOperationalPriority(trajectoryResult, child, latestMeasurement);

        // Match existing follow-up for this child
        const childFollowUps = allFollowUps.filter((f) => f.childRefId === child.refId);
        const activeFollowUp = childFollowUps.length > 0 ? childFollowUps[0] : null;
        const followUpStatus = activeFollowUp ? activeFollowUp.effectiveStatus : 'Unassigned';

        return {
          id: child.id,
          refId: child.refId,
          name: child.name,
          dob: child.dob,
          ageMonths: child.ageMonths,
          ageDisplay: child.ageDisplay,
          ageGroup: child.ageGroup,
          gender: child.gender,
          motherName: child.motherName,
          centreId: child.centreId || 'awc-04',
          centreName: child.centreName || 'AWC-04 Rampur',
          lastMeasurementDate: child.lastMeasurementDate || latestMeasurement?.date || 'N/A',
          latestWeightKg: latestMeasurement?.weightKg ?? child.weightKg,
          latestHeightCm: latestMeasurement?.heightCm ?? child.heightCm,
          growthStatus: evalResult.derivedGrowthStatus,
          growthStatusLabel: evalResult.derivedGrowthStatusLabel,
          operationalPriority: evalResult.priority.code,
          priorityMeta: evalResult.priority,
          primaryReason: evalResult.primaryReason,
          allReasons: evalResult.allReasons,
          signalCodes: evalResult.signalCodes,
          relevantIndicator: evalResult.relevantIndicator,
          hasQualityWarning: evalResult.hasQualityWarning,
          qualityWarningsCount: evalResult.qualityWarningsCount,
          activeFollowUp,
          followUpStatus,
          lastReviewedDate: activeFollowUp?.lastReviewedDate || latestMeasurement?.date || null,
          measurementsCount: measurements.length,
          trajectorySummary: trajectoryResult?.summary,
          trajectoryPattern: trajectoryResult?.pattern?.label || 'Steady',
        };
      })
    );

    // 4. Calculate dynamic KPI statistics across ALL children
    const totalRegistered = enrichedChildren.length;
    const urgentReviewCount = enrichedChildren.filter(
      (c) => c.operationalPriority === SUPERVISOR_REVIEW_PRIORITY.URGENT_HUMAN_REVIEW.code
    ).length;
    const followUpAttentionCount = enrichedChildren.filter(
      (c) => c.operationalPriority === SUPERVISOR_REVIEW_PRIORITY.FOLLOW_UP_ATTENTION.code
    ).length;
    const measurementQualityCount = enrichedChildren.filter((c) => c.hasQualityWarning).length;

    const pendingFollowUpsCount = allFollowUps.filter(
      (f) => f.effectiveStatus === FOLLOW_UP_STATUS.PENDING || f.effectiveStatus === FOLLOW_UP_STATUS.IN_PROGRESS
    ).length;
    const overdueFollowUpsCount = allFollowUps.filter(
      (f) => f.effectiveStatus === FOLLOW_UP_STATUS.OVERDUE
    ).length;

    // 5. Calculate Centre-Level Aggregations across all known centres
    const centreSummary = MOCK_CENTRES.map((centre) => {
      const centreChildren = enrichedChildren.filter((c) => c.centreId === centre.id || c.centreName === centre.name);
      const centreFollowUps = allFollowUps.filter((f) => f.centreId === centre.id);

      const urgentInCentre = centreChildren.filter(
        (c) => c.operationalPriority === SUPERVISOR_REVIEW_PRIORITY.URGENT_HUMAN_REVIEW.code
      ).length;
      const followUpInCentre = centreChildren.filter(
        (c) => c.operationalPriority === SUPERVISOR_REVIEW_PRIORITY.FOLLOW_UP_ATTENTION.code
      ).length;
      const qualityInCentre = centreChildren.filter((c) => c.hasQualityWarning).length;
      // Distinct children requiring supervisory attention (non-routine priority)
      const requiringReview = centreChildren.filter(
        (c) => c.operationalPriority !== SUPERVISOR_REVIEW_PRIORITY.ROUTINE_MONITORING.code
      ).length;

      const pendingInCentre = centreFollowUps.filter(
        (f) => f.effectiveStatus === FOLLOW_UP_STATUS.PENDING || f.effectiveStatus === FOLLOW_UP_STATUS.IN_PROGRESS
      ).length;
      const overdueInCentre = centreFollowUps.filter(
        (f) => f.effectiveStatus === FOLLOW_UP_STATUS.OVERDUE
      ).length;

      return {
        centreId: centre.id,
        centreCode: centre.code,
        centreName: centre.name,
        village: centre.village,
        workerName: centre.workerName,
        totalChildren: centreChildren.length,
        requiringReview,
        urgentCount: urgentInCentre,
        followUpCount: followUpInCentre,
        qualityCount: qualityInCentre,
        pendingFollowUps: pendingInCentre,
        overdueFollowUps: overdueInCentre,
      };
    });

    // 6. Apply Active Multi-Field Filters to Prioritized Child List
    const {
      search = '',
      centre = 'all',
      ageGroup = 'all',
      signalType = 'all',
      priority = 'all',
      followUpStatus = 'all',
      dateFrom = '',
      dateTo = '',
    } = filters;

    let filtered = [...enrichedChildren];

    // Filter: Search query
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.refId.toLowerCase().includes(q) ||
          (c.motherName && c.motherName.toLowerCase().includes(q))
      );
    }

    // Filter: Centre
    if (centre && centre !== 'all') {
      filtered = filtered.filter((c) => c.centreId === centre || c.centreName === centre);
    }

    // Filter: Age group
    if (ageGroup && ageGroup !== 'all') {
      filtered = filtered.filter((c) => c.ageGroup === ageGroup);
    }

    // Filter: Signal Type
    if (signalType && signalType !== 'all') {
      filtered = filtered.filter((c) => c.signalCodes.includes(signalType));
    }

    // Filter: Operational Review Priority
    if (priority && priority !== 'all') {
      filtered = filtered.filter((c) => c.operationalPriority === priority);
    }

    // Filter: Follow-up status
    if (followUpStatus && followUpStatus !== 'all') {
      filtered = filtered.filter((c) => c.followUpStatus === followUpStatus);
    }

    // Filter: Date Range (Latest Measurement)
    if (dateFrom) {
      filtered = filtered.filter((c) => c.lastMeasurementDate >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((c) => c.lastMeasurementDate <= dateTo);
    }

    // 7. Sort Children by Review Priority Rank first, then by measurement date
    filtered.sort((a, b) => {
      const rankA = a.priorityMeta?.rank || 99;
      const rankB = b.priorityMeta?.rank || 99;
      if (rankA !== rankB) return rankA - rankB;
      // Secondary sort: most recent measurement date
      return new Date(b.lastMeasurementDate).getTime() - new Date(a.lastMeasurementDate).getTime();
    });

    // 8. Extract unique signal types for the filter dropdown
    const availableSignalTypes = [
      { code: 'all', label: 'All Growth Signal Types' },
      { code: 'ACUTE_WEIGHT_LOSS_MAJOR', label: 'Acute Weight Loss (> 5%)' },
      { code: 'SUB_BENCHMARK_VELOCITY', label: 'Sub-benchmark Velocity (WHO 5th Pct)' },
      { code: 'WEIGHT_STAGNATION_EXTENDED', label: 'Extended Weight Stagnation (> 50d)' },
      { code: 'LINEAR_GROWTH_STAGNATION', label: 'Linear Growth Stagnation (> 60d)' },
      { code: 'WHO_CUTOFF_SEVERE_DROP', label: 'WHO Classification Crossing' },
      { code: 'MEASUREMENT_QUALITY_FLAG', label: 'Measurement Quality Warning' },
    ];

    return {
      kpis: {
        totalRegistered,
        urgentReviewCount,
        followUpAttentionCount,
        measurementQualityCount,
        pendingFollowUpsCount,
        overdueFollowUpsCount,
      },
      centreSummary,
      children: filtered,
      totalUnfiltered: enrichedChildren.length,
      totalFiltered: filtered.length,
      availableCentres: [
        { id: 'all', name: 'All Anganwadi Centres' },
        ...MOCK_CENTRES.map((c) => ({ id: c.id, name: c.name })),
      ],
      availableSignalTypes,
      lastCalculatedAt: new Date().toISOString(),
    };
  },
};

export default supervisorDashboardService;
