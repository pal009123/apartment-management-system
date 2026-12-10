const AmenityBooking = require("../models/AmenityBooking");

function isValidCalendarDate(dateStr) {
  const match = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function getComplexTodayDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.COMPLEX_TIMEZONE || "Asia/Kolkata"
  }).format(new Date());
}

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

    if (!isValidCalendarDate(bookingDate)) {
      const error = new Error("Invalid calendar booking date");
      error.status = 400;
      return next(error);
    }

    const todayStr = getComplexTodayDate();
    if (bookingDate < todayStr) {
      const error = new Error("Cannot book an amenity slot for a past date");
      error.status = 400;
      return next(error);
    }

    const result = await AmenityBooking.createAtomic({
      amenity,
      bookingDate,
      timeSlot,
      notes: notes || "",
      apartmentId: req.user.apartment || null,
      bookedBy: req.user.userId
    });

    if (result.invalidSlot) {
      const error = new Error("Time slot must be in HH:MM - HH:MM format with start before end");
      error.status = 400;
      return next(error);
    }

    if (result.conflict) {
      const error = new Error(
        result.conflictingSlot
          ? `This amenity is already booked on ${bookingDate} (${result.conflictingSlot})`
          : "This amenity time slot is already booked"
      );
      error.status = 409;
      return next(error);
    }

    res.status(201).json({ message: "Amenity slot booked", booking: result.booking });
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
