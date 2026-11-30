import { useEffect, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar, CartesianGrid,
} from "recharts";
import StatCard from "../components/StatCard.jsx";
import { getDashboardSummary } from "../api/dashboard.js";

const TEAL = "#0E7C7B";
const GENDER_COLORS = ["#0E7C7B", "#E0A458", "#7A6C9E"];
const STATUS_COLORS = {
  Scheduled: "#0E7C7B",
  Completed: "#4C956C",
  Cancelled: "#C1666B",
  "No Show": "#B9B9B9",
};
const STATUS_BADGE = {
  Scheduled: "bg-teal-50 text-teal-700",
  Completed: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700",
  "No Show": "bg-gray-100 text-gray-600",
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboardSummary().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error)
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5">
        <strong>Couldn't load the dashboard.</strong> {error}
      </div>
    );
  if (!data) return <div className="text-ink/50">Loading dashboard…</div>;

  const { totals, appointmentsPerDay, patientsByGender, appointmentsByStatus, departmentOverview, recentAppointments } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total patients" value={totals.patients} icon="☺" />
        <StatCard label="Doctors on staff" value={totals.doctors} icon="✚" />
        <StatCard label="Departments" value={totals.departments} icon="▤" />
        <StatCard label="Appointments today" value={totals.todayAppointments} icon="◷" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Appointments overview — last 7 days</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={appointmentsPerDay}>
              <defs>
                <linearGradient id="apptFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={TEAL} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={TEAL} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EFEE" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={28} />
              <Tooltip labelFormatter={(_, p) => p?.[0]?.payload?.date || ""} />
              <Area type="monotone" dataKey="count" name="Appointments" stroke={TEAL} strokeWidth={2} fill="url(#apptFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Patients by gender</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={patientsByGender} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {patientsByGender.map((entry, i) => (
                  <Cell key={entry.name} fill={GENDER_COLORS[i % GENDER_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Appointments by status</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={appointmentsByStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {appointmentsByStatus.map((entry) => (
                  <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "#999"} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Department overview</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={departmentOverview}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EFEE" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={28} />
              <Tooltip />
              <Legend />
              <Bar dataKey="doctor_count" name="Doctors" fill={TEAL} radius={[4, 4, 0, 0]} />
              <Bar dataKey="patient_count" name="Patients seen" fill="#E0A458" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-teal-100 p-5">
        <h3 className="font-display font-bold mb-4">Recent appointments</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink/50 border-b border-teal-100">
                <th className="py-2 pr-4 font-medium">Patient</th>
                <th className="py-2 pr-4 font-medium">Doctor</th>
                <th className="py-2 pr-4 font-medium">Department</th>
                <th className="py-2 pr-4 font-medium">Date</th>
                <th className="py-2 pr-4 font-medium">Time</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentAppointments.map((a) => (
                <tr key={a.id} className="border-b border-teal-50 last:border-0">
                  <td className="py-2.5 pr-4 font-medium">{a.patient_name}</td>
                  <td className="py-2.5 pr-4">Dr. {a.doctor_name}</td>
                  <td className="py-2.5 pr-4">{a.department_name || "—"}</td>
                  <td className="py-2.5 pr-4">{a.appointment_date}</td>
                  <td className="py-2.5 pr-4">{String(a.appointment_time).slice(0, 5)}</td>
                  <td className="py-2.5">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[a.status] || ""}`}>
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
