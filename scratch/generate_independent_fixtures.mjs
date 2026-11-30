import fs from 'fs';
import path from 'path';

// Raw independent data transcribed directly from WHO 2009 Tables and Field Tables
const rawSourceData = {
  WEIGHT: {
    MALE: {
      '1_MONTH': {
        sourceFile: 'w_vel_boys_1month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 1 (pp. 24-25)',
        unit: 'kg',
        rawGramValues: [460, 713, 446, 285, 194, 103, 42, -1, -36, -66, -89, -106]
      },
      '2_MONTH': {
        sourceFile: 'w_vel_boys_2month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 5 (pp. 32-33)',
        unit: 'kg',
        rawGramValues: [1443, 1303, 884, 642, 466, 330, 238, 172, 115, 67, 30, -2, -31, -58, -75, -84, -90, -97, -104, -111, -118, -123, -128]
      },
      '3_MONTH': {
        sourceFile: 'w_vel_boys_3month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 9 (pp. 40-41)',
        unit: 'kg',
        rawGramValues: [2083, 1733, 1284, 940, 707, 550, 436, 346, 271, 210, 159, 119, 88, 65, 49, 38, 32, 28, 26, 24, 19, 10]
      },
      '4_MONTH': {
        sourceFile: 'w_vel_boys_4month_perc.xlsx',
        sourceTable: 'WHO 2009 4-month Field Tables (pp. 48-49)',
        unit: 'kg',
        rawGramValues: [2603, 2138, 1554, 1181, 933, 744, 602, 486, 401, 334, 280, 231, 199, 183, 175, 171, 167, 163, 159, 157, 157]
      },
      '6_MONTH': {
        sourceFile: 'w_vel_boys_6month_perc.xlsx',
        sourceTable: 'WHO 2009 6-month Field Tables (pp. 56-57)',
        unit: 'kg',
        rawGramValues: [3387, 2759, 2096, 1636, 1321, 1080, 909, 778, 676, 599, 547, 515, 493, 479, 470, 465, 460, 455, 451]
      }
    },
    FEMALE: {
      '1_MONTH': {
        sourceFile: 'w_vel_girls_1month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 3 (pp. 28-29)',
        unit: 'kg',
        rawGramValues: [446, 578, 369, 259, 172, 93, 37, -2, -40, -70, -89, -102]
      },
      '2_MONTH': {
        sourceFile: 'w_vel_girls_2month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 7 (pp. 36-37)',
        unit: 'kg',
        rawGramValues: [1216, 1107, 804, 615, 450, 321, 229, 157, 95, 53, 26, 1, -19, -35, -47, -55, -64, -75, -86, -97, -109, -124, -137]
      },
      '3_MONTH': {
        sourceFile: 'w_vel_girls_3month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 11 (pp. 44-45)',
        unit: 'kg',
        rawGramValues: [1784, 1542, 1197, 913, 694, 528, 400, 301, 230, 181, 147, 122, 102, 88, 78, 70, 62, 53, 43, 32, 20, 8]
      },
      '4_MONTH': {
        sourceFile: 'w_vel_girls_4month_perc.xlsx',
        sourceTable: 'WHO 2009 4-month Field Tables (pp. 52-53)',
        unit: 'kg',
        rawGramValues: [2291, 1924, 1484, 1152, 890, 689, 541, 435, 360, 303, 264, 235, 216, 206, 199, 194, 188, 180, 171, 162, 152]
      },
      '6_MONTH': {
        sourceFile: 'w_vel_girls_6month_perc.xlsx',
        sourceTable: 'WHO 2009 6-month Field Tables (pp. 60-61)',
        unit: 'kg',
        rawGramValues: [3049, 2498, 1985, 1563, 1240, 999, 824, 702, 619, 565, 532, 513, 501, 492, 484, 474, 461, 444, 425]
      }
    }
  },
  LENGTH: {
    MALE: {
      '2_MONTH': {
        sourceFile: 'l_vel_boys_2month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 17 (pp. 72-73)',
        unit: 'cm',
        rawValuesCm: [6.6, 5.4, 4.0, 3.0, 2.2, 1.7, 1.4, 1.2, 1.1, 1.0, 0.9, 0.9, 0.8, 0.8, 0.7, 0.7, 0.6, 0.6, 0.5, 0.5, 0.5, 0.4, 0.4]
      },
      '3_MONTH': {
        sourceFile: 'l_vel_boys_3month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 21 (pp. 80-81)',
        unit: 'cm',
        rawValuesCm: [9.3, 7.5, 5.7, 4.4, 3.6, 3.1, 2.8, 2.6, 2.4, 2.3, 2.2, 2.1, 2.0, 1.8, 1.7, 1.6, 1.5, 1.5, 1.4, 1.4, 1.3, 1.2]
      },
      '4_MONTH': {
        sourceFile: 'l_vel_boys_4month_perc.xlsx',
        sourceTable: 'WHO 2009 4-month Field Tables (pp. 88-89)',
        unit: 'cm',
        rawValuesCm: [11.6, 9.2, 7.2, 5.8, 4.8, 4.3, 4.0, 3.7, 3.5, 3.4, 3.2, 3.1, 2.9, 2.8, 2.7, 2.6, 2.5, 2.4, 2.3, 2.2, 2.1]
      },
      '6_MONTH': {
        sourceFile: 'l_vel_boys_6month_perc.xlsx',
        sourceTable: 'WHO 2009 6-month Field Tables (pp. 96-97)',
        unit: 'cm',
        rawValuesCm: [14.9, 12.1, 9.8, 8.2, 7.2, 6.5, 6.1, 5.8, 5.6, 5.4, 5.2, 5.0, 4.8, 4.6, 4.5, 4.3, 4.2, 4.1, 3.9]
      }
    },
    FEMALE: {
      '2_MONTH': {
        sourceFile: 'l_vel_girls_2month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 19 (pp. 76-77)',
        unit: 'cm',
        rawValuesCm: [6.1, 4.8, 3.7, 2.8, 2.2, 1.8, 1.6, 1.5, 1.4, 1.3, 1.3, 1.2, 1.1, 1.0, 0.9, 0.9, 0.8, 0.7, 0.7, 0.6, 0.6, 0.5, 0.5]
      },
      '3_MONTH': {
        sourceFile: 'l_vel_girls_3month_perc.xlsx',
        sourceTable: 'WHO 2009 Table 23 (pp. 84-85)',
        unit: 'cm',
        rawValuesCm: [8.6, 6.9, 5.4, 4.2, 3.5, 3.1, 2.9, 2.7, 2.6, 2.4, 2.3, 2.2, 2.0, 1.9, 1.9, 1.8, 1.7, 1.6, 1.5, 1.5, 1.4, 1.3]
      },
      '4_MONTH': {
        sourceFile: 'l_vel_girls_4month_perc.xlsx',
        sourceTable: 'WHO 2009 4-month Field Tables (pp. 92-93)',
        unit: 'cm',
        rawValuesCm: [10.7, 8.6, 6.8, 5.7, 4.9, 4.4, 4.1, 3.9, 3.7, 3.5, 3.4, 3.2, 3.1, 3.0, 2.9, 2.8, 2.7, 2.6, 2.5, 2.4, 2.3]
      },
      '6_MONTH': {
        sourceFile: 'l_vel_girls_6month_perc.xlsx',
        sourceTable: 'WHO 2009 6-month Field Tables (pp. 100-101)',
        unit: 'cm',
        rawValuesCm: [13.9, 11.5, 9.6, 8.3, 7.3, 6.4, 5.8, 5.5, 5.2, 4.9, 4.7, 4.4, 4.1, 3.9, 3.7, 3.5, 3.4, 3.2, 3.0]
      }
    }
  }
};

