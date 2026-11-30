const mongoose = require('mongoose');
const { MEASUREMENT_METHOD } = require('../constants/roles');

const MeasurementSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    measurementDate: {
      type: Date,
      required: true,
      default: Date.now
    },
    ageInMonths: {
      type: Number,
      required: true
    },
    heightCm: {
      type: Number,
      required: true,
      min: 20,
      max: 200
    },
    weightKg: {
      type: Number,
      required: true,
      min: 0.5,
      max: 150
    },
    muacMm: {
      type: Number,
      default: null
    },
    headCircumferenceCm: {
      type: Number,
      default: null
    },
    measurementMethod: {
      type: String,
      enum: Object.values(MEASUREMENT_METHOD),
      default: MEASUREMENT_METHOD.STANDING
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    clientUuid: {
      type: String,
      default: null
    },
    notes: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false } // Immutable historical records
  }
);

MeasurementSchema.index({ child: 1, measurementDate: -1 });
MeasurementSchema.index({ clientUuid: 1 });

module.exports = mongoose.model('Measurement', MeasurementSchema);
