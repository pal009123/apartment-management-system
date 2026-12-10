import apiClient from "./client";

export const getComplexWeather = async (city) => {
  const { data } = await apiClient.get("/weather", { params: city ? { city } : {} });
  return data;
};
