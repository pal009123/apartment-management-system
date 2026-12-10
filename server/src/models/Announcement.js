const { query } = require("../config/db");

function formatAnnouncement(row, { includeAttachmentData = false } = {}) {
  if (!row) return null;
  const rawUrl = row.attachment_url || "";
  const hasAttachment = Boolean(rawUrl);
  const attachmentUrl = hasAttachment
    ? includeAttachmentData
      ? rawUrl
      : `/api/announcements/${row.id}/attachment`
    : "";

  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    pinned: row.pinned,
    hasAttachment,
    attachmentUrl,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.cb_id
      ? { _id: row.cb_id, id: row.cb_id, name: row.cb_name, role: row.cb_role }
      : row.created_by
  };
}

const BASE_SELECT = `
  SELECT a.*, u.id AS cb_id, u.name AS cb_name, u.role AS cb_role
  FROM public.announcements a
  LEFT JOIN public.users u ON a.created_by = u.id
`;

exports.findAll = async ({ category } = {}) => {
  const params = [];
  let where = "";
  if (category) {
    params.push(category);
    where = "WHERE a.category = $1";
  }
  const { rows } = await query(
    `${BASE_SELECT} ${where} ORDER BY a.pinned DESC, a.created_at DESC LIMIT 50`,
    params
  );
  return rows.map(formatAnnouncement);
};

exports.findById = async (id) => {
  const { rows } = await query(`${BASE_SELECT} WHERE a.id = $1 LIMIT 1`, [id]);
  return formatAnnouncement(rows[0], { includeAttachmentData: true });
};

exports.create = async ({ title, content, category = "general", pinned = false, attachmentUrl = "", createdBy }) => {
  const { rows } = await query(
    `INSERT INTO public.announcements (title, content, category, pinned, attachment_url, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [title.trim(), content.trim(), category, Boolean(pinned), attachmentUrl, createdBy]
  );
  return exports.findById(rows[0].id);
};

exports.togglePin = async (id) => {
  const res = await query(
    "UPDATE public.announcements SET pinned = NOT pinned WHERE id = $1 RETURNING id",
    [id]
  );
  if (res.rowCount === 0) return null;
  return exports.findById(id);
};

exports.deleteById = async (id) => {
  const res = await query("DELETE FROM public.announcements WHERE id = $1", [id]);
  return res.rowCount > 0;
};
