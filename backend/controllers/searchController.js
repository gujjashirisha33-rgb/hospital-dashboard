const db = require("../config/db");

// GET /api/search?q=... - one box that searches patients, doctors and medicines
exports.globalSearch = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (q.length < 2) return res.json({ patients: [], doctors: [], medicines: [] });
    const like = `%${q}%`;

    const [patients] = await db.query(
      `SELECT id, first_name, last_name, phone FROM patients
       WHERE first_name LIKE ? OR last_name LIKE ? OR phone LIKE ? OR email LIKE ?
       ORDER BY first_name LIMIT 5`,
      [like, like, like, like]
    );
    const [doctors] = await db.query(
      `SELECT id, first_name, last_name, specialization FROM doctors
       WHERE first_name LIKE ? OR last_name LIKE ? OR specialization LIKE ?
       ORDER BY first_name LIMIT 5`,
      [like, like, like]
    );
    const [medicines] = await db.query(
      `SELECT id, name, stock_quantity FROM medicines
       WHERE name LIKE ? OR category LIKE ? OR manufacturer LIKE ?
       ORDER BY name LIMIT 5`,
      [like, like, like]
    );
    res.json({ patients, doctors, medicines });
  } catch (err) {
    console.error("globalSearch:", err.message);
    res.status(500).json({ message: "Search failed", error: err.message });
  }
};
