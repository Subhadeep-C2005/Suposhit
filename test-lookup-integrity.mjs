/**
 * ============================================================================
 * SUPOSHIT – PHASE 7B FINAL WHO LOOKUP INTEGRITY TEST SUITE
 * ============================================================================
 * 
 * Verifies:
 * 1. Age-band matching for every supported interval (1-mo, 2-mo, 3-mo, 6-mo)
 * 2. Exact boundary handling (edges of age brackets; startAge vs endAge)
 * 3. Ages outside reference bands return isSupported: false, benchmark: null (ZERO fallback)
 * 4. Strict sex validation: no default-to-MALE; missing/unknown/invalid sex returns unsupported
 * 5. Unsupported sex or intervals suppress SUB_BENCHMARK_VELOCITY signal
 * 6. Clinical role separation: workers verify and refer; zero clinical diagnosis instructions
 */

import {
  WHO_INTERVAL_WINDOWS,
  WHO_OFFICIAL_VELOCITY_TABLES,
  WHO_VELOCITY_MAX_AGE_MONTHS,
  normalizeSupportedSex,
  matchWHOIntervalWindow,
  getOfficialWHOVelocityBenchmark,
  FALTERING_SIGNALS,
} from './src/services/growthTrajectoryConfig.js';
import {
  detectFalteringSignals,
} from './src/services/falteringDetectionEngine.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

console.log('============================================================');
console.log('SUPOSHIT: FINAL WHO LOOKUP INTEGRITY & BOUNDARY TEST SUITE');
console.log('============================================================\n');

// ----------------------------------------------------------------------------
// TEST 1: Strict Sex Validation (No Default-to-Male)
// ----------------------------------------------------------------------------
console.log('TEST 1: Strict Sex Validation (No Default-to-Male)');
{
  // Valid male inputs
  assert(normalizeSupportedSex('M') === 'MALE', "'M' normalizes to 'MALE'");
  assert(normalizeSupportedSex('male') === 'MALE', "'male' normalizes to 'MALE'");
  assert(normalizeSupportedSex('BOY') === 'MALE', "'BOY' normalizes to 'MALE'");

  // Valid female inputs
  assert(normalizeSupportedSex('F') === 'FEMALE', "'F' normalizes to 'FEMALE'");
  assert(normalizeSupportedSex('female') === 'FEMALE', "'female' normalizes to 'FEMALE'");
  assert(normalizeSupportedSex('GIRL') === 'FEMALE', "'GIRL' normalizes to 'FEMALE'");

  // Missing, unknown, or invalid sex
  assert(normalizeSupportedSex(null) === null, "null sex returns null");
  assert(normalizeSupportedSex(undefined) === null, "undefined sex returns null");
  assert(normalizeSupportedSex('') === null, "empty string returns null");
  assert(normalizeSupportedSex('U') === null, "'U' returns null (unsupported)");
  assert(normalizeSupportedSex('UNKNOWN') === null, "'UNKNOWN' returns null");
  assert(normalizeSupportedSex('OTHER') === null, "'OTHER' returns null");
  assert(normalizeSupportedSex('X') === null, "'X' returns null");

  // In getOfficialWHOVelocityBenchmark:
  const resNullSex = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 2, sex: null });
  assert(resNullSex.isSupported === false, 'null sex returns isSupported: false');
  assert(resNullSex.benchmark === null, 'null sex returns benchmark: null');
  assert(resNullSex.reason.includes('Sex is missing, unknown, or invalid'), 'null sex reason cites invalid sex');

  const resUnknownSex = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 2, sex: 'UNKNOWN' });
  assert(resUnknownSex.isSupported === false, "'UNKNOWN' sex returns isSupported: false");
  assert(resUnknownSex.benchmark === null, "'UNKNOWN' sex returns benchmark: null");

  // Confirm missing sex suppresses SUB_BENCHMARK_VELOCITY signal
  const visitsUnknownSex = [
    { id: 'V1', date: '2024-01-01', weightKg: 8.0, heightCm: 70.0, ageMonths: 8, interval: { hasPrevious: false } },
    {
      id: 'V2',
      date: '2024-01-31',
      weightKg: 8.05, // 50g gain over 30 days
      heightCm: 70.8,
      ageMonths: 9.0,
      interval: { hasPrevious: true, daysElapsed: 30, deltaWeightKg: 0.05, isIntervalValidForVelocity: true },
    },
  ];

  const detectionNoSex = detectFalteringSignals(visitsUnknownSex, { id: 'CHD-NOSEX', dob: '2023-05-01', sex: null });
  assert(
    !detectionNoSex.signals.some((s) => s.code === 'SUB_BENCHMARK_VELOCITY'),
    'SUB_BENCHMARK_VELOCITY is NOT emitted when child sex is null/missing (no default-to-male applied)'
  );

  const detectionUnknownSex = detectFalteringSignals(visitsUnknownSex, { id: 'CHD-UNKSEX', dob: '2023-05-01', sex: 'OTHER' });
  assert(
    !detectionUnknownSex.signals.some((s) => s.code === 'SUB_BENCHMARK_VELOCITY'),
    'SUB_BENCHMARK_VELOCITY is NOT emitted when child sex is "OTHER"'
  );
}

