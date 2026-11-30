import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getPatients, createPatient, updatePatient, deletePatient } from "../api/patients.js";
import { downloadCSV } from "../utils/csv.js";

const EMPTY = { first_name: "", last_name: "", gender: "Male", dob: "", phone: "", email: "", address: "", blood_group: "" };
const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = (q = search) =>
    getPatients(q).then(setPatients).catch((e) => setError(e.message));

  useEffect(() => { load(""); }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (p) => {
    setForm({ ...EMPTY, ...p, dob: p.dob ? String(p.dob).slice(0, 10) : "" });
    setEditing(p.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (editing === 0) await createPatient(form);
      else await updatePatient(editing, form);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete patient ${p.first_name} ${p.last_name}? Their appointments will also be removed.`)) return;
    try {
      await deletePatient(p.id);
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
          placeholder="Search by name, phone or email…"
          className="w-full sm:w-80 px-4 py-2 rounded-lg border border-teal-100 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <div className="flex gap-2">
          <button
            onClick={() => downloadCSV("patients.csv", patients, ["id","first_name","last_name","gender","dob","blood_group","phone","email","address"])}
            className="px-4 py-2 rounded-lg border border-teal-100 bg-white text-sm font-medium hover:bg-teal-50"
          >
            ⇩ Export CSV
          </button>
          <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
            + Add patient
          </button>
        </div>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Gender</th>
              <th className="px-4 py-3 font-medium">DOB</th>
              <th className="px-4 py-3 font-medium">Blood</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">
                  <Link to={`/patients/${p.id}`} className="hover:text-teal-600 hover:underline">
                    {p.first_name} {p.last_name}
                  </Link>
                </td>
                <td className="px-4 py-3">{p.gender}</td>
                <td className="px-4 py-3">{p.dob ? String(p.dob).slice(0, 10) : "—"}</td>
                <td className="px-4 py-3">{p.blood_group || "—"}</td>
                <td className="px-4 py-3">{p.phone || "—"}</td>
                <td className="px-4 py-3">{p.email || "—"}</td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <EditIcon onClick={() => openEdit(p)} />
                  <DeleteIcon onClick={() => remove(p)} />
                </td>
              </tr>
            ))}
            {patients.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-ink/50">No patients found. Add the first one.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "Add patient" : "Edit patient"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First name *"><input className="input" value={form.first_name} onChange={set("first_name")} /></Field>
          <Field label="Last name *"><input className="input" value={form.last_name} onChange={set("last_name")} /></Field>
          <Field label="Gender">
            <select className="input" value={form.gender} onChange={set("gender")}>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </Field>
          <Field label="Date of birth"><input type="date" className="input" value={form.dob} onChange={set("dob")} /></Field>
          <Field label="Phone"><input className="input" value={form.phone || ""} onChange={set("phone")} /></Field>
          <Field label="Email"><input type="email" className="input" value={form.email || ""} onChange={set("email")} /></Field>
          <Field label="Blood group">
            <select className="input" value={form.blood_group || ""} onChange={set("blood_group")}>
              {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b || "—"}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Address"><input className="input" value={form.address || ""} onChange={set("address")} /></Field>
          </div>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !form.first_name || !form.last_name}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save patient"}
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
