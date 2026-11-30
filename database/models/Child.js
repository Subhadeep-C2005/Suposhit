
const mongoose = require("mongoose");

const childSchema = new mongoose.Schema(
    {
        childId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        dateOfBirth: {
            type: Date,
            required: true
        },

        gender: {
            type: String,
            enum: ["Male", "Female", "Other"],
            required: true
        },

        centreId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Centre",
            required: true
        },

        guardianName: {
            type: String,
            trim: true
        },

        guardianContact: {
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

module.exports = mongoose.model("Child", childSchema);
