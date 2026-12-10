const { query } = require("../config/db");

function formatBill(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    billNumber: row.bill_number,
    billingMonth: row.billing_month,
    breakdown: row.breakdown || {},
    amount: Number(row.amount),
    dueDate: row.due_date,
    status: row.status,
    paidAt: row.paid_at,
    paymentMethod: row.payment_method,
    transactionRef: row.transaction_ref,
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
      ? {
          _id: row.res_id,
          id: row.res_id,
          name: row.res_name,
          email: row.res_email,
          phone: row.res_phone
        }
      : row.resident_id || null
  };
}

const BASE_SELECT = `
  SELECT b.*,
         a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block, a.floor AS apt_floor,
         u.id AS res_id, u.name AS res_name, u.email AS res_email, u.phone AS res_phone
  FROM public.maintenance_bills b
  LEFT JOIN public.apartments a ON b.apartment_id = a.id
  LEFT JOIN public.users u ON b.resident_id = u.id
`;

exports.findAll = async ({ role, userId, userApartmentId, status, billingMonth } = {}) => {
  const conditions = [];
  const params = [];

  if (role === "resident") {
    if (userApartmentId) {
      params.push(userId, userApartmentId);
      conditions.push(`(b.resident_id = $${params.length - 1} OR b.apartment_id = $${params.length})`);
    } else {
      params.push(userId);
      conditions.push(`b.resident_id = $${params.length}`);
    }
  }
  if (status) {
    params.push(status);
    conditions.push(`b.status = $${params.length}`);
  }
  if (billingMonth) {
    params.push(billingMonth);
    conditions.push(`b.billing_month = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const { rows } = await query(
    `${BASE_SELECT} ${where} ORDER BY b.due_date DESC, b.created_at DESC`,
    params
  );
  return rows.map(formatBill);
};

exports.findById = async (id) => {
  const { rows } = await query(`${BASE_SELECT} WHERE b.id = $1 LIMIT 1`, [id]);
  return formatBill(rows[0]);
};

exports.findByApartmentAndMonth = async (apartmentId, billingMonth) => {
  const { rows } = await query(
    "SELECT id FROM public.maintenance_bills WHERE apartment_id = $1 AND billing_month = $2 LIMIT 1",
    [apartmentId, billingMonth]
  );
  return rows[0] || null;
};

exports.create = async ({ billNumber, apartmentId, residentId, billingMonth, breakdown, amount, dueDate }) => {
  const { rows } = await query(
    `INSERT INTO public.maintenance_bills
      (bill_number, apartment_id, resident_id, billing_month, breakdown, amount, due_date, status)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, 'pending')
     RETURNING id`,
    [
      billNumber,
      apartmentId,
      residentId || null,
      billingMonth,
      JSON.stringify(breakdown),
      amount,
      new Date(dueDate)
    ]
  );
  return exports.findById(rows[0].id);
};

exports.markPaid = async (id, { paymentMethod, transactionRef }) => {
  const res = await query(
    `UPDATE public.maintenance_bills
     SET status = 'paid', paid_at = now(), payment_method = $1, transaction_ref = $2
     WHERE id = $3 AND status != 'paid'
     RETURNING id`,
    [paymentMethod, transactionRef, id]
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};
