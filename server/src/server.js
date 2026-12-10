const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const http = require("http");
const app = require("./app");
const { connectDB, getPool } = require("./config/db");
const initSocket = require("./socket");
const { registerEventListeners } = require("./events/appEvents");
const logger = require("./utils/logger");

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.JWT_SECRET) {
    logger.error("JWT_SECRET is missing. Set it in server/.env before starting.");
    process.exit(1);
  }

  await connectDB();

  const httpServer = http.createServer(app);
  const io = initSocket(httpServer);
  app.set("io", io);

  registerEventListeners(() => app.get("io"));

  httpServer.listen(PORT, () => {
    logger.info(`Apartment Management server running on http://localhost:${PORT}`);
    logger.info(`Swagger API docs available at http://localhost:${PORT}/api/docs`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    httpServer.close(async () => {
      await getPool().end().catch(() => {});
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer();
