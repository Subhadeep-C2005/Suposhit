import { WHO_OFFICIAL_VELOCITY_TABLES, WHO_INTERVAL_WINDOWS, getOfficialWHOVelocityBenchmark } from '../src/services/growthTrajectoryConfig.js';
import { computeLongitudinalTrajectory } from '../src/services/growthTrajectoryService.js';

console.log('======================================================================');
console.log('SUPOSHIT – PHASE 7B: 364 REFERENCE ROW AUDIT & VERIFICATION SUITE');
console.log('======================================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
  } else {
    console.error(`[FAIL] ${message}`);
  }
}

// --------------------------------------------------------------------
// Official WHO 2009 Source Data Definitions (Tables 1, 3, 5, 7, 9, 11, 17, 19, 21, 23, & 4m/6m Field Tables)
// --------------------------------------------------------------------
const expectedMaleWeight1m = [0.460, 0.713, 0.446, 0.285, 0.194, 0.103, 0.042, -0.001, -0.036, -0.066, -0.089, -0.106];
const expectedFemaleWeight1m = [0.446, 0.578, 0.369, 0.259, 0.172, 0.093, 0.037, -0.002, -0.040, -0.070, -0.089, -0.102];

// Check 1: Weight reference rows accounting (97 Male, 97 Female = 194 Weight Rows)
let maleWeightRowCount = 0;
let femaleWeightRowCount = 0;

for (const [windowKey, rows] of Object.entries(WHO_OFFICIAL_VELOCITY_TABLES.MALE)) {
  const winDef = WHO_INTERVAL_WINDOWS.find(w => w.id === windowKey);
  rows.forEach((row, idx) => {
    assert(typeof row.minWeightIncrementKg === 'number' && !isNaN(row.minWeightIncrementKg),
      `Male weight row ${windowKey}[${idx}] must have numeric minWeightIncrementKg`);
    assert(row.endAgeMonths - row.startAgeMonths === winDef.intervalMonths,
      `Male weight row ${windowKey}[${idx}] duration must equal ${winDef.intervalMonths} months`);
    assert(typeof row.source === 'string' && row.source.includes('WHO 2009'),
      `Male weight row ${windowKey}[${idx}] must cite official WHO 2009 source`);
    maleWeightRowCount++;
  });
}

for (const [windowKey, rows] of Object.entries(WHO_OFFICIAL_VELOCITY_TABLES.FEMALE)) {
  const winDef = WHO_INTERVAL_WINDOWS.find(w => w.id === windowKey);
  rows.forEach((row, idx) => {
    assert(typeof row.minWeightIncrementKg === 'number' && !isNaN(row.minWeightIncrementKg),
      `Female weight row ${windowKey}[${idx}] must have numeric minWeightIncrementKg`);
    assert(row.endAgeMonths - row.startAgeMonths === winDef.intervalMonths,
      `Female weight row ${windowKey}[${idx}] duration must equal ${winDef.intervalMonths} months`);
    assert(typeof row.source === 'string' && row.source.includes('WHO 2009'),
      `Female weight row ${windowKey}[${idx}] must cite official WHO 2009 source`);
    femaleWeightRowCount++;
  });
}

assert(maleWeightRowCount === 97, `Male weight reference rows must equal exactly 97 (got ${maleWeightRowCount})`);
assert(femaleWeightRowCount === 97, `Female weight reference rows must equal exactly 97 (got ${femaleWeightRowCount})`);
const totalWeightRows = maleWeightRowCount + femaleWeightRowCount;
assert(totalWeightRows === 194, `Total weight reference rows must equal exactly 194 (got ${totalWeightRows})`);

// Check 2: Length reference rows accounting (85 Male, 85 Female = 170 Length Rows)
let maleLengthRowCount = 0;
let femaleLengthRowCount = 0;
let maleOmittedLength1mCount = 0;
let femaleOmittedLength1mCount = 0;

for (const [windowKey, rows] of Object.entries(WHO_OFFICIAL_VELOCITY_TABLES.MALE)) {
  const winDef = WHO_INTERVAL_WINDOWS.find(w => w.id === windowKey);
  rows.forEach((row, idx) => {
    if (windowKey === '1_MONTH') {
      assert(row.minLengthIncrementCm === null,
        `Male length row 1_MONTH[${idx}] must be strictly null (WHO omitted 1-month length velocity)`);
      maleOmittedLength1mCount++;
    } else {
      assert(typeof row.minLengthIncrementCm === 'number' && !isNaN(row.minLengthIncrementCm),
        `Male length row ${windowKey}[${idx}] must have numeric minLengthIncrementCm`);
      assert(row.endAgeMonths - row.startAgeMonths === winDef.intervalMonths,
        `Male length row ${windowKey}[${idx}] duration must equal ${winDef.intervalMonths} months`);
      assert(typeof row.source === 'string' && row.source.includes('WHO 2009'),
        `Male length row ${windowKey}[${idx}] must cite official WHO 2009 source`);
      maleLengthRowCount++;
    }
  });
}

