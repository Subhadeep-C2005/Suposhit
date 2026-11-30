/**
 * ============================================================================
 * SUPOSHIT – WHO ANTHROPOMETRIC REFERENCE DATASET SERVICE (PHASE 7A)
 * ============================================================================
 * 
 * WHO DATASET PROVENANCE & SPECIFICATIONS:
 * ----------------------------------------------------------------------------
 * 1. WHO Child Growth Standards (2006, 0 to 60 completed months):
 *    - Publisher: World Health Organization (Geneva, Switzerland).
 *    - Study: Multicentre Growth Reference Study (MGRS), 1997–2003.
 *    - Publication Year: 2006.
 *    - Official Source URL: https://www.who.int/tools/child-growth-standards/standards
 *    - Official CDN Files:
 *        * WFA: wfa_boys_0-to-5-years_zscores.xlsx / wfa_girls_0-to-5-years_zscores.xlsx
 *        * LFA/HFA: lhfa_boys_0-to-2-years_zscores.xlsx, lhfa_boys_2-to-5-years_zscores.xlsx,
 *                   lhfa_girls_0-to-2-years_zscores.xlsx, lhfa_girls_2-to-5-years_zscores.xlsx
 *        * BAZ: bmi_boys_0-to-2-years_zcores.xlsx, bmi_boys_2-to-5-years_zscores.xlsx,
 *               bmi_girls_0-to-2-years_zscores.xlsx, bmi_girls_2-to-5-years_zscores.xlsx
 *        * WFL/WFH: wflanthro.txt (45-110 cm), wfhanthro.txt (65-120 cm) from WHO Anthro R package
 *    - Sex Coverage: Both biological sexes (Male = 1 / Boys, Female = 2 / Girls).
 *    - Age Coverage: Birth to 60 completed months (Day 0 to Day 1826 / Month 0 to Month 60).
 *    - Indicators: WFA, LFA/HFA, WFL/WFH, BAZ.
 *    - Data Nature: Original WHO datasets extracted with zero manual approximation or fabrication.
 *
 * 2. WHO Growth Reference 2007 (61 to 228 completed months / 5 to 19 completed years):
 *    - Publisher: World Health Organization (Geneva, Switzerland).
 *    - Citation: de Onis M, Onyango AW, Borghi E, Siyam A, Nishida C, Siekmann J.
 *      "Development of a WHO growth reference for school-aged children and adolescents."
 *      Bulletin of the World Health Organization 2007;85:660–667.
 *    - Publication Year: 2007.
 *    - Official Source URL: https://www.who.int/tools/growth-reference-data-for-5to19-years
 *    - Official Raw Datasets:
 *        * WFA: wfawho2007.txt (months 60 to 120 completed months)
 *        * HFA: hfawho2007.txt (months 60 to 228 completed months) & hfa-*-z-who-2007-exp.xlsx
 *        * BAZ: bfawho2007.txt (months 60 to 228 completed months) & bmi-*-z-who-2007-exp.xlsx
 *    - Sex Coverage: Both biological sexes (Male / Female).
 *    - Age Coverage: 61 to 228 completed months (5 to 19 years).
 *    - Restrictions: Weight-for-Age (WFA) strictly discontinued beyond 120 completed months (10 years).
 *                    Weight-for-Height/Length (WFH) strictly discontinued beyond 60 completed months (5 years).
 *
 * INTERPOLATION METHODOLOGY:
 * ----------------------------------------------------------------------------
 * Implements the piecewise linear LMS interpolation methodology documented in the
 * official WHO Anthro (0-5 years) and WHO AnthroPlus (5-19 years) software suites:
 *   low_age = Math.floor(age_in_months)
 *   upp_age = low_age + 1
 *   diff_age = age_in_months - low_age
 *   param(age) = param(low_age) + diff_age * [param(upp_age) - param(low_age)]
 * Every adjacent integer month LMS vector is sourced directly from the official WHO tables.
 */

import whoData from '../data/whoOfficialReferenceData.js';
import { AGE_BOUNDARIES } from './growthAssessmentConfig.js';

export const WHO_METADATA = whoData.metadata;
export const WHO_BOYS_0_60_LMS = whoData.who2006.boys;
export const WHO_GIRLS_0_60_LMS = whoData.who2006.girls;
export const WHO_BOYS_2007_LMS = whoData.who2007.boys;
export const WHO_GIRLS_2007_LMS = whoData.who2007.girls;

