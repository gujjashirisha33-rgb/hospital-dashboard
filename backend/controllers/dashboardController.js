const db = require("../config/db");

exports.getSummary = async (req, res) => {
  try {
    const hid = req.user?.hospital_id ?? null;
    
    const [[{ total_patients }]] = await db.query(
      `SELECT COUNT(*) AS total_patients FROM patients ${hid !== null ? 'WHERE hospital_id = ?' : ''}`,
      hid !== null ? [hid] : []
    );
    const [[{ total_doctors }]] = await db.query(
      `SELECT COUNT(*) AS total_doctors FROM doctors ${hid !== null ? 'WHERE hospital_id = ?' : ''}`,
      hid !== null ? [hid] : []
    );
    const [[{ total_departments }]] = await db.query(
      `SELECT COUNT(*) AS total_departments FROM departments ${hid !== null ? 'WHERE hospital_id = ?' : ''}`,
      hid !== null ? [hid] : []
    );
    const [[{ today_appointments }]] = await db.query(
      `SELECT COUNT(*) AS today_appointments FROM appointments ${hid !== null ? 'WHERE appointment_date = CURDATE() AND hospital_id = ?' : 'WHERE appointment_date = CURDATE()'}`,
      hid !== null ? [hid] : []
    );

    const [perDayRows] = await db.query(`
      SELECT DATE_FORMAT(appointment_date, '%Y-%m-%d') AS day, COUNT(*) AS count
      FROM appointments
      WHERE appointment_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND CURDATE()
      ${hid !== null ? 'AND hospital_id = ?' : ''}
      GROUP BY appointment_date
      ORDER BY appointment_date ASC
    `, hid !== null ? [hid] : []);
    
    const appointmentsPerDay = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const found = perDayRows.find((r) => r.day === key);
      appointmentsPerDay.push({
        date: key,
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        count: found ? Number(found.count) : 0,
      });
    }

    const [patientsByGender] = await db.query(`
      SELECT gender AS name, COUNT(*) AS value FROM patients ${hid !== null ? 'WHERE hospital_id = ?' : ''} GROUP BY gender
    `, hid !== null ? [hid] : []);

    const [appointmentsByStatus] = await db.query(`
      SELECT status AS name, COUNT(*) AS value FROM appointments ${hid !== null ? 'WHERE hospital_id = ?' : ''} GROUP BY status
    `, hid !== null ? [hid] : []);

    const [departmentOverview] = await db.query(`
      SELECT dep.id, dep.name,
             COUNT(DISTINCT d.id) AS doctor_count,
             COUNT(DISTINCT a.patient_id) AS patient_count
      FROM departments dep
      LEFT JOIN doctors d ON d.department_id = dep.id ${hid !== null ? 'AND d.hospital_id = ?' : ''}
      LEFT JOIN appointments a ON a.doctor_id = d.id ${hid !== null ? 'AND a.hospital_id = ?' : ''}
      ${hid !== null ? 'WHERE dep.hospital_id = ?' : ''}
      GROUP BY dep.id
      ORDER BY dep.name ASC
    `, hid !== null ? [hid, hid, hid] : []);

    const [recentAppointments] = await db.query(`
      SELECT a.id, a.appointment_date, a.appointment_time, a.status,
             CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
             CONCAT(d.first_name, ' ', d.last_name) AS doctor_name,
             dep.name AS department_name
      FROM appointments a
      JOIN patients p ON p.id = a.patient_id
      JOIN doctors d ON d.id = a.doctor_id
      LEFT JOIN departments dep ON dep.id = d.department_id
      ${hid !== null ? 'WHERE a.hospital_id = ?' : ''}
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 5
    `, hid !== null ? [hid] : []);

    res.json({
      totals: {
        patients: Number(total_patients),
        doctors: Number(total_doctors),
        departments: Number(total_departments),
        todayAppointments: Number(today_appointments),
      },
      appointmentsPerDay,
      patientsByGender,
      appointmentsByStatus,
      departmentOverview,
      recentAppointments,
    });
  } catch (err) {
    console.error("getSummary:", err.message);
    res.status(500).json({ message: "Failed to fetch dashboard summary", error: err.message });
  }
};
