const mongoose = require('mongoose');
const { GENDER } = require('../constants/roles');

const ChildSchema = new mongoose.Schema(
  {
    childId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true
    },
    lastName: {
      type: String,
      trim: true
    },
    gender: {
      type: String,
      enum: Object.values(GENDER),
      required: [true, 'Gender is required']
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required']
    },
    centre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Centre',
      required: [true, 'Assigned centre is required']
    },
    guardianName: {
      type: String,
      required: [true, 'Guardian name is required'],
      trim: true
    },
    guardianPhone: {
      type: String,
      trim: true
    },
    guardianUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    address: {
      type: String,
      trim: true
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

ChildSchema.index({ centre: 1 });

module.exports = mongoose.model('Child', ChildSchema);
