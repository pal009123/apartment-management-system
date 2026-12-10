const User = require("../models/User");
const logger = require("../utils/logger");

exports.getUsers = async (req, res, next) => {
  try {
    const { role } = req.query;
    const users = await User.findAll({ role });
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

exports.getStaffDirectory = async (req, res, next) => {
  try {
    const staff = await User.findStaffDirectory();
    res.json({ staff });
  } catch (error) {
    next(error);
  }
};

exports.updateUserRoleOrStatus = async (req, res, next) => {
  try {
    const { role, isActive, residencyType } = req.body;
    const isSelf = String(req.params.id) === String(req.user.userId);

    if (isSelf && (role !== undefined || isActive === false)) {
      const error = new Error(
        "You cannot change your own role or deactivate your own account"
      );
      error.status = 400;
      return next(error);
    }

    const user = await User.updateRoleOrStatus(req.params.id, {
      role,
      isActive,
      residencyType
    });

    if (!user) {
      const error = new Error("User not found");
      error.status = 404;
      return next(error);
    }

    logger.info("User RBAC/status updated", {
      targetUserId: user.id,
      updatedBy: req.user.userId,
      role,
      isActive,
      residencyType
    });

    res.json({ message: "User updated successfully", user });
  } catch (error) {
    next(error);
  }
};
