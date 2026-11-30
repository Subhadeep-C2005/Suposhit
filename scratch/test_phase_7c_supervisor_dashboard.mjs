import { supervisorDashboardService, SUPERVISOR_REVIEW_PRIORITY, evaluateChildOperationalPriority } from '../src/services/supervisorDashboardService.js';
import { supervisorFollowUpService, FOLLOW_UP_STATUS, checkIsOverdue, getEffectiveStatus } from '../src/services/supervisorFollowUpService.js';
import { getChildProfile } from '../src/services/childService.js';
import { computeLongitudinalTrajectory } from '../src/services/growthTrajectoryService.js';
import { ROLES, ROLE_LABELS } from '../src/constants/roles.js';

console.log('======================================================================');
console.log('SUPOSHIT – PHASE 7C: FINAL ANTHROPOMETRIC CLASSIFICATION & PRIORITY AUDIT');
console.log('======================================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function runTests() {
  supervisorFollowUpService.resetStore();

  // ==========================================================================
  // SCENARIO 1: WFA below -3 SD alone CANNOT classify child as SAM or trigger Urgent Human Review
  // ==========================================================================
  console.log('SCENARIO 1: WFA Alone (Severe Underweight) Cannot Establish SAM');
  const wfaOnlyTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 8.0,
        heightCm: 80.0,
        ageMonths: 24,
        validationStatus: 'VALID',
        whoAssessment: {
          indicators: {
            WFA: { zScore: -3.5, label: 'Severe Underweight' },
            WFH: { zScore: -1.2, label: 'Normal' },
          },
        },
      },
    ],
  };
  const testChildWfa = { refId: 'CHD-WFA-ONLY', name: 'Child WFA Low', ageMonths: 24 };
  const evalWfa = evaluateChildOperationalPriority(wfaOnlyTrajectory, testChildWfa, wfaOnlyTrajectory.visits[0]);

  assert(evalWfa.derivedGrowthStatus === 'severe_underweight',
    `WFA < -3.0 SD alone derives 'severe_underweight' (got '${evalWfa.derivedGrowthStatus}')`);
  assert(evalWfa.derivedGrowthStatus !== 'sam',
    'WFA < -3.0 SD alone NEVER derives SAM');
  assert(evalWfa.isVerifiedSevereWasting === false,
    'isVerifiedSevereWasting is false when WFH is normal (-1.2 SD)');
  assert(evalWfa.isVerifiedSevereUnderweight === true,
    'isVerifiedSevereUnderweight is true for WFA = -3.5 SD');
  assert(evalWfa.priority.code !== 'URGENT_HUMAN_REVIEW',
    'WFA < -3.0 SD alone does NOT trigger URGENT_HUMAN_REVIEW');
  assert(evalWfa.priority.code === 'FOLLOW_UP_ATTENTION',
    `WFA < -3.0 SD maps to FOLLOW_UP_ATTENTION (got '${evalWfa.priority.code}')`);

  // ==========================================================================
  // SCENARIO 2: BAZ-based thinness CANNOT automatically classify child as SAM
  // ==========================================================================
  console.log('\nSCENARIO 2: BAZ-based Thinness Cannot Establish SAM or MAM');
  const bazOnlyTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 8.5,
        heightCm: 82.0,
        ageMonths: 30,
        validationStatus: 'VALID',
        whoAssessment: {
          indicators: {
            BAZ: { zScore: -3.4, label: 'Severe Thinness' },
            WFH: { zScore: -1.0, label: 'Normal' },
            WFA: { zScore: -1.5, label: 'Normal' },
          },
        },
      },
    ],
  };
  const testChildBaz = { refId: 'CHD-BAZ-ONLY', name: 'Child BAZ Low', ageMonths: 30 };
  const evalBaz = evaluateChildOperationalPriority(bazOnlyTrajectory, testChildBaz, bazOnlyTrajectory.visits[0]);

  assert(evalBaz.derivedGrowthStatus === 'severe_thinness',
    `BAZ < -3.0 SD alone derives 'severe_thinness' (got '${evalBaz.derivedGrowthStatus}')`);
  assert(evalBaz.derivedGrowthStatus !== 'sam',
    'BAZ < -3.0 SD alone NEVER derives SAM');
  assert(evalBaz.isVerifiedSevereWasting === false,
    'isVerifiedSevereWasting is false for BAZ low when WFH is normal');
  assert(evalBaz.isVerifiedSevereThinness === true,
    'isVerifiedSevereThinness is true for BAZ = -3.4 SD');
  assert(evalBaz.priority.code !== 'URGENT_HUMAN_REVIEW',
    'BAZ < -3.0 SD alone does NOT trigger URGENT_HUMAN_REVIEW');
  assert(evalBaz.priority.code === 'FOLLOW_UP_ATTENTION',
    `BAZ < -3.0 SD maps to FOLLOW_UP_ATTENTION (got '${evalBaz.priority.code}')`);

  // ==========================================================================
  // SCENARIO 3: Valid WFH/WFL Severe Wasting in Applicable Age Group (0-60m)
  // ==========================================================================
  console.log('\nSCENARIO 3: Valid WFH/WFL Severe Wasting in Applicable Age (0-60m)');
  const validSamTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 7.8,
        heightCm: 79.0,
        ageMonths: 18,
        validationStatus: 'VALID',
        whoAssessment: {
          indicators: {
            WFH: { zScore: -3.3, label: 'Severe Wasting' },
            WFA: { zScore: -2.8, label: 'Moderate Underweight' },
          },
        },
      },
    ],
  };
  const testChildSam = { refId: 'CHD-SAM-VALID', name: 'Child SAM Valid', ageMonths: 18 };
  const evalSam = evaluateChildOperationalPriority(validSamTrajectory, testChildSam, validSamTrajectory.visits[0]);

  assert(evalSam.isVerifiedSevereWasting === true,
    'Valid WFH = -3.3 SD in 18-month-old verifies isVerifiedSevereWasting = true');
  assert(evalSam.derivedGrowthStatus === 'sam',
    `Derived growth status is verified SAM (got '${evalSam.derivedGrowthStatus}')`);
  assert(evalSam.priority.code === 'URGENT_HUMAN_REVIEW',
    `Verified SAM in under-5 child triggers URGENT_HUMAN_REVIEW (got '${evalSam.priority.code}')`);

  // ==========================================================================
  // SCENARIO 4: WFH/WFL Outside Supported Age Range (>60 months)
  // ==========================================================================
  console.log('\nSCENARIO 4: WFH/WFL Outside Supported Age Range (>60 months)');
  const overAgeTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 14.0,
        heightCm: 115.0,
        ageMonths: 72,
        validationStatus: 'VALID',
        whoAssessment: {
          indicators: {
            WFH: { zScore: -3.2, label: 'Severe Wasting' }, // Erroneous WFH tag on >5yo
            BAZ: { zScore: -1.2, label: 'Normal' },
          },
        },
      },
    ],
  };
  const testChildOverAge = { refId: 'CHD-OVERAGE', name: 'Child Over 5yr', ageMonths: 72 };
  const evalOverAge = evaluateChildOperationalPriority(overAgeTrajectory, testChildOverAge, overAgeTrajectory.visits[0]);

  assert(evalOverAge.isUnderFive === false,
    `Child age 72 months is recognized as NOT under-five (isUnderFive = ${evalOverAge.isUnderFive})`);
  assert(evalOverAge.isVerifiedSevereWasting === false,
    'WFH < -3.0 SD is NOT accepted as severe wasting for child > 60 months');
  assert(evalOverAge.derivedGrowthStatus !== 'sam',
    `Derived growth status cannot be SAM for child > 60 months (got '${evalOverAge.derivedGrowthStatus}')`);

  // ==========================================================================
  // SCENARIO 5: Missing or Invalid Age
  // ==========================================================================
  console.log('\nSCENARIO 5: Missing or Invalid Age Cannot Default to Under-Five or SAM');
  const missingAgeTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 8.0,
        heightCm: 75.0,
        ageMonths: null, // missing age on measurement
        validationStatus: 'VALID',
        whoAssessment: {
          indicators: {
            WFH: { zScore: -3.5, label: 'Severe Wasting' },
          },
        },
      },
    ],
  };
  const testChildMissingAge = { refId: 'CHD-NO-AGE', name: 'Child Missing Age', ageMonths: null };
  const evalMissingAge = evaluateChildOperationalPriority(missingAgeTrajectory, testChildMissingAge, missingAgeTrajectory.visits[0]);

  assert(evalMissingAge.hasValidKnownAge === false,
    'Missing age correctly flagged as hasValidKnownAge = false');
  assert(evalMissingAge.isUnderFive === false,
    'Missing age does NOT default to under-five (isUnderFive = false)');
  assert(evalMissingAge.isVerifiedSevereWasting === false,
    'Missing age CANNOT produce verified severe wasting');
  assert(evalMissingAge.derivedGrowthStatus === 'unassessed',
    `Missing age marks derivedGrowthStatus as 'unassessed' (got '${evalMissingAge.derivedGrowthStatus}')`);
  assert(evalMissingAge.primaryReason.includes('pending age verification'),
    `Primary reason explains pending age verification: "${evalMissingAge.primaryReason}"`);

  // ==========================================================================
  // SCENARIO 6: Missing Measurements (Zero Visits Recorded)
  // ==========================================================================
  console.log('\nSCENARIO 6: Missing Measurements (Zero Visits Recorded)');
  const zeroVisitTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [],
  };
  const testChildZeroVisits = { refId: 'CHD-ZERO-M', name: 'Child No Visits', ageMonths: 12 };
  const evalZero = evaluateChildOperationalPriority(zeroVisitTrajectory, testChildZeroVisits, null);

  assert(evalZero.hasMeasurements === false,
    'Zero visits evaluates to hasMeasurements = false');
  assert(evalZero.isVerifiedSevereWasting === false,
    'Zero visits CANNOT produce severe wasting');
  assert(evalZero.derivedGrowthStatus === 'unassessed',
    `Zero visits derives growth status 'unassessed' (got '${evalZero.derivedGrowthStatus}')`);
  assert(evalZero.priority.code === 'INFORMATIONAL',
    `Zero visits maps to INFORMATIONAL (got '${evalZero.priority.code}')`);
  assert(evalZero.primaryReason.includes('No measurement visits recorded'),
    `Primary reason explains no measurement visits recorded: "${evalZero.primaryReason}"`);

  // ==========================================================================
  // SCENARIO 7: Invalid Measurement (validationStatus === 'INVALID')
  // ==========================================================================
  console.log('\nSCENARIO 7: Invalid Measurement Rejects SAM and Flags Measurement Alert');
  const invalidMeasTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 6.0,
        heightCm: 80.0,
        ageMonths: 18,
        validationStatus: 'INVALID', // explicitly marked invalid (e.g. scale calibration defect)
        validationErrors: ['Weight-for-length discrepancy exceeds plausible biological limit'],
        whoAssessment: {
          indicators: {
            WFH: { zScore: -3.8, label: 'Severe Wasting' },
          },
        },
      },
    ],
  };
  const testChildInvalid = { refId: 'CHD-INVALID-MEAS', name: 'Child Invalid Meas', ageMonths: 18 };
  const evalInvalid = evaluateChildOperationalPriority(invalidMeasTrajectory, testChildInvalid, invalidMeasTrajectory.visits[0]);

  assert(evalInvalid.isMeasurementValid === false,
    'validationStatus: INVALID flags isMeasurementValid = false');
  assert(evalInvalid.isVerifiedSevereWasting === false,
    'Invalid measurement CANNOT establish severe wasting');
  assert(evalInvalid.derivedGrowthStatus === 'quality_check_required',
    `Invalid measurement sets derivedGrowthStatus to 'quality_check_required' (got '${evalInvalid.derivedGrowthStatus}')`);
  assert(evalInvalid.signalCodes.includes('MEASUREMENT_INVALID_ALERT'),
    'Signal codes include MEASUREMENT_INVALID_ALERT');
  assert(evalInvalid.priority.code === 'REVIEW_RECOMMENDED',
    `Invalid measurement triggers REVIEW_RECOMMENDED for data quality (got '${evalInvalid.priority.code}')`);

  // ==========================================================================
  // SCENARIO 8: Biologically Implausible WFH z-score (|z| > 5.0 SD)
  // ==========================================================================
  console.log('\nSCENARIO 8: Biologically Implausible WFH z-score Outside [-5.0, +5.0]');
  const implausibleTrajectory = {
    signals: [],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      {
        id: 'v1',
        date: '2026-10-01',
        weightKg: 4.5,
        heightCm: 85.0,
        ageMonths: 20,
        validationStatus: 'VALID',
        whoAssessment: {
          indicators: {
            WFH: { zScore: -5.8, label: 'Severe Wasting' }, // Implausible (< -5 SD)
          },
        },
      },
    ],
  };
  const testChildImplausible = { refId: 'CHD-IMPLAUSIBLE', name: 'Child Implausible', ageMonths: 20 };
  const evalImplausible = evaluateChildOperationalPriority(implausibleTrajectory, testChildImplausible, implausibleTrajectory.visits[0]);

  assert(evalImplausible.isWfhImplausible === true,
    'WFH = -5.8 SD flagged as isWfhImplausible = true');
  assert(evalImplausible.isWfhPlausible === false,
    'WFH = -5.8 SD evaluates isWfhPlausible = false');
  assert(evalImplausible.isVerifiedSevereWasting === false,
    'Implausible WFH z-score CANNOT establish verified severe wasting');
  assert(evalImplausible.derivedGrowthStatus === 'quality_check_required',
    `Implausible WFH sets derivedGrowthStatus to 'quality_check_required' (got '${evalImplausible.derivedGrowthStatus}')`);
  assert(evalImplausible.signalCodes.includes('MEASUREMENT_PLAUSIBILITY_ALERT'),
    'Signal codes include MEASUREMENT_PLAUSIBILITY_ALERT');
  assert(evalImplausible.priority.code === 'REVIEW_RECOMMENDED',
    `Implausible measurement routes to REVIEW_RECOMMENDED (got '${evalImplausible.priority.code}')`);

  // ==========================================================================
  // SCENARIO 9: Phase 7B Consecutive Weight Loss -> Urgent Human Review Preserved
  // ==========================================================================
  console.log('\nSCENARIO 9: Phase 7B Consecutive Weight Loss -> Urgent Human Review Preserved');
  const consecutiveLossTrajectory = {
    signals: [
      {
        code: 'CONSECUTIVE_WEIGHT_LOSS',
        title: 'Sustained Weight Loss Across Consecutive Visits',
        severity: 'CRITICAL',
        operationalPriority: 'URGENT_HUMAN_REVIEW',
        context: { detail: 'Consecutive weight drops across 2 intervals (3 sequential visits).' },
      },
    ],
    counts: { urgentReview: 1, followUp: 0, reviewRecommended: 0, info: 0 },
    visits: [
      { id: 'v1', date: '2026-08-01', weightKg: 10.0, heightCm: 78.0, ageMonths: 14, validationStatus: 'VALID', whoAssessment: { indicators: { WFH: { zScore: -0.5 } } } },
      { id: 'v2', date: '2026-09-01', weightKg: 9.8, heightCm: 78.8, ageMonths: 15, validationStatus: 'VALID', whoAssessment: { indicators: { WFH: { zScore: -0.8 } } } },
      { id: 'v3', date: '2026-10-01', weightKg: 9.6, heightCm: 79.5, ageMonths: 16, validationStatus: 'VALID', whoAssessment: { indicators: { WFH: { zScore: -1.2 } } } },
    ],
  };
  const testChildConsecutive = { refId: 'CHD-CONSECUTIVE', name: 'Child Consecutive Drop', ageMonths: 16 };
  const evalConsecutive = evaluateChildOperationalPriority(consecutiveLossTrajectory, testChildConsecutive, consecutiveLossTrajectory.visits[2]);

  assert(evalConsecutive.priority.code === 'URGENT_HUMAN_REVIEW',
    `Consecutive weight loss triggers URGENT_HUMAN_REVIEW (got '${evalConsecutive.priority.code}')`);
  assert(evalConsecutive.signalCodes.includes('CONSECUTIVE_WEIGHT_LOSS'),
    'Signal codes include CONSECUTIVE_WEIGHT_LOSS');

  // ==========================================================================
  // SCENARIO 10: Phase 7B Isolated Acute Weight Loss -> Review Recommended Preserved
  // ==========================================================================
  console.log('\nSCENARIO 10: Phase 7B Isolated Acute Weight Loss -> Review Recommended Preserved');
  const isolatedDropTrajectory = {
    signals: [
      {
        code: 'ACUTE_WEIGHT_LOSS',
        title: 'Potential Acute Weight Drop',
        severity: 'WARNING',
        operationalPriority: 'REVIEW_RECOMMENDED',
        context: { detail: 'Weight decreased by 0.35 kg over 30 days.' },
      },
    ],
    counts: { urgentReview: 0, followUp: 0, reviewRecommended: 1, info: 0 },
    visits: [
      { id: 'v1', date: '2026-10-01', weightKg: 10.0, heightCm: 80.0, ageMonths: 20, validationStatus: 'VALID', whoAssessment: { indicators: { WFH: { zScore: -0.5 }, WFA: { zScore: -0.5 } } } },
      { id: 'v2', date: '2026-10-31', weightKg: 9.65, heightCm: 80.8, ageMonths: 21, validationStatus: 'VALID', whoAssessment: { indicators: { WFH: { zScore: -0.8 }, WFA: { zScore: -0.8 } } }, interval: { weightVelocityKgMo: -0.35 } },
    ],
  };
  const testChildIsolated = { refId: 'CHD-ISOLATED', name: 'Child Isolated Drop', ageMonths: 21 };
  const evalIsolated = evaluateChildOperationalPriority(isolatedDropTrajectory, testChildIsolated, isolatedDropTrajectory.visits[1]);

  assert(evalIsolated.priority.code === 'REVIEW_RECOMMENDED',
    `Isolated acute weight loss triggers REVIEW_RECOMMENDED (got '${evalIsolated.priority.code}')`);
  assert(evalIsolated.priority.code !== 'URGENT_HUMAN_REVIEW',
    'Isolated acute weight loss does NOT independently trigger URGENT_HUMAN_REVIEW');

  // ==========================================================================
  // SCENARIO 11: Sector-wide Mutually Exclusive Operational Priorities Sum to 22
  // ==========================================================================
  console.log('\nSCENARIO 11: Sector-wide Mutually Exclusive Operational Priorities');
  const dashData = await supervisorDashboardService.getSupervisorDashboardData();
  const children = dashData.children;

  assert(children.length === 22, `Total registered children across sector is 22 (got ${children.length})`);

  const priorityCounts = {
    URGENT_HUMAN_REVIEW: 0,
    FOLLOW_UP_ATTENTION: 0,
    REVIEW_RECOMMENDED: 0,
    INFORMATIONAL: 0,
    ROUTINE_MONITORING: 0,
  };

  children.forEach((c) => {
    assert(priorityCounts[c.operationalPriority] !== undefined,
      `Child ${c.name} (${c.refId}) has valid mutually exclusive operational priority: ${c.operationalPriority}`);
    priorityCounts[c.operationalPriority]++;
  });

  const sumTotalPriorities = Object.values(priorityCounts).reduce((a, b) => a + b, 0);
  assert(sumTotalPriorities === 22, `Sum of all priority categories equals 22 (${sumTotalPriorities} === 22)`);
  assert(dashData.kpis.urgentReviewCount === priorityCounts.URGENT_HUMAN_REVIEW,
    `KPI urgentReviewCount matches distinct count (${dashData.kpis.urgentReviewCount} === ${priorityCounts.URGENT_HUMAN_REVIEW})`);
  assert(dashData.kpis.followUpAttentionCount === priorityCounts.FOLLOW_UP_ATTENTION,
    `KPI followUpAttentionCount matches distinct count (${dashData.kpis.followUpAttentionCount} === ${priorityCounts.FOLLOW_UP_ATTENTION})`);

  // Verify that Devansh Yadav is in URGENT_HUMAN_REVIEW
  const devansh = children.find(c => c.refId === 'CHD-UP-24-0103');
  assert(devansh && devansh.operationalPriority === 'URGENT_HUMAN_REVIEW',
    'Devansh Yadav is correctly classified under URGENT_HUMAN_REVIEW due to consecutive weight drops');

  // Verify centre requiringReview <= totalChildren across all centres
  dashData.centreSummary.forEach(c => {
    assert(c.requiringReview <= c.totalChildren,
      `Centre ${c.centreCode} requiringReview (${c.requiringReview}) <= totalChildren (${c.totalChildren})`);
  });

  // Verify follow-up overdue logic
  const pastPending = { status: FOLLOW_UP_STATUS.PENDING, dueDate: '2026-11-28' };
  assert(checkIsOverdue(pastPending, '2026-11-29') === true, 'Pending task due yesterday is OVERDUE');
  
  const dueToday = { status: FOLLOW_UP_STATUS.PENDING, dueDate: '2026-11-29' };
  assert(checkIsOverdue(dueToday, '2026-11-29') === false, 'Pending task due today is NOT overdue');

  const completedPast = { status: FOLLOW_UP_STATUS.COMPLETED, dueDate: '2026-10-01' };
  assert(checkIsOverdue(completedPast, '2026-11-29') === false, 'Completed task with past due date is NEVER overdue');

  // Summary
  console.log(`\n======================================================================`);
  console.log(`TOTAL PHASE 7C ANTHROPOMETRIC AUDIT TESTS: ${totalTests}`);
  console.log(`PASSED: ${passedTests}`);
  console.log(`FAILED: ${totalTests - passedTests}`);
  console.log(`PASS RATE: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  console.log(`======================================================================\n`);

  if (passedTests === totalTests) {
    console.log('STATUS: ALL 11 AUDIT SCENARIOS AND REGRESSIONS PASSED (100%)!');
  } else {
    process.exit(1);
  }
}

runTests();
