/**
 * ============================================================================
 * SUPOSHIT MEASUREMENT VALIDATION & QUALITY CHECKS (PHASE 6B)
 * ============================================================================
 * 
 * Notice: Reusable measurement quality validation engine for frontline workers.
 * Identifies input errors, method misalignments, historical inconsistencies,
 * and data quality issues before entries are finalized.
 * 
 * This is a MEASUREMENT QUALITY feature, NOT a medical diagnosis system.
 */

import { calculateAgeAtDate } from '../services/measurementService.js';

export const VALIDATION_CONFIG = {
  weight: {
    minAllowed: 1.0,
    maxAllowed: 45.0,
    minPlausible: 2.2,
    maxPlausible: 30.0,
    maxMonthlyDropKg: 1.0,
    maxMonthlyGainKg: 2.5,
    maxDecimalPlaces: 2,
    unit: 'kg',
  },
  height: {
    minAllowed: 35.0,
    maxAllowed: 135.0,
    minPlausible: 44.0,
    maxPlausible: 125.0,
    maxMonthlyGainCm: 3.5,
    maxNegativeToleranceCm: 0.2, // Small margin for squirming
    maxDecimalPlaces: 1,
    unit: 'cm',
  },
  intervals: {
    minDaysBetweenVisits: 7, // Unusually short interval flag
  },
};

/**
 * 1. Basic Input Validation
 */
export function validateInputBasics(formData, child) {
  const errors = [];

  // Measurement Date
  if (!formData.measurementDate) {
    errors.push({
      field: 'measurementDate',
      code: 'DATE_REQUIRED',
      title: 'Missing Measurement Date',
      message: 'Measurement date is required.',
    });
  } else {
    const mDate = new Date(formData.measurementDate);
    mDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(mDate.getTime())) {
      errors.push({
        field: 'measurementDate',
        code: 'DATE_INVALID',
        title: 'Invalid Date Format',
        message: 'Please provide a valid calendar date.',
      });
    } else if (mDate > today) {
      errors.push({
        field: 'measurementDate',
        code: 'DATE_FUTURE',
        title: 'Future Date Prohibited',
        message: 'Measurement date cannot be in the future.',
      });
    } else if (child && child.dob) {
      const dob = new Date(child.dob);
      dob.setHours(0, 0, 0, 0);
      if (mDate < dob) {
        errors.push({
          field: 'measurementDate',
          code: 'DATE_PRE_DOB',
          title: 'Date Precedes Child Birth',
          message: 'Measurement date cannot be earlier than the child’s date of birth.',
        });
      }
    }
  }

  // Weight (kg)
  if (formData.weightKg === '' || formData.weightKg === null || formData.weightKg === undefined) {
    errors.push({
      field: 'weightKg',
      code: 'WEIGHT_REQUIRED',
      title: 'Weight Required',
      message: 'Child weight in kilograms is mandatory.',
    });
  } else {
    const wt = Number(formData.weightKg);
    if (isNaN(wt) || wt <= 0) {
      errors.push({
        field: 'weightKg',
        code: 'WEIGHT_NON_POSITIVE',
        title: 'Invalid Weight Value',
        message: 'Weight must be a positive numeric value greater than zero.',
      });
    } else if (wt < VALIDATION_CONFIG.weight.minAllowed) {
      errors.push({
        field: 'weightKg',
        code: 'WEIGHT_BELOW_MIN',
        title: 'Weight Below Minimum Boundary',
        message: `Weight cannot be lower than ${VALIDATION_CONFIG.weight.minAllowed} kg.`,
      });
    } else if (wt > VALIDATION_CONFIG.weight.maxAllowed) {
      errors.push({
        field: 'weightKg',
        code: 'WEIGHT_ABOVE_MAX',
        title: 'Weight Exceeds Maximum Boundary',
        message: `Weight cannot exceed ${VALIDATION_CONFIG.weight.maxAllowed} kg for standard Anganwadi enrollment.`,
      });
    } else {
      // Check decimal precision
      const parts = String(formData.weightKg).split('.');
      if (parts.length > 1 && parts[1].length > VALIDATION_CONFIG.weight.maxDecimalPlaces) {
        errors.push({
          field: 'weightKg',
          code: 'WEIGHT_PRECISION',
          title: 'Excessive Weight Precision',
          message: `Weight precision must not exceed ${VALIDATION_CONFIG.weight.maxDecimalPlaces} decimal places (e.g. 8.45 kg).`,
        });
      }
    }
  }

  // Height / Length (cm)
  if (formData.heightCm === '' || formData.heightCm === null || formData.heightCm === undefined) {
    errors.push({
      field: 'heightCm',
      code: 'HEIGHT_REQUIRED',
      title: 'Height / Length Required',
      message: 'Child height or recumbent length in centimetres is mandatory.',
    });
  } else {
    const ht = Number(formData.heightCm);
    if (isNaN(ht) || ht <= 0) {
      errors.push({
        field: 'heightCm',
        code: 'HEIGHT_NON_POSITIVE',
        title: 'Invalid Height Value',
        message: 'Height must be a positive numeric value greater than zero.',
      });
    } else if (ht < VALIDATION_CONFIG.height.minAllowed) {
      errors.push({
        field: 'heightCm',
        code: 'HEIGHT_BELOW_MIN',
        title: 'Height Below Minimum Boundary',
        message: `Height cannot be lower than ${VALIDATION_CONFIG.height.minAllowed} cm.`,
      });
    } else if (ht > VALIDATION_CONFIG.height.maxAllowed) {
      errors.push({
        field: 'heightCm',
        code: 'HEIGHT_ABOVE_MAX',
        title: 'Height Exceeds Maximum Boundary',
        message: `Height cannot exceed ${VALIDATION_CONFIG.height.maxAllowed} cm.`,
      });
    } else {
      // Check decimal precision
      const parts = String(formData.heightCm).split('.');
      if (parts.length > 1 && parts[1].length > VALIDATION_CONFIG.height.maxDecimalPlaces) {
        errors.push({
          field: 'heightCm',
          code: 'HEIGHT_PRECISION',
          title: 'Excessive Height Precision',
          message: `Height precision must not exceed ${VALIDATION_CONFIG.height.maxDecimalPlaces} decimal place (e.g. 74.5 cm).`,
        });
      }
    }
  }

  // Recorded By
  if (!formData.recordedBy || !formData.recordedBy.trim()) {
    errors.push({
      field: 'recordedBy',
      code: 'RECORDED_BY_REQUIRED',
      title: 'Observer Required',
      message: 'Worker name is required for verification audit.',
    });
  }

  return errors;
}

