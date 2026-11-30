import { WHO_OFFICIAL_VELOCITY_TABLES, WHO_INTERVAL_WINDOWS } from '../src/services/growthTrajectoryConfig.js';

console.log('================================================================');
console.log('SUPOSHIT – PHASE 7B: FINAL REFERENCE COVERAGE ACCOUNTING AUDIT');
console.log('================================================================');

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

// 1. Account for Male rows
const maleTables = WHO_OFFICIAL_VELOCITY_TABLES.MALE;
assert(maleTables !== undefined, 'MALE tables must exist');

const male1m = maleTables['1_MONTH'];
const male2m = maleTables['2_MONTH'];
const male3m = maleTables['3_MONTH'];
const male4m = maleTables['4_MONTH'];
const male6m = maleTables['6_MONTH'];

assert(male1m.length === 12, `MALE 1_MONTH must have 12 entries (got ${male1m?.length})`);
assert(male2m.length === 23, `MALE 2_MONTH must have 23 entries (got ${male2m?.length})`);
assert(male3m.length === 22, `MALE 3_MONTH must have 22 entries (got ${male3m?.length})`);
assert(male4m.length === 21, `MALE 4_MONTH must have 21 entries (got ${male4m?.length})`);
assert(male6m.length === 19, `MALE 6_MONTH must have 19 entries (got ${male6m?.length})`);

// 2. Account for Female rows
const femaleTables = WHO_OFFICIAL_VELOCITY_TABLES.FEMALE;
assert(femaleTables !== undefined, 'FEMALE tables must exist');

const female1m = femaleTables['1_MONTH'];
const female2m = femaleTables['2_MONTH'];
const female3m = femaleTables['3_MONTH'];
const female4m = femaleTables['4_MONTH'];
const female6m = femaleTables['6_MONTH'];

assert(female1m.length === 12, `FEMALE 1_MONTH must have 12 entries (got ${female1m?.length})`);
assert(female2m.length === 23, `FEMALE 2_MONTH must have 23 entries (got ${female2m?.length})`);
assert(female3m.length === 22, `FEMALE 3_MONTH must have 22 entries (got ${female3m?.length})`);
assert(female4m.length === 21, `FEMALE 4_MONTH must have 21 entries (got ${female4m?.length})`);
assert(female6m.length === 19, `FEMALE 6_MONTH must have 19 entries (got ${female6m?.length})`);

// 3. Count Weight Reference Rows
let maleWeightRows = 0;
let femaleWeightRows = 0;
let maleLengthRows = 0;
let femaleLengthRows = 0;

for (const [windowKey, rows] of Object.entries(maleTables)) {
  const windowDef = WHO_INTERVAL_WINDOWS.find(w => w.id === windowKey);
  for (const row of rows) {
    // Check weight
    if (typeof row.minWeightIncrementKg === 'number' && !isNaN(row.minWeightIncrementKg)) {
      maleWeightRows++;
      assert(row.endAgeMonths - row.startAgeMonths === windowDef.intervalMonths,
        `MALE ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} interval matches ${windowDef.intervalMonths}m`);
      assert(typeof row.source === 'string' && row.source.length > 5,
        `MALE ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} has official source citation`);
    }
    // Check length
    if (typeof row.minLengthIncrementCm === 'number' && !isNaN(row.minLengthIncrementCm)) {
      maleLengthRows++;
      assert(row.endAgeMonths - row.startAgeMonths === windowDef.intervalMonths,
        `MALE length ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} interval matches`);
    } else {
      // Must be 1_MONTH where length is omitted
      assert(windowKey === '1_MONTH' && row.minLengthIncrementCm === null,
        `MALE ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} null length only in 1_MONTH`);
    }
  }
}

for (const [windowKey, rows] of Object.entries(femaleTables)) {
  const windowDef = WHO_INTERVAL_WINDOWS.find(w => w.id === windowKey);
  for (const row of rows) {
    // Check weight
    if (typeof row.minWeightIncrementKg === 'number' && !isNaN(row.minWeightIncrementKg)) {
      femaleWeightRows++;
      assert(row.endAgeMonths - row.startAgeMonths === windowDef.intervalMonths,
        `FEMALE ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} interval matches ${windowDef.intervalMonths}m`);
      assert(typeof row.source === 'string' && row.source.length > 5,
        `FEMALE ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} has official source citation`);
    }
    // Check length
    if (typeof row.minLengthIncrementCm === 'number' && !isNaN(row.minLengthIncrementCm)) {
      femaleLengthRows++;
      assert(row.endAgeMonths - row.startAgeMonths === windowDef.intervalMonths,
        `FEMALE length ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} interval matches`);
    } else {
      // Must be 1_MONTH where length is omitted
      assert(windowKey === '1_MONTH' && row.minLengthIncrementCm === null,
        `FEMALE ${windowKey} row ${row.startAgeMonths}-${row.endAgeMonths} null length only in 1_MONTH`);
    }
  }
}

const totalWeightRows = maleWeightRows + femaleWeightRows;
const totalLengthRows = maleLengthRows + femaleLengthRows;
const combinedTotalRows = totalWeightRows + totalLengthRows;

console.log('\n--- REFERENCE COVERAGE ACCOUNTING TOTALS ---');
console.log(`Male Weight Rows:      ${maleWeightRows} (expected 97)`);
console.log(`Female Weight Rows:    ${femaleWeightRows} (expected 97)`);
console.log(`Total Weight Rows:     ${totalWeightRows} (expected 194)`);
console.log(`Male Length Rows:      ${maleLengthRows} (expected 85)`);
console.log(`Female Length Rows:    ${femaleLengthRows} (expected 85)`);
console.log(`Total Length Rows:     ${totalLengthRows} (expected 170)`);
console.log(`COMBINED TOTAL ROWS:   ${combinedTotalRows} (expected 364)`);

assert(maleWeightRows === 97, `Male weight rows must be 97 (got ${maleWeightRows})`);
assert(femaleWeightRows === 97, `Female weight rows must be 97 (got ${femaleWeightRows})`);
assert(totalWeightRows === 194, `Total weight rows must be 194 (got ${totalWeightRows})`);

assert(maleLengthRows === 85, `Male length rows must be 85 (got ${maleLengthRows})`);
assert(femaleLengthRows === 85, `Female length rows must be 85 (got ${femaleLengthRows})`);
assert(totalLengthRows === 170, `Total length rows must be 170 (got ${totalLengthRows})`);

assert(combinedTotalRows === 364, `Combined total rows must be 364 (got ${combinedTotalRows})`);

console.log(`\nACCOUNTING VERIFICATION RESULT: ${passedTests} / ${totalTests} checks passed.`);
if (passedTests === totalTests) {
  console.log('STATUS: 100% PASS - ALL 364 REFERENCE ROWS VERIFIED!');
} else {
  process.exit(1);
}
