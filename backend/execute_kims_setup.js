const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

async function executeSQL() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siri@1234",
    database: "hospital_db",
    multipleStatements: true
  });

  try {
    const sqlFile = path.join(__dirname, "database", "add_kims_hospital.sql");
    const sql = fs.readFileSync(sqlFile, "utf8");
    
    // Remove comments and split by semicolon
    const lines = sql
      .split("\n")
      .filter(line => !line.trim().startsWith("--"))
      .join("\n");
    
    const statements = lines
      .split(";")
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const statement of statements) {
      if (statement.length > 0) {
        console.log("Executing:", statement.substring(0, 80) + "...");
        try {
          const result = await connection.execute(statement);
          console.log("✓ Success");
        } catch (err) {
          console.error("✗ Error:", err.message);
        }
      }
    }
    
    console.log("\n✅ KIMS hospital setup completed successfully!\n");
    
    // Verification queries
    console.log("--- VERIFICATION ---\n");
    
    const [hospitals] = await connection.execute(
      "SELECT id, name, slug, status FROM hospitals ORDER BY id"
    );
    console.log("Hospitals:");
    console.table(hospitals);
    
    const [admins] = await connection.execute(
      "SELECT id, email, role, hospital_id, status FROM users WHERE role IN ('Admin', 'Super Admin') ORDER BY id"
    );
    console.log("\nAdmin Users:");
    console.table(admins);
    
    const [superAdminAccess] = await connection.execute(
      "SELECT u.id, u.email, COUNT(uh.hospital_id) as hospital_count FROM users u LEFT JOIN user_hospitals uh ON uh.user_id = u.id WHERE u.role = 'Super Admin' GROUP BY u.id"
    );
    console.log("\nSuper Admin Hospital Access:");
    console.table(superAdminAccess);
    
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    await connection.end();
  }
}

executeSQL();
