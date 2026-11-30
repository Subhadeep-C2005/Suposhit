/**
 * ============================================================================
 * SUPOSHIT – WHO GROWTH ASSESSMENT CONFIGURATION & CLASSIFICATION (PHASE 7A)
 * ============================================================================
 * 
 * Notice: Formal configuration for WHO-based Child Growth Assessment.
 * Provides age thresholds, indicator-specific WHO classification bands,
 * extreme biological plausibility cutoffs, and reference data provenance.
 * 
 * Clinical Safety Note: Growth indicators reflect statistical distributions
 * relative to reference populations; they do NOT constitute medical diagnoses.
 */

export const WHO_STANDARDS_METADATA = {
  underFive: {
    name: 'WHO Child Growth Standards (2006)',
    source: 'World Health Organization, Multicentre Growth Reference Study (MGRS)',
    ageRangeMonths: [0, 60],
    description: 'Reference population raised under optimal health and nutritional conditions in 6 countries (Brazil, Ghana, India, Norway, Oman, USA).',
    citation: 'WHO Multicentre Growth Reference Study Group (2006). WHO Child Growth Standards: Length/height-for-age, weight-for-age, weight-for-length, weight-for-height and body mass index-for-age: Methods and development. Geneva: World Health Organization.',
    license: 'Public Domain / Open Health Dataset (WHO)',
  },
  schoolAge: {
    name: 'WHO Growth Reference (2007)',
    source: 'World Health Organization, School-age children and adolescents',
    ageRangeMonths: [61, 228],
    description: 'Reference for school-aged children and adolescents (5 to 19 years) reconstructed from NCHS/WHO 1977 sample merged with MGRS 2006 cross-over sample.',
    citation: 'de Onis M, Onyango AW, Borghi E, Siyam A, Nishida C, Siekmann J (2007). Development of a WHO growth reference for school-aged children and adolescents. Bulletin of the World Health Organization, 85:660–667.',
    license: 'Public Domain / Open Health Dataset (WHO)',
  },
};

// Age Boundaries in completed months
export const AGE_BOUNDARIES = {
  UNDER_FIVE_MAX_MONTHS: 60,
  SCHOOL_AGE_MIN_MONTHS: 61,
  SCHOOL_AGE_MAX_MONTHS: 228,
  WFA_MAX_MONTHS: 120, // Weight-for-age is clinically discontinued beyond 10 years (120 mos)
  RECUMBENT_LENGTH_CUTOFF_MONTHS: 24, // Recumbent length standard below 24 months
};

// WHO Length vs Standing Height Adjustment
export const LENGTH_HEIGHT_ADJUSTMENT_CM = 0.7;

// Extreme Biological Plausibility Limits (WHO Anthro flag thresholds)
// Values beyond these ranges signify measurement/data entry error rather than physiological state
export const PLAUSIBILITY_LIMITS = {
  WFA: { minSD: -6.0, maxSD: 5.0 },
  HAZ: { minSD: -6.0, maxSD: 6.0 },
  WFH: { minSD: -5.0, maxSD: 5.0 },
  BAZ: { minSD: -5.0, maxSD: 5.0 },
};

/**
 * WHO Indicator Classification Definitions
 */
export const INDICATOR_DEFINITIONS = {
  WFA: {
    code: 'WFA',
    name: 'Weight-for-Age (WFA)',
    acronym: 'WAZ',
    unit: 'kg',
    description: 'Reflects body mass relative to chronological age. Primarily identifies underweight; does not distinguish between acute wasting and chronic stunting.',
    ageApplicability: '0 to 120 completed months (0 to 10 years). Discontinued beyond 10 years per WHO protocol.',
  },
  HAZ: {
    code: 'HAZ',
    name: 'Height/Length-for-Age (HAZ/LAZ)',
    acronym: 'HAZ',
    unit: 'cm',
    description: 'Reflects linear growth velocity and cumulative skeletal progression. Identifies past or chronic growth failure (stunting).',
    ageApplicability: '0 to 228 completed months (0 to 19 years). Uses length (0–23m) and height (24m+).',
  },
  WFH: {
    code: 'WFH',
    name: 'Weight-for-Length/Height (WFH/WFL)',
    acronym: 'WHZ',
    unit: 'kg',
    description: 'Reflects body weight in proportion to achieved stature. Essential for identifying acute nutritional deficit (wasting/SAM/MAM) or obesity.',
    ageApplicability: '0 to 60 completed months (Length 45–110 cm / Height 65–120 cm). Not available beyond 5 years.',
  },
  BAZ: {
    code: 'BAZ',
    name: 'BMI-for-Age (BAZ)',
    acronym: 'BAZ',
    unit: 'kg/m²',
    description: 'Body Mass Index adjusted for age and biological sex. Evaluates adiposity and thinness, especially useful in school-aged children and adolescents.',
    ageApplicability: '0 to 228 completed months (0 to 19 years). Recommended indicator across all age tiers.',
  },
};

