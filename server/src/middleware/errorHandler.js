const http = require("http");
const logger = require("../utils/logger");

/**
 * Centralized Express error handling middleware for PostgreSQL & HTTP errors.
 */
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || "Internal server error";

  // PostgreSQL error codes (unique_violation, invalid_text_representation, check_violation, foreign_key_violation)
  if (err.code === "22P02") {
    status = 400;
    message = "Invalid identifier format";
  } else if (err.code === "23505") {
    status = 409;
    message = err.detail || "Resource already exists";
  } else if (err.code === "23503" || err.code === "23514") {
    status = 400;
    message = err.detail || "Constraint validation failed";
  } else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large (max 4 MB each)"
        : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE"
          ? "Too many files uploaded"
          : err.message;
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired token";
  }

  const meta = {
    method: req.method,
    path: req.originalUrl,
    status,
    userId: req.user?.userId
  };

  if (status >= 500) {
    logger.error(message, { ...meta, stack: err.stack });
  } else {
    logger.warn(message, meta);
  }

  if (res.headersSent) {
    return next(err);
  }

  const isProduction = process.env.NODE_ENV === "production";

  res.status(status).json({
    statusCode: status,
    error: http.STATUS_CODES[status] || "Error",
    message: status >= 500 && isProduction ? "Internal server error" : message
  });
}

module.exports = errorHandler;
