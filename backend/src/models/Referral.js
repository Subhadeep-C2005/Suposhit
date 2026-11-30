const mongoose = require('mongoose');
const { REFERRAL_STATUS } = require('../constants/roles');

const ReferralSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    referredToFacility: {
      type: String,
      required: true,
      trim: true // e.g. "Community Health Centre / NRC Baripada"
    },
    reason: {
      type: String,
      required: true,
      enum: ['SAM_WITH_COMPLICATIONS', 'SAM_WITHOUT_COMPLICATIONS', 'SEVERE_ANEMIA', 'FAILURE_TO_THRIVE', 'OTHER']
    },
    priority: {
      type: String,
      enum: ['NORMAL', 'URGENT', 'EMERGENCY'],
      default: 'NORMAL'
    },
    status: {
      type: String,
      enum: Object.values(REFERRAL_STATUS),
      default: REFERRAL_STATUS.PENDING
    },
    closureDate: {
      type: Date,
      default: null
    },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    outcome: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

ReferralSchema.index({ child: 1, status: 1 });

module.exports = mongoose.model('Referral', ReferralSchema);
