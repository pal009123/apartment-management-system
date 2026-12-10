import { Bell } from "lucide-react";
import { useState } from "react";
import { useNotifications } from "../context/NotificationContext";

export default function NotificationBell() {
  const { notifications, unreadCount, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="notif-wrap">
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-header">
            <strong>Notifications</strong>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={markAllAsRead}
            >
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="notif-item muted">No notifications yet.</div>
          ) : (
            notifications.slice(0, 12).map((item) => (
              <div
                key={item._id}
                className={`notif-item ${item.isRead ? "" : "unread"}`}
              >
                <div style={{ fontWeight: 600 }}>{item.title}</div>
                <div className="muted">{item.message}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
