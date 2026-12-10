import apiClient from "./client";

export const login = async (payload) => {
  const { data } = await apiClient.post("/auth/login", payload);
  return data;
};

export const register = async (payload) => {
  const { data } = await apiClient.post("/auth/register", payload);
  return data;
};

export const getMe = async () => {
  const { data } = await apiClient.get("/auth/me");
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await apiClient.patch("/auth/me", payload);
  return data;
};
