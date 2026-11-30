import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import { getMedicines, createMedicine, updateMedicine, adjustStock, deleteMedicine } from "../api/medicines.js";

const EMPTY = { name: "", category: "", manufacturer: "", batch_no: "", expiry_date: "", stock_quantity: 0, unit_price: "" };
const LOW_STOCK = 10;

export default function Pharmacy() {
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = (q = search, low = lowOnly) =>
    getMedicines(q, low).then(setMedicines).catch((e) => setError(e.message));

  useEffect(() => { load("", false); }, []);
  useEffect(() => {
    const t = setTimeout(() => load(search, lowOnly), 300);
    return () => clearTimeout(t);
  }, [search, lowOnly]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (m) => {
    setForm({ ...EMPTY, ...m, expiry_date: m.expiry_date ? String(m.expiry_date).slice(0, 10) : "" });
    setEditing(m.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (editing === 0) await createMedicine(form);
      else await updateMedicine(editing, form);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Quick +/- stock buttons on each row (dispense / restock)
  const changeStock = async (m, delta) => {
    try {
      await adjustStock(m.id, delta);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete ${m.name} from inventory?`)) return;
    try {
      await deleteMedicine(m.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isExpiringSoon = (d) => {
    if (!d) return false;
    const days = (new Date(d) - new Date()) / 86400000;
    return days < 90; // within 3 months
  };

  const lowCount = medicines.filter((m) => m.stock_quantity < LOW_STOCK).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category or manufacturer…"
            className="w-full sm:w-80 px-4 py-2 rounded-lg border border-teal-100 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            onClick={() => setLowOnly(!lowOnly)}
            className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
              lowOnly ? "bg-red-600 text-white border-red-600" : "bg-white text-ink/70 border-teal-100 hover:bg-red-50"
            }`}
          >
            ⚠ Low stock {lowCount > 0 && !lowOnly ? `(${lowCount})` : ""}
          </button>
        </div>
        <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
          + Add medicine
        </button>
      </div>

      {error && editing === null && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink/50 border-b border-teal-100">
              <th className="px-4 py-3 font-medium">Medicine</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Manufacturer</th>
              <th className="px-4 py-3 font-medium">Batch</th>
              <th className="px-4 py-3 font-medium">Expiry</th>
              <th className="px-4 py-3 font-medium">Price (₹)</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {medicines.map((m) => (
              <tr key={m.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium">{m.name}</td>
                <td className="px-4 py-3">{m.category || "—"}</td>
                <td className="px-4 py-3">{m.manufacturer || "—"}</td>
                <td className="px-4 py-3">{m.batch_no || "—"}</td>
                <td className="px-4 py-3">
                  <span className={isExpiringSoon(m.expiry_date) ? "text-amber-600 font-medium" : ""}>
                    {m.expiry_date ? String(m.expiry_date).slice(0, 10) : "—"}
                  </span>
                </td>
                <td className="px-4 py-3">₹{Number(m.unit_price).toFixed(2)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => changeStock(m, -1)} title="Dispense 1"
                      className="w-6 h-6 rounded bg-teal-50 text-teal-700 hover:bg-teal-100 leading-none">−</button>
                    <span className={`min-w-[3rem] text-center text-xs px-2 py-1 rounded-full font-semibold ${
                      m.stock_quantity < LOW_STOCK ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                    }`}>
                      {m.stock_quantity}
                    </span>
                    <button onClick={() => changeStock(m, 1)} title="Restock 1"
                      className="w-6 h-6 rounded bg-teal-50 text-teal-700 hover:bg-teal-100 leading-none">+</button>
                  </div>
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <EditIcon onClick={() => openEdit(m)} />
                  <DeleteIcon onClick={() => remove(m)} />
                </td>
              </tr>
            ))}
            {medicines.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-10 text-center text-ink/50">
                {lowOnly ? "No medicines are low on stock. 🎉" : "No medicines found. Add the first one."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "Add medicine" : "Edit medicine"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Medicine name *"><input className="input" value={form.name} onChange={set("name")} /></Field>
          </div>
          <Field label="Category"><input className="input" value={form.category || ""} onChange={set("category")} placeholder="e.g. Antibiotic" /></Field>
          <Field label="Manufacturer"><input className="input" value={form.manufacturer || ""} onChange={set("manufacturer")} /></Field>
          <Field label="Batch number"><input className="input" value={form.batch_no || ""} onChange={set("batch_no")} /></Field>
          <Field label="Expiry date"><input type="date" className="input" value={form.expiry_date} onChange={set("expiry_date")} /></Field>
          <Field label="Stock quantity"><input type="number" min="0" className="input" value={form.stock_quantity} onChange={set("stock_quantity")} /></Field>
          <Field label="Unit price (₹)"><input type="number" min="0" step="0.01" className="input" value={form.unit_price} onChange={set("unit_price")} /></Field>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !form.name}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save medicine"}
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
