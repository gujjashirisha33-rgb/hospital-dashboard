const db = require("../config/db");

const hospitalId = (req) => req.user?.hospital_id ?? null;

// A medicine is "low stock" when quantity < 10 - the frontend shows a red badge for these.
const LOW_STOCK_THRESHOLD = 10;

// GET /api/medicines?search=&low_stock=true
exports.getMedicines = async (req, res) => {
  try {
    const { search, low_stock } = req.query;
    const hid = hospitalId(req);
    let sql = "SELECT * FROM medicines";
    const where = [];
    const params = [];
    if (hid !== null) {
      where.push("hospital_id = ?");
      params.push(hid);
    }
    if (search) {
      where.push("(name LIKE ? OR category LIKE ? OR manufacturer LIKE ?)");
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (low_stock === "true") {
      where.push("stock_quantity < ?");
      params.push(LOW_STOCK_THRESHOLD);
    }
    if (where.length) sql += " WHERE " + where.join(" AND ");
    sql += " ORDER BY name ASC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getMedicines:", err.message);
    res.status(500).json({ message: "Failed to fetch medicines", error: err.message });
  }
};

exports.getMedicineById = async (req, res) => {
  try {
    const hid = hospitalId(req);
    let sql = "SELECT * FROM medicines WHERE id = ?";
    const params = [req.params.id];
    if (hid !== null) {
      sql += " AND hospital_id = ?";
      params.push(hid);
    }
    const [rows] = await db.query(sql, params);
    if (rows.length === 0) return res.status(404).json({ message: "Medicine not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getMedicineById:", err.message);
    res.status(500).json({ message: "Failed to fetch medicine", error: err.message });
  }
};

exports.createMedicine = async (req, res) => {
  try {
    const { name, category, manufacturer, batch_no, expiry_date, stock_quantity, unit_price } = req.body;
    if (!name) return res.status(400).json({ message: "name is required" });
    const [result] = await db.query(
      `INSERT INTO medicines (name, category, manufacturer, batch_no, expiry_date, stock_quantity, unit_price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, category || null, manufacturer || null, batch_no || null, expiry_date || null,
       Number(stock_quantity) || 0, Number(unit_price) || 0]
    );
    const [rows] = await db.query("SELECT * FROM medicines WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createMedicine:", err.message);
    res.status(500).json({ message: "Failed to create medicine", error: err.message });
  }
};

exports.updateMedicine = async (req, res) => {
  try {
    const { name, category, manufacturer, batch_no, expiry_date, stock_quantity, unit_price } = req.body;
    const [result] = await db.query(
      `UPDATE medicines
       SET name = ?, category = ?, manufacturer = ?, batch_no = ?, expiry_date = ?, stock_quantity = ?, unit_price = ?
       WHERE id = ?`,
      [name, category || null, manufacturer || null, batch_no || null, expiry_date || null,
       Number(stock_quantity) || 0, Number(unit_price) || 0, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Medicine not found" });
    const [rows] = await db.query("SELECT * FROM medicines WHERE id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    console.error("updateMedicine:", err.message);
    res.status(500).json({ message: "Failed to update medicine", error: err.message });
  }
};

// PATCH /api/medicines/:id/stock  { "change": -5 }  -> dispense 5 units (or +N to restock)
exports.adjustStock = async (req, res) => {
  try {
    const change = Number(req.body.change);
    if (!change || Number.isNaN(change)) {
      return res.status(400).json({ message: "change must be a non-zero number, e.g. { \"change\": -5 }" });
    }
    // GREATEST(0, ...) prevents stock ever going negative
    const [result] = await db.query(
      "UPDATE medicines SET stock_quantity = GREATEST(0, stock_quantity + ?) WHERE id = ?",
      [change, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Medicine not found" });
    const [rows] = await db.query("SELECT * FROM medicines WHERE id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    console.error("adjustStock:", err.message);
    res.status(500).json({ message: "Failed to adjust stock", error: err.message });
  }
};

exports.deleteMedicine = async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM medicines WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Medicine not found" });
    res.json({ message: "Medicine deleted" });
  } catch (err) {
    console.error("deleteMedicine:", err.message);
    res.status(500).json({ message: "Failed to delete medicine", error: err.message });
  }
};
