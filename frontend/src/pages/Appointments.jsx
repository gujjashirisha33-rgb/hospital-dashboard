import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import AppointmentCalendar from "../components/AppointmentCalendar.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getAppointments, createAppointment, updateAppointment, deleteAppointment } from "../api/appointments.js";
import { getPatients } from "../api/patients.js";
import { getDoctors } from "../api/doctors.js";
import { getSlots } from "../api/schedules.js";

const STATUSES = ["All", "Scheduled", "Completed", "Cancelled", "No Show"];
const STATUS_BADGE = {
  Scheduled: "bg-teal-50 text-teal-700",
  Completed: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700",
  "No Show": "bg-gray-100 text-gray-600",
};
const EMPTY = { patient_id: "", doctor_id: "", appointment_date: "", appointment_time: "", status: "Scheduled", notes: "" };

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [view, setView] = useState("table"); // "table" | "calendar"
  const [slotInfo, setSlotInfo] = useState(null); // { hasSchedule, dayName, slots } or null
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = (status = statusFilter) =>
    getAppointments(status).then(setAppointments).catch((e) => setError(e.message));

  useEffect(() => {
    load("All");
    getPatients().then(setPatients).catch(() => {});
    getDoctors().then(setDoctors).catch(() => {});
  }, []);

  useEffect(() => { load(statusFilter); }, [statusFilter]);

  // Slot engine: when the form has a doctor and a date, fetch that day's slots
  useEffect(() => {
    if (editing === null || !form.doctor_id || !form.appointment_date) {
      setSlotInfo(null);
      return;
    }
    getSlots(form.doctor_id, form.appointment_date, editing || undefined)
      .then(setSlotInfo)
      .catch(() => setSlotInfo(null));
  }, [form.doctor_id, form.appointment_date, editing]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (a) => {
    setForm({
      patient_id: a.patient_id,
      doctor_id: a.doctor_id,
      appointment_date: String(a.appointment_date).slice(0, 10),
      appointment_time: String(a.appointment_time).slice(0, 5),
      status: a.status,
      notes: a.notes || "",
    });
    setEditing(a.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (editing === 0) await createAppointment(form);
      else await updateAppointment(editing, form);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a) => {
    if (!window.confirm(`Delete the appointment for ${a.patient_name} on ${String(a.appointment_date).slice(0, 10)}?`)) return;
    try {
      await deleteAppointment(a.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const valid = form.patient_id && form.doctor_id && form.appointment_date && form.appointment_time;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                statusFilter === s
                  ? "bg-teal-500 text-white border-teal-500"
                  : "bg-white text-ink/70 border-teal-100 hover:bg-teal-50"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-2 items-center">
          <div className="flex rounded-lg border border-teal-100 overflow-hidden text-sm">
            <button onClick={() => setView("table")}
              className={`px-3 py-2 font-medium ${view === "table" ? "bg-teal-500 text-white" : "bg-white text-ink/60 hover:bg-teal-50"}`}>
              ☰ Table
            </button>
            <button onClick={() => setView("calendar")}
              className={`px-3 py-2 font-medium ${view === "calendar" ? "bg-teal-500 text-white" : "bg-white text-ink/60 hover:bg-teal-50"}`}>
              ▦ Calendar
            </button>
          </div>
          <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
            + New appointment
          </button>
        </div>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      {view === "calendar" && <AppointmentCalendar appointments={appointments} />}

      {view === "table" && (
      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Patient</th>
              <th className="px-4 py-3 font-medium">Doctor</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">{a.patient_name}</td>
                <td className="px-4 py-3">Dr. {a.doctor_name}</td>
                <td className="px-4 py-3">{a.department_name || "—"}</td>
                <td className="px-4 py-3">{String(a.appointment_date).slice(0, 10)}</td>
                <td className="px-4 py-3">{String(a.appointment_time).slice(0, 5)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[a.status] || ""}`}>{a.status}</span>
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <EditIcon onClick={() => openEdit(a)} />
                  <DeleteIcon onClick={() => remove(a)} />
                </td>
              </tr>
            ))}
            {appointments.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-ink/50">No appointments match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      )}

      <Modal title={editing === 0 ? "New appointment" : "Edit appointment"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Patient *">
            <select className="input" value={form.patient_id} onChange={set("patient_id")}>
              <option value="">Select patient…</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </Field>
          <Field label="Doctor *">
            <select className="input" value={form.doctor_id} onChange={set("doctor_id")}>
              <option value="">Select doctor…</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
            </select>
          </Field>
          <Field label="Date *"><input type="date" className="input" value={form.appointment_date} onChange={set("appointment_date")} /></Field>
          <Field label={slotInfo?.hasSchedule ? `Time * (free slots — ${slotInfo.dayName})` : "Time *"}>
            {slotInfo?.hasSchedule ? (
              <select className="input" value={form.appointment_time} onChange={set("appointment_time")}>
                <option value="">Select a slot…</option>
                {slotInfo.slots.map((sl) => (
                  <option key={sl.time} value={sl.time} disabled={!sl.available}>
                    {sl.time}{sl.available ? "" : "  — booked"}
                  </option>
                ))}
              </select>
            ) : (
              <input type="time" className="input" value={form.appointment_time} onChange={set("appointment_time")} />
            )}
          </Field>
          {slotInfo?.hasSchedule && slotInfo.slots.every((sl) => !sl.available) && (
            <div className="sm:col-span-2 -mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              All slots are booked for this doctor on this date - try another day.
            </div>
          )}
          {slotInfo && !slotInfo.hasSchedule && form.doctor_id && form.appointment_date && (
            <div className="sm:col-span-2 -mt-2 text-xs text-ink/50">
              No working hours defined for {slotInfo.dayName} - any time is accepted.
              Set hours via the clock button on the Doctors page.
            </div>
          )}
          <Field label="Status">
            <select className="input" value={form.status} onChange={set("status")}>
              {STATUSES.filter((s) => s !== "All").map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes"><input className="input" value={form.notes} onChange={set("notes")} placeholder="Reason for visit…" /></Field>
          </div>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !valid}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save appointment"}
          </button>
        </div>
      </Modal>

      <style>{`.input{width:100%;padding:0.5rem 0.75rem;border-radius:0.5rem;border:1px solid #D3ECEA;background:#fff}.input:focus{outline:2px solid #0E7C7B;outline-offset:0}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-ink/60 mb-1">{label}</span>
      {children}
    </label>
  );
}