/**
 * 2. Measurement Method Validation
 */
export function validateMethodSuitability(formData, child) {
  const warnings = [];

  if (!formData.method) {
    return warnings; // Missing method is caught in data quality
  }

  const age = calculateAgeAtDate(child?.dob || child?.ageMonths, formData.measurementDate);

  if (age.totalMonths < 24 && formData.method === 'standing_height') {
    warnings.push({
      id: 'METHOD_UNDER_2_STANDING',
      field: 'method',
      title: 'Potential Method Mismatch (Infant Standing Height)',
      whatDetected: `Child is ${age.ageDisplay} (${age.totalMonths} months old), but standing height method is selected.`,
      whyNeedsAttention: 'Infants under 2 years (24 months) should typically be measured lying down (recumbent length) on an infantometer to avoid spinal compression errors.',
      workerAction: 'Switch method to Recumbent Length, or confirm standing height if child cannot lie flat.',
    });
  } else if (age.totalMonths >= 24 && formData.method === 'recumbent_length') {
    warnings.push({
      id: 'METHOD_OVER_2_RECUMBENT',
      field: 'method',
      title: 'Potential Method Mismatch (Child Recumbent Length)',
      whatDetected: `Child is ${age.ageDisplay} (${age.totalMonths} months old), but recumbent length is selected.`,
      whyNeedsAttention: 'Children 2 years and older should typically be measured standing upright against a stadiometer.',
      workerAction: 'Switch method to Standing Height, or confirm recumbent length if child cannot stand steadily.',
    });
  }

  return warnings;
}

/**
 * 3. Historical Consistency Checks
 */
