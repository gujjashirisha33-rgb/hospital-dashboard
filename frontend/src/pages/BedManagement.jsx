import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import StatCard from "../components/StatCard.jsx";
import { EditIcon, DeleteIcon, DischargeIcon } from "../components/ActionIcons.jsx";
import {
  getBedSummary, createWard, updateWard, deleteWard,
  createBed, setBedStatus, deleteBed,
  getAdmissions, createAdmission, updateAdmission, dischargeAdmission, deleteAdmission,
} from "../api/beds.js";
import { getPatients } from "../api/patients.js";
import { getDoctors } from "../api/doctors.js";
import { downloadCSV } from "../utils/csv.js";

const TABS = ["Occupancy grid", "Admissions", "Wards & beds"];
const BED_STYLE = {
  Available: "bg-green-50 border-green-200 text-green-700 hover:bg-green-100",
  Occupied: "bg-red-50 border-red-200 text-red-700",
  Cleaning: "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100",
  Blocked: "bg-gray-100 border-gray-300 text-gray-500 hover:bg-gray-200",
};
const WARD_TYPES = ["General", "Semi-Private", "Private", "ICU", "Isolation"];
const EMPTY_ADMIT = { patient_id: "", ward_id: "", bed_id: "", doctor_id: "", reason: "", expected_discharge: "", notes: "" };

