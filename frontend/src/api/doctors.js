import client from "./client";

export const getDoctors = (search) =>
  client.get("/doctors", { params: search ? { search } : {} }).then((r) => r.data);
export const createDoctor = (data) => client.post("/doctors", data).then((r) => r.data);
export const updateDoctor = (id, data) => client.put(`/doctors/${id}`, data).then((r) => r.data);
export const deleteDoctor = (id) => client.delete(`/doctors/${id}`).then((r) => r.data);
