/**
 * ============================================================================
 * SUPOSHIT MEASUREMENT AUDIT & HISTORY SERVICE (PHASE 6C)
 * ============================================================================
 * 
 * Notice: Healthcare audit trail engine for frontline child growth measurements.
 * Provides reverse-chronological history, multi-faceted filtering, chronological
 * delta computations, and an immutable correction log with revision diffs.
 * 
 * In production, this service delegates to:
 *   GET  /api/v1/children/:id/measurements/history
 *   GET  /api/v1/children/:id/measurements/:measurementId/audit
 *   POST /api/v1/children/:id/measurements/:measurementId/corrections
 */

import { MOCK_CHILD_PROFILES } from '../data/mockChildProfilesData';
import { childService } from './childService';
import { runMeasurementQualityChecks } from '../utils/measurementValidation';

// Standardized correction reasons required for medical record audits
export const CORRECTION_REASONS = [
  { id: 'DATA_ENTRY_TYPO', label: 'Data Entry Typo', description: 'Transposed digits or accidental decimal shift during field entry.' },
  { id: 'TARE_RECALIBRATION', label: 'Tare / Scale Calibration Error', description: 'Spring balance or digital scale zero-offset adjusted after verification.' },
  { id: 'INCORRECT_METHOD', label: 'Incorrect Measurement Technique', description: 'Child measured standing instead of recumbent (or vice versa).' },
  { id: 'PHYSICAL_REGISTER_TRANSCRIPTION', label: 'Physical Register Transcription Error', description: 'Correction to match physical MCP card / register record.' },
  { id: 'SUPERVISOR_AUDIT_ADJUSTMENT', label: 'Supervisor Audit Verification', description: 'Spot-check verification adjustment conducted by Sector Supervisor or CDPO.' },
  { id: 'OTHER_JUSTIFIED', label: 'Other Justified Administrative Correction', description: 'Other documented clinical or administrative justification.' },
];

/**
 * Calculate anthropometric deltas between a measurement and its prior visit.
 */
export function computeMeasurementDelta(current, previous) {
  if (!current || !previous) {
    return {
      hasPrevious: false,
      weightDeltaKg: null,
      heightDeltaKg: null,
      daysElapsed: null,
      weightTrend: 'neutral',
      heightTrend: 'neutral',
    };
  }

  const currentDate = new Date(current.date);
  const prevDate = new Date(previous.date);
  const diffTime = Math.abs(currentDate.getTime() - prevDate.getTime());
  const daysElapsed = Math.round(diffTime / (1000 * 60 * 60 * 24));

  const weightDeltaKg = Number((current.weightKg - previous.weightKg).toFixed(2));
  const heightDeltaKg = Number((current.heightCm - previous.heightCm).toFixed(1));

  return {
    hasPrevious: true,
    previousDate: previous.date,
    previousWeightKg: previous.weightKg,
    previousHeightCm: previous.heightCm,
    daysElapsed,
    weightDeltaKg,
    heightDeltaKg,
    weightTrend: weightDeltaKg > 0 ? 'gain' : weightDeltaKg < 0 ? 'loss' : 'stagnant',
    heightTrend: heightDeltaKg > 0 ? 'gain' : heightDeltaKg < 0 ? 'loss' : 'stagnant',
  };
}

/**
 * Retrieve measurement history with chronological deltas and applied filters.
 * Returns records in reverse chronological order (newest first).
 */
