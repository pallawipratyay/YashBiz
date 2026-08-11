// ============================================================
//  YashBiz Marketing - MongoDB Database Connection
//  This file establishes the connection to MongoDB using
//  Mongoose. It is imported by the server entry point.
// ============================================================

const mongoose = require('mongoose');

/**
 * Connects to the MongoDB database using the MONGO_URI
 * environment variable. Sets up connection pooling and
 * handles connection events.
 *
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Optional: you can set serverSelectionTimeoutMS if needed
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    // Exit the process with failure to avoid running a server
    // without a database connection.
    process.exit(1);
  }
};

// Export the connection utility
module.exports = connectDB;
