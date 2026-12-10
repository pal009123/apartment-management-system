import apiClient from "./client";

export const getApartments = async (params) => {
  const { data } = await apiClient.get("/apartments", { params });
  return data;
};

export const createApartment = async (payload) => {
  const { data } = await apiClient.post("/apartments", payload);
  return data;
};

export const updateApartment = async (id, payload) => {
  const { data } = await apiClient.put(`/apartments/${id}`, payload);
  return data;
};

export const assignResident = async (id, residentId) => {
  const { data } = await apiClient.patch(`/apartments/${id}/assign`, { residentId });
  return data;
};

export const deleteApartment = async (id) => {
  const { data } = await apiClient.delete(`/apartments/${id}`);
  return data;
};
