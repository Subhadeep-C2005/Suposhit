
const mongoose = require("mongoose");

const measurementSchema = new mongoose.Schema(
  {
    childId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Child",
      required: true,
    },

    measuredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    measurementDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    ageInMonths: {
      type: Number,
      required: true,
      min: 0,
    },

    heightCm: {
      type: Number,
      required: true,
      min: 0,
    },

    weightKg: {
      type: Number,
      required: true,
      min: 0,
    },

    muacCm: {
      type: Number,
      min: 0,
    },

    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Measurement", measurementSchema);
