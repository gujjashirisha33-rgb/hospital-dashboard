const bcrypt = require("bcryptjs");
const db = require("../config/db");
const { signToken } = require("../middleware/auth");

// POST /api/auth/login  { email, password }
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    let user = null;
    try {
      const [rows] = await db.query(
        `SELECT u.*, h.name AS hospital_name, h.logo_url, h.theme_color
         FROM users u
         LEFT JOIN hospitals h ON h.id = (CASE WHEN u.role = 'Super Admin' THEN 1 ELSE u.hospital_id END)
         WHERE u.email = ?`,
        [email]
      );
      user = rows[0];
    } catch (err) {
      const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
      user = rows[0];
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.status !== "Active") {
      return res.status(403).json({ message: "This account is inactive - contact an Admin" });
    }
    const ok = await bcrypt.compare(password, user.password_hash || "");
    if (!ok) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken({
      ...user,
      hospital_id: user.role === "Super Admin" ? 1 : (user.hospital_id ?? null),
      hospital_name: user.hospital_name || null,
      logo_url: user.logo_url || null,
      theme_color: user.theme_color || null,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        hospital_id: user.role === "Super Admin" ? 1 : (user.hospital_id ?? null),
        hospital: {
          id: user.role === "Super Admin" ? 1 : (user.hospital_id ?? null),
          name: user.hospital_name || "MediCare",
          logo_url: user.logo_url || null,
          theme_color: user.theme_color || null,
        },
      },
    });
  } catch (err) {
    console.error("login:", err.message);
    res.status(500).json({ message: "Login failed", error: err.message });
  }
};

// GET /api/auth/me - who am I (used on app load to restore the session)
exports.me = async (req, res) => {
  res.json({ user: req.user });
};

exports.getHospitals = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT DISTINCT h.id, h.name, h.logo_url, h.theme_color
       FROM user_hospitals uh
       JOIN hospitals h ON h.id = uh.hospital_id
       WHERE uh.user_id = ? AND h.status <> 'Suspended'
       ORDER BY h.name ASC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error("getHospitals:", err.message);
    res.status(500).json({ message: "Failed to fetch hospital access", error: err.message });
  }
};

exports.switchHospital = async (req, res) => {
  try {
    if (req.user?.role !== "Super Admin") {
      return res.status(403).json({ message: "Only Super Admin can switch hospitals" });
    }
    const hospitalId = Number(req.body?.hospital_id);
    if (!Number.isInteger(hospitalId) || hospitalId < 1) {
      return res.status(400).json({ message: "A valid hospital_id is required" });
    }

    const [rows] = await db.query(
      `SELECT u.*, h.name AS hospital_name, h.logo_url, h.theme_color
       FROM users u
       JOIN hospitals h ON h.id = ?
       LEFT JOIN user_hospitals uh ON uh.user_id = u.id AND uh.hospital_id = h.id
       WHERE u.id = ? AND u.status = 'Active' AND h.status <> 'Suspended'
         AND (uh.user_id IS NOT NULL OR u.role = 'Super Admin')`,
      [hospitalId, req.user.id]
    );
    const user = rows[0];
    if (!user) return res.status(403).json({ message: "You are not assigned to this hospital" });

    const token = signToken({ ...user, hospital_id: hospitalId, hospital_name: user.hospital_name || null });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        hospital_id: hospitalId,
        hospital: {
          id: hospitalId,
          name: user.hospital_name || "Hospital",
          logo_url: user.logo_url || null,
          theme_color: user.theme_color || null,
        },
      },
    });
  } catch (err) {
    console.error("switchHospital:", err.message);
    res.status(500).json({ message: "Failed to switch hospital", error: err.message });
  }
};
