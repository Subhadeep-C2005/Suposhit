/**
 * ============================================================================
 * SUPOSHIT – WHO LMS GROWTH CALCULATION ENGINE (PHASE 7A)
 * ============================================================================
 * 
 * Notice: Mathematical implementation of the LMS Box-Cox power transformation
 * formula documented by the World Health Organization (WHO MGRS & WHO Anthro).
 * 
 * Implements:
 * - LMS z-score calculations for L ≠ 0 and L = 0
 * - WHO-documented adjusted tails for extreme z-scores (|z| > 3)
 * - Length vs Standing Height convention adjustments (±0.7 cm)
 * - BMI calculation and biological plausibility flag checks
 */

import {
  LENGTH_HEIGHT_ADJUSTMENT_CM,
  AGE_BOUNDARIES,
  PLAUSIBILITY_LIMITS,
  WHO_CLASSIFICATIONS,
} from './growthAssessmentConfig.js';

/**
 * Calculate Body Mass Index (BMI).
 * Formula: weight (kg) / [height (m)]^2
 */
export function calculateBMI(weightKg, heightCm) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  if (isNaN(w) || isNaN(h) || w <= 0 || h <= 0) {
    return { isValid: false, bmi: null, error: 'Weight and height must be positive numbers.' };
  }
  const heightM = h / 100;
  const bmi = Number((w / (heightM * heightM)).toFixed(2));
  return { isValid: true, bmi, heightM };
}

/**
 * Apply official WHO Length vs Standing Height measurement convention:
 * - Children < 24 months: Standard is recumbent length. If measured standing, add +0.7 cm.
 * - Children >= 24 months: Standard is standing height. If measured recumbent, subtract -0.7 cm.
 */
export function applyLengthHeightConvention(recordedHeightCm, recordedMethod, ageMonths) {
  const stature = Number(recordedHeightCm);
  if (isNaN(stature) || stature <= 0) {
    return { effectiveHeightCm: recordedHeightCm, adjusted: false, adjustmentCm: 0 };
  }

  const isStanding = (recordedMethod || '').toLowerCase().includes('standing');
  const isRecumbent = (recordedMethod || '').toLowerCase().includes('recumbent') || (recordedMethod || '').toLowerCase().includes('length');

  let effectiveHeightCm = stature;
  let adjusted = false;
  let adjustmentType = 'NONE';
  let adjustmentCm = 0;
  let rationale = '';

  if (ageMonths < AGE_BOUNDARIES.RECUMBENT_LENGTH_CUTOFF_MONTHS && isStanding) {
    // Under 24m measured standing: add 0.7 cm to obtain recumbent length equivalent
    adjustmentCm = LENGTH_HEIGHT_ADJUSTMENT_CM;
    effectiveHeightCm = Number((stature + adjustmentCm).toFixed(1));
    adjusted = true;
    adjustmentType = 'STANDING_TO_LENGTH';
    rationale = `Infant under 24 months measured standing upright. Added +${LENGTH_HEIGHT_ADJUSTMENT_CM} cm to convert to WHO recumbent length standard.`;
  } else if (ageMonths >= AGE_BOUNDARIES.RECUMBENT_LENGTH_CUTOFF_MONTHS && isRecumbent) {
    // 24m and above measured recumbent: subtract 0.7 cm to obtain standing height equivalent
    adjustmentCm = -LENGTH_HEIGHT_ADJUSTMENT_CM;
    effectiveHeightCm = Number((stature + adjustmentCm).toFixed(1));
    adjusted = true;
    adjustmentType = 'LENGTH_TO_STANDING';
    rationale = `Child 24 months or older measured lying recumbent. Subtracted ${LENGTH_HEIGHT_ADJUSTMENT_CM} cm to convert to WHO standing height standard.`;
  }

  return {
    originalHeightCm: stature,
    effectiveHeightCm,
    adjusted,
    adjustmentType,
    adjustmentCm,
    rationale,
  };
}

/**
 * Calculate z-score using the WHO LMS method:
 * - Standard Formula (L ≠ 0): z = [(y / M)^L - 1] / (L * S)
 * - Special Case (L = 0):     z = ln(y / M) / S
 * 
 * Also applies WHO Anthro tail adjustments for indicators with restricted tails (|z| > 3).
 */
