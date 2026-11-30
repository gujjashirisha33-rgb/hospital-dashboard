import client from "./client";

export const getAppointments = (status) =>
  client.get("/appointments", { params: status && status !== "All" ? { status } : {} }).then((r) => r.data);
export const createAppointment = (data) => client.post("/appointments", data).then((r) => r.data);
export const updateAppointment = (id, data) => client.put(`/appointments/${id}`, data).then((r) => r.data);
export const deleteAppointment = (id) => client.delete(`/appointments/${id}`).then((r) => r.data);
