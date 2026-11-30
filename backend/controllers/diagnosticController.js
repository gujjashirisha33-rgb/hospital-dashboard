const db = require("../config/db");

const BASE_SELECT = `
  SELECT t.*,
         CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
         CONCAT(d.first_name, ' ', d.last_name) AS doctor_name
  FROM diagnostic_tests t
  JOIN patients p ON p.id = t.patient_id
  LEFT JOIN doctors d ON d.id = t.doctor_id
`;

// GET /api/diagnostics?status=
exports.getDiagnostics = async (req, res) => {
  try {
    const { status } = req.query;
    let sql = BASE_SELECT;
    const params = [];
    if (status && status !== "All") {
      sql += " WHERE t.status = ?";
      params.push(status);
    }
    sql += " ORDER BY t.test_date DESC, t.id DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getDiagnostics:", err.message);
    res.status(500).json({ message: "Failed to fetch diagnostic tests", error: err.message });
  }
};

exports.getDiagnosticById = async (req, res) => {
  try {
    const [rows] = await db.query(BASE_SELECT + " WHERE t.id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Diagnostic test not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getDiagnosticById:", err.message);
    res.status(500).json({ message: "Failed to fetch diagnostic test", error: err.message });
  }
};

exports.createDiagnostic = async (req, res) => {
  try {
    const { patient_id, doctor_id, test_name, category, test_date, status, result: testResult, price } = req.body;
    if (!patient_id || !test_name || !test_date) {
      return res.status(400).json({ message: "patient_id, test_name and test_date are required" });
    }
    const [result] = await db.query(
      `INSERT INTO diagnostic_tests (patient_id, doctor_id, test_name, category, test_date, status, result, price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [patient_id, doctor_id || null, test_name, category || null, test_date,
       status || "Pending", testResult || null, Number(price) || 0]
    );
    const [rows] = await db.query(BASE_SELECT + " WHERE t.id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createDiagnostic:", err.message);
    res.status(500).json({ message: "Failed to create diagnostic test", error: err.message });
  }
};

exports.updateDiagnostic = async (req, res) => {
  try {
    const { patient_id, doctor_id, test_name, category, test_date, status, result: testResult, price } = req.body;
    const [result] = await db.query(
      `UPDATE diagnostic_tests
       SET patient_id = ?, doctor_id = ?, test_name = ?, category = ?, test_date = ?, status = ?, result = ?, price = ?
       WHERE id = ?`,
      [patient_id, doctor_id || null, test_name, category || null, test_date,
       status, testResult || null, Number(price) || 0, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Diagnostic test not found" });
    const [rows] = await db.query(BASE_SELECT + " WHERE t.id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateDiagnostic:", err.message);
    res.status(500).json({ message: "Failed to update diagnostic test", error: err.message });
  }
};

exports.deleteDiagnostic = async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM diagnostic_tests WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Diagnostic test not found" });
    res.json({ message: "Diagnostic test deleted" });
  } catch (err) {
    console.error("deleteDiagnostic:", err.message);
    res.status(500).json({ message: "Failed to delete diagnostic test", error: err.message });
  }
};