export function validateHistoricalConsistency(formData, child, previousMeasurement) {
  const warnings = [];

  if (!previousMeasurement || !previousMeasurement.date) {
    return warnings; // Baseline visit, no history to compare
  }

  const currentWt = Number(formData.weightKg);
  const currentHt = Number(formData.heightCm);
  const prevWt = Number(previousMeasurement.weightKg);
  const prevHt = Number(previousMeasurement.heightCm);

  const prevDate = new Date(previousMeasurement.date);
  const curDate = new Date(formData.measurementDate);
  const daysDiff = Math.max(1, Math.round((curDate - prevDate) / (1000 * 60 * 60 * 24)));

  // A. Unusually short interval between visits (< 7 days)
  if (daysDiff < VALIDATION_CONFIG.intervals.minDaysBetweenVisits) {
    warnings.push({
      id: 'SHORT_VISIT_INTERVAL',
      field: 'measurementDate',
      title: 'Unusually Short Measurement Interval',
      whatDetected: `Current visit is only ${daysDiff} day(s) after the previous measurement on ${previousMeasurement.date}.`,
      whyNeedsAttention: 'Routine Anganwadi growth monitoring occurs monthly. Frequent repeats are typically reserved for acute illness or illness recovery.',
      workerAction: 'Verify checkup date, or confirm if this is an unscheduled supplementary monitoring visit.',
    });
  }

  // B. Identical measurements repeated unexpectedly
  if (
    !isNaN(currentWt) && !isNaN(currentHt) &&
    !isNaN(prevWt) && !isNaN(prevHt) &&
    currentWt === prevWt && currentHt === prevHt
  ) {
    warnings.push({
      id: 'IDENTICAL_REPEAT',
      field: 'weightKg',
      title: 'Identical Repeat Measurements Detected',
      whatDetected: `Both weight (${currentWt} kg) and height (${currentHt} cm) are identical to the previous record from ${previousMeasurement.date}.`,
      whyNeedsAttention: 'Exact matches across multiple weeks can occasionally indicate duplicate entry or copying previous book values rather than live weighing.',
      workerAction: 'Verify that the child was freshly weighed on the scale today.',
    });
  }

  // C. Unusually large weight decrease
  if (!isNaN(currentWt) && !isNaN(prevWt)) {
    const wtDiff = currentWt - prevWt;
    if (wtDiff < -VALIDATION_CONFIG.weight.maxMonthlyDropKg) {
      warnings.push({
        id: 'WEIGHT_LARGE_DROP',
        field: 'weightKg',
        title: 'Significant Weight Loss Detected',
        whatDetected: `Recorded weight is ${Math.abs(wtDiff).toFixed(2)} kg lower than previous record (${prevWt} kg on ${previousMeasurement.date}).`,
        whyNeedsAttention: 'Rapid weight loss in young children can signify severe acute illness, dehydration, or scale tare error.',
        workerAction: 'Verify scale zero tare, re-weigh the child, or check for recent diarrhea/fever episodes.',
      });
    } else if (wtDiff > VALIDATION_CONFIG.weight.maxMonthlyGainKg) {
      warnings.push({
        id: 'WEIGHT_RAPID_GAIN',
        field: 'weightKg',
        title: 'Unusually Rapid Weight Gain',
        whatDetected: `Recorded weight increased by ${wtDiff.toFixed(2)} kg since ${previousMeasurement.date} (${daysDiff} days ago).`,
        whyNeedsAttention: 'Rapid weight gain exceeding biological growth velocity often indicates heavy footwear, outerwear, or scale misreading.',
        workerAction: 'Re-weigh the child with shoes and heavy jackets removed.',
      });
    }
  }

  // D. Negative Stature Progression (Height Decrease)
  if (!isNaN(currentHt) && !isNaN(prevHt)) {
    const htDiff = currentHt - prevHt;
    if (htDiff < -VALIDATION_CONFIG.height.maxNegativeToleranceCm) {
      warnings.push({
        id: 'HEIGHT_NEGATIVE_PROGRESSION',
        field: 'heightCm',
        title: 'Negative Stature Progression Detected',
        whatDetected: `Stature is ${Math.abs(htDiff).toFixed(1)} cm shorter than the previous record (${prevHt} cm on ${previousMeasurement.date}).`,
        whyNeedsAttention: 'Biological bone length does not decrease. This commonly indicates bent knees, posture slouching, or measurement tape error.',
        workerAction: 'Ensure knees are gently pressed flat, heels touch the board, and headpiece is firm against crown.',
      });
    } else if (htDiff > VALIDATION_CONFIG.height.maxMonthlyGainCm && daysDiff <= 35) {
      warnings.push({
        id: 'HEIGHT_RAPID_GROWTH',
        field: 'heightCm',
        title: 'Unusually Large Linear Stature Increase',
        whatDetected: `Recorded length gained ${htDiff.toFixed(1)} cm in ${daysDiff} days (expected ~0.5–1.2 cm per month).`,
        whyNeedsAttention: 'Sudden large height jumps can reflect parallax reading error or tape slippage on the length board.',
        workerAction: 'Re-measure standing or recumbent alignment to confirm accurate stadiometer zero mark.',
      });
    }
  }

  return warnings;
}

