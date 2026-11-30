import { useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { EditIcon, DeleteIcon } from "../components/ActionIcons.jsx";
import {
  getInvoices, createInvoice, updateInvoice, deleteInvoice,
  getPaymentConfig, createPaymentOrder, verifyPayment, mockPay,
} from "../api/billing.js";
import { getPatients } from "../api/patients.js";
import client from "../api/client.js";
import { downloadCSV } from "../utils/csv.js";

const STATUSES = ["All", "Unpaid", "Paid"];
const EMPTY = { patient_id: "", description: "", amount: "" };

// Loads Razorpay's checkout script once, on demand
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Billing() {
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentMode, setPaymentMode] = useState(null); // "live" | "mock"
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState(null);

  const load = (status = statusFilter) =>
    getInvoices(status).then(setInvoices).catch((e) => setError(e.message));

  useEffect(() => {
    load("All");
    getPatients().then(setPatients).catch(() => {});
    getPaymentConfig().then((c) => setPaymentMode(c.mode)).catch(() => {});
  }, []);

  useEffect(() => { load(statusFilter); }, [statusFilter]);

  const openNew = () => { setForm(EMPTY); setEditing(0); setError(""); };
  const openEdit = (inv) => {
    setForm({ patient_id: inv.patient_id, description: inv.description, amount: inv.amount });
    setEditing(inv.id);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (editing === 0) await createInvoice(form);
      else await updateInvoice(editing, form);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (inv) => {
    if (!window.confirm(`Delete invoice #${inv.id} for ${inv.patient_name}?`)) return;
    try {
      await deleteInvoice(inv.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  // ---------------- Razorpay payment flow ----------------
  const payNow = async (inv) => {
    setError("");
    setInfo("");
    setPayingId(inv.id);
    try {
      const order = await createPaymentOrder(inv.id);

      if (order.mode === "mock") {
        // No Razorpay keys configured - offer a simulated payment for demos
        const ok = window.confirm(
          `Razorpay is in MOCK mode (no API keys in backend/.env).\n\n` +
          `Simulate a successful payment of ₹${Number(inv.amount).toFixed(2)} for invoice #${inv.id}?`
        );
        if (ok) {
          await mockPay(inv.id);
          setInfo(`Invoice #${inv.id} marked as paid (simulated). Add real Razorpay keys to .env for live checkout.`);
          await load();
        }
        return;
      }

      // LIVE mode - open the real Razorpay checkout popup
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setError("Could not load Razorpay checkout. Check your internet connection.");
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,          // paise
        currency: order.currency,
        name: "MediCare Hospital",
        description: order.description,
        order_id: order.orderId,
        prefill: {
          name: inv.patient_name,
          email: inv.patient_email || "",
          contact: inv.patient_phone || "",
        },
        theme: { color: "#0E7C7B" },
        handler: async (response) => {
          // Razorpay gives us these three values after a successful payment.
          // Send them to OUR backend to verify the signature - never trust the browser.
          try {
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setInfo(`Payment successful! Invoice #${inv.id} is now paid.`);
            await load();
          } catch (e) {
            setError("Payment made but verification failed: " + e.message);
          }
        },
        modal: {
          ondismiss: () => setInfo("Payment window closed - invoice is still unpaid."),
        },
      });
      rzp.on("payment.failed", (resp) => {
        setError(`Payment failed: ${resp.error?.description || "unknown error"}`);
      });
      rzp.open();
    } catch (e) {
      setError(e.message);
    } finally {
      setPayingId(null);
    }
  };

  // Download the PDF receipt for a paid invoice (token is attached by the api client)
  const downloadReceipt = async (inv) => {
    try {
      const res = await client.get(`/invoices/${inv.id}/receipt`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-invoice-${inv.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError("Could not download receipt: " + e.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const totalUnpaid = invoices
    .filter((i) => i.status === "Unpaid")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  return (
    <div className="space-y-4">
      {/* Mode banner */}
      {paymentMode === "mock" && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3 text-sm">
          <strong>Demo mode:</strong> Razorpay keys are not configured, so payments are simulated.
          Add <code className="bg-amber-100 px-1 rounded">RAZORPAY_KEY_ID</code> and{" "}
          <code className="bg-amber-100 px-1 rounded">RAZORPAY_KEY_SECRET</code> to{" "}
          <code className="bg-amber-100 px-1 rounded">backend/.env</code> and restart the backend for live checkout.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex gap-2 flex-wrap items-center">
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
          {totalUnpaid > 0 && (
            <span className="text-sm text-ink/60 ml-2">
              Outstanding: <strong className="text-red-600">₹{totalUnpaid.toFixed(2)}</strong>
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => downloadCSV("invoices.csv", invoices, ["id","patient_name","description","amount","status","razorpay_payment_id","paid_at"])}
            className="px-4 py-2 rounded-lg border border-teal-100 bg-white text-sm font-medium hover:bg-teal-50"
          >
            ⇩ Export CSV
          </button>
          <button onClick={openNew} className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600">
            + New invoice
          </button>
        </div>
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
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Patient</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Amount (₹)</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Payment ID</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 text-ink/50">#{inv.id}</td>
                <td className="px-4 py-3 font-medium">{inv.patient_name}</td>
                <td className="px-4 py-3 max-w-[240px] truncate" title={inv.description}>{inv.description}</td>
                <td className="px-4 py-3 font-semibold">₹{Number(inv.amount).toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    inv.status === "Paid" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                  }`}>
                    {inv.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-ink/50 max-w-[140px] truncate" title={inv.razorpay_payment_id || ""}>
                  {inv.razorpay_payment_id || "—"}
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  {inv.status === "Unpaid" && (
                    <>
                      <button
                        onClick={() => payNow(inv)}
                        disabled={payingId === inv.id}
                        className="px-3 py-1 rounded-lg bg-teal-500 text-white text-xs font-semibold hover:bg-teal-600 disabled:opacity-50"
                      >
                        {payingId === inv.id ? "Opening…" : "Pay now"}
                      </button>
                      <EditIcon onClick={() => openEdit(inv)} />
                      <DeleteIcon onClick={() => remove(inv)} />
                    </>
                  )}
                  {inv.status === "Paid" && (
                    <button
                      onClick={() => downloadReceipt(inv)}
                      className="px-3 py-1 rounded-lg border border-teal-100 bg-white text-xs font-semibold text-teal-700 hover:bg-teal-50"
                    >
                      ⇩ Receipt
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-ink/50">No invoices match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal title={editing === 0 ? "New invoice" : "Edit invoice"} open={editing !== null} onClose={() => setEditing(null)}>
        <div className="space-y-4">
          <Field label="Patient *">
            <select className="input" value={form.patient_id} onChange={set("patient_id")}>
              <option value="">Select patient…</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </Field>
          <Field label="Description *">
            <input className="input" value={form.description} onChange={set("description")}
              placeholder="e.g. Consultation + blood test" />
          </Field>
          <Field label="Amount (₹) *">
            <input type="number" min="1" step="0.01" className="input" value={form.amount} onChange={set("amount")} />
          </Field>
        </div>
        {error && <div className="mt-4 text-sm text-red-600">{error}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-teal-100 hover:bg-teal-50">Cancel</button>
          <button onClick={save} disabled={saving || !form.patient_id || !form.description || !form.amount}
            className="px-4 py-2 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50">
            {saving ? "Saving…" : "Save invoice"}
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
