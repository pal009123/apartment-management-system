import apiClient from "./client";

export const getAnnouncements = async (params) => {
  const { data } = await apiClient.get("/announcements", { params });
  return data;
};

export const createAnnouncement = async (formData) => {
  const { data } = await apiClient.post("/announcements", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data;
};

export const toggleAnnouncementPin = async (id) => {
  const { data } = await apiClient.patch(`/announcements/${id}/pin`);
  return data;
};

export const deleteAnnouncement = async (id) => {
  const { data } = await apiClient.delete(`/announcements/${id}`);
  return data;
};

export const viewAnnouncementAttachment = async (id) => {
  const response = await apiClient.get(`/announcements/${id}/attachment`, {
    responseType: "blob"
  });
  const blobUrl = window.URL.createObjectURL(response.data);
  window.open(blobUrl, "_blank", "noopener,noreferrer");
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
};
