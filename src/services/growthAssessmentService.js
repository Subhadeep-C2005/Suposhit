/**
 * ============================================================================
 * SUPOSHIT – GROWTH ASSESSMENT SERVICE LAYER (PHASE 7A)
 * ============================================================================
 * 
 * Notice: Healthcare clinical assessment service evaluating frontline child growth
 * measurements deterministically against official WHO Standards (2006) and References (2007).
 * 
 * Clinical Governance:
 * - Deterministic, explainable growth assessment based solely on WHO reference LMS distributions.
 * - ZERO machine learning, automated diagnoses, or black-box predictions.
 * - Preserves historical measurements and Phase 6B validation outcome flags.
 */

import {
  WHO_STANDARDS_METADATA,
  AGE_BOUNDARIES,
  INDICATOR_DEFINITIONS,
  PLAUSIBILITY_LIMITS,
} from './growthAssessmentConfig.js';
import { whoReferenceService } from './whoReferenceService.js';
import { whoGrowthCalculator } from './whoGrowthCalculator.js';

/**
 * Calculate precise chronological age at measurement date.
 */
export function calculatePreciseAgeAtDate(childDobOrAgeMonths, measurementDateString) {
  const mDate = new Date(measurementDateString || new Date());
  mDate.setHours(0, 0, 0, 0);

  let dob;
  if (typeof childDobOrAgeMonths === 'string' && childDobOrAgeMonths.includes('-')) {
    dob = new Date(childDobOrAgeMonths);
  } else {
    const months = Number(childDobOrAgeMonths) || 12;
    dob = new Date();
    dob.setMonth(dob.getMonth() - months);
  }
  dob.setHours(0, 0, 0, 0);

  if (isNaN(dob.getTime()) || isNaN(mDate.getTime())) {
    return { totalMonths: 12, ageDisplay: '1 yr', fractionMonths: 12.0 };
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

  const completedMonths = years * 12 + months;
  const daysInMonth = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0).getDate() || 30.4375;
  const fractionMonths = completedMonths + (days / daysInMonth);

  let ageDisplay = '';
  if (years > 0) {
    ageDisplay = `${years} yr${years > 1 ? 's' : ''}${months > 0 ? ` ${months} mo` : ''}`;
  } else {
    ageDisplay = `${completedMonths} mo${days > 0 ? ` ${days} d` : ''}`;
  }

  return {
    years,
    months,
    days,
    totalMonths: completedMonths,
    fractionMonths: Number(fractionMonths.toFixed(2)),
    ageDisplay: ageDisplay || `${completedMonths} mo`,
  };
}

/**
 * Perform comprehensive WHO Growth Assessment on a specific child measurement.
 */
