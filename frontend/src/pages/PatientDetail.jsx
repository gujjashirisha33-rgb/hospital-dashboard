import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import client from "../api/client.js";

const STATUS_BADGE = {
  Scheduled: "bg-teal-50 text-teal-700",
  Completed: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700",
  "No Show": "bg-gray-100 text-gray-600",
  Pending: "bg-amber-50 text-amber-700",
  "In Progress": "bg-blue-50 text-blue-700",
  Active: "bg-teal-50 text-teal-700",
  Dispensed: "bg-green-50 text-green-700",
  Paid: "bg-green-50 text-green-700",
  Unpaid: "bg-red-50 text-red-700",
};

const Badge = ({ children }) => (
  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[children] || "bg-gray-100 text-gray-600"}`}>
    {children}
  </span>
);

export default function PatientDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    client.get(`/patients/${id}/summary`).then((r) => setData(r.data)).catch((e) => setError(e.message));
  }, [id]);

  if (error)
    return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5">{error}</div>;
  if (!data) return <div className="text-ink/50">Loading patient…</div>;

  const { patient, appointments, prescriptions, diagnostics, invoices } = data;
  const age = patient.dob ? Math.floor((Date.now() - new Date(patient.dob)) / 31557600000) : null;
  const outstanding = invoices.filter((i) => i.status === "Unpaid").reduce((s, i) => s + Number(i.amount), 0);

  return (
    <div className="space-y-6">
      <Link to="/patients" className="text-sm text-teal-600 hover:underline">← Back to patients</Link>

      {/* Profile card */}
      <div className="bg-white rounded-xl border border-teal-100 p-6 flex flex-wrap items-center gap-6">
        <div className="w-16 h-16 rounded-full bg-teal-500 text-white grid place-items-center text-2xl font-display font-bold">
          {patient.first_name.charAt(0)}
        </div>
        <div className="flex-1 min-w-[200px]">
          <h2 className="font-display font-bold text-xl">{patient.first_name} {patient.last_name}</h2>
          <p className="text-sm text-ink/60">
            {patient.gender}{age !== null ? ` · ${age} yrs` : ""}{patient.blood_group ? ` · ${patient.blood_group}` : ""}
          </p>
          <p className="text-sm text-ink/60">{patient.phone || "—"} · {patient.email || "—"}</p>
          {patient.address && <p className="text-sm text-ink/50">{patient.address}</p>}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <Stat label="Appointments" value={appointments.length} />
          <Stat label="Prescriptions" value={prescriptions.length} />
          <Stat label="Tests" value={diagnostics.length} />
          <Stat label="Due" value={`₹${outstanding.toFixed(0)}`} red={outstanding > 0} />
        </div>
      </div>

      <Section title="Appointments" empty={appointments.length === 0}>
        <Table
          head={["Date", "Time", "Doctor", "Department", "Status", "Notes"]}
          rows={appointments.map((a) => [
            String(a.appointment_date).slice(0, 10),
            String(a.appointment_time).slice(0, 5),
            `Dr. ${a.doctor_name}`,
            a.department_name || "—",
            <Badge key="s">{a.status}</Badge>,
            a.notes || "—",
          ])}
        />
      </Section>

      <Section title="Prescriptions" empty={prescriptions.length === 0}>
        <Table
          head={["Date", "Medicine", "Dosage", "Frequency", "Qty", "Doctor", "Status"]}
          rows={prescriptions.map((p) => [
            String(p.prescribed_date).slice(0, 10),
            p.medicine_name || "—",
            p.dosage || "—",
            p.frequency || "—",
            p.quantity,
            p.doctor_name ? `Dr. ${p.doctor_name}` : "—",
            <Badge key="s">{p.status}</Badge>,
          ])}
        />
      </Section>

      <Section title="Diagnostic tests" empty={diagnostics.length === 0}>
        <Table
          head={["Date", "Test", "Category", "Referred by", "Price", "Status", "Result"]}
          rows={diagnostics.map((t) => [
            String(t.test_date).slice(0, 10),
            t.test_name,
            t.category || "—",
            t.doctor_name ? `Dr. ${t.doctor_name}` : "—",
            `₹${Number(t.price).toFixed(2)}`,
            <Badge key="s">{t.status}</Badge>,
            t.result || "—",
          ])}
        />
      </Section>

      <Section title="Invoices" empty={invoices.length === 0}>
        <Table
          head={["#", "Description", "Amount", "Status", "Paid on"]}
          rows={invoices.map((i) => [
            `#${i.id}`,
            i.description,
            `₹${Number(i.amount).toFixed(2)}`,
            <Badge key="s">{i.status}</Badge>,
            i.paid_at ? String(i.paid_at).slice(0, 10) : "—",
          ])}
        />
      </Section>
    </div>
  );
}

function Stat({ label, value, red }) {
  return (
    <div>
      <div className={`text-xl font-display font-bold ${red ? "text-red-600" : ""}`}>{value}</div>
      <div className="text-xs text-ink/50">{label}</div>
    </div>
  );
}

function Section({ title, empty, children }) {
  return (
    <div className="bg-white rounded-xl border border-teal-100 p-5">
      <h3 className="font-display font-bold mb-3">{title}</h3>
      {empty ? <p className="text-sm text-ink/50">Nothing here yet.</p> : children}
    </div>
  );
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-ink/50 border-b border-teal-100">
            {head.map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className="border-b border-teal-50 last:border-0">
              {cells.map((c, j) => <td key={j} className="py-2.5 pr-4">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
