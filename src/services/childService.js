/**
 * ============================================================================
 * SUPOSHIT CHILD REGISTRY & REGISTRATION SERVICE (MOCK / API CLIENT LAYER)
 * ============================================================================
 * 
 * Notice: Development service layer providing query, filter, sort, pagination,
 * duplicate detection, and registration over the frontline synthetic demonstration
 * child dataset.
 * 
 * In production, this service delegates to the backend REST API:
 *   GET /api/v1/children?page=1&pageSize=8&search=...&status=...
 *   POST /api/v1/children/register
 */

import { MOCK_CHILDREN, SYNTHETIC_REGISTRY_METADATA } from '../data/mockChildRegistryData.js';
import { MOCK_CENTRES } from '../data/mockCentresData.js';
import { MOCK_CHILD_PROFILES, generateFallbackProfile } from '../data/mockChildProfilesData.js';

// Attach synthetic demo metadata to all initial registered children
const initialSyntheticChildren = MOCK_CHILDREN.map((child) => ({
  ...child,
  isSynthetic: true,
  dataEnvironment: 'synthetic_demo',
  syntheticProvenanceSignature: SYNTHETIC_REGISTRY_METADATA.syntheticProvenanceSignature,
}));

// Shared in-memory mutable registry store for development session
let registeredChildrenStore = [...initialSyntheticChildren];

/**
 * Query children with comprehensive filtering, sorting, and pagination.
 */
export async function getChildren(params = {}) {
  const {
    search = '',
    centre = 'all',
    ageGroup = 'all',
    gender = 'all',
    growthStatus = 'all',
    followUpStatus = 'all',
    sortBy = 'name_asc',
    page = 1,
    pageSize = 8,
  } = params;

  // Simulate network latency (150ms) for realistic loading state
  await new Promise((resolve) => setTimeout(resolve, 150));

  let results = [...registeredChildrenStore];

  // 1. Search Query Filter
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    results = results.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.refId.toLowerCase().includes(q) ||
      (c.motherName && c.motherName.toLowerCase().includes(q))
    );
  }

  // 1b. Centre Filter
  if (centre && centre !== 'all') {
    results = results.filter((c) => c.centreId === centre || c.centreName === centre);
  }

  // 2. Age Group Filter
  if (ageGroup && ageGroup !== 'all') {
    results = results.filter((c) => c.ageGroup === ageGroup);
  }

  // 3. Gender Filter
  if (gender && gender !== 'all') {
    results = results.filter((c) => c.gender.toLowerCase() === gender.toLowerCase());
  }

  // 4. Growth Status Filter
  if (growthStatus && growthStatus !== 'all') {
    results = results.filter((c) => c.growthStatus === growthStatus);
  }

  // 5. Follow-Up Status Filter
  if (followUpStatus && followUpStatus !== 'all') {
    results = results.filter((c) => c.followUpStatus === followUpStatus);
  }

  // 6. Sorting
  results.sort((a, b) => {
    switch (sortBy) {
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'age_asc':
        return a.ageMonths - b.ageMonths;
      case 'age_desc':
        return b.ageMonths - a.ageMonths;
      case 'date_desc':
        return new Date(b.lastMeasurementDate).getTime() - new Date(a.lastMeasurementDate).getTime();
      case 'date_asc':
        return new Date(a.lastMeasurementDate).getTime() - new Date(b.lastMeasurementDate).getTime();
      case 'name_asc':
      default:
        return a.name.localeCompare(b.name);
    }
  });

  const totalFiltered = results.length;
  const safePageSize = Math.max(1, Number(pageSize) || 8);
  const totalPages = Math.max(1, Math.ceil(totalFiltered / safePageSize));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);

  const startIndex = (currentPage - 1) * safePageSize;
  const paginatedData = results.slice(startIndex, startIndex + safePageSize);

  // Registry summary stats
  const stats = {
    totalRegistered: registeredChildrenStore.length,
    filteredCount: totalFiltered,
    samCount: registeredChildrenStore.filter((c) => c.growthStatus === 'sam').length,
    mamCount: registeredChildrenStore.filter((c) => c.growthStatus === 'mam').length,
    normalCount: registeredChildrenStore.filter((c) => c.growthStatus === 'normal').length,
    followUpDueCount: registeredChildrenStore.filter((c) => c.followUpStatus === 'due' || c.followUpStatus === 'high_priority').length,
  };

  return {
    data: paginatedData,
    totalCount: totalFiltered,
    page: currentPage,
    pageSize: safePageSize,
    totalPages,
    stats,
  };
}