export default function BedManagement() {
  const [tab, setTab] = useState(0);
  const [summary, setSummary] = useState(null);
  const [admissions, setAdmissions] = useState([]);
  const [admFilter, setAdmFilter] = useState("Admitted");
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Admit / edit-admission modal state
  const [admitForm, setAdmitForm] = useState(EMPTY_ADMIT);
  const [admitOpen, setAdmitOpen] = useState(false);
  const [editingAdm, setEditingAdm] = useState(null); // admission id when editing
  const [saving, setSaving] = useState(false);

  // Ward modal state
  const [wardForm, setWardForm] = useState({ name: "", ward_type: "General", floor: "" });
  const [editingWard, setEditingWard] = useState(null); // null closed, 0 new, id editing

  const loadAll = async (filter = admFilter) => {
    try {
      const [s, a] = await Promise.all([getBedSummary(), getAdmissions(filter)]);
      setSummary(s);
      setAdmissions(a);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadAll("Admitted");
    getPatients().then(setPatients).catch(() => {});
    getDoctors().then(setDoctors).catch(() => {});
  }, []);

  useEffect(() => { getAdmissions(admFilter).then(setAdmissions).catch((e) => setError(e.message)); }, [admFilter]);

  /* ---------- admissions ---------- */

  const openAdmit = (bed) => {
    setAdmitForm({ ...EMPTY_ADMIT, ward_id: bed?.ward_id || "", bed_id: bed?.id || "" });
    setEditingAdm(null);
    setAdmitOpen(true);
    setError("");
  };

  const openEditAdmission = (a) => {
    setAdmitForm({
      patient_id: a.patient_id,
      ward_id: "", bed_id: a.bed_id ?? "",
      doctor_id: a.doctor_id ?? "",
      reason: a.reason || "",
      expected_discharge: a.expected_discharge ? String(a.expected_discharge).slice(0, 10) : "",
      notes: a.notes || "",
    });
    setEditingAdm(a.id);
    setAdmitOpen(true);
    setError("");
  };

  const saveAdmission = async () => {
    setSaving(true);
    setError("");
    try {
      if (editingAdm) {
        await updateAdmission(editingAdm, admitForm);
      } else {
        await createAdmission(admitForm);
        setInfo("Patient admitted.");
      }
      setAdmitOpen(false);
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const discharge = async (a) => {
    if (!window.confirm(`Discharge ${a.patient_name} from ${a.ward_name || ""} ${a.bed_number || ""}? The bed will move to Cleaning.`)) return;
    setError(""); setInfo("");
    try {
      await dischargeAdmission(a.id);
      setInfo(`${a.patient_name} discharged - bed ${a.bed_number} is now in Cleaning.`);
      await loadAll();
    } catch (e) { setError(e.message); }
  };

  const removeAdmission = async (a) => {
    if (!window.confirm(`Delete this admission record for ${a.patient_name}?${a.status === "Admitted" ? " The bed will be freed." : ""}`)) return;
    try { await deleteAdmission(a.id); await loadAll(); } catch (e) { setError(e.message); }
  };

  /* ---------- beds (grid clicks) ---------- */

  const clickBed = async (bed) => {
    setError(""); setInfo("");
    if (bed.status === "Available") return openAdmit(bed);
    if (bed.status === "Cleaning") {
      if (window.confirm(`Mark bed ${bed.bed_number} as cleaned and Available?`)) {
        try { await setBedStatus(bed.id, "Available"); await loadAll(); } catch (e) { setError(e.message); }
      }
      return;
    }
    if (bed.status === "Blocked") {
      if (window.confirm(`Unblock bed ${bed.bed_number}?`)) {
        try { await setBedStatus(bed.id, "Available"); await loadAll(); } catch (e) { setError(e.message); }
      }
      return;
    }
    // Occupied: offer discharge shortcut
    const adm = admissions.find((x) => x.bed_id === bed.id && x.status === "Admitted");
    if (adm) discharge(adm);
    else setInfo(`Bed ${bed.bed_number} is occupied by ${bed.patient_name || "a patient"} - see the Admissions tab.`);
  };

  /* ---------- wards & beds tab ---------- */

  const saveWard = async () => {
    setSaving(true); setError("");
    try {
      if (editingWard === 0) await createWard(wardForm);
      else await updateWard(editingWard, wardForm);
      setEditingWard(null);
      await loadAll();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const removeWard = async (w) => {
    if (!window.confirm(`Delete ${w.name} and all its beds?`)) return;
    try { await deleteWard(w.id); await loadAll(); } catch (e) { setError(e.message); }
  };

  const addBed = async (ward) => {
    const bn = window.prompt(`New bed number for ${ward.name} (e.g. ${ward.beds[0]?.bed_number ? ward.beds[0].bed_number.split("-")[0] + "-XX" : "B-01"}):`);
    if (!bn) return;
    try { await createBed({ ward_id: ward.id, bed_number: bn.trim() }); await loadAll(); } catch (e) { setError(e.message); }
  };

  const removeBed = async (bed) => {
    if (!window.confirm(`Delete bed ${bed.bed_number}?`)) return;
    try { await deleteBed(bed.id); await loadAll(); } catch (e) { setError(e.message); }
  };

  const blockBed = async (bed) => {
    try { await setBedStatus(bed.id, bed.status === "Blocked" ? "Available" : "Blocked"); await loadAll(); }
    catch (e) { setError(e.message); }
  };

  const set = (k) => (e) => setAdmitForm({ ...admitForm, [k]: e.target.value });

  if (!summary) return <div className="text-ink/50">Loading bed management…</div>;
  const { totals, wards } = summary;
  const occupancyPct = totals.total ? Math.round((totals.occupied / totals.total) * 100) : 0;

  // Available beds for the admit modal, filtered by chosen ward
  const availableBeds = wards
    .flatMap((w) => w.beds.map((b) => ({ ...b, ward_name: w.name })))
    .filter((b) => b.status === "Available" && (!admitForm.ward_id || String(b.ward_id) === String(admitForm.ward_id)));

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total beds" value={totals.total} icon="▦" />
        <StatCard label="Occupied" value={totals.occupied} icon="●" hint={`${occupancyPct}% occupancy`} />
        <StatCard label="Available" value={totals.available} icon="○" />
        <StatCard label="Current admissions" value={totals.currentAdmissions} icon="☺" />
      </div>

      {/* Tabs */}
      <div className="border-b border-teal-100 flex gap-6">
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)}
            className={`pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === i ? "border-teal-500 text-teal-700" : "border-transparent text-ink/50 hover:text-ink"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>}
      {info && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 text-sm">{info}</div>}

      {/* ---------------- Tab 1: Occupancy grid ---------------- */}
      {tab === 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-4 text-xs text-ink/60">
            <Legend cls="bg-green-100 border-green-300" label="Available - click to admit" />
            <Legend cls="bg-red-100 border-red-300" label="Occupied - click to discharge" />
            <Legend cls="bg-amber-100 border-amber-300" label="Cleaning - click when done" />
            <Legend cls="bg-gray-200 border-gray-400" label="Blocked" />
          </div>
          {wards.map((w) => (
            <div key={w.id} className="bg-white rounded-xl border border-teal-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold">{w.name}
                  <span className="ml-2 text-xs font-normal text-ink/50">{w.ward_type}{w.floor ? ` · ${w.floor} floor` : ""}</span>
                </h3>
                <span className="text-xs text-ink/50">
                  {w.beds.filter((b) => b.status === "Available").length}/{w.beds.length} free
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {w.beds.map((b) => (
                  <button key={b.id} onClick={() => clickBed(b)}
                    title={b.status === "Occupied" ? `${b.patient_name || "Occupied"}` : b.status}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${BED_STYLE[b.status]}`}>
                    {b.bed_number}
                    {b.status === "Occupied" && b.patient_name && (
                      <span className="block font-normal text-[10px] max-w-[80px] truncate">{b.patient_name}</span>
                    )}
                  </button>
                ))}
                {w.beds.length === 0 && <span className="text-sm text-ink/40">No beds yet - add some in "Wards & beds".</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ---------------- Tab 2: Admissions ---------------- */}
      {tab === 1 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <select value={admFilter} onChange={(e) => setAdmFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-teal-100 bg-white text-sm">
              <option value="Admitted">Currently admitted</option>
              <option value="Discharged">Discharged</option>
              <option value="All">All</option>
            </select>
            <div className="flex gap-2">
              <button
                onClick={() => downloadCSV("admissions.csv", admissions,
                  ["id","patient_name","ward_name","bed_number","doctor_name","reason","admitted_at","expected_discharge","discharged_at","status"])}
                className="px-4 py-2 rounded-lg border border-teal-100 bg-white text-sm font-medium hover:bg-teal-50">
                ⇩ Export CSV
              </button>
              <button onClick={() => openAdmit(null)}
                className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
                + Admit patient
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-teal-100 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink/50 border-b border-teal-100">
                  <th className="px-4 py-3 font-medium">Patient</th>
                  <th className="px-4 py-3 font-medium">Ward · Bed</th>
                  <th className="px-4 py-3 font-medium">Doctor</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Admitted</th>
                  <th className="px-4 py-3 font-medium">Exp. discharge</th>
                  <th className="px-4 py-3 font-medium">Discharged</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admissions.map((a) => (
                  <tr key={a.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                    <td className="px-4 py-3 font-medium">{a.patient_name}</td>
                    <td className="px-4 py-3">{a.ward_name ? `${a.ward_name} · ${a.bed_number}` : "—"}</td>
                    <td className="px-4 py-3">{a.doctor_name ? `Dr. ${a.doctor_name}` : "—"}</td>
                    <td className="px-4 py-3 max-w-[160px] truncate" title={a.reason || ""}>{a.reason || "—"}</td>
                    <td className="px-4 py-3">{String(a.admitted_at).slice(0, 16).replace("T", " ")}</td>
                    <td className="px-4 py-3">{a.expected_discharge ? String(a.expected_discharge).slice(0, 10) : "—"}</td>
                    <td className="px-4 py-3">{a.discharged_at ? String(a.discharged_at).slice(0, 16).replace("T", " ") : "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        a.status === "Admitted" ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
                      }`}>{a.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {a.status === "Admitted" && <DischargeIcon onClick={() => discharge(a)} />}
                      <EditIcon onClick={() => openEditAdmission(a)} />
                      <DeleteIcon onClick={() => removeAdmission(a)} />
                    </td>
                  </tr>
                ))}
                {admissions.length === 0 && (
                  <tr><td colSpan={9} className="px-4 py-10 text-center text-ink/50">No admissions match this filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------- Tab 3: Wards & beds ---------------- */}
      {tab === 2 && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setWardForm({ name: "", ward_type: "General", floor: "" }); setEditingWard(0); }}
              className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
              + Add ward
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {wards.map((w) => (
              <div key={w.id} className="bg-white rounded-xl border border-teal-100 p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-display font-bold">{w.name}</h3>
                    <p className="text-xs text-ink/50">{w.ward_type}{w.floor ? ` · ${w.floor} floor` : ""} · {w.beds.length} beds</p>
                  </div>
                  <div className="whitespace-nowrap">
                    <EditIcon onClick={() => { setWardForm({ name: w.name, ward_type: w.ward_type, floor: w.floor || "" }); setEditingWard(w.id); }} />
                    <DeleteIcon onClick={() => removeWard(w)} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {w.beds.map((b) => (
                    <span key={b.id} className={`group relative px-3 py-1.5 rounded-lg border text-xs font-semibold ${BED_STYLE[b.status]}`}>
                      {b.bed_number}
                      <span className="hidden group-hover:inline-flex gap-1 ml-2">
                        <button onClick={() => blockBed(b)} title={b.status === "Blocked" ? "Unblock" : "Block"} className="hover:underline">
                          {b.status === "Blocked" ? "unblock" : "block"}
                        </button>
                        <button onClick={() => removeBed(b)} title="Delete bed" className="text-red-600 hover:underline">✕</button>
                      </span>
                    </span>
                  ))}
                  <button onClick={() => addBed(w)}
                    className="px-3 py-1.5 rounded-lg border border-dashed border-teal-300 text-teal-600 text-xs font-semibold hover:bg-teal-50">
                    + bed
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- Admit / edit modal ---------------- */}
      <Modal title={editingAdm ? "Edit admission" : "Admit patient"} open={admitOpen} onClose={() => setAdmitOpen(false)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!editingAdm && (
            <>
              <Field label="Patient *">
                <select className="input" value={admitForm.patient_id} onChange={set("patient_id")}>
                  <option value="">Select patient…</option>
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </Field>
              <Field label="Ward">
                <select className="input" value={admitForm.ward_id}
                  onChange={(e) => setAdmitForm({ ...admitForm, ward_id: e.target.value, bed_id: "" })}>
                  <option value="">All wards</option>
                  {wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </Field>
              <Field label="Bed * (available only)">
                <select className="input" value={admitForm.bed_id} onChange={set("bed_id")}>
                  <option value="">Select bed…</option>
                  {availableBeds.map((b) => <option key={b.id} value={b.id}>{b.ward_name} · {b.bed_number}</option>)}
                </select>
              </Field>
            </>
          )}
          <Field label="Attending doctor">
            <select className="input" value={admitForm.doctor_id} onChange={set("doctor_id")}>
              <option value="">— None —</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>Dr. {d.first_name} {d.last_name}</option>)}
            </select>
          </Field>
          <Field label="Reason for admission">
            <input className="input" value={admitForm.reason} onChange={set("reason")} placeholder="e.g. Post-surgery observation" />
          </Field>
          <Field label="Expected discharge">
            <input type="date" className="input" value={admitForm.expected_discharge} onChange={set("expected_discharge")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <input className="input" value={admitForm.notes} onChange={set("notes")} />
            </Field>
          </div>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setAdmitOpen(false)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={saveAdmission}
            disabled={saving || (!editingAdm && (!admitForm.patient_id || !admitForm.bed_id))}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : editingAdm ? "Save changes" : "Admit patient"}
          </button>
        </div>
      </Modal>

      {/* ---------------- Ward modal ---------------- */}
      <Modal title={editingWard === 0 ? "Add ward" : "Edit ward"} open={editingWard !== null} onClose={() => setEditingWard(null)}>
        <div className="space-y-4">
          <Field label="Ward name *">
            <input className="input" value={wardForm.name} onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })} />
          </Field>
          <Field label="Type">
            <select className="input" value={wardForm.ward_type} onChange={(e) => setWardForm({ ...wardForm, ward_type: e.target.value })}>
              {WARD_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Floor">
            <input className="input" value={wardForm.floor} onChange={(e) => setWardForm({ ...wardForm, floor: e.target.value })} placeholder="e.g. 2nd" />
          </Field>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditingWard(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={saveWard} disabled={saving || !wardForm.name}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save ward"}
          </button>
        </div>
      </Modal>

      <style>{`.input{width:100%;padding:0.5rem 0.75rem;border-radius:0.5rem;border:1px solid #D3ECEA;background:#fff}.input:focus{outline:2px solid #0E7C7B;outline-offset:0}`}</style>
    </div>
  );
}

function Legend({ cls, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`w-3 h-3 rounded border ${cls}`} /> {label}
    </span>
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
