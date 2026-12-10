const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const routeFiles = [
  "authRoutes.js",
  "apartmentRoutes.js",
  "complaintRoutes.js",
  "billRoutes.js",
  "visitorRoutes.js",
  "announcementRoutes.js",
  "amenityRoutes.js",
  "notificationRoutes.js",
  "userRoutes.js",
  "weatherRoutes.js",
  "healthRoutes.js"
].map((file) => path.join(__dirname, "..", "routes", file));

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Apartment Management System API",
      version: "1.0.0",
      description:
        "RESTful API for residential apartment management with JWT authentication, Role-Based Access Control (admin, staff, resident), Multer uploads & downloads, real-time Socket.IO notifications, and OpenWeather/Open-Meteo integration."
    },
    servers: [
      {
        url: "/",
        description: "Current server"
      },
      {
        url: "http://localhost:5000",
        description: "Local development server"
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            statusCode: { type: "integer" },
            error: { type: "string" },
            message: { type: "string" },
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  message: { type: "string" }
                }
              }
            }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: routeFiles
};

const swaggerSpec = swaggerJsdoc(options);

if (!swaggerSpec.paths || Object.keys(swaggerSpec.paths).length === 0) {
  const fallback = require("./openapi-paths.json");
  swaggerSpec.paths = fallback.paths || {};
  swaggerSpec.tags = fallback.tags || [];
}

module.exports = swaggerSpec;
