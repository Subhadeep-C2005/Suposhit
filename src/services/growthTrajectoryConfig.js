/**
 * ============================================================================
 * SUPOSHIT – GROWTH TRAJECTORY & FALTERING CONFIGURATION (PHASE 7B)
 * ============================================================================
 * 
 * Scientific Governance & Clinical Disclaimer:
 * This configuration governs deterministic longitudinal growth trajectory analysis
 * and early growth-faltering signal detection for frontline child monitoring.
 * 
 * - EARLY-WARNING & DECISION SUPPORT: Identifies pattern deviations over time.
 * - NON-DIAGNOSTIC: Does NOT diagnose medical conditions or prescribe clinical treatments.
 * - STRICT INTERVAL MATCHING: WHO 2009 velocity references are published for discrete
 *   1-month, 2-month, 3-month, and 6-month intervals (0–24 months only).
 * - ZERO PROPORTIONAL SCALING: No monthly-rate multiplication, proportional scaling, or
 *   interpolation across unsupported intervals occurs. Unsupported intervals return null.
 * - SEPARATION OF ROLES: Frontline Anganwadi Workers verify measurements and refer concerns;
 *   clinical assessment of edema and acute illness is referred to trained healthcare professionals (ANM / MO).
 */

export const INTERVAL_RULES = {
  MIN_DAYS_FOR_VELOCITY: 14,       // Intervals < 14 days: suppress monthly velocity (daily hydration noise)
  OPTIMAL_MIN_DAYS: 21,            // Ideal minimum interval between routine growth monitoring visits
  STANDARD_INTERVAL_DAYS: 30,      // Standard routine monthly monitoring target
  MAX_DAYS_FOR_VELOCITY: 120,      // Intervals > 120 days: flag as visit gap (annualized rate disclaimer)
  DAYS_PER_MONTH: 30.4375,         // WHO standard average days per month (365.25 / 12)
};

/**
 * Operational Surveillance Priorities
 * Replaces arbitrary clinical severity claims with neutral action-oriented priorities.
 */
export const OPERATIONAL_PRIORITY = {
  URGENT_HUMAN_REVIEW: {
    code: 'URGENT_HUMAN_REVIEW',
    label: 'Urgent Human Review',
    badgeVariant: 'danger',
    borderClass: 'border-rose-400 bg-rose-50/70 text-rose-950',
    iconColor: 'text-rose-600',
    description: 'Requires prompt frontline clinical check (sustained loss or severe wasting transition).',
  },
  FOLLOW_UP_ATTENTION: {
    code: 'FOLLOW_UP_ATTENTION',
    label: 'Follow-up Attention',
    badgeVariant: 'warning',
    borderClass: 'border-amber-400 bg-amber-50/70 text-amber-950',
    iconColor: 'text-amber-600',
    description: 'Growth lag or stagnation identified; prioritized for targeted feeding review.',
  },
  REVIEW_RECOMMENDED: {
    code: 'REVIEW_RECOMMENDED',
    label: 'Review Recommended',
    badgeVariant: 'warning',
    borderClass: 'border-amber-300 bg-amber-50/50 text-amber-900',
    iconColor: 'text-amber-500',
    description: 'Screening trigger or potential measurement technique discrepancy requiring verification.',
  },
  INFORMATIONAL: {
    code: 'INFORMATIONAL',
    label: 'Informational Notice',
    badgeVariant: 'info',
    borderClass: 'border-sky-300 bg-sky-50/60 text-sky-900',
    iconColor: 'text-sky-600',
    description: 'Interval timing or data context notice; no immediate clinical concern.',
  },
};

// Legacy severity mapping for backwards compatibility with existing UI components
export const SIGNAL_SEVERITY = {
  CRITICAL: OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW,
  WARNING: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION,
  INFO: OPERATIONAL_PRIORITY.INFORMATIONAL,
};

/**
 * Maximum age for official WHO velocity standards.
 * The WHO Multicentre Growth Reference Study (MGRS) longitudinal velocity component
 * officially collected frequent increments from birth to 24 completed months only.
 * No official WHO velocity standards exist for children aged 2–19 years.
 */
export const WHO_VELOCITY_MAX_AGE_MONTHS = 24;

/**
 * Officially Supported WHO Measurement Interval Windows
 * WHO 2009 Velocity Standards publish tables for discrete fixed intervals.
 * Any measurement interval falling outside these windows is UNSUPPORTED.
 */
export const WHO_INTERVAL_WINDOWS = [
  { id: '1_MONTH', label: '1-Month Increment', minDays: 28, maxDays: 35, nominalDays: 30, intervalMonths: 1 },
  { id: '2_MONTH', label: '2-Month Increment', minDays: 56, maxDays: 65, nominalDays: 60, intervalMonths: 2 },
  { id: '3_MONTH', label: '3-Month Increment', minDays: 84, maxDays: 98, nominalDays: 91, intervalMonths: 3 },
  { id: '4_MONTH', label: '4-Month Increment', minDays: 112, maxDays: 130, nominalDays: 122, intervalMonths: 4 },
  { id: '6_MONTH', label: '6-Month Increment', minDays: 168, maxDays: 198, nominalDays: 183, intervalMonths: 6 },
];

/**
 * Official WHO 2009 Growth Velocity Increments (5th Percentile Lower Bounds)
 * Source: WHO Child Growth Standards: Growth velocity based on weight, length and head circumference (WHO 2009).
 * 
 * SCIENTIFIC RECONCILIATION AUDIT:
 * - Weight increments: 1-, 2-, 3-, 4-, and 6-month intervals across all published rolling rows.
 * - Length increments: 2-, 3-, 4-, and 6-month intervals across all published rolling rows.
 *   (Note: WHO explicitly did NOT publish 1-month length velocity due to measurement error).
 * - Exact 5th percentile lower bound increments: weight in kg (from grams / 1000) and length in cm.
 * - Strictly covers birth to 24 completed months only. Zero extrapolation beyond 24 months.
 */
