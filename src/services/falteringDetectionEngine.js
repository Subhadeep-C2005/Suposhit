/**
 * ============================================================================
 * SUPOSHIT – GROWTH-FALTERING SIGNAL DETECTION ENGINE (PHASE 7B)
 * ============================================================================
 * 
 * Scientific Governance & Clinical Disclaimer:
 * Deterministic, explainable growth pattern analyzer identifying potential
 * growth deceleration, weight faltering, and channel crossing across visits.
 * 
 * - Decision support tool for frontline Anganwadi Workers, ANMs, and supervisors.
 * - Zero machine learning predictions or automated clinical diagnoses.
 * - Transparent criteria, provenance disclosures, and neutral operational priorities.
 * - WHO velocity standards (2009) strictly restricted to birth to 24 months.
 *   Standards are NOT extrapolated to children aged 2–19 years.
 * - Acute weight loss (0.3 kg / 3.5%) is a measurement verification & contextual
 *   review signal, NOT an independent urgent clinical diagnosis.
 * - Stagnation and asymmetric growth rules are explicitly provisional and age-aware.
 * - WHO cutoff transitions are indicator-specific assessment results requiring human
 *   interpretation, not automatic medical diagnoses.
 */

import {
  FALTERING_SIGNALS,
  TRAJECTORY_PATTERNS,
  VELOCITY_BENCHMARKS,
  WHO_VELOCITY_BENCHMARKS_BY_SEX,
  WHO_VELOCITY_MAX_AGE_MONTHS,
  WHO_INTERVAL_WINDOWS,
  INTERVAL_RULES,
  OPERATIONAL_PRIORITY,
  getOfficialWHOVelocityBenchmark,
  matchWHOIntervalWindow,
} from './growthTrajectoryConfig.js';

/**
 * Find expected velocity benchmarks for a given child age in months and sex.
 * 
 * SCIENTIFIC GOVERNANCE:
 * - Officially restricted to 0–24 completed months (WHO 2009 Velocity Standards).
 * - Uses sex-specific references where sex is provided ('M'/'F').
 * - Returns null for children > 24 months (NO extrapolation to 2–19 years).
 * 
 * @param {Number} ageMonths - Child age in months
 * @param {String} sex - 'M' / 'F' / 'MALE' / 'FEMALE' (optional)
 * @returns {Object|null} Benchmark object or null if age > 24 months
 */
export function getVelocityBenchmark(ageMonths, sex = null) {
  const age = Number(ageMonths);
  if (isNaN(age) || age < 0 || age > WHO_VELOCITY_MAX_AGE_MONTHS) {
    // Strictly no extrapolation beyond 24 months
    return null;
  }

  const res = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: age, sex });
  if (!res || !res.isSupported) return null;

  return {
    maxAgeMonths: res.endAgeMonths,
    minWeightVelocityKgMo: res.minWeightIncrementKg,
    minHeightVelocityCmMo: res.minLengthIncrementCm,
    source: res.source,
    isProvisional: false,
  };
}

/**
 * Detect growth-faltering signals across chronological trajectory visits.
 * 
 * @param {Array} visits - Chronologically sorted array of enriched visit objects
 * @param {Object} child - Child profile metadata
 * @returns {Object} { signals: Array, pattern: Object, counts: Object, operationalPriority: String }
 */
