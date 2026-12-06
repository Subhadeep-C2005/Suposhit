const Measurement = require('../models/Measurement');
const MeasurementFlag = require('../models/MeasurementFlag');
const GrowthAssessment = require('../models/GrowthAssessment');
const GrowthPrediction = require('../models/GrowthPrediction');
const Child = require('../models/Child');
const GrowthAssessmentService = require('../services/growthAssessmentService');
const MeasurementValidationService = require('../services/measurementValidationService');
const PredictionService = require('../services/predictionService');
const AuditService = require('../services/auditService');

exports.recordMeasurement = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const child = await Child.findById(childId);
    if (!child) {
      return res.status(404).json({ success: false, message: 'Child not found.' });
    }

    const {
      heightCm,
      weightKg,
      muacMm,
      headCircumferenceCm,
      measurementMethod,
      measurementDate,
      clientUuid,
      notes
    } = req.body;

    // Idempotency check for offline sync clientUuid
    if (clientUuid) {
      const existing = await Measurement.findOne({ clientUuid });
      if (existing) {
        return res.status(200).json({
          success: true,
          message: 'Measurement already processed (Idempotent replay).',
          data: { measurement: existing }
        });
      }
    }

    // Calculate child's age in months at measurement date
    const mDate = measurementDate ? new Date(measurementDate) : new Date();
    const dob = new Date(child.dateOfBirth);
    const ageInMonths = Math.max(
      0,
      Math.round((mDate.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24 * 30.4375))
    );

    // 1. Data plausibility and QA check
    const validation = await MeasurementValidationService.validateMeasurement(
      { heightCm, weightKg, ageInMonths, measurementDate: mDate },
      childId
    );

    // 2. Save immutable measurement record
    const measurement = await Measurement.create({
      child: childId,
      measurementDate: mDate,
      ageInMonths,
      heightCm,
      weightKg,
      muacMm,
      headCircumferenceCm,
      measurementMethod,
      recordedBy: req.user._id,
      clientUuid,
      notes
    });

    // 3. Persist flags if any suspicious patterns detected
    let flagsCreated = [];
    if (validation.flags.length > 0) {
      flagsCreated = await MeasurementFlag.insertMany(
        validation.flags.map((f) => ({
          ...f,
          measurement: measurement._id,
          child: childId
        }))
      );
    }

    // 4. Calculate WHO Growth Assessment
    const assessmentResult = GrowthAssessmentService.calculateAssessment({
      ageInMonths,
      gender: child.gender,
      weightKg,
      heightCm
    });

    const assessment = await GrowthAssessment.create({
      child: childId,
      measurement: measurement._id,
      assessmentDate: mDate,
      ...assessmentResult
    });

    // 5. Trigger trend prediction (background / asynchronous)
    PredictionService.predictTrend(childId).catch((err) =>
      console.error('Async prediction background error:', err)
    );

    await AuditService.log({
      userId: req.user._id,
      action: 'RECORD_MEASUREMENT',
      resource: 'Measurement',
      resourceId: measurement._id,
      details: { childId, heightCm, weightKg, overallStatus: assessment.overallStatus },
      req
    });

    res.status(201).json({
      success: true,
      message: 'Measurement and growth assessment recorded successfully.',
      data: {
        measurement,
        assessment,
        flags: flagsCreated
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getMeasurementHistory = async (req, res, next) => {
  try {
    const measurements = await Measurement.find({ child: req.params.id })
      .sort({ measurementDate: -1 })
      .populate('recordedBy', 'name role');

    res.status(200).json({
      success: true,
      count: measurements.length,
      data: measurements
    });
  } catch (err) {
    next(err);
  }
};

exports.getMeasurementById = async (req, res, next) => {
  try {
    const measurement = await Measurement.findById(req.params.measurementId).populate('recordedBy', 'name role');
    if (!measurement) {
      return res.status(404).json({ success: false, message: 'Measurement not found.' });
    }
    res.status(200).json({ success: true, data: measurement });
  } catch (err) {
    next(err);
  }
};

exports.runGrowthAssessment = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const child = await Child.findById(childId);
    if (!child) return res.status(404).json({ success: false, message: 'Child not found.' });

    const latest = await Measurement.findOne({ child: childId }).sort({ measurementDate: -1 });
    if (!latest) {
      return res.status(400).json({ success: false, message: 'No measurement records found for this child.' });
    }

    const assessmentResult = GrowthAssessmentService.calculateAssessment({
      ageInMonths: latest.ageInMonths,
      gender: child.gender,
      weightKg: latest.weightKg,
      heightCm: latest.heightCm
    });

    const assessment = await GrowthAssessment.create({
      child: childId,
      measurement: latest._id,
      ...assessmentResult
    });

    res.status(201).json({ success: true, message: 'Growth assessment executed.', data: assessment });
  } catch (err) {
    next(err);
  }
};

exports.getAssessmentHistory = async (req, res, next) => {
  try {
    const assessments = await GrowthAssessment.find({ child: req.params.id })
      .sort({ assessmentDate: -1 })
      .populate('measurement');

    res.status(200).json({
      success: true,
      count: assessments.length,
      data: assessments
    });
  } catch (err) {
    next(err);
  }
};

exports.requestTrendPrediction = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const prediction = await PredictionService.predictTrend(childId);
    if (!prediction) {
      return res.status(503).json({ success: false, message: 'Trend prediction currently unavailable.' });
    }
    res.status(201).json({ success: true, message: 'Trend prediction generated.', data: prediction });
  } catch (err) {
    next(err);
  }
};

exports.getStoredPredictions = async (req, res, next) => {
  try {
    const predictions = await GrowthPrediction.find({ child: req.params.id }).sort({ predictionDate: -1 });
    res.status(200).json({ success: true, count: predictions.length, data: predictions });
  } catch (err) {
    next(err);
  }
};
