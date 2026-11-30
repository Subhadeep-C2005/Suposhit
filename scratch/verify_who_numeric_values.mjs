import fs from 'fs';
import path from 'path';
import { WHO_OFFICIAL_VELOCITY_TABLES } from '../src/services/growthTrajectoryConfig.js';

console.log('======================================================================');
console.log('SUPOSHIT – PHASE 7B: FINAL WHO NUMERIC SOURCE-VALUE VERIFICATION');
console.log('======================================================================\n');

// Load independent fixtures
const fixturePath = path.resolve('src/data/whoVelocityIndependentFixtures.json');
const fixtures = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));

let weightChecked = 0;
let weightPassed = 0;
let weightDiscrepancies = [];

let lengthChecked = 0;
let lengthPassed = 0;
let lengthDiscrepancies = [];

let nullLengthChecked = 0;
let nullLengthPassed = 0;
let nullLengthDiscrepancies = [];

// 1. Verify 194 Weight Rows
console.log('--- 1. VERIFYING 194 WEIGHT REFERENCE ROWS ---');
for (const fix of fixtures.weightFixtures) {
  weightChecked++;
  const table = WHO_OFFICIAL_VELOCITY_TABLES[fix.sex]?.[fix.intervalKey];
  if (!table) {
    weightDiscrepancies.push({
      id: fix.id,
      indicator: 'WEIGHT',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      startAgeMonths: fix.startAgeMonths,
      endAgeMonths: fix.endAgeMonths,
      expected: fix.expected5thPct,
      actual: undefined,
      diff: null,
      error: 'Missing interval table in implementation'
    });
    continue;
  }

  const row = table.find(r => r.startAgeMonths === fix.startAgeMonths);
  if (!row) {
    weightDiscrepancies.push({
      id: fix.id,
      indicator: 'WEIGHT',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      startAgeMonths: fix.startAgeMonths,
      endAgeMonths: fix.endAgeMonths,
      expected: fix.expected5thPct,
      actual: undefined,
      diff: null,
      error: `No row starting at age ${fix.startAgeMonths}m`
    });
    continue;
  }

  // Verify boundaries
  const boundaryMatch = row.startAgeMonths === fix.startAgeMonths && row.endAgeMonths === fix.endAgeMonths;
  const durationMatch = (row.endAgeMonths - row.startAgeMonths) === fix.durationMonths;
  const actualValue = row.minWeightIncrementKg;
  const diff = Number((actualValue - fix.expected5thPct).toFixed(6));
  const isMatch = boundaryMatch && durationMatch && Math.abs(diff) < 0.0001;

  if (isMatch) {
    weightPassed++;
  } else {
    weightDiscrepancies.push({
      id: fix.id,
      indicator: 'WEIGHT',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      ageWindow: `${fix.startAgeMonths}-${fix.endAgeMonths}m`,
      expected: fix.expected5thPct,
      actual: actualValue,
      diff,
      boundaryMatch,
      durationMatch,
      sourceFile: fix.sourceFile
    });
  }
}
console.log(`Weight Verification: ${weightPassed} / ${weightChecked} passed.`);

