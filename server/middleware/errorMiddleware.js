// ============================================================
//  YashBiz Marketing - Error Handling Middleware
//  Provides:
//    - notFound: 404 handler for unknown routes
//    - errorHandler: centralized error handler that formats
//      common Mongoose errors (validation, duplicate key, cast)
//      and returns consistent JSON responses.
// ============================================================

// ------------------------------------------------------------
// 404 Not Found handler
// ------------------------------------------------------------
const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

// ------------------------------------------------------------
// Centralized error handler
// ------------------------------------------------------------
const errorHandler = (err, req, res, next) => {
  // Prefer the explicit statusCode set on the error (via createError),
  // otherwise fall back to the response status or 500.
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message || 'Internal Server Error';

  // Mongoose validation error (e.g., missing required fields)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  // Mongoose duplicate key error (e.g., duplicate email)
  if (err.code === 11000) {
    statusCode = err.keyPattern?.isInitialAdmin || err.keyPattern?.role ? 409 : 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    if (err.keyPattern?.role) {
      message = 'Admin account already exists. Only one Admin is allowed in the system.';
    } else if (err.keyPattern?.isInitialAdmin) {
      message = 'Admin account already exists. Only one Admin is allowed.';
    } else if (field === 'email') {
      message = 'An account already exists with this email address.';
      statusCode = 409;
    } else {
      message = `Duplicate value for ${field}. Please use a different value.`;
    }
  }

  // Mongoose invalid ObjectId (e.g., bad id in URL)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // JSON Web Token errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token. Please log in again.';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your token has expired. Please log in again.';
  }

  // Log the full error stack in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err.stack);
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(err.errors && { errors: err.errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
