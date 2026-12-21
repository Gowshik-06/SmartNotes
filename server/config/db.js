const mongoose = require('mongoose');

// Log errors that happen after the initial connection (e.g. lost connection)
mongoose.connection.on('error', (error) => {
  console.error(`MongoDB connection error: ${error.message}`);
});

/**
 * Connect to MongoDB using the MONGO_URI from environment variables.
 * Throws if the URI is missing or the connection cannot be established.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined. Check the server .env file.');
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(
    `MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`
  );
};

module.exports = connectDB;
