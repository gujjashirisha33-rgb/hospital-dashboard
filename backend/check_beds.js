const mysql = require("mysql2/promise");

async function checkYashodaBeds() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db"
  });

  try {
    console.log("=== YASHODA HOSPITAL BED DATA ===\n");
    
    // Get Yashoda Hospital ID
    const [hospitals] = await conn.execute(
      "SELECT id FROM hospitals WHERE slug = 'yashoda-hospital'"
    );
    const yashodaId = hospitals[0]?.id;
    console.log(`Yashoda Hospital ID: ${yashodaId}\n`);

    // Check wards
    const [wards] = await conn.execute(
      "SELECT id, name, ward_type FROM wards WHERE hospital_id = ? ORDER BY name",
      [yashodaId]
    );
    console.log(`Wards (${wards.length}):`);
    wards.forEach(w => console.log(`  ${w.id}. ${w.name} (${w.ward_type})`));
    console.log();

    // Check beds
    const [beds] = await conn.execute(
      "SELECT b.id, b.bed_number, w.name as ward_name, b.status FROM beds b JOIN wards w ON w.id = b.ward_id WHERE b.hospital_id = ? ORDER BY w.name, b.bed_number",
      [yashodaId]
    );
    console.log(`Beds (${beds.length}):`);
    if (beds.length === 0) {
      console.log("  No beds found");
    } else {
      beds.forEach(b => console.log(`  ${b.bed_number} in ${b.ward_name} (${b.status})`));
    }
    console.log();

    // Check if there are any constraint issues
    console.log("Attempting to create a test bed...");
    if (wards.length > 0) {
      const wardId = wards[0].id;
      try {
        const [result] = await conn.execute(
          "INSERT INTO beds (hospital_id, ward_id, bed_number) VALUES (?, ?, ?)",
          [yashodaId, wardId, "TEST-001"]
        );
        console.log(`✅ Bed inserted successfully (ID: ${result.insertId})`);
        
        // Clean up test bed
        await conn.execute("DELETE FROM beds WHERE bed_number = 'TEST-001'");
        console.log("✅ Test bed removed");
      } catch (err) {
        console.log(`❌ Error creating bed: ${err.message}`);
      }
    }

  } finally {
    await conn.end();
  }
}

checkYashodaBeds().catch(err => console.error("Error:", err.message));
