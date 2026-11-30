const db = require('./config/db');

async function checkHospitalData() {
  try {
    console.log('=== HOSPITAL DATA DISTRIBUTION ===\n');
    
    // Get all hospitals
    const [hospitals] = await db.query('SELECT id, name FROM hospitals WHERE status = "Active"');
    
    for (const hospital of hospitals) {
      console.log(`\n📍 ${hospital.name} (ID: ${hospital.id})`);
      console.log('─'.repeat(50));
      
      // Patients
      const [patients] = await db.query('SELECT COUNT(*) as count FROM patients WHERE hospital_id = ?', [hospital.id]);
      console.log(`  Patients: ${patients[0].count}`);
      
      // Doctors
      const [doctors] = await db.query('SELECT COUNT(*) as count FROM doctors WHERE hospital_id = ?', [hospital.id]);
      console.log(`  Doctors: ${doctors[0].count}`);
      
      // Departments
      const [departments] = await db.query('SELECT COUNT(*) as count FROM departments WHERE hospital_id = ?', [hospital.id]);
      console.log(`  Departments: ${departments[0].count}`);
      
      // Appointments
      const [appointments] = await db.query('SELECT COUNT(*) as count FROM appointments WHERE hospital_id = ?', [hospital.id]);
      console.log(`  Appointments: ${appointments[0].count}`);
      
      // Admissions
      const [admissions] = await db.query('SELECT COUNT(*) as count FROM admissions WHERE hospital_id = ?', [hospital.id]);
      console.log(`  Admissions: ${admissions[0].count}`);
      
      // Sample patient names
      const [samplePatients] = await db.query('SELECT CONCAT(first_name, " ", last_name) as name FROM patients WHERE hospital_id = ? LIMIT 3', [hospital.id]);
      if (samplePatients.length > 0) {
        console.log(`  Sample patients: ${samplePatients.map(p => p.name).join(', ')}`);
      }
    }
    
    console.log('\n=== SUMMARY ===');
    const [total] = await db.query('SELECT COUNT(DISTINCT hospital_id) as hospitals FROM patients');
    console.log(`Total hospitals with patient data: ${total[0].hospitals}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkHospitalData();
