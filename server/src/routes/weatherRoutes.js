const express = require("express");
const weatherController = require("../controllers/weatherController");
const authMiddleware = require("../middleware/authMiddleware");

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
router.get("/", authMiddleware, weatherController.getComplexWeather);

module.exports = router;