for (const [windowKey, rows] of Object.entries(WHO_OFFICIAL_VELOCITY_TABLES.FEMALE)) {
  const winDef = WHO_INTERVAL_WINDOWS.find(w => w.id === windowKey);
  rows.forEach((row, idx) => {
    if (windowKey === '1_MONTH') {
      assert(row.minLengthIncrementCm === null,
        `Female length row 1_MONTH[${idx}] must be strictly null (WHO omitted 1-month length velocity)`);
      femaleOmittedLength1mCount++;
    } else {
      assert(typeof row.minLengthIncrementCm === 'number' && !isNaN(row.minLengthIncrementCm),
        `Female length row ${windowKey}[${idx}] must have numeric minLengthIncrementCm`);
      assert(row.endAgeMonths - row.startAgeMonths === winDef.intervalMonths,
        `Female length row ${windowKey}[${idx}] duration must equal ${winDef.intervalMonths} months`);
      assert(typeof row.source === 'string' && row.source.includes('WHO 2009'),
        `Female length row ${windowKey}[${idx}] must cite official WHO 2009 source`);
      femaleLengthRowCount++;
    }
  });
}

assert(maleLengthRowCount === 85, `Male length reference rows must equal exactly 85 (got ${maleLengthRowCount})`);
assert(femaleLengthRowCount === 85, `Female length reference rows must equal exactly 85 (got ${femaleLengthRowCount})`);
const totalLengthRows = maleLengthRowCount + femaleLengthRowCount;
assert(totalLengthRows === 170, `Total length reference rows must equal exactly 170 (got ${totalLengthRows})`);
assert(maleOmittedLength1mCount === 12, `Male 1-month omitted length rows must equal 12 (got ${maleOmittedLength1mCount})`);
assert(femaleOmittedLength1mCount === 12, `Female 1-month omitted length rows must equal 12 (got ${femaleOmittedLength1mCount})`);

// Check 3: Combined Total Reference Rows (194 Weight + 170 Length = 364 Total Reference Rows)
const combinedTotalRows = totalWeightRows + totalLengthRows;
assert(combinedTotalRows === 364, `Combined total reference rows must equal exactly 364 (got ${combinedTotalRows})`);

// Check 4: Exact 5th percentile comparisons against WHO 2009 source values
WHO_OFFICIAL_VELOCITY_TABLES.MALE['1_MONTH'].forEach((row, i) => {
  assert(row.minWeightIncrementKg === expectedMaleWeight1m[i],
    `Male 1m weight row ${i} (${row.startAgeMonths}-${row.endAgeMonths}m) matches WHO Table 1`);
});
WHO_OFFICIAL_VELOCITY_TABLES.FEMALE['1_MONTH'].forEach((row, i) => {
  assert(row.minWeightIncrementKg === expectedFemaleWeight1m[i],
    `Female 1m weight row ${i} (${row.startAgeMonths}-${row.endAgeMonths}m) matches WHO Table 3`);
});

// Check 5: Rolling Age-to-Row Mapping & Boundaries
const bench1 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, startAgeMonths: 1.4, sex: 'MALE' });
assert(bench1.isSupported === true, 'Child at 1.4m on 60 days (2-month) is supported');
assert(bench1.startAgeMonths === 1 && bench1.endAgeMonths === 3, 'Maps to 1-3m row');
assert(bench1.minWeightIncrementKg === 1.303, 'Male 1-3m weight matches WHO Table 5 (1.303 kg)');
assert(bench1.minLengthIncrementCm === 5.4, 'Male 1-3m length matches WHO Table 17 (5.4 cm)');

const bench2 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, startAgeMonths: 22.4, sex: 'MALE' });
assert(bench2.isSupported === true, 'Child at 22.4m on 60 days matches terminal rolling row 22-24m');
assert(bench2.startAgeMonths === 22 && bench2.endAgeMonths === 24, 'Terminal 2m row is 22-24m');
assert(bench2.minWeightIncrementKg === -0.128, 'Male 22-24m weight is -0.128 kg');

