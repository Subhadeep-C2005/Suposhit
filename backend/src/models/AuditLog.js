const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    action: {
      type: String,
      required: true // e.g. "VIEW_CHILD_PROFILE", "SUBMIT_MEASUREMENT", "CLOSE_REFERRAL"
    },
    resource: {
      type: String,
      required: true // e.g. "Child", "Measurement", "Referral"
    },
    resourceId: {
      type: String,
      default: null
    },
    ipAddress: String,
    userAgent: String,
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

AuditLogSchema.index({ user: 1, createdAt: -1 });
AuditLogSchema.index({ resource: 1, resourceId: 1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