export function assessChildMeasurement({ child, measurement }) {
  if (!child || !measurement) {
    throw new Error('Both child profile and measurement record are required for WHO growth assessment.');
  }

  // 1. Calculate precise chronological age at measurement date
  const ageInfo = calculatePreciseAgeAtDate(child.dob || child.ageMonths, measurement.date);
  const ageMonths = ageInfo.totalMonths;
  const sex = (child.gender || 'male').toLowerCase();

  // 2. Select applicable WHO reference authority by age
  const isUnderFive = ageMonths <= AGE_BOUNDARIES.UNDER_FIVE_MAX_MONTHS;
  const activeReferenceMeta = isUnderFive
    ? WHO_STANDARDS_METADATA.underFive
    : WHO_STANDARDS_METADATA.schoolAge;

  // 3. Measurement preparation and protocol validation
  const recordedWeight = Number(measurement.weightKg);
  const recordedHeight = Number(measurement.heightCm);

  // Apply WHO length vs standing height convention
  const heightPrep = whoGrowthCalculator.applyLengthHeightConvention(
    recordedHeight,
    measurement.method,
    ageMonths
  );
  const effectiveHeight = heightPrep.effectiveHeightCm;

  // Compute BMI
  const bmiResult = whoGrowthCalculator.calculateBMI(recordedWeight, effectiveHeight);

  // 4. Indicator 1: Weight-for-Age (WFA)
  let wfaAssessment = null;
  if (!recordedWeight || isNaN(recordedWeight) || recordedWeight <= 0) {
    wfaAssessment = {
      indicator: 'WFA',
      name: INDICATOR_DEFINITIONS.WFA.name,
      available: false,
      reason: 'Weight measurement is missing or invalid.',
    };
  } else if (ageMonths > AGE_BOUNDARIES.WFA_MAX_MONTHS) {
    wfaAssessment = {
      indicator: 'WFA',
      name: INDICATOR_DEFINITIONS.WFA.name,
      available: false,
      reason: 'Weight-for-Age (WFA) is not calculated beyond 120 completed months (10 years) per WHO protocol. At this age, BMI-for-Age (BAZ) must be used.',
    };
  } else {
    const lmsRes = whoReferenceService.getReferenceLMS({
      indicator: 'wfa',
      sex,
      ageMonths,
    });
    if (lmsRes.available) {
      const zRes = whoGrowthCalculator.calculateLMSZScore(recordedWeight, lmsRes.lms, { indicator: 'WFA' });
      const classification = whoGrowthCalculator.classifyZScore(zRes.zScore, 'WFA', ageMonths);
      const plausibility = whoGrowthCalculator.checkBiologicalPlausibility(zRes.zScore, 'WFA');
      const referenceBands = whoGrowthCalculator.calculateReferenceBands(lmsRes.lms);

      wfaAssessment = {
        indicator: 'WFA',
        name: INDICATOR_DEFINITIONS.WFA.name,
        available: true,
        referenceName: lmsRes.referenceName,
        measuredValue: recordedWeight,
        unit: 'kg',
        zScore: zRes.zScore,
        rawZScore: zRes.rawZScore,
        lms: lmsRes.lms,
        referenceBands,
        classification,
        plausibility,
        description: INDICATOR_DEFINITIONS.WFA.description,
        explanation: `At age ${ageInfo.ageDisplay}, the median reference weight is ${referenceBands.median} kg. The child's weight of ${recordedWeight} kg corresponds to a z-score of ${zRes.zScore > 0 ? `+${zRes.zScore}` : zRes.zScore} SD (${classification.label}).`,
      };
    } else {
      wfaAssessment = {
        indicator: 'WFA',
        name: INDICATOR_DEFINITIONS.WFA.name,
        available: false,
        reason: lmsRes.reason,
      };
    }
  }

  // 5. Indicator 2: Height/Length-for-Age (HAZ/LFA)
  let hazAssessment = null;
  if (!effectiveHeight || isNaN(effectiveHeight) || effectiveHeight <= 0) {
    hazAssessment = {
      indicator: 'HAZ',
      name: INDICATOR_DEFINITIONS.HAZ.name,
      available: false,
      reason: 'Height/length measurement is missing or invalid.',
    };
  } else {
    const lmsHazRes = whoReferenceService.getReferenceLMS({
      indicator: 'hfa',
      sex,
      ageMonths,
    });
    if (lmsHazRes.available) {
      const zRes = whoGrowthCalculator.calculateLMSZScore(effectiveHeight, lmsHazRes.lms, { indicator: 'HAZ' });
      const classification = whoGrowthCalculator.classifyZScore(zRes.zScore, 'HAZ', ageMonths);
      const plausibility = whoGrowthCalculator.checkBiologicalPlausibility(zRes.zScore, 'HAZ');
      const referenceBands = whoGrowthCalculator.calculateReferenceBands(lmsHazRes.lms);

      hazAssessment = {
        indicator: 'HAZ',
        name: INDICATOR_DEFINITIONS.HAZ.name,
        available: true,
        referenceName: lmsHazRes.referenceName,
        measuredValue: effectiveHeight,
        originalValue: recordedHeight,
        heightAdjustment: heightPrep,
        unit: 'cm',
        zScore: zRes.zScore,
        rawZScore: zRes.rawZScore,
        lms: lmsHazRes.lms,
        referenceBands,
        classification,
        plausibility,
        description: INDICATOR_DEFINITIONS.HAZ.description,
        explanation: `At age ${ageInfo.ageDisplay}, the median reference stature is ${referenceBands.median} cm. The child's stature of ${effectiveHeight} cm corresponds to a z-score of ${zRes.zScore > 0 ? `+${zRes.zScore}` : zRes.zScore} SD (${classification.label}).`,
      };
    } else {
      hazAssessment = {
        indicator: 'HAZ',
        name: INDICATOR_DEFINITIONS.HAZ.name,
        available: false,
        reason: lmsHazRes.reason,
      };
    }
  }

  // 6. Indicator 3: Weight-for-Length/Height (WFH/WFL)
  let wfhAssessment = null;
  if (!recordedWeight || isNaN(recordedWeight) || recordedWeight <= 0 || !effectiveHeight || isNaN(effectiveHeight) || effectiveHeight <= 0) {
    wfhAssessment = {
      indicator: 'WFH',
      name: INDICATOR_DEFINITIONS.WFH.name,
      available: false,
      reason: 'Both weight and height/length measurements are required for Weight-for-Height/Length.',
    };
  } else if (!isUnderFive) {
    wfhAssessment = {
      indicator: 'WFH',
      name: INDICATOR_DEFINITIONS.WFH.name,
      available: false,
      reason: 'Weight-for-Height/Length is discontinued beyond 60 completed months (5 years) per WHO protocol. BMI-for-Age (BAZ) is the standard indicator for school-aged children.',
    };
  } else {
    const lmsWfhRes = whoReferenceService.getReferenceLMS({
      indicator: 'wfh',
      sex,
      ageMonths,
      statureCm: effectiveHeight,
    });
    if (lmsWfhRes.available) {
      const zRes = whoGrowthCalculator.calculateLMSZScore(recordedWeight, lmsWfhRes.lms, { indicator: 'WFH' });
      const classification = whoGrowthCalculator.classifyZScore(zRes.zScore, 'WFH', ageMonths);
      const plausibility = whoGrowthCalculator.checkBiologicalPlausibility(zRes.zScore, 'WFH');
      const referenceBands = whoGrowthCalculator.calculateReferenceBands(lmsWfhRes.lms);

      wfhAssessment = {
        indicator: 'WFH',
        name: INDICATOR_DEFINITIONS.WFH.name,
        available: true,
        referenceName: lmsWfhRes.referenceName,
        measuredValue: recordedWeight,
        statureEvaluatedCm: effectiveHeight,
        unit: 'kg',
        zScore: zRes.zScore,
        rawZScore: zRes.rawZScore,
        lms: lmsWfhRes.lms,
        referenceBands,
        classification,
        plausibility,
        description: INDICATOR_DEFINITIONS.WFH.description,
        explanation: `For an achieved stature of ${effectiveHeight} cm, the median reference weight is ${referenceBands.median} kg. The child's weight of ${recordedWeight} kg yields a z-score of ${zRes.zScore > 0 ? `+${zRes.zScore}` : zRes.zScore} SD (${classification.label}).`,
      };
    } else {
      wfhAssessment = {
        indicator: 'WFH',
        name: INDICATOR_DEFINITIONS.WFH.name,
        available: false,
        reason: lmsWfhRes.reason,
      };
    }
  }

  // 7. Indicator 4: BMI-for-Age (BAZ)
  let bazAssessment = null;
  if (bmiResult.isValid) {
    const lmsBazRes = whoReferenceService.getReferenceLMS({
      indicator: 'baz',
      sex,
      ageMonths,
    });
    if (lmsBazRes.available) {
      const zRes = whoGrowthCalculator.calculateLMSZScore(bmiResult.bmi, lmsBazRes.lms, { indicator: 'BAZ' });
      const classification = whoGrowthCalculator.classifyZScore(zRes.zScore, 'BAZ', ageMonths);
      const plausibility = whoGrowthCalculator.checkBiologicalPlausibility(zRes.zScore, 'BAZ');
      const referenceBands = whoGrowthCalculator.calculateReferenceBands(lmsBazRes.lms);

      bazAssessment = {
        indicator: 'BAZ',
        name: INDICATOR_DEFINITIONS.BAZ.name,
        available: true,
        referenceName: lmsBazRes.referenceName,
        measuredValue: bmiResult.bmi,
        unit: 'kg/m²',
        zScore: zRes.zScore,
        rawZScore: zRes.rawZScore,
        lms: lmsBazRes.lms,
        referenceBands,
        classification,
        plausibility,
        description: INDICATOR_DEFINITIONS.BAZ.description,
        explanation: `At age ${ageInfo.ageDisplay}, the median reference BMI is ${referenceBands.median} kg/m². The child's calculated BMI of ${bmiResult.bmi} kg/m² corresponds to a z-score of ${zRes.zScore > 0 ? `+${zRes.zScore}` : zRes.zScore} SD (${classification.label}).`,
      };
    } else {
      bazAssessment = {
        indicator: 'BAZ',
        name: INDICATOR_DEFINITIONS.BAZ.name,
        available: false,
        reason: lmsBazRes.reason,
      };
    }
  } else {
    bazAssessment = {
      indicator: 'BAZ',
      name: INDICATOR_DEFINITIONS.BAZ.name,
      available: false,
      reason: bmiResult.error || 'Unable to compute BMI due to missing weight or height.',
    };
  }

  // 8. Overall Assessment Package
  const indicators = {
    WFA: wfaAssessment,
    HAZ: hazAssessment,
    WFH: wfhAssessment,
    BAZ: bazAssessment,
  };

  const availableCount = Object.values(indicators).filter((i) => i.available).length;

  return {
    assessmentId: `ASM-${measurement.measurementId || measurement.id}`,
    assessmentDate: new Date().toISOString(),
    measurementDate: measurement.date,
    measurementId: measurement.measurementId || measurement.id,
    childRefId: child.refId,
    childName: child.name,
    gender: child.gender,
    ageMonths,
    ageDisplay: ageInfo.ageDisplay,
    activeReference: activeReferenceMeta,
    recordedValues: {
      weightKg: recordedWeight,
      heightCm: recordedHeight,
      method: measurement.method,
      heightAdjustment: heightPrep,
      bmi: bmiResult.bmi,
    },
    indicators,
    availableIndicatorsCount: availableCount,
    totalIndicatorsEvaluated: 4,
    // Preserve Phase 6B validation warnings & audit context
    validationStatus: measurement.validationStatus || 'VALID',
    validationWarnings: measurement.validationWarnings || [],
    isCorrected: measurement.isCorrected || false,
    revisionsCount: measurement.revisions ? measurement.revisions.length : 0,
    safetyNotice: 'A growth indicator is an epidemiological comparison against reference populations, not a standalone medical diagnosis. Assessment outcomes must be interpreted alongside clinical signs, dietary diversity, and maternal counsel.',
  };
}

