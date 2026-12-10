const { query } = require("../config/db");

function formatComplaint(row, { includeAttachmentData = false } = {}) {
  if (!row) return null;
  const rawAttachments = Array.isArray(row.attachments) ? row.attachments : [];
  const attachments = includeAttachmentData
    ? rawAttachments
    : rawAttachments.map(({ contentBase64: _stripped, ...meta }) => meta);

  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    attachments,
    resolutionNotes: row.resolution_notes,
    resolvedAt: row.resolved_at,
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
      : null,
    createdBy: row.cb_id
      ? {
          _id: row.cb_id,
          id: row.cb_id,
          name: row.cb_name,
          email: row.cb_email,
          phone: row.cb_phone
        }
      : row.created_by,
    assignedTo: row.at_id
      ? {
          _id: row.at_id,
          id: row.at_id,
          name: row.at_name,
          email: row.at_email,
          phone: row.at_phone
        }
      : null
  };
}

const BASE_SELECT = `
  SELECT c.*,
         a.id AS apt_id, a.unit_number AS apt_unit_number, a.block AS apt_block, a.floor AS apt_floor,
         cb.id AS cb_id, cb.name AS cb_name, cb.email AS cb_email, cb.phone AS cb_phone,
         at_u.id AS at_id, at_u.name AS at_name, at_u.email AS at_email, at_u.phone AS at_phone
  FROM public.complaints c
  LEFT JOIN public.apartments a ON c.apartment_id = a.id
  LEFT JOIN public.users cb ON c.created_by = cb.id
  LEFT JOIN public.users at_u ON c.assigned_to = at_u.id
`;

exports.findPaginated = async ({ role, userId, status, category, priority, page = 1, limit = 20 }) => {
  const conditions = [];
  const params = [];

  if (role === "resident") {
    params.push(userId);
    conditions.push(`c.created_by = $${params.length}`);
  } else if (role === "staff") {
    params.push(userId);
    conditions.push(`(c.assigned_to = $${params.length} OR c.assigned_to IS NULL)`);
  }

  if (status) {
    params.push(status);
    conditions.push(`c.status = $${params.length}`);
  }
  if (category) {
    params.push(category);
    conditions.push(`c.category = $${params.length}`);
  }
  if (priority) {
    params.push(priority);
    conditions.push(`c.priority = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const [listRes, countRes] = await Promise.all([
    query(
      `${BASE_SELECT} ${where} ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limitNum, offset]
    ),
    query(`SELECT COUNT(*)::int AS total FROM public.complaints c ${where}`, params)
  ]);

  const total = countRes.rows[0]?.total || 0;
  return {
    complaints: listRes.rows.map(formatComplaint),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    }
  };
};

exports.findById = async (id, options = {}) => {
  const { rows } = await query(`${BASE_SELECT} WHERE c.id = $1 LIMIT 1`, [id]);
  return formatComplaint(rows[0], options);
};

exports.create = async ({ title, description, category = "other", priority = "medium", apartmentId, createdBy, attachments = [] }) => {
  const { rows } = await query(
    `INSERT INTO public.complaints
      (title, description, category, priority, apartment_id, created_by, attachments)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
     RETURNING id`,
    [title.trim(), description.trim(), category, priority, apartmentId || null, createdBy, JSON.stringify(attachments)]
  );
  return exports.findById(rows[0].id);
};

exports.updateStatus = async (id, { status, assignedTo, resolutionNotes }) => {
  const fields = [];
  const params = [];

  if (status) {
    params.push(status);
    fields.push(`status = $${params.length}`);
    if (status === "resolved" || status === "closed") {
      fields.push("resolved_at = now()");
    } else {
      fields.push("resolved_at = NULL");
    }
  }
  if (assignedTo !== undefined) {
    params.push(assignedTo || null);
    fields.push(`assigned_to = $${params.length}`);
  }
  if (resolutionNotes !== undefined) {
    params.push(resolutionNotes);
    fields.push(`resolution_notes = $${params.length}`);
  }

  if (fields.length === 0) return exports.findById(id);

  params.push(id);
  const res = await query(
    `UPDATE public.complaints SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING id`,
    params
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};

exports.deleteById = async (id) => {
  const res = await query("DELETE FROM public.complaints WHERE id = $1", [id]);
  return res.rowCount > 0;
};
