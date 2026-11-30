const express = require('express');
const router = express.Router();
const referralController = require('../controllers/referralController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', referralController.getReferrals);
router.patch('/:id', referralController.updateReferralStatus);

module.exports = router;
