const { validationResult } = require("express-validator");

/**
 * Collects express-validator errors and returns a standardized 400 response.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path,
    message: err.msg
  }));

  return res.status(400).json({
    message: errors[0]?.message || "Validation failed",
    errors
  });
}

module.exports = validateRequest;
