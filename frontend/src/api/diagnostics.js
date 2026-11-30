import client from "./client";

export const getDiagnostics = (status) =>
  client.get("/diagnostics", { params: status && status !== "All" ? { status } : {} }).then((r) => r.data);
export const createDiagnostic = (data) => client.post("/diagnostics", data).then((r) => r.data);
export const updateDiagnostic = (id, data) => client.put(`/diagnostics/${id}`, data).then((r) => r.data);
export const deleteDiagnostic = (id) => client.delete(`/diagnostics/${id}`).then((r) => r.data);
