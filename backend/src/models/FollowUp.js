const mongoose = require('mongoose');
const { FOLLOWUP_STATUS } = require('../constants/roles');

const FollowUpSchema = new mongoose.Schema(
  {
    child: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      required: true
    },
    referral: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      default: null
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    dueDate: {
      type: Date,
      required: true
    },
    completedDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: Object.values(FOLLOWUP_STATUS),
      default: FOLLOWUP_STATUS.SCHEDULED
    },
    type: {
      type: String,
      enum: ['HOME_VISIT', 'CENTRE_CHECKUP', 'NRC_DISCHARGE_FOLLOWUP', 'DIET_COUNSELING'],
      default: 'CENTRE_CHECKUP'
    },
    notes: String,
    actionTaken: String
  },
  {
    timestamps: true
  }
);

FollowUpSchema.index({ assignedTo: 1, dueDate: 1, status: 1 });

module.exports = mongoose.model('FollowUp', FollowUpSchema);
