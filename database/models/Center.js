
const mongoose = require("mongoose");

const centreSchema = new mongoose.Schema(
  {
    centreId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    centreName: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
    },

    district: {
      type: String,
      required: true,
    },

    state: {
      type: String,
      default: "Odisha",
    },

    contactNumber: {
      type: String,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Centre", centreSchema);
