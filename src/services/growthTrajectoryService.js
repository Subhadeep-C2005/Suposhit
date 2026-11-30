/**
 * ============================================================================
 * SUPOSHIT – LONGITUDINAL GROWTH TRAJECTORY SERVICE (PHASE 7B)
 * ============================================================================
 * 
 * Clinical Governance Notice:
 * Frontline longitudinal trajectory engine calculating velocity and early-warning
 * faltering signals based on actual dates, precise age, and WHO standards.
 * 
 * - Handles unequally spaced measurement intervals strictly according to elapsed days.
 * - Suppresses rate calculations on intervals too brief (< 14 days) or suspect measurements.
 * - Explainable decision-support tool; does NOT provide automated clinical diagnosis.
 */

import {
  INTERVAL_RULES,
  TRAJECTORY_PATTERNS,
  VELOCITY_BENCHMARKS,
  getOfficialWHOVelocityBenchmark,
} from './growthTrajectoryConfig.js';
import {
  assessChildMeasurement,
  calculatePreciseAgeAtDate,
} from './growthAssessmentService.js';
import {
  detectFalteringSignals,
  getVelocityBenchmark,
} from './falteringDetectionEngine.js';

/**
 * Compute longitudinal growth trajectory across all available child measurements.
 * 
 * @param {Object} params
 * @param {Object} params.child - Child profile metadata
 * @param {Array} params.measurements - Child measurement records
 * @returns {Object} Comprehensive trajectory analysis and detected signals
 */
