const { getPool, query } = require("../config/db");

function formatApartment(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    unitNumber: row.unit_number,
    block: row.block,
    floor: row.floor,
    bhkType: row.bhk_type,
    areaSqFt: Number(row.area_sq_ft),
    monthlyMaintenance: Number(row.monthly_maintenance),
    status: row.status,
    parkingSlot: row.parking_slot,
    resident_id: row.res_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resident: row.res_id
      ? {
          resident_id: row.res_id,
          name: row.res_name,
          email: row.res_email,
          phone: row.res_phone,
          residencyType: row.res_residency_type
        }
      : null
  };
}

const BASE_SELECT = `
  SELECT a.*,
         u.id AS res_id, u.name AS res_name, u.email AS res_email,
         u.phone AS res_phone, u.residency_type AS res_residency_type
  FROM public.apartments a
  LEFT JOIN public.users u ON a.resident_id = u.id
`;

exports.findAll = async ({ role, userApartmentId, block, status, search } = {}) => {
  const conditions = [];
  const params = [];

  if (role === "resident") {
    if (userApartmentId) {
      params.push(userApartmentId);
      conditions.push(`(a.id = $${params.length} OR a.status = 'vacant')`);
    } else {
      conditions.push("a.status = 'vacant'");
    }
  }
  if (block) {
    params.push(block.toUpperCase());
    conditions.push(`a.block = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`a.unit_number ILIKE $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await query(
    `${BASE_SELECT} ${where} ORDER BY a.block ASC, a.floor ASC, a.unit_number ASC`,
    params
  );
  return rows.map(formatApartment);
};

exports.findById = async (id) => {
  const { rows } = await query(`${BASE_SELECT} WHERE a.id = $1 LIMIT 1`, [id]);
  return formatApartment(rows[0]);
};

exports.create = async ({ unitNumber, block, floor, bhkType = "2BHK", areaSqFt, monthlyMaintenance, status = "vacant", parkingSlot = "" }) => {
  const { rows } = await query(
    `INSERT INTO public.apartments
      (unit_number, block, floor, bhk_type, area_sq_ft, monthly_maintenance, status, parking_slot)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [
      unitNumber.trim().toUpperCase(),
      block.trim().toUpperCase(),
      Number(floor),
      bhkType,
      Number(areaSqFt),
      Number(monthlyMaintenance),
      status,
      parkingSlot.trim()
    ]
  );
  return exports.findById(rows[0].id);
};

exports.updateById = async (id, updates) => {
  const map = {
    unitNumber: "unit_number",
    block: "block",
    floor: "floor",
    bhkType: "bhk_type",
    areaSqFt: "area_sq_ft",
    monthlyMaintenance: "monthly_maintenance",
    status: "status",
    parkingSlot: "parking_slot"
  };

  const fields = [];
  const params = [];
  for (const [key, col] of Object.entries(map)) {
    if (updates[key] !== undefined) {
      let val = updates[key];
      if (key === "unitNumber" || key === "block") val = String(val).trim().toUpperCase();
      params.push(val);
      fields.push(`${col} = $${params.length}`);
    }
  }

  if (fields.length === 0) return exports.findById(id);

  params.push(id);
  const res = await query(
    `UPDATE public.apartments SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING id`,
    params
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};

exports.assignResident = async (apartmentId, residentId) => {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    const aptRes = await client.query(
      "SELECT id, resident_id FROM public.apartments WHERE id = $1 FOR UPDATE",
      [apartmentId]
    );
    if (aptRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return { notFound: "apartment" };
    }

    const prevResidentId = aptRes.rows[0].resident_id;
    if (prevResidentId) {
      await client.query("UPDATE public.users SET apartment_id = NULL WHERE id = $1", [
        prevResidentId
      ]);
    }

    if (!residentId) {
      await client.query(
        "UPDATE public.apartments SET resident_id = NULL, status = 'vacant' WHERE id = $1",
        [apartmentId]
      );
      await client.query("COMMIT");
      return { apartment: await exports.findById(apartmentId), action: "unassigned" };
    }

    const userRes = await client.query(
      "SELECT id, apartment_id FROM public.users WHERE id = $1 FOR UPDATE",
      [residentId]
    );
    if (userRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return { notFound: "resident" };
    }

    const oldAptId = userRes.rows[0].apartment_id;
    if (oldAptId && String(oldAptId) !== String(apartmentId)) {
      await client.query(
        "UPDATE public.apartments SET resident_id = NULL, status = 'vacant' WHERE id = $1",
        [oldAptId]
      );
    }

    await client.query(
      "UPDATE public.apartments SET resident_id = $1, status = 'occupied' WHERE id = $2",
      [residentId, apartmentId]
    );
    await client.query("UPDATE public.users SET apartment_id = $1 WHERE id = $2", [
      apartmentId,
      residentId
    ]);

    await client.query("COMMIT");
    return { apartment: await exports.findById(apartmentId), action: "assigned" };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

exports.deleteById = async (id) => {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const aptRes = await client.query(
      "SELECT id, resident_id FROM public.apartments WHERE id = $1",
      [id]
    );
    if (aptRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return false;
    }
    if (aptRes.rows[0].resident_id) {
      await client.query("UPDATE public.users SET apartment_id = NULL WHERE id = $1", [
        aptRes.rows[0].resident_id
      ]);
    }
    await client.query("DELETE FROM public.apartments WHERE id = $1", [id]);
    await client.query("COMMIT");
    return true;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
