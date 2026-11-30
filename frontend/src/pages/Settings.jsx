import { useEffect, useState } from "react";
import { getSettings, updateSettings } from "../api/settings.js";

const FIELDS = [
  { key: "hospital_name", label: "Hospital name", type: "text" },
  { key: "hospital_logo", label: "Logo URL", type: "url" },
  { key: "hospital_email", label: "Contact email", type: "email" },
  { key: "hospital_phone", label: "Contact phone", type: "text" },
  { key: "hospital_address", label: "Address", type: "text" },
  { key: "currency_symbol", label: "Currency symbol", type: "text" },
  { key: "theme_color", label: "Theme color", type: "text" },
  { key: "low_stock_threshold", label: "Low stock threshold (units)", type: "number" },
];

export default function Settings() {
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSettings().then(setForm).catch((e) => setError(e.message));
  }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const updated = await updateSettings(form);
      setForm(updated);
      setInfo("Settings saved.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="max-w-2xl space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>}
      {info && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 text-sm">{info}</div>}

      <div className="bg-white rounded-xl border border-teal-100 p-6">
        <h3 className="font-display font-bold mb-1">Hospital profile</h3>
        <p className="text-sm text-ink/60 mb-5">
          These settings are stored in the database (app_settings table) and shared by everyone using the dashboard.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FIELDS.map((f) => (
            <label key={f.key} className={`block ${f.key === "hospital_address" ? "sm:col-span-2" : ""}`}>
              <span className="block text-xs font-medium text-ink/60 mb-1">{f.label}</span>
              <input
                type={f.type}
                className="input"
                value={form[f.key] ?? ""}
                onChange={set(f.key)}
              />
            </label>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <button
            onClick={save}
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </div>

      <style>{`.input{width:100%;padding:0.5rem 0.75rem;border-radius:0.5rem;border:1px solid #D3ECEA;background:#fff}.input:focus{outline:2px solid #0E7C7B;outline-offset:0}`}</style>
    </div>
  );
}