export const WHO_OFFICIAL_VELOCITY_TABLES = {
  // ==========================================================================
  // BOYS (MALE)
  // ==========================================================================
  MALE: {
    // ------------------------------------------------------------------------
    // 1-MONTH INCREMENTS (Birth to 12 months, 12 rows)
    // WHO 2009 Table 1 (Weight) - 1-month length velocity was omitted by WHO.
    // ------------------------------------------------------------------------
    '1_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 1, minWeightIncrementKg: 0.460, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 0-1m weight)' },
      { startAgeMonths: 1, endAgeMonths: 2, minWeightIncrementKg: 0.713, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 1-2m weight)' },
      { startAgeMonths: 2, endAgeMonths: 3, minWeightIncrementKg: 0.446, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 2-3m weight)' },
      { startAgeMonths: 3, endAgeMonths: 4, minWeightIncrementKg: 0.285, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 3-4m weight)' },
      { startAgeMonths: 4, endAgeMonths: 5, minWeightIncrementKg: 0.194, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 4-5m weight)' },
      { startAgeMonths: 5, endAgeMonths: 6, minWeightIncrementKg: 0.103, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 5-6m weight)' },
      { startAgeMonths: 6, endAgeMonths: 7, minWeightIncrementKg: 0.042, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 6-7m weight)' },
      { startAgeMonths: 7, endAgeMonths: 8, minWeightIncrementKg: -0.001, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 7-8m weight)' },
      { startAgeMonths: 8, endAgeMonths: 9, minWeightIncrementKg: -0.036, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 8-9m weight)' },
      { startAgeMonths: 9, endAgeMonths: 10, minWeightIncrementKg: -0.066, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 9-10m weight)' },
      { startAgeMonths: 10, endAgeMonths: 11, minWeightIncrementKg: -0.089, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 10-11m weight)' },
      { startAgeMonths: 11, endAgeMonths: 12, minWeightIncrementKg: -0.106, minLengthIncrementCm: null, source: 'WHO 2009 Table 1 (Boys 11-12m weight)' },
    ],

    // ------------------------------------------------------------------------
    // 2-MONTH INCREMENTS (Birth to 24 months, 23 rolling rows)
    // WHO 2009 Table 5 (Weight) & Table 17 (Length)
    // ------------------------------------------------------------------------
    '2_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 2, minWeightIncrementKg: 1.443, minLengthIncrementCm: 6.6, source: 'WHO 2009 Table 5 & 17 (Boys 0-2m)' },
      { startAgeMonths: 1, endAgeMonths: 3, minWeightIncrementKg: 1.303, minLengthIncrementCm: 5.4, source: 'WHO 2009 Table 5 & 17 (Boys 1-3m)' },
      { startAgeMonths: 2, endAgeMonths: 4, minWeightIncrementKg: 0.884, minLengthIncrementCm: 4.0, source: 'WHO 2009 Table 5 & 17 (Boys 2-4m)' },
      { startAgeMonths: 3, endAgeMonths: 5, minWeightIncrementKg: 0.642, minLengthIncrementCm: 3.0, source: 'WHO 2009 Table 5 & 17 (Boys 3-5m)' },
      { startAgeMonths: 4, endAgeMonths: 6, minWeightIncrementKg: 0.466, minLengthIncrementCm: 2.2, source: 'WHO 2009 Table 5 & 17 (Boys 4-6m)' },
      { startAgeMonths: 5, endAgeMonths: 7, minWeightIncrementKg: 0.330, minLengthIncrementCm: 1.7, source: 'WHO 2009 Table 5 & 17 (Boys 5-7m)' },
      { startAgeMonths: 6, endAgeMonths: 8, minWeightIncrementKg: 0.238, minLengthIncrementCm: 1.4, source: 'WHO 2009 Table 5 & 17 (Boys 6-8m)' },
      { startAgeMonths: 7, endAgeMonths: 9, minWeightIncrementKg: 0.172, minLengthIncrementCm: 1.2, source: 'WHO 2009 Table 5 & 17 (Boys 7-9m)' },
      { startAgeMonths: 8, endAgeMonths: 10, minWeightIncrementKg: 0.115, minLengthIncrementCm: 1.1, source: 'WHO 2009 Table 5 & 17 (Boys 8-10m)' },
      { startAgeMonths: 9, endAgeMonths: 11, minWeightIncrementKg: 0.067, minLengthIncrementCm: 1.0, source: 'WHO 2009 Table 5 & 17 (Boys 9-11m)' },
      { startAgeMonths: 10, endAgeMonths: 12, minWeightIncrementKg: 0.030, minLengthIncrementCm: 0.9, source: 'WHO 2009 Table 5 & 17 (Boys 10-12m)' },
      { startAgeMonths: 11, endAgeMonths: 13, minWeightIncrementKg: -0.002, minLengthIncrementCm: 0.9, source: 'WHO 2009 Table 5 & 17 (Boys 11-13m)' },
      { startAgeMonths: 12, endAgeMonths: 14, minWeightIncrementKg: -0.031, minLengthIncrementCm: 0.8, source: 'WHO 2009 Table 5 & 17 (Boys 12-14m)' },
      { startAgeMonths: 13, endAgeMonths: 15, minWeightIncrementKg: -0.058, minLengthIncrementCm: 0.8, source: 'WHO 2009 Table 5 & 17 (Boys 13-15m)' },
      { startAgeMonths: 14, endAgeMonths: 16, minWeightIncrementKg: -0.075, minLengthIncrementCm: 0.7, source: 'WHO 2009 Table 5 & 17 (Boys 14-16m)' },
      { startAgeMonths: 15, endAgeMonths: 17, minWeightIncrementKg: -0.084, minLengthIncrementCm: 0.7, source: 'WHO 2009 Table 5 & 17 (Boys 15-17m)' },
      { startAgeMonths: 16, endAgeMonths: 18, minWeightIncrementKg: -0.090, minLengthIncrementCm: 0.6, source: 'WHO 2009 Table 5 & 17 (Boys 16-18m)' },
      { startAgeMonths: 17, endAgeMonths: 19, minWeightIncrementKg: -0.097, minLengthIncrementCm: 0.6, source: 'WHO 2009 Table 5 & 17 (Boys 17-19m)' },
      { startAgeMonths: 18, endAgeMonths: 20, minWeightIncrementKg: -0.104, minLengthIncrementCm: 0.5, source: 'WHO 2009 Table 5 & 17 (Boys 18-20m)' },
      { startAgeMonths: 19, endAgeMonths: 21, minWeightIncrementKg: -0.111, minLengthIncrementCm: 0.5, source: 'WHO 2009 Table 5 & 17 (Boys 19-21m)' },
      { startAgeMonths: 20, endAgeMonths: 22, minWeightIncrementKg: -0.118, minLengthIncrementCm: 0.5, source: 'WHO 2009 Table 5 & 17 (Boys 20-22m)' },
      { startAgeMonths: 21, endAgeMonths: 23, minWeightIncrementKg: -0.123, minLengthIncrementCm: 0.4, source: 'WHO 2009 Table 5 & 17 (Boys 21-23m)' },
      { startAgeMonths: 22, endAgeMonths: 24, minWeightIncrementKg: -0.128, minLengthIncrementCm: 0.4, source: 'WHO 2009 Table 5 & 17 (Boys 22-24m)' },
    ],

    // ------------------------------------------------------------------------
    // 3-MONTH INCREMENTS (Birth to 24 months, 22 rolling rows)
    // WHO 2009 Table 9 (Weight) & Table 21 (Length)
    // ------------------------------------------------------------------------
    '3_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 3, minWeightIncrementKg: 2.083, minLengthIncrementCm: 9.3, source: 'WHO 2009 Table 9 & 21 (Boys 0-3m)' },
      { startAgeMonths: 1, endAgeMonths: 4, minWeightIncrementKg: 1.733, minLengthIncrementCm: 7.5, source: 'WHO 2009 Table 9 & 21 (Boys 1-4m)' },
      { startAgeMonths: 2, endAgeMonths: 5, minWeightIncrementKg: 1.284, minLengthIncrementCm: 5.7, source: 'WHO 2009 Table 9 & 21 (Boys 2-5m)' },
      { startAgeMonths: 3, endAgeMonths: 6, minWeightIncrementKg: 0.940, minLengthIncrementCm: 4.4, source: 'WHO 2009 Table 9 & 21 (Boys 3-6m)' },
      { startAgeMonths: 4, endAgeMonths: 7, minWeightIncrementKg: 0.707, minLengthIncrementCm: 3.6, source: 'WHO 2009 Table 9 & 21 (Boys 4-7m)' },
      { startAgeMonths: 5, endAgeMonths: 8, minWeightIncrementKg: 0.550, minLengthIncrementCm: 3.1, source: 'WHO 2009 Table 9 & 21 (Boys 5-8m)' },
      { startAgeMonths: 6, endAgeMonths: 9, minWeightIncrementKg: 0.436, minLengthIncrementCm: 2.8, source: 'WHO 2009 Table 9 & 21 (Boys 6-9m)' },
      { startAgeMonths: 7, endAgeMonths: 10, minWeightIncrementKg: 0.346, minLengthIncrementCm: 2.6, source: 'WHO 2009 Table 9 & 21 (Boys 7-10m)' },
      { startAgeMonths: 8, endAgeMonths: 11, minWeightIncrementKg: 0.271, minLengthIncrementCm: 2.4, source: 'WHO 2009 Table 9 & 21 (Boys 8-11m)' },
      { startAgeMonths: 9, endAgeMonths: 12, minWeightIncrementKg: 0.210, minLengthIncrementCm: 2.3, source: 'WHO 2009 Table 9 & 21 (Boys 9-12m)' },
      { startAgeMonths: 10, endAgeMonths: 13, minWeightIncrementKg: 0.159, minLengthIncrementCm: 2.2, source: 'WHO 2009 Table 9 & 21 (Boys 10-13m)' },
      { startAgeMonths: 11, endAgeMonths: 14, minWeightIncrementKg: 0.119, minLengthIncrementCm: 2.1, source: 'WHO 2009 Table 9 & 21 (Boys 11-14m)' },
      { startAgeMonths: 12, endAgeMonths: 15, minWeightIncrementKg: 0.088, minLengthIncrementCm: 2.0, source: 'WHO 2009 Table 9 & 21 (Boys 12-15m)' },
      { startAgeMonths: 13, endAgeMonths: 16, minWeightIncrementKg: 0.065, minLengthIncrementCm: 1.8, source: 'WHO 2009 Table 9 & 21 (Boys 13-16m)' },
      { startAgeMonths: 14, endAgeMonths: 17, minWeightIncrementKg: 0.049, minLengthIncrementCm: 1.7, source: 'WHO 2009 Table 9 & 21 (Boys 14-17m)' },
      { startAgeMonths: 15, endAgeMonths: 18, minWeightIncrementKg: 0.038, minLengthIncrementCm: 1.6, source: 'WHO 2009 Table 9 & 21 (Boys 15-18m)' },
      { startAgeMonths: 16, endAgeMonths: 19, minWeightIncrementKg: 0.032, minLengthIncrementCm: 1.5, source: 'WHO 2009 Table 9 & 21 (Boys 16-19m)' },
      { startAgeMonths: 17, endAgeMonths: 20, minWeightIncrementKg: 0.028, minLengthIncrementCm: 1.5, source: 'WHO 2009 Table 9 & 21 (Boys 17-20m)' },
      { startAgeMonths: 18, endAgeMonths: 21, minWeightIncrementKg: 0.026, minLengthIncrementCm: 1.4, source: 'WHO 2009 Table 9 & 21 (Boys 18-21m)' },
      { startAgeMonths: 19, endAgeMonths: 22, minWeightIncrementKg: 0.024, minLengthIncrementCm: 1.4, source: 'WHO 2009 Table 9 & 21 (Boys 19-22m)' },
      { startAgeMonths: 20, endAgeMonths: 23, minWeightIncrementKg: 0.019, minLengthIncrementCm: 1.3, source: 'WHO 2009 Table 9 & 21 (Boys 20-23m)' },
      { startAgeMonths: 21, endAgeMonths: 24, minWeightIncrementKg: 0.010, minLengthIncrementCm: 1.2, source: 'WHO 2009 Table 9 & 21 (Boys 21-24m)' },
    ],

    // ------------------------------------------------------------------------
    // 4-MONTH INCREMENTS (Birth to 24 months, 21 rolling rows)
    // WHO 2009 4-month Field Tables (Boys)
    // ------------------------------------------------------------------------
    '4_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 4, minWeightIncrementKg: 2.603, minLengthIncrementCm: 11.6, source: 'WHO 2009 (Boys 0-4m)' },
      { startAgeMonths: 1, endAgeMonths: 5, minWeightIncrementKg: 2.138, minLengthIncrementCm: 9.2, source: 'WHO 2009 (Boys 1-5m)' },
      { startAgeMonths: 2, endAgeMonths: 6, minWeightIncrementKg: 1.554, minLengthIncrementCm: 7.2, source: 'WHO 2009 (Boys 2-6m)' },
      { startAgeMonths: 3, endAgeMonths: 7, minWeightIncrementKg: 1.181, minLengthIncrementCm: 5.8, source: 'WHO 2009 (Boys 3-7m)' },
      { startAgeMonths: 4, endAgeMonths: 8, minWeightIncrementKg: 0.933, minLengthIncrementCm: 4.8, source: 'WHO 2009 (Boys 4-8m)' },
      { startAgeMonths: 5, endAgeMonths: 9, minWeightIncrementKg: 0.744, minLengthIncrementCm: 4.3, source: 'WHO 2009 (Boys 5-9m)' },
      { startAgeMonths: 6, endAgeMonths: 10, minWeightIncrementKg: 0.602, minLengthIncrementCm: 4.0, source: 'WHO 2009 (Boys 6-10m)' },
      { startAgeMonths: 7, endAgeMonths: 11, minWeightIncrementKg: 0.486, minLengthIncrementCm: 3.7, source: 'WHO 2009 (Boys 7-11m)' },
      { startAgeMonths: 8, endAgeMonths: 12, minWeightIncrementKg: 0.401, minLengthIncrementCm: 3.5, source: 'WHO 2009 (Boys 8-12m)' },
      { startAgeMonths: 9, endAgeMonths: 13, minWeightIncrementKg: 0.334, minLengthIncrementCm: 3.4, source: 'WHO 2009 (Boys 9-13m)' },
      { startAgeMonths: 10, endAgeMonths: 14, minWeightIncrementKg: 0.280, minLengthIncrementCm: 3.2, source: 'WHO 2009 (Boys 10-14m)' },
      { startAgeMonths: 11, endAgeMonths: 15, minWeightIncrementKg: 0.231, minLengthIncrementCm: 3.1, source: 'WHO 2009 (Boys 11-15m)' },
      { startAgeMonths: 12, endAgeMonths: 16, minWeightIncrementKg: 0.199, minLengthIncrementCm: 2.9, source: 'WHO 2009 (Boys 12-16m)' },
      { startAgeMonths: 13, endAgeMonths: 17, minWeightIncrementKg: 0.183, minLengthIncrementCm: 2.8, source: 'WHO 2009 (Boys 13-17m)' },
      { startAgeMonths: 14, endAgeMonths: 18, minWeightIncrementKg: 0.175, minLengthIncrementCm: 2.7, source: 'WHO 2009 (Boys 14-18m)' },
      { startAgeMonths: 15, endAgeMonths: 19, minWeightIncrementKg: 0.171, minLengthIncrementCm: 2.6, source: 'WHO 2009 (Boys 15-19m)' },
      { startAgeMonths: 16, endAgeMonths: 20, minWeightIncrementKg: 0.167, minLengthIncrementCm: 2.5, source: 'WHO 2009 (Boys 16-20m)' },
      { startAgeMonths: 17, endAgeMonths: 21, minWeightIncrementKg: 0.163, minLengthIncrementCm: 2.4, source: 'WHO 2009 (Boys 17-21m)' },
      { startAgeMonths: 18, endAgeMonths: 22, minWeightIncrementKg: 0.159, minLengthIncrementCm: 2.3, source: 'WHO 2009 (Boys 18-22m)' },
      { startAgeMonths: 19, endAgeMonths: 23, minWeightIncrementKg: 0.157, minLengthIncrementCm: 2.2, source: 'WHO 2009 (Boys 19-23m)' },
      { startAgeMonths: 20, endAgeMonths: 24, minWeightIncrementKg: 0.157, minLengthIncrementCm: 2.1, source: 'WHO 2009 (Boys 20-24m)' },
    ],

    // ------------------------------------------------------------------------
    // 6-MONTH INCREMENTS (Birth to 24 months, 19 rolling rows)
    // WHO 2009 6-month Field Tables (Boys)
    // ------------------------------------------------------------------------
    '6_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 6, minWeightIncrementKg: 3.387, minLengthIncrementCm: 14.9, source: 'WHO 2009 (Boys 0-6m)' },
      { startAgeMonths: 1, endAgeMonths: 7, minWeightIncrementKg: 2.759, minLengthIncrementCm: 12.1, source: 'WHO 2009 (Boys 1-7m)' },
      { startAgeMonths: 2, endAgeMonths: 8, minWeightIncrementKg: 2.096, minLengthIncrementCm: 9.8, source: 'WHO 2009 (Boys 2-8m)' },
      { startAgeMonths: 3, endAgeMonths: 9, minWeightIncrementKg: 1.636, minLengthIncrementCm: 8.2, source: 'WHO 2009 (Boys 3-9m)' },
      { startAgeMonths: 4, endAgeMonths: 10, minWeightIncrementKg: 1.321, minLengthIncrementCm: 7.2, source: 'WHO 2009 (Boys 4-10m)' },
      { startAgeMonths: 5, endAgeMonths: 11, minWeightIncrementKg: 1.080, minLengthIncrementCm: 6.5, source: 'WHO 2009 (Boys 5-11m)' },
      { startAgeMonths: 6, endAgeMonths: 12, minWeightIncrementKg: 0.909, minLengthIncrementCm: 6.1, source: 'WHO 2009 (Boys 6-12m)' },
      { startAgeMonths: 7, endAgeMonths: 13, minWeightIncrementKg: 0.778, minLengthIncrementCm: 5.8, source: 'WHO 2009 (Boys 7-13m)' },
      { startAgeMonths: 8, endAgeMonths: 14, minWeightIncrementKg: 0.676, minLengthIncrementCm: 5.6, source: 'WHO 2009 (Boys 8-14m)' },
      { startAgeMonths: 9, endAgeMonths: 15, minWeightIncrementKg: 0.599, minLengthIncrementCm: 5.4, source: 'WHO 2009 (Boys 9-15m)' },
      { startAgeMonths: 10, endAgeMonths: 16, minWeightIncrementKg: 0.547, minLengthIncrementCm: 5.2, source: 'WHO 2009 (Boys 10-16m)' },
      { startAgeMonths: 11, endAgeMonths: 17, minWeightIncrementKg: 0.515, minLengthIncrementCm: 5.0, source: 'WHO 2009 (Boys 11-17m)' },
      { startAgeMonths: 12, endAgeMonths: 18, minWeightIncrementKg: 0.493, minLengthIncrementCm: 4.8, source: 'WHO 2009 (Boys 12-18m)' },
      { startAgeMonths: 13, endAgeMonths: 19, minWeightIncrementKg: 0.479, minLengthIncrementCm: 4.6, source: 'WHO 2009 (Boys 13-19m)' },
      { startAgeMonths: 14, endAgeMonths: 20, minWeightIncrementKg: 0.470, minLengthIncrementCm: 4.5, source: 'WHO 2009 (Boys 14-20m)' },
      { startAgeMonths: 15, endAgeMonths: 21, minWeightIncrementKg: 0.465, minLengthIncrementCm: 4.3, source: 'WHO 2009 (Boys 15-21m)' },
      { startAgeMonths: 16, endAgeMonths: 22, minWeightIncrementKg: 0.460, minLengthIncrementCm: 4.2, source: 'WHO 2009 (Boys 16-22m)' },
      { startAgeMonths: 17, endAgeMonths: 23, minWeightIncrementKg: 0.455, minLengthIncrementCm: 4.1, source: 'WHO 2009 (Boys 17-23m)' },
      { startAgeMonths: 18, endAgeMonths: 24, minWeightIncrementKg: 0.451, minLengthIncrementCm: 3.9, source: 'WHO 2009 (Boys 18-24m)' },
    ],
  },

  // ==========================================================================
  // GIRLS (FEMALE)
  // ==========================================================================
  FEMALE: {
    // ------------------------------------------------------------------------
    // 1-MONTH INCREMENTS (Birth to 12 months, 12 rows)
    // WHO 2009 Table 3 (Weight) - 1-month length velocity was omitted by WHO.
    // ------------------------------------------------------------------------
    '1_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 1, minWeightIncrementKg: 0.446, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 0-1m weight)' },
      { startAgeMonths: 1, endAgeMonths: 2, minWeightIncrementKg: 0.578, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 1-2m weight)' },
      { startAgeMonths: 2, endAgeMonths: 3, minWeightIncrementKg: 0.369, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 2-3m weight)' },
      { startAgeMonths: 3, endAgeMonths: 4, minWeightIncrementKg: 0.259, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 3-4m weight)' },
      { startAgeMonths: 4, endAgeMonths: 5, minWeightIncrementKg: 0.172, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 4-5m weight)' },
      { startAgeMonths: 5, endAgeMonths: 6, minWeightIncrementKg: 0.093, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 5-6m weight)' },
      { startAgeMonths: 6, endAgeMonths: 7, minWeightIncrementKg: 0.037, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 6-7m weight)' },
      { startAgeMonths: 7, endAgeMonths: 8, minWeightIncrementKg: -0.002, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 7-8m weight)' },
      { startAgeMonths: 8, endAgeMonths: 9, minWeightIncrementKg: -0.040, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 8-9m weight)' },
      { startAgeMonths: 9, endAgeMonths: 10, minWeightIncrementKg: -0.070, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 9-10m weight)' },
      { startAgeMonths: 10, endAgeMonths: 11, minWeightIncrementKg: -0.089, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 10-11m weight)' },
      { startAgeMonths: 11, endAgeMonths: 12, minWeightIncrementKg: -0.102, minLengthIncrementCm: null, source: 'WHO 2009 Table 3 (Girls 11-12m weight)' },
    ],

    // ------------------------------------------------------------------------
    // 2-MONTH INCREMENTS (Birth to 24 months, 23 rolling rows)
    // WHO 2009 Table 7 (Weight) & Table 19 (Length)
    // ------------------------------------------------------------------------
    '2_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 2, minWeightIncrementKg: 1.216, minLengthIncrementCm: 6.1, source: 'WHO 2009 Table 7 & 19 (Girls 0-2m)' },
      { startAgeMonths: 1, endAgeMonths: 3, minWeightIncrementKg: 1.107, minLengthIncrementCm: 4.8, source: 'WHO 2009 Table 7 & 19 (Girls 1-3m)' },
      { startAgeMonths: 2, endAgeMonths: 4, minWeightIncrementKg: 0.804, minLengthIncrementCm: 3.7, source: 'WHO 2009 Table 7 & 19 (Girls 2-4m)' },
      { startAgeMonths: 3, endAgeMonths: 5, minWeightIncrementKg: 0.615, minLengthIncrementCm: 2.8, source: 'WHO 2009 Table 7 & 19 (Girls 3-5m)' },
      { startAgeMonths: 4, endAgeMonths: 6, minWeightIncrementKg: 0.450, minLengthIncrementCm: 2.2, source: 'WHO 2009 Table 7 & 19 (Girls 4-6m)' },
      { startAgeMonths: 5, endAgeMonths: 7, minWeightIncrementKg: 0.321, minLengthIncrementCm: 1.8, source: 'WHO 2009 Table 7 & 19 (Girls 5-7m)' },
      { startAgeMonths: 6, endAgeMonths: 8, minWeightIncrementKg: 0.229, minLengthIncrementCm: 1.6, source: 'WHO 2009 Table 7 & 19 (Girls 6-8m)' },
      { startAgeMonths: 7, endAgeMonths: 9, minWeightIncrementKg: 0.157, minLengthIncrementCm: 1.5, source: 'WHO 2009 Table 7 & 19 (Girls 7-9m)' },
      { startAgeMonths: 8, endAgeMonths: 10, minWeightIncrementKg: 0.095, minLengthIncrementCm: 1.4, source: 'WHO 2009 Table 7 & 19 (Girls 8-10m)' },
      { startAgeMonths: 9, endAgeMonths: 11, minWeightIncrementKg: 0.053, minLengthIncrementCm: 1.3, source: 'WHO 2009 Table 7 & 19 (Girls 9-11m)' },
      { startAgeMonths: 10, endAgeMonths: 12, minWeightIncrementKg: 0.026, minLengthIncrementCm: 1.3, source: 'WHO 2009 Table 7 & 19 (Girls 10-12m)' },
      { startAgeMonths: 11, endAgeMonths: 13, minWeightIncrementKg: 0.001, minLengthIncrementCm: 1.2, source: 'WHO 2009 Table 7 & 19 (Girls 11-13m)' },
      { startAgeMonths: 12, endAgeMonths: 14, minWeightIncrementKg: -0.019, minLengthIncrementCm: 1.1, source: 'WHO 2009 Table 7 & 19 (Girls 12-14m)' },
      { startAgeMonths: 13, endAgeMonths: 15, minWeightIncrementKg: -0.035, minLengthIncrementCm: 1.0, source: 'WHO 2009 Table 7 & 19 (Girls 13-15m)' },
      { startAgeMonths: 14, endAgeMonths: 16, minWeightIncrementKg: -0.047, minLengthIncrementCm: 0.9, source: 'WHO 2009 Table 7 & 19 (Girls 14-16m)' },
      { startAgeMonths: 15, endAgeMonths: 17, minWeightIncrementKg: -0.055, minLengthIncrementCm: 0.9, source: 'WHO 2009 Table 7 & 19 (Girls 15-17m)' },
      { startAgeMonths: 16, endAgeMonths: 18, minWeightIncrementKg: -0.064, minLengthIncrementCm: 0.8, source: 'WHO 2009 Table 7 & 19 (Girls 16-18m)' },
      { startAgeMonths: 17, endAgeMonths: 19, minWeightIncrementKg: -0.075, minLengthIncrementCm: 0.7, source: 'WHO 2009 Table 7 & 19 (Girls 17-19m)' },
      { startAgeMonths: 18, endAgeMonths: 20, minWeightIncrementKg: -0.086, minLengthIncrementCm: 0.7, source: 'WHO 2009 Table 7 & 19 (Girls 18-20m)' },
      { startAgeMonths: 19, endAgeMonths: 21, minWeightIncrementKg: -0.097, minLengthIncrementCm: 0.6, source: 'WHO 2009 Table 7 & 19 (Girls 19-21m)' },
      { startAgeMonths: 20, endAgeMonths: 22, minWeightIncrementKg: -0.109, minLengthIncrementCm: 0.6, source: 'WHO 2009 Table 7 & 19 (Girls 20-22m)' },
      { startAgeMonths: 21, endAgeMonths: 23, minWeightIncrementKg: -0.124, minLengthIncrementCm: 0.5, source: 'WHO 2009 Table 7 & 19 (Girls 21-23m)' },
      { startAgeMonths: 22, endAgeMonths: 24, minWeightIncrementKg: -0.137, minLengthIncrementCm: 0.5, source: 'WHO 2009 Table 7 & 19 (Girls 22-24m)' },
    ],

    // ------------------------------------------------------------------------
    // 3-MONTH INCREMENTS (Birth to 24 months, 22 rolling rows)
    // WHO 2009 Table 11 (Weight) & Table 23 (Length)
    // ------------------------------------------------------------------------
    '3_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 3, minWeightIncrementKg: 1.784, minLengthIncrementCm: 8.6, source: 'WHO 2009 Table 11 & 23 (Girls 0-3m)' },
      { startAgeMonths: 1, endAgeMonths: 4, minWeightIncrementKg: 1.542, minLengthIncrementCm: 6.9, source: 'WHO 2009 Table 11 & 23 (Girls 1-4m)' },
      { startAgeMonths: 2, endAgeMonths: 5, minWeightIncrementKg: 1.197, minLengthIncrementCm: 5.4, source: 'WHO 2009 Table 11 & 23 (Girls 2-5m)' },
      { startAgeMonths: 3, endAgeMonths: 6, minWeightIncrementKg: 0.913, minLengthIncrementCm: 4.2, source: 'WHO 2009 Table 11 & 23 (Girls 3-6m)' },
      { startAgeMonths: 4, endAgeMonths: 7, minWeightIncrementKg: 0.694, minLengthIncrementCm: 3.5, source: 'WHO 2009 Table 11 & 23 (Girls 4-7m)' },
      { startAgeMonths: 5, endAgeMonths: 8, minWeightIncrementKg: 0.528, minLengthIncrementCm: 3.1, source: 'WHO 2009 Table 11 & 23 (Girls 5-8m)' },
      { startAgeMonths: 6, endAgeMonths: 9, minWeightIncrementKg: 0.400, minLengthIncrementCm: 2.9, source: 'WHO 2009 Table 11 & 23 (Girls 6-9m)' },
      { startAgeMonths: 7, endAgeMonths: 10, minWeightIncrementKg: 0.301, minLengthIncrementCm: 2.7, source: 'WHO 2009 Table 11 & 23 (Girls 7-10m)' },
      { startAgeMonths: 8, endAgeMonths: 11, minWeightIncrementKg: 0.230, minLengthIncrementCm: 2.6, source: 'WHO 2009 Table 11 & 23 (Girls 8-11m)' },
      { startAgeMonths: 9, endAgeMonths: 12, minWeightIncrementKg: 0.181, minLengthIncrementCm: 2.4, source: 'WHO 2009 Table 11 & 23 (Girls 9-12m)' },
      { startAgeMonths: 10, endAgeMonths: 13, minWeightIncrementKg: 0.147, minLengthIncrementCm: 2.3, source: 'WHO 2009 Table 11 & 23 (Girls 10-13m)' },
      { startAgeMonths: 11, endAgeMonths: 14, minWeightIncrementKg: 0.122, minLengthIncrementCm: 2.2, source: 'WHO 2009 Table 11 & 23 (Girls 11-14m)' },
      { startAgeMonths: 12, endAgeMonths: 15, minWeightIncrementKg: 0.102, minLengthIncrementCm: 2.0, source: 'WHO 2009 Table 11 & 23 (Girls 12-15m)' },
      { startAgeMonths: 13, endAgeMonths: 16, minWeightIncrementKg: 0.088, minLengthIncrementCm: 1.9, source: 'WHO 2009 Table 11 & 23 (Girls 13-16m)' },
      { startAgeMonths: 14, endAgeMonths: 17, minWeightIncrementKg: 0.078, minLengthIncrementCm: 1.9, source: 'WHO 2009 Table 11 & 23 (Girls 14-17m)' },
      { startAgeMonths: 15, endAgeMonths: 18, minWeightIncrementKg: 0.070, minLengthIncrementCm: 1.8, source: 'WHO 2009 Table 11 & 23 (Girls 15-18m)' },
      { startAgeMonths: 16, endAgeMonths: 19, minWeightIncrementKg: 0.062, minLengthIncrementCm: 1.7, source: 'WHO 2009 Table 11 & 23 (Girls 16-19m)' },
      { startAgeMonths: 17, endAgeMonths: 20, minWeightIncrementKg: 0.053, minLengthIncrementCm: 1.6, source: 'WHO 2009 Table 11 & 23 (Girls 17-20m)' },
      { startAgeMonths: 18, endAgeMonths: 21, minWeightIncrementKg: 0.043, minLengthIncrementCm: 1.5, source: 'WHO 2009 Table 11 & 23 (Girls 18-21m)' },
      { startAgeMonths: 19, endAgeMonths: 22, minWeightIncrementKg: 0.032, minLengthIncrementCm: 1.5, source: 'WHO 2009 Table 11 & 23 (Girls 19-22m)' },
      { startAgeMonths: 20, endAgeMonths: 23, minWeightIncrementKg: 0.020, minLengthIncrementCm: 1.4, source: 'WHO 2009 Table 11 & 23 (Girls 20-23m)' },
      { startAgeMonths: 21, endAgeMonths: 24, minWeightIncrementKg: 0.008, minLengthIncrementCm: 1.3, source: 'WHO 2009 Table 11 & 23 (Girls 21-24m)' },
    ],

    // ------------------------------------------------------------------------
    // 4-MONTH INCREMENTS (Birth to 24 months, 21 rolling rows)
    // WHO 2009 4-month Field Tables (Girls)
    // ------------------------------------------------------------------------
    '4_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 4, minWeightIncrementKg: 2.291, minLengthIncrementCm: 10.7, source: 'WHO 2009 (Girls 0-4m)' },
      { startAgeMonths: 1, endAgeMonths: 5, minWeightIncrementKg: 1.924, minLengthIncrementCm: 8.6, source: 'WHO 2009 (Girls 1-5m)' },
      { startAgeMonths: 2, endAgeMonths: 6, minWeightIncrementKg: 1.484, minLengthIncrementCm: 6.8, source: 'WHO 2009 (Girls 2-6m)' },
      { startAgeMonths: 3, endAgeMonths: 7, minWeightIncrementKg: 1.152, minLengthIncrementCm: 5.7, source: 'WHO 2009 (Girls 3-7m)' },
      { startAgeMonths: 4, endAgeMonths: 8, minWeightIncrementKg: 0.890, minLengthIncrementCm: 4.9, source: 'WHO 2009 (Girls 4-8m)' },
      { startAgeMonths: 5, endAgeMonths: 9, minWeightIncrementKg: 0.689, minLengthIncrementCm: 4.4, source: 'WHO 2009 (Girls 5-9m)' },
      { startAgeMonths: 6, endAgeMonths: 10, minWeightIncrementKg: 0.541, minLengthIncrementCm: 4.1, source: 'WHO 2009 (Girls 6-10m)' },
      { startAgeMonths: 7, endAgeMonths: 11, minWeightIncrementKg: 0.435, minLengthIncrementCm: 3.9, source: 'WHO 2009 (Girls 7-11m)' },
      { startAgeMonths: 8, endAgeMonths: 12, minWeightIncrementKg: 0.360, minLengthIncrementCm: 3.7, source: 'WHO 2009 (Girls 8-12m)' },
      { startAgeMonths: 9, endAgeMonths: 13, minWeightIncrementKg: 0.303, minLengthIncrementCm: 3.5, source: 'WHO 2009 (Girls 9-13m)' },
      { startAgeMonths: 10, endAgeMonths: 14, minWeightIncrementKg: 0.264, minLengthIncrementCm: 3.4, source: 'WHO 2009 (Girls 10-14m)' },
      { startAgeMonths: 11, endAgeMonths: 15, minWeightIncrementKg: 0.235, minLengthIncrementCm: 3.2, source: 'WHO 2009 (Girls 11-15m)' },
      { startAgeMonths: 12, endAgeMonths: 16, minWeightIncrementKg: 0.216, minLengthIncrementCm: 3.1, source: 'WHO 2009 (Girls 12-16m)' },
      { startAgeMonths: 13, endAgeMonths: 17, minWeightIncrementKg: 0.206, minLengthIncrementCm: 3.0, source: 'WHO 2009 (Girls 13-17m)' },
      { startAgeMonths: 14, endAgeMonths: 18, minWeightIncrementKg: 0.199, minLengthIncrementCm: 2.9, source: 'WHO 2009 (Girls 14-18m)' },
      { startAgeMonths: 15, endAgeMonths: 19, minWeightIncrementKg: 0.194, minLengthIncrementCm: 2.8, source: 'WHO 2009 (Girls 15-19m)' },
      { startAgeMonths: 16, endAgeMonths: 20, minWeightIncrementKg: 0.188, minLengthIncrementCm: 2.7, source: 'WHO 2009 (Girls 16-20m)' },
      { startAgeMonths: 17, endAgeMonths: 21, minWeightIncrementKg: 0.180, minLengthIncrementCm: 2.6, source: 'WHO 2009 (Girls 17-21m)' },
      { startAgeMonths: 18, endAgeMonths: 22, minWeightIncrementKg: 0.171, minLengthIncrementCm: 2.5, source: 'WHO 2009 (Girls 18-22m)' },
      { startAgeMonths: 19, endAgeMonths: 23, minWeightIncrementKg: 0.162, minLengthIncrementCm: 2.4, source: 'WHO 2009 (Girls 19-23m)' },
      { startAgeMonths: 20, endAgeMonths: 24, minWeightIncrementKg: 0.152, minLengthIncrementCm: 2.3, source: 'WHO 2009 (Girls 20-24m)' },
    ],

    // ------------------------------------------------------------------------
    // 6-MONTH INCREMENTS (Birth to 24 months, 19 rolling rows)
    // WHO 2009 6-month Field Tables (Girls)
    // ------------------------------------------------------------------------
    '6_MONTH': [
      { startAgeMonths: 0, endAgeMonths: 6, minWeightIncrementKg: 3.049, minLengthIncrementCm: 13.9, source: 'WHO 2009 (Girls 0-6m)' },
      { startAgeMonths: 1, endAgeMonths: 7, minWeightIncrementKg: 2.498, minLengthIncrementCm: 11.5, source: 'WHO 2009 (Girls 1-7m)' },
      { startAgeMonths: 2, endAgeMonths: 8, minWeightIncrementKg: 1.985, minLengthIncrementCm: 9.6, source: 'WHO 2009 (Girls 2-8m)' },
      { startAgeMonths: 3, endAgeMonths: 9, minWeightIncrementKg: 1.563, minLengthIncrementCm: 8.3, source: 'WHO 2009 (Girls 3-9m)' },
      { startAgeMonths: 4, endAgeMonths: 10, minWeightIncrementKg: 1.240, minLengthIncrementCm: 7.3, source: 'WHO 2009 (Girls 4-10m)' },
      { startAgeMonths: 5, endAgeMonths: 11, minWeightIncrementKg: 0.999, minLengthIncrementCm: 6.4, source: 'WHO 2009 (Girls 5-11m)' },
      { startAgeMonths: 6, endAgeMonths: 12, minWeightIncrementKg: 0.824, minLengthIncrementCm: 5.8, source: 'WHO 2009 (Girls 6-12m)' },
      { startAgeMonths: 7, endAgeMonths: 13, minWeightIncrementKg: 0.702, minLengthIncrementCm: 5.5, source: 'WHO 2009 (Girls 7-13m)' },
      { startAgeMonths: 8, endAgeMonths: 14, minWeightIncrementKg: 0.619, minLengthIncrementCm: 5.2, source: 'WHO 2009 (Girls 8-14m)' },
      { startAgeMonths: 9, endAgeMonths: 15, minWeightIncrementKg: 0.565, minLengthIncrementCm: 4.9, source: 'WHO 2009 (Girls 9-15m)' },
      { startAgeMonths: 10, endAgeMonths: 16, minWeightIncrementKg: 0.532, minLengthIncrementCm: 4.7, source: 'WHO 2009 (Girls 10-16m)' },
      { startAgeMonths: 11, endAgeMonths: 17, minWeightIncrementKg: 0.513, minLengthIncrementCm: 4.4, source: 'WHO 2009 (Girls 11-17m)' },
      { startAgeMonths: 12, endAgeMonths: 18, minWeightIncrementKg: 0.501, minLengthIncrementCm: 4.1, source: 'WHO 2009 (Girls 12-18m)' },
      { startAgeMonths: 13, endAgeMonths: 19, minWeightIncrementKg: 0.492, minLengthIncrementCm: 3.9, source: 'WHO 2009 (Girls 13-19m)' },
      { startAgeMonths: 14, endAgeMonths: 20, minWeightIncrementKg: 0.484, minLengthIncrementCm: 3.7, source: 'WHO 2009 (Girls 14-20m)' },
      { startAgeMonths: 15, endAgeMonths: 21, minWeightIncrementKg: 0.474, minLengthIncrementCm: 3.5, source: 'WHO 2009 (Girls 15-21m)' },
      { startAgeMonths: 16, endAgeMonths: 22, minWeightIncrementKg: 0.461, minLengthIncrementCm: 3.4, source: 'WHO 2009 (Girls 16-22m)' },
      { startAgeMonths: 17, endAgeMonths: 23, minWeightIncrementKg: 0.444, minLengthIncrementCm: 3.2, source: 'WHO 2009 (Girls 17-23m)' },
      { startAgeMonths: 18, endAgeMonths: 24, minWeightIncrementKg: 0.425, minLengthIncrementCm: 3.0, source: 'WHO 2009 (Girls 18-24m)' },
    ],
  },
};

