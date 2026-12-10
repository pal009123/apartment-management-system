const fs = require("fs");
const { validationResult } = require("express-validator");

/**
 * Collects express-validator errors, cleans up any uploaded temporary files,
 * and returns a standardized 400 Bad Request JSON response.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const uploaded = [];
  if (req.file?.path) uploaded.push(req.file.path);
  if (Array.isArray(req.files)) {
    for (const f of req.files) {
      if (f?.path) uploaded.push(f.path);
    }
  }
  for (const filePath of uploaded) {
    fs.promises.unlink(filePath).catch(() => {});
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path,
    message: err.msg
  }));

  return res.status(400).json({
    statusCode: 400,
    error: "Bad Request",
    message: errors[0]?.message || "Validation failed",
    errors
  });
}

module.exports = validateRequest;
