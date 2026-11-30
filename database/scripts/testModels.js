
const mongoose = require("mongoose");
const connectDB = require("../config/db");

const Child = require("../models/Child");
const Centre = require("../models/Center");
const Measurement = require("../models/Measurement");

async function testModels() {
  try {
    await connectDB();

    console.log("MongoDB connected!");

    console.log("Child model:", Child.modelName);
    console.log("Centre model:", Centre.modelName);
    console.log("Measurement model:", Measurement.modelName);

    console.log("All models loaded successfully!");
  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

testModels();