export function detectFalteringSignals(visits = [], child = {}) {
  const signals = [];

  if (!visits || visits.length < 2) {
    return {
      signals: [],
      pattern: TRAJECTORY_PATTERNS.INSUFFICIENT_HISTORY,
      operationalPriority: 'ROUTINE_MONITORING',
      counts: { critical: 0, warning: 0, info: 0, total: 0 },
    };
  }

  const n = visits.length;
  const latestVisit = visits[n - 1];
  const childSex = child.sex || child.gender || child.childSex || null;

  // Helper to append a structured signal with full provenance metadata
  const addSignal = (signalDef, context) => {
    signals.push({
      id: `${signalDef.code}_${context.visitId || 'multi'}`,
      code: signalDef.code,
      title: signalDef.title,
      category: signalDef.category,
      severity: context.severity || (context.operationalPriority === OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.code ? 'CRITICAL' : context.operationalPriority === OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code ? 'WARNING' : signalDef.severity),
      operationalPriority: context.operationalPriority || signalDef.operationalPriority,
      priorityLabel: context.priorityLabel || signalDef.priorityLabel,
      ruleType: signalDef.ruleType,
      isProvisional: signalDef.isProvisional,
      source: signalDef.source,
      applicableAgeRange: signalDef.applicableAgeRange,
      applicableIndicator: signalDef.applicableIndicator,
      intervalRequirements: signalDef.intervalRequirements,
      exactThreshold: signalDef.exactThreshold,
      criteriaText: signalDef.criteriaText,
      whyImportant: signalDef.whyImportant,
      workerGuidance: signalDef.workerGuidance,
      context,
    });
  };

  // --------------------------------------------------------------------------
  // 1. Visit-by-Visit Trajectory Checks (Sequential Intervals)
  // --------------------------------------------------------------------------
  for (let i = 1; i < n; i++) {
    const cur = visits[i];
    const prev = visits[i - 1];

    if (!cur.interval || !cur.interval.hasPrevious) continue;

    const {
      daysElapsed,
      deltaWeightKg,
      deltaHeightCm,
      weightVelocityKgMo,
      heightVelocityCmMo,
      isIntervalValidForVelocity,
    } = cur.interval;

    // Check 10: Interval too short for monthly velocity (< 14 days)
    if (daysElapsed < INTERVAL_RULES.MIN_DAYS_FOR_VELOCITY) {
      addSignal(FALTERING_SIGNALS.INTERVAL_TOO_SHORT, {
        visitId: cur.id,
        currentDate: cur.date,
        previousDate: prev.date,
        daysElapsed,
        detail: `Interval of ${daysElapsed} days is below the 14-day minimum. Monthly velocity calculation is suppressed to avoid daily hydration noise.`,
      });
      continue; // Skip rate-based evaluations on sub-minimum intervals
    }

    // Check: Check if measurement is unreliable or flagged implausible
    if (cur.status === 'flagged_implausible' || cur.isUnreliable || cur.validationResult?.isValid === false) {
      continue; // Skip faltering triggers on suspect data to avoid false alarms
    }

    // Check 11: Extended visit gap (> 120 days)
    if (daysElapsed > INTERVAL_RULES.MAX_DAYS_FOR_VELOCITY) {
      addSignal(FALTERING_SIGNALS.INTERVAL_GAP_NOTICE, {
        visitId: cur.id,
        currentDate: cur.date,
        previousDate: prev.date,
        daysElapsed,
        detail: `${daysElapsed} days elapsed between visits (> 4 months). Calculated velocity is an annualized average and may obscure interim illness episodes.`,
      });
    }

    // Check 1: Acute Weight Loss (Reclassified as Measurement Verification & Review)
    // Does NOT independently generate an urgent clinical priority.
    const prevWeight = Number(prev.weightKg);
    const weightLossPercentage =
      prevWeight > 0 ? ((prevWeight - Number(cur.weightKg)) / prevWeight) * 100 : 0;

    if (deltaWeightKg <= -0.30 || (deltaWeightKg < 0 && weightLossPercentage >= 3.5)) {
      addSignal(FALTERING_SIGNALS.ACUTE_WEIGHT_LOSS, {
        visitId: cur.id,
        currentDate: cur.date,
        previousDate: prev.date,
        deltaWeightKg,
        weightLossPercentage: Number(weightLossPercentage.toFixed(1)),
        currentWeightKg: cur.weightKg,
        previousWeightKg: prev.weightKg,
        daysElapsed,
        detail: `Child lost ${Math.abs(deltaWeightKg).toFixed(2)} kg (${weightLossPercentage.toFixed(1)}% body mass) over ${daysElapsed} days. Measurement verification & contextual review recommended: re-weigh on calibrated scale to rule out technique/clothing discrepancy and screen for acute illness.`,
      });
    }

    // Check 6: Negative Height Change (Measurement Technique Discrepancy)
    if (deltaHeightCm <= -0.5) {
      addSignal(FALTERING_SIGNALS.NEGATIVE_HEIGHT_CHANGE, {
        visitId: cur.id,
        currentDate: cur.date,
        previousDate: prev.date,
        deltaHeightCm,
        currentHeightCm: cur.heightCm,
        previousHeightCm: prev.heightCm,
        detail: `Recorded height decreased by ${Math.abs(deltaHeightCm).toFixed(1)} cm (${prev.heightCm} cm → ${cur.heightCm} cm). True stature does not decrease; verify standing vs recumbent protocol, posture, or scale zeroing.`,
      });
    }

    // Check 7 & 8: WHO Z-Score Shifts and Cutoff Transitions
    if (cur.whoAssessment?.indicators && prev.whoAssessment?.indicators) {
      const curInd = cur.whoAssessment.indicators;
      const prevInd = prev.whoAssessment.indicators;

      const indicatorsToCheck = [
        { key: 'WFA', label: 'Weight-for-Age', metricType: 'COMPOSITE_UNDERWEIGHT' },
        { key: 'HAZ', label: 'Height-for-Age', metricType: 'CHRONIC_STUNTING' },
        { key: 'WFH', label: 'Weight-for-Height', metricType: 'ACUTE_WASTING' },
        { key: 'BAZ', label: 'BMI-for-Age', metricType: 'THINNESS' },
      ];

      for (const ind of indicatorsToCheck) {
        const curData = curInd[ind.key] || curInd[ind.key.toLowerCase()];
        const prevData = prevInd[ind.key] || prevInd[ind.key.toLowerCase()];
        const curZ = curData?.zScore;
        const prevZ = prevData?.zScore;

        if (curZ !== undefined && curZ !== null && prevZ !== undefined && prevZ !== null) {
          const deltaZ = Number((curZ - prevZ).toFixed(2));

          // Check 7: Downward Centile Channel Shift (drop ≥ 0.67 SD)
          // Provisional screening trigger, NOT an automated diagnosis
          if (deltaZ <= -0.67) {
            const isBelowCutoff = curZ < -2.0;

            addSignal(FALTERING_SIGNALS.CHANNEL_CROSSING_DOWN, {
              visitId: cur.id,
              indicator: ind.label,
              metricType: ind.metricType,
              currentDate: cur.date,
              previousDate: prev.date,
              deltaZ,
              currentZ: curZ,
              previousZ: prevZ,
              trendType: 'ISOLATED_NUMERICAL_SHIFT',
              isBelowReferenceCutoff: isBelowCutoff,
              detail: `${ind.label} shifted downward by ${Math.abs(deltaZ).toFixed(2)} SD (${prevZ > 0 ? `+${prevZ}` : prevZ} → ${curZ > 0 ? `+${curZ}` : curZ} SD). Provisional screening trigger indicating departure from prior channel.${isBelowCutoff ? ' Final z-score is below -2 SD threshold.' : ''}`,
            });
          }

          // Check 8: Indicator-Specific WHO Cutoff Transition
          // Described as an indicator-specific assessment result requiring human interpretation, NOT an automatic diagnosis.
          const curSev = curData?.classification?.severity;
          const prevSev = prevData?.classification?.severity;

          const severityOrder = { normal: 1, mild: 2, moderate: 3, critical: 4 };
          if (curSev && prevSev && severityOrder[curSev] > severityOrder[prevSev] && severityOrder[curSev] >= 3) {
            const isSevereWastingTransition = (ind.key === 'WFH' || ind.key === 'BAZ') && severityOrder[curSev] === 4;

            addSignal(FALTERING_SIGNALS.CLINICAL_TIER_DETERIORATION, {
              visitId: cur.id,
              indicator: ind.label,
              metricType: ind.metricType,
              currentDate: cur.date,
              previousDate: prev.date,
              fromStatus: prevData?.classification?.label,
              toStatus: curData?.classification?.label,
              isSevereWastingTransition,
              operationalPriority: isSevereWastingTransition
                ? OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.code
                : OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code,
              priorityLabel: isSevereWastingTransition
                ? OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.label
                : OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.label,
              detail: `${ind.label} transitioned across WHO cutoff from "${prevData?.classification?.label}" to "${curData?.classification?.label}". Indicator-specific assessment result requiring human clinical interpretation by an ANM or Medical Officer (not an automatic diagnosis).`,
            });
          }
        }
      }
    }

    // Check 9: Asymmetric Growth (Provisional & Age-Aware, restricted to ≤ 24 months and supported intervals)
    const curAgeMonths = cur.ageMonths ?? cur.preciseAge?.totalMonths ?? 12;
    if (isIntervalValidForVelocity && curAgeMonths <= WHO_VELOCITY_MAX_AGE_MONTHS) {
      const whoBench = getOfficialWHOVelocityBenchmark({
        daysElapsed,
        startAgeMonths: prev?.ageMonths ?? prev?.preciseAge?.totalMonths,
        endAgeMonths: curAgeMonths,
        ageMonths: prev?.ageMonths ?? prev?.preciseAge?.totalMonths ?? curAgeMonths,
        sex: childSex,
      });
      if (
        whoBench &&
        whoBench.isSupported &&
        whoBench.minLengthIncrementCm !== null &&
        deltaHeightCm !== null &&
        deltaWeightKg !== null &&
        deltaHeightCm >= whoBench.minLengthIncrementCm &&
        deltaWeightKg <= 0.05
      ) {
        addSignal(FALTERING_SIGNALS.ASYMMETRIC_GROWTH, {
          visitId: cur.id,
          currentDate: cur.date,
          ageMonths: curAgeMonths,
          intervalLabel: whoBench.intervalLabel,
          deltaHeightCm,
          deltaWeightKg,
          minHeightIncrementCm: whoBench.minLengthIncrementCm,
          detail: `Age ${curAgeMonths} mo: Linear length progression (+${deltaHeightCm} cm) met the official WHO ${whoBench.intervalLabel} increment benchmark (+${whoBench.minLengthIncrementCm} cm), but weight increment was flat (+${deltaWeightKg} kg). Divergence increases acute wasting risk. (Provisional age-aware rule evaluated on supported WHO interval without proportional scaling).`,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. Multi-Visit Trajectory Pattern Checks
  // --------------------------------------------------------------------------

  // Check 2: Consecutive Weight Loss (Verified Growth Monitoring Principle)
  let consecutiveWeightDrops = 0;
  for (let i = n - 1; i >= 1; i--) {
    const dW = visits[i].interval?.deltaWeightKg;
    if (dW !== undefined && dW !== null && dW < -0.05) {
      consecutiveWeightDrops++;
    } else {
      break;
    }
  }

  if (consecutiveWeightDrops >= 2) {
    addSignal(FALTERING_SIGNALS.CONSECUTIVE_WEIGHT_LOSS, {
      consecutiveIntervalsCount: consecutiveWeightDrops,
      consecutiveVisitsCount: consecutiveWeightDrops + 1,
      latestDate: latestVisit.date,
      detail: `Weight declined across ${consecutiveWeightDrops} consecutive monitoring intervals without intervening recovery. Represents sustained energy deficit requiring urgent human review.`,
    });
  }

  // Check 3: Prolonged Weight Stagnation (Provisional & Age-Aware)
  if (n >= 3) {
    const spanStart = visits[Math.max(0, n - 3)];
    const spanEnd = latestVisit;
    const spanDays = Math.round(
      Math.abs(new Date(spanEnd.date).getTime() - new Date(spanStart.date).getTime()) / (1000 * 60 * 60 * 24)
    );
    const spanWeightDelta = Number((spanEnd.weightKg - spanStart.weightKg).toFixed(2));
    const childAge = latestVisit.ageMonths ?? latestVisit.preciseAge?.totalMonths ?? 12;

    if (spanDays >= 50 && spanWeightDelta <= 0.05) {
      const isInfant = childAge < 12;
      const ageContextStr = isInfant
        ? `Infant flatline watch (Age ${childAge} mo): Expected rapid monthly gain (200–600 g/mo) was absent over ${spanDays} days. High priority for complementary feeding / lactation review.`
        : `Toddler/Preschooler growth watch (Age ${childAge} mo): Weight gained only ${spanWeightDelta > 0 ? `+${spanWeightDelta}` : spanWeightDelta} kg over ${spanDays} days (${spanStart.date} to ${spanEnd.date}).`;

      addSignal(FALTERING_SIGNALS.WEIGHT_STAGNATION_PROLONGED, {
        spanDays,
        spanWeightDelta,
        childAgeMonths: childAge,
        isInfant,
        startDate: spanStart.date,
        endDate: spanEnd.date,
        detail: `${ageContextStr} (Provisional age-aware rule).`,
      });
    }
  }

  // Check 5: Linear Growth Stagnation (Provisional & Age-Aware)
  if (n >= 2) {
    const spanStart = visits[0];
    const spanEnd = latestVisit;
    const spanDays = Math.round(
      Math.abs(new Date(spanEnd.date).getTime() - new Date(spanStart.date).getTime()) / (1000 * 60 * 60 * 24)
    );
    const spanHeightDelta = Number((spanEnd.heightCm - spanStart.heightCm).toFixed(1));
    const childAge = latestVisit.ageMonths ?? latestVisit.preciseAge?.totalMonths ?? 12;

    if (spanDays >= 60 && spanHeightDelta < 0.3) {
      addSignal(FALTERING_SIGNALS.LINEAR_GROWTH_STAGNATION, {
        spanDays,
        spanHeightDelta,
        childAgeMonths: childAge,
        startDate: spanStart.date,
        endDate: spanEnd.date,
        detail: `Length/height increased by only ${spanHeightDelta} cm over ${spanDays} days in a ${childAge}-month-old child. (Provisional rule; note that 0.3 cm gain approaches standard field stadiometer error margins).`,
      });
    }
  }

  // Check 4: Subnormal Velocity on Official WHO Interval (0–24 Months & Supported Intervals Only)
  // ZERO monthly-rate multiplication, proportional scaling, or interpolation across unsupported intervals.
  const latestAge = latestVisit.ageMonths ?? latestVisit.preciseAge?.totalMonths ?? 12;
  const latestDaysElapsed = latestVisit.interval?.daysElapsed;

  if (
    latestAge <= WHO_VELOCITY_MAX_AGE_MONTHS &&
    latestVisit.interval?.isIntervalValidForVelocity &&
    latestDaysElapsed
  ) {
    const prevVisit = visits[n - 2];
    const startAge = prevVisit?.ageMonths ?? prevVisit?.preciseAge?.totalMonths;
    const whoBenchmark = getOfficialWHOVelocityBenchmark({
      daysElapsed: latestDaysElapsed,
      startAgeMonths: startAge,
      endAgeMonths: latestAge,
      ageMonths: startAge ?? latestAge,
      sex: childSex,
    });

    // If unsupported interval (e.g. 17d, 45d, 72d): returns no benchmark and emits NO SUB_BENCHMARK_VELOCITY signal.
    if (whoBenchmark && whoBenchmark.isSupported) {
      const rawDeltaWeightKg = latestVisit.interval.deltaWeightKg;
      if (
        rawDeltaWeightKg !== null &&
        rawDeltaWeightKg < whoBenchmark.minWeightIncrementKg &&
        rawDeltaWeightKg >= 0
      ) {
        addSignal(FALTERING_SIGNALS.SUB_BENCHMARK_VELOCITY, {
          intervalId: whoBenchmark.intervalId,
          intervalLabel: whoBenchmark.intervalLabel,
          daysElapsed: latestDaysElapsed,
          deltaWeightKg: rawDeltaWeightKg,
          minWeightIncrementKg: whoBenchmark.minWeightIncrementKg,
          ageMonths: latestAge,
          sex: whoBenchmark.sex,
          source: whoBenchmark.source,
          detail: `Over official ${whoBenchmark.intervalLabel} (${latestDaysElapsed} days), actual raw weight increment was +${rawDeltaWeightKg} kg, which is below the official WHO 2009 5th percentile increment benchmark (+${whoBenchmark.minWeightIncrementKg} kg) for ${whoBenchmark.sex.toLowerCase()} infants aged ${whoBenchmark.startAgeMonths}–${whoBenchmark.endAgeMonths} mo. (Evaluated on exact published interval without proportional scaling).`,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 3. Operational Surveillance Priority & Pattern Classification
  // --------------------------------------------------------------------------
  const urgentCount = signals.filter(
    (s) => s.operationalPriority === OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.code
  ).length;
  const followUpCount = signals.filter(
    (s) => s.operationalPriority === OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code
  ).length;
  const reviewRecommendedCount = signals.filter(
    (s) => s.operationalPriority === OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.code
  ).length;
  const infoCount = signals.filter(
    (s) => s.operationalPriority === OPERATIONAL_PRIORITY.INFORMATIONAL.code
  ).length;

  let overallPriority = 'ROUTINE_MONITORING';
  if (urgentCount > 0) {
    overallPriority = OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.code;
  } else if (followUpCount > 0) {
    overallPriority = OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code;
  } else if (reviewRecommendedCount > 0) {
    overallPriority = OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.code;
  }

  let pattern = TRAJECTORY_PATTERNS.STEADY;

  if (urgentCount > 0) {
    pattern = TRAJECTORY_PATTERNS.ACUTE_FALTERING;
  } else if (followUpCount >= 2) {
    pattern = TRAJECTORY_PATTERNS.STAGNATION;
  } else if (followUpCount === 1 || reviewRecommendedCount > 0) {
    pattern = TRAJECTORY_PATTERNS.DECELERATING;
  } else {
    // Check if thriving (for children ≤ 24 mo with benchmark, or general positive velocity)
    const lastVel = latestVisit.interval?.weightVelocityKgMo;
    const benchmark = getVelocityBenchmark(latestAge, childSex);
    if (benchmark && lastVel !== null && lastVel >= benchmark.minWeightVelocityKgMo * 1.5) {
      pattern = TRAJECTORY_PATTERNS.THRIVING;
    } else if (!benchmark && lastVel !== null && lastVel >= 0.15) {
      pattern = TRAJECTORY_PATTERNS.THRIVING;
    } else {
      pattern = TRAJECTORY_PATTERNS.STEADY;
    }
  }

  return {
    signals,
    pattern,
    operationalPriority: overallPriority,
    counts: {
      critical: urgentCount, // Preserved for backwards compatibility with UI badges
      warning: followUpCount + reviewRecommendedCount,
      info: infoCount,
      total: signals.length,
      urgentReview: urgentCount,
      followUp: followUpCount,
      reviewRecommended: reviewRecommendedCount,
    },
  };
}

export const falteringDetectionEngine = {
  getVelocityBenchmark,
  getOfficialWHOVelocityBenchmark,
  matchWHOIntervalWindow,
  detectFalteringSignals,
};

export default falteringDetectionEngine;
