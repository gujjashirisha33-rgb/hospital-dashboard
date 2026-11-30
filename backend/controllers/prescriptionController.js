const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

const BASE_SELECT = `
  SELECT pr.*,
         CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
         CONCAT(d.first_name, ' ', d.last_name) AS doctor_name,
         m.name AS medicine_name,
         m.stock_quantity AS medicine_stock
  FROM prescriptions pr
  JOIN patients p ON p.id = pr.patient_id
  LEFT JOIN doctors d ON d.id = pr.doctor_id
  LEFT JOIN medicines m ON m.id = pr.medicine_id
`;

// GET /api/prescriptions?status=
exports.getPrescriptions = async (req, res) => {
  try {
    const { status } = req.query;
    const hid = hospitalId(req);
    let sql = BASE_SELECT;
    const params = [];
    const where = [];
    if (hid !== null) {
      where.push("pr.hospital_id = ?");
      params.push(hid);
    }
    if (status && status !== "All") {
      where.push("pr.status = ?");
      params.push(status);
    }
    if (where.length) sql += " WHERE " + where.join(" AND ");
    sql += " ORDER BY pr.prescribed_date DESC, pr.id DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getPrescriptions:", err.message);
    res.status(500).json({ message: "Failed to fetch prescriptions", error: err.message });
  }
};

exports.getPrescriptionById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = BASE_SELECT + " WHERE pr.id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND pr.hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Prescription not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getPrescriptionById:", err.message);
    res.status(500).json({ message: "Failed to fetch prescription", error: err.message });
  }
};

exports.createPrescription = async (req, res) => {
  try {
    const { patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status } = req.body;
    if (!patient_id || !prescribed_date) {
      return res.status(400).json({ message: "patient_id and prescribed_date are required" });
    }
    const [result] = await db.query(
      `INSERT INTO prescriptions (patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [patient_id, doctor_id || null, medicine_id || null, dosage || null, frequency || null,
       duration_days ? Number(duration_days) : null, Number(quantity) || 1,
       instructions || null, prescribed_date, status || "Active"]
    );
    const [rows] = await db.query(BASE_SELECT + " WHERE pr.id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createPrescription:", err.message);
    res.status(500).json({ message: "Failed to create prescription", error: err.message });
  }
};

exports.updatePrescription = async (req, res) => {
  try {
    const { patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status } = req.body;
    const [result] = await db.query(
      `UPDATE prescriptions
       SET patient_id = ?, doctor_id = ?, medicine_id = ?, dosage = ?, frequency = ?, duration_days = ?, quantity = ?, instructions = ?, prescribed_date = ?, status = ?
       WHERE id = ?`,
      [patient_id, doctor_id || null, medicine_id || null, dosage || null, frequency || null,
       duration_days ? Number(duration_days) : null, Number(quantity) || 1,
       instructions || null, prescribed_date, status, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Prescription not found" });
    const [rows] = await db.query(BASE_SELECT + " WHERE pr.id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    console.error("updatePrescription:", err.message);
    res.status(500).json({ message: "Failed to update prescription", error: err.message });
  }
};

// PATCH /api/prescriptions/:id/dispense
// The pharmacy integration: dispensing marks the prescription Dispensed AND
// subtracts its quantity from the linked medicine's stock - in one transaction,
// so we never end up with one done and the other not.
exports.dispensePrescription = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT * FROM prescriptions WHERE id = ? FOR UPDATE", [req.params.id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Prescription not found" });
    }
    const pr = rows[0];
    if (pr.status !== "Active") {
      await conn.rollback();
      return res.status(400).json({ message: `Only Active prescriptions can be dispensed (this one is ${pr.status})` });
    }

    if (pr.medicine_id) {
      const [meds] = await conn.query("SELECT * FROM medicines WHERE id = ? FOR UPDATE", [pr.medicine_id]);
      if (meds.length === 0) {
        await conn.rollback();
        return res.status(400).json({ message: "Linked medicine no longer exists" });
      }
      if (meds[0].stock_quantity < pr.quantity) {
        await conn.rollback();
        return res.status(400).json({
          message: `Not enough stock: need ${pr.quantity}, only ${meds[0].stock_quantity} left of ${meds[0].name}`,
        });
      }
      await conn.query("UPDATE medicines SET stock_quantity = stock_quantity - ? WHERE id = ?", [pr.quantity, pr.medicine_id]);
    }

    await conn.query("UPDATE prescriptions SET status = 'Dispensed' WHERE id = ?", [req.params.id]);
    await conn.commit();

    const [updated] = await db.query(BASE_SELECT + " WHERE pr.id = ?", [req.params.id]);
    res.json(updated[0]);
  } catch (err) {
    await conn.rollback();
    console.error("dispensePrescription:", err.message);
    res.status(500).json({ message: "Failed to dispense prescription", error: err.message });
  } finally {
    conn.release();
  }
};

exports.deletePrescription = async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM prescriptions WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Prescription not found" });
    res.json({ message: "Prescription deleted" });
  } catch (err) {
    console.error("deletePrescription:", err.message);
    res.status(500).json({ message: "Failed to delete prescription", error: err.message });
  }
};
