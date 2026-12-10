const jwt = require("jsonwebtoken");
const { query } = require("../config/db");

/**
 * Verifies the Bearer JWT token and loads the latest user role, active flag,
 * and apartment assignment from Supabase PostgreSQL so deactivated accounts
 * and role/unit changes take effect immediately across all routes.
 */
async function authMiddleware(req, res, next) {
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

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !decoded.userId) {
      const error = new Error("Invalid authentication payload");
      error.status = 401;
      return next(error);
    }
  } catch (err) {
    const error = new Error("Invalid or expired token");
    error.status = 401;
    return next(error);
  }

  try {
    const { rows } = await query(
      "SELECT id, role, is_active, apartment_id FROM public.users WHERE id = $1 LIMIT 1",
      [decoded.userId]
    );
    const user = rows[0];

    if (!user || !user.is_active) {
      const error = new Error("Account is inactive or no longer exists");
      error.status = 401;
      return next(error);
    }

    req.user = {
      userId: user.id,
      role: user.role,
      apartment: user.apartment_id ? String(user.apartment_id) : null
    };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = authMiddleware;
