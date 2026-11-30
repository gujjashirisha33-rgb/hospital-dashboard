import client from "./client";

export const getMedicines = (search, lowStockOnly) =>
  client
    .get("/medicines", {
      params: {
        ...(search ? { search } : {}),
        ...(lowStockOnly ? { low_stock: "true" } : {}),
      },
    })
    .then((r) => r.data);
export const createMedicine = (data) => client.post("/medicines", data).then((r) => r.data);
export const updateMedicine = (id, data) => client.put(`/medicines/${id}`, data).then((r) => r.data);
export const adjustStock = (id, change) =>
  client.patch(`/medicines/${id}/stock`, { change }).then((r) => r.data);
export const deleteMedicine = (id) => client.delete(`/medicines/${id}`).then((r) => r.data);
