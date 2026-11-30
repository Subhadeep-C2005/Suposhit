/**
 * WHO Child Growth Standards LMS tables reference values
 * Age ranges: 0-60 months
 * LMS parameters:
 * L: Box-Cox power transformation parameter
 * M: Median
 * S: Coefficient of variation
 * 
 * Z-score = [((y / M)^L) - 1] / (L * S), for L != 0
 * Z-score = ln(y / M) / S, for L == 0
 */

// Selected WHO reference standards for Boys and Girls (0-60 months)
const WHO_TABLES = {
  // Weight-for-Age (Boys)
  wfa_boys: [
    { month: 0, L: 0.3487, M: 3.3464, S: 0.14602 },
    { month: 6, L: 0.0532, M: 7.9348, S: 0.11979 },
    { month: 12, L: -0.0654, M: 9.6763, S: 0.11183 },
    { month: 24, L: -0.1601, M: 12.151, S: 0.10825 },
    { month: 36, L: -0.1983, M: 14.338, S: 0.11218 },
    { month: 48, L: -0.2185, M: 16.331, S: 0.11721 },
    { month: 60, L: -0.2291, M: 18.252, S: 0.12261 }
  ],
  // Weight-for-Age (Girls)
  wfa_girls: [
    { month: 0, L: 0.3809, M: 3.2322, S: 0.14171 },
    { month: 6, L: 0.1408, M: 7.2974, S: 0.12066 },
    { month: 12, L: 0.0235, M: 8.9485, S: 0.11475 },
    { month: 24, L: -0.0898, M: 11.482, S: 0.11438 },
    { month: 36, L: -0.1425, M: 13.854, S: 0.11929 },
    { month: 48, L: -0.1705, M: 16.071, S: 0.12513 },
    { month: 60, L: -0.1866, M: 18.236, S: 0.13115 }
  ],
  // Length/Height-for-Age (Boys)
  hfa_boys: [
    { month: 0, L: 1, M: 49.8842, S: 0.03795 },
    { month: 6, L: 1, M: 67.6236, S: 0.03548 },
    { month: 12, L: 1, M: 75.7486, S: 0.03554 },
    { month: 24, L: 1, M: 87.1200, S: 0.03738 },
    { month: 36, L: 1, M: 96.1158, S: 0.03964 },
    { month: 48, L: 1, M: 103.310, S: 0.04163 },
    { month: 60, L: 1, M: 110.021, S: 0.04328 }
  ],
  // Length/Height-for-Age (Girls)
  hfa_girls: [
    { month: 0, L: 1, M: 49.1477, S: 0.03790 },
    { month: 6, L: 1, M: 65.7311, S: 0.03578 },
    { month: 12, L: 1, M: 74.0205, S: 0.03608 },
    { month: 24, L: 1, M: 85.7000, S: 0.03828 },
    { month: 36, L: 1, M: 95.0747, S: 0.04068 },
    { month: 48, L: 1, M: 102.700, S: 0.04279 },
    { month: 60, L: 1, M: 109.412, S: 0.04456 }
  ]
};

function interpolateLMS(table, month) {
  if (month <= table[0].month) return table[0];
  if (month >= table[table.length - 1].month) return table[table.length - 1];

  for (let i = 0; i < table.length - 1; i++) {
    const current = table[i];
    const next = table[i + 1];
    if (month >= current.month && month <= next.month) {
      const ratio = (month - current.month) / (next.month - current.month);
      return {
        L: current.L + (next.L - current.L) * ratio,
        M: current.M + (next.M - current.M) * ratio,
        S: current.S + (next.S - current.S) * ratio
      };
    }
  }
  return table[0];
}

function calculateZScore(value, L, M, S) {
  if (L === 0) {
    return Math.log(value / M) / S;
  }
  const z = (Math.pow(value / M, L) - 1) / (L * S);
  return parseFloat(z.toFixed(2));
}

class GrowthAssessmentService {
  /**
   * Assesses child growth based on WHO Standards
   * @param {Object} params
   * @param {number} params.ageInMonths
   * @param {string} params.gender ('male' | 'female')
   * @param {number} params.weightKg
   * @param {number} params.heightCm
   */
  static calculateAssessment({ ageInMonths, gender, weightKg, heightCm }) {
    const isBoy = gender === 'male';

    // 1. Weight-for-Age (WAZ)
    const wfaTable = isBoy ? WHO_TABLES.wfa_boys : WHO_TABLES.wfa_girls;
    const wfaParams = interpolateLMS(wfaTable, ageInMonths);
    const waz = calculateZScore(weightKg, wfaParams.L, wfaParams.M, wfaParams.S);

    let wazClassification = 'NORMAL';
    if (waz < -3) wazClassification = 'SEVERELY_UNDERWEIGHT';
    else if (waz < -2) wazClassification = 'MODERATELY_UNDERWEIGHT';
    else if (waz > 2) wazClassification = 'OVERWEIGHT';

    // 2. Height-for-Age (HAZ)
    const hfaTable = isBoy ? WHO_TABLES.hfa_boys : WHO_TABLES.hfa_girls;
    const hfaParams = interpolateLMS(hfaTable, ageInMonths);
    const haz = calculateZScore(heightCm, hfaParams.L, hfaParams.M, hfaParams.S);

    let hazClassification = 'NORMAL';
    if (haz < -3) hazClassification = 'SEVERELY_STUNTED';
    else if (haz < -2) hazClassification = 'MODERATELY_STUNTED';
    else if (haz > 2) hazClassification = 'TALL';

    // 3. Weight-for-Height (WHZ / Wasting) & BMI
    const heightInMeters = heightCm / 100;
    const bmi = weightKg / (heightInMeters * heightInMeters);
    // Standard estimation of WHZ
    const expectedWeight = wfaParams.M * (heightCm / hfaParams.M);
    const whz = parseFloat(((weightKg - expectedWeight) / (expectedWeight * 0.1)).toFixed(2));

    let whzClassification = 'NORMAL';
    if (whz < -3) whzClassification = 'SAM'; // Severe Acute Malnutrition
    else if (whz < -2) whzClassification = 'MAM'; // Moderate Acute Malnutrition
    else if (whz > 3) whzClassification = 'OBESE';
    else if (whz > 2) whzClassification = 'OVERWEIGHT';

    // Overall Status
    let overallStatus = 'NORMAL';
    let isFlaggedForReferral = false;

    if (whzClassification === 'SAM' || wazClassification === 'SEVERELY_UNDERWEIGHT') {
      overallStatus = 'SAM';
      isFlaggedForReferral = true;
    } else if (whzClassification === 'MAM' || wazClassification === 'MODERATELY_UNDERWEIGHT') {
      overallStatus = 'MAM';
    } else if (hazClassification.includes('STUNTED')) {
      overallStatus = hazClassification;
    } else if (whzClassification === 'OVERWEIGHT' || whzClassification === 'OBESE') {
      overallStatus = whzClassification;
    }

    return {
      referenceStandard: 'WHO_CHILD_GROWTH_STANDARDS_2006',
      waz,
      wazClassification,
      haz,
      hazClassification,
      whz,
      whzClassification,
      bmi: parseFloat(bmi.toFixed(2)),
      overallStatus,
      isFlaggedForReferral
    };
  }
}

module.exports = GrowthAssessmentService;
