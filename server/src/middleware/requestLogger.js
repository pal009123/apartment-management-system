const logger = require("../utils/logger");

/**
 * Logs HTTP requests and attaches X-Response-Time header for performance monitoring.
 */
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    const duration = `${elapsedMs.toFixed(1)}ms`;

    const meta = {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration,
      ip: req.ip,
      userId: req.user?.userId
    };

    if (elapsedMs > 500) {
      logger.warn("Slow HTTP request detected", meta);
    } else if (process.env.NODE_ENV !== "test") {
      logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} (${duration})`);
    }
  });

  // Override writeHead once to safely attach X-Response-Time before headers flush
  const origWriteHead = res.writeHead;
  res.writeHead = function writeHeadWithTiming(...args) {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
      res.setHeader("X-Response-Time", `${elapsedMs.toFixed(1)}ms`);
    }
    return origWriteHead.apply(this, args);
  };

  next();
}

module.exports = requestLogger;
