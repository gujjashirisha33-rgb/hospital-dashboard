const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

exports.getPatients = async (req, res) => {
  try {
    const { search } = req.query;
    const hid = hospitalId(req);
    let sql = "SELECT * FROM patients";
    const params = [];
    if (hid !== null) {
      sql += " WHERE hospital_id = ?";
      params.push(hid);
    }
    if (search) {
      const clause = hid !== null ? " AND" : " WHERE";
      sql += `${clause} (first_name LIKE ? OR last_name LIKE ? OR phone LIKE ? OR email LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    sql += " ORDER BY id DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getPatients:", err.message);
    res.status(500).json({ message: "Failed to fetch patients", error: err.message });
  }
};

exports.getPatientById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "SELECT * FROM patients WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Patient not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getPatientById:", err.message);
    res.status(500).json({ message: "Failed to fetch patient", error: err.message });
  }
};

exports.createPatient = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { first_name, last_name, gender, dob, phone, email, address, blood_group } = req.body;
    if (!first_name || !last_name) {
      return res.status(400).json({ message: "first_name and last_name are required" });
    }
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const [result] = await db.query(
      `INSERT INTO patients (hospital_id, first_name, last_name, gender, dob, phone, email, address, blood_group)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [insertHospitalId, first_name, last_name, gender || "Male", dob || null, phone || null, email || null, address || null, blood_group || null]
    );
    const [rows] = await db.query("SELECT * FROM patients WHERE id = ?" + (insertHospitalId !== null ? " AND hospital_id = ?" : ""), [result.insertId, ...(insertHospitalId !== null ? [insertHospitalId] : [])]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createPatient:", err.message);
    res.status(500).json({ message: "Failed to create patient", error: err.message });
  }
};

exports.updatePatient = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { first_name, last_name, gender, dob, phone, email, address, blood_group } = req.body;
    let sql = `UPDATE patients
       SET first_name = ?, last_name = ?, gender = ?, dob = ?, phone = ?, email = ?, address = ?, blood_group = ?
       WHERE id = ?`;
    const params = [first_name, last_name, gender, dob || null, phone || null, email || null, address || null, blood_group || null, req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Patient not found" });
    let fetchSql = "SELECT * FROM patients WHERE id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND hospital_id = ?";
      fetchParams.push(hid);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.json(rows[0]);
  } catch (err) {
    console.error("updatePatient:", err.message);
    res.status(500).json({ message: "Failed to update patient", error: err.message });
  }
};

exports.deletePatient = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "DELETE FROM patients WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Patient not found" });
    res.json({ message: "Patient deleted" });
  } catch (err) {
    console.error("deletePatient:", err.message);
    res.status(500).json({ message: "Failed to delete patient", error: err.message });
  }
};

exports.getPatientSummary = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const id = req.params.id;
    let patientSql = "SELECT * FROM patients WHERE id = ?";
    const patientParams = [id];
    if (hid !== null) {
      patientSql += " AND hospital_id = ?";
      patientParams.push(hid);
    }
    const [patients] = await db.query(patientSql, patientParams);
    if (patients.length === 0) return res.status(404).json({ message: "Patient not found" });

    let apptSql = `SELECT a.*, CONCAT(d.first_name,' ',d.last_name) AS doctor_name, dep.name AS department_name
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       LEFT JOIN departments dep ON dep.id = d.department_id
       WHERE a.patient_id = ?`;
    const apptParams = [id];
    if (hid !== null) {
      apptSql += " AND a.hospital_id = ?";
      apptParams.push(hid);
    }
    apptSql += " ORDER BY a.appointment_date DESC, a.appointment_time DESC";
    const [appointments] = await db.query(apptSql, apptParams);

    let presSql = `SELECT pr.*, CONCAT(d.first_name,' ',d.last_name) AS doctor_name, m.name AS medicine_name
       FROM prescriptions pr
       LEFT JOIN doctors d ON d.id = pr.doctor_id
       LEFT JOIN medicines m ON m.id = pr.medicine_id
       WHERE pr.patient_id = ?`;
    const presParams = [id];
    if (hid !== null) {
      presSql += " AND pr.hospital_id = ?";
      presParams.push(hid);
    }
    presSql += " ORDER BY pr.prescribed_date DESC";
    const [prescriptions] = await db.query(presSql, presParams);

    let diagSql = `SELECT t.*, CONCAT(d.first_name,' ',d.last_name) AS doctor_name
       FROM diagnostic_tests t
       LEFT JOIN doctors d ON d.id = t.doctor_id
       WHERE t.patient_id = ?`;
    const diagParams = [id];
    if (hid !== null) {
      diagSql += " AND t.hospital_id = ?";
      diagParams.push(hid);
    }
    diagSql += " ORDER BY t.test_date DESC";
    const [diagnostics] = await db.query(diagSql, diagParams);

    let invoiceSql = "SELECT * FROM invoices WHERE patient_id = ?";
    const invoiceParams = [id];
    if (hid !== null) {
      invoiceSql += " AND hospital_id = ?";
      invoiceParams.push(hid);
    }
    invoiceSql += " ORDER BY id DESC";
    const [invoices] = await db.query(invoiceSql, invoiceParams);

    res.json({ patient: patients[0], appointments, prescriptions, diagnostics, invoices });
  } catch (err) {
    console.error("getPatientSummary:", err.message);
    res.status(500).json({ message: "Failed to fetch patient summary", error: err.message });
  }
};