/**
 * Helper to match elapsed days to one of the 5 official WHO interval windows.
 * Returns window object or null if interval is unsupported.
 */
export const WHO_VELOCITY_BENCHMARKS_BY_SEX = WHO_OFFICIAL_VELOCITY_TABLES;

export function matchWHOIntervalWindow(daysElapsed) {
  const days = Number(daysElapsed);
  if (isNaN(days) || days < 0) return null;
  return WHO_INTERVAL_WINDOWS.find((w) => days >= w.minDays && days <= w.maxDays) || null;
}

/**
 * Normalize and strictly validate sex against WHO reference standards.
 * Strictly accepts recognized Male/Female values. Returns null for missing/unknown/invalid.
 * NEVER defaults to MALE.
 */
export function normalizeSupportedSex(sex) {
  if (typeof sex !== 'string') return null;
  const s = sex.trim().toUpperCase();
  if (s === 'M' || s === 'MALE' || s === 'BOY') return 'MALE';
  if (s === 'F' || s === 'FEMALE' || s === 'GIRL') return 'FEMALE';
  return null;
}

/**
 * Exact WHO velocity benchmark lookup matching elapsed days, age band, and sex.
 * 
 * SCIENTIFIC GOVERNANCE:
 * - NO monthly-rate multiplication, proportional scaling, or interpolation occurs.
 * - Strict sex validation: unknown, missing, or invalid sex returns isSupported: false (no default to MALE).
 * - Exact age-to-row mapping: child's age at interval onset in completed months maps to published rolling row.
 * - ZERO FALLBACK: If no exact rolling row exists for that start age, returns isSupported: false and benchmark: null.
 * - If daysElapsed does not match a supported window (1-mo: 28-35d, 2-mo: 56-65d, 3-mo: 84-98d, 4-mo: 112-130d, 6-mo: 168-198d), returns isSupported: false.
 * - If age > 24 months, returns isSupported: false (no extrapolation to 2–19 years).
 */
