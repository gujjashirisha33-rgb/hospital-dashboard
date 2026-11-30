const db = require('./config/db');

async function seedYashodaCareData() {
  try {
    console.log('🏥 Seeding Yashoda Hospital - CARE Module Data...\n');
    
    const yashodaId = 3;
    
    // 1. Clean existing CARE data
    console.log('🧹 Cleaning existing CARE data...');
    await db.query('DELETE FROM admissions WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM beds WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM wards WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM appointments WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM doctors WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM departments WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM patients WHERE hospital_id = ?', [yashodaId]);
    console.log('✅ Cleaned\n');
    
    // 2. Add Departments
    console.log('📋 Adding departments...');
    const departments = [
      { name: 'Cardiology', description: 'Heart and cardiovascular care' },
      { name: 'Neurology', description: 'Brain and nervous system' },
      { name: 'Orthopedics', description: 'Bones and joints' },
      { name: 'General Surgery', description: 'Surgical procedures' },
      { name: 'Pediatrics', description: 'Children medical care' },
    ];
    
    const deptIds = [];
    for (const dept of departments) {
      await db.query(
        'INSERT INTO departments (hospital_id, name, description) VALUES (?, ?, ?)',
        [yashodaId, dept.name, dept.description]
      );
      const [result] = await db.query(
        'SELECT id FROM departments WHERE hospital_id = ? AND name = ?',
        [yashodaId, dept.name]
      );
      deptIds.push(result[0].id);
    }
    console.log(`✅ Added ${departments.length} departments\n`);
    
    // 3. Add Doctors
    console.log('👨‍⚕️ Adding doctors...');
    const doctors = [
      { fname: 'Dr. Ramesh', lname: 'Kumar', spec: 'Cardiology', dept: deptIds[0], phone: '9888111111' },
      { fname: 'Dr. Anjali', lname: 'Patel', spec: 'Neurology', dept: deptIds[1], phone: '9888111112' },
      { fname: 'Dr. Sanjay', lname: 'Singh', spec: 'Orthopedics', dept: deptIds[2], phone: '9888111113' },
      { fname: 'Dr. Priya', lname: 'Sharma', spec: 'General Surgery', dept: deptIds[3], phone: '9888111114' },
      { fname: 'Dr. Vikas', lname: 'Desai', spec: 'Pediatrics', dept: deptIds[4], phone: '9888111115' },
      { fname: 'Dr. Deepak', lname: 'Verma', spec: 'Cardiology', dept: deptIds[0], phone: '9888111116' },
      { fname: 'Dr. Kavya', lname: 'Reddy', spec: 'General Surgery', dept: deptIds[3], phone: '9888111117' },
      { fname: 'Dr. Arjun', lname: 'Iyer', spec: 'Orthopedics', dept: deptIds[2], phone: '9888111118' },
    ];
    
    for (const doc of doctors) {
      await db.query(
        'INSERT INTO doctors (hospital_id, first_name, last_name, email, phone, specialization, department_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [yashodaId, doc.fname, doc.lname, `${doc.fname.toLowerCase()}.${doc.lname.toLowerCase()}@yashoda.com`, doc.phone, doc.spec, doc.dept]
      );
    }
    console.log(`✅ Added ${doctors.length} doctors\n`);
    
    // 4. Add Patients
    console.log('🏥 Adding patients...');
    const patients = [
      { fname: 'Raj', lname: 'Kumar', gender: 'Male', age: 58, phone: '9333333301', email: 'raj.kumar@email.com', city: 'Hyderabad' },
      { fname: 'Meera', lname: 'Sinha', gender: 'Female', age: 45, phone: '9333333302', email: 'meera.sinha@email.com', city: 'Hyderabad' },
      { fname: 'Arjun', lname: 'Rao', gender: 'Male', age: 35, phone: '9333333303', email: 'arjun.rao@email.com', city: 'Hyderabad' },
      { fname: 'Anjali', lname: 'Bhat', gender: 'Female', age: 52, phone: '9333333304', email: 'anjali.bhat@email.com', city: 'Hyderabad' },
      { fname: 'Vikram', lname: 'Joshi', gender: 'Male', age: 41, phone: '9333333305', email: 'vikram.joshi@email.com', city: 'Hyderabad' },
      { fname: 'Neha', lname: 'Kapoor', gender: 'Female', age: 38, phone: '9333333306', email: 'neha.kapoor@email.com', city: 'Hyderabad' },
      { fname: 'Karan', lname: 'Singh', gender: 'Male', age: 55, phone: '9333333307', email: 'karan.singh@email.com', city: 'Hyderabad' },
      { fname: 'Pooja', lname: 'Gupta', gender: 'Female', age: 32, phone: '9333333308', email: 'pooja.gupta@email.com', city: 'Hyderabad' },
      { fname: 'Rohit', lname: 'Malik', gender: 'Male', age: 48, phone: '9333333309', email: 'rohit.malik@email.com', city: 'Hyderabad' },
      { fname: 'Divya', lname: 'Nair', gender: 'Female', age: 42, phone: '9333333310', email: 'divya.nair@email.com', city: 'Hyderabad' },
    ];
    
    const patientIds = [];
    for (const pat of patients) {
      const dob = new Date();
      dob.setFullYear(dob.getFullYear() - pat.age);
      const dobStr = dob.toISOString().split('T')[0];
      
      await db.query(
        'INSERT INTO patients (hospital_id, first_name, last_name, gender, dob, phone, email, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [yashodaId, pat.fname, pat.lname, pat.gender, dobStr, pat.phone, pat.email, '123 Main Street']
      );
      const [result] = await db.query(
        'SELECT id FROM patients WHERE hospital_id = ? AND email = ?',
        [yashodaId, pat.email]
      );
      patientIds.push(result[0].id);
    }
    console.log(`✅ Added ${patients.length} patients\n`);
    
    // 5. Add Appointments
    console.log('📅 Adding appointments...');
    const doctorIds = [];
    const [docRows] = await db.query('SELECT id FROM doctors WHERE hospital_id = ?', [yashodaId]);
    docRows.forEach(d => doctorIds.push(d.id));
    
    const appointmentDates = [
      '2026-08-26', '2026-08-27', '2026-08-28', '2026-08-29', '2026-08-30',
      '2026-08-31', '2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04'
    ];
    const times = ['09:00:00', '10:30:00', '11:45:00', '14:00:00', '15:30:00', '16:45:00'];
    const statuses = ['Scheduled', 'Completed', 'Cancelled', 'No Show'];
    
    let appointmentCount = 0;
    for (let i = 0; i < patientIds.length; i++) {
      const apptCount = (i % 4) + 1; // 1-4 appointments per patient
      for (let j = 0; j < apptCount; j++) {
        const docIdx = (i + j) % doctorIds.length;
        const dateIdx = (i + j) % appointmentDates.length;
        const timeIdx = (i + j) % times.length;
        const statusIdx = (i + j) % statuses.length;
        
        await db.query(
          'INSERT INTO appointments (hospital_id, patient_id, doctor_id, appointment_date, appointment_time, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [yashodaId, patientIds[i], doctorIds[docIdx], appointmentDates[dateIdx], times[timeIdx], statuses[statusIdx], 'Consultation']
        );
        appointmentCount++;
      }
    }
    console.log(`✅ Added ${appointmentCount} appointments\n`);
    
    // 6. Add Wards
    console.log('🏢 Adding wards...');
    const wards = [
      { name: 'Cardiac Care Unit', type: 'Private', floor: 'Ground' },
      { name: 'Neurology Ward', type: 'Semi-Private', floor: '1st' },
      { name: 'Orthopedic Ward', type: 'General', floor: '2nd' },
      { name: 'ICU', type: 'ICU', floor: '3rd' },
      { name: 'Pediatric Ward', type: 'General', floor: '1st' },
    ];
    
    const wardIds = [];
    for (const ward of wards) {
      await db.query(
        'INSERT INTO wards (hospital_id, name, ward_type, floor) VALUES (?, ?, ?, ?)',
        [yashodaId, ward.name, ward.type, ward.floor]
      );
      const [result] = await db.query(
        'SELECT id FROM wards WHERE hospital_id = ? AND name = ?',
        [yashodaId, ward.name]
      );
      wardIds.push(result[0].id);
    }
    console.log(`✅ Added ${wards.length} wards\n`);
    
    // 7. Add Beds
    console.log('🛏️ Adding beds...');
    const bedConfigs = [
      { ward: wardIds[0], count: 8, prefix: 'CC' },  // Cardiac: CC-01, CC-02, etc.
      { ward: wardIds[1], count: 6, prefix: 'NU' },  // Neuro: NU-01, NU-02, etc.
      { ward: wardIds[2], count: 10, prefix: 'OR' }, // Ortho: OR-01, OR-02, etc.
      { ward: wardIds[3], count: 5, prefix: 'IC' },  // ICU: IC-01, IC-02, etc.
      { ward: wardIds[4], count: 8, prefix: 'PD' },  // Pediatric: PD-01, PD-02, etc.
    ];
    
    let bedCount = 0;
    for (const config of bedConfigs) {
      for (let i = 1; i <= config.count; i++) {
        const bedNumber = `${config.prefix}-${String(i).padStart(2, '0')}`;
        const statuses = ['Available', 'Available', 'Available', 'Occupied', 'Cleaning'];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        
        await db.query(
          'INSERT INTO beds (hospital_id, ward_id, bed_number, status) VALUES (?, ?, ?, ?)',
          [yashodaId, config.ward, bedNumber, status]
        );
        bedCount++;
      }
    }
    console.log(`✅ Added ${bedCount} beds\n`);
    
    // 8. Add Admissions (for bed occupancy)
    console.log('🏥 Adding admissions...');
    let admissionCount = 0;
    for (let i = 0; i < Math.min(3, patientIds.length); i++) {
      const bedResult = await db.query(
        'SELECT id, ward_id FROM beds WHERE hospital_id = ? AND status = "Occupied" LIMIT 1',
        [yashodaId]
      );
      
      if (bedResult[0].length > 0) {
        const bed = bedResult[0][0];
        const docIdx = i % doctorIds.length;
        
        await db.query(
          'INSERT INTO admissions (hospital_id, patient_id, bed_id, doctor_id, reason, admitted_at, expected_discharge, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            yashodaId,
            patientIds[i],
            bed.id,
            doctorIds[docIdx],
            'Post-operative care',
            new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').split('.')[0],
            new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            'Admitted',
            'Patient under observation'
          ]
        );
        admissionCount++;
      }
    }
    console.log(`✅ Added ${admissionCount} admissions\n`);
    
    console.log('═══════════════════════════════════════');
    console.log('✨ Yashoda CARE Module seeding complete!');
    console.log('═══════════════════════════════════════');
    console.log(`
Summary:
  • ${departments.length} departments
  • ${doctors.length} doctors
  • ${patients.length} patients
  • ${appointmentCount} appointments
  • ${wards.length} wards
  • ${bedCount} beds
  • ${admissionCount} admissions
    `);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding Yashoda CARE data:', error.message);
    process.exit(1);
  }
}

seedYashodaCareData();