/**
 * 4. Plausibility Boundary Checks
 */
export function validatePlausibility(formData) {
  const warnings = [];

  const wt = Number(formData.weightKg);
  if (!isNaN(wt) && wt > 0) {
    if (wt < VALIDATION_CONFIG.weight.minPlausible) {
      warnings.push({
        id: 'WEIGHT_SUSPICIOUS_LOW',
        field: 'weightKg',
        title: 'Unusually Low Weight for Community Setting',
        whatDetected: `Weight (${wt} kg) is below standard community threshold (${VALIDATION_CONFIG.weight.minPlausible} kg).`,
        whyNeedsAttention: 'Extremely low weight requires urgent verification to ensure tare calibration was not subtracted twice.',
        workerAction: 'Check that tare button was pressed with scale empty, then re-weigh.',
      });
    } else if (wt > VALIDATION_CONFIG.weight.maxPlausible) {
      warnings.push({
        id: 'WEIGHT_SUSPICIOUS_HIGH',
        field: 'weightKg',
        title: 'Unusually High Weight for Preschooler',
        whatDetected: `Weight (${wt} kg) exceeds ${VALIDATION_CONFIG.weight.maxPlausible} kg.`,
        whyNeedsAttention: 'Very high weights in frontline registers are often typos (e.g. 18.0 entered as 81.0 kg).',
        workerAction: 'Check for transposed decimal or keypad typo.',
      });
    }
  }

  const ht = Number(formData.heightCm);
  if (!isNaN(ht) && ht > 0) {
    if (ht < VALIDATION_CONFIG.height.minPlausible) {
      warnings.push({
        id: 'HEIGHT_SUSPICIOUS_LOW',
        field: 'heightCm',
        title: 'Unusually Short Stature',
        whatDetected: `Length/height (${ht} cm) is below ${VALIDATION_CONFIG.height.minPlausible} cm.`,
        whyNeedsAttention: 'May represent infantometer misreading at the headpiece marker.',
        workerAction: 'Re-align child on infantometer board.',
      });
    } else if (ht > VALIDATION_CONFIG.height.maxPlausible) {
      warnings.push({
        id: 'HEIGHT_SUSPICIOUS_HIGH',
        field: 'heightCm',
        title: 'Unusually Tall Stature',
        whatDetected: `Height (${ht} cm) exceeds ${VALIDATION_CONFIG.height.maxPlausible} cm.`,
        whyNeedsAttention: 'Check for stadiometer centimetre reading transposition.',
        workerAction: 'Verify eye-level marker against wall stadiometer.',
      });
    }
  }

  return warnings;
}

/**
 * 5. Master Quality Check Orchestrator
 * Evaluates basic inputs, method suitability, historical consistency, and plausibility.
 * 
 * Returns {
 *   status: 'VALID' | 'NEEDS_REVIEW' | 'INVALID',
 *   errors: Array<{ field, code, title, message }>,
 *   warnings: Array<{ id, field, title, whatDetected, whyNeedsAttention, workerAction }>,
 *   summary: { hasErrors, hasWarnings, totalIssues }
 * }
 */
export function runMeasurementQualityChecks(formData, child, previousMeasurement) {
  // A. Basic Errors (Blocking)
  const errors = validateInputBasics(formData, child);

  // If basic inputs are invalid, return INVALID immediately
  if (errors.length > 0) {
    return {
      status: 'INVALID',
      errors,
      warnings: [],
      summary: {
        hasErrors: true,
        hasWarnings: false,
        totalIssues: errors.length,
      },
    };
  }

  // B. Method Suitability Warnings
  const methodWarnings = validateMethodSuitability(formData, child);

  // C. Historical Consistency Warnings
  const consistencyWarnings = validateHistoricalConsistency(formData, child, previousMeasurement);

  // D. Plausibility Warnings
  const plausibilityWarnings = validatePlausibility(formData);

  const warnings = [
    ...methodWarnings,
    ...consistencyWarnings,
    ...plausibilityWarnings,
  ];

  const hasWarnings = warnings.length > 0;

  return {
    status: hasWarnings ? 'NEEDS_REVIEW' : 'VALID',
    errors: [],
    warnings,
    summary: {
      hasErrors: false,
      hasWarnings,
      totalIssues: warnings.length,
    },
  };
}
