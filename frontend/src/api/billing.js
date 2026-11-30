import client from "./client";

// Invoices
export const getInvoices = (status) =>
  client.get("/invoices", { params: status && status !== "All" ? { status } : {} }).then((r) => r.data);
export const createInvoice = (data) => client.post("/invoices", data).then((r) => r.data);
export const updateInvoice = (id, data) => client.put(`/invoices/${id}`, data).then((r) => r.data);
export const deleteInvoice = (id) => client.delete(`/invoices/${id}`).then((r) => r.data);

// Payments (Razorpay)
export const getPaymentConfig = () => client.get("/payments/config").then((r) => r.data);
export const createPaymentOrder = (invoice_id) =>
  client.post("/payments/create-order", { invoice_id }).then((r) => r.data);
export const verifyPayment = (payload) => client.post("/payments/verify", payload).then((r) => r.data);
export const mockPay = (invoice_id) =>
  client.post("/payments/mock-pay", { invoice_id }).then((r) => r.data);