/**
 * Piecewise linear LMS interpolation matching WHO Anthro & AnthroPlus:
 * Parameter L: rounded to 4 decimals
 * Parameter M: rounded to 4 decimals
 * Parameter S: rounded to 5 decimals
 */
export function interpolateLMS(lowerLMS, upperLMS, ratio) {
  if (ratio <= 0) return lowerLMS;
  if (ratio >= 1) return upperLMS;
  return [
    Number((lowerLMS[0] + (upperLMS[0] - lowerLMS[0]) * ratio).toFixed(5)),
    Number((lowerLMS[1] + (upperLMS[1] - lowerLMS[1]) * ratio).toFixed(4)),
    Number((lowerLMS[2] + (upperLMS[2] - lowerLMS[2]) * ratio).toFixed(5)),
  ];
}

/**
 * Retrieve reference LMS parameters for a given indicator, sex, and age/stature.
 * 
 * Enforces strict WHO clinical availability boundaries:
 * - WFH/WFL: Strictly unavailable above 60 completed months (> 5.0 years)
 * - WFA: Strictly unavailable above 120 completed months (> 10.0 years)
 * - Under-5 (0-60m): Uses WHO Child Growth Standards 2006
 * - School-Age (61-228m): Uses WHO Growth Reference 2007
 * 
 * @param {Object} params
 * @param {string} params.indicator - 'wfa', 'hfa'/'haz', 'wfh'/'wfl', 'baz'
 * @param {string} params.sex - 'm'/'male'/'1' or 'f'/'female'/'2'
 * @param {number} params.ageMonths - Age in completed or decimal months
 * @param {number} [params.statureCm] - Recorded stature in cm (for WFH/WFL)
 * @returns {Object} { available: boolean, lms?: number[], referenceName?: string, reason?: string }
 */
