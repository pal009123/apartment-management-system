import apiClient from "./client";

export const getAmenityBookings = async (params) => {
  const { data } = await apiClient.get("/amenities", { params });
  return data;
};

export const createAmenityBooking = async (payload) => {
  const { data } = await apiClient.post("/amenities", payload);
  return data;
};

export const cancelAmenityBooking = async (id) => {
  const { data } = await apiClient.patch(`/amenities/${id}/cancel`);
  return data;
};
