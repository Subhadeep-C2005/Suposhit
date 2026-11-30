
const dns = require("dns");

// Fix Node.js DNS resolution
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({
    path: path.resolve(__dirname, "../.env")
});

const connectDB = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing");
        }

        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 15000
        });

        console.log("MongoDB connected successfully!");
        console.log("Database:", mongoose.connection.name);

    } catch (error) {
        console.log("\n--- MongoDB Diagnostic Information ---");
        console.log("Error name:", error.name);
        console.log("Error code:", error.code || "Not provided");

        if (error.reason?.servers) {
            for (const [address, server] of error.reason.servers) {
                console.log("Server:", address);
                console.log("Server error:", server.error?.message || "None");
            }
        } else {
            console.log("Details:", error.message);
        }

        throw error;
    }
};

module.exports = connectDB;
