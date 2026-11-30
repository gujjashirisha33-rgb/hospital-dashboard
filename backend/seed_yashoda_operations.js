const db = require('./config/db');

async function seedYashodaOperations() {
  try {
    console.log('🏥 Seeding Yashoda Hospital - OPERATIONS Module Data...\n');
    
    const yashodaId = 3;
    
    // 1. Clean existing operation data
    console.log('🧹 Cleaning existing operation data...');
    await db.query('DELETE FROM prescriptions WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM invoices WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM diagnostic_tests WHERE hospital_id = ?', [yashodaId]);
    await db.query('DELETE FROM medicines WHERE hospital_id = ?', [yashodaId]);
    console.log('✅ Cleaned\n');
    
    // 2. Add Medicines (Pharmacy)
    console.log('💊 Adding medicines...');
    const medicines = [
      { name: 'Paracetamol 500mg', category: 'Analgesic', manufacturer: 'Cipla', batch: 'PAR2401', expiry: '2027-06-30', stock: 240, price: 2.50 },
      { name: 'Amoxicillin 250mg', category: 'Antibiotic', manufacturer: 'Sun Pharma', batch: 'AMX2317', expiry: '2027-04-15', stock: 150, price: 6.00 },
      { name: 'Atorvastatin 10mg', category: 'Cardiac', manufacturer: 'Dr. Reddys', batch: 'ATR2405', expiry: '2028-06-30', stock: 120, price: 8.75 },
      { name: 'Cetirizine 10mg', category: 'Antihistamine', manufacturer: 'Zydus', batch: 'CTZ2402', expiry: '2027-02-28', stock: 180, price: 1.80 },
      { name: 'Insulin Glargine', category: 'Diabetes', manufacturer: 'Biocon', batch: 'INS2399', expiry: '2027-01-15', stock: 45, price: 450.00 },
      { name: 'Metformin 500mg', category: 'Diabetes', manufacturer: 'Cipla', batch: 'MET2403', expiry: '2027-08-20', stock: 200, price: 3.20 },
      { name: 'Aspirin 75mg', category: 'Cardiac', manufacturer: 'Bayer', batch: 'ASP2404', expiry: '2027-12-31', stock: 300, price: 1.50 },
      { name: 'Omeprazole 20mg', category: 'GI', manufacturer: 'Cipla', batch: 'OMP2406', expiry: '2027-09-15', stock: 160, price: 4.50 },
      { name: 'Cephalexin 500mg', category: 'Antibiotic', manufacturer: 'Aurobindo', batch: 'CEP2408', expiry: '2027-05-10', stock: 100, price: 5.75 },
      { name: 'Vitamin B Complex', category: 'Supplement', manufacturer: 'Abbott', batch: 'VBC2410', expiry: '2028-02-28', stock: 250, price: 15.00 },
    ];
    
    let medIds = [];
    for (const med of medicines) {
      await db.query(
        'INSERT INTO medicines (hospital_id, name, category, manufacturer, batch_no, expiry_date, stock_quantity, unit_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [yashodaId, med.name, med.category, med.manufacturer, med.batch, med.expiry, med.stock, med.price]
      );
    }
    const [medRows] = await db.query('SELECT id FROM medicines WHERE hospital_id = ? ORDER BY id', [yashodaId]);
    medIds = medRows.map(m => m.id);
    console.log(`✅ Added ${medicines.length} medicines\n`);
    
    // 3. Get patients and doctors for this hospital
    const [patientRows] = await db.query('SELECT id FROM patients WHERE hospital_id = ? ORDER BY id', [yashodaId]);
    const [doctorRows] = await db.query('SELECT id FROM doctors WHERE hospital_id = ? ORDER BY id', [yashodaId]);
    const patientIds = patientRows.map(p => p.id);
    const doctorIds = doctorRows.map(d => d.id);
    
    console.log(`Found ${patientIds.length} patients and ${doctorIds.length} doctors\n`);
    
    // 4. Add Prescriptions
    console.log('📝 Adding prescriptions...');
    let prescCount = 0;
    for (let i = 0; i < patientIds.length; i++) {
      const prescCount_ = (i % 3) + 1; // 1-3 prescriptions per patient
      for (let j = 0; j < prescCount_; j++) {
        const medIdx = (i + j) % medIds.length;
        const docIdx = i % doctorIds.length;
        
        await db.query(
          'INSERT INTO prescriptions (hospital_id, patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            yashodaId,
            patientIds[i],
            doctorIds[docIdx],
            medIds[medIdx],
            j === 0 ? '500mg' : (j === 1 ? '10mg' : '250mg'),
            j === 0 ? '1-0-1 after food' : (j === 1 ? '0-0-1 at night' : '1-1-1 with meals'),
            j === 0 ? 5 : (j === 1 ? 15 : 7),
            j === 0 ? 10 : (j === 1 ? 15 : 7),
            j === 0 ? 'Take with water' : (j === 1 ? 'Take after dinner' : 'Take with food'),
            new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            j === 0 ? 'Active' : (j === 1 ? 'Dispensed' : 'Active')
          ]
        );
        prescCount++;
      }
    }
    console.log(`✅ Added ${prescCount} prescriptions\n`);
    
    // 5. Add Invoices (Billing)
    console.log('💰 Adding invoices...');
    const services = [
      { desc: 'Consultation Fee', amount: 500 },
      { desc: 'Lab Tests', amount: 1200 },
      { desc: 'Medication Cost', amount: 2500 },
      { desc: 'Surgery', amount: 8000 },
      { desc: 'Bed Charge (5 days)', amount: 3500 },
      { desc: 'Imaging (X-Ray, CT)', amount: 3000 },
      { desc: 'ECG/EEG', amount: 800 },
      { desc: 'Vaccination', amount: 450 },
      { desc: 'Follow-up Visit', amount: 300 },
      { desc: 'Ultrasound', amount: 1500 },
    ];
    
    let invCount = 0;
    for (let i = 0; i < patientIds.length; i++) {
      const srvCount = (i % 4) + 1; // 1-4 services per patient
      for (let j = 0; j < srvCount; j++) {
        const srvIdx = (i + j) % services.length;
        const srv = services[srvIdx];
        const paid = Math.random() > 0.35; // 65% paid, 35% unpaid
        
        let paidAt = null;
        if (paid) {
          const date = new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000);
          paidAt = date.toISOString().replace('T', ' ').split('.')[0];
        }
        
        await db.query(
          'INSERT INTO invoices (hospital_id, patient_id, description, amount, status, razorpay_payment_id, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            yashodaId,
            patientIds[i],
            srv.desc,
            srv.amount,
            paid ? 'Paid' : 'Unpaid',
            paid ? `pay_yashoda_${i}_${j}` : null,
            paidAt
          ]
        );
        invCount++;
      }
    }
    console.log(`✅ Added ${invCount} invoices\n`);
    
    // 6. Add Diagnostic Tests (Reports)
    console.log('🔬 Adding diagnostic tests...');
    const tests = [
      { name: 'Complete Blood Count', category: 'Pathology', price: 350, status: 'Completed' },
      { name: 'ECG', category: 'Cardiology', price: 500, status: 'Completed' },
      { name: 'X-Ray Chest', category: 'Radiology', price: 800, status: 'Completed' },
      { name: 'Thyroid Profile', category: 'Biochemistry', price: 1200, status: 'Completed' },
      { name: 'Ultrasound Abdomen', category: 'Radiology', price: 1500, status: 'Completed' },
      { name: 'Lipid Profile', category: 'Pathology', price: 900, status: 'In Progress' },
      { name: 'Blood Sugar (Fasting)', category: 'Pathology', price: 200, status: 'Completed' },
      { name: 'CT Scan Head', category: 'Radiology', price: 4500, status: 'Pending' },
      { name: 'Liver Function Test', category: 'Biochemistry', price: 1100, status: 'Completed' },
      { name: 'Kidney Function Test', category: 'Biochemistry', price: 950, status: 'Completed' },
    ];
    
    let testCount = 0;
    for (let i = 0; i < patientIds.length; i++) {
      const testCount_ = (i % 4) + 1; // 1-4 tests per patient
      for (let j = 0; j < testCount_; j++) {
        const testIdx = (i + j) % tests.length;
        const test = tests[testIdx];
        const docIdx = i % doctorIds.length;
        const testDate = new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        await db.query(
          'INSERT INTO diagnostic_tests (hospital_id, patient_id, doctor_id, test_name, category, test_date, status, result, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            yashodaId,
            patientIds[i],
            doctorIds[docIdx],
            test.name,
            test.category,
            testDate,
            test.status,
            test.status === 'Completed' ? 'Normal - No abnormalities detected' : null,
            test.price
          ]
        );
        testCount++;
      }
    }
    console.log(`✅ Added ${testCount} diagnostic tests\n`);
    
    console.log('═══════════════════════════════════════');
    console.log('✨ Yashoda OPERATIONS Module seeding complete!');
    console.log('═══════════════════════════════════════');
    console.log(`
Summary:
  • ${medicines.length} medicines (Pharmacy)
  • ${prescCount} prescriptions (Prescriptions)
  • ${invCount} invoices (Billing)
  • ${testCount} diagnostic tests (Reports)
    `);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding Yashoda operations:', error.message);
    process.exit(1);
  }
}

seedYashodaOperations();
