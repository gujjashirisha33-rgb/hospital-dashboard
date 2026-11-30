const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

/* ---------------- Summary (stat cards + occupancy grid) ---------------- */

exports.getSummary = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let bedSql = `
      SELECT COUNT(*) AS total,
             SUM(status = 'Occupied')  AS occupied,
             SUM(status = 'Available') AS available,
             SUM(status = 'Cleaning')  AS cleaning,
             SUM(status = 'Blocked')   AS blocked
      FROM beds`;
    const bedParams = [];
    if (hid !== null) {
      bedSql += " WHERE hospital_id = ?";
      bedParams.push(hid);
    }
    const [[totals]] = await db.query(bedSql, bedParams);
    let admissionSql = "SELECT COUNT(*) AS current_admissions FROM admissions WHERE status = 'Admitted'";
    const admissionParams = [];
    if (hid !== null) {
      admissionSql += " AND hospital_id = ?";
      admissionParams.push(hid);
    }
    const [[{ current_admissions }]] = await db.query(admissionSql, admissionParams);
    let wardsSql = "SELECT * FROM wards";
    const wardsParams = [];
    if (hid !== null) {
      wardsSql += " WHERE hospital_id = ?";
      wardsParams.push(hid);
    }
    wardsSql += " ORDER BY name ASC";
    const [wards] = await db.query(wardsSql, wardsParams);
    let bedsSql = `
      SELECT b.*, w.name AS ward_name,
             a.id AS admission_id,
             CONCAT(p.first_name, ' ', p.last_name) AS patient_name
      FROM beds b
      JOIN wards w ON w.id = b.ward_id
      LEFT JOIN admissions a ON a.bed_id = b.id AND a.status = 'Admitted'
      LEFT JOIN patients p ON p.id = a.patient_id
      WHERE b.hospital_id = w.hospital_id`;
    const bedsParams = [];
    if (hid !== null) {
      bedsSql += " AND b.hospital_id = ?";
      bedsParams.push(hid);
    }
    bedsSql += " ORDER BY w.name, b.bed_number";
    const [beds] = await db.query(bedsSql, bedsParams);
    const wardMap = wards.map((w) => ({
      ...w,
      beds: beds.filter((b) => b.ward_id === w.id),
    }));
    res.json({
      totals: {
        total: Number(totals.total),
        occupied: Number(totals.occupied || 0),
        available: Number(totals.available || 0),
        cleaning: Number(totals.cleaning || 0),
        blocked: Number(totals.blocked || 0),
        currentAdmissions: Number(current_admissions),
      },
      wards: wardMap,
    });
  } catch (err) {
    console.error("beds getSummary:", err.message);
    res.status(500).json({ message: "Failed to fetch bed summary", error: err.message });
  }
};

exports.createWard = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const { name, ward_type, floor } = req.body;
    if (!name) return res.status(400).json({ message: "name is required" });
    const [result] = await db.query(
      "INSERT INTO wards (hospital_id, name, ward_type, floor) VALUES (?, ?, ?, ?)",
      [insertHospitalId, name, ward_type || "General", floor || null]
    );
    let sql = "SELECT * FROM wards WHERE id = ?";
    const params = [result.insertId];
    if (insertHospitalId !== null) {
      sql += " AND hospital_id = ?";
      params.push(insertHospitalId);
    }
    const [rows] = await db.query(sql, params);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createWard:", err.message);
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "A ward with this name already exists" });
    res.status(500).json({ message: "Failed to create ward", error: err.message });
  }
};

exports.updateWard = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { name, ward_type, floor } = req.body;
    let sql = "UPDATE wards SET name = ?, ward_type = ?, floor = ? WHERE id = ?";
    const params = [name, ward_type, floor || null, req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Ward not found" });
    let fetchSql = "SELECT * FROM wards WHERE id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND hospital_id = ?";
      fetchParams.push(hid);
    }
    const [rows] = await db.query(fetchSql, fetchParams);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateWard:", err.message);
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "A ward with this name already exists" });
    res.status(500).json({ message: "Failed to update ward", error: err.message });
  }
};

