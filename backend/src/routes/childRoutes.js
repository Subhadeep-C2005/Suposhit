const express = require('express');
const router = express.Router();
const childController = require('../controllers/childController');
const measurementController = require('../controllers/measurementController');
const screeningController = require('../controllers/screeningController');
const referralController = require('../controllers/referralController');
const { scheduleFollowup } = require('../controllers/followupNotificationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const authorizeCentreScope = require('../middleware/centreScope');
const { ROLES } = require('../constants/roles');

router.use(authenticate);

// 6.3 Children endpoints
router.get('/', childController.getChildren);
router.post('/', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.CENTRE_WORKER), childController.createChild);
router.get('/:id', authorizeCentreScope, childController.getChildById);
router.patch('/:id', authorizeCentreScope, childController.updateChild);
router.get('/:id/history', authorizeCentreScope, childController.getChildHistory);

// 6.4 Measurements and Growth
router.post('/:id/measurements', authorizeCentreScope, measurementController.recordMeasurement);
router.get('/:id/measurements', authorizeCentreScope, measurementController.getMeasurementHistory);
router.post('/:id/growth-assessments', authorizeCentreScope, measurementController.runGrowthAssessment);
router.get('/:id/growth-assessments', authorizeCentreScope, measurementController.getAssessmentHistory);
router.post('/:id/growth-predictions', authorizeCentreScope, measurementController.requestTrendPrediction);
router.get('/:id/growth-predictions', authorizeCentreScope, measurementController.getStoredPredictions);

// 6.5 Nutrition & Anemia Screening
router.post('/:id/nutrition-records', authorizeCentreScope, screeningController.recordNutrition);
router.get('/:id/nutrition-records', authorizeCentreScope, screeningController.getNutritionRecords);
router.post('/:id/anemia-screenings', authorizeCentreScope, screeningController.recordAnemiaScreening);
router.get('/:id/anemia-screenings', authorizeCentreScope, screeningController.getAnemiaScreenings);

// 6.6 Referrals and Follow-ups
router.post('/:id/referrals', authorizeCentreScope, referralController.createReferral);
router.post('/:id/followups', authorizeCentreScope, scheduleFollowup);

module.exports = router;
