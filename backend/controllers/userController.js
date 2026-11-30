const bcrypt = require("bcryptjs");
const db = require("../config/db");

const SAFE_COLS = "id, hospital_id, name, email, phone, role, status, created_at";
const DEFAULT_PASSWORD = "medicare123";

// GET /api/users?search=&role=
exports.getUsers = async (req, res) => {
  try {
    const { search, role } = req.query;
    let sql = `SELECT ${SAFE_COLS} FROM users`;
    const where = [];
    const params = [];
    // Filter by current hospital context (works for all roles including Super Admin)
    if (req.user?.hospital_id) {
      where.push("hospital_id = ?");
      params.push(req.user.hospital_id);
    }
    if (search) {
      where.push("(name LIKE ? OR email LIKE ? OR phone LIKE ?)");
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (role && role !== "All") {
      where.push("role = ?");
      params.push(role);
    }
    if (where.length) sql += " WHERE " + where.join(" AND ");
    sql += " ORDER BY name ASC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getUsers:", err.message);
    res.status(500).json({ message: "Failed to fetch users", error: err.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ${SAFE_COLS} FROM users WHERE id = ? AND hospital_id = ?`,
      [req.params.id, req.user.hospital_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("getUserById:", err.message);
    res.status(500).json({ message: "Failed to fetch user", error: err.message });
  }
};

// POST /api/users - password optional; defaults to "medicare123"
exports.createUser = async (req, res) => {
  try {
    const { name, email, phone, role, status, password } = req.body;
    if (!name || !email) return res.status(400).json({ message: "name and email are required" });
    if (role === "Super Admin") return res.status(403).json({ message: "Super Admin accounts cannot be created here" });
    if (!req.user?.hospital_id) return res.status(400).json({ message: "Select a hospital before creating staff" });
    const hash = await bcrypt.hash(password || DEFAULT_PASSWORD, 10);
    const [result] = await db.query(
      "INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [req.user.hospital_id, name, email, phone || null, role || "Receptionist", status || "Active", hash]
    );
    await db.query(
      "INSERT INTO user_hospitals (user_id, hospital_id) VALUES (?, ?)",
      [result.insertId, req.user.hospital_id]
    );
    const [rows] = await db.query(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`, [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createUser:", err.message);
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "A user with this email already exists" });
    res.status(500).json({ message: "Failed to create user", error: err.message });
  }
};

// PUT /api/users/:id - include "password" in the body only when changing it
exports.updateUser = async (req, res) => {
  try {
    const { name, email, phone, role, status, password } = req.body;
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await db.query(
        `UPDATE users SET name = ?, email = ?, phone = ?, role = ?, status = ?, password_hash = ? WHERE id = ? AND hospital_id = ?`,
        [name, email, phone || null, role, status, hash, req.params.id, req.user.hospital_id]
      );
    } else {
      await db.query(
        `UPDATE users SET name = ?, email = ?, phone = ?, role = ?, status = ? WHERE id = ? AND hospital_id = ?`,
        [name, email, phone || null, role, status, req.params.id, req.user.hospital_id]
      );
    }
    const [rows] = await db.query(
      `SELECT ${SAFE_COLS} FROM users WHERE id = ? AND hospital_id = ?`,
      [req.params.id, req.user.hospital_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("updateUser:", err.message);
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "A user with this email already exists" });
    res.status(500).json({ message: "Failed to update user", error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    // Don't let an admin delete their own account while logged into it
    if (req.user && Number(req.params.id) === Number(req.user.id)) {
      return res.status(400).json({ message: "You cannot delete the account you are logged in with" });
    }
    const [result] = await db.query(
      `DELETE FROM users WHERE id = ? AND hospital_id = ?`,
      [req.params.id, req.user.hospital_id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error("deleteUser:", err.message);
    res.status(500).json({ message: "Failed to delete user", error: err.message });
  }
};
