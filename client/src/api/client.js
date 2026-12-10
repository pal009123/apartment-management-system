import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");

export const SERVER_BASE_URL = API_BASE_URL.startsWith("http")
  ? API_BASE_URL.replace(/\/api\/?$/, "")
  : "";

const apiClient = axios.create({
  baseURL: API_BASE_URL
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("ams_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthAttempt = url.includes("/auth/login") || url.includes("/auth/register");

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem("ams_token");
      localStorage.removeItem("ams_user");
      window.dispatchEvent(new CustomEvent("ams:unauthorized"));
    } else if (status === 403 && !isAuthAttempt) {
      window.dispatchEvent(new CustomEvent("ams:forbidden"));
    }

    if (error.response?.data && status && error.response.data.message) {
      error.response.data.message = `HTTP ${status}: ${error.response.data.message}`;
    }

    return Promise.reject(error);
  }
);

export default apiClient;