export function getOfficialWHOVelocityBenchmark({ daysElapsed, startAgeMonths, endAgeMonths, ageMonths, sex }) {
  // 1. Strict sex validation (No default-to-MALE)
  const normalizedSex = normalizeSupportedSex(sex);
  if (!normalizedSex) {
    return {
      isSupported: false,
      reason: `Sex is missing, unknown, or invalid ("${sex}"). WHO velocity tables require an explicitly supported male or female designation.`,
      benchmark: null,
    };
  }

  // 2. Strict age validation (Correct age basis: child age at interval onset in completed months)
  let lookupAge = null;
  if (startAgeMonths !== undefined && startAgeMonths !== null && !isNaN(Number(startAgeMonths))) {
    lookupAge = Number(startAgeMonths);
  } else if (ageMonths !== undefined && ageMonths !== null && !isNaN(Number(ageMonths))) {
    lookupAge = Number(ageMonths);
  }

  if (lookupAge === null || lookupAge < 0) {
    return {
      isSupported: false,
      reason: 'Missing or invalid age specification for velocity increment lookup.',
      benchmark: null,
    };
  }

  if (lookupAge > WHO_VELOCITY_MAX_AGE_MONTHS) {
    return {
      isSupported: false,
      reason: `Age (${lookupAge} mo) exceeds 24 months. WHO velocity standards (2009) officially cover birth to 24 months only. No extrapolation.`,
      benchmark: null,
    };
  }

  // 3. Elapsed measurement days mapping to supported WHO window
  const windowMatch = matchWHOIntervalWindow(daysElapsed);
  if (!windowMatch) {
    return {
      isSupported: false,
      daysElapsed,
      reason: `Elapsed interval (${daysElapsed} days) does not match any official WHO velocity increment window (1-mo: 28-35d, 2-mo: 56-65d, 3-mo: 84-98d, 4-mo: 112-130d, 6-mo: 168-198d). Proportional scaling is prohibited.`,
      benchmark: null,
    };
  }

  const tableForSexAndInterval = WHO_OFFICIAL_VELOCITY_TABLES[normalizedSex]?.[windowMatch.id];
  if (!tableForSexAndInterval || tableForSexAndInterval.length === 0) {
    return {
      isSupported: false,
      reason: `No published WHO reference data for ${normalizedSex} at ${windowMatch.label}.`,
      benchmark: null,
    };
  }

  // 4. Exact age-to-row mapping preserving published rolling rows:
  // Child's age at interval onset in completed months (floor):
  const startMonth = Math.floor(lookupAge);
  const match = tableForSexAndInterval.find((b) => b.startAgeMonths === startMonth);

  if (!match) {
    const minTableAge = tableForSexAndInterval[0].startAgeMonths;
    const maxTableAge = tableForSexAndInterval[tableForSexAndInterval.length - 1].startAgeMonths;
    return {
      isSupported: false,
      reason: `No published WHO velocity reference row exists starting at ${startMonth} completed months for ${windowMatch.label}. Published rolling rows start from month ${minTableAge} to ${maxTableAge} only. No fallback applied.`,
      benchmark: null,
    };
  }

  return {
    isSupported: true,
    intervalId: windowMatch.id,
    intervalLabel: windowMatch.label,
    daysElapsed,
    nominalDays: windowMatch.nominalDays,
    sex: normalizedSex,
    startAgeMonths: match.startAgeMonths,
    endAgeMonths: match.endAgeMonths,
    minWeightIncrementKg: match.minWeightIncrementKg,
    minLengthIncrementCm: match.minLengthIncrementCm,
    source: match.source,
  };
}

