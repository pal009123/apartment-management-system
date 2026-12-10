const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");

const swaggerSpec = require("./config/swagger");
const requestLogger = require("./middleware/requestLogger");
const createRateLimiter = require("./middleware/rateLimiter");
const errorHandler = require("./middleware/errorHandler");
const { UPLOAD_ROOT } = require("./middleware/uploadMiddleware");
const { registerEventListeners } = require("./events/appEvents");

const authRoutes = require("./routes/authRoutes");
const apartmentRoutes = require("./routes/apartmentRoutes");
const complaintRoutes = require("./routes/complaintRoutes");
const billRoutes = require("./routes/billRoutes");
const visitorRoutes = require("./routes/visitorRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const amenityRoutes = require("./routes/amenityRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const userRoutes = require("./routes/userRoutes");
const weatherRoutes = require("./routes/weatherRoutes");
const healthRoutes = require("./routes/healthRoutes");

const app = express();
app.set("trust proxy", 1);

registerEventListeners(() => app.get("io"));

// Security & performance middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true
  })
);
app.use(compression());
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

app.use("/api", (req, res, next) => {
  if (!req.path.startsWith("/docs")) {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});

// Static file serving for uploaded complaint photos & notice attachments
app.use("/uploads", express.static(UPLOAD_ROOT));

// OpenAPI / Swagger interactive API documentation
app.get("/api/docs.json", (req, res) => res.json(swaggerSpec));
app.get(["/api/docs", "/api/docs/"], (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://unpkg.com",
      "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://unpkg.com",
      "img-src 'self' data: https:",
      "font-src 'self' data: https:",
      "connect-src 'self'"
    ].join("; ")
  );
  res.type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Apartment Management System — API Docs</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui.min.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui-bundle.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui-standalone-preset.min.js"></script>
    <script>
      window.onload = function () {
        window.ui = SwaggerUIBundle({
          url: "/api/docs.json",
          dom_id: "#swagger-ui",
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          layout: "StandaloneLayout"
        });
      };
    </script>
  </body>
</html>`);
});

// Rate-limited authentication routes
const authLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 40 });
app.use("/api/auth", authLimiter, authRoutes);

// Core REST API endpoints
app.use("/api/apartments", apartmentRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/visitors", visitorRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/amenities", amenityRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/health", healthRoutes);

app.get("/api", (req, res) => {
  res.json({
    name: "Apartment Management System API",
    version: "1.0.0",
    docs: "/api/docs",
    health: "/api/health"
  });
});

// Serve built React client in production deployment (Render / Railway)
const clientDistPath = path.join(__dirname, "..", "..", "client", "dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get(/^(?!\/api|\/uploads).*/, (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.json({
      message: "Apartment Management System API is running",
      docs: "/api/docs",
      health: "/api/health"
    });
  });
}

app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
});

app.use(errorHandler);

module.exports = app;
