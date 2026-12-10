import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { SERVER_BASE_URL } from "../api/client";
import { getNotifications, markAllNotificationsRead } from "../api/notifications";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveBanner, setLiveBanner] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    const fetchLatest = () =>
      getNotifications()
        .then((data) => {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        })
        .catch(() => {});

    fetchLatest();

    const isServerlessVercel =
      typeof window !== "undefined" &&
      window.location.hostname.endsWith(".vercel.app");

    if (isServerlessVercel) {
      const pollTimer = setInterval(fetchLatest, 20000);
      return () => clearInterval(pollTimer);
    }

    const socketTarget = SERVER_BASE_URL || window.location.origin;
    const socket = io(socketTarget, { auth: { token } });

    socket.on("notification", (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((count) => count + 1);
      setLiveBanner(notification);
      setTimeout(() => setLiveBanner(null), 5000);
    });

    return () => socket.disconnect();
  }, [isAuthenticated, token]);

  async function refreshNotifications() {
    if (!isAuthenticated || !token) return;
    await getNotifications()
      .then((data) => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {});
  }

  async function markAllAsRead() {
    if (unreadCount === 0) return;
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await markAllNotificationsRead().catch(() => {});
  }

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        liveBanner,
        markAllAsRead,
        refreshNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used inside NotificationProvider");
  }
  return ctx;
}
