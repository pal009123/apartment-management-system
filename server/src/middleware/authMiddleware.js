const jwt = require("jsonwebtoken");

/**
 * Verifies the Bearer JWT token and attaches decoded payload to req.user.
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    const error = new Error("Authentication required");
    error.status = 401;
    return next(error);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    const error = new Error("Authentication token missing");
    error.status = 401;
    return next(error);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !decoded.userId) {
      const error = new Error("Invalid authentication payload");
      error.status = 401;
      return next(error);
    }
    req.user = decoded;
    next();
  } catch (err) {
    const error = new Error("Invalid or expired token");
    error.status = 401;
    return next(error);
  }
}

module.exports = authMiddleware;
