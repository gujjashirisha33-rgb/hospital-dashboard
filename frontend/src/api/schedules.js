import client from "./client";

export const getSchedules = (doctor_id) =>
  client.get("/schedules", { params: doctor_id ? { doctor_id } : {} }).then((r) => r.data);
export const createSchedule = (data) => client.post("/schedules", data).then((r) => r.data);
export const deleteSchedule = (id) => client.delete(`/schedules/${id}`).then((r) => r.data);

// Free/booked slots for one doctor on one date. excludeId = appointment being edited.
export const getSlots = (doctor_id, date, excludeId) =>
  client.get("/schedules/slots", {
    params: { doctor_id, date, ...(excludeId ? { exclude: excludeId } : {}) },
  }).then((r) => r.data);
