const express = require("express");
const { body, param } = require("express-validator");
const complaintController = require("../controllers/complaintController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");
const { uploadComplaintAttachments } = require("../middleware/uploadMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Complaints
 *   description: Maintenance complaints with Multer file uploads and downloads
 */

router.use(authMiddleware);

/**
 * @swagger
 * /api/complaints:
 *   get:
 *     summary: List maintenance complaints (scoped by RBAC role)
 *     tags: [Complaints]
 *     responses:
 *       200: { description: Paginated complaints list }
 */
router.get("/", authorizeRoles("admin", "staff", "resident"), complaintController.getComplaints);

/**
 * @swagger
 * /api/complaints:
 *   post:
 *     summary: Submit a maintenance complaint with optional image/PDF attachments
 *     tags: [Complaints]
 *     responses:
 *       201: { description: Complaint submitted }
 */
router.post(
  "/",
  authorizeRoles("admin", "staff", "resident"),
  uploadComplaintAttachments,
  [
    body("title").trim().isLength({ min: 3, max: 120 }).withMessage("Title must be 3-120 characters"),
    body("description").trim().isLength({ min: 5, max: 2000 }).withMessage("Description must be 5-2000 characters"),
    body("category").optional().isIn(["plumbing", "electrical", "cleaning", "security", "lift", "other"]),
    body("priority").optional().isIn(["low", "medium", "high", "urgent"])
  ],
  validateRequest,
  complaintController.createComplaint
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "staff"),
  [
    param("id").isUUID().withMessage("Invalid complaint ID"),
    body("status").optional().isIn(["open", "in_progress", "resolved", "closed"]),
    body("assignedTo").optional({ nullable: true }).isUUID().withMessage("Invalid staff ID")
  ],
  validateRequest,
  complaintController.updateComplaintStatus
);

router.get(
  "/:id/attachments/:filename",
  authorizeRoles("admin", "staff", "resident"),
  [param("id").isUUID().withMessage("Invalid complaint ID")],
  validateRequest,
  complaintController.downloadAttachment
);

router.delete(
  "/:id",
  authorizeRoles("admin", "resident"),
  [param("id").isUUID().withMessage("Invalid complaint ID")],
  validateRequest,
  complaintController.deleteComplaint
);

module.exports = router;
