const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

const BASE_SELECT = `
  SELECT d.*, dep.name AS department_name
  FROM doctors d
  LEFT JOIN departments dep ON dep.id = d.department_id
`;

exports.getDoctors = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { search } = req.query;
    let sql = BASE_SELECT;
    const params = [];
    if (hid !== null) {
      sql += " WHERE d.hospital_id = ?";
      params.push(hid);
    }
    if (search) {
      const searchClause = hid !== null ? " AND" : " WHERE";
      sql += `${searchClause} (d.first_name LIKE ? OR d.last_name LIKE ? OR d.specialization LIKE ? OR dep.name LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    sql += " ORDER BY d.id DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getDoctors:", err.message);
    res.status(500).json({ message: "Failed to fetch doctors", error: err.message });
  }
};

exports.getDoctorById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = BASE_SELECT + " WHERE d.id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND d.hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Doctor not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getDoctorById:", err.message);
    res.status(500).json({ message: "Failed to fetch doctor", error: err.message });
  }
};

exports.createDoctor = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const { first_name, last_name, email, phone, specialization, department_id } = req.body;
    if (!first_name || !last_name || !email) {
      return res.status(400).json({ message: "first_name, last_name and email are required" });
    }
    const [result] = await db.query(
      `INSERT INTO doctors (hospital_id, first_name, last_name, email, phone, specialization, department_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [insertHospitalId, first_name, last_name, email, phone || null, specialization || null, department_id || null]
    );
    let fetchSql = BASE_SELECT + " WHERE d.id = ?";
    const fetchParams = [result.insertId];
    if (insertHospitalId !== null) {
      fetchSql += " AND d.hospital_id = ?";
      fetchParams.push(insertHospitalId);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createDoctor:", err.message);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "A doctor with this email already exists" });
    }
    res.status(500).json({ message: "Failed to create doctor", error: err.message });
  }
};

exports.updateDoctor = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { first_name, last_name, email, phone, specialization, department_id } = req.body;
    let sql = `UPDATE doctors
       SET first_name = ?, last_name = ?, email = ?, phone = ?, specialization = ?, department_id = ?
       WHERE id = ?`;
    const params = [first_name, last_name, email, phone || null, specialization || null, department_id || null, req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Doctor not found" });
    let fetchSql = BASE_SELECT + " WHERE d.id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND d.hospital_id = ?";
      fetchParams.push(hid);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateDoctor:", err.message);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "A doctor with this email already exists" });
    }
    res.status(500).json({ message: "Failed to update doctor", error: err.message });
  }
};

exports.deleteDoctor = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "DELETE FROM doctors WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Doctor not found" });
    res.json({ message: "Doctor deleted" });
  } catch (err) {
    console.error("deleteDoctor:", err.message);
    res.status(500).json({ message: "Failed to delete doctor", error: err.message });
  }
};
