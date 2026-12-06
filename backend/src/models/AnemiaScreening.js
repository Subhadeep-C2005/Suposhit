const mongoose = require('mongoose');
const { ANEMIA_STATUS } = require('../constants/roles');

const AnemiaScreeningSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    screeningDate: {
      type: Date,
      default: Date.now
    },
    hemoglobinLevel: {
      type: Number,
      required: true, // g/dL
      min: 1.0,
      max: 25.0
    },
    anemiaStatus: {
      type: String,
      enum: Object.values(ANEMIA_STATUS),
      required: true
    },
    clinicalSymptoms: [
      {
        type: String,
        enum: ['PALLOR_PALMS', 'PALLOR_CONJUNCTIVA', 'FATIGUE', 'BREATHLESSNESS', 'EDEMA']
      }
    ],
    ifaSyrupPrescribed: {
      type: Boolean,
      default: false
    },
    screenedBy: {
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

AnemiaScreeningSchema.index({ child: 1, screeningDate: -1 });

module.exports = mongoose.model('AnemiaScreening', AnemiaScreeningSchema);
