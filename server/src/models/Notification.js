const { query } = require("../config/db");

function formatNotification(row) {
  return {
    _id: row.id,
    id: row.id,
    recipient: row.recipient_id,
    sender: row.s_id
      ? { _id: row.s_id, id: row.s_id, name: row.s_name, role: row.s_role }
      : null,
    type: row.type,
    title: row.title,
    message: row.message,
    link: row.link,
    isRead: row.is_read,
    createdAt: row.created_at
  };
}

exports.findForUser = async (userId) => {
  const [listRes, countRes] = await Promise.all([
    query(
      `SELECT n.*, s.id AS s_id, s.name AS s_name, s.role AS s_role
       FROM public.notifications n
       LEFT JOIN public.users s ON n.sender_id = s.id
       WHERE n.recipient_id = $1
       ORDER BY n.created_at DESC
       LIMIT 40`,
      [userId]
    ),
    query(
      "SELECT COUNT(*)::int AS unread FROM public.notifications WHERE recipient_id = $1 AND is_read = false",
      [userId]
    )
  ]);

  return {
    notifications: listRes.rows.map(formatNotification),
    unreadCount: countRes.rows[0]?.unread || 0
  };
};

exports.markAllRead = async (userId) => {
  await query(
    "UPDATE public.notifications SET is_read = true WHERE recipient_id = $1 AND is_read = false",
    [userId]
  );
};
