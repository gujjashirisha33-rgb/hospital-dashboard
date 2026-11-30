const mysql = require("mysql2/promise");

async function checkAndFixDuplicates() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db"
  });

  try {
    // Get Super Admin user ID
    const [superAdminRows] = await conn.execute(
      "SELECT id, email FROM users WHERE role = 'Super Admin'"
    );

    console.log("=== SUPER ADMIN USERS ===\n");
    superAdminRows.forEach(row => {
      console.log(`ID: ${row.id}, Email: ${row.email}`);
    });
    console.log();

    // Check user_hospitals table
    const [userHospitals] = await conn.execute(
      "SELECT uh.user_id, uh.hospital_id, h.name FROM user_hospitals uh JOIN hospitals h ON h.id = uh.hospital_id WHERE uh.user_id IN (SELECT id FROM users WHERE role = 'Super Admin') ORDER BY uh.user_id, uh.hospital_id"
    );

    console.log("=== CURRENT USER_HOSPITALS ENTRIES FOR SUPER ADMIN ===\n");
    console.log(`Total entries: ${userHospitals.length}\n`);
    userHospitals.forEach(row => {
      console.log(`User ID ${row.user_id} → Hospital ID ${row.hospital_id} (${row.name})`);
    });
    console.log();

    // Check for duplicates
    const duplicates = {};
    userHospitals.forEach(row => {
      const key = `${row.user_id}-${row.hospital_id}`;
      duplicates[key] = (duplicates[key] || 0) + 1;
    });

    const hasDuplicates = Object.values(duplicates).some(count => count > 1);
    
    if (hasDuplicates) {
      console.log("❌ DUPLICATES DETECTED!\n");
      Object.entries(duplicates).forEach(([key, count]) => {
        if (count > 1) {
          const [userId, hospitalId] = key.split('-');
          console.log(`User ${userId} → Hospital ${hospitalId}: ${count} times`);
        }
      });
      
      console.log("\nCleaning up duplicates...\n");
      
      // Remove all duplicates and re-insert unique entries
      for (const superAdmin of superAdminRows) {
        await conn.execute(
          "DELETE FROM user_hospitals WHERE user_id = ?",
          [superAdmin.id]
        );
        console.log(`Deleted all user_hospitals entries for user ${superAdmin.id}`);
      }

      // Re-insert unique entries (one per Super Admin per hospital)
      const [hospitals] = await conn.execute(
        "SELECT id FROM hospitals"
      );

      for (const superAdmin of superAdminRows) {
        for (const hospital of hospitals) {
          await conn.execute(
            "INSERT INTO user_hospitals (user_id, hospital_id) VALUES (?, ?)",
            [superAdmin.id, hospital.id]
          );
        }
      }

      console.log(`\n✅ Re-inserted unique entries\n`);

      // Verify the fix
      const [fixedHospitals] = await conn.execute(
        "SELECT uh.user_id, uh.hospital_id, h.name FROM user_hospitals uh JOIN hospitals h ON h.id = uh.hospital_id WHERE uh.user_id IN (SELECT id FROM users WHERE role = 'Super Admin') ORDER BY uh.user_id, uh.hospital_id"
      );

      console.log("=== AFTER FIX ===\n");
      fixedHospitals.forEach(row => {
        console.log(`User ID ${row.user_id} → Hospital ID ${row.hospital_id} (${row.name})`);
      });

    } else {
      console.log("✅ No duplicates found!");
    }
    
  } finally {
    await conn.end();
  }
}

checkAndFixDuplicates().catch(err => console.error("Error:", err.message));