export async function getMeasurementHistory(childRefId, filters = {}) {
  // Simulate minimal query latency
  await new Promise((resolve) => setTimeout(resolve, 80));

  const profile = await childService.getChildProfile(childRefId);
  if (!profile || !profile.measurements) {
    return {
      measurements: [],
      totalCount: 0,
      filteredCount: 0,
    };
  }

  // 1. Sort chronological (oldest to newest) to correctly calculate deltas between visits
  const chronological = [...profile.measurements].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // 2. Attach sequential visit metadata & previous-visit deltas
  const enriched = chronological.map((measurement, index) => {
    const previous = index > 0 ? chronological[index - 1] : null;
    const delta = computeMeasurementDelta(measurement, previous);
    return {
      ...measurement,
      visitNumber: index + 1,
      delta,
    };
  });

  // 3. Apply filters
  let filtered = [...enriched];

  // Date range filter
  if (filters.dateFrom) {
    const from = new Date(filters.dateFrom).getTime();
    filtered = filtered.filter((m) => new Date(m.date).getTime() >= from);
  }
  if (filters.dateTo) {
    const to = new Date(filters.dateTo).getTime();
    filtered = filtered.filter((m) => new Date(m.date).getTime() <= to);
  }

  // Method filter
  if (filters.method && filters.method !== 'all') {
    const methodQuery = filters.method.toLowerCase().replace(/_/g, ' ');
    filtered = filtered.filter((m) => {
      const mMethod = (m.method || '').toLowerCase();
      return mMethod.includes(methodQuery) || (filters.method === 'recumbent_length' && mMethod.includes('recumbent')) || (filters.method === 'standing_height' && mMethod.includes('standing'));
    });
  }

  // Validation status filter
  if (filters.validationStatus && filters.validationStatus !== 'all') {
    filtered = filtered.filter((m) => m.validationStatus === filters.validationStatus);
  }

  // Free-text search
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    filtered = filtered.filter((m) =>
      (m.measurementId && m.measurementId.toLowerCase().includes(q)) ||
      (m.recordedBy && m.recordedBy.toLowerCase().includes(q)) ||
      (m.centreName && m.centreName.toLowerCase().includes(q)) ||
      (m.notes && m.notes.toLowerCase().includes(q))
    );
  }

  // 4. Reverse chronological sorting (newest date first)
  filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    measurements: filtered,
    totalCount: profile.measurements.length,
    filteredCount: filtered.length,
  };
}

/**
 * Get comprehensive detail for a specific measurement, including chronological
 * delta, validation report, and full revision audit history.
 */
export async function getMeasurementDetail(childRefId, measurementId) {
  await new Promise((resolve) => setTimeout(resolve, 50));

  const profile = await childService.getChildProfile(childRefId);
  if (!profile || !profile.measurements) {
    throw new Error(`Child profile for "${childRefId}" not found.`);
  }

  const chronological = [...profile.measurements].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const targetIndex = chronological.findIndex(
    (m) => m.measurementId === measurementId || m.id === measurementId
  );

  if (targetIndex === -1) {
    throw new Error(`Measurement "${measurementId}" not found for child "${childRefId}".`);
  }

  const measurement = chronological[targetIndex];
  const previous = targetIndex > 0 ? chronological[targetIndex - 1] : null;
  const next = targetIndex < chronological.length - 1 ? chronological[targetIndex + 1] : null;
  const delta = computeMeasurementDelta(measurement, previous);

  return {
    measurement,
    previousMeasurement: previous,
    nextMeasurement: next,
    delta,
    child: profile.child,
    revisionCount: measurement.revisions ? measurement.revisions.length : 0,
    hasRevisions: Boolean(measurement.revisions && measurement.revisions.length > 0),
  };
}

/**
 * Execute a safe correction on a historical measurement record.
 * Never deletes or overwrites the original state without logging an immutable revision diff.
 */
