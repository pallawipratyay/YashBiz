// ============================================================
//  YashBiz Marketing - Error Helper
//  Provides a small utility to create HTTP error objects
//  with a status code and message, compatible with the
//  centralized error handler middleware.
// ============================================================

/**
 * Create a new Error with an HTTP status code attached.
 * Optionally attach a structured `errors` object containing
 * field-level validation messages (e.g. { name: '...', budget: '...' }).
 *
 * @param {number} statusCode - HTTP status code (e.g. 400, 401, 403)
 * @param {string} message - Human-readable error message
 * @param {object} [errors] - Optional field-level error map
 * @returns {Error} An Error object with `.statusCode` set
 */
const createError = (statusCode, message, errors) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (errors) error.errors = errors;
  return error;
};

module.exports = { createError };