export const VELOCITY_BENCHMARKS = [
  { minAgeMonths: 0, maxAgeMonths: 3, minWeightVelocityKgMo: 0.58, minHeightVelocityCmMo: 2.45, isProvisional: true },
  { minAgeMonths: 3, maxAgeMonths: 6, minWeightVelocityKgMo: 0.36, minHeightVelocityCmMo: 1.55, isProvisional: true },
  { minAgeMonths: 6, maxAgeMonths: 12, minWeightVelocityKgMo: 0.17, minHeightVelocityCmMo: 0.95, isProvisional: true },
  { minAgeMonths: 12, maxAgeMonths: 24, minWeightVelocityKgMo: 0.10, minHeightVelocityCmMo: 0.68, isProvisional: true },
];

/**
 * Overall Trajectory Pattern Classifications
 * Framed as neutral operational patterns rather than clinical diagnostic claims.
 */
export const TRAJECTORY_PATTERNS = {
  THRIVING: {
    code: 'THRIVING',
    label: 'Thriving Trajectory',
    badgeVariant: 'success',
    severity: 'optimal',
    description: 'Weight and height progression track steadily along or above median channels with positive monthly increments.',
  },
  STEADY: {
    code: 'STEADY',
    label: 'Steady Trajectory',
    badgeVariant: 'success',
    severity: 'normal',
    description: 'Growth parameters demonstrate steady upward progression consistent with age expectations.',
  },
  STAGNATION: {
    code: 'STAGNATION',
    label: 'Growth Stagnation Pattern (Follow-up Attention)',
    badgeVariant: 'warning',
    severity: 'moderate',
    description: 'Weight or linear growth has flattened across consecutive monitoring visits without expected increments.',
  },
  DECELERATING: {
    code: 'DECELERATING',
    label: 'Decelerating Trajectory (Review Recommended)',
    badgeVariant: 'warning',
    severity: 'moderate',
    description: 'Growth velocity shows deceleration with downward drift across centile channels relative to prior visits.',
  },
  ACUTE_FALTERING: {
    code: 'ACUTE_FALTERING',
    label: 'Acute Faltering Trajectory (Urgent Review Recommended)',
    badgeVariant: 'danger',
    severity: 'critical',
    description: 'Sustained consecutive weight loss or transition across WHO severe wasting cutoffs. Requires prompt frontline review.',
  },
  CATCH_UP: {
    code: 'CATCH_UP',
    label: 'Catch-Up Growth Observed',
    badgeVariant: 'info',
    severity: 'improving',
    description: 'Positive upward rebound in growth velocity following an earlier period of illness or deceleration.',
  },
  INSUFFICIENT_HISTORY: {
    code: 'INSUFFICIENT_HISTORY',
    label: 'Single Visit Baseline',
    badgeVariant: 'neutral',
    severity: 'info',
    description: 'Baseline visit recorded. Longitudinal velocity requires at least two valid visits separated by ≥ 14 days.',
  },
};

