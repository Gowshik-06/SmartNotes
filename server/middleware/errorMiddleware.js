// Handles requests that do not match any defined route
const notFound = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Centralized error handler: returns consistent JSON and never exposes stack traces
const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.status || error.statusCode || 500;
  let message = 'Internal server error';

  if (error.name === 'ValidationError') {
    // Mongoose schema validation failed
    statusCode = 400;
    const firstError = Object.values(error.errors)[0];
    message = firstError ? firstError.message : 'Invalid note data';
  } else if (error.name === 'CastError') {
    // Malformed MongoDB ObjectId reached a query
    statusCode = 400;
    message = 'Invalid note ID';
  } else if (error.type === 'entity.parse.failed') {
    // Malformed JSON request body
    statusCode = 400;
    message = 'Invalid JSON in request body';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (statusCode >= 400 && statusCode < 500) {
    // Known client error: its message is safe to share
    message = error.message || 'Bad request';
  }

  if (statusCode >= 500) {
    console.error(error);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = { notFound, errorHandler };
