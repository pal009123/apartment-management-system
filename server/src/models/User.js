const { query } = require("../config/db");

function formatUser(row) {
  if (!row) return null;
  const user = {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    residencyType: row.residency_type,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    apartment: row.apt_id
      ? {
          _id: row.apt_id,
          id: row.apt_id,
          unitNumber: row.apt_unit_number,
          block: row.apt_block,
          floor: row.apt_floor,
          bhkType: row.apt_bhk_type,
          areaSqFt: row.apt_area_sq_ft !== undefined ? Number(row.apt_area_sq_ft) : undefined,
          monthlyMaintenance:
            row.apt_monthly_maintenance !== undefined
              ? Number(row.apt_monthly_maintenance)
              : undefined,
          parkingSlot: row.apt_parking_slot,
          status: row.apt_status
        }
      : row.apartment_id || null
  };
  if (row.password !== undefined) {
    user.password = row.password;
  }
  return user;
}

const USER_WITH_APT_SELECT = `
  SELECT u.id, u.name, u.email, u.phone, u.role, u.residency_type, u.apartment_id,
         u.is_active, u.created_at, u.updated_at,
         a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block,
         a.floor AS apt_floor, a.bhk_type AS apt_bhk_type, a.area_sq_ft AS apt_area_sq_ft,
         a.monthly_maintenance AS apt_monthly_maintenance, a.parking_slot AS apt_parking_slot,
         a.status AS apt_status
  FROM public.users u
  LEFT JOIN public.apartments a ON u.apartment_id = a.id
`;

exports.findByEmailWithPassword = async (email) => {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.phone, u.password, u.role, u.residency_type,
            u.apartment_id, u.is_active, u.created_at, u.updated_at,
            a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block,
            a.floor AS apt_floor, a.bhk_type AS apt_bhk_type
     FROM public.users u
     LEFT JOIN public.apartments a ON u.apartment_id = a.id
     WHERE u.email = $1 LIMIT 1`,
    [email.toLowerCase()]
  );
  return formatUser(rows[0]);
};

exports.findById = async (id) => {
  const { rows } = await query(`${USER_WITH_APT_SELECT} WHERE u.id = $1 LIMIT 1`, [id]);
  return formatUser(rows[0]);
};

exports.create = async ({ name, email, phone = "", password, role = "resident", residencyType = "owner" }) => {
  const { rows } = await query(
    `INSERT INTO public.users (name, email, phone, password, role, residency_type)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, email, phone, role, residency_type, apartment_id, is_active, created_at, updated_at`,
    [name.trim(), email.toLowerCase().trim(), phone.trim(), password, role, residencyType]
  );
  return formatUser(rows[0]);
};

exports.updateProfile = async (id, { name, phone }) => {
  const fields = [];
  const values = [];
  if (name !== undefined) {
    values.push(name.trim());
    fields.push(`name = $${values.length}`);
  }
  if (phone !== undefined) {
    values.push(phone.trim());
    fields.push(`phone = $${values.length}`);
  }
  if (fields.length === 0) return exports.findById(id);

  values.push(id);
  await query(
    `UPDATE public.users SET ${fields.join(", ")} WHERE id = $${values.length}`,
    values
  );
  return exports.findById(id);
};

exports.findAll = async ({ role } = {}) => {
  const params = [];
  let where = "";
  if (role) {
    params.push(role);
    where = "WHERE u.role = $1";
  }
  const { rows } = await query(
    `${USER_WITH_APT_SELECT} ${where} ORDER BY u.created_at ASC, u.name ASC, u.id ASC`,
    params
  );
  return rows.map(formatUser);
};

exports.findStaffDirectory = async () => {
  const { rows } = await query(
    `SELECT id, name, email, phone, role
     FROM public.users
     WHERE role IN ('staff', 'admin') AND is_active = true
     ORDER BY name ASC`
  );
  return rows.map((r) => ({ _id: r.id, id: r.id, name: r.name, email: r.email, phone: r.phone, role: r.role }));
};

exports.updateRoleOrStatus = async (id, { role, isActive, residencyType }) => {
  const fields = [];
  const values = [];
  if (role !== undefined) {
    values.push(role);
    fields.push(`role = $${values.length}`);
  }
  if (isActive !== undefined) {
    values.push(isActive);
    fields.push(`is_active = $${values.length}`);
  }
  if (residencyType !== undefined) {
    values.push(residencyType);
    fields.push(`residency_type = $${values.length}`);
  }
  if (fields.length === 0) return exports.findById(id);

  values.push(id);
  const res = await query(
    `UPDATE public.users SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING id`,
    values
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};
