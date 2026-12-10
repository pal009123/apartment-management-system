const { query } = require("../config/db");

/**
 * Role-Based Access Control (RBAC) middleware.
 * Reads the latest user role and active status from Supabase PostgreSQL on each request
 * so role changes take effect immediately without waiting for token expiry.
 */
function authorizeRoles(...allowedRoles) {
  return async (req, res, next) => {
    try {
      const { rows } = await query(
        "SELECT id, role, is_active, apartment_id FROM public.users WHERE id = $1 LIMIT 1",
        [req.user.userId]
      );
      const user = rows[0];

      if (!user || !user.is_active) {
        const error = new Error("Account is inactive or no longer exists");
        error.status = 401;
        return next(error);
      }

      if (!allowedRoles.includes(user.role)) {
        const error = new Error("You do not have permission to perform this action");
        error.status = 403;
        return next(error);
      }

      req.user.role = user.role;
      req.user.apartment = user.apartment_id ? String(user.apartment_id) : null;
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = authorizeRoles;
