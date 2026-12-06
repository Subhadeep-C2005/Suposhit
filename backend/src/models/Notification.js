const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['MEASUREMENT_ALERT', 'REFERRAL_UPDATE', 'FOLLOWUP_DUE', 'SYSTEM_ANNOUNCEMENT'],
      default: 'MEASUREMENT_ALERT'
    },
    relatedChild: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Child',
      default: null
    },
    isRead: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

NotificationSchema.index({ recipient: 1, isRead: 1 });

module.exports = mongoose.model('Notification', NotificationSchema);
