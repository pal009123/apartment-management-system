const { query } = require("../config/db");

function formatVisitor(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    visitorName: row.visitor_name,
    phone: row.phone,
    purpose: row.purpose,
    vehicleNumber: row.vehicle_number,
    passCode: row.pass_code,
    status: row.status,
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    apartment: row.apt_id
      ? {
          _id: row.apt_id,
          id: row.apt_id,
          unitNumber: row.apt_unit_number,
          block: row.apt_block,
          floor: row.apt_floor
        }
      : row.apartment_id,
    resident: row.res_id
      ? { _id: row.res_id, id: row.res_id, name: row.res_name, phone: row.res_phone }
      : row.resident_id || null,
    loggedBy: row.log_id
      ? { _id: row.log_id, id: row.log_id, name: row.log_name, role: row.log_role }
      : null
  };
}

const BASE_SELECT = `
  SELECT v.*,
         a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block, a.floor AS apt_floor,
         res.id AS res_id, res.name AS res_name, res.phone AS res_phone,
         lg.id AS log_id, lg.name AS log_name, lg.role AS log_role
  FROM public.visitors v
  LEFT JOIN public.apartments a ON v.apartment_id = a.id
  LEFT JOIN public.users res ON v.resident_id = res.id
  LEFT JOIN public.users lg ON v.logged_by = lg.id
`;

exports.findAll = async ({ role, userId, userApartmentId, status, passCode } = {}) => {
  const conditions = [];
  const params = [];

  if (role === "resident") {
    if (userApartmentId) {
      params.push(userId, userApartmentId);
      conditions.push(`(v.resident_id = $${params.length - 1} OR v.apartment_id = $${params.length})`);
    } else {
      params.push(userId);
      conditions.push(`v.resident_id = $${params.length}`);
    }
  }
  if (status) {
    params.push(status);
    conditions.push(`v.status = $${params.length}`);
  }
  if (passCode) {
    params.push(passCode.toUpperCase());
    conditions.push(`v.pass_code = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await query(
    `${BASE_SELECT} ${where} ORDER BY v.created_at DESC LIMIT 100`,
    params
  );
  return rows.map(formatVisitor);
};

exports.findById = async (id) => {
  const { rows } = await query(`${BASE_SELECT} WHERE v.id = $1 LIMIT 1`, [id]);
  return formatVisitor(rows[0]);
};

exports.create = async ({ visitorName, phone, purpose = "guest", vehicleNumber = "", apartmentId, residentId, passCode, status = "expected", checkInTime = null, loggedBy }) => {
  const { rows } = await query(
    `INSERT INTO public.visitors
      (visitor_name, phone, purpose, vehicle_number, apartment_id, resident_id, pass_code, status, check_in_time, logged_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      visitorName.trim(),
      phone.trim(),
      purpose,
      vehicleNumber.trim().toUpperCase(),
      apartmentId,
      residentId || null,
      passCode,
      status,
      checkInTime,
      loggedBy || null
    ]
  );
  return exports.findById(rows[0].id);
};

exports.updateStatus = async (id, { status, actorId }) => {
  const fields = ["status = $1"];
  const params = [status];

  if (status === "checked_in") {
    params.push(actorId);
    fields.push("check_in_time = now()", `logged_by = $${params.length}`);
  } else if (status === "checked_out") {
    params.push(actorId);
    fields.push("check_out_time = now()", `logged_by = $${params.length}`);
  }

  params.push(id);
  const res = await query(
    `UPDATE public.visitors SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING id`,
    params
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};
