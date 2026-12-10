const { getPool, query } = require("../config/db");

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

function parseTimeSlotRange(slotStr) {
  const match = String(slotStr || "")
    .trim()
    .match(/^([01]\d|2[0-3]):([0-5]\d)\s*-\s*([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;

  const startMin = Number(match[1]) * 60 + Number(match[2]);
  const endMin = Number(match[3]) * 60 + Number(match[4]);
  if (startMin >= endMin) return null;

  const canonical = `${match[1]}:${match[2]} - ${match[3]}:${match[4]}`;
  return { canonical, startMin, endMin };
}

const BASE_SELECT = `
  SELECT b.*,
         u.id AS bb_id, u.name AS bb_name, u.email AS bb_email,
         a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block
  FROM public.amenity_bookings b
  LEFT JOIN public.users u ON b.booked_by = u.id
  LEFT JOIN public.apartments a ON b.apartment_id = a.id
`;

exports.parseTimeSlotRange = parseTimeSlotRange;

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

/**
 * Atomically checks for exact or overlapping time slots on (amenity, bookingDate)
 * under a PostgreSQL transaction advisory lock, then inserts the booking.
 */
exports.createAtomic = async ({ amenity, bookingDate, timeSlot, notes = "", apartmentId, bookedBy }) => {
  const parsed = parseTimeSlotRange(timeSlot);
  if (!parsed) {
    return { invalidSlot: true };
  }

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    // Serialize concurrent booking attempts for the same amenity and date
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      `${amenity}:${bookingDate}`
    ]);

    const existingRes = await client.query(
      `SELECT id, time_slot FROM public.amenity_bookings
       WHERE amenity = $1 AND booking_date = $2 AND status = 'confirmed'`,
      [amenity, bookingDate]
    );

    for (const row of existingRes.rows) {
      const existingRange = parseTimeSlotRange(row.time_slot);
      if (!existingRange) {
        if (String(row.time_slot).trim() === parsed.canonical) {
          await client.query("ROLLBACK");
          return { conflict: true };
        }
        continue;
      }

      const overlaps =
        parsed.startMin < existingRange.endMin && existingRange.startMin < parsed.endMin;
      if (overlaps) {
        await client.query("ROLLBACK");
        return { conflict: true, conflictingSlot: existingRange.canonical };
      }
    }

    const insertRes = await client.query(
      `INSERT INTO public.amenity_bookings (amenity, booking_date, time_slot, notes, apartment_id, booked_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [amenity, bookingDate, parsed.canonical, notes.trim(), apartmentId || null, bookedBy]
    );

    await client.query("COMMIT");
    return { booking: await exports.findById(insertRes.rows[0].id) };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

exports.cancel = async (id) => {
  const res = await query(
    "UPDATE public.amenity_bookings SET status = 'cancelled' WHERE id = $1 AND status = 'confirmed' RETURNING id",
    [id]
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};
