const mongoose = require('mongoose');

const MeasurementFlagSchema = new mongoose.Schema(
  {
    measurement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Measurement',
      required: true
    },
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    flagType: {
      type: String,
      required: true,
      enum: [
        'RAPID_WEIGHT_LOSS',
        'RAPID_WEIGHT_GAIN',
        'HEIGHT_SHRINKAGE',
        'OUT_OF_BOUNDS_ZSCORE',
        'PHYSIOLOGICALLY_IMPLAUSIBLE',
        'SUSPICIOUS_ROUND_NUMBER'
      ]
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM'
    },
    reason: {
      type: String,
      required: true
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    resolutionNote: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

MeasurementFlagSchema.index({ child: 1, isVerified: 1 });

module.exports = mongoose.model('MeasurementFlag', MeasurementFlagSchema);
