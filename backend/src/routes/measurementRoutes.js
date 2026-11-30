const express = require('express');
const router = express.Router();
const measurementController = require('../controllers/measurementController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

// GET /api/v1/measurements/:measurementId
router.get('/:measurementId', measurementController.getMeasurementById);

module.exports = router;