export async function correctMeasurement(payload) {
  // Simulate network roundtrip (250ms)
  await new Promise((resolve) => setTimeout(resolve, 250));

  const {
    childRefId,
    measurementId,
    revisedWeightKg,
    revisedHeightCm,
    revisedMethod,
    revisedNotes,
    reasonCategory,
    reasonDetails,
    correctedBy,
  } = payload;

  if (!reasonCategory || !reasonCategory.trim()) {
    throw new Error('A mandatory correction reason is required for clinical and administrative audit.');
  }

  const numWeight = Number(revisedWeightKg);
  const numHeight = Number(revisedHeightCm);

  if (isNaN(numWeight) || numWeight <= 0) {
    throw new Error('Please enter a valid positive weight in kilograms.');
  }
  if (isNaN(numHeight) || numHeight <= 0) {
    throw new Error('Please enter a valid positive height/length in centimeters.');
  }

  // 1. Fetch existing profile
  const profile = await childService.getChildProfile(childRefId);
  if (!profile || !profile.measurements) {
    throw new Error(`Child profile for "${childRefId}" not found.`);
  }

  // Ensure reference in MOCK_CHILD_PROFILES is synchronized
  if (!MOCK_CHILD_PROFILES[profile.child.refId]) {
    MOCK_CHILD_PROFILES[profile.child.refId] = profile;
  }

  const targetIndex = profile.measurements.findIndex(
    (m) => m.measurementId === measurementId || m.id === measurementId
  );

  if (targetIndex === -1) {
    throw new Error(`Measurement "${measurementId}" could not be located in records.`);
  }

  const current = profile.measurements[targetIndex];

  // 2. Snapshot previous values for immutable audit diff
  const previousValues = {
    weightKg: current.weightKg,
    heightCm: current.heightCm,
    method: current.method,
    notes: current.notes || '',
    validationStatus: current.validationStatus || 'VALID',
  };

  const newValues = {
    weightKg: Number(numWeight.toFixed(2)),
    heightCm: Number(numHeight.toFixed(1)),
    method: revisedMethod || current.method,
    notes: revisedNotes !== undefined ? revisedNotes.trim() : (current.notes || ''),
  };

  // 3. Format full reason
  const selectedReasonObj = CORRECTION_REASONS.find((r) => r.id === reasonCategory || r.label === reasonCategory);
  const reasonTitle = selectedReasonObj ? selectedReasonObj.label : reasonCategory;
  const fullReason = reasonDetails && reasonDetails.trim()
    ? `${reasonTitle}: ${reasonDetails.trim()}`
    : reasonTitle;

  // 4. Construct immutable revision record
  const revisionNumber = (current.revisions ? current.revisions.length : 0) + 1;
  const revisionRecord = {
    revisionNumber,
    revisedAt: new Date().toISOString(),
    revisedBy: correctedBy || 'Authorized Anganwadi Worker',
    reason: fullReason,
    reasonCategory: reasonTitle,
    reasonDetails: reasonDetails ? reasonDetails.trim() : '',
    previousValues,
    newValues,
  };

  // 5. Update target measurement
  current.weightKg = newValues.weightKg;
  current.heightCm = newValues.heightCm;
  current.method = newValues.method;
  current.notes = newValues.notes;
  current.isCorrected = true;
  current.lastCorrectedAt = revisionRecord.revisedAt;
  current.lastCorrectedBy = revisionRecord.revisedBy;
  current.revisions = [...(current.revisions || []), revisionRecord];

  // 6. Re-evaluate measurement validation checks with revised values
  const chronological = [...profile.measurements].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const sortedIdx = chronological.findIndex(
    (m) => m.measurementId === current.measurementId || m.id === current.id
  );
  const prevM = sortedIdx > 0 ? chronological[sortedIdx - 1] : null;

  const qualityResult = runMeasurementQualityChecks(
    {
      weightKg: current.weightKg,
      heightCm: current.heightCm,
      method: (current.method || '').toLowerCase().includes('standing') ? 'standing_height' : 'recumbent_length',
      measurementDate: current.date,
    },
    profile.child,
    prevM
  );

  current.validationStatus = qualityResult.status;
  current.validationWarnings = qualityResult.warnings;
  current.workerConfirmed = true;

  // 7. If this is the most recent chronological measurement, update child summary metrics
  const latestMeasurement = chronological[chronological.length - 1];
  if (latestMeasurement.id === current.id || latestMeasurement.measurementId === current.measurementId) {
    profile.child.weightKg = current.weightKg;
    profile.child.heightCm = current.heightCm;
    profile.child.lastMeasurementDate = current.date;
  }

  return {
    success: true,
    measurement: current,
    revision: revisionRecord,
    child: profile.child,
  };
}

export const measurementAuditService = {
  CORRECTION_REASONS,
  computeMeasurementDelta,
  getMeasurementHistory,
  getMeasurementDetail,
  correctMeasurement,
};

export default measurementAuditService;
