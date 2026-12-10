const fs = require("fs");
const path = require("path");
const Announcement = require("../models/Announcement");
const { NOTICE_UPLOAD_DIR } = require("../middleware/uploadMiddleware");
const { appEvents } = require("../events/appEvents");

exports.getAnnouncements = async (req, res, next) => {
  try {
    const { category } = req.query;
    const announcements = await Announcement.findAll({ category });
    res.json({ announcements });
  } catch (error) {
    next(error);
  }
};

exports.createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, category, pinned } = req.body;
    let attachmentUrl = "";

    if (req.file) {
      if (req.file.size <= 2 * 1024 * 1024) {
        const buf = await fs.promises.readFile(req.file.path).catch(() => null);
        if (buf) {
          attachmentUrl = `data:${req.file.mimetype};base64,${buf.toString("base64")}`;
        }
      }
      if (!attachmentUrl) {
        attachmentUrl = `/uploads/announcements/${req.file.filename}`;
      }
    }

    const announcement = await Announcement.create({
      title,
      content,
      category: category || "general",
      pinned: pinned === true || pinned === "true",
      attachmentUrl,
      createdBy: req.user.userId
    });

    appEvents.emit("announcement:published", {
      announcement,
      actorId: req.user.userId
    });

    res.status(201).json({ message: "Announcement published", announcement });
  } catch (error) {
    next(error);
  }
};

const ALLOWED_INLINE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf"
]);

exports.getAttachment = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement || !announcement.attachmentUrl) {
      const error = new Error("Attachment not found");
      error.status = 404;
      return next(error);
    }

    if (announcement.attachmentUrl.startsWith("data:")) {
      const match = announcement.attachmentUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match || !ALLOWED_INLINE_MIMES.has(match[1])) {
        const error = new Error("Invalid or unsupported attachment data");
        error.status = 400;
        return next(error);
      }
      const [, mimetype, b64] = match;
      const ext = mimetype.split("/")[1] || "bin";
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Type", mimetype);
      res.setHeader("Content-Disposition", `inline; filename="notice-${announcement.id}.${ext}"`);
      return res.send(Buffer.from(b64, "base64"));
    }

    const safeFilePath = path.resolve(
      NOTICE_UPLOAD_DIR,
      path.basename(announcement.attachmentUrl)
    );
    if (safeFilePath.startsWith(path.resolve(NOTICE_UPLOAD_DIR)) && fs.existsSync(safeFilePath)) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.sendFile(safeFilePath);
    }

    const error = new Error("Attachment file no longer exists on disk");
    error.status = 404;
    return next(error);
  } catch (error) {
    next(error);
  }
};

exports.togglePin = async (req, res, next) => {
  try {
    const announcement = await Announcement.togglePin(req.params.id);
    if (!announcement) {
      const error = new Error("Announcement not found");
      error.status = 404;
      return next(error);
    }

    res.json({ message: "Announcement pin status updated", announcement });
  } catch (error) {
    next(error);
  }
};

exports.deleteAnnouncement = async (req, res, next) => {
  try {
    const deleted = await Announcement.deleteById(req.params.id);
    if (!deleted) {
      const error = new Error("Announcement not found");
      error.status = 404;
      return next(error);
    }

    res.json({ message: "Announcement deleted" });
  } catch (error) {
    next(error);
  }
};
