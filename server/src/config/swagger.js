const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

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
  apis: [path.join(__dirname, "..", "routes", "*.js").replace(/\\/g, "/")]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
