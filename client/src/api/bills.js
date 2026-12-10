import apiClient from "./client";

export const getBills = async (params) => {
  const { data } = await apiClient.get("/bills", { params });
  return data;
};

export const generateBills = async (payload) => {
  const { data } = await apiClient.post("/bills/generate", payload);
  return data;
};

export const payBill = async (id, paymentMethod) => {
  const { data } = await apiClient.post(`/bills/${id}/pay`, { paymentMethod });
  return data;
};

export const downloadBillReceipt = async (id, billNumber) => {
  const response = await apiClient.get(`/bills/${id}/receipt`, {
    responseType: "blob"
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${billNumber || id}-receipt.txt`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
