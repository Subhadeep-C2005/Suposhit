/**
 * ============================================================================
 * SUPOSHIT – WHO INDEPENDENT NUMERICAL VERIFICATION RUNNER (PHASE 7A)
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';
import { whoReferenceService } from './src/services/whoReferenceService.js';
import {
  calculateLMSZScore,
  applyLengthHeightConvention,
} from './src/services/whoGrowthCalculator.js';

console.log('='.repeat(80));
console.log('SUPOSHIT: WHO INDEPENDENT NUMERICAL VERIFICATION SUITE');
console.log('='.repeat(80));

const fixturesPath = path.resolve('src/data/whoIndependentTestFixtures.json');
const fixtures = JSON.parse(fs.readFileSync(fixturesPath, 'utf-8'));

let passed = 0;
let failed = 0;
const results = [];

for (const fixture of fixtures) {
  const { id, description, type, expected, citation } = fixture;

  try {
    if (type === 'convention') {
      const outcome = applyLengthHeightConvention(
        fixture.recordedHeightCm,
        fixture.recordedMethod,
        fixture.ageMonths
      );

      const isPass =
        outcome.adjusted === expected.adjusted &&
        outcome.adjustmentCm === expected.adjustmentCm &&
        Math.abs(outcome.effectiveHeightCm - expected.effectiveHeightCm) < 0.05 &&
        outcome.adjustmentType === expected.adjustmentType;

      if (isPass) {
        passed++;
        results.push({ id, status: 'PASS', description, details: outcome });
        console.log(`[PASS] ${id} - ${description}`);
      } else {
        failed++;
        results.push({ id, status: 'FAIL', description, expected, actual: outcome });
        console.error(`[FAIL] ${id} - Expected:`, expected, 'Actual:', outcome);
      }
      continue;
    }

    if (type === 'extremeTail') {
      const lmsRes = whoReferenceService.getReferenceLMS({
        indicator: fixture.indicator,
        sex: fixture.sex,
        ageMonths: fixture.ageMonths,
      });

      const calc = calculateLMSZScore(fixture.measure, lmsRes.lms, {
        indicator: fixture.indicator,
        applyAdjustedTail: true,
      });

      let isPass = calc.isValid;
      if (expected.zLessThan !== undefined) isPass = isPass && calc.zScore < expected.zLessThan;
      if (expected.zGreaterThan !== undefined) isPass = isPass && calc.zScore > expected.zGreaterThan;

      if (isPass) {
        passed++;
        results.push({ id, status: 'PASS', description, zScore: calc.zScore });
        console.log(`[PASS] ${id} - zScore: ${calc.zScore} (${description})`);
      } else {
        failed++;
        results.push({ id, status: 'FAIL', description, expected, actual: calc });
        console.error(`[FAIL] ${id} - Expected:`, expected, 'Actual:', calc);
      }
      continue;
    }

    // Standard LMS or Restriction test
    const lmsRes = whoReferenceService.getReferenceLMS({
      indicator: fixture.indicator,
      sex: fixture.sex,
      ageMonths: fixture.ageMonths,
      statureCm: fixture.statureCm,
    });

    if (expected.available === false) {
      const isPass =
        lmsRes.available === false &&
        (!expected.reasonContains || (lmsRes.reason && lmsRes.reason.includes(expected.reasonContains)));

      if (isPass) {
        passed++;
        results.push({ id, status: 'PASS', description, reason: lmsRes.reason });
        console.log(`[PASS] ${id} - Successfully restricted: "${lmsRes.reason}"`);
      } else {
        failed++;
        results.push({ id, status: 'FAIL', description, expected, actual: lmsRes });
        console.error(`[FAIL] ${id} - Expected restricted, but got:`, lmsRes);
      }
      continue;
    }

    // Calculate z-score
    const calc = calculateLMSZScore(fixture.measure, lmsRes.lms, {
      indicator: fixture.indicator,
      applyAdjustedTail: true,
    });

    const error = Math.abs(calc.zScore - expected.zScore);
    const tol = fixture.toleranceSD || 0.1;
    const isPass = calc.isValid && error <= tol;

    if (isPass) {
      passed++;
      results.push({
        id,
        status: 'PASS',
        description,
        expectedZ: expected.zScore,
        actualZ: calc.zScore,
        error: Number(error.toFixed(4)),
        tolerance: tol,
      });
      console.log(
        `[PASS] ${id}: Expected ${expected.zScore} SD, Got ${calc.zScore} SD (Error: ${error.toFixed(4)} SD <= ${tol} SD)`
      );
    } else {
      failed++;
      results.push({
        id,
        status: 'FAIL',
        description,
        expectedZ: expected.zScore,
        actualZ: calc.zScore,
        error: Number(error.toFixed(4)),
        tolerance: tol,
      });
      console.error(
        `[FAIL] ${id}: Expected ${expected.zScore} SD, Got ${calc.zScore} SD (Error: ${error.toFixed(4)} SD > ${tol} SD)`
      );
    }
  } catch (err) {
    failed++;
    results.push({ id, status: 'ERROR', description, error: err.message });
    console.error(`[ERROR] ${id} threw exception:`, err);
  }
}

console.log('='.repeat(80));
console.log(`SUMMARY: Total: ${fixtures.length} | Passed: ${passed} | Failed: ${failed}`);
console.log('='.repeat(80));

if (failed > 0) {
  process.exit(1);
} else {
  console.log('ALL INDEPENDENT WHO NUMERICAL TESTS PASSED PERFECTLY!');
  process.exit(0);
}
