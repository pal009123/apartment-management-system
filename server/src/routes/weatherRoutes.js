const express = require("express");
const { query } = require("express-validator");
const weatherController = require("../controllers/weatherController");
const authMiddleware = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Weather
 *   description: External Weather API integration
 */

/**
 * @swagger
 * /api/weather:
 *   get:
 *     summary: Fetch live weather for the apartment complex city
 *     tags: [Weather]
 *     parameters:
 *       - in: query
 *         name: city
 *         schema: { type: string, default: Bengaluru }
 *     responses:
 *       200: { description: Weather data }
 */
router.get(
  "/",
  authMiddleware,
  [query("city").optional().trim().isLength({ min: 1, max: 80 }).withMessage("City must be 1-80 characters")],
  validateRequest,
  weatherController.getComplexWeather
);

module.exports = router;
