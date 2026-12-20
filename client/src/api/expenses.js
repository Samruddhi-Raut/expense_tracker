import apiClient from "./client";

export async function list(params = {}) {
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== "" && value !== undefined && value !== null) {
      cleanParams[key] = value;
    }
  }
  const { data } = await apiClient.get("/expenses", { params: cleanParams });
  return data;
}

export async function getById(id) {
  const { data } = await apiClient.get(`/expenses/${id}`);
  return data;
}

export async function create(payload) {
  const { data } = await apiClient.post("/expenses", payload);
  return data;
}

export async function update(id, payload) {
  const { data } = await apiClient.put(`/expenses/${id}`, payload);
  return data;
}

export async function remove(id) {
  const { data } = await apiClient.delete(`/expenses/${id}`);
  return data;
}

export async function summary(month) {
  const params = month ? { month } : {};
  const { data } = await apiClient.get("/expenses/summary", { params });
  return data;
}
