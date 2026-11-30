const mongoose = require('mongoose');

const GrowthPredictionSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    predictionDate: {
      type: Date,
      default: Date.now
    },
    modelVersion: {
      type: String,
      required: true
    },
    predictedRiskLevel: {
      type: String,
      enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'],
      required: true
    },
    probabilityScore: {
      type: Number,
      required: true
    },
    targetIndicator: {
      type: String,
      default: 'WASTING_SAM_RISK_3_MONTHS'
    },
    contributingFactors: [
      {
        factor: String,
        impactScore: Number
      }
    ],
    experimentalDisclaimer: {
      type: String,
      default: 'This prediction is an experimental decision-support metric and NOT a medical diagnosis.'
    }
  },
  {
    timestamps: true
  }
);

GrowthPredictionSchema.index({ child: 1, predictionDate: -1 });

module.exports = mongoose.model('GrowthPrediction', GrowthPredictionSchema);
