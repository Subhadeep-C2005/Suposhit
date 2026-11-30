
const mongoose = require("mongoose");
const connectDB = require("../config/db");

const Centre = require("../models/Center");
const Child = require("../models/Child");
const Measurement = require("../models/Measurement");

async function seedData() {
  try {
    await connectDB();

    // 1. Create an Anganwadi centre
    const centre = await Centre.create({
      centreId: "AWC001",
      centreName: "Sample Anganwadi Centre",
      address: "Bhubaneswar, Odisha",
      district: "Khordha",
      state: "Odisha",
      contactNumber: "9999999999",
    });

    console.log("Centre created:", centre.centreId);

    // 2. Create a child linked to the centre
    const child = await Child.create({
      childId: "CHILD001",
      name: "Sample Child",
      dateOfBirth: new Date("2022-01-15"),
      gender: "Male",
      centreId: centre._id,
      guardianName: "Sample Guardian",
      guardianContact: "9999999998",
    });

    console.log("Child created:", child.childId);

    // 3. Create a measurement linked to the child
    const measurement = await Measurement.create({
      childId: child._id,
      measurementDate: new Date(),
      ageInMonths: 58,
      heightCm: 105,
      weightKg: 17,
      muacCm: 14,
      notes: "Sample measurement data",
    });

    console.log("Measurement created:", measurement._id);
    console.log("All sample data inserted successfully!");

  } catch (error) {
    console.error("Seeding error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedData();
