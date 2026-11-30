const db = require("../config/db");

const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

// GET /api/schedules?doctor_id=
exports.getSchedules = async (req, res) => {
  try {
    const { doctor_id } = req.query;
    let sql = `
      SELECT s.*, CONCAT(d.first_name, ' ', d.last_name) AS doctor_name
      FROM doctor_schedules s
      JOIN doctors d ON d.id = s.doctor_id
    `;
    const params = [];
    if (doctor_id) {
      sql += " WHERE s.doctor_id = ?";
      params.push(doctor_id);
    }
    sql += " ORDER BY s.doctor_id, s.day_of_week, s.start_time";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("getSchedules:", err.message);
    res.status(500).json({ message: "Failed to fetch schedules", error: err.message });
  }
};

// POST /api/schedules  { doctor_id, day_of_week, start_time, end_time, slot_minutes }
exports.createSchedule = async (req, res) => {
  try {
    const { doctor_id, day_of_week, start_time, end_time, slot_minutes } = req.body;
    if (doctor_id == null || day_of_week == null || !start_time || !end_time) {
      return res.status(400).json({ message: "doctor_id, day_of_week, start_time and end_time are required" });
    }
    if (String(start_time) >= String(end_time)) {
      return res.status(400).json({ message: "start_time must be before end_time" });
    }
    const [result] = await db.query(
      `INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes)
       VALUES (?, ?, ?, ?, ?)`,
      [doctor_id, Number(day_of_week), start_time, end_time, Number(slot_minutes) || 30]
    );
    const [rows] = await db.query("SELECT * FROM doctor_schedules WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("createSchedule:", err.message);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "That doctor already has a shift starting at this time on this day" });
    }
    res.status(500).json({ message: "Failed to create schedule", error: err.message });
  }
};

exports.deleteSchedule = async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM doctor_schedules WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Schedule not found" });
    res.json({ message: "Schedule deleted" });
  } catch (err) {
    console.error("deleteSchedule:", err.message);
    res.status(500).json({ message: "Failed to delete schedule", error: err.message });
  }
};

/* -----------------------------------------------------------------------
   GET /api/schedules/slots?doctor_id=&date=YYYY-MM-DD[&exclude=APPT_ID]
   The slot engine: working hours minus existing bookings = offerable slots.
   `exclude` lets the edit form keep an appointment's own slot selectable.
------------------------------------------------------------------------*/
exports.getSlots = async (req, res) => {
  try {
    const { doctor_id, date, exclude } = req.query;
    if (!doctor_id || !date) {
      return res.status(400).json({ message: "doctor_id and date are required" });
    }

    // Which weekday is this date? (parse as UTC noon to dodge timezone edges)
    const dayOfWeek = new Date(date + "T12:00:00Z").getUTCDay();

    const [shifts] = await db.query(
      "SELECT * FROM doctor_schedules WHERE doctor_id = ? AND day_of_week = ? ORDER BY start_time",
      [doctor_id, dayOfWeek]
    );

    // Existing non-cancelled bookings for that doctor & date
    let bookedSql = `
      SELECT TIME_FORMAT(appointment_time, '%H:%i') AS t
      FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND status <> 'Cancelled'
    `;
    const params = [doctor_id, date];
    if (exclude) {
      bookedSql += " AND id <> ?";
      params.push(exclude);
    }
    const [bookedRows] = await db.query(bookedSql, params);
    const booked = new Set(bookedRows.map((r) => r.t));

    if (shifts.length === 0) {
      // No working hours defined for this weekday
      return res.json({
        hasSchedule: false,
        dayName: DAY_NAMES[dayOfWeek],
        slots: [],
        booked: [...booked],
      });
    }

    // Generate slots from each shift
    const slots = [];
    for (const shift of shifts) {
      const [sh, sm] = String(shift.start_time).slice(0, 5).split(":").map(Number);
      const [eh, em] = String(shift.end_time).slice(0, 5).split(":").map(Number);
      const step = shift.slot_minutes || 30;
      let mins = sh * 60 + sm;
      const end = eh * 60 + em;
      while (mins + step <= end) {
        const hh = String(Math.floor(mins / 60)).padStart(2, "0");
        const mm = String(mins % 60).padStart(2, "0");
        const t = `${hh}:${mm}`;
        slots.push({ time: t, available: !booked.has(t) });
        mins += step;
      }
    }
    res.json({ hasSchedule: true, dayName: DAY_NAMES[dayOfWeek], slots, booked: [...booked] });
  } catch (err) {
    console.error("getSlots:", err.message);
    res.status(500).json({ message: "Failed to compute slots", error: err.message });
  }
};