// ----------------------------------------------------------------------------
// TEST 2: Age-Band Matching & Exact Boundary Cases by Interval Type
// ----------------------------------------------------------------------------
console.log('\nTEST 2: Age-Band Matching & Exact Boundary Cases by Interval Type');
{
  // --------------------------------------------------------------------------
  // 1-MONTH INTERVALS (0 to 12 months published in WHO 2009 Table 1 & 3)
  // --------------------------------------------------------------------------
  // Lower bound boundary
  const b1m_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 0.0, sex: 'M' });
  assert(b1m_0.isSupported === true && b1m_0.startAgeMonths === 0 && b1m_0.endAgeMonths === 1, '1-mo: Age 0.0m matches 0-1m row');

  const b1m_0_99 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 0.99, sex: 'M' });
  assert(b1m_0_99.isSupported === true && b1m_0_99.startAgeMonths === 0 && b1m_0_99.endAgeMonths === 1, '1-mo: Age 0.99m matches 0-1m row');

  // Exact step to next row
  const b1m_1 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 1.0, sex: 'M' });
  assert(b1m_1.isSupported === true && b1m_1.startAgeMonths === 1 && b1m_1.endAgeMonths === 2, '1-mo: Age 1.0m matches 1-2m row');

  // Upper boundary of 1-month table (11-12m): onset age 11.x maps to 11-12m; onset age 12.0m has no 12-13m row
  const b1m_11_5 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 11.5, sex: 'M' });
  assert(b1m_11_5.isSupported === true && b1m_11_5.startAgeMonths === 11 && b1m_11_5.endAgeMonths === 12, '1-mo: Age 11.5m matches 11-12m row');

  const b1m_12_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 12.0, sex: 'M' });
  assert(b1m_12_0.isSupported === false && b1m_12_0.benchmark === null, '1-mo: Onset age 12.0m returns isSupported: false (last 1-mo row is 11-12m)');

  // OUTSIDE 1-MONTH PUBLISHED SPAN (> 12 months for 1-month intervals)
  // WHO 2009 does NOT publish 1-month intervals for > 12 months!
  const b1m_12_1 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 12.1, sex: 'M' });
  assert(b1m_12_1.isSupported === false, '1-mo: Age 12.1m returns isSupported: false (no 1-mo table exists > 12m)');
  assert(b1m_12_1.benchmark === null, '1-mo: Age 12.1m returns benchmark: null (ZERO fallback to 11-12m row)');
  assert(b1m_12_1.reason.includes('No published WHO velocity reference row exists'), '1-mo: Explicit reason cites no published row');

  const b1m_18 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 18.0, sex: 'M' });
  assert(b1m_18.isSupported === false, '1-mo: Age 18.0m with 1-month interval returns isSupported: false');
  assert(b1m_18.benchmark === null, '1-mo: Age 18.0m returns benchmark: null');

  // --------------------------------------------------------------------------
  // 2-MONTH INTERVALS (0 to 24 months published in WHO 2009 Table 5, 7, 17, 19)
  // --------------------------------------------------------------------------
  const b2m_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, ageMonths: 0.0, sex: 'M' });
  assert(b2m_0.isSupported === true && b2m_0.startAgeMonths === 0 && b2m_0.endAgeMonths === 2, '2-mo: Age 0.0m matches 0-2m row');

  const b2m_2 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, ageMonths: 2.0, sex: 'M' });
  assert(b2m_2.isSupported === true && b2m_2.startAgeMonths === 2 && b2m_2.endAgeMonths === 4, '2-mo: Age 2.0m matches 2-4m row');

  const b2m_12 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, ageMonths: 12.0, sex: 'M' });
  assert(b2m_12.isSupported === true && b2m_12.startAgeMonths === 12 && b2m_12.endAgeMonths === 14, '2-mo: Onset age 12.0m matches 12-14m row (WHO 2009 Table 5 & 17)');

  const b2m_22 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, ageMonths: 22.0, sex: 'M' });
  assert(b2m_22.isSupported === true && b2m_22.startAgeMonths === 22 && b2m_22.endAgeMonths === 24, '2-mo: Onset age 22.0m matches final 22-24m row');

  // Outside 2-month published span (onset > 22m / age > 24 months)
  const b2m_23_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, ageMonths: 23.0, sex: 'M' });
  assert(b2m_23_0.isSupported === false, '2-mo: Onset age 23.0m returns isSupported: false (final 2-mo row is 22-24m)');
  assert(b2m_23_0.benchmark === null, '2-mo: Onset age 23.0m returns benchmark: null (ZERO fallback)');

  // --------------------------------------------------------------------------
  // 3-MONTH INTERVALS (0 to 24 months published in WHO 2009 Table 9 & 11)
  // --------------------------------------------------------------------------
  const b3m_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 0.0, sex: 'M' });
  assert(b3m_0.isSupported === true && b3m_0.startAgeMonths === 0 && b3m_0.endAgeMonths === 3, '3-mo: Age 0.0m matches 0-3m row');

  const b3m_6 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 6.0, sex: 'M' });
  assert(b3m_6.isSupported === true && b3m_6.startAgeMonths === 6 && b3m_6.endAgeMonths === 9, '3-mo: Age 6.0m matches 6-9m row');

  const b3m_21 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 21.0, sex: 'M' });
  assert(b3m_21.isSupported === true && b3m_21.startAgeMonths === 21 && b3m_21.endAgeMonths === 24, '3-mo: Age 21.0m matches 21-24m row');

  const b3m_24_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 24.0, sex: 'M' });
  assert(b3m_24_0.isSupported === false && b3m_24_0.benchmark === null, '3-mo: Onset age 24.0m returns isSupported: false (final 3-mo row is 21-24m)');

  // Outside 3-month published span (> 24 months)
  const b3m_24_1 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 24.1, sex: 'M' });
  assert(b3m_24_1.isSupported === false, '3-mo: Age 24.1m returns isSupported: false (> 24 months limit)');
  assert(b3m_24_1.benchmark === null, '3-mo: Age 24.1m returns benchmark: null');

  // --------------------------------------------------------------------------
  // 6-MONTH INTERVALS (0 to 24 months published in WHO 2009 Table 22 & 34)
  // --------------------------------------------------------------------------
  const b6m_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 180, ageMonths: 0.0, sex: 'M' });
  assert(b6m_0.isSupported === true && b6m_0.startAgeMonths === 0 && b6m_0.endAgeMonths === 6, '6-mo: Age 0.0m matches 0-6m row');

  const b6m_12 = getOfficialWHOVelocityBenchmark({ daysElapsed: 180, ageMonths: 12.0, sex: 'M' });
  assert(b6m_12.isSupported === true && b6m_12.startAgeMonths === 12 && b6m_12.endAgeMonths === 18, '6-mo: Age 12.0m matches 12-18m row');

  const b6m_18 = getOfficialWHOVelocityBenchmark({ daysElapsed: 180, ageMonths: 18.0, sex: 'M' });
  assert(b6m_18.isSupported === true && b6m_18.startAgeMonths === 18 && b6m_18.endAgeMonths === 24, '6-mo: Onset age 18.0m matches final 18-24m row');

  const b6m_24_0 = getOfficialWHOVelocityBenchmark({ daysElapsed: 180, ageMonths: 24.0, sex: 'M' });
  assert(b6m_24_0.isSupported === false && b6m_24_0.benchmark === null, '6-mo: Onset age 24.0m returns isSupported: false (final 6-mo row is 18-24m)');

  const b6m_24_1 = getOfficialWHOVelocityBenchmark({ daysElapsed: 180, ageMonths: 24.1, sex: 'M' });
  assert(b6m_24_1.isSupported === false, '6-mo: Age 24.1m returns isSupported: false (> 24 months limit)');
  assert(b6m_24_1.benchmark === null, '6-mo: Age 24.1m returns benchmark: null');
}

