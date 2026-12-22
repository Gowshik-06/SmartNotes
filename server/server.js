require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const noteRoutes = require('./routes/noteRoutes');
const todoRoutes = require('./routes/todoRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Global middleware
// CORS: only grant access to the configured frontend origin (plus tools with no Origin header)
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || origin === CLIENT_URL);
    },
  })
);
app.use(express.json());

// API routes
app.use('/api/notes', noteRoutes);
app.use('/api/todos', todoRoutes);

// 404 handler and centralized error handler (must stay after routes)
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`Smart Notes server running on http://localhost:${PORT}`);
    });

    server.on('error', (error) => {
      console.error(`Server error: ${error.message}`);
      process.exit(1);
    });
  } catch (error) {
    console.error(`Failed to connect to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

startServer();
