const test = require('node:test');
const assert = require('node:assert');
const GrowthAssessmentService = require('../src/services/growthAssessmentService');

test('WHO Growth Assessment: Normal 12-month boy', () => {
  const result = GrowthAssessmentService.calculateAssessment({
    ageInMonths: 12,
    gender: 'male',
    weightKg: 9.68,
    heightCm: 75.75
  });

  assert.strictEqual(result.wazClassification, 'NORMAL');
  assert.strictEqual(result.hazClassification, 'NORMAL');
  assert.strictEqual(result.overallStatus, 'NORMAL');
  assert.strictEqual(result.isFlaggedForReferral, false);
});

test('WHO Growth Assessment: Severely Underweight / Wasting (SAM) child', () => {
  const result = GrowthAssessmentService.calculateAssessment({
    ageInMonths: 24,
    gender: 'female',
    weightKg: 6.2, // severely underweight for 24m girl (median is ~11.5kg)
    heightCm: 80.0
  });

  assert.strictEqual(result.wazClassification, 'SEVERELY_UNDERWEIGHT');
  assert.strictEqual(result.isFlaggedForReferral, true);
});

test('WHO Growth Assessment: Severely Stunted child', () => {
  const result = GrowthAssessmentService.calculateAssessment({
    ageInMonths: 36,
    gender: 'male',
    weightKg: 13.0,
    heightCm: 81.0 // median is ~96cm, -3 SD is around ~88cm
  });

  assert.strictEqual(result.hazClassification, 'SEVERELY_STUNTED');
});
