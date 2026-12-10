const express = require("express");
const healthController = require("../controllers/healthController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: API health check and runtime diagnostics
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200: { description: Service is healthy }
 */
router.get("/", healthController.getHealth);

router.get("/logs", authMiddleware, authorizeRoles("admin"), healthController.getRecentLogs);

module.exports = router;
