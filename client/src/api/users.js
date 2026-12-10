import apiClient from "./client";

export const getUsers = async (params) => {
  const { data } = await apiClient.get("/users", { params });
  return data;
};

export const getStaffDirectory = async () => {
  const { data } = await apiClient.get("/users/staff");
  return data;
};

export const updateUserRoleOrStatus = async (id, payload) => {
  const { data } = await apiClient.patch(`/users/${id}/role`, payload);
  return data;
};