// ----------------------------------------------------------------------------
// TEST 3: Sex-Specific Differentiation Verification
// ----------------------------------------------------------------------------
console.log('\nTEST 3: Sex-Specific Differentiation Verification');
{
  // Verify Boys vs Girls 1-mo (0-1m) against WHO 2009 Table 1 & Table 3 (5th percentile)
  const b = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 0.5, sex: 'MALE' });
  const g = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, ageMonths: 0.5, sex: 'FEMALE' });
  assert(b.minWeightIncrementKg === 0.460, 'Boys 0-1m weight increment is 0.460 kg (WHO 2009 Table 1)');
  assert(g.minWeightIncrementKg === 0.446, 'Girls 0-1m weight increment is 0.446 kg (WHO 2009 Table 3)');
  assert(b.minWeightIncrementKg !== g.minWeightIncrementKg, 'Boys and Girls have distinct reference values (no unisex consolidation)');

  // Verify Boys vs Girls 3-mo (3-6m) against WHO 2009 Table 9, 11, 21, 23 (5th percentile)
  const b3 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 3.5, sex: 'MALE' });
  const g3 = getOfficialWHOVelocityBenchmark({ daysElapsed: 91, ageMonths: 3.5, sex: 'FEMALE' });
  assert(b3.minWeightIncrementKg === 0.940, 'Boys 3-6m weight increment is 0.940 kg (WHO 2009 Table 9)');
  assert(g3.minWeightIncrementKg === 0.913, 'Girls 3-6m weight increment is 0.913 kg (WHO 2009 Table 11)');
  assert(b3.minLengthIncrementCm === 4.4, 'Boys 3-6m length increment is 4.4 cm (WHO 2009 Table 21)');
  assert(g3.minLengthIncrementCm === 4.2, 'Girls 3-6m length increment is 4.2 cm (WHO 2009 Table 23)');
}

// ----------------------------------------------------------------------------
// TEST 4: Clinical Role Boundaries Verification
// ----------------------------------------------------------------------------
console.log('\nTEST 4: Clinical Role Boundaries in Anganwadi Instructions');
{
  const rules = Object.values(FALTERING_SIGNALS);
  let compliant = true;

  for (const r of rules) {
    for (const text of r.workerGuidance) {
      const lower = text.toLowerCase();
      if (
        lower.includes('bilateral pitting edema') ||
        lower.includes('diagnose') ||
        lower.includes('clinical examination of illness')
      ) {
        compliant = false;
        console.error(`Non-compliant instruction in ${r.code}: ${text}`);
      }
    }
  }

  assert(compliant, 'All 11 surveillance rules contain zero clinical diagnosis/edema instructions');
}

// ----------------------------------------------------------------------------
// TEST SUMMARY
// ----------------------------------------------------------------------------
console.log('\n============================================================');
console.log(`LOOKUP INTEGRITY VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
console.log('============================================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
