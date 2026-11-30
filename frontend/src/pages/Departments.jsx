import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from "../api/departments.js";

const EMPTY = { name: "", description: "" };

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => getDepartments().then(setDepartments).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (d) => { setForm({ name: d.name, description: d.description || "" }); setEditing(d.id); setError(""); };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (editing === 0) await createDepartment(form);
      else await updateDepartment(editing, form);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete the ${d.name} department? Doctors in it will become unassigned.`)) return;
    try {
      await deleteDepartment(d.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
          + Add department
        </button>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {departments.map((d) => (
          <div key={d.id} className="bg-white rounded-xl border border-teal-100 p-5 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display font-bold">{d.name}</h3>
              <span className="text-xs px-2 py-1 rounded-full bg-teal-50 text-teal-700 font-medium whitespace-nowrap">
                {d.doctor_count} {Number(d.doctor_count) === 1 ? "doctor" : "doctors"}
              </span>
            </div>
            <p className="text-sm text-ink/60 mt-1 flex-1">{d.description || "No description yet."}</p>
            <div className="mt-4 flex gap-3 text-sm">
              <EditIcon onClick={() => openEdit(d)} />
              <DeleteIcon onClick={() => remove(d)} />
            </div>
          </div>
        ))}
        {departments.length === 0 && (
          <div className="col-span-full bg-white rounded-xl border border-teal-100 p-10 text-center text-ink/50">
            No departments yet. Add the first one.
          </div>
        )}
      </div>

      <Modal title={editing === 0 ? "Add department" : "Edit department"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-ink/60 mb-1">Name *</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-ink/60 mb-1">Description</span>
            <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !form.name}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save department"}
          </button>
        </div>
      </Modal>

      <style>{`.input{width:100%;padding:0.5rem 0.75rem;border-radius:0.5rem;border:1px solid #D3ECEA;background:#fff}.input:focus{outline:2px solid #0E7C7B;outline-offset:0}`}</style>
    </div>
  );
}
