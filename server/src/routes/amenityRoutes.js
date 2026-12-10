const express = require("express");
const { body, param } = require("express-validator");
const amenityController = require("../controllers/amenityController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Amenities
 *   description: Clubhouse, gym, pool, banquet hall, and guest parking bookings
 */

router.use(authMiddleware);

router.get("/", authorizeRoles("admin", "staff", "resident"), amenityController.getBookings);

router.post(
  "/",
  authorizeRoles("admin", "resident"),
  [
    body("amenity").isIn(["clubhouse", "gym", "swimming_pool", "guest_parking", "banquet_hall"]),
    body("bookingDate").matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Date must be YYYY-MM-DD"),
    body("timeSlot").trim().notEmpty().withMessage("Time slot is required")
  ],
  validateRequest,
  amenityController.createBooking
);

router.patch(
  "/:id/cancel",
  authorizeRoles("admin", "resident"),
  [param("id").isUUID().withMessage("Invalid booking ID")],
  validateRequest,
  amenityController.cancelBooking
);

module.exports = router;
