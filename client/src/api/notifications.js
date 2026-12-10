import apiClient from "./client";

export const getNotifications = async () => {
  const { data } = await apiClient.get("/notifications");
  return data;
};

export const markAllNotificationsRead = async () => {
  const { data } = await apiClient.patch("/notifications/read-all");
  return data;
};
