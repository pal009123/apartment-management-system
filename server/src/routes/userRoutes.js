const express = require("express");
const { body, param } = require("express-validator");
const userController = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: RBAC user management and staff directory
 */

router.use(authMiddleware);

router.get("/", authorizeRoles("admin"), userController.getUsers);
router.get("/staff", authorizeRoles("admin", "staff"), userController.getStaffDirectory);

router.patch(
  "/:id/role",
  authorizeRoles("admin"),
  [
    param("id").isUUID().withMessage("Invalid user ID"),
    body("role").optional().isIn(["resident", "staff", "admin"]),
    body("isActive").optional().isBoolean(),
    body("residencyType").optional().isIn(["owner", "tenant", "none"])
  ],
  validateRequest,
  userController.updateUserRoleOrStatus
);

module.exports = router;
