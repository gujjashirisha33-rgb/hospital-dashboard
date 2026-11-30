const mysql = require("mysql2/promise");

async function testGetHospitalsAPI() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db"
  });

  try {
    // Get Super Admin (admin@medicare.com, user ID 1)
    const [users] = await conn.execute(
      "SELECT id FROM users WHERE email = 'admin@medicare.com'"
    );
    
    const userId = users[0].id;
    console.log(`Testing getHospitals for admin@medicare.com (user ID: ${userId})\n`);

    // Simulate the backend getHospitals query (CORRECTED)
    const [hospitals] = await conn.execute(
      `SELECT DISTINCT h.id, h.name, h.logo_url, h.theme_color
       FROM user_hospitals uh
       JOIN hospitals h ON h.id = uh.hospital_id
       WHERE uh.user_id = ? AND h.status <> 'Suspended'
       ORDER BY h.name ASC`,
      [userId]
    );

    console.log("=== API QUERY RESULT ===\n");
    console.log(`Total hospitals returned: ${hospitals.length}\n`);
    hospitals.forEach((h, i) => {
      console.log(`${i + 1}. ${h.name} (ID: ${h.id})`);
    });

    // Check if there are true duplicates
    const ids = hospitals.map(h => h.id);
    const hasDups = ids.length !== new Set(ids).size;
    console.log(`\nHas duplicates: ${hasDups ? "YES ❌" : "NO ✅"}`);

  } finally {
    await conn.end();
  }
}

testGetHospitalsAPI().catch(err => console.error("Error:", err.message));
