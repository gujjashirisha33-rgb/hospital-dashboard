const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

const BASE_SELECT = `
  SELECT a.*,
         CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
         CONCAT(d.first_name, ' ', d.last_name) AS doctor_name,
         b.bed_number, w.name AS ward_name
  FROM admissions a
  JOIN patients p ON p.id = a.patient_id
  LEFT JOIN doctors d ON d.id = a.doctor_id
  LEFT JOIN beds b ON b.id = a.bed_id
  LEFT JOIN wards w ON w.id = b.ward_id
`;

exports.getAdmissions = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { status } = req.query;
    let sql = BASE_SELECT;
    const params = [];
    if (hid !== null) {
      sql += " WHERE a.hospital_id = ?";
      params.push(hid);
    }
    if (status && status !== "All") {
      const clause = hid !== null ? " AND" : " WHERE";
      sql += `${clause} a.status = ?`;
      params.push(status);
    }
    sql += " ORDER BY a.admitted_at DESC, a.id DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getAdmissions:", err.message);
    res.status(500).json({ message: "Failed to fetch admissions", error: err.message });
  }
};

exports.createAdmission = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const hid = hospitalId(req);
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const { patient_id, bed_id, doctor_id, reason, expected_discharge, notes } = req.body;
    if (!patient_id || !bed_id) {
      conn.release();
      return res.status(400).json({ message: "patient_id and bed_id are required" });
    }
    await conn.beginTransaction();

    const [active] = await conn.query(
      "SELECT id FROM admissions WHERE patient_id = ? AND status = 'Admitted'" + (insertHospitalId !== null ? " AND hospital_id = ?" : ""),
      insertHospitalId !== null ? [patient_id, insertHospitalId] : [patient_id]
    );
    if (active.length > 0) {
      await conn.rollback();
      return res.status(400).json({ message: "This patient is already admitted - discharge them first" });
    }

    const [beds] = await conn.query("SELECT * FROM beds WHERE id = ?" + (insertHospitalId !== null ? " AND hospital_id = ?" : "") + " FOR UPDATE",
      insertHospitalId !== null ? [bed_id, insertHospitalId] : [bed_id]);
    if (beds.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Bed not found" });
    }
    if (beds[0].status !== "Available") {
      await conn.rollback();
      return res.status(400).json({ message: `Bed ${beds[0].bed_number} is ${beds[0].status} - pick an available bed` });
    }

    const [result] = await conn.query(
      `INSERT INTO admissions (hospital_id, patient_id, bed_id, doctor_id, reason, expected_discharge, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [insertHospitalId, patient_id, bed_id, doctor_id || null, reason || null, expected_discharge || null, notes || null]
    );
    await conn.query("UPDATE beds SET status = 'Occupied' WHERE id = ?" + (insertHospitalId !== null ? " AND hospital_id = ?" : ""),
      insertHospitalId !== null ? [bed_id, insertHospitalId] : [bed_id]);
    await conn.commit();

    let fetchSql = BASE_SELECT + " WHERE a.id = ?";
    const fetchParams = [result.insertId];
    if (insertHospitalId !== null) {
      fetchSql += " AND a.hospital_id = ?";
      fetchParams.push(insertHospitalId);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.status(201).json(rows[0]);
  } catch (err) {
    await conn.rollback();
    console.error("createAdmission:", err.message);
    res.status(500).json({ message: "Failed to admit patient", error: err.message });
  } finally {
    conn.release();
  }
};

exports.updateAdmission = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { doctor_id, reason, expected_discharge, notes } = req.body;
    let sql = `UPDATE admissions SET doctor_id = ?, reason = ?, expected_discharge = ?, notes = ? WHERE id = ?`;
    const params = [doctor_id || null, reason || null, expected_discharge || null, notes || null, req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Admission not found" });
    let fetchSql = BASE_SELECT + " WHERE a.id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND a.hospital_id = ?";
      fetchParams.push(hid);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateAdmission:", err.message);
    res.status(500).json({ message: "Failed to update admission", error: err.message });
  }
};

exports.dischargeAdmission = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const hid = hospitalId(req);
    await conn.beginTransaction();
    let selectSql = "SELECT * FROM admissions WHERE id = ? FOR UPDATE";
    const selectParams = [req.params.id];
    if (hid !== null) {
      selectSql += " AND hospital_id = ?";
      selectParams.push(hid);
    }
    const [rows] = await conn.query(selectSql, selectParams);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Admission not found" });
    }
    const adm = rows[0];
    if (adm.status !== "Admitted") {
      await conn.rollback();
      return res.status(400).json({ message: "This admission is already discharged" });
    }
    await conn.query("UPDATE admissions SET status = 'Discharged', discharged_at = NOW() WHERE id = ?" + (hid !== null ? " AND hospital_id = ?" : ""),
      hid !== null ? [req.params.id, hid] : [req.params.id]);
    if (adm.bed_id) {
      await conn.query("UPDATE beds SET status = 'Cleaning' WHERE id = ?" + (hid !== null ? " AND hospital_id = ?" : ""),
        hid !== null ? [adm.bed_id, hid] : [adm.bed_id]);
    }
    await conn.commit();
    let fetchSql = BASE_SELECT + " WHERE a.id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND a.hospital_id = ?";
      fetchParams.push(hid);
    }
    const [updated] = await db.query(fetchSql, fetchParams);
    res.json(updated[0]);
  } catch (err) {
    await conn.rollback();
    console.error("dischargeAdmission:", err.message);
    res.status(500).json({ message: "Failed to discharge", error: err.message });
  } finally {
    conn.release();
  }
};

exports.deleteAdmission = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const hid = hospitalId(req);
    await conn.beginTransaction();
    let selectSql = "SELECT * FROM admissions WHERE id = ? FOR UPDATE";
    const selectParams = [req.params.id];
    if (hid !== null) {
      selectSql += " AND hospital_id = ?";
      selectParams.push(hid);
    }
    const [rows] = await conn.query(selectSql, selectParams);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Admission not found" });
    }
    if (rows[0].status === "Admitted" && rows[0].bed_id) {
      await conn.query("UPDATE beds SET status = 'Available' WHERE id = ?" + (hid !== null ? " AND hospital_id = ?" : ""),
        hid !== null ? [rows[0].bed_id, hid] : [rows[0].bed_id]);
    }
    await conn.query("DELETE FROM admissions WHERE id = ?" + (hid !== null ? " AND hospital_id = ?" : ""),
      hid !== null ? [req.params.id, hid] : [req.params.id]);
    await conn.commit();
    res.json({ message: "Admission deleted" });
  } catch (err) {
    await conn.rollback();
    console.error("deleteAdmission:", err.message);
    res.status(500).json({ message: "Failed to delete admission", error: err.message });
  } finally {
    conn.release();
  }
};
