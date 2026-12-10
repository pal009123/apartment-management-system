const express = require("express");
const { body, param } = require("express-validator");
const billController = require("../controllers/billController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Bills
 *   description: Monthly maintenance billing, payments, and receipt downloads
 */

router.use(authMiddleware);

router.get("/", authorizeRoles("admin", "resident"), billController.getBills);

/**
 * @swagger
 * /api/bills/generate:
 *   post:
 *     summary: Generate monthly maintenance bills for occupied units (Admin only)
 *     tags: [Bills]
 *     responses:
 *       201: { description: Bills generated }
 */
router.post(
  "/generate",
  authorizeRoles("admin"),
  [
    body("billingMonth")
      .matches(/^\d{4}-\d{2}$/)
      .withMessage("Billing month must be in YYYY-MM format"),
    body("dueDate").isISO8601().withMessage("Valid due date is required"),
    body("waterCharge").optional().isFloat({ min: 0 }),
    body("parkingFee").optional().isFloat({ min: 0 }),
    body("lateFee").optional().isFloat({ min: 0 })
  ],
  validateRequest,
  billController.generateBills
);

router.post(
  "/:id/pay",
  authorizeRoles("admin", "resident"),
  [
    param("id").isUUID().withMessage("Invalid bill ID"),
    body("paymentMethod").optional().isIn(["upi", "card", "netbanking", "cash"])
  ],
  validateRequest,
  billController.payBill
);

router.get(
  "/:id/receipt",
  authorizeRoles("admin", "resident"),
  [param("id").isUUID().withMessage("Invalid bill ID")],
  validateRequest,
  billController.downloadReceipt
);

module.exports = router;
