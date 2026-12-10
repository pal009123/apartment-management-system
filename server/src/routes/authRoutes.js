const express = require("express");
const { body } = require("express-validator");
const authController = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User registration, login, and profile management
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new resident account
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: "Aarav Sharma" }
 *               email: { type: string, example: "aarav@skyline.com" }
 *               phone: { type: string, example: "+91 9876543210" }
 *               password: { type: string, example: "secret123" }
 *               residencyType: { type: string, enum: [owner, tenant] }
 *     responses:
 *       201: { description: Registered successfully }
 *       409: { description: Email already exists }
 */
router.post(
  "/register",
  [
    body("name").trim().isLength({ min: 2, max: 60 }).withMessage("Name must be 2-60 characters"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("phone").optional().trim().isLength({ max: 20 }).withMessage("Phone cannot exceed 20 characters"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("residencyType").optional().isIn(["owner", "tenant"])
  ],
  validateRequest,
  authController.register
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Authenticate user and return JWT token
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: "admin@skyline.com" }
 *               password: { type: string, example: "Admin@123" }
 *     responses:
 *       200: { description: Login successful }
 *       401: { description: Invalid credentials }
 */
router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required")
  ],
  validateRequest,
  authController.login
);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get currently authenticated user profile
 *     tags: [Auth]
 *     responses:
 *       200: { description: Current user profile }
 */
router.get("/me", authMiddleware, authController.getMe);

router.patch(
  "/me",
  authMiddleware,
  [
    body("name").optional().trim().isLength({ min: 2, max: 60 }),
    body("phone").optional().trim().isLength({ max: 20 })
  ],
  validateRequest,
  authController.updateProfile
);

module.exports = router;
