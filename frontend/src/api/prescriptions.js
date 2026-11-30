import client from "./client";

export const getPrescriptions = (status) =>
  client.get("/prescriptions", { params: status && status !== "All" ? { status } : {} }).then((r) => r.data);
export const createPrescription = (data) => client.post("/prescriptions", data).then((r) => r.data);
export const updatePrescription = (id, data) => client.put(`/prescriptions/${id}`, data).then((r) => r.data);
export const dispensePrescription = (id) => client.patch(`/prescriptions/${id}/dispense`).then((r) => r.data);
export const deletePrescription = (id) => client.delete(`/prescriptions/${id}`).then((r) => r.data);
