const db = require('./config/db');

async function cleanOperations() {
  try {
    console.log('🧹 Cleaning operation data...\n');
    
    for (const hid of [3, 4]) {
      await db.query('DELETE FROM prescriptions WHERE hospital_id = ?', [hid]);
      await db.query('DELETE FROM invoices WHERE hospital_id = ?', [hid]);
      await db.query('DELETE FROM diagnostic_tests WHERE hospital_id = ?', [hid]);
      await db.query('DELETE FROM medicines WHERE hospital_id = ?', [hid]);
    }
    
    console.log('✅ Operation data cleaned\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

cleanOperations();
