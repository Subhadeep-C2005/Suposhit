const AnemiaScreening = require('../models/AnemiaScreening');
const NutritionRecord = require('../models/NutritionRecord');
const { ANEMIA_STATUS } = require('../constants/roles');

exports.recordAnemiaScreening = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const { hemoglobinLevel, clinicalSymptoms, ifaSyrupPrescribed, notes } = req.body;

    let anemiaStatus = ANEMIA_STATUS.NORMAL;
    if (hemoglobinLevel < 7.0) anemiaStatus = ANEMIA_STATUS.SEVERE;
    else if (hemoglobinLevel < 10.0) anemiaStatus = ANEMIA_STATUS.MODERATE;
    else if (hemoglobinLevel < 11.0) anemiaStatus = ANEMIA_STATUS.MILD;

    const screening = await AnemiaScreening.create({
      child: childId,
      hemoglobinLevel,
      anemiaStatus,
      clinicalSymptoms,
      ifaSyrupPrescribed,
      screenedBy: req.user._id,
      notes
    });

    res.status(201).json({
      success: true,
      message: 'Anemia screening recorded successfully.',
      data: screening
    });
  } catch (err) {
    next(err);
  }
};

exports.getAnemiaScreenings = async (req, res, next) => {
  try {
    const screenings = await AnemiaScreening.find({ child: req.params.id })
      .sort({ screeningDate: -1 })
      .populate('screenedBy', 'name');

    res.status(200).json({
      success: true,
      count: screenings.length,
      data: screenings
    });
  } catch (err) {
    next(err);
  }
};

exports.recordNutrition = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const {
      mealFrequencyPerDay,
      breastfeedingStatus,
      receivedTakeHomeRation,
      dewormingDone,
      vitaminASupplementation,
      notes
    } = req.body;

    const record = await NutritionRecord.create({
      child: childId,
      mealFrequencyPerDay,
      breastfeedingStatus,
      receivedTakeHomeRation,
      dewormingDone,
      vitaminASupplementation,
      recordedBy: req.user._id,
      notes
    });

    res.status(201).json({
      success: true,
      message: 'Nutrition record added.',
      data: record
    });
  } catch (err) {
    next(err);
  }
};

exports.getNutritionRecords = async (req, res, next) => {
  try {
    const records = await NutritionRecord.find({ child: req.params.id })
      .sort({ recordDate: -1 })
      .populate('recordedBy', 'name');

    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
};