/**
 * Generate standard reference curve coordinates for Recharts visualization.
 */
export function generateReferenceCurveData({ indicator, sex, currentAgeMonths, childValue }) {
  const isMale = (sex || '').toLowerCase().startsWith('m');
  const ind = indicator.toLowerCase();
  const points = [];

  // Generate curve from 0 to 24 months (or 0 to 60)
  const maxMonth = currentAgeMonths <= 24 ? 24 : 60;
  const step = maxMonth <= 24 ? 2 : 6;

  for (let m = 0; m <= maxMonth; m += step) {
    const lmsRes = whoReferenceService.getReferenceLMS({
      indicator: ind,
      sex: isMale ? 'male' : 'female',
      ageMonths: m,
    });

    if (lmsRes.available) {
      const bands = whoGrowthCalculator.calculateReferenceBands(lmsRes.lms);
      points.push({
        month: m,
        monthLabel: `${m}m`,
        median: bands.median,
        sdPos2: bands.sdPos2,
        sdPos1: bands.sdPos1,
        sdNeg1: bands.sdNeg1,
        sdNeg2: bands.sdNeg2,
        sdNeg3: bands.sdNeg3,
        // Plot child point if current age is within this step bucket
        childValue: Math.abs(m - currentAgeMonths) <= step / 2 ? childValue : null,
      });
    }
  }

  return points;
}

export const growthAssessmentService = {
  assessChildMeasurement,
  generateReferenceCurveData,
};

export default growthAssessmentService;
