const EventEmitter = require("events");
const { query } = require("../config/db");
const logger = require("../utils/logger");

class AppEventBus extends EventEmitter {}

const appEvents = new AppEventBus();

function mapNotificationRow(row) {
  return {
    _id: row.id,
    id: row.id,
    recipient: row.recipient_id,
    sender: row.sender_id ? { _id: row.sender_id, id: row.sender_id } : null,
    type: row.type,
    title: row.title,
    message: row.message,
    link: row.link,
    isRead: row.is_read,
    createdAt: row.created_at
  };
}

let listenersRegistered = false;

/**
 * Persists notifications in Supabase PostgreSQL and dispatches Socket.IO events.
 */
function registerEventListeners(getIO) {
  if (listenersRegistered) return;
  listenersRegistered = true;
  async function notifyUsers({ recipientIds, senderId, type, title, message, link = "/" }) {
    const uniqueIds = [...new Set(recipientIds.filter(Boolean).map(String))].filter(
      (id) => !senderId || id !== String(senderId)
    );
    if (uniqueIds.length === 0) return;

    const { rows } = await query(
      `INSERT INTO public.notifications (recipient_id, sender_id, type, title, message, link)
       SELECT unnest($1::uuid[]), $2::uuid, $3, $4, $5, $6
       RETURNING *`,
      [uniqueIds, senderId || null, type, title, message, link]
    );

    const io = getIO();
    if (io) {
      for (const row of rows) {
        io.to(String(row.recipient_id)).emit("notification", mapNotificationRow(row));
      }
    }
  }

  appEvents.on("complaint:created", async ({ complaint, actorId }) => {
    try {
      const { rows } = await query(
        "SELECT id FROM public.users WHERE role IN ('admin', 'staff') AND is_active = true"
      );

      await notifyUsers({
        recipientIds: rows.map((u) => u.id),
        senderId: actorId,
        type: "complaint",
        title: "New Maintenance Complaint",
        message: `${complaint.title} (${complaint.priority.toUpperCase()} priority)`,
        link: "/complaints"
      });
    } catch (error) {
      logger.error("Failed handling complaint:created event", { error: error.message });
    }
  });

  appEvents.on("complaint:updated", async ({ complaint, actorId }) => {
    try {
      const targets = [complaint.createdBy?._id || complaint.createdBy];
      if (complaint.assignedTo) {
        targets.push(complaint.assignedTo?._id || complaint.assignedTo);
      }

      await notifyUsers({
        recipientIds: targets,
        senderId: actorId,
        type: "complaint",
        title: "Complaint Updated",
        message: `"${complaint.title}" is now ${complaint.status.replace("_", " ")}`,
        link: "/complaints"
      });
    } catch (error) {
      logger.error("Failed handling complaint:updated event", { error: error.message });
    }
  });

  appEvents.on("bill:generated", async ({ bill, actorId }) => {
    try {
      const residentId = bill.resident?._id || bill.resident;
      if (!residentId) return;

      await notifyUsers({
        recipientIds: [residentId],
        senderId: actorId,
        type: "bill",
        title: "New Maintenance Bill",
        message: `Bill ${bill.billNumber} for ${bill.billingMonth} (₹${bill.amount}) is due`,
        link: "/bills"
      });
    } catch (error) {
      logger.error("Failed handling bill:generated event", { error: error.message });
    }
  });

  appEvents.on("visitor:statusChanged", async ({ visitor, actorId }) => {
    try {
      const residentId = visitor.resident?._id || visitor.resident;
      if (!residentId) return;

      await notifyUsers({
        recipientIds: [residentId],
        senderId: actorId,
        type: "visitor",
        title: "Visitor Gate Update",
        message: `${visitor.visitorName} is ${visitor.status.replace("_", " ")}`,
        link: "/visitors"
      });
    } catch (error) {
      logger.error("Failed handling visitor:statusChanged event", { error: error.message });
    }
  });

  appEvents.on("announcement:published", async ({ announcement, actorId }) => {
    try {
      const { rows } = await query(
        "SELECT id FROM public.users WHERE is_active = true"
      );

      await notifyUsers({
        recipientIds: rows.map((u) => u.id),
        senderId: actorId,
        type: "announcement",
        title: `Notice: ${announcement.title}`,
        message: announcement.content.slice(0, 120),
        link: "/announcements"
      });

      const io = getIO();
      if (io) {
        io.emit("announcement:new", announcement);
      }
    } catch (error) {
      logger.error("Failed handling announcement:published event", { error: error.message });
    }
  });
}

module.exports = { appEvents, registerEventListeners };