/**
 * Get single child profile by ID or reference ID.
 */
export async function getChildById(idOrRef) {
  await new Promise((resolve) => setTimeout(resolve, 100));
  const found = registeredChildrenStore.find((c) => c.id === idOrRef || c.refId === idOrRef);
  if (!found) {
    throw new Error(`Child record not found for: ${idOrRef}`);
  }
  return found;
}

/**
 * Retrieve comprehensive longitudinal child profile by ID or reference ID.
 * Merges the frontline registry record with historical measurements,
 * nutrition records, health observations, and referrals.
 * 
 * Handles newly registered children from Phase 5B with appropriate empty states.
 */
export async function getChildProfile(idOrRef) {
  // Simulate network latency (200ms)
  await new Promise((resolve) => setTimeout(resolve, 200));

  const child = registeredChildrenStore.find((c) => c.id === idOrRef || c.refId === idOrRef);
  if (!child) {
    const err = new Error(`Child profile not found for reference ID: ${idOrRef}`);
    err.code = 'NOT_FOUND';
    throw err;
  }

  // 1. Check if detailed historical profile exists in MOCK_CHILD_PROFILES
  if (MOCK_CHILD_PROFILES[child.refId]) {
    const details = MOCK_CHILD_PROFILES[child.refId];
    return {
      child,
      measurements: details.measurements || [],
      nutrition: details.nutrition || {},
      healthMonitoring: details.healthMonitoring || {},
      referrals: details.referrals || [],
    };
  }

  // 2. Newly registered child (from Phase 5B registration workflow)
  if (child.isNewlyRegistered) {
    const measurements = (child.weightKg && child.heightCm) ? [
      {
        date: child.lastMeasurementDate || child.registrationDate,
        weightKg: child.weightKg,
        heightCm: child.heightCm,
        method: child.measurementMethod === 'recumbent_length' ? 'Recumbent Length' : 'Standing Height',
        recordedBy: child.measurementRecordedBy || 'Anganwadi Worker',
        status: 'Baseline Enrollment',
      }
    ] : [];

    return {
      child,
      measurements,
      nutrition: {
        thrStatus: 'Pending First Distribution Cycle',
        thrLastDate: null,
        dietaryCategory: child.ageMonths < 6 ? 'Exclusive Breastfeeding' : 'Family Foods',
        mealsPerDay: 'Baseline pending',
        dietDiversityScore: 'Not evaluated',
        supplementation: [],
        counselling: [],
      },
      healthMonitoring: {
        growthCategoryAssessment: 'Baseline Registration Recorded',
        assessmentDate: child.registrationDate,
        screeningRecords: [],
        verificationFlags: [],
        observations: [
          'Child enrolled via Poshan Tracker frontline workflow.',
          'Initial health orientation provided to mother.',
        ],
      },
      referrals: [],
    };
  }

  // 3. Fallback for other existing synthetic records
  const fallback = generateFallbackProfile(child);
  return {
    child,
    ...fallback,
  };
}

/**
 * Check if a child record with matching name and parent already exists.
 */
export async function checkDuplicateChild(childName, parentName) {
  await new Promise((resolve) => setTimeout(resolve, 80));
  if (!childName || !parentName) return null;

  const normalizedChild = childName.trim().toLowerCase();
  const normalizedParent = parentName.trim().toLowerCase();

  return registeredChildrenStore.find(
    (c) =>
      c.name.trim().toLowerCase() === normalizedChild &&
      c.motherName.trim().toLowerCase() === normalizedParent
  ) || null;
}

