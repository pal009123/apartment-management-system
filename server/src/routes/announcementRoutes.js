const express = require("express");
const { body, param } = require("express-validator");
const announcementController = require("../controllers/announcementController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");
const { uploadNoticeAttachment } = require("../middleware/uploadMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Announcements
 *   description: Community notices and emergency alerts
 */

router.use(authMiddleware);

router.get("/", authorizeRoles("admin", "staff", "resident"), announcementController.getAnnouncements);

router.get(
  "/:id/attachment",
  authorizeRoles("admin", "staff", "resident"),
  [param("id").isUUID().withMessage("Invalid announcement ID")],
  validateRequest,
  announcementController.getAttachment
);

router.post(
  "/",
  authorizeRoles("admin"),
  uploadNoticeAttachment,
  [
    body("title").trim().isLength({ min: 3, max: 140 }).withMessage("Title must be 3-140 characters"),
    body("content").trim().isLength({ min: 5, max: 3000 }).withMessage("Content must be 5-3000 characters"),
    body("category").optional().isIn(["general", "maintenance", "event", "emergency"])
  ],
  validateRequest,
  announcementController.createAnnouncement
);

router.patch(
  "/:id/pin",
  authorizeRoles("admin"),
  [param("id").isUUID().withMessage("Invalid announcement ID")],
  validateRequest,
  announcementController.togglePin
);

router.delete(
  "/:id",
  authorizeRoles("admin"),
  [param("id").isUUID().withMessage("Invalid announcement ID")],
  validateRequest,
  announcementController.deleteAnnouncement
);

module.exports = router;
