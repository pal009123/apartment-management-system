const { query } = require("../config/db");

function formatBooking(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    amenity: row.amenity,
    bookingDate: row.booking_date,
    timeSlot: row.time_slot,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    bookedBy: row.bb_id
      ? { _id: row.bb_id, id: row.bb_id, name: row.bb_name, email: row.bb_email }
      : row.booked_by,
    apartment: row.apt_id
      ? { _id: row.apt_id, id: row.apt_id, unitNumber: row.apt_unit_number, block: row.apt_block }
      : null
  };
}

const BASE_SELECT = `
  SELECT b.*,
         u.id AS bb_id, u.name AS bb_name, u.email AS bb_email,
         a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block
  FROM public.amenity_bookings b
  LEFT JOIN public.users u ON b.booked_by = u.id
  LEFT JOIN public.apartments a ON b.apartment_id = a.id
`;

exports.findAll = async ({ amenity, bookingDate } = {}) => {
  const conditions = [];
  const params = [];
  if (amenity) {
    params.push(amenity);
    conditions.push(`b.amenity = $${params.length}`);
  }
  if (bookingDate) {
    params.push(bookingDate);
    conditions.push(`b.booking_date = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await query(
    `${BASE_SELECT} ${where} ORDER BY b.booking_date ASC, b.time_slot ASC`,
    params
  );
  return rows.map(formatBooking);
};

exports.findById = async (id) => {
  const { rows } = await query(`${BASE_SELECT} WHERE b.id = $1 LIMIT 1`, [id]);
  return formatBooking(rows[0]);
};

exports.findConfirmedSlot = async ({ amenity, bookingDate, timeSlot }) => {
  const { rows } = await query(
    `SELECT id FROM public.amenity_bookings
     WHERE amenity = $1 AND booking_date = $2 AND time_slot = $3 AND status = 'confirmed'
     LIMIT 1`,
    [amenity, bookingDate, timeSlot]
  );
  return rows[0] || null;
};

exports.create = async ({ amenity, bookingDate, timeSlot, notes = "", apartmentId, bookedBy }) => {
  const { rows } = await query(
    `INSERT INTO public.amenity_bookings (amenity, booking_date, time_slot, notes, apartment_id, booked_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [amenity, bookingDate, timeSlot.trim(), notes.trim(), apartmentId || null, bookedBy]
  );
  return exports.findById(rows[0].id);
};

exports.cancel = async (id) => {
  const res = await query(
    "UPDATE public.amenity_bookings SET status = 'cancelled' WHERE id = $1 AND status = 'confirmed' RETURNING id",
    [id]
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};
