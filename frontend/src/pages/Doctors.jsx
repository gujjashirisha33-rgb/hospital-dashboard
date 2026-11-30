import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon, ScheduleIcon } from "../components/ActionIcons.jsx";
import { getDoctors, createDoctor, updateDoctor, deleteDoctor } from "../api/doctors.js";
import { getDepartments } from "../api/departments.js";
import { getSchedules, createSchedule, deleteSchedule } from "../api/schedules.js";

const EMPTY = { first_name: "", last_name: "", email: "", phone: "", specialization: "", department_id: "" };

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Working-hours modal state
  const [schedDoctor, setSchedDoctor] = useState(null);   // doctor object or null
  const [schedules, setSchedules] = useState([]);
  const [schedForm, setSchedForm] = useState({ day_of_week: 1, start_time: "09:00", end_time: "13:00", slot_minutes: 30 });
  const [schedError, setSchedError] = useState("");
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const openSchedule = async (doc) => {
    setSchedDoctor(doc);
    setSchedError("");
    try { setSchedules(await getSchedules(doc.id)); } catch (e) { setSchedError(e.message); }
  };

  const addShift = async () => {
    setSchedError("");
    try {
      await createSchedule({ doctor_id: schedDoctor.id, ...schedForm });
      setSchedules(await getSchedules(schedDoctor.id));
    } catch (e) { setSchedError(e.message); }
  };

  const removeShift = async (id) => {
    try {
      await deleteSchedule(id);
      setSchedules(await getSchedules(schedDoctor.id));
    } catch (e) { setSchedError(e.message); }
  };

  const load = (q = search) => getDoctors(q).then(setDoctors).catch((e) => setError(e.message));

  useEffect(() => {
    load("");
    getDepartments().then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (d) => {
    setForm({ ...EMPTY, ...d, department_id: d.department_id ?? "" });
    setEditing(d.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    const payload = { ...form, department_id: form.department_id || null };
    try {
      if (editing === 0) await createDoctor(payload);
      else await updateDoctor(editing, payload);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete Dr. ${d.first_name} ${d.last_name}? Their appointments will also be removed.`)) return;
    try {
      await deleteDoctor(d.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, specialization or department…"
          className="w-full sm:w-80 px-4 py-2 rounded-lg border border-teal-100 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
          + Add doctor
        </button>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Specialization</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {doctors.map((d) => (
              <tr key={d.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">Dr. {d.first_name} {d.last_name}</td>
                <td className="px-4 py-3">{d.specialization || "—"}</td>
                <td className="px-4 py-3">
                  {d.department_name
                    ? <span className="text-xs px-2 py-1 rounded-full bg-teal-50 text-teal-700 font-medium">{d.department_name}</span>
                    : "—"}
                </td>
                <td className="px-4 py-3">{d.email}</td>
                <td className="px-4 py-3">{d.phone || "—"}</td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <EditIcon onClick={() => openEdit(d)} />
                  <DeleteIcon onClick={() => remove(d)} />
                </td>
              </tr>
            ))}
            {doctors.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-ink/50">No doctors found. Add the first one.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "Add doctor" : "Edit doctor"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First name *"><input className="input" value={form.first_name} onChange={set("first_name")} /></Field>
          <Field label="Last name *"><input className="input" value={form.last_name} onChange={set("last_name")} /></Field>
          <Field label="Email *"><input type="email" className="input" value={form.email} onChange={set("email")} /></Field>
          <Field label="Phone"><input className="input" value={form.phone || ""} onChange={set("phone")} /></Field>
          <Field label="Specialization"><input className="input" value={form.specialization || ""} onChange={set("specialization")} /></Field>
          <Field label="Department">
            <select className="input" value={form.department_id} onChange={set("department_id")}>
              <option value="">— Unassigned —</option>
              {departments.map((dep) => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
            </select>
          </Field>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !form.first_name || !form.last_name || !form.email}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save doctor"}
          </button>
        </div>
      </Modal>

      <Modal
        title={schedDoctor ? `Working hours — Dr. ${schedDoctor.first_name} ${schedDoctor.last_name}` : ""}
        open={schedDoctor !== null}
        onClose={() => setSchedDoctor(null)}
      >
        {schedError && <div className="mb-3 bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-sm">{schedError}</div>}

        {schedules.length === 0 && (
          <p className="text-sm text-ink/50 mb-3">
            No working hours yet - the appointment form will accept any time for this doctor until you add shifts.
          </p>
        )}
        <ul className="space-y-2 mb-4">
          {schedules.map((sc) => (
            <li key={sc.id} className="flex items-center justify-between border border-teal-50 rounded-lg px-3 py-2 text-sm">
              <span>
                <strong>{DAYS[sc.day_of_week]}</strong>{" "}
                {String(sc.start_time).slice(0, 5)}–{String(sc.end_time).slice(0, 5)}
                <span className="text-ink/50"> · {sc.slot_minutes}-min slots</span>
              </span>
              <button onClick={() => removeShift(sc.id)} className="text-red-600 hover:underline text-xs">Remove</button>
            </li>
          ))}
        </ul>

        <div className="border-t border-teal-100 pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Day">
              <select className="input" value={schedForm.day_of_week}
                onChange={(e) => setSchedForm({ ...schedForm, day_of_week: Number(e.target.value) })}>
                {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </Field>
            <Field label="From">
              <input type="time" className="input" value={schedForm.start_time}
                onChange={(e) => setSchedForm({ ...schedForm, start_time: e.target.value })} />
            </Field>
            <Field label="To">
              <input type="time" className="input" value={schedForm.end_time}
                onChange={(e) => setSchedForm({ ...schedForm, end_time: e.target.value })} />
            </Field>
            <Field label="Slot (min)">
              <select className="input" value={schedForm.slot_minutes}
                onChange={(e) => setSchedForm({ ...schedForm, slot_minutes: Number(e.target.value) })}>
                <option value={15}>15</option><option value={20}>20</option>
                <option value={30}>30</option><option value={45}>45</option><option value={60}>60</option>
              </select>
            </Field>
          </div>
          <div className="mt-3 flex justify-end">
            <button onClick={addShift}
              className="px-4 py-2 rounded-lg bg-teal-500 text-white text-sm font-medium hover:bg-teal-600">
              + Add shift
            </button>
          </div>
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
