const mysql = require("mysql2/promise");

async function updateKIMSPassword() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db"
  });

  try {
    const newHash = "$2a$10$GKijkSkuILX/TbvdH4TOS.JD/mPFXyQoO2DURqFEWo74GwxIRXRQK";
    
    console.log("Updating KIMS admin password...\n");
    
    await conn.execute(
      "UPDATE users SET password_hash = ? WHERE email = 'admin@kims.com'",
      [newHash]
    );
    
    console.log("✅ Password updated successfully!\n");
    
    // Verify the update
    const [rows] = await conn.execute(
      "SELECT id, email, role, hospital_id, password_hash FROM users WHERE email = 'admin@kims.com'"
    );
    
    console.log("=== KIMS ADMIN USER ===");
    console.log(`Email: ${rows[0].email}`);
    console.log(`Role: ${rows[0].role}`);
    console.log(`Hospital ID: ${rows[0].hospital_id}`);
    console.log(`Password Hash: ${rows[0].password_hash}`);
    console.log();
    
    // Test the password
    const bcrypt = require("bcryptjs");
    const isValid = await bcrypt.compare("kims123", rows[0].password_hash);
    console.log(`Password Test: ${isValid ? "✅ VALID" : "❌ INVALID"}`);
    console.log();
    console.log("You can now login with:");
    console.log("  Email: admin@kims.com");
    console.log("  Password: kims123");
    
  } finally {
    await conn.end();
  }
}

updateKIMSPassword().catch(err => console.error("Error:", err.message));
