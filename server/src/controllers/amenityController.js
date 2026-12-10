const AmenityBooking = require("../models/AmenityBooking");

exports.getBookings = async (req, res, next) => {
  try {
    const { amenity, bookingDate } = req.query;
    const bookings = await AmenityBooking.findAll({ amenity, bookingDate });
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
};

exports.createBooking = async (req, res, next) => {
  try {
    const { amenity, bookingDate, timeSlot, notes } = req.body;

    const todayStr = new Date().toISOString().slice(0, 10);
    if (bookingDate < todayStr) {
      const error = new Error("Cannot book an amenity slot for a past date");
      error.status = 400;
      return next(error);
    }

    const conflict = await AmenityBooking.findConfirmedSlot({
      amenity,
      bookingDate,
      timeSlot
    });

    if (conflict) {
      const error = new Error("This amenity time slot is already booked");
      error.status = 409;
      return next(error);
    }

    const booking = await AmenityBooking.create({
      amenity,
      bookingDate,
      timeSlot,
      notes: notes || "",
      apartmentId: req.user.apartment || null,
      bookedBy: req.user.userId
    });

    res.status(201).json({ message: "Amenity slot booked", booking });
  } catch (error) {
    next(error);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const existing = await AmenityBooking.findById(req.params.id);
    if (!existing) {
      const error = new Error("Booking not found");
      error.status = 404;
      return next(error);
    }

    const ownerId = existing.bookedBy?._id || existing.bookedBy;
    const isOwner = String(ownerId) === String(req.user.userId);
    if (req.user.role !== "admin" && !isOwner) {
      const error = new Error("You can only cancel your own amenity bookings");
      error.status = 403;
      return next(error);
    }

    if (existing.status === "cancelled") {
      const error = new Error("Booking is already cancelled");
      error.status = 400;
      return next(error);
    }

    const booking = await AmenityBooking.cancel(req.params.id);
    res.json({ message: "Amenity booking cancelled", booking });
  } catch (error) {
    next(error);
  }
};