export function getReferenceLMS({ indicator, sex, ageMonths, statureCm }) {
  const isMale = (sex || '').toString().toLowerCase().startsWith('m') || (sex || '').toString() === '1';
  const sexKey = isMale ? 'boys' : 'girls';

  let normIndicator = (indicator || '').toLowerCase();
  if (normIndicator === 'haz' || normIndicator === 'lfa') normIndicator = 'hfa';
  if (normIndicator === 'waz') normIndicator = 'wfa';
  if (normIndicator === 'whz') normIndicator = 'wfh';

  const age = Number(ageMonths);

  // --------------------------------------------------------------------------
  // 1. Weight-for-Length / Weight-for-Height (WFL / WFH)
  // --------------------------------------------------------------------------
  if (normIndicator === 'wfh' || normIndicator === 'wfl') {
    if (isNaN(age) || age > AGE_BOUNDARIES.UNDER_FIVE_MAX_MONTHS) {
      return {
        available: false,
        reason: 'Weight-for-Height/Length is discontinued beyond 60 completed months (5 years) per WHO protocol. Assess BMI-for-Age (BAZ) instead.',
      };
    }

    const stature = Number(statureCm);
    if (isNaN(stature) || stature <= 0) {
      return {
        available: false,
        reason: 'Valid length/height measurement is required to evaluate Weight-for-Length/Height.',
      };
    }

    // Select WFL (length, 0-23m, 45-110cm) or WFH (height, 24-60m, 65-120cm)
    const isLength = age < AGE_BOUNDARIES.RECUMBENT_LENGTH_CUTOFF_MONTHS;
    const subIndicator = isLength ? 'wfl' : 'wfh';
    const table = whoData.who2006[sexKey][subIndicator];

    const keys = Object.keys(table).map(Number).sort((a, b) => a - b);
    const minStature = keys[0];
    const maxStature = keys[keys.length - 1];

    if (stature < minStature || stature > maxStature) {
      return {
        available: false,
        reason: `Recorded stature (${statureCm} cm) is outside the supported WHO ${subIndicator.toUpperCase()} range (${minStature} to ${maxStature} cm).`,
      };
    }

    // Check direct key match (formatted to 1 decimal place)
    const keyStr = stature.toFixed(1);
    if (table[keyStr]) {
      return {
        available: true,
        lms: table[keyStr],
        referenceName: 'WHO Child Growth Standards 2006',
      };
    }

    // Linear interpolation between closest available grid points
    let lower = keys[0];
    let upper = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (stature >= keys[i] && stature <= keys[i + 1]) {
        lower = keys[i];
        upper = keys[i + 1];
        break;
      }
    }

    const ratio = (stature - lower) / (upper - lower);
    const lms = interpolateLMS(table[lower.toFixed(1)], table[upper.toFixed(1)], ratio);

    return {
      available: true,
      lms,
      referenceName: 'WHO Child Growth Standards 2006',
    };
  }

  // --------------------------------------------------------------------------
  // 2. Age-Based Indicators (WFA, HFA, BAZ)
  // --------------------------------------------------------------------------
  if (isNaN(age) || age < 0 || age > AGE_BOUNDARIES.SCHOOL_AGE_MAX_MONTHS) {
    return {
      available: false,
      reason: `Age (${ageMonths} months) is outside the supported WHO reference range (0 to 228 completed months / 19 years).`,
    };
  }

  // A. Under-5 Cohort: WHO Child Growth Standards 2006 (0 to 60 completed months)
  if (age <= AGE_BOUNDARIES.UNDER_FIVE_MAX_MONTHS) {
    const table = whoData.who2006[sexKey][normIndicator];
    if (!table) {
      return {
        available: false,
        reason: `Indicator ${indicator.toUpperCase()} is not available in WHO 2006 Standards for under-5s.`,
      };
    }

    // Integer month direct match
    const lowAge = Math.floor(age);
    const uppAge = lowAge + 1;
    const diffAge = age - lowAge;

    if (diffAge === 0 || !table[uppAge]) {
      const match = table[lowAge] || table[String(lowAge)];
      if (match) {
        return {
          available: true,
          lms: match,
          referenceName: 'WHO Child Growth Standards 2006',
        };
      }
    }

    // Piecewise linear interpolation between adjacent integer months
    const lowerLMS = table[lowAge] || table[String(lowAge)];
    const upperLMS = table[uppAge] || table[String(uppAge)];

    if (lowerLMS && upperLMS) {
      const lms = interpolateLMS(lowerLMS, upperLMS, diffAge);
      return {
        available: true,
        lms,
        referenceName: 'WHO Child Growth Standards 2006',
      };
    }

    if (lowerLMS) {
      return {
        available: true,
        lms: lowerLMS,
        referenceName: 'WHO Child Growth Standards 2006',
      };
    }

    return {
      available: false,
      reason: `Reference data missing for age ${age} months in WHO 2006 standards.`,
    };
  }

  // B. School-Age & Adolescent Cohort: WHO Growth Reference 2007 (61 to 228 completed months)
  if (age > AGE_BOUNDARIES.UNDER_FIVE_MAX_MONTHS) {
    // Strict restriction: WFA is discontinued beyond 120 completed months (10.0 years)
    if (normIndicator === 'wfa') {
      if (age > AGE_BOUNDARIES.WFA_MAX_MONTHS) {
        return {
          available: false,
          reason: 'Weight-for-Age (WFA) is not recommended beyond 120 completed months (10 years) by the WHO because it does not distinguish between pubertal skeletal growth and adiposity. Use BMI-for-Age (BAZ) instead.',
        };
      }
    }

    const table = whoData.who2007[sexKey][normIndicator];
    if (!table) {
      return {
        available: false,
        reason: `Indicator ${indicator.toUpperCase()} is not available in the WHO 2007 Reference for age ${age} months.`,
      };
    }

    const lowAge = Math.floor(age);
    const uppAge = lowAge + 1;
    const diffAge = age - lowAge;

    if (diffAge === 0 || !table[uppAge]) {
      const match = table[lowAge] || table[String(lowAge)];
      if (match) {
        return {
          available: true,
          lms: match,
          referenceName: 'WHO Growth Reference 2007',
        };
      }
    }

    const lowerLMS = table[lowAge] || table[String(lowAge)];
    const upperLMS = table[uppAge] || table[String(uppAge)];

    if (lowerLMS && upperLMS) {
      const lms = interpolateLMS(lowerLMS, upperLMS, diffAge);
      return {
        available: true,
        lms,
        referenceName: 'WHO Growth Reference 2007',
      };
    }

    if (lowerLMS) {
      return {
        available: true,
        lms: lowerLMS,
        referenceName: 'WHO Growth Reference 2007',
      };
    }

    return {
      available: false,
      reason: `Reference data missing for age ${age} months in WHO 2007 reference.`,
    };
  }

  return { available: false, reason: 'Out of reference bounds.' };
}

export const whoReferenceService = {
  WHO_METADATA,
  WHO_BOYS_0_60_LMS,
  WHO_GIRLS_0_60_LMS,
  WHO_BOYS_2007_LMS,
  WHO_GIRLS_2007_LMS,
  interpolateLMS,
  getReferenceLMS,
};

export default whoReferenceService;