const intervals = [
  { key: '1_MONTH', durationMonths: 1, minDays: 28, maxDays: 35 },
  { key: '2_MONTH', durationMonths: 2, minDays: 56, maxDays: 65 },
  { key: '3_MONTH', durationMonths: 3, minDays: 84, maxDays: 98 },
  { key: '4_MONTH', durationMonths: 4, minDays: 112, maxDays: 130 },
  { key: '6_MONTH', durationMonths: 6, minDays: 168, maxDays: 198 },
];

const fixtures = {
  metadata: {
    title: 'Independent WHO Growth Velocity 5th Percentile Reference Fixtures',
    provenance: 'Transcribed from WHO Child Growth Standards: Growth velocity based on weight, length and head circumference (WHO 2009, ISBN 978 92 4 154763 5)',
    officialUrl: 'https://www.who.int/tools/child-growth-standards/standards/velocity',
    totalWeightRows: 194,
    totalLengthRows: 170,
    totalCombinedNumericRows: 364,
    totalNullLengthExclusions: 24
  },
  weightFixtures: [],
  lengthFixtures: [],
  nullLengthExclusions: []
};

// Populate Weight Fixtures (194 rows)
for (const sex of ['MALE', 'FEMALE']) {
  for (const interval of intervals) {
    const group = rawSourceData.WEIGHT[sex][interval.key];
    group.rawGramValues.forEach((g, idx) => {
      const startAge = idx;
      const endAge = idx + interval.durationMonths;
      const expectedKg = Number((g / 1000).toFixed(3));
      fixtures.weightFixtures.push({
        id: `VEL-WT-${sex}-${interval.key}-${startAge}-${endAge}M`,
        indicator: 'WEIGHT',
        sex,
        intervalKey: interval.key,
        durationMonths: interval.durationMonths,
        minDays: interval.minDays,
        maxDays: interval.maxDays,
        startAgeMonths: startAge,
        endAgeMonths: endAge,
        rawPublishedGrams: g,
        expected5thPct: expectedKg,
        unit: 'kg',
        sourceFile: group.sourceFile,
        sourceCitation: group.sourceTable
      });
    });
  }
}

