/**
 * Lightweight in-memory sliding-window rate limiter to protect auth and API routes.
 */
function createRateLimiter({
  windowMs = 60 * 1000,
  maxRequests = 120,
  message = "Too many requests, please try again later"
} = {}) {
  const hits = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, windowMs);
  if (cleanupTimer.unref) cleanupTimer.unref();

  return (req, res, next) => {
    if (process.env.NODE_ENV === "test") {
      return next();
    }

    const key = req.ip || "unknown";
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 1, resetAt: now + windowMs };
      hits.set(key, entry);
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, maxRequests - 1)));
      return next();
    }

    entry.count += 1;
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, maxRequests - entry.count)));

    if (entry.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        statusCode: 429,
        error: "Too Many Requests",
        message
      });
    }

    next();
  };
}

module.exports = createRateLimiter;
