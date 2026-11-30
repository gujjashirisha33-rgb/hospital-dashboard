import client from "./client";

// Summary + occupancy grid
export const getBedSummary = () => client.get("/beds/summary").then((r) => r.data);

// Wards
export const createWard = (data) => client.post("/beds/wards", data).then((r) => r.data);
export const updateWard = (id, data) => client.put(`/beds/wards/${id}`, data).then((r) => r.data);
export const deleteWard = (id) => client.delete(`/beds/wards/${id}`).then((r) => r.data);

// Beds
export const createBed = (data) => client.post("/beds", data).then((r) => r.data);
export const setBedStatus = (id, status) =>
  client.patch(`/beds/${id}/status`, { status }).then((r) => r.data);
export const deleteBed = (id) => client.delete(`/beds/${id}`).then((r) => r.data);

// Admissions
export const getAdmissions = (status) =>
  client.get("/admissions", { params: status && status !== "All" ? { status } : {} }).then((r) => r.data);
export const createAdmission = (data) => client.post("/admissions", data).then((r) => r.data);
export const updateAdmission = (id, data) => client.put(`/admissions/${id}`, data).then((r) => r.data);
export const dischargeAdmission = (id) => client.patch(`/admissions/${id}/discharge`).then((r) => r.data);
export const deleteAdmission = (id) => client.delete(`/admissions/${id}`).then((r) => r.data);
