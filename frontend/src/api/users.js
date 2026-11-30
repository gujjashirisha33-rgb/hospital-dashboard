import client from "./client";

export const getUsers = (search, role) =>
  client.get("/users", {
    params: { ...(search ? { search } : {}), ...(role && role !== "All" ? { role } : {}) },
  }).then((r) => r.data);
export const createUser = (data) => client.post("/users", data).then((r) => r.data);
export const updateUser = (id, data) => client.put(`/users/${id}`, data).then((r) => r.data);
export const deleteUser = (id) => client.delete(`/users/${id}`).then((r) => r.data);
