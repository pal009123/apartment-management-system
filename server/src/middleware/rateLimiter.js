/**
 * Lightweight in-memory sliding-window rate limiter to protect auth and API routes.
 */
function createRateLimiter({ windowMs = 60 * 1000, maxRequests = 120, message = "Too many requests, please try again later" } = {}) {
  const hits = new Map();

  // Periodically prune expired keys so memory stays bounded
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
      return next();
    }

    entry.count += 1;
    if (entry.count > maxRequests) {
      return res.status(429).json({ message });
    }

    next();
  };
}

module.exports = createRateLimiter;