/**
 * Configurable, Explainable Faltering Signal Definitions (All 11 Surveillance Rules)
 * Fully audited with scientific source, provisional status, and operational priority.
 * Instructions moved out of clinical assessment into measurement verification and healthcare referral.
 */
export const FALTERING_SIGNALS = {
  // 1. Acute Weight Loss (Reclassified as Measurement Verification & Review)
  ACUTE_WEIGHT_LOSS: {
    code: 'ACUTE_WEIGHT_LOSS',
    title: 'Potential Acute Weight Drop (Measurement Verification & Review)',
    category: 'WEIGHT',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.code,
    priorityLabel: OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.label,
    ruleType: 'PROVISIONAL_HEURISTIC',
    isProvisional: true,
    source: 'Provisional frontline screening heuristic. Screens for potential acute weight loss or measurement discrepancy. Does NOT independently generate an urgent clinical priority.',
    applicableAgeRange: '0–60 months',
    applicableIndicator: 'Body Weight (kg)',
    intervalRequirements: 'Consecutive visits separated by ≥ 14 days and ≤ 120 days',
    exactThreshold: 'Weight decreased by ≥ 0.30 kg OR ≥ 3.5% body mass drop between consecutive visits',
    criteriaText: 'Weight decreased by ≥ 0.30 kg or ≥ 3.5% of body mass between consecutive visits.',
    whyImportant: 'Signals potential acute fluid loss or measurement/clothing discrepancy. Requires measurement verification and illness screening before clinical escalation.',
    workerGuidance: [
      'Re-weigh the child on a calibrated, zero-balanced digital scale with minimal clothing to verify the measurement.',
      'Check the physical Growth Monitoring Register / MCP card to rule out data entry or transcription errors.',
      'Ask the caregiver if the child has been unwell or eating poorly, and record any reported symptoms.',
      'If measurement is verified or caregiver reports child is unwell, refer immediately to the ANM or Medical Officer at the Primary Health Centre (PHC) for clinical assessment.',
    ],
  },

  // 2. Consecutive Weight Loss (Verified Growth Monitoring Principle)
  CONSECUTIVE_WEIGHT_LOSS: {
    code: 'CONSECUTIVE_WEIGHT_LOSS',
    title: 'Sustained Weight Loss Across Consecutive Visits',
    category: 'WEIGHT',
    severity: 'CRITICAL',
    operationalPriority: OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.code,
    priorityLabel: OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.label,
    ruleType: 'GROWTH_MONITORING_PRINCIPLE',
    isProvisional: false,
    source: 'Established growth monitoring principle (David Morley "Road to Health"; WHO Training Course on Child Growth Assessment 2008, Module C: "Interpreting Growth Indicators"). Operationalized with ≥ 2 negative intervals.',
    applicableAgeRange: '0–60 months',
    applicableIndicator: 'Weight-for-Age Trajectory',
    intervalRequirements: 'At least 3 sequential visits (2 consecutive intervals), each interval ≥ 14 days',
    exactThreshold: 'Two or more consecutive measurement intervals with negative weight delta (Δw < -0.05 kg)',
    criteriaText: 'Child lost weight across two or more consecutive measurement intervals.',
    whyImportant: 'A downward curve over consecutive intervals indicates sustained energy deficit and precedes acute wasting.',
    workerGuidance: [
      'Re-weigh the child to verify the downward trajectory.',
      'Review daily feeding frequency and Take-Home Ration (THR) collection with the caregiver.',
      'Issue a priority referral to the ANM or PHC Medical Officer for professional clinical and dietary assessment.',
      'Conduct a supportive home visit within 3 days to counsel on feeding practices under ANM guidance.',
    ],
  },

  // 3. Prolonged Weight Stagnation (Provisional & Age-Aware)
  WEIGHT_STAGNATION_PROLONGED: {
    code: 'WEIGHT_STAGNATION_PROLONGED',
    title: 'Prolonged Weight Stagnation (Flatline - Provisional & Age-Aware)',
    category: 'WEIGHT',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code,
    priorityLabel: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.label,
    ruleType: 'PROVISIONAL_HEURISTIC',
    isProvisional: true,
    source: 'Provisional engineering threshold operationalizing WHO\'s qualitative "flat growth curve" faltering guideline. Evaluated with age-awareness (infancy vs preschooler).',
    applicableAgeRange: '0–60 months',
    applicableIndicator: 'Body Weight (kg)',
    intervalRequirements: 'Multi-visit span of ≥ 50 calendar days across ≥ 2 intervals',
    exactThreshold: 'Total weight gain ≤ 0.05 kg over an elapsed span of ≥ 50 days',
    criteriaText: 'Weight gained ≤ 0.05 kg over an elapsed span of ≥ 50 days (provisional age-aware rule).',
    whyImportant: 'A flat growth curve indicates caloric intake merely meets basal maintenance. In infants (< 12 mo), weight stagnation is particularly concerning given high normal growth velocity.',
    workerGuidance: [
      'Verify current and prior measurements against the physical MCP register.',
      'Counsel caregiver on adding energy-dense local foods to daily supplementary meals.',
      'Schedule a follow-up weight check in 14–21 days; refer to ANM if flatline continues.',
    ],
  },

  // 4. Subnormal Monthly Velocity (Officially Restricted to 0–24 Months & Supported Intervals Only)
  SUB_BENCHMARK_VELOCITY: {
    code: 'SUB_BENCHMARK_VELOCITY',
    title: 'Subnormal Velocity on Official WHO Interval (0–24 Months Only)',
    category: 'VELOCITY',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code,
    priorityLabel: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.label,
    ruleType: 'WHO_REFERENCE_DERIVED',
    isProvisional: false,
    source: 'WHO Child Growth Standards: Growth velocity based on weight, length and head circumference (WHO 2009). Evaluated strictly on official supported intervals (1-mo, 2-mo, 3-mo, 6-mo) without proportional scaling. Not extrapolated beyond 24 months.',
    applicableAgeRange: '0–24 completed months only',
    applicableIndicator: 'Actual Raw Weight Increment over Official Interval (kg)',
    intervalRequirements: 'Must match official WHO published interval window (1-mo: 28-35d, 2-mo: 56-65d, 3-mo: 84-98d, 6-mo: 168-198d) in children ≤ 24 months',
    exactThreshold: 'Actual raw weight increment over official interval is below the sex-specific WHO 2009 5th percentile increment benchmark',
    criteriaText: 'Actual weight increment over official WHO reference interval is below the 5th percentile benchmark for age and sex.',
    whyImportant: 'Sub-benchmark increment on an official interval in infants and toddlers (0–24 months) indicates growth lag before clinical underweight becomes apparent.',
    workerGuidance: [
      'Verify measurement and confirm child age in months.',
      'Counsel caregiver on age-appropriate complementary feeding frequency and food diversity.',
      'Refer concerns regarding poor feeding or child lethargy to the ANM for clinical review.',
    ],
  },

  // 5. Linear Growth Stagnation (Provisional & Age-Aware)
  LINEAR_GROWTH_STAGNATION: {
    code: 'LINEAR_GROWTH_STAGNATION',
    title: 'Linear Stunting Progression / Stagnant Length (Provisional & Age-Aware)',
    category: 'LINEAR',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code,
    priorityLabel: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.label,
    ruleType: 'PROVISIONAL_HEURISTIC',
    isProvisional: true,
    source: 'Provisional engineering heuristic combining WHO 2009 length velocity lower percentiles with frontline infantometer measurement error margins (0.3–0.5 cm).',
    applicableAgeRange: '0–60 months',
    applicableIndicator: 'Length / Height (cm)',
    intervalRequirements: 'Elapsed span of ≥ 60 calendar days',
    exactThreshold: 'Length/height increase < 0.3 cm over an elapsed span of ≥ 60 days',
    criteriaText: 'Length/height increase was < 0.3 cm over an elapsed span of ≥ 60 days (provisional rule).',
    whyImportant: 'Absence of linear progress over 2+ months indicates potential chronic stunting progression. In toddlers, 0.3 cm is close to measurement error margins and requires verification.',
    workerGuidance: [
      'Re-measure recumbent length / standing height carefully using standard protocol.',
      'Check dietary diversity (consumption of pulses, dairy, and seasonal vegetables).',
      'Refer child to ANM / Sub-Centre to verify IFA syrup and Vitamin A supplementation.',
    ],
  },

  // 6. Negative Height Change (Measurement Discrepancy)
  NEGATIVE_HEIGHT_CHANGE: {
    code: 'NEGATIVE_HEIGHT_CHANGE',
    title: 'Height Measurement Discrepancy (Recorded Decrease)',
    category: 'DATA_QUALITY',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.code,
    priorityLabel: OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.label,
    ruleType: 'DATA_QUALITY_RULE',
    isProvisional: false,
    source: 'Biological data quality check (SMART Methodology & WHO Anthropometry Manual). Biologically, stature does not decrease in growing children.',
    applicableAgeRange: '0–228 months',
    applicableIndicator: 'Recumbent Length / Standing Height (cm)',
    intervalRequirements: 'Any consecutive visits',
    exactThreshold: 'Recorded height/length lower than prior visit by ≥ 0.5 cm (Δh ≤ -0.5 cm)',
    criteriaText: 'Recorded height/length is lower than the previous visit measurement by ≥ 0.5 cm.',
    whyImportant: 'Indicates measurement technique error (posture, squirming, hair accessory) or recumbent/standing protocol inconsistency.',
    workerGuidance: [
      'Re-measure child with bare feet, head in Frankfort plane, and knees gently pressed flat.',
      'Check whether method switched between recumbent length and standing height without protocol conversion.',
      'Submit measurement correction if recording error is confirmed.',
    ],
  },

  // 7. Downward Centile Channel Shift (≥ 0.67 SD)
  CHANNEL_CROSSING_DOWN: {
    code: 'CHANNEL_CROSSING_DOWN',
    title: 'Downward Centile Channel Shift (≥ 0.67 SD)',
    category: 'WHO_Z',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.code,
    priorityLabel: OPERATIONAL_PRIORITY.REVIEW_RECOMMENDED.label,
    ruleType: 'PROVISIONAL_HEURISTIC',
    isProvisional: true,
    source: 'Provisional screening trigger based on British/Tanner centile channel width (Cole 1993, 1 channel ≈ 0.67 SD). NOT an official WHO diagnostic cutoff.',
    applicableAgeRange: '0–60 months (0–228 months)',
    applicableIndicator: 'WHO Z-Scores (WAZ, HAZ, WHZ, BAZ)',
    intervalRequirements: 'Valid consecutive visits separated by ≥ 14 days',
    exactThreshold: 'Z-score on any WHO indicator dropped by ≥ 0.67 SD between consecutive visits (ΔZ ≤ -0.67)',
    criteriaText: 'Z-score dropped by ≥ 0.67 SD between consecutive visits (provisional centile shift trigger).',
    whyImportant: 'A drop of ≥ 0.67 SD represents a notable downward shift relative to prior trajectory. It is an early screening trigger requiring human review, not a standalone clinical diagnosis.',
    workerGuidance: [
      'Verify measurements on physical register to ensure no data entry error.',
      'Distinguish isolated numerical change from sustained downward trend across multiple visits.',
      'Refer to ANM if downward shift persists or child is visibly thinning.',
    ],
  },

  // 8. Indicator-Specific WHO Cutoff Transition (Non-Diagnostic Assessment Result)
  CLINICAL_TIER_DETERIORATION: {
    code: 'CLINICAL_TIER_DETERIORATION',
    title: 'Indicator-Specific WHO Cutoff Transition',
    category: 'WHO_Z',
    severity: 'CRITICAL',
    operationalPriority: OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.code,
    priorityLabel: OPERATIONAL_PRIORITY.URGENT_HUMAN_REVIEW.label,
    ruleType: 'WHO_CLASSIFICATION_TRANSITION',
    isProvisional: false,
    source: 'WHO Child Growth Standards (2006) statistical classification boundaries (-2 SD and -3 SD). Indicator-specific assessment result requiring human clinical interpretation, NOT an automatic medical diagnosis.',
    applicableAgeRange: '0–60 months (0–228 months)',
    applicableIndicator: 'Indicator-specific: WAZ (Underweight), HAZ (Stunting), WHZ (Wasting), BAZ (Thinness)',
    intervalRequirements: 'Consecutive monitoring visits',
    exactThreshold: 'Transition across WHO statistical cutoffs (-2 SD or -3 SD) on a specific anthropometric indicator',
    criteriaText: 'Child crossed a WHO statistical cutoff into moderate or severe classification on a specific indicator.',
    whyImportant: 'Represents an indicator-specific screening assessment result requiring human clinical interpretation by an ANM or Medical Officer. It does NOT constitute an automated medical diagnosis.',
    workerGuidance: [
      'Re-measure the child to confirm the indicator measurement (weight or height).',
      'Provide an immediate referral slip to the nearest Primary Health Centre (PHC) / Sub-Centre for clinical assessment by the Medical Officer or ANM.',
      'Coordinate with Sector Supervisor and ANM for medical record review and follow-up.',
    ],
  },

  // 9. Asymmetric Growth (Provisional & Age-Aware)
  ASYMMETRIC_GROWTH: {
    code: 'ASYMMETRIC_GROWTH',
    title: 'Asymmetric Growth Trajectory (Provisional & Age-Aware)',
    category: 'PATTERN',
    severity: 'WARNING',
    operationalPriority: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.code,
    priorityLabel: OPERATIONAL_PRIORITY.FOLLOW_UP_ATTENTION.label,
    ruleType: 'PROVISIONAL_HEURISTIC',
    isProvisional: true,
    source: 'Provisional frontline screening heuristic. Evaluated in children ≤ 24 months where official linear velocity standards apply. Reflects linear growth preservation during acute soft-tissue mass decline.',
    applicableAgeRange: '0–24 months (where official length velocity applies)',
    applicableIndicator: 'Divergence between Height Velocity and Weight Velocity',
    intervalRequirements: 'Valid interval of ≥ 28 days in children ≤ 24 months',
    exactThreshold: 'Height velocity ≥ age benchmark, while weight velocity is stagnant or negative (Vw ≤ 0.02 kg/mo)',
    criteriaText: 'Linear height velocity is normal, but weight velocity is stalled or negative (provisional rule).',
    whyImportant: 'Child is growing in stature while losing soft tissue mass, sharply increasing vulnerability to acute wasting (WHZ decline).',
    workerGuidance: [
      'Re-verify both weight and height measurements.',
      'Ask caregiver about recent illness that may have reduced food intake during a linear growth spurt.',
      'Refer to ANM for dietary counseling and health assessment.',
    ],
  },

  // 10. Short Measurement Interval Notice
  INTERVAL_TOO_SHORT: {
    code: 'INTERVAL_TOO_SHORT',
    title: 'Short Measurement Interval Notice (< 14 Days)',
    category: 'INTERVAL',
    severity: 'INFO',
    operationalPriority: OPERATIONAL_PRIORITY.INFORMATIONAL.code,
    priorityLabel: OPERATIONAL_PRIORITY.INFORMATIONAL.label,
    ruleType: 'DATA_QUALITY_RULE',
    isProvisional: false,
    source: 'Anthropometric surveillance methodological standard. Intervals < 14 days magnify short-term hydration noise when annualized to monthly rates.',
    applicableAgeRange: 'All ages',
    applicableIndicator: 'Measurement Interval (days)',
    intervalRequirements: 'Interval < 14 days between visits',
    exactThreshold: 'Elapsed days between consecutive visits is < 14 days',
    criteriaText: 'Interval between visits is < 14 days; monthly velocity calculation is suppressed.',
    whyImportant: 'Very brief intervals magnify minor daily scale fluctuations and clothing variations. Suppressing velocity avoids spurious alarms.',
    workerGuidance: [
      'Record measurement as interim check; formal velocity will recalculate once interval reaches ≥ 21–30 days.',
    ],
  },

  // 11. Extended Visit Gap Notice
  INTERVAL_GAP_NOTICE: {
    code: 'INTERVAL_GAP_NOTICE',
    title: 'Extended Visit Gap (> 120 Days)',
    category: 'INTERVAL',
    severity: 'INFO',
    operationalPriority: OPERATIONAL_PRIORITY.INFORMATIONAL.code,
    priorityLabel: OPERATIONAL_PRIORITY.INFORMATIONAL.label,
    ruleType: 'DATA_QUALITY_RULE',
    isProvisional: false,
    source: 'Anthropometric surveillance monitoring standard. Gaps > 4 months obscure interim acute faltering and recovery dynamics.',
    applicableAgeRange: 'All ages',
    applicableIndicator: 'Measurement Interval (days)',
    intervalRequirements: 'Interval > 120 days between visits',
    exactThreshold: 'Elapsed days between consecutive visits exceeds 120 days',
    criteriaText: 'More than 120 days elapsed between visits; rate represents an annualized average.',
    whyImportant: 'Wide intervals may conceal interim acute faltering and recovery episodes that occurred between visits.',
    workerGuidance: [
      'Resume regular monthly growth monitoring visits at the Anganwadi centre.',
    ],
  },
};
