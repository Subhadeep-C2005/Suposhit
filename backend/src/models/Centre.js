const mongoose = require('mongoose');
const { CENTRE_TYPE } = require('../constants/roles');

const CentreSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Centre name is required'],
      trim: true
    },
    code: {
      type: String,
      required: [true, 'Centre code is required'],
      unique: true,
      trim: true
    },
    type: {
      type: String,
      enum: Object.values(CENTRE_TYPE),
      default: CENTRE_TYPE.ANGANWADI
    },
    district: {
      type: String,
      required: true,
      trim: true
    },
    block: {
      type: String,
      required: true,
      trim: true
    },
    village: {
      type: String,
      trim: true
    },
    contactNumber: {
      type: String,
      trim: true
    },
    supervisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

CentreSchema.index({ district: 1, block: 1 });

module.exports = mongoose.model('Centre', CentreSchema);