exports.deleteWard = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let occSql = "SELECT COUNT(*) AS occ FROM beds WHERE ward_id = ? AND status = 'Occupied'";
    const occParams = [req.params.id];
    if (hid !== null) {
      occSql += " AND hospital_id = ?";
      occParams.push(hid);
    }
    const [[{ occ }]] = await db.query(occSql, occParams);
    if (Number(occ) > 0) {
      return res.status(400).json({ message: "Cannot delete a ward that has occupied beds - discharge patients first" });
    }
    let sql = "DELETE FROM wards WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Ward not found" });
    res.json({ message: "Ward deleted (its beds were removed too)" });
  } catch (err) {
    console.error("deleteWard:", err.message);
    res.status(500).json({ message: "Failed to delete ward", error: err.message });
  }
};

exports.createBed = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const insertHospitalId = hid ?? req.body.hospital_id ?? null;
    const { ward_id, bed_number } = req.body;
    if (!ward_id || !bed_number) return res.status(400).json({ message: "ward_id and bed_number are required" });
    
    // Verify ward exists and belongs to this hospital
    if (hid !== null) {
      const [wardRows] = await db.query("SELECT id FROM wards WHERE id = ? AND hospital_id = ?", [ward_id, hid]);
      if (wardRows.length === 0) {
        return res.status(400).json({ message: "Invalid ward - ward does not belong to this hospital" });
      }
    }
    
    const [result] = await db.query(
      "INSERT INTO beds (hospital_id, ward_id, bed_number) VALUES (?, ?, ?)", [insertHospitalId, ward_id, bed_number]);
    let sql = "SELECT * FROM beds WHERE id = ?";
    const params = [result.insertId];
    if (insertHospitalId !== null) {
      sql += " AND hospital_id = ?";
      params.push(insertHospitalId);
    }
    const [rows] = await db.query(sql, params);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createBed:", err.message);
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "This bed number already exists in that ward" });
    res.status(500).json({ message: "Failed to create bed", error: err.message });
  }
};

exports.setBedStatus = async (req, res) => {
  try {
    const hid = hospitalId(req);
    const { status } = req.body;
    if (!["Available", "Cleaning", "Blocked"].includes(status)) {
      return res.status(400).json({ message: "status must be Available, Cleaning or Blocked (Occupied is set by admissions)" });
    }
    let sql = "SELECT * FROM beds WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Bed not found" });
    if (rows[0].status === "Occupied") {
      return res.status(400).json({ message: "This bed is occupied - discharge the patient first" });
    }
    let updateSql = "UPDATE beds SET status = ? WHERE id = ?";
    const updateParams = [status, req.params.id];
    if (hid !== null) {
      updateSql += " AND hospital_id = ?";
      updateParams.push(hid);
    }
    await db.query(updateSql, updateParams);
    let fetchSql = "SELECT * FROM beds WHERE id = ?";
    const fetchParams = [req.params.id];
    if (hid !== null) {
      fetchSql += " AND hospital_id = ?";
      fetchParams.push(hid);
    }
    const [updated] = await db.query(fetchSql, fetchParams);
    res.json(updated[0]);
  } catch (err) {
    console.error("setBedStatus:", err.message);
    res.status(500).json({ message: "Failed to update bed", error: err.message });
  }
};

exports.deleteBed = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "SELECT status FROM beds WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Bed not found" });
    if (rows[0].status === "Occupied") {
      return res.status(400).json({ message: "Cannot delete an occupied bed - discharge the patient first" });
    }
    let deleteSql = "DELETE FROM beds WHERE id = ?";
    const deleteParams = [req.params.id];
    if (hid !== null) {
      deleteSql += " AND hospital_id = ?";
      deleteParams.push(hid);
    }
    await db.query(deleteSql, deleteParams);
    res.json({ message: "Bed deleted" });
  } catch (err) {
    console.error("deleteBed:", err.message);
    res.status(500).json({ message: "Failed to delete bed", error: err.message });
  }
};
