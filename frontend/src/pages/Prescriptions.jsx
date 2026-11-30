import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getPrescriptions, createPrescription, updatePrescription, dispensePrescription, deletePrescription } from "../api/prescriptions.js";
import { getPatients } from "../api/patients.js";
import { getDoctors } from "../api/doctors.js";
import { getMedicines } from "../api/medicines.js";

const STATUSES = ["All", "Active", "Dispensed", "Cancelled"];
const STATUS_BADGE = {
  Active: "bg-teal-50 text-teal-700",
  Dispensed: "bg-green-50 text-green-700",
  Cancelled: "bg-gray-100 text-gray-600",
};
const EMPTY = { patient_id: "", doctor_id: "", medicine_id: "", dosage: "", frequency: "", duration_days: "", quantity: 1, instructions: "", prescribed_date: "", status: "Active" };

export default function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [saving, setSaving] = useState(false);

  const load = (status = statusFilter) =>
    getPrescriptions(status).then(setPrescriptions).catch((e) => setError(e.message));

  useEffect(() => {
    load("All");
    getPatients().then(setPatients).catch(() => {});
    getDoctors().then(setDoctors).catch(() => {});
    getMedicines().then(setMedicines).catch(() => {});
  }, []);

  useEffect(() => { load(statusFilter); }, [statusFilter]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (pr) => {
    setForm({
      patient_id: pr.patient_id,
      doctor_id: pr.doctor_id ?? "",
      medicine_id: pr.medicine_id ?? "",
      dosage: pr.dosage || "",
      frequency: pr.frequency || "",
      duration_days: pr.duration_days ?? "",
      quantity: pr.quantity,
      instructions: pr.instructions || "",
      prescribed_date: String(pr.prescribed_date).slice(0, 10),
      status: pr.status,
    });
    setEditing(pr.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    const payload = { ...form, doctor_id: form.doctor_id || null, medicine_id: form.medicine_id || null };
    try {
      if (editing === 0) await createPrescription(payload);
      else await updatePrescription(editing, payload);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Dispense = mark Dispensed + reduce pharmacy stock by quantity (one transaction on the backend)
  const dispense = async (pr) => {
    setError("");
    setInfo("");
    if (!window.confirm(
      pr.medicine_name
        ? `Dispense ${pr.quantity} × ${pr.medicine_name} to ${pr.patient_name}? Pharmacy stock will be reduced.`
        : `Mark this prescription for ${pr.patient_name} as dispensed?`
    )) return;
    try {
      const updated = await dispensePrescription(pr.id);
      setInfo(
        updated.medicine_name
          ? `Dispensed. ${updated.medicine_name} stock is now ${updated.medicine_stock}.`
          : "Prescription marked as dispensed."
      );
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (pr) => {
    if (!window.confirm(`Delete this prescription for ${pr.patient_name}?`)) return;
    try {
      await deletePrescription(pr.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const valid = form.patient_id && form.prescribed_date;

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
          + New prescription
        </button>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}
      {info && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 text-sm">{info}</div>
      )}

      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Patient</th>
              <th className="px-4 py-3 font-medium">Doctor</th>
              <th className="px-4 py-3 font-medium">Medicine</th>
              <th className="px-4 py-3 font-medium">Dosage</th>
              <th className="px-4 py-3 font-medium">Frequency</th>
              <th className="px-4 py-3 font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {prescriptions.map((pr) => (
              <tr key={pr.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">{pr.patient_name}</td>
                <td className="px-4 py-3">{pr.doctor_name ? `Dr. ${pr.doctor_name}` : "—"}</td>
                <td className="px-4 py-3">{pr.medicine_name || "—"}</td>
                <td className="px-4 py-3">{pr.dosage || "—"}</td>
                <td className="px-4 py-3">{pr.frequency || "—"}</td>
                <td className="px-4 py-3">{pr.quantity}</td>
                <td className="px-4 py-3">{String(pr.prescribed_date).slice(0, 10)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[pr.status] || ""}`}>{pr.status}</span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {pr.status === "Active" && (
                    <button
                      onClick={() => dispense(pr)}
                      className="px-3 py-1 rounded-lg bg-teal-500 text-white text-xs font-semibold hover:bg-teal-600 mr-2"
                    >
                      Dispense
                    </button>
                  )}
                  <EditIcon onClick={() => openEdit(pr)} />
                  <DeleteIcon onClick={() => remove(pr)} />
                </td>
              </tr>
            ))}
            {prescriptions.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-ink/50">No prescriptions match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "New prescription" : "Edit prescription"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Patient *">
            <select className="input" value={form.patient_id} onChange={set("patient_id")}>
              <option value="">Select patient…</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </Field>
          <Field label="Prescribing doctor">
            <select className="input" value={form.doctor_id} onChange={set("doctor_id")}>
              <option value="">— None —</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
            </select>
          </Field>
          <Field label="Medicine (from pharmacy)">
            <select className="input" value={form.medicine_id} onChange={set("medicine_id")}>
              <option value="">— None —</option>
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>{m.name} (stock: {m.stock_quantity})</option>
              ))}
            </select>
          </Field>
          <Field label="Quantity to dispense">
            <input type="number" min="1" className="input" value={form.quantity} onChange={set("quantity")} />
          </Field>
          <Field label="Dosage"><input className="input" value={form.dosage} onChange={set("dosage")} placeholder="e.g. 500mg" /></Field>
          <Field label="Frequency"><input className="input" value={form.frequency} onChange={set("frequency")} placeholder="e.g. 1-0-1 after food" /></Field>
          <Field label="Duration (days)"><input type="number" min="1" className="input" value={form.duration_days} onChange={set("duration_days")} /></Field>
          <Field label="Prescribed date *"><input type="date" className="input" value={form.prescribed_date} onChange={set("prescribed_date")} /></Field>
          <Field label="Status">
            <select className="input" value={form.status} onChange={set("status")}>
              {STATUSES.filter((s) => s !== "All").map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Instructions">
              <input className="input" value={form.instructions} onChange={set("instructions")} placeholder="e.g. Take with plenty of water" />
            </Field>
          </div>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !valid}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save prescription"}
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