/**
 * Standard WHO Classification Bands & Color Semantics
 */
export const WHO_CLASSIFICATIONS = {
  WFA: [
    { maxSD: -3.0, label: 'Severely Underweight', variant: 'danger', severity: 'critical' },
    { minSD: -3.0, maxSD: -2.0, label: 'Underweight', variant: 'warning', severity: 'moderate' },
    { minSD: -2.0, maxSD: 1.0, label: 'Normal Weight for Age', variant: 'success', severity: 'normal' },
    { minSD: 1.0, label: 'High Weight for Age', variant: 'neutral', severity: 'mild', note: 'Evaluate Weight-for-Height or BMI-for-Age to assess potential overweight.' },
  ],
  HAZ: [
    { maxSD: -3.0, label: 'Severely Stunted', variant: 'danger', severity: 'critical' },
    { minSD: -3.0, maxSD: -2.0, label: 'Stunted', variant: 'warning', severity: 'moderate' },
    { minSD: -2.0, label: 'Normal Stature for Age', variant: 'success', severity: 'normal' },
  ],
  WFH_UNDER_FIVE: [
    { maxSD: -3.0, label: 'Severely Wasted (SAM)', variant: 'danger', severity: 'critical' },
    { minSD: -3.0, maxSD: -2.0, label: 'Moderately Wasted (MAM)', variant: 'warning', severity: 'moderate' },
    { minSD: -2.0, maxSD: 1.0, label: 'Normal Weight for Height', variant: 'success', severity: 'normal' },
    { minSD: 1.0, maxSD: 2.0, label: 'Risk of Overweight', variant: 'warning', severity: 'mild' },
    { minSD: 2.0, maxSD: 3.0, label: 'Overweight', variant: 'warning', severity: 'moderate' },
    { minSD: 3.0, label: 'Obese', variant: 'danger', severity: 'critical' },
  ],
  BAZ_UNDER_FIVE: [
    { maxSD: -3.0, label: 'Severely Wasted', variant: 'danger', severity: 'critical' },
    { minSD: -3.0, maxSD: -2.0, label: 'Wasted', variant: 'warning', severity: 'moderate' },
    { minSD: -2.0, maxSD: 1.0, label: 'Normal BMI for Age', variant: 'success', severity: 'normal' },
    { minSD: 1.0, maxSD: 2.0, label: 'Risk of Overweight', variant: 'warning', severity: 'mild' },
    { minSD: 2.0, maxSD: 3.0, label: 'Overweight', variant: 'warning', severity: 'moderate' },
    { minSD: 3.0, label: 'Obese', variant: 'danger', severity: 'critical' },
  ],
  BAZ_OVER_FIVE: [
    { maxSD: -3.0, label: 'Severely Thin', variant: 'danger', severity: 'critical' },
    { minSD: -3.0, maxSD: -2.0, label: 'Thin', variant: 'warning', severity: 'moderate' },
    { minSD: -2.0, maxSD: 1.0, label: 'Normal BMI for Age', variant: 'success', severity: 'normal' },
    { minSD: 1.0, maxSD: 2.0, label: 'Overweight', variant: 'warning', severity: 'moderate' },
    { minSD: 2.0, label: 'Obese', variant: 'danger', severity: 'critical' },
  ],
};
