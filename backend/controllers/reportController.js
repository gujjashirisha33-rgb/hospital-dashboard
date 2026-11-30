const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

// GET /api/reports/summary - aggregates across billing, pharmacy, diagnostics, prescriptions
exports.getReportSummary = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const hospitalFilter = hid !== null ? ` WHERE hospital_id = ${hid}` : "";
    
    const [[revenue]] = await db.query(`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'Paid' THEN amount END), 0) AS collected,
        COALESCE(SUM(CASE WHEN status = 'Unpaid' THEN amount END), 0) AS outstanding,
        COUNT(*) AS invoice_count
      FROM invoices${hospitalFilter}
    `);

    const [revenueByMonth] = await db.query(`
      SELECT DATE_FORMAT(paid_at, '%Y-%m') AS ym, DATE_FORMAT(paid_at, '%b') AS label, SUM(amount) AS revenue
      FROM invoices
      WHERE status = 'Paid' AND paid_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)${hid !== null ? ` AND hospital_id = ${hid}` : ""}
      GROUP BY ym, label
      ORDER BY ym ASC
    `);

    const [invoicesByStatus] = await db.query(`
      SELECT status AS name, COUNT(*) AS value FROM invoices${hospitalFilter} GROUP BY status
    `);

    const [diagnosticsByStatus] = await db.query(`
      SELECT status AS name, COUNT(*) AS value FROM diagnostic_tests${hospitalFilter} GROUP BY status
    `);

    const [[pharmacy]] = await db.query(`
      SELECT COUNT(*) AS medicine_count,
             COALESCE(SUM(stock_quantity * unit_price), 0) AS stock_value,
             SUM(CASE WHEN stock_quantity < 10 THEN 1 ELSE 0 END) AS low_stock_count
      FROM medicines${hospitalFilter}
    `);

    const [topMedicines] = await db.query(`
      SELECT name, stock_quantity * unit_price AS stock_value
      FROM medicines${hospitalFilter}
      ORDER BY stock_value DESC
      LIMIT 5
    `);

    const [prescriptionsByStatus] = await db.query(`
      SELECT status AS name, COUNT(*) AS value FROM prescriptions${hospitalFilter} GROUP BY status
    `);

    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM diagnostic_tests${hospitalFilter}) AS total_tests,
        (SELECT COUNT(*) FROM prescriptions) AS total_prescriptions,
        (SELECT COUNT(*) FROM appointments WHERE status = 'Completed') AS completed_appointments
    `);

    res.json({
      revenue: {
        collected: Number(revenue.collected),
        outstanding: Number(revenue.outstanding),
        invoiceCount: Number(revenue.invoice_count),
      },
      revenueByMonth: revenueByMonth.map((r) => ({ label: r.label, revenue: Number(r.revenue) })),
      invoicesByStatus,
      diagnosticsByStatus,
      prescriptionsByStatus,
      pharmacy: {
        medicineCount: Number(pharmacy.medicine_count),
        stockValue: Number(pharmacy.stock_value),
        lowStockCount: Number(pharmacy.low_stock_count),
      },
      topMedicines: topMedicines.map((m) => ({ name: m.name, stock_value: Number(m.stock_value) })),
      counts: {
        totalTests: Number(counts.total_tests),
        totalPrescriptions: Number(counts.total_prescriptions),
        completedAppointments: Number(counts.completed_appointments),
      },
    });
  } catch (err) {
    console.error("getReportSummary:", err.message);
    res.status(500).json({ message: "Failed to fetch report summary", error: err.message });
  }
};