export function calculateLMSZScore(measurementValue, [L, M, S], options = {}) {
  const y = Number(measurementValue);
  if (isNaN(y) || y <= 0 || isNaN(M) || M <= 0 || isNaN(S) || S <= 0) {
    return {
      isValid: false,
      zScore: null,
      error: 'Invalid measurement value or LMS parameters.',
    };
  }

  let z;

  // 1. Special Case: L = 0 (Log-normal distribution)
  if (Math.abs(L) < 1e-7) {
    z = Math.log(y / M) / S;
  } else {
    // Standard LMS formula: L ≠ 0
    z = (Math.pow(y / M, L) - 1) / (L * S);
  }

  // 2. WHO Tail adjustment for extreme values (|z| > 3) on WFA, WFH, BAZ
  const indicator = (options.indicator || '').toUpperCase();
  const applyAdjustedTail = options.applyAdjustedTail !== false && (indicator === 'WFA' || indicator === 'WFH' || indicator === 'BAZ');

  if (applyAdjustedTail && Math.abs(z) > 3.0 && Math.abs(L) >= 1e-7) {
    if (z > 3.0) {
      const sd3pos = M * Math.pow(1 + L * S * 3.0, 1 / L);
      const sd2pos = M * Math.pow(1 + L * S * 2.0, 1 / L);
      const sd23pos = sd3pos - sd2pos;
      if (sd23pos > 0) {
        z = 3.0 + (y - sd3pos) / sd23pos;
      }
    } else if (z < -3.0) {
      const sd3neg = M * Math.pow(1 + L * S * -3.0, 1 / L);
      const sd2neg = M * Math.pow(1 + L * S * -2.0, 1 / L);
      const sd23neg = sd2neg - sd3neg;
      if (sd23neg > 0) {
        z = -3.0 + (y - sd3neg) / sd23neg;
      }
    }
  }

  const roundedZ = Number(z.toFixed(2));

  return {
    isValid: true,
    zScore: roundedZ,
    rawZScore: z,
    L,
    M,
    S,
  };
}

/**
 * Calculate reference anthropometric values for standard standard deviation bands:
 * -3 SD, -2 SD, -1 SD, Median (0 SD), +1 SD, +2 SD, +3 SD.
 */
export function calculateReferenceBands([L, M, S]) {
  function getVal(z) {
    if (Math.abs(L) < 1e-7) {
      return Number((M * Math.exp(S * z)).toFixed(2));
    }
    const inner = 1 + L * S * z;
    if (inner <= 0) return null;
    return Number((M * Math.pow(inner, 1 / L)).toFixed(2));
  }

  return {
    sdNeg3: getVal(-3),
    sdNeg2: getVal(-2),
    sdNeg1: getVal(-1),
    median: Number(M.toFixed(2)),
    sdPos1: getVal(1),
    sdPos2: getVal(2),
    sdPos3: getVal(3),
  };
}

/**
 * Classify a calculated z-score into WHO clinical status bands.
 */
export function classifyZScore(zScore, indicator, ageMonths) {
  if (zScore === null || isNaN(zScore)) {
    return {
      label: 'Assessment Unavailable',
      variant: 'neutral',
      severity: 'unknown',
    };
  }

  const ind = indicator.toUpperCase();
  let bands;

  if (ind === 'WFA') {
    bands = WHO_CLASSIFICATIONS.WFA;
  } else if (ind === 'HAZ' || ind === 'HFA' || ind === 'LFA') {
    bands = WHO_CLASSIFICATIONS.HAZ;
  } else if (ind === 'WFH' || ind === 'WFL') {
    bands = WHO_CLASSIFICATIONS.WFH_UNDER_FIVE;
  } else if (ind === 'BAZ') {
    bands = ageMonths <= AGE_BOUNDARIES.UNDER_FIVE_MAX_MONTHS
      ? WHO_CLASSIFICATIONS.BAZ_UNDER_FIVE
      : WHO_CLASSIFICATIONS.BAZ_OVER_FIVE;
  } else {
    bands = WHO_CLASSIFICATIONS.WFA;
  }

  for (const band of bands) {
    const hasMin = band.minSD !== undefined;
    const hasMax = band.maxSD !== undefined;

    if (hasMin && hasMax) {
      if (zScore >= band.minSD && zScore < band.maxSD) {
        return band;
      }
    } else if (hasMin && !hasMax) {
      if (zScore >= band.minSD) {
        return band;
      }
    } else if (!hasMin && hasMax) {
      if (zScore < band.maxSD) {
        return band;
      }
    }
  }

  return {
    label: 'Normal Range',
    variant: 'success',
    severity: 'normal',
  };
}

/**
 * Check whether a z-score falls within biological plausibility boundaries (WHO Anthro flags).
 */
export function checkBiologicalPlausibility(zScore, indicator) {
  const ind = indicator.toUpperCase();
  const limits = PLAUSIBILITY_LIMITS[ind] || PLAUSIBILITY_LIMITS.WFA;
  const isPlausible = zScore >= limits.minSD && zScore <= limits.maxSD;

  return {
    isPlausible,
    minSD: limits.minSD,
    maxSD: limits.maxSD,
    warning: !isPlausible
      ? `Extreme biological outlier: z-score (${zScore} SD) is beyond plausible epidemiological limits (${limits.minSD} to +${limits.maxSD} SD). Please verify measurement technique or scale tare calibration.`
      : null,
  };
}

export const whoGrowthCalculator = {
  calculateBMI,
  applyLengthHeightConvention,
  calculateLMSZScore,
  calculateReferenceBands,
  classifyZScore,
  checkBiologicalPlausibility,
};

export default whoGrowthCalculator;
