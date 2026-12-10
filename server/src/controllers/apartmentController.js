const Apartment = require("../models/Apartment");
const logger = require("../utils/logger");

exports.getApartments = async (req, res, next) => {
  try {
    const { block, status, search } = req.query;

    const apartments = await Apartment.findAll({
      role: req.user.role,
      userApartmentId: req.user.apartment,
      block,
      status,
      search
    });

    const summary = {
      total: apartments.length,
      occupied: apartments.filter((a) => a.status === "occupied").length,
      vacant: apartments.filter((a) => a.status === "vacant").length,
      maintenance: apartments.filter((a) => a.status === "maintenance").length
    };

    res.json({ apartments, summary });
  } catch (error) {
    next(error);
  }
};

exports.getApartmentById = async (req, res, next) => {
  try {
    const apartment = await Apartment.findById(req.params.id);

    if (!apartment) {
      const error = new Error("Apartment unit not found");
      error.status = 404;
      return next(error);
    }

    if (
      req.user.role === "resident" &&
      String(apartment.id) !== String(req.user.apartment) &&
      apartment.status !== "vacant"
    ) {
      const error = new Error("Access denied to this apartment unit");
      error.status = 403;
      return next(error);
    }

    res.json({ apartment });
  } catch (error) {
    next(error);
  }
};

exports.createApartment = async (req, res, next) => {
  try {
    const apartment = await Apartment.create(req.body);
    logger.info("Apartment created", {
      apartmentId: apartment.id,
      unit: `${apartment.block}-${apartment.unitNumber}`
    });
    res.status(201).json({ message: "Apartment unit created", apartment });
  } catch (error) {
    next(error);
  }
};

exports.updateApartment = async (req, res, next) => {
  try {
    const existing = await Apartment.findById(req.params.id);
    if (!existing) {
      const error = new Error("Apartment unit not found");
      error.status = 404;
      return next(error);
    }

    if (req.body.status === "vacant" && existing.resident) {
      const error = new Error("Unassign the resident before marking this unit vacant");
      error.status = 400;
      return next(error);
    }

    if (req.body.status === "occupied" && !existing.resident) {
      const error = new Error("Assign a resident before marking this unit occupied");
      error.status = 400;
      return next(error);
    }

    const apartment = await Apartment.updateById(req.params.id, req.body);
    res.json({ message: "Apartment unit updated", apartment });
  } catch (error) {
    next(error);
  }
};

exports.assignResident = async (req, res, next) => {
  try {
    const { residentId } = req.body;
    const result = await Apartment.assignResident(req.params.id, residentId);

    if (result.notFound === "apartment") {
      const error = new Error("Apartment unit not found");
      error.status = 404;
      return next(error);
    }
    if (result.notFound === "resident") {
      const error = new Error("Resident user not found");
      error.status = 404;
      return next(error);
    }
    if (result.action === "unassigned") {
      return res.json({
        message: "Resident unassigned from unit",
        apartment: result.apartment
      });
    }

    logger.info("Resident assigned to apartment", {
      apartmentId: req.params.id,
      residentId
    });

    res.json({
      message: "Resident assigned successfully",
      apartment: result.apartment
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteApartment = async (req, res, next) => {
  try {
    const deleted = await Apartment.deleteById(req.params.id);
    if (!deleted) {
      const error = new Error("Apartment unit not found");
      error.status = 404;
      return next(error);
    }

    res.json({ message: "Apartment unit deleted" });
  } catch (error) {
    next(error);
  }
};