/**
 * Register a new child record into the shared registry.
 * 
 * @param {Object} payload
 * @param {Object} payload.child - Child Information (name, dob, gender, registrationDate, avatar)
 * @param {Object} payload.calculatedAge - Precomputed age fields (ageMonths, ageDisplay, ageGroup)
 * @param {Object} payload.parent - Parent/Guardian Information (parentName, relationship, mobileNumber, alternateMobile)
 * @param {Object} payload.centre - Centre & Address (state, district, block, village, centreId)
 * @param {Object} [payload.measurements] - Initial measurements (weightKg, heightCm, measurementDate, method, recordedBy)
 * @param {Object} payload.consent - Consents
 * @param {Object} [options] - Options: { simulateFailure?: boolean, allowDuplicate?: boolean }
 * @returns {Promise<{ success: boolean, record: Object, refId: string }>}
 */
export async function registerChild(payload, options = {}) {
  // Simulate network latency (400ms) for realistic UX
  await new Promise((resolve) => setTimeout(resolve, 400));

  if (options.simulateFailure) {
    const error = new Error('Network failure: Unable to reach the Poshan Tracker registration gateway. Please check connectivity and retry.');
    error.code = 'NETWORK_ERROR';
    throw error;
  }

  const { child, calculatedAge, parent, centre, measurements } = payload;

  // 1. Duplicate check unless explicitly overridden
  if (!options.allowDuplicate) {
    const existing = await checkDuplicateChild(child.name, parent.parentName);
    if (existing) {
      const error = new Error(`Duplicate Record Detected: A child named "${child.name}" with mother/guardian "${parent.parentName}" is already registered (Ref: ${existing.refId}).`);
      error.code = 'DUPLICATE_RECORD';
      error.existingRecord = existing;
      throw error;
    }
  }

  // 2. Resolve centre metadata
  const centreMeta = MOCK_CENTRES.find((c) => c.id === centre.centreId) || {
    name: 'AWC-04 Rampur',
    code: 'AWC-UP-VAR-04',
  };

  // 3. Generate synthetic Reference ID (e.g. CHD-UP-24-0123)
  const nextNum = 100 + registeredChildrenStore.length + 1;
  const refId = `CHD-UP-24-0${nextNum}`;

  const newRecord = {
    id: `chd-${registeredChildrenStore.length + 1}`,
    refId,
    name: child.name.trim(),
    dob: child.dob,
    ageMonths: calculatedAge.totalMonths ?? 12,
    ageDisplay: calculatedAge.ageDisplay || '1 yr',
    ageGroup: calculatedAge.ageGroup || '1-2_years',
    gender: child.gender,
    motherName: parent.parentName.trim(),
    guardianRelationship: parent.relationship || 'Mother',
    mobileNumber: parent.mobileNumber ? parent.mobileNumber.trim() : '',
    alternateMobile: parent.alternateMobile ? parent.alternateMobile.trim() : '',
    village: centre.village || '',
    centreName: centreMeta.name,
    centreCode: centreMeta.code,
    registrationDate: child.registrationDate || new Date().toISOString().split('T')[0],
    lastMeasurementDate: measurements?.measurementDate || child.registrationDate || new Date().toISOString().split('T')[0],
    growthStatus: 'normal',
    growthStatusLabel: 'Normal',
    growthVariant: 'success',
    followUpStatus: 'up_to_date',
    followUpLabel: 'Up to Date',
    followUpVariant: 'success',
    weightKg: measurements?.weightKg ? Number(measurements.weightKg) : null,
    heightCm: measurements?.heightCm ? Number(measurements.heightCm) : null,
    measurementMethod: measurements?.method || null,
    measurementRecordedBy: measurements?.recordedBy || 'Anganwadi Worker',
    isNewlyRegistered: true,
    synthetic: true,
    isSynthetic: true,
    dataEnvironment: 'synthetic_demo',
    syntheticProvenanceSignature: SYNTHETIC_REGISTRY_METADATA.syntheticProvenanceSignature,
  };

  // Add at the beginning of the registry so it is immediately prominent
  registeredChildrenStore.unshift(newRecord);

  return {
    success: true,
    record: newRecord,
    refId: newRecord.refId,
  };
}

/**
 * Reset mutable store back to initial mock records (useful for test resets).
 */
export function resetRegistryStore() {
  registeredChildrenStore = [...initialSyntheticChildren];
}

export const childService = {
  getChildren,
  getChildById,
  getChildProfile,
  checkDuplicateChild,
  registerChild,
  resetRegistryStore,
};

export default childService;
