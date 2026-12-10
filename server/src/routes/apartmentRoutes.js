const express = require("express");
const { body, param } = require("express-validator");
const apartmentController = require("../controllers/apartmentController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Apartments
 *   description: Apartment units CRUD and resident assignment
 */

router.use(authMiddleware);

/**
 * @swagger
 * /api/apartments:
 *   get:
 *     summary: List apartment units and occupancy summary
 *     tags: [Apartments]
 *     responses:
 *       200: { description: List of apartments }
 */
router.get("/", authorizeRoles("admin", "staff", "resident"), apartmentController.getApartments);

router.get(
  "/:id",
  authorizeRoles("admin", "staff", "resident"),
  [param("id").isUUID().withMessage("Invalid apartment ID")],
  validateRequest,
  apartmentController.getApartmentById
);

/**
 * @swagger
 * /api/apartments:
 *   post:
 *     summary: Create a new apartment unit (Admin only)
 *     tags: [Apartments]
 *     responses:
 *       201: { description: Created apartment unit }
 */
router.post(
  "/",
  authorizeRoles("admin"),
  [
    body("unitNumber").trim().notEmpty().withMessage("Unit number is required"),
    body("block").trim().notEmpty().withMessage("Block/Wing is required"),
    body("floor").isInt({ min: 0 }).withMessage("Floor must be a non-negative integer"),
    body("bhkType").optional().isIn(["1BHK", "2BHK", "3BHK", "4BHK", "Penthouse"]),
    body("areaSqFt").isFloat({ min: 200 }).withMessage("Area must be at least 200 sq.ft"),
    body("monthlyMaintenance").isFloat({ min: 0 }).withMessage("Maintenance fee must be >= 0")
  ],
  validateRequest,
  apartmentController.createApartment
);

router.put(
  "/:id",
  authorizeRoles("admin"),
  [
    param("id").isUUID().withMessage("Invalid apartment ID"),
    body("unitNumber").optional().trim().notEmpty().withMessage("Unit number cannot be empty"),
    body("block").optional().trim().notEmpty().withMessage("Block cannot be empty"),
    body("floor").optional().isInt({ min: 0 }).withMessage("Floor must be a non-negative integer"),
    body("bhkType").optional().isIn(["1BHK", "2BHK", "3BHK", "4BHK", "Penthouse"]),
    body("areaSqFt").optional().isFloat({ min: 200 }).withMessage("Area must be at least 200 sq.ft"),
    body("monthlyMaintenance").optional().isFloat({ min: 0 }).withMessage("Maintenance fee must be >= 0"),
    body("status").optional().isIn(["occupied", "vacant", "maintenance"]),
    body("parkingSlot").optional().trim().isLength({ max: 30 })
  ],
  validateRequest,
  apartmentController.updateApartment
);

router.patch(
  "/:id/assign",
  authorizeRoles("admin"),
  [
    param("id").isUUID().withMessage("Invalid apartment ID"),
    body("residentId").optional({ nullable: true }).isUUID().withMessage("Invalid resident ID")
  ],
  validateRequest,
  apartmentController.assignResident
);

router.delete(
  "/:id",
  authorizeRoles("admin"),
  [param("id").isUUID().withMessage("Invalid apartment ID")],
  validateRequest,
  apartmentController.deleteApartment
);

module.exports = router;
