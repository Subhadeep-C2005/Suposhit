const mongoose = require('mongoose');

const NutritionRecordSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    recordDate: {
      type: Date,
      default: Date.now
    },
    mealFrequencyPerDay: {
      type: Number,
      min: 0,
      max: 10
    },
    breastfeedingStatus: {
      type: String,
      enum: ['EXCLUSIVE', 'COMPLEMENTARY', 'WEANED', 'NOT_APPLICABLE'],
      default: 'NOT_APPLICABLE'
    },
    receivedTakeHomeRation: {
      type: Boolean,
      default: false
    },
    dewormingDone: {
      type: Boolean,
      default: false
    },
    vitaminASupplementation: {
      type: Boolean,
      default: false
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    notes: String
  },
  {
    timestamps: true
  }
);

NutritionRecordSchema.index({ child: 1, recordDate: -1 });

module.exports = mongoose.model('NutritionRecord', NutritionRecordSchema);
