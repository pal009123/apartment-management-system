const Announcement = require("../models/Announcement");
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
    const attachmentUrl = req.file ? `/uploads/announcements/${req.file.filename}` : "";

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