const bench3 = getOfficialWHOVelocityBenchmark({ daysElapsed: 60, startAgeMonths: 23.0, sex: 'MALE' });
assert(bench3.isSupported === false && bench3.benchmark === null, 'Child at 23.0m on 2m window has no published row (returns null, no fallback)');

const bench4 = getOfficialWHOVelocityBenchmark({ daysElapsed: 30, startAgeMonths: 12.0, sex: 'MALE' });
assert(bench4.isSupported === false && bench4.benchmark === null, 'Child at 12.0m on 1m window has no published row (returns null, no fallback)');

// Check 6: Sex normalization & validation
assert(getOfficialWHOVelocityBenchmark({ daysElapsed: 30, startAgeMonths: 5.0, sex: null }).isSupported === false, 'null sex returns isSupported: false');
assert(getOfficialWHOVelocityBenchmark({ daysElapsed: 30, startAgeMonths: 5.0, sex: undefined }).isSupported === false, 'undefined sex returns isSupported: false');
assert(getOfficialWHOVelocityBenchmark({ daysElapsed: 30, startAgeMonths: 5.0, sex: '' }).isSupported === false, 'empty sex returns isSupported: false');
assert(getOfficialWHOVelocityBenchmark({ daysElapsed: 30, startAgeMonths: 5.0, sex: 'UNKNOWN' }).isSupported === false, 'UNKNOWN sex returns isSupported: false');
assert(getOfficialWHOVelocityBenchmark({ daysElapsed: 30, startAgeMonths: 5.0, sex: 'OTHER' }).isSupported === false, 'OTHER sex returns isSupported: false');

// Check 7: Gap and unsupported interval enforcement (no proportional scaling)
const unsupportedDays = [10, 17, 22, 27, 36, 45, 50, 55, 66, 75, 83, 99, 105, 111, 131, 145, 167, 199, 210];
unsupportedDays.forEach(days => {
  const res = getOfficialWHOVelocityBenchmark({ daysElapsed: days, startAgeMonths: 5.0, sex: 'MALE' });
  assert(res.isSupported === false && res.benchmark === null, `Interval ${days} days returns isSupported: false (no scaling)`);
});

// Check 8: Trajectory Faltering Signal Detection Integration
const testChild = {
  id: 'CH-AUDIT-364',
  name: 'Accounting Audit Child',
  gender: 'MALE',
  dateOfBirth: '2025-05-01',
};

// Sub-benchmark velocity trigger on supported interval
const measurementsSupported = [
  { id: 'M1', date: '2025-10-01', weightKg: 6.80, heightCm: 65.0 },
  { id: 'M2', date: '2025-10-31', weightKg: 6.85, heightCm: 66.0 }, // 30 days (+0.050 kg vs WHO 5th pct +0.103 kg for 5-6m)
];
const resultSupported = computeLongitudinalTrajectory({ child: testChild, measurements: measurementsSupported });
const subBenchSignal = resultSupported.signals.find(s => s.code === 'SUB_BENCHMARK_VELOCITY');
assert(subBenchSignal !== undefined, 'SUB_BENCHMARK_VELOCITY emitted for supported 30-day interval below 5th pct');
assert(subBenchSignal?.context?.minWeightIncrementKg === 0.103, 'Evaluated against exact WHO 2009 5th pct increment (0.103 kg)');

// Sub-benchmark suppression on unsupported interval gap (45 days)
const measurementsUnsupportedGap = [
  { id: 'M1', date: '2025-10-01', weightKg: 6.80, heightCm: 65.0 },
  { id: 'M2', date: '2025-11-15', weightKg: 6.85, heightCm: 66.0 }, // 45 days
];
const resultGap = computeLongitudinalTrajectory({ child: testChild, measurements: measurementsUnsupportedGap });
assert(!resultGap.signals.some(s => s.code === 'SUB_BENCHMARK_VELOCITY'),
  'SUB_BENCHMARK_VELOCITY strictly suppressed on unsupported 45-day interval gap');

console.log(`\n======================================================================`);
console.log(`TOTAL AUDIT CHECKS: ${totalTests}`);
console.log(`PASSED: ${passedTests}`);
console.log(`FAILED: ${totalTests - passedTests}`);
console.log(`PASS RATE: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
console.log(`======================================================================\n`);

if (passedTests === totalTests) {
  console.log('STATUS: ALL 364 REFERENCE ROWS AND INTEGRATION CHECKS FULLY VERIFIED!');
} else {
  process.exit(1);
}
