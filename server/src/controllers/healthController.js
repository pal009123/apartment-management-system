const fs = require("fs");
const path = require("path");
const { checkDatabaseHealth } = require("../config/db");

exports.getHealth = async (req, res) => {
  const mem = process.memoryUsage();
  const dbStatus = await checkDatabaseHealth();

  res.json({
    status: "ok",
    service: "apartment-management-api",
    provider: "supabase-postgresql",
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.round(process.uptime()),
    database: dbStatus,
    memoryMB: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024)
    },
    timestamp: new Date().toISOString()
  });
};

exports.getRecentLogs = async (req, res, next) => {
  try {
    const logPath = path.join(__dirname, "..", "..", "logs", "combined.log");
    if (!fs.existsSync(logPath)) {
      return res.json({ logs: [] });
    }

    const raw = await fs.promises.readFile(logPath, "utf8");
    const lines = raw
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(-40)
      .reverse()
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return { message: line };
        }
      });

    res.json({ logs: lines });
  } catch (error) {
    next(error);
  }
};