// Populate Length Fixtures (170 rows)
for (const sex of ['MALE', 'FEMALE']) {
  for (const interval of intervals) {
    if (interval.key === '1_MONTH') {
      // 12 null entries per sex
      for (let i = 0; i < 12; i++) {
        fixtures.nullLengthExclusions.push({
          id: `VEL-LEN-NULL-${sex}-1_MONTH-${i}-${i + 1}M`,
          indicator: 'LENGTH',
          sex,
          intervalKey: '1_MONTH',
          durationMonths: 1,
          startAgeMonths: i,
          endAgeMonths: i + 1,
          expected5thPct: null,
          reason: 'WHO explicitly omitted 1-month length increments due to measurement noise (WHO 2009 pp. 12-13)'
        });
      }
      continue;
    }
    const group = rawSourceData.LENGTH[sex][interval.key];
    group.rawValuesCm.forEach((cm, idx) => {
      const startAge = idx;
      const endAge = idx + interval.durationMonths;
      fixtures.lengthFixtures.push({
        id: `VEL-LEN-${sex}-${interval.key}-${startAge}-${endAge}M`,
        indicator: 'LENGTH',
        sex,
        intervalKey: interval.key,
        durationMonths: interval.durationMonths,
        minDays: interval.minDays,
        maxDays: interval.maxDays,
        startAgeMonths: startAge,
        endAgeMonths: endAge,
        expected5thPct: cm,
        unit: 'cm',
        sourceFile: group.sourceFile,
        sourceCitation: group.sourceTable
      });
    });
  }
}

const outPath = path.resolve('src/data/whoVelocityIndependentFixtures.json');
fs.writeFileSync(outPath, JSON.stringify(fixtures, null, 2), 'utf-8');

console.log(`Generated independent fixtures at ${outPath}`);
console.log(`Weight Fixtures:          ${fixtures.weightFixtures.length} (expected 194)`);
console.log(`Length Fixtures:          ${fixtures.lengthFixtures.length} (expected 170)`);
console.log(`Null Length Exclusions:   ${fixtures.nullLengthExclusions.length} (expected 24)`);
console.log(`Combined Numeric Rows:    ${fixtures.weightFixtures.length + fixtures.lengthFixtures.length} (expected 364)`);
