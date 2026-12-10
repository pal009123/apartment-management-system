import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";

export default function NotificationBell() {
  const { notifications, unreadCount, markAllAsRead, refreshNotifications } =
    useNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleOutsideClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  function handleToggle() {
    setOpen((prev) => {
      const next = !prev;
      if (next) refreshNotifications();
      return next;
    });
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="icon-btn"
        onClick={handleToggle}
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
                style={{ cursor: item.link ? "pointer" : "default" }}
                onClick={() => {
                  if (item.link) {
                    setOpen(false);
                    navigate(item.link);
                  }
                }}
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
