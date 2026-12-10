import apiClient from "./client";

export const getComplaints = async (params) => {
  const { data } = await apiClient.get("/complaints", { params });
  return data;
};

export const createComplaint = async (formData) => {
  const { data } = await apiClient.post("/complaints", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data;
};

export const updateComplaintStatus = async (id, payload) => {
  const { data } = await apiClient.patch(`/complaints/${id}/status`, payload);
  return data;
};

export const deleteComplaint = async (id) => {
  const { data } = await apiClient.delete(`/complaints/${id}`);
  return data;
};

export const downloadComplaintAttachment = async (complaintId, filename, originalName) => {
  const response = await apiClient.get(`/complaints/${complaintId}/attachments/${filename}`, {
    responseType: "blob"
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", originalName || filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
