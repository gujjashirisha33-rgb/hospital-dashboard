const db = require("../config/db");

const querySettings = async (hospitalId) => {
  try {
    const [rows] = await db.query(
      "SELECT setting_key, setting_value FROM app_settings WHERE hospital_id = ? OR hospital_id IS NULL",
      [hospitalId]
    );
    const settings = {};
    rows.forEach((r) => { settings[r.setting_key] = r.setting_value; });
    return settings;
  } catch (err) {
    const [rows] = await db.query("SELECT setting_key, setting_value FROM app_settings");
    const settings = {};
    rows.forEach((r) => { settings[r.setting_key] = r.setting_value; });
    return settings;
  }
};

// GET /api/settings -> { hospital_name: "...", currency_symbol: "₹", ... }
exports.getSettings = async (req, res) => {
  try {
    const settings = await querySettings(req.user?.hospital_id ?? null);
    res.json(settings);
  } catch (err) {
    console.error("getSettings:", err.message);
    res.status(500).json({ message: "Failed to fetch settings", error: err.message });
  }
};

// PUT /api/settings  { hospital_name: "...", ... } -> upserts each key
exports.updateSettings = async (req, res) => {
  try {
    const entries = Object.entries(req.body || {});
    if (entries.length === 0) return res.status(400).json({ message: "No settings provided" });
    const hospitalId = req.user?.hospital_id ?? null;

    for (const [key, value] of entries) {
      try {
        await db.query(
          `INSERT INTO app_settings (hospital_id, setting_key, setting_value) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [hospitalId, key, String(value)]
        );
      } catch (err) {
        await db.query(
          `INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [key, String(value)]
        );
      }
    }

    const settings = await querySettings(hospitalId);
    res.json(settings);
  } catch (err) {
    console.error("updateSettings:", err.message);
    res.status(500).json({ message: "Failed to update settings", error: err.message });
  }
};
