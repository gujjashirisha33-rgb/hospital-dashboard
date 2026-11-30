const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

const BASE_SELECT = `
  SELECT i.*,
         CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
         p.email AS patient_email,
         p.phone AS patient_phone
  FROM invoices i
  JOIN patients p ON p.id = i.patient_id
`;

// GET /api/invoices?status=
exports.getInvoices = async (req, res) => {
  try {
    const { status } = req.query;
    const hid = hospitalId(req);
    let sql = BASE_SELECT;
    const params = [];
    const where = [];
    if (hid !== null) {
      where.push("i.hospital_id = ?");
      params.push(hid);
    }
    if (status && status !== "All") {
      where.push("i.status = ?");
      params.push(status);
    }
    if (where.length) sql += " WHERE " + where.join(" AND ");
    sql += " ORDER BY i.id DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getInvoices:", err.message);
    res.status(500).json({ message: "Failed to fetch invoices", error: err.message });
  }
};

exports.getInvoiceById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = BASE_SELECT + " WHERE i.id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND i.hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Invoice not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getInvoiceById:", err.message);
    res.status(500).json({ message: "Failed to fetch invoice", error: err.message });
  }
};

exports.createInvoice = async (req, res) => {
  try {
    const { patient_id, description, amount } = req.body;
    if (!patient_id || !description || !amount) {
      return res.status(400).json({ message: "patient_id, description and amount are required" });
    }
    if (Number(amount) <= 0) {
      return res.status(400).json({ message: "amount must be greater than 0" });
    }
    const [result] = await db.query(
      "INSERT INTO invoices (patient_id, description, amount) VALUES (?, ?, ?)",
      [patient_id, description, Number(amount)]
    );
    const [rows] = await db.query(BASE_SELECT + " WHERE i.id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createInvoice:", err.message);
    res.status(500).json({ message: "Failed to create invoice", error: err.message });
  }
};

exports.updateInvoice = async (req, res) => {
  try {
    // Only unpaid invoices can be edited - a paid invoice is a financial record.
    const [existing] = await db.query("SELECT status FROM invoices WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ message: "Invoice not found" });
    if (existing[0].status === "Paid") {
      return res.status(400).json({ message: "Paid invoices cannot be edited" });
    }
    const { patient_id, description, amount } = req.body;
    await db.query(
      "UPDATE invoices SET patient_id = ?, description = ?, amount = ? WHERE id = ?",
      [patient_id, description, Number(amount), req.params.id]
    );
    const [rows] = await db.query(BASE_SELECT + " WHERE i.id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateInvoice:", err.message);
    res.status(500).json({ message: "Failed to update invoice", error: err.message });
  }
};

exports.deleteInvoice = async (req, res) => {
  try {
    const [existing] = await db.query("SELECT status FROM invoices WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ message: "Invoice not found" });
    if (existing[0].status === "Paid") {
      return res.status(400).json({ message: "Paid invoices cannot be deleted" });
    }
    await db.query("DELETE FROM invoices WHERE id = ?", [req.params.id]);
    res.json({ message: "Invoice deleted" });
  } catch (err) {
    console.error("deleteInvoice:", err.message);
    res.status(500).json({ message: "Failed to delete invoice", error: err.message });
  }
};

// GET /api/invoices/:id/receipt - streams a PDF receipt for a PAID invoice
exports.getReceipt = async (req, res) => {
  try {
    const [rows] = await db.query(BASE_SELECT + " WHERE i.id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Invoice not found" });
    const inv = rows[0];
    if (inv.status !== "Paid") {
      return res.status(400).json({ message: "Receipts are only available for paid invoices" });
    }

    // Pull hospital profile from Settings so the receipt uses YOUR details
    const [settingRows] = await db.query("SELECT setting_key, setting_value FROM app_settings");
    const settings = {};
    settingRows.forEach((r) => (settings[r.setting_key] = r.setting_value));
    const currency = settings.currency_symbol || "Rs";

    const PDFDocument = require("pdfkit");
    const doc = new PDFDocument({ size: "A4", margin: 50 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=receipt-invoice-${inv.id}.pdf`);
    doc.pipe(res);

    const teal = "#0E7C7B";
    const ink = "#0F2A2E";

    // Header band
    doc.rect(0, 0, doc.page.width, 110).fill(teal);
    doc.fill("white").font("Helvetica-Bold").fontSize(22)
       .text(settings.hospital_name || "MediCare Hospital", 50, 32);
    doc.font("Helvetica").fontSize(10)
       .text(settings.hospital_address || "", 50, 62)
       .text(`${settings.hospital_phone || ""}   ${settings.hospital_email || ""}`, 50, 76);
    doc.font("Helvetica-Bold").fontSize(16).text("PAYMENT RECEIPT", 0, 45, { align: "right", width: doc.page.width - 50 });

    // Body
    doc.fill(ink).font("Helvetica").fontSize(11);
    let y = 150;
    const row = (label, value) => {
      doc.font("Helvetica-Bold").text(label, 50, y, { width: 160 });
      doc.font("Helvetica").text(String(value ?? "—"), 220, y);
      y += 24;
    };
    row("Receipt / Invoice #", `INV-${String(inv.id).padStart(5, "0")}`);
    row("Patient", inv.patient_name);
    row("Patient contact", `${inv.patient_phone || "—"}   ${inv.patient_email || ""}`);
    row("Description", inv.description);
    row("Payment ID", inv.razorpay_payment_id || "—");
    row("Paid on", inv.paid_at ? String(inv.paid_at) : "—");

    // Amount box
    y += 10;
    doc.roundedRect(50, y, doc.page.width - 100, 60, 8).fillAndStroke("#EDF7F6", teal);
    doc.fill(teal).font("Helvetica-Bold").fontSize(13).text("Amount paid", 70, y + 12);
    doc.fontSize(20).text(`${currency} ${Number(inv.amount).toFixed(2)}`, 70, y + 30);

    doc.fill("#666").font("Helvetica").fontSize(9)
       .text("This is a computer-generated receipt and does not require a signature.", 50, y + 100);

    doc.end();
  } catch (err) {
    console.error("getReceipt:", err.message);
    res.status(500).json({ message: "Failed to generate receipt", error: err.message });
  }
};
