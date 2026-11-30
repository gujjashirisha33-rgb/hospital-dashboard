const mysql = require("mysql2/promise");

async function checkPasswords() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db"
  });

  try {
    const [rows] = await conn.execute(
      "SELECT id, email, role, hospital_id, password_hash FROM users WHERE email IN ('admin@kims.com', 'admin@medicare.com', 'admin@yashoda.com') ORDER BY id"
    );
    
    console.log("\n=== ADMIN USER PASSWORD HASHES ===\n");
    rows.forEach(row => {
      console.log(`Email: ${row.email}`);
      console.log(`  Role: ${row.role}`);
      console.log(`  Hospital ID: ${row.hospital_id}`);
      console.log(`  Password Hash: ${row.password_hash}`);
      console.log();
    });

    // Now test bcrypt verify for KIMS admin
    const bcrypt = require("bcryptjs");
    const kimsUser = rows.find(r => r.email === "admin@kims.com");
    
    if (kimsUser) {
      console.log("=== TESTING KIMS ADMIN PASSWORD ===\n");
      console.log("Testing password 'medicare123' against hash...");
      const isValid = await bcrypt.compare("medicare123", kimsUser.password_hash);
      console.log(`Result: ${isValid ? "✅ VALID" : "❌ INVALID"}`);
      console.log();
      
      if (!isValid) {
        console.log("Hash mismatch detected! The stored hash doesn't match 'medicare123'");
        console.log("\nGenerating correct hash now...");
        const correctHash = await bcrypt.hash("medicare123", 10);
        console.log(`Correct hash: ${correctHash}`);
        console.log("\nUpdating database...");
        await conn.execute(
          "UPDATE users SET password_hash = ? WHERE email = 'admin@kims.com'",
          [correctHash]
        );
        console.log("✅ Database updated with correct password hash!");
      }
    }
  } finally {
    await conn.end();
  }
}

checkPasswords().catch(err => console.error("Error:", err.message));
