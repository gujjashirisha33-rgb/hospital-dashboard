const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

const BASE_SELECT = `
  SELECT dep.*, COUNT(d.id) AS doctor_count
  FROM departments dep
  LEFT JOIN doctors d ON d.department_id = dep.id
`;

exports.getDepartments = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = BASE_SELECT;
    const params = [];
    if (hid !== null) {
      sql += " WHERE dep.hospital_id = ?";
      params.push(hid);
    }
    sql += " GROUP BY dep.id ORDER BY dep.name ASC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getDepartments:", err.message);
    res.status(500).json({ message: "Failed to fetch departments", error: err.message });
  }
};

exports.getDepartmentById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = BASE_SELECT + " WHERE dep.id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND dep.hospital_id = ?";
      params.push(hid);
    }
    sql += " GROUP BY dep.id";
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Department not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getDepartmentById:", err.message);
    res.status(500).json({ message: "Failed to fetch department", error: err.message });
  }
};

exports.createDepartment = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: "name is required" });
    const [result] = await db.query(
      "INSERT INTO departments (hospital_id, name, description) VALUES (?, ?, ?)",
      [insertHospitalId, name, description || null]
    );
    let sql = BASE_SELECT + " WHERE dep.id = ?";
    const params = [result.insertId];
    if (insertHospitalId !== null) {
      sql += " AND dep.hospital_id = ?";
      params.push(insertHospitalId);
    }
    sql += " GROUP BY dep.id";
    const [rows] = await db.query(sql, params);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createDepartment:", err.message);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "A department with this name already exists" });
    }
    res.status(500).json({ message: "Failed to create department", error: err.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { name, description } = req.body;
    let sql = "UPDATE departments SET name = ?, description = ? WHERE id = ?";
    const params = [name, description || null, req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Department not found" });
    let fetchSql = BASE_SELECT + " WHERE dep.id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND dep.hospital_id = ?";
      fetchParams.push(hid);
    }
    fetchSql += " GROUP BY dep.id";
    const [rows] = await db.query(fetchSql, fetchParams);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateDepartment:", err.message);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "A department with this name already exists" });
    }
    res.status(500).json({ message: "Failed to update department", error: err.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "DELETE FROM departments WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Department not found" });
    res.json({ message: "Department deleted" });
  } catch (err) {
    console.error("deleteDepartment:", err.message);
    res.status(500).json({ message: "Failed to delete department", error: err.message });
  }
};
