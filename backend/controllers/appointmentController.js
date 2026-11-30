const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

async function assertSlotFree(doctor_id, appointment_date, appointment_time, hospital_id, excludeId = null) {
  let sql = `SELECT id FROM appointments
             WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status <> 'Cancelled'`;
  const params = [doctor_id, appointment_date, appointment_time];
  if (hospital_id !== null) {
    sql += " AND hospital_id = ?";
    params.splice(1, 0, hospital_id);
  }
  if (excludeId) {
    sql += " AND id <> ?";
    params.push(excludeId);
  }
  const [rows] = await db.query(sql, params);
  if (rows.length > 0) {
    const err = new Error("That slot is already booked for this doctor - pick another time");
    err.status = 400;
    throw err;
  }
}

const BASE_SELECT = `
  SELECT a.*,
         CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
         CONCAT(d.first_name, ' ', d.last_name) AS doctor_name,
         dep.name AS department_name
  FROM appointments a
  JOIN patients p ON p.id = a.patient_id
  JOIN doctors d ON d.id = a.doctor_id
  LEFT JOIN departments dep ON dep.id = d.department_id
`;

exports.getAppointments = async (req, res) => {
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
      const statusClause = hid !== null ? " AND" : " WHERE";
      sql += `${statusClause} a.status = ?`;
      params.push(status);
    }
    sql += " ORDER BY a.appointment_date DESC, a.appointment_time DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getAppointments:", err.message);
    res.status(500).json({ message: "Failed to fetch appointments", error: err.message });
  }
};

exports.getAppointmentById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = BASE_SELECT + " WHERE a.id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND a.hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Appointment not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getAppointmentById:", err.message);
    res.status(500).json({ message: "Failed to fetch appointment", error: err.message });
  }
};

exports.createAppointment = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const { patient_id, doctor_id, appointment_date, appointment_time, status, notes } = req.body;
    if (!patient_id || !doctor_id || !appointment_date || !appointment_time) {
      return res.status(400).json({ message: "patient_id, doctor_id, appointment_date and appointment_time are required" });
    }
    await assertSlotFree(doctor_id, appointment_date, appointment_time, insertHospitalId);
    const [result] = await db.query(
      `INSERT INTO appointments (hospital_id, patient_id, doctor_id, appointment_date, appointment_time, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [insertHospitalId, patient_id, doctor_id, appointment_date, appointment_time, status || "Scheduled", notes || null]
    );
    let fetchSql = BASE_SELECT + " WHERE a.id = ?";
    const fetchParams = [result.insertId];
    if (insertHospitalId !== null) {
      fetchSql += " AND a.hospital_id = ?";
      fetchParams.push(insertHospitalId);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createAppointment:", err.message);
    if (err.status === 400) return res.status(400).json({ message: err.message });
    res.status(500).json({ message: "Failed to create appointment", error: err.message });
  }
};

exports.updateAppointment = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { patient_id, doctor_id, appointment_date, appointment_time, status, notes } = req.body;
    if (status !== 'Cancelled') {
      await assertSlotFree(doctor_id, appointment_date, appointment_time, hid, req.params.id);
    }
    let sql = `UPDATE appointments
       SET patient_id = ?, doctor_id = ?, appointment_date = ?, appointment_time = ?, status = ?, notes = ?
       WHERE id = ?`;
    const params = [patient_id, doctor_id, appointment_date, appointment_time, status, notes || null, req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Appointment not found" });
    let fetchSql = BASE_SELECT + " WHERE a.id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND a.hospital_id = ?";
      fetchParams.push(hid);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateAppointment:", err.message);
    if (err.status === 400) return res.status(400).json({ message: err.message });
    res.status(500).json({ message: "Failed to update appointment", error: err.message });
  }
};

exports.deleteAppointment = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "DELETE FROM appointments WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Appointment not found" });
    res.json({ message: "Appointment deleted" });
  } catch (err) {
    console.error("deleteAppointment:", err.message);
    res.status(500).json({ message: "Failed to delete appointment", error: err.message });
  }
};
