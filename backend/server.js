const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { authRequired, adminOnly, requireTenantScope } = require("./middleware/auth");

const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const diagnosticRoutes = require("./routes/diagnosticRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const prescriptionRoutes = require("./routes/prescriptionRoutes");
const userRoutes = require("./routes/userRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const reportRoutes = require("./routes/reportRoutes");
const searchRoutes = require("./routes/searchRoutes");
const bedRoutes = require("./routes/bedRoutes");
const admissionRoutes = require("./routes/admissionRoutes");
const scheduleRoutes = require("./routes/scheduleRoutes");
const assistantController = require("./controllers/assistantController");
const assistantRoutes = require("./routes/assistantRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "MediCare API", time: new Date().toISOString() });
});

// ---------- Public: login + landing-page assistant ----------
app.use("/api/auth", authRoutes);
app.post("/api/assistant/public", assistantController.publicChat);

// ---------- Everything below needs a valid login token and a tenant assignment ----------
app.use("/api", authRequired, requireTenantScope);

app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/diagnostics", diagnosticRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/users", adminOnly, userRoutes);          // managing users: Admins only
app.use("/api/settings", settingsRoutes);              // GET open to all logged-in; PUT admin-checked in route
app.use("/api/reports", reportRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/beds", bedRoutes);
app.use("/api/admissions", admissionRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/assistant", assistantRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Internal server error", error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🏥 MediCare API running at http://localhost:${PORT}`);
});
