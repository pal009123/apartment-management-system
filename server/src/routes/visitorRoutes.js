const express = require("express");
const { body, param } = require("express-validator");
const visitorController = require("../controllers/visitorController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Visitors
 *   description: Gate pass pre-approvals and security check-in/check-out
 */

router.use(authMiddleware);

router.get("/", authorizeRoles("admin", "staff", "resident"), visitorController.getVisitors);

router.post(
  "/",
  authorizeRoles("admin", "staff", "resident"),
  [
    body("visitorName").trim().isLength({ min: 2, max: 80 }).withMessage("Visitor name is required"),
    body("phone").trim().isLength({ min: 7, max: 20 }).withMessage("Valid phone number is required"),
    body("purpose").optional().isIn(["guest", "delivery", "maintenance", "cab", "other"])
  ],
  validateRequest,
  visitorController.createVisitor
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "staff", "resident"),
  [
    param("id").isUUID().withMessage("Invalid visitor ID"),
    body("status").isIn(["expected", "checked_in", "checked_out", "cancelled"])
  ],
  validateRequest,
  visitorController.updateVisitorStatus
);

module.exports = router;
