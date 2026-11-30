import client from "./client";

export const getDepartments = () => client.get("/departments").then((r) => r.data);
export const createDepartment = (data) => client.post("/departments", data).then((r) => r.data);
export const updateDepartment = (id, data) => client.put(`/departments/${id}`, data).then((r) => r.data);
export const deleteDepartment = (id) => client.delete(`/departments/${id}`).then((r) => r.data);
