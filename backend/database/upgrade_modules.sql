-- MediCare v2 upgrade: Pharmacy, Diagnostics, Billing (Razorpay)
-- Safe to run on an EXISTING hospital_db - only ADDS new tables + seed rows.
-- Run: mysql -u root -p hospital_db < database/upgrade_modules.sql

USE hospital_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80),
  manufacturer VARCHAR(120),
  batch_no VARCHAR(60),
  expiry_date DATE,
  stock_quantity INT NOT NULL DEFAULT 0,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS diagnostic_tests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NULL,
  test_name VARCHAR(150) NOT NULL,
  category VARCHAR(80),
  test_date DATE NOT NULL,
  status ENUM('Pending','In Progress','Completed') NOT NULL DEFAULT 'Pending',
  result TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('Unpaid','Paid') NOT NULL DEFAULT 'Unpaid',
  razorpay_order_id VARCHAR(80),
  razorpay_payment_id VARCHAR(80),
  paid_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

INSERT INTO medicines (name, category, manufacturer, batch_no, expiry_date, stock_quantity, unit_price) VALUES
('Paracetamol 500mg', 'Analgesic', 'Cipla', 'PCM2401', DATE_ADD(CURDATE(), INTERVAL 18 MONTH), 240, 2.50),
('Amoxicillin 250mg', 'Antibiotic', 'Sun Pharma', 'AMX2317', DATE_ADD(CURDATE(), INTERVAL 10 MONTH), 8, 6.00),
('Atorvastatin 10mg', 'Cardiac', 'Dr. Reddys', 'ATR2405', DATE_ADD(CURDATE(), INTERVAL 24 MONTH), 120, 8.75),
('Cetirizine 10mg', 'Antihistamine', 'Zydus', 'CTZ2402', DATE_ADD(CURDATE(), INTERVAL 14 MONTH), 60, 1.80),
('Insulin Glargine', 'Diabetes', 'Biocon', 'INS2399', DATE_ADD(CURDATE(), INTERVAL 6 MONTH), 5, 450.00);

INSERT INTO diagnostic_tests (patient_id, doctor_id, test_name, category, test_date, status, result, price) VALUES
(1, 1, 'ECG', 'Cardiology', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Completed', 'Normal sinus rhythm', 500.00),
(3, 2, 'MRI Brain', 'Radiology', DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'In Progress', NULL, 6500.00),
(5, 3, 'X-Ray Knee', 'Radiology', CURDATE(), 'Pending', NULL, 800.00),
(2, 5, 'Complete Blood Count', 'Pathology', CURDATE(), 'Pending', NULL, 350.00);

INSERT INTO invoices (patient_id, description, amount, status, razorpay_payment_id, paid_at) VALUES
(1, 'Cardiology consultation + ECG', 1200.00, 'Paid', 'pay_demo_seed_001', NOW()),
(3, 'MRI Brain scan', 6500.00, 'Unpaid', NULL, NULL),
(5, 'X-Ray + Orthopedic consultation', 1500.00, 'Unpaid', NULL, NULL);
