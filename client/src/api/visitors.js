import apiClient from "./client";

export const getVisitors = async (params) => {
  const { data } = await apiClient.get("/visitors", { params });
  return data;
};

export const createVisitor = async (payload) => {
  const { data } = await apiClient.post("/visitors", payload);
  return data;
};

export const updateVisitorStatus = async (id, status) => {
  const { data } = await apiClient.patch(`/visitors/${id}/status`, { status });
  return data;
};
