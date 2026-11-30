const mongoose = require('mongoose');

const GrowthAssessmentSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    measurement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Measurement',
      required: true
    },
    assessmentDate: {
      type: Date,
      default: Date.now
    },
    referenceStandard: {
      type: String,
      default: 'WHO_CHILD_GROWTH_STANDARDS_2006'
    },
    // Weight-for-Age (Underweight)
    waz: {
      type: Number,
      default: null
    },
    wazClassification: {
      type: String,
      enum: ['SEVERELY_UNDERWEIGHT', 'MODERATELY_UNDERWEIGHT', 'NORMAL', 'OVERWEIGHT', 'UNKNOWN'],
      default: 'UNKNOWN'
    },
    // Height-for-Age (Stunting)
    haz: {
      type: Number,
      default: null
    },
    hazClassification: {
      type: String,
      enum: ['SEVERELY_STUNTED', 'MODERATELY_STUNTED', 'NORMAL', 'TALL', 'UNKNOWN'],
      default: 'UNKNOWN'
    },
    // Weight-for-Height (Wasting)
    whz: {
      type: Number,
      default: null
    },
    whzClassification: {
      type: String,
      enum: ['SAM', 'MAM', 'NORMAL', 'OVERWEIGHT', 'OBESE', 'UNKNOWN'],
      default: 'UNKNOWN'
    },
    // BMI-for-Age
    baz: {
      type: Number,
      default: null
    },
    bazClassification: {
      type: String,
      default: 'UNKNOWN'
    },
    overallStatus: {
      type: String,
      required: true,
      default: 'NORMAL'
    },
    isFlaggedForReferral: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

GrowthAssessmentSchema.index({ child: 1, assessmentDate: -1 });

module.exports = mongoose.model('GrowthAssessment', GrowthAssessmentSchema);
