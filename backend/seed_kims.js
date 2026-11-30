const db = require('./config/db');

async function seedKIMS() {
  try {
    console.log('🌱 Seeding KIMS Hospital with sample data...\n');
    
    const kimsId = 4; // KIMS Hospital ID
    
    // 1. Add Departments
    console.log('📋 Adding departments...');
    const departments = [
      { name: 'Cardiology', description: 'Heart and cardiovascular care' },
      { name: 'Neurology', description: 'Brain and nervous system' },
      { name: 'Orthopedics', description: 'Bones and joints' },
      { name: 'General Surgery', description: 'Surgical procedures' },
    ];
    
    const deptIds = [];
    for (const dept of departments) {
      await db.query(
        'INSERT INTO departments (hospital_id, name, description) VALUES (?, ?, ?)',
        [kimsId, dept.name, dept.description]
      );
      const [result] = await db.query(
        'SELECT id FROM departments WHERE hospital_id = ? AND name = ?',
        [kimsId, dept.name]
      );
      deptIds.push(result[0].id);
    }
    console.log(`✅ Added ${departments.length} departments\n`);
    
    // 2. Add Doctors
    console.log('👨‍⚕️ Adding doctors...');
    const doctors = [
      { fname: 'Dr. Rajesh', lname: 'Kumar', spec: 'Cardiology', dept: deptIds[0], phone: '9876543210' },
      { fname: 'Dr. Priya', lname: 'Singh', spec: 'Neurology', dept: deptIds[1], phone: '9876543211' },
      { fname: 'Dr. Vikram', lname: 'Patel', spec: 'Orthopedics', dept: deptIds[2], phone: '9876543212' },
      { fname: 'Dr. Anjali', lname: 'Verma', spec: 'General Surgery', dept: deptIds[3], phone: '9876543213' },
      { fname: 'Dr. Arjun', lname: 'Nair', spec: 'Cardiology', dept: deptIds[0], phone: '9876543214' },
    ];
    
    for (const doc of doctors) {
      await db.query(
        'INSERT INTO doctors (hospital_id, first_name, last_name, email, phone, specialization, department_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [kimsId, doc.fname, doc.lname, `${doc.fname.toLowerCase()}.${doc.lname.toLowerCase()}@kims.com`, doc.phone, doc.spec, doc.dept]
      );
    }
    console.log(`✅ Added ${doctors.length} doctors\n`);
    
    // 3. Add Patients
    console.log('🏥 Adding patients...');
    const patients = [
      { fname: 'Rajesh', lname: 'Desai', gender: 'Male', age: 52, phone: '9111111111', email: 'rajesh.d@email.com', city: 'Bangalore' },
      { fname: 'Priya', lname: 'Sharma', gender: 'Female', age: 38, phone: '9111111112', email: 'priya.s@email.com', city: 'Bangalore' },
      { fname: 'Amit', lname: 'Gupta', gender: 'Male', age: 45, phone: '9111111113', email: 'amit.g@email.com', city: 'Hyderabad' },
      { fname: 'Sneha', lname: 'Reddy', gender: 'Female', age: 29, phone: '9111111114', email: 'sneha.r@email.com', city: 'Hyderabad' },
      { fname: 'Arjun', lname: 'Iyer', gender: 'Male', age: 56, phone: '9111111115', email: 'arjun.i@email.com', city: 'Bangalore' },
      { fname: 'Kavya', lname: 'Menon', gender: 'Female', age: 34, phone: '9111111116', email: 'kavya.m@email.com', city: 'Bangalore' },
      { fname: 'Vikram', lname: 'Singh', gender: 'Male', age: 41, phone: '9111111117', email: 'vikram.s@email.com', city: 'Hyderabad' },
      { fname: 'Neha', lname: 'Nair', gender: 'Female', age: 36, phone: '9111111118', email: 'neha.n@email.com', city: 'Bangalore' },
    ];
    
    const patientIds = [];
    for (const pat of patients) {
      // Calculate DOB from age
      const dob = new Date();
      dob.setFullYear(dob.getFullYear() - pat.age);
      const dobStr = dob.toISOString().split('T')[0];
      
      await db.query(
        'INSERT INTO patients (hospital_id, first_name, last_name, gender, dob, phone, email, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [kimsId, pat.fname, pat.lname, pat.gender, dobStr, pat.phone, pat.email, '123 Street']
      );
      const [result] = await db.query(
        'SELECT id FROM patients WHERE hospital_id = ? AND email = ?',
        [kimsId, pat.email]
      );
      patientIds.push(result[0].id);
    }
    console.log(`✅ Added ${patients.length} patients\n`);
    
    // 4. Add Appointments
    console.log('📅 Adding appointments...');
    const doctorIds = [];
    const [docRows] = await db.query('SELECT id FROM doctors WHERE hospital_id = ?', [kimsId]);
    docRows.forEach(d => doctorIds.push(d.id));
    
    const appointmentDates = ['2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04', '2026-09-05'];
    const times = ['09:00:00', '10:30:00', '14:00:00', '15:30:00'];
    let appointmentCount = 0;
    
    for (let i = 0; i < patientIds.length; i++) {
      const docIdx = i % doctorIds.length;
      const dateIdx = Math.floor(i / doctorIds.length) % appointmentDates.length;
      const timeIdx = i % times.length;
      
      await db.query(
        'INSERT INTO appointments (hospital_id, patient_id, doctor_id, appointment_date, appointment_time, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [kimsId, patientIds[i], doctorIds[docIdx], appointmentDates[dateIdx], times[timeIdx], 'Consultation', 'Scheduled']
      );
      appointmentCount++;
    }
    console.log(`✅ Added ${appointmentCount} appointments\n`);
    
    // 5. Add Wards
    console.log('🏢 Adding wards...');
    const wards = [
      { name: 'Cardiac Ward', type: 'Private', floor: 'Ground' },
      { name: 'Neuro Ward', type: 'Semi-Private', floor: '1st' },
      { name: 'Ortho Ward', type: 'General', floor: '2nd' },
    ];
    
    const wardIds = [];
    for (const ward of wards) {
      await db.query(
        'INSERT INTO wards (hospital_id, name, ward_type, floor) VALUES (?, ?, ?, ?)',
        [kimsId, ward.name, ward.type, ward.floor]
      );
      const [result] = await db.query(
        'SELECT id FROM wards WHERE hospital_id = ? AND name = ?',
        [kimsId, ward.name]
      );
      wardIds.push(result[0].id);
    }
    console.log(`✅ Added ${wards.length} wards\n`);
    
    // 6. Add Beds
    console.log('🛏️ Adding beds...');
    const bedConfigs = [
      { ward: wardIds[0], count: 5, prefix: 'C' }, // Cardiac: C-01, C-02, etc.
      { ward: wardIds[1], count: 4, prefix: 'N' }, // Neuro: N-01, N-02, etc.
      { ward: wardIds[2], count: 6, prefix: 'O' }, // Ortho: O-01, O-02, etc.
    ];
    
    let bedCount = 0;
    for (const config of bedConfigs) {
      for (let i = 1; i <= config.count; i++) {
        const bedNumber = `${config.prefix}-${String(i).padStart(2, '0')}`;
        await db.query(
          'INSERT INTO beds (hospital_id, ward_id, bed_number, status) VALUES (?, ?, ?, ?)',
          [kimsId, config.ward, bedNumber, 'Available']
        );
        bedCount++;
      }
    }
    console.log(`✅ Added ${bedCount} beds\n`);
    
    console.log('═══════════════════════════════════════');
    console.log('✨ KIMS Hospital seeding complete!');
    console.log('═══════════════════════════════════════');
    console.log(`
Summary:
  • ${departments.length} departments
  • ${doctors.length} doctors
  • ${patients.length} patients
  • ${appointmentCount} appointments
  • ${wards.length} wards
  • ${bedCount} beds
    `);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding KIMS:', error.message);
    process.exit(1);
  }
}

seedKIMS();
