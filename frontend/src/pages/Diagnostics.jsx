import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getDiagnostics, createDiagnostic, updateDiagnostic, deleteDiagnostic } from "../api/diagnostics.js";
import { getPatients } from "../api/patients.js";
import { getDoctors } from "../api/doctors.js";

const STATUSES = ["All", "Pending", "In Progress", "Completed"];
const STATUS_BADGE = {
  Pending: "bg-amber-50 text-amber-700",
  "In Progress": "bg-blue-50 text-blue-700",
  Completed: "bg-green-50 text-green-700",
};
const EMPTY = { patient_id: "", doctor_id: "", test_name: "", category: "", test_date: "", status: "Pending", result: "", price: "" };

export default function Diagnostics() {
  const [tests, setTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = (status = statusFilter) =>
    getDiagnostics(status).then(setTests).catch((e) => setError(e.message));

  useEffect(() => {
    load("All");
    getPatients().then(setPatients).catch(() => {});
    getDoctors().then(setDoctors).catch(() => {});
  }, []);

  useEffect(() => { load(statusFilter); }, [statusFilter]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (t) => {
    setForm({
      patient_id: t.patient_id,
      doctor_id: t.doctor_id ?? "",
      test_name: t.test_name,
      category: t.category || "",
      test_date: String(t.test_date).slice(0, 10),
      status: t.status,
      result: t.result || "",
      price: t.price,
    });
    setEditing(t.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    const payload = { ...form, doctor_id: form.doctor_id || null };
    try {
      if (editing === 0) await createDiagnostic(payload);
      else await updateDiagnostic(editing, payload);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete the ${t.test_name} test for ${t.patient_name}?`)) return;
    try {
      await deleteDiagnostic(t.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const valid = form.patient_id && form.test_name && form.test_date;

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
        <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
          + Order test
        </button>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Test</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Patient</th>
              <th className="px-4 py-3 font-medium">Referred by</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Price (₹)</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Result</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((t) => (
              <tr key={t.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">{t.test_name}</td>
                <td className="px-4 py-3">{t.category || "—"}</td>
                <td className="px-4 py-3">{t.patient_name}</td>
                <td className="px-4 py-3">{t.doctor_name ? `Dr. ${t.doctor_name}` : "—"}</td>
                <td className="px-4 py-3">{String(t.test_date).slice(0, 10)}</td>
                <td className="px-4 py-3">₹{Number(t.price).toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[t.status] || ""}`}>{t.status}</span>
                </td>
                <td className="px-4 py-3 max-w-[180px] truncate" title={t.result || ""}>{t.result || "—"}</td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <EditIcon onClick={() => openEdit(t)} />
                  <DeleteIcon onClick={() => remove(t)} />
                </td>
              </tr>
            ))}
            {tests.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-ink/50">No diagnostic tests match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "Order diagnostic test" : "Edit diagnostic test"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Patient *">
            <select className="input" value={form.patient_id} onChange={set("patient_id")}>
              <option value="">Select patient…</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </Field>
          <Field label="Referring doctor">
            <select className="input" value={form.doctor_id} onChange={set("doctor_id")}>
              <option value="">— None —</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
            </select>
          </Field>
          <Field label="Test name *"><input className="input" value={form.test_name} onChange={set("test_name")} placeholder="e.g. MRI Brain" /></Field>
          <Field label="Category"><input className="input" value={form.category} onChange={set("category")} placeholder="e.g. Radiology" /></Field>
          <Field label="Test date *"><input type="date" className="input" value={form.test_date} onChange={set("test_date")} /></Field>
          <Field label="Price (₹)"><input type="number" min="0" step="0.01" className="input" value={form.price} onChange={set("price")} /></Field>
          <Field label="Status">
            <select className="input" value={form.status} onChange={set("status")}>
              {STATUSES.filter((s) => s !== "All").map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Result / findings">
              <textarea className="input" rows={3} value={form.result} onChange={set("result")}
                placeholder="Enter findings once the test is completed…" />
            </Field>
          </div>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !valid}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save test"}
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
