import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from "recharts";
import StatCard from "../components/StatCard.jsx";
import { getReportSummary } from "../api/reports.js";

const TEAL = "#0E7C7B";
const INVOICE_COLORS = { Paid: "#4C956C", Unpaid: "#C1666B" };
const DIAG_COLORS = { Pending: "#E0A458", "In Progress": "#5B8DEF", Completed: "#4C956C" };
const RX_COLORS = { Active: "#0E7C7B", Dispensed: "#4C956C", Cancelled: "#B9B9B9" };

export default function Reports() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getReportSummary().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error)
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5">
        <strong>Couldn't load reports.</strong> {error}
      </div>
    );
  if (!data) return <div className="text-ink/50">Loading reports…</div>;

  const { revenue, revenueByMonth, invoicesByStatus, diagnosticsByStatus, prescriptionsByStatus, pharmacy, topMedicines, counts } = data;
  const fmt = (n) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Revenue collected" value={fmt(revenue.collected)} icon="₹" />
        <StatCard label="Outstanding" value={fmt(revenue.outstanding)} icon="◔" />
        <StatCard label="Pharmacy stock value" value={fmt(pharmacy.stockValue)} icon="✛"
          hint={pharmacy.lowStockCount > 0 ? `${pharmacy.lowStockCount} low on stock` : undefined} />
        <StatCard label="Tests / Prescriptions" value={`${counts.totalTests} / ${counts.totalPrescriptions}`} icon="⚕" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Revenue collected — last 6 months</h3>
          {revenueByMonth.length === 0 ? (
            <div className="h-[240px] grid place-items-center text-ink/40 text-sm">
              No paid invoices yet — revenue will appear here once payments come in.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EFEE" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} width={60} tickFormatter={(v) => "₹" + (v >= 1000 ? (v / 1000) + "k" : v)} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="revenue" name="Revenue" fill={TEAL} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Invoices</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={invoicesByStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {invoicesByStatus.map((e) => <Cell key={e.name} fill={INVOICE_COLORS[e.name] || "#999"} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Diagnostics by status</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={diagnosticsByStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {diagnosticsByStatus.map((e) => <Cell key={e.name} fill={DIAG_COLORS[e.name] || "#999"} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Prescriptions by status</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={prescriptionsByStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {prescriptionsByStatus.map((e) => <Cell key={e.name} fill={RX_COLORS[e.name] || "#999"} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-teal-100 p-5">
          <h3 className="font-display font-bold mb-4">Top medicines by stock value</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topMedicines} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EFEE" />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => "₹" + (v >= 1000 ? (v / 1000) + "k" : v)} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Bar dataKey="stock_value" name="Stock value" fill="#E0A458" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
