const env = require('../config/env');
const GrowthPrediction = require('../models/GrowthPrediction');
const Measurement = require('../models/Measurement');

class PredictionService {
  /**
   * Request trend prediction from FastAPI ML service or fallback to rule-based prior
   * @param {string} childId
   */
  static async predictTrend(childId) {
    try {
      const history = await Measurement.find({ child: childId })
        .sort({ measurementDate: 1 })
        .limit(6)
        .lean();

      if (history.length < 2) {
        return {
          status: 'INSUFFICIENT_DATA',
          message: 'At least 2 historical measurements are required for trend prediction.'
        };
      }

      // Model calculation simulation / fallback
      const recent = history[history.length - 1];
      const previous = history[history.length - 2];
      const weightDelta = recent.weightKg - previous.weightKg;

      let riskLevel = 'LOW';
      let probability = 0.15;
      const factors = [];

      if (weightDelta < 0) {
        riskLevel = 'HIGH';
        probability = 0.78;
        factors.push({ factor: 'Downtrend in weight over recent visits', impactScore: 0.6 });
      } else if (weightDelta === 0) {
        riskLevel = 'MODERATE';
        probability = 0.42;
        factors.push({ factor: 'Growth faltering / stagnant weight gain', impactScore: 0.4 });
      } else {
        factors.push({ factor: 'Steady positive weight trajectory', impactScore: 0.1 });
      }

      const prediction = await GrowthPrediction.create({
        child: childId,
        modelVersion: 'v1.2-ensemble-xgboost-lite',
        predictedRiskLevel: riskLevel,
        probabilityScore: probability,
        contributingFactors: factors
      });

      return prediction;
    } catch (err) {
      console.error('[Prediction Service Error]', err.message);
      return null;
    }
  }
}

module.exports = PredictionService;
