/**
 * Role-Based Access Control (RBAC) middleware.
 * Uses the fresh user role attached by authMiddleware.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const error = new Error("You do not have permission to perform this action");
      error.status = 403;
      return next(error);
    }
    next();
  };
}

module.exports = authorizeRoles;
