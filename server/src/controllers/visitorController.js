const crypto = require("crypto");
const Visitor = require("../models/Visitor");
const Apartment = require("../models/Apartment");
const User = require("../models/User");
const { appEvents } = require("../events/appEvents");

exports.getVisitors = async (req, res, next) => {
  try {
    const { status, passCode } = req.query;

    const visitors = await Visitor.findAll({
      role: req.user.role,
      userId: req.user.userId,
      userApartmentId: req.user.apartment,
      status,
      passCode
    });

    res.json({ visitors });
  } catch (error) {
    next(error);
  }
};

exports.createVisitor = async (req, res, next) => {
  try {
    const { visitorName, phone, purpose, vehicleNumber, apartmentId, checkInNow } = req.body;

    let targetAptId = apartmentId || req.user.apartment;
    if (!targetAptId) {
      const freshUser = await User.findById(req.user.userId);
      targetAptId = freshUser?.apartment?._id || freshUser?.apartment || null;
    }

    if (!targetAptId) {
      const error = new Error("Apartment unit is required for visitor pass");
      error.status = 400;
      return next(error);
    }

    const apartment = await Apartment.findById(targetAptId);
    if (!apartment) {
      const error = new Error("Apartment unit not found");
      error.status = 404;
      return next(error);
    }

    if (
      req.user.role === "resident" &&
      req.user.apartment &&
      String(apartment.id) !== String(req.user.apartment)
    ) {
      const error = new Error("Residents can only create gate passes for their own apartment");
      error.status = 403;
      return next(error);
    }

    const passCode = `GATE-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const isImmediateGateEntry = Boolean(checkInNow) && ["admin", "staff"].includes(req.user.role);

    const visitor = await Visitor.create({
      visitorName,
      phone,
      purpose: purpose || "guest",
      vehicleNumber: vehicleNumber || "",
      apartmentId: apartment.id,
      residentId: apartment.resident?._id || apartment.resident || req.user.userId,
      passCode,
      status: isImmediateGateEntry ? "checked_in" : "expected",
      checkInTime: isImmediateGateEntry ? new Date() : null,
      loggedBy: req.user.userId
    });

    if (isImmediateGateEntry) {
      appEvents.emit("visitor:statusChanged", {
        visitor,
        actorId: req.user.userId
      });
    }

    res.status(201).json({ message: "Visitor pass created", visitor });
  } catch (error) {
    next(error);
  }
};

exports.updateVisitorStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const existing = await Visitor.findById(req.params.id);

    if (!existing) {
      const error = new Error("Visitor pass not found");
      error.status = 404;
      return next(error);
    }

    const residentId = existing.resident?._id || existing.resident;
    const visitorAptId = existing.apartment?._id || existing.apartment;
    const isOwnPass =
      String(residentId) === String(req.user.userId) ||
      (req.user.apartment && String(visitorAptId) === String(req.user.apartment));

    if (req.user.role === "resident") {
      if (!isOwnPass || status !== "cancelled") {
        const error = new Error("Residents can only cancel their own expected visitor passes");
        error.status = 403;
        return next(error);
      }
    }

    const VALID_TRANSITIONS = {
      expected: ["checked_in", "cancelled"],
      checked_in: ["checked_out"],
      checked_out: [],
      cancelled: []
    };

    const allowedNext = VALID_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(status)) {
      const error = new Error(
        `Cannot change visitor pass from "${existing.status.replace("_", " ")}" to "${status.replace("_", " ")}"`
      );
      error.status = 400;
      return next(error);
    }

    const visitor = await Visitor.updateStatus(req.params.id, {
      status,
      actorId: req.user.userId
    });

    appEvents.emit("visitor:statusChanged", {
      visitor,
      actorId: req.user.userId
    });

    res.json({
      message: `Visitor marked as ${status.replace("_", " ")}`,
      visitor
    });
  } catch (error) {
    next(error);
  }
};
