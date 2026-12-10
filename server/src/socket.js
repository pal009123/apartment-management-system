const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { query } = require("./config/db");
const logger = require("./utils/logger");

/**
 * Initializes Socket.IO with JWT handshake authentication and user/role rooms.
 */
function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || true,
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const { rows } = await query(
        "SELECT role, apartment_id, is_active FROM public.users WHERE id = $1 LIMIT 1",
        [decoded.userId]
      );
      const user = rows[0];

      if (!user || !user.is_active) {
        return next(new Error("Account inactive or not found"));
      }

      socket.userId = String(decoded.userId);
      socket.userRole = user.role;
      socket.apartmentId = user.apartment_id ? String(user.apartment_id) : null;

      next();
    } catch (error) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(socket.userId);
    socket.join(`role:${socket.userRole}`);
    if (socket.apartmentId) {
      socket.join(`apartment:${socket.apartmentId}`);
    }

    logger.debug("Socket client connected", {
      socketId: socket.id,
      userId: socket.userId,
      role: socket.userRole
    });

    socket.on("disconnect", (reason) => {
      logger.debug("Socket client disconnected", {
        socketId: socket.id,
        userId: socket.userId,
        reason
      });
    });
  });

  return io;
}

module.exports = initSocket;
