/**
 * ============================================================================
 * SUPOSHIT GROWTH MEASUREMENT SERVICE (PHASE 6A)
 * ============================================================================
 * 
 * Notice: Development service layer providing validation, duplicate detection,
 * and measurement submission for frontline Anganwadi workers.
 * Updates shared in-memory registry and longitudinal child profiles.
 * 
 * In production, this service delegates to:
 *   POST /api/v1/children/:id/measurements
 */

import { MOCK_CHILD_PROFILES, generateFallbackProfile } from '../data/mockChildProfilesData.js';
import { childService } from './childService.js';

// Configurable measurement bounds and thresholds
export const MEASUREMENT_CONFIG = {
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
  maxAcceptableWeightDropKg: 1.0,
  maxAcceptableHeightDropCm: 0.2,
};

let syntheticMeasurementCounter = 42;

/**
 * Calculate child's exact age at the time of the measurement date.
 */
export function calculateAgeAtDate(childDobOrAgeMonths, measurementDateString) {
  const mDate = new Date(measurementDateString || new Date());
  mDate.setHours(0, 0, 0, 0);

  let dob;
  if (typeof childDobOrAgeMonths === 'string' && childDobOrAgeMonths.includes('-')) {
    dob = new Date(childDobOrAgeMonths);
  } else {
    // If exact DOB string is unavailable, extrapolate from ageMonths
    const months = Number(childDobOrAgeMonths) || 12;
    dob = new Date();
    dob.setMonth(dob.getMonth() - months);
  }
  dob.setHours(0, 0, 0, 0);

  if (isNaN(dob.getTime()) || isNaN(mDate.getTime())) {
    return { totalMonths: 12, ageDisplay: '1 yr' };
  }

  let years = mDate.getFullYear() - dob.getFullYear();
  let months = mDate.getMonth() - dob.getMonth();
  let days = mDate.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(mDate.getFullYear(), mDate.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalMonths = Math.max(0, years * 12 + months);

  let ageDisplay = '';
  if (years === 0 && months === 0) {
    ageDisplay = `${Math.max(1, days)} days old`;
  } else if (years === 0) {
    ageDisplay = `${months} mo${months > 1 ? 's' : ''}`;
  } else if (months === 0) {
    ageDisplay = `${years} yr${years > 1 ? 's' : ''}`;
  } else {
    ageDisplay = `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  }

  return {
    years,
    months,
    days,
    totalMonths,
    ageDisplay,
  };
}

/**
 * Validate measurement input against required fields, decimal precision,
 * date bounds, and suspicious clinical variance.
 */
export function validateMeasurementForm(formData, child, previousMeasurement) {
  const errors = {};
  const warnings = {};

  // 1. Measurement Date Validation
  if (!formData.measurementDate) {
    errors.measurementDate = 'Measurement date is required.';
  } else {
    const mDate = new Date(formData.measurementDate);
    mDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (mDate > today) {
      errors.measurementDate = 'Measurement date cannot be in the future.';
    }

    if (child.dob) {
      const dob = new Date(child.dob);
      dob.setHours(0, 0, 0, 0);
      if (mDate < dob) {
        errors.measurementDate = 'Measurement date cannot be earlier than the child’s date of birth.';
      }
    }
  }

  // 2. Weight Validation (kg)
  if (formData.weightKg === '' || formData.weightKg === null || formData.weightKg === undefined) {
    errors.weightKg = 'Weight in kilograms is required.';
  } else {
    const wt = Number(formData.weightKg);
    if (isNaN(wt) || wt <= 0) {
      errors.weightKg = 'Please enter a positive numeric value for weight.';
    } else if (wt < MEASUREMENT_CONFIG.weight.minAllowed) {
      errors.weightKg = `Weight cannot be lower than ${MEASUREMENT_CONFIG.weight.minAllowed} kg.`;
    } else if (wt > MEASUREMENT_CONFIG.weight.maxAllowed) {
      errors.weightKg = `Weight cannot exceed ${MEASUREMENT_CONFIG.weight.maxAllowed} kg for Anganwadi monitoring.`;
    } else {
      // Check decimal precision (max 2 decimals)
      const wtParts = String(formData.weightKg).split('.');
      if (wtParts.length > 1 && wtParts[1].length > 2) {
        errors.weightKg = 'Weight precision should not exceed 2 decimal places (e.g. 8.25 kg).';
      }

      // Warnings for unusual values
      if (wt < MEASUREMENT_CONFIG.weight.minWarning) {
        warnings.weightKg = `Weight (${wt} kg) is unusually low. Please verify zero tare and infant scale calibration.`;
      } else if (wt > MEASUREMENT_CONFIG.weight.maxWarning) {
        warnings.weightKg = `Weight (${wt} kg) is unusually high for early childhood. Please verify reading.`;
      }

      // Suspicious variance with previous measurement
      if (previousMeasurement && previousMeasurement.weightKg) {
        const prevWt = Number(previousMeasurement.weightKg);
        const diff = wt - prevWt;
        if (diff < -MEASUREMENT_CONFIG.maxAcceptableWeightDropKg) {
          warnings.weightKg = `Significant weight loss detected (${Math.abs(diff).toFixed(2)} kg drop compared to ${prevWt} kg on ${previousMeasurement.date}). Please re-weigh to confirm.`;
        } else if (diff > 3.0) {
          warnings.weightKg = `High weight gain (+${diff.toFixed(2)} kg increase from ${prevWt} kg). Verify child was weighed without heavy clothing.`;
        }
      }
    }
  }

  // 3. Height / Length Validation (cm)
  if (formData.heightCm === '' || formData.heightCm === null || formData.heightCm === undefined) {
    errors.heightCm = 'Height or length in centimetres is required.';
  } else {
    const ht = Number(formData.heightCm);
    if (isNaN(ht) || ht <= 0) {
      errors.heightCm = 'Please enter a positive numeric value for height/length.';
    } else if (ht < MEASUREMENT_CONFIG.height.minAllowed) {
      errors.heightCm = `Height/length cannot be lower than ${MEASUREMENT_CONFIG.height.minAllowed} cm.`;
    } else if (ht > MEASUREMENT_CONFIG.height.maxAllowed) {
      errors.heightCm = `Height/length cannot exceed ${MEASUREMENT_CONFIG.height.maxAllowed} cm.`;
    } else {
      // Check decimal precision (max 1 decimal)
      const htParts = String(formData.heightCm).split('.');
      if (htParts.length > 1 && htParts[1].length > 1) {
        errors.heightCm = 'Height precision should not exceed 1 decimal place (e.g. 74.5 cm).';
      }

      // Warnings for unusual values
      if (ht < MEASUREMENT_CONFIG.height.minWarning) {
        warnings.heightCm = `Height/length (${ht} cm) is below typical range. Verify measurement tape/board alignment.`;
      } else if (ht > MEASUREMENT_CONFIG.height.maxWarning) {
        warnings.heightCm = `Height (${ht} cm) is above standard preschool range. Please verify stadiometer reading.`;
      }

      // Suspicious variance: Height decreasing
      if (previousMeasurement && previousMeasurement.heightCm) {
        const prevHt = Number(previousMeasurement.heightCm);
        const diff = ht - prevHt;
        if (diff < -MEASUREMENT_CONFIG.maxAcceptableHeightDropCm) {
          warnings.heightCm = `Recorded stature is ${Math.abs(diff).toFixed(1)} cm shorter than previous recording (${prevHt} cm on ${previousMeasurement.date}). Negative stature growth is clinically suspicious.`;
        }
      }
    }
  }

  // 4. Method validation & contextual recommendations
  if (!formData.method) {
    errors.method = 'Measurement method is required.';
  } else {
    const ageInfo = calculateAgeAtDate(child.dob || child.ageMonths, formData.measurementDate);
    if (ageInfo.totalMonths < 24 && formData.method === 'standing_height') {
      warnings.method = 'Infants under 2 years (24 months) should be measured using recumbent length on an infantometer.';
    } else if (ageInfo.totalMonths >= 24 && formData.method === 'recumbent_length') {
      warnings.method = 'Children 2 years and older should typically be measured standing upright using a stadiometer.';
    }
  }

  // 5. Recorded By validation
  if (!formData.recordedBy || !formData.recordedBy.trim()) {
    errors.recordedBy = 'Recorded By (worker name) is required for audit verification.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}

/**
 * Check if a measurement has already been recorded for this child on the same date.
 */
export async function checkDuplicateMeasurement(childRefId, measurementDate) {
  await new Promise((resolve) => setTimeout(resolve, 60));
  const profile = await childService.getChildProfile(childRefId);
  if (!profile || !profile.measurements) return null;

  return profile.measurements.find((m) => m.date === measurementDate) || null;
}

/**
 * Record a new growth measurement and update both the shared registry record
 * and the child's longitudinal profile history.
 */
export async function recordGrowthMeasurement(payload, options = {}) {
  // Simulate network latency (350ms)
  await new Promise((resolve) => setTimeout(resolve, 350));

  if (options.simulateFailure) {
    const error = new Error('Network timeout: Unable to synchronize measurement with Poshan Tracker gateway. Please verify connectivity and retry.');
    error.code = 'NETWORK_ERROR';
    throw error;
  }

  const { childId, refId, measurementDate, weightKg, heightCm, method, recordedBy, notes } = payload;

  // 1. Fetch child profile
  const profile = await childService.getChildProfile(refId || childId);
  const child = profile.child;

  // 2. Duplicate Check (same child on same date)
  if (!options.allowDuplicate) {
    const existing = await checkDuplicateMeasurement(child.refId, measurementDate);
    if (existing) {
      const error = new Error(`Duplicate Measurement: A measurement record for ${child.name} on ${measurementDate} already exists (${existing.weightKg} kg, ${existing.heightCm} cm).`);
      error.code = 'DUPLICATE_MEASUREMENT';
      error.existingRecord = existing;
      throw error;
    }
  }

  // 3. Generate synthetic Measurement ID
  syntheticMeasurementCounter++;
  const measurementId = `MSR-2026-0${syntheticMeasurementCounter}`;

  const methodDisplay = method === 'recumbent_length' ? 'Recumbent Length' : 'Standing Height';
  const ageInfo = calculateAgeAtDate(child.dob || child.ageMonths, measurementDate);

  // Evaluate Phase 6B validation quality outcome if not pre-provided in options
  const sortedExisting = (profile.measurements || []).slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  const previousMeasurement = sortedExisting.length > 0 ? sortedExisting[sortedExisting.length - 1] : null;
  const qualityCheck = runMeasurementQualityChecks(
    { weightKg, heightCm, method, measurementDate },
    child,
    previousMeasurement
  );

  const newMeasurement = {
    id: `msr-${Date.now()}`,
    measurementId,
    date: measurementDate,
    ageMonths: ageInfo.totalMonths,
    ageDisplay: ageInfo.ageDisplay,
    weightKg: Number(Number(weightKg).toFixed(2)),
    heightCm: Number(Number(heightCm).toFixed(1)),
    method: methodDisplay,
    recordedBy: recordedBy || 'Anganwadi Worker',
    centreName: child.anganwadiCentre || 'AWC-04 Rampur',
    validationStatus: options.validationStatus || qualityCheck.status || 'VALID',
    validationWarnings: options.validationWarnings || qualityCheck.warnings || [],
    workerConfirmed: options.workerConfirmed !== undefined ? options.workerConfirmed : true,
    notes: notes ? notes.trim() : '',
    status: 'Routine Monthly Check',
    createdAt: new Date().toISOString(),
    isCorrected: false,
    revisions: [],
    synthetic: true,
  };

  // 4. Update in-memory Child Profile measurements list
  if (!MOCK_CHILD_PROFILES[child.refId]) {
    MOCK_CHILD_PROFILES[child.refId] = profile;
  }
  MOCK_CHILD_PROFILES[child.refId].measurements = [
    ...(MOCK_CHILD_PROFILES[child.refId].measurements || []),
    newMeasurement,
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // 5. Update Registry record latest metrics
  child.lastMeasurementDate = measurementDate;
  child.weightKg = newMeasurement.weightKg;
  child.heightCm = newMeasurement.heightCm;

  return {
    success: true,
    measurement: newMeasurement,
    measurementId,
    child,
    totalMeasurementsCount: MOCK_CHILD_PROFILES[child.refId].measurements.length,
  };
}

export const measurementService = {
  MEASUREMENT_CONFIG,
  calculateAgeAtDate,
  validateMeasurementForm,
  checkDuplicateMeasurement,
  recordGrowthMeasurement,
};

export default measurementService;
