const mongoose = require("mongoose");
const connectDB = require("../config/db");

const testConnection = async () => {
    try {
        await connectDB();

        console.log("Database connection test successful!");

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

testConnection();