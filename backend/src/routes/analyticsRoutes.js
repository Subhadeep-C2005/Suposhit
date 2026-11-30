const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/dashboard', analyticsController.getDashboardMetrics);
router.get('/centres/:id', analyticsController.getCentreAnalytics);

module.exports = router;
