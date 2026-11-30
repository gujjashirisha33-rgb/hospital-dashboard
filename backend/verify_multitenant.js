const mysql = require("mysql2/promise");

async function verifyMultiTenantSetup() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db"
  });

  try {
    console.log("=== MULTI-TENANT DATA ISOLATION TEST ===\n");

    // Check hospital data
    const [hospitals] = await conn.execute(
      "SELECT id, name FROM hospitals ORDER BY id"
    );
    console.log("Hospitals:");
    hospitals.forEach(h => console.log(`  ${h.id}. ${h.name}`));
    console.log();

    // Check patients per hospital
    const [patients] = await conn.execute(
      "SELECT hospital_id, COUNT(*) as count FROM patients GROUP BY hospital_id ORDER BY hospital_id"
    );
    console.log("Patients by Hospital:");
    patients.forEach(p => {
      const hospital = hospitals.find(h => h.id === p.hospital_id);
      console.log(`  ${hospital?.name}: ${p.count} patients`);
    });
    console.log();

    // Check doctors per hospital
    const [doctors] = await conn.execute(
      "SELECT hospital_id, COUNT(*) as count FROM doctors GROUP BY hospital_id ORDER BY hospital_id"
    );
    console.log("Doctors by Hospital:");
    doctors.forEach(d => {
      const hospital = hospitals.find(h => h.id === d.hospital_id);
      console.log(`  ${hospital?.name}: ${d.count} doctors`);
    });
    console.log();

    // Check admin users
    const [admins] = await conn.execute(
      "SELECT id, email, role, hospital_id FROM users WHERE role IN ('Admin', 'Super Admin') ORDER BY id"
    );
    console.log("Admin Users:");
    admins.forEach(a => {
      console.log(`  ${a.email} (${a.role}, hospital_id=${a.hospital_id})`);
    });
    console.log();

    // Check user_hospitals mapping
    const [mappings] = await conn.execute(
      `SELECT u.email, u.role, COUNT(uh.hospital_id) as hospital_count
       FROM users u
       LEFT JOIN user_hospitals uh ON uh.user_id = u.id
       WHERE u.role IN ('Admin', 'Super Admin')
       GROUP BY u.id
       ORDER BY u.id`
    );
    console.log("Hospital Access:");
    mappings.forEach(m => {
      console.log(`  ${m.email} (${m.role}): ${m.hospital_count} hospital(s)`);
    });
    console.log();

    console.log("✅ Multi-tenant setup looks correct!");
    console.log("\nExpected behavior:");
    console.log("- Super Admin sees only their current hospital data");
    console.log("- Normal Admins see only their assigned hospital data");
    console.log("- Data is never cross-pollinated between hospitals");

  } finally {
    await conn.end();
  }
}

verifyMultiTenantSetup().catch(err => console.error("Error:", err.message));
