const db = require('./config/db');

async function cleanKIMS() {
  try {
    console.log('🧹 Cleaning KIMS Hospital data...\n');
    
    const kimsId = 4;
    
    // Delete in order of dependencies
    await db.query('DELETE FROM beds WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM wards WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM admissions WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM prescriptions WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM appointments WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM diagnostic_tests WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM invoices WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM medicines WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM doctors WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM patients WHERE hospital_id = ?', [kimsId]);
    await db.query('DELETE FROM departments WHERE hospital_id = ?', [kimsId]);
    
    console.log('✅ KIMS Hospital data cleaned\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error cleaning KIMS:', error.message);
    process.exit(1);
  }
}

cleanKIMS();