export function computeLongitudinalTrajectory({ child, measurements = [] }) {
  if (!child) {
    throw new Error('Child profile is required for longitudinal trajectory analysis.');
  }

  if (!measurements || measurements.length === 0) {
    return {
      visits: [],
      summary: {
        totalVisits: 0,
        spanDays: 0,
        netWeightGainKg: 0,
        netHeightGainCm: 0,
        latestWeightVelocityKgMo: null,
        latestHeightVelocityCmMo: null,
        pattern: TRAJECTORY_PATTERNS.INSUFFICIENT_HISTORY,
      },
      signals: [],
      pattern: TRAJECTORY_PATTERNS.INSUFFICIENT_HISTORY,
      counts: { critical: 0, warning: 0, info: 0, total: 0 },
    };
  }

  // 1. Sort measurements strictly in chronological order (oldest -> newest)
  const sorted = [...measurements].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Pre-calculate WHO assessment and precise age for every measurement
  const assessedVisits = sorted.map((m) => {
    const childDob = child.dob || child.dateOfBirth || child.birthDate || child.ageMonths;
    const ageInfo = calculatePreciseAgeAtDate(childDob, m.date);
    let whoAssessment = null;
    try {
      whoAssessment = assessChildMeasurement({ child, measurement: m });
    } catch (e) {
      console.warn(`[Trajectory] Assessment failed for visit ${m.id}:`, e.message);
    }
    return {
      ...m,
      preciseAge: ageInfo,
      whoAssessment,
    };
  });

  // 2. Enrich each visit with sequential interval deltas, velocities, and z-score shifts
  const enrichedVisits = assessedVisits.map((m, idx) => {
    const ageInfo = m.preciseAge;
    const whoAssessment = m.whoAssessment;

    let interval = {
      hasPrevious: false,
      daysElapsed: null,
      monthsElapsed: null,
      isIntervalValidForVelocity: false,
      invalidVelocityReason: 'Baseline measurement',
      deltaWeightKg: null,
      deltaHeightCm: null,
      weightVelocityKgMo: null,
      heightVelocityCmMo: null,
      weightTrend: 'baseline',
      heightTrend: 'baseline',
      deltaWAZ: null,
      deltaHAZ: null,
      deltaWHZ: null,
      deltaBAZ: null,
    };

    if (idx > 0) {
      const prev = assessedVisits[idx - 1];
      const curDate = new Date(m.date);
      const prevDate = new Date(prev.date);
      const diffTime = Math.abs(curDate.getTime() - prevDate.getTime());
      const daysElapsed = Math.round(diffTime / (1000 * 60 * 60 * 24));
      const monthsElapsed = daysElapsed > 0 ? Number((daysElapsed / INTERVAL_RULES.DAYS_PER_MONTH).toFixed(2)) : 0;

      const deltaWeightKg = Number((Number(m.weightKg) - Number(prev.weightKg)).toFixed(2));
      const deltaHeightCm = Number((Number(m.heightCm) - Number(prev.heightCm)).toFixed(1));

      // Quality / reliability check on either current or prior measurement
      const isCurUnreliable = m.status === 'flagged_implausible' || m.isUnreliable || m.validationResult?.isValid === false;
      const isPrevUnreliable = prev.status === 'flagged_implausible' || prev.isUnreliable || prev.validationResult?.isValid === false;
      const isDataSuspect = isCurUnreliable || isPrevUnreliable;

      // Velocity validation
      const isTooShort = daysElapsed < INTERVAL_RULES.MIN_DAYS_FOR_VELOCITY;
      const isTooLong = daysElapsed > INTERVAL_RULES.MAX_DAYS_FOR_VELOCITY;
      const isIntervalValidForVelocity = !isTooShort && !isDataSuspect && daysElapsed > 0;

      let invalidVelocityReason = null;
      if (isDataSuspect) invalidVelocityReason = 'Measurement flagged for quality verification or implausibility; velocity calculation suppressed.';
      else if (isTooShort) invalidVelocityReason = `Interval of ${daysElapsed} days is under the 14-day minimum threshold.`;
      else if (isTooLong) invalidVelocityReason = `Interval of ${daysElapsed} days exceeds 120-day limit (annualized rate).`;

      // Rates per month (kg/mo and cm/mo)
      let weightVelocityKgMo = null;
      let heightVelocityCmMo = null;

      if (isIntervalValidForVelocity && monthsElapsed > 0) {
        weightVelocityKgMo = Number((deltaWeightKg / monthsElapsed).toFixed(2));
        heightVelocityCmMo = Number((deltaHeightCm / monthsElapsed).toFixed(2));
      }

      // Trends
      const weightTrend = deltaWeightKg > 0.05 ? 'gain' : deltaWeightKg < -0.05 ? 'loss' : 'stagnant';
      const heightTrend = deltaHeightCm > 0.2 ? 'gain' : deltaHeightCm < -0.2 ? 'loss' : 'stagnant';

      // WHO Z-Score shifts
      const curInd = whoAssessment?.indicators;
      const prevInd = prev.whoAssessment?.indicators;

      const getZ = (indObj, key) => {
        if (!indObj) return undefined;
        return indObj[key.toUpperCase()]?.zScore ?? indObj[key.toLowerCase()]?.zScore;
      };

      const curWAZ = getZ(curInd, 'wfa');
      const prevWAZ = getZ(prevInd, 'wfa');
      const deltaWAZ = curWAZ !== undefined && prevWAZ !== undefined ? Number((curWAZ - prevWAZ).toFixed(2)) : null;

      const curHAZ = getZ(curInd, 'haz');
      const prevHAZ = getZ(prevInd, 'haz');
      const deltaHAZ = curHAZ !== undefined && prevHAZ !== undefined ? Number((curHAZ - prevHAZ).toFixed(2)) : null;

      const curWHZ = getZ(curInd, 'wfh');
      const prevWHZ = getZ(prevInd, 'wfh');
      const deltaWHZ = curWHZ !== undefined && prevWHZ !== undefined ? Number((curWHZ - prevWHZ).toFixed(2)) : null;

      const curBAZ = getZ(curInd, 'baz');
      const prevBAZ = getZ(prevInd, 'baz');
      const deltaBAZ = curBAZ !== undefined && prevBAZ !== undefined ? Number((curBAZ - prevBAZ).toFixed(2)) : null;

      // Official WHO interval benchmark check (0-24m and supported intervals only)
      let whoBenchmark = null;
      if (isIntervalValidForVelocity) {
        whoBenchmark = getOfficialWHOVelocityBenchmark({
          daysElapsed,
          startAgeMonths: prev.preciseAge?.totalMonths ?? prev.ageMonths,
          endAgeMonths: ageInfo?.totalMonths ?? m.ageMonths,
          ageMonths: prev.preciseAge?.totalMonths ?? prev.ageMonths,
          sex: child.sex || child.gender,
        });
      }

      interval = {
        hasPrevious: true,
        previousDate: prev.date,
        previousWeightKg: prev.weightKg,
        previousHeightCm: prev.heightCm,
        daysElapsed,
        monthsElapsed,
        isIntervalValidForVelocity,
        invalidVelocityReason,
        deltaWeightKg,
        deltaHeightCm,
        weightVelocityKgMo,
        heightVelocityCmMo,
        weightTrend,
        heightTrend,
        deltaWAZ,
        deltaHAZ,
        deltaWHZ,
        deltaBAZ,
        whoBenchmark,
      };
    }

    return {
      ...m,
      visitIndex: idx + 1,
      preciseAge: ageInfo,
      whoAssessment,
      interval,
    };
  });

  // 3. Run early faltering signal detection
  const detectionResult = detectFalteringSignals(enrichedVisits, child);

  // 4. Compute overall longitudinal summary metrics
  const firstVisit = enrichedVisits[0];
  const latestVisit = enrichedVisits[enrichedVisits.length - 1];

  const totalSpanDays = Math.round(
    Math.abs(new Date(latestVisit.date).getTime() - new Date(firstVisit.date).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  const totalSpanMonths = Number((totalSpanDays / INTERVAL_RULES.DAYS_PER_MONTH).toFixed(1));

  const netWeightGainKg = Number(
    (Number(latestVisit.weightKg) - Number(firstVisit.weightKg)).toFixed(2)
  );
  const netHeightGainCm = Number(
    (Number(latestVisit.heightCm) - Number(firstVisit.heightCm)).toFixed(1)
  );

  // Find the latest valid velocities
  let latestWeightVelocityKgMo = null;
  let latestHeightVelocityCmMo = null;

  for (let i = enrichedVisits.length - 1; i >= 1; i--) {
    if (enrichedVisits[i].interval?.weightVelocityKgMo !== null) {
      latestWeightVelocityKgMo = enrichedVisits[i].interval.weightVelocityKgMo;
      latestHeightVelocityCmMo = enrichedVisits[i].interval.heightVelocityCmMo;
      break;
    }
  }

  // Average velocity over valid spans
  const averageWeightVelocityKgMo =
    totalSpanMonths > 0 ? Number((netWeightGainKg / totalSpanMonths).toFixed(2)) : null;
  const averageHeightVelocityCmMo =
    totalSpanMonths > 0 ? Number((netHeightGainCm / totalSpanMonths).toFixed(2)) : null;

  // Official WHO benchmark matching the latest measurement interval (0–24 months & supported interval only)
  const prevVisit = enrichedVisits.length >= 2 ? enrichedVisits[enrichedVisits.length - 2] : null;
  const latestDaysElapsed = latestVisit.interval?.daysElapsed;
  const currentBenchmark = latestDaysElapsed && prevVisit
    ? getOfficialWHOVelocityBenchmark({
        daysElapsed: latestDaysElapsed,
        startAgeMonths: prevVisit.preciseAge?.totalMonths ?? prevVisit.ageMonths,
        endAgeMonths: latestVisit.preciseAge?.totalMonths ?? latestVisit.ageMonths,
        ageMonths: prevVisit.preciseAge?.totalMonths ?? prevVisit.ageMonths,
        sex: child.sex || child.gender,
      })
    : null;

  const summary = {
    totalVisits: enrichedVisits.length,
    firstDate: firstVisit.date,
    latestDate: latestVisit.date,
    totalSpanDays,
    totalSpanMonths,
    baselineWeightKg: firstVisit.weightKg,
    currentWeightKg: latestVisit.weightKg,
    netWeightGainKg,
    baselineHeightCm: firstVisit.heightCm,
    currentHeightCm: latestVisit.heightCm,
    netHeightGainCm,
    latestWeightVelocityKgMo,
    latestHeightVelocityCmMo,
    averageWeightVelocityKgMo,
    averageHeightVelocityCmMo,
    currentBenchmark,
    pattern: detectionResult.pattern,
    operationalPriority: detectionResult.operationalPriority,
    counts: detectionResult.counts,
  };

  return {
    visits: enrichedVisits,
    summary,
    signals: detectionResult.signals,
    pattern: detectionResult.pattern,
    operationalPriority: detectionResult.operationalPriority,
    counts: detectionResult.counts,
  };
}

export const growthTrajectoryService = {
  computeLongitudinalTrajectory,
  getVelocityBenchmark,
};

export default growthTrajectoryService;
