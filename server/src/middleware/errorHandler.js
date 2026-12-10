const http = require("http");
const logger = require("../utils/logger");

const UNIQUE_CONSTRAINT_MESSAGES = {
  users_email_key: "Email is already registered",
  apartments_block_unit_number_key: "An apartment unit with this block and unit number already exists",
  maintenance_bills_bill_number_key: "A bill with this bill number already exists",
  maintenance_bills_apartment_id_billing_month_key: "A maintenance bill for this apartment and month already exists",
  visitors_pass_code_key: "Visitor pass code already exists",
  amenity_bookings_confirmed_slot_idx: "This amenity time slot is already booked"
};

/**
 * Centralized Express error handling middleware for PostgreSQL & HTTP errors.
 */
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || "Internal server error";

  if (err.code === "22P02") {
    status = 400;
    message = "Invalid identifier format";
  } else if (err.code === "23505") {
    status = 409;
    message = UNIQUE_CONSTRAINT_MESSAGES[err.constraint] || "Resource already exists";
  } else if (err.code === "23503") {
    status = 400;
    message = "Referenced record does not exist";
  } else if (err.code === "23514") {
    status = 400;
    message = "Provided value violates field constraints";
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
    userId: req.user?.userId,
    pgCode: err.code,
    pgConstraint: err.constraint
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
