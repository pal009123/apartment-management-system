const fs = require("fs");
const path = require("path");
const Complaint = require("../models/Complaint");
const User = require("../models/User");
const { COMPLAINT_UPLOAD_DIR } = require("../middleware/uploadMiddleware");
const { appEvents } = require("../events/appEvents");
const logger = require("../utils/logger");

const SAFE_DOWNLOAD_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf"
]);

function sanitizeFilename(name) {
  return path.basename(String(name || "attachment")).replace(/["\\\r\n]/g, "_");
}

exports.getComplaints = async (req, res, next) => {
  try {
    const { status, category, priority, page = 1, limit = 20 } = req.query;

    const data = await Complaint.findPaginated({
      role: req.user.role,
      userId: req.user.userId,
      status,
      category,
      priority,
      page,
      limit
    });

    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.createComplaint = async (req, res, next) => {
  try {
    const { title, description, category, priority, apartmentId } = req.body;

    const user = await User.findById(req.user.userId);
    const userApartmentId = user?.apartment?._id || user?.apartment || null;

    if (
      req.user.role === "resident" &&
      apartmentId &&
      String(apartmentId) !== String(userApartmentId)
    ) {
      const error = new Error("Residents can only submit complaints for their own apartment");
      error.status = 403;
      return next(error);
    }

    const attachments = await Promise.all(
      (req.files || []).map(async (file) => {
        let contentBase64 = null;
        if (file.size <= 2 * 1024 * 1024) {
          const buf = await fs.promises.readFile(file.path).catch(() => null);
          if (buf) contentBase64 = buf.toString("base64");
        }
        return {
          filename: file.filename,
          originalName: sanitizeFilename(file.originalname),
          mimetype: file.mimetype,
          size: file.size,
          url: `/uploads/complaints/${file.filename}`,
          ...(contentBase64 ? { contentBase64 } : {})
        };
      })
    );

    const complaint = await Complaint.create({
      title,
      description,
      category: category || "other",
      priority: priority || "medium",
      apartmentId: req.user.role === "resident" ? userApartmentId : apartmentId || userApartmentId,
      createdBy: req.user.userId,
      attachments
    });

    appEvents.emit("complaint:created", {
      complaint,
      actorId: req.user.userId
    });

    logger.info("Complaint created", {
      complaintId: complaint.id,
      createdBy: req.user.userId
    });
    res.status(201).json({ message: "Complaint submitted", complaint });
  } catch (error) {
    next(error);
  }
};

exports.updateComplaintStatus = async (req, res, next) => {
  try {
    const { status, assignedTo, resolutionNotes } = req.body;
    const existing = await Complaint.findById(req.params.id);

    if (!existing) {
      const error = new Error("Complaint not found");
      error.status = 404;
      return next(error);
    }

    const assignedId = existing.assignedTo?._id || existing.assignedTo;
    if (
      req.user.role === "staff" &&
      assignedId &&
      String(assignedId) !== String(req.user.userId)
    ) {
      const error = new Error("This complaint is assigned to another staff member");
      error.status = 403;
      return next(error);
    }

    if (req.user.role === "admin" && assignedTo) {
      const assignee = await User.findById(assignedTo);
      if (!assignee || !assignee.isActive || !["staff", "admin"].includes(assignee.role)) {
        const error = new Error("Complaints can only be assigned to active staff or admin users");
        error.status = 400;
        return next(error);
      }
    }

    const complaint = await Complaint.updateStatus(req.params.id, {
      status,
      assignedTo: req.user.role === "admin" ? assignedTo : undefined,
      resolutionNotes
    });

    appEvents.emit("complaint:updated", {
      complaint,
      actorId: req.user.userId
    });

    res.json({ message: "Complaint updated", complaint });
  } catch (error) {
    next(error);
  }
};

exports.downloadAttachment = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id, {
      includeAttachmentData: true
    });
    if (!complaint) {
      const error = new Error("Complaint not found");
      error.status = 404;
      return next(error);
    }

    const ownerId = complaint.createdBy?._id || complaint.createdBy;
    if (req.user.role === "resident" && String(ownerId) !== String(req.user.userId)) {
      const error = new Error("You do not have permission to download this file");
      error.status = 403;
      return next(error);
    }

    const attachment = (complaint.attachments || []).find(
      (item) => item.filename === req.params.filename
    );
    if (!attachment) {
      const error = new Error("Attachment not found");
      error.status = 404;
      return next(error);
    }

    const safeName = sanitizeFilename(attachment.originalName || attachment.filename);
    const mime = SAFE_DOWNLOAD_MIMES.has(attachment.mimetype)
      ? attachment.mimetype
      : "application/octet-stream";

    const safeFilePath = path.resolve(
      COMPLAINT_UPLOAD_DIR,
      path.basename(attachment.filename)
    );
    if (
      safeFilePath.startsWith(path.resolve(COMPLAINT_UPLOAD_DIR)) &&
      fs.existsSync(safeFilePath)
    ) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.download(safeFilePath, safeName);
    }

    if (attachment.contentBase64) {
      const buf = Buffer.from(attachment.contentBase64, "base64");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Type", mime);
      res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
      return res.send(buf);
    }

    const error = new Error("File no longer exists on disk");
    error.status = 404;
    return next(error);
  } catch (error) {
    next(error);
  }
};

exports.deleteComplaint = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      const error = new Error("Complaint not found");
      error.status = 404;
      return next(error);
    }

    const ownerId = complaint.createdBy?._id || complaint.createdBy;
    const isOwner = String(ownerId) === String(req.user.userId);
    if (req.user.role !== "admin" && !(isOwner && complaint.status === "open")) {
      const error = new Error("Only admins or owners of open complaints can delete");
      error.status = 403;
      return next(error);
    }

    for (const file of complaint.attachments || []) {
      const filePath = path.join(COMPLAINT_UPLOAD_DIR, path.basename(file.filename));
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath).catch(() => {});
      }
    }

    await Complaint.deleteById(req.params.id);
    res.json({ message: "Complaint deleted" });
  } catch (error) {
    next(error);
  }
};