// 2. Verify 170 Length Rows
console.log('\n--- 2. VERIFYING 170 LENGTH REFERENCE ROWS ---');
for (const fix of fixtures.lengthFixtures) {
  lengthChecked++;
  const table = WHO_OFFICIAL_VELOCITY_TABLES[fix.sex]?.[fix.intervalKey];
  if (!table) {
    lengthDiscrepancies.push({
      id: fix.id,
      indicator: 'LENGTH',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      startAgeMonths: fix.startAgeMonths,
      endAgeMonths: fix.endAgeMonths,
      expected: fix.expected5thPct,
      actual: undefined,
      diff: null,
      error: 'Missing interval table in implementation'
    });
    continue;
  }

  const row = table.find(r => r.startAgeMonths === fix.startAgeMonths);
  if (!row) {
    lengthDiscrepancies.push({
      id: fix.id,
      indicator: 'LENGTH',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      startAgeMonths: fix.startAgeMonths,
      endAgeMonths: fix.endAgeMonths,
      expected: fix.expected5thPct,
      actual: undefined,
      diff: null,
      error: `No row starting at age ${fix.startAgeMonths}m`
    });
    continue;
  }

  // Verify boundaries
  const boundaryMatch = row.startAgeMonths === fix.startAgeMonths && row.endAgeMonths === fix.endAgeMonths;
  const durationMatch = (row.endAgeMonths - row.startAgeMonths) === fix.durationMonths;
  const actualValue = row.minLengthIncrementCm;
  const diff = Number((actualValue - fix.expected5thPct).toFixed(6));
  const isMatch = boundaryMatch && durationMatch && Math.abs(diff) < 0.0001;

  if (isMatch) {
    lengthPassed++;
  } else {
    lengthDiscrepancies.push({
      id: fix.id,
      indicator: 'LENGTH',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      ageWindow: `${fix.startAgeMonths}-${fix.endAgeMonths}m`,
      expected: fix.expected5thPct,
      actual: actualValue,
      diff,
      boundaryMatch,
      durationMatch,
      sourceFile: fix.sourceFile
    });
  }
}
console.log(`Length Verification: ${lengthPassed} / ${lengthChecked} passed.`);

// 3. Verify 24 Null Length Exclusions (1-Month increments)
console.log('\n--- 3. VERIFYING 24 NULL LENGTH EXCLUSIONS (1-MONTH) ---');
for (const fix of fixtures.nullLengthExclusions) {
  nullLengthChecked++;
  const table = WHO_OFFICIAL_VELOCITY_TABLES[fix.sex]?.[fix.intervalKey];
  const row = table?.find(r => r.startAgeMonths === fix.startAgeMonths);
  const isNull = row?.minLengthIncrementCm === null;
  if (isNull) {
    nullLengthPassed++;
  } else {
    nullLengthDiscrepancies.push({
      id: fix.id,
      indicator: 'LENGTH',
      sex: fix.sex,
      intervalKey: fix.intervalKey,
      ageWindow: `${fix.startAgeMonths}-${fix.endAgeMonths}m`,
      expected: null,
      actual: row?.minLengthIncrementCm,
      error: '1-month length increment was not null'
    });
  }
}
console.log(`Null Exclusions Verification: ${nullLengthPassed} / ${nullLengthChecked} passed.`);

// Summary Calculations
const totalNumericChecked = weightChecked + lengthChecked;
const totalNumericPassed = weightPassed + lengthPassed;
const totalDiscrepancies = weightDiscrepancies.length + lengthDiscrepancies.length + nullLengthDiscrepancies.length;

console.log('\n======================================================================');
console.log('FINAL NUMERIC VERIFICATION SUMMARY');
console.log('======================================================================');
console.log(`Weight rows checked:            ${weightChecked} (Expected: 194)`);
console.log(`Weight rows passed:             ${weightPassed}`);
console.log(`Length rows checked:            ${lengthChecked} (Expected: 170)`);
console.log(`Length rows passed:             ${lengthPassed}`);
console.log(`Combined numeric comparisons:   ${totalNumericChecked} (Expected: 364)`);
console.log(`Combined numeric passed:        ${totalNumericPassed}`);
console.log(`Null exclusions checked:        ${nullLengthChecked} (Expected: 24)`);
console.log(`Null exclusions passed:         ${nullLengthPassed}`);
console.log(`Total failures / discrepancies: ${totalDiscrepancies}`);
console.log('======================================================================');

if (totalDiscrepancies > 0) {
  console.error('\nDISCREPANCY DETAILS:');
  console.error(JSON.stringify({ weightDiscrepancies, lengthDiscrepancies, nullLengthDiscrepancies }, null, 2));
  process.exit(1);
} else {
  console.log('\nSTATUS: 100% PERFECT MATCH AGAINST OFFICIAL WHO 2009 SOURCE BENCHMARKS!');
}
