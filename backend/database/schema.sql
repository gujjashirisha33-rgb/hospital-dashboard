-- MediCare Hospital Dashboard v2 - FULL schema + seed data (fresh install)
-- Run: mysql -u root -p < database/schema.sql
-- Already have hospital_db with data? Run database/upgrade_modules.sql instead.

CREATE DATABASE IF NOT EXISTS hospital_db;
USE hospital_db;
SET NAMES utf8mb4;

DROP TABLE IF EXISTS ai_chat_logs;
DROP TABLE IF EXISTS doctor_schedules;
DROP TABLE IF EXISTS admissions;
DROP TABLE IF EXISTS beds;
DROP TABLE IF EXISTS wards;
DROP TABLE IF EXISTS prescriptions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS app_settings;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS diagnostic_tests;
DROP TABLE IF EXISTS medicines;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS doctors;
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS hospitals;

CREATE TABLE hospitals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  status ENUM('Active','Suspended','Trial') NOT NULL DEFAULT 'Trial',
  plan VARCHAR(60) NOT NULL DEFAULT 'Starter',
  logo_url VARCHAR(255) NULL,
  theme_color VARCHAR(20) DEFAULT '#0E7C7B',
  address VARCHAR(255),
  email VARCHAR(120),
  phone VARCHAR(30),
  currency_symbol VARCHAR(10) DEFAULT '₹',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_department_name_hospital (hospital_id, name),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

INSERT INTO hospitals (name, slug, status, plan, logo_url, theme_color, address, email, phone, currency_symbol)
VALUES
('MediCare Hospital', 'medicare-hospital', 'Trial', 'Starter', NULL, '#0E7C7B', 'Hyderabad, Telangana', 'administrator@medicare.com', '040-12345678', '₹');

INSERT INTO hospitals (name, slug, status, plan, logo_url, theme_color, address, email, phone, currency_symbol)
VALUES
('Yashoda Hospital', 'yashoda-hospital', 'Active', 'Starter', NULL, '#0E7C7B', 'Hyderabad, Telangana', 'administrator@yashoda.com', '040-12345678', '₹');

CREATE TABLE doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  specialization VARCHAR(100),
  department_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_doctor_email_hospital (hospital_id, email),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

CREATE TABLE patients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  gender ENUM('Male','Female','Other') NOT NULL DEFAULT 'Male',
  dob DATE,
  phone VARCHAR(20),
  email VARCHAR(120),
  address VARCHAR(255),
  blood_group VARCHAR(5),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

CREATE TABLE appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  status ENUM('Scheduled','Completed','Cancelled','No Show') NOT NULL DEFAULT 'Scheduled',
  notes VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
);

CREATE TABLE medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80),
  manufacturer VARCHAR(120),
  batch_no VARCHAR(60),
  expiry_date DATE,
  stock_quantity INT NOT NULL DEFAULT 0,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

CREATE TABLE diagnostic_tests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  patient_id INT NOT NULL,
  doctor_id INT NULL,
  test_name VARCHAR(150) NOT NULL,
  category VARCHAR(80),
  test_date DATE NOT NULL,
  status ENUM('Pending','In Progress','Completed') NOT NULL DEFAULT 'Pending',
  result TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
);

CREATE TABLE invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  patient_id INT NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('Unpaid','Paid') NOT NULL DEFAULT 'Unpaid',
  razorpay_order_id VARCHAR(80),
  razorpay_payment_id VARCHAR(80),
  paid_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

INSERT INTO departments (hospital_id, name, description) VALUES
(1, 'Cardiology', 'Heart and cardiovascular care'),
(1, 'Neurology', 'Brain, spine and nervous system'),
(1, 'Orthopedics', 'Bones, joints and musculoskeletal care'),
(1, 'Pediatrics', 'Care for infants, children and adolescents'),
(1, 'General Medicine', 'Primary care and internal medicine');

INSERT INTO doctors (hospital_id, first_name, last_name, email, phone, specialization, department_id) VALUES
(1, 'Arjun', 'Mehta', 'arjun.mehta@medicare.com', '9876543210', 'Interventional Cardiologist', 1),
(1, 'Kavitha', 'Rao', 'kavitha.rao@medicare.com', '9876543211', 'Neurologist', 2),
(1, 'Suresh', 'Iyer', 'suresh.iyer@medicare.com', '9876543212', 'Orthopedic Surgeon', 3),
(1, 'Ananya', 'Sharma', 'ananya.sharma@medicare.com', '9876543213', 'Pediatrician', 4),
(1, 'Rahul', 'Verma', 'rahul.verma@medicare.com', '9876543214', 'General Physician', 5),
(1, 'Priya', 'Nair', 'priya.nair@medicare.com', '9876543215', 'Cardiac Electrophysiologist', 1);

INSERT INTO patients (hospital_id, first_name, last_name, gender, dob, phone, email, address, blood_group) VALUES
(1, 'Ravi', 'Kumar', 'Male', '1988-04-12', '9000000001', 'ravi.kumar@example.com', 'Banjara Hills, Hyderabad', 'B+'),
(1, 'Sneha', 'Reddy', 'Female', '1995-09-23', '9000000002', 'sneha.reddy@example.com', 'Madhapur, Hyderabad', 'O+'),
(1, 'Amit', 'Patel', 'Male', '1979-01-05', '9000000003', 'amit.patel@example.com', 'Kukatpally, Hyderabad', 'A+'),
(1, 'Lakshmi', 'Devi', 'Female', '1962-07-30', '9000000004', 'lakshmi.devi@example.com', 'Secunderabad', 'AB+'),
(1, 'Vikram', 'Singh', 'Male', '1990-11-17', '9000000005', 'vikram.singh@example.com', 'Gachibowli, Hyderabad', 'O-'),
(1, 'Meera', 'Joshi', 'Female', '2001-03-08', '9000000006', 'meera.joshi@example.com', 'Kondapur, Hyderabad', 'B-'),
(1, 'Karthik', 'Naidu', 'Male', '2015-06-21', '9000000007', 'karthik.naidu@example.com', 'Miyapur, Hyderabad', 'A-'),
(1, 'Fatima', 'Begum', 'Female', '1984-12-02', '9000000008', 'fatima.begum@example.com', 'Charminar, Hyderabad', 'O+'),
(1, 'Rohan', 'Das', 'Male', '1998-08-14', '9000000009', 'rohan.das@example.com', 'Ameerpet, Hyderabad', 'B+'),
(1, 'Divya', 'Menon', 'Female', '1992-05-27', '9000000010', 'divya.menon@example.com', 'Hitech City, Hyderabad', 'A+');

INSERT INTO appointments (hospital_id, patient_id, doctor_id, appointment_date, appointment_time, status, notes) VALUES
(1, 1, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), '09:30:00', 'Completed', 'Routine cardiac checkup'),
(1, 2, 5, DATE_SUB(CURDATE(), INTERVAL 6 DAY), '11:00:00', 'Completed', 'Fever and fatigue'),
(1, 3, 2, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '10:15:00', 'Completed', 'Recurring migraines'),
(1, 4, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '14:00:00', 'No Show', 'Follow-up ECG review'),
(1, 5, 3, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '09:00:00', 'Completed', 'Knee pain evaluation'),
(1, 6, 5, DATE_SUB(CURDATE(), INTERVAL 4 DAY), '15:30:00', 'Cancelled', 'General consultation'),
(1, 7, 4, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '10:00:00', 'Completed', 'Vaccination visit'),
(1, 8, 2, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '12:45:00', 'Completed', 'Dizziness and vertigo'),
(1, 9, 3, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '11:30:00', 'Completed', 'Sports injury - ankle'),
(1, 10, 6, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '16:00:00', 'Cancelled', 'Palpitations'),
(1, 1, 6, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:45:00', 'Completed', 'Holter monitor results'),
(1, 2, 4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '13:15:00', 'Completed', 'Sibling pediatric consult'),
(1, 3, 5, CURDATE(), '09:00:00', 'Scheduled', 'Blood pressure review'),
(1, 5, 1, CURDATE(), '10:30:00', 'Scheduled', 'Stress test'),
(1, 6, 2, CURDATE(), '12:00:00', 'Scheduled', 'MRI results discussion'),
(1, 8, 3, CURDATE(), '15:00:00', 'Scheduled', 'Physiotherapy referral'),
(1, 4, 5, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', 'Scheduled', 'Diabetes management'),
(1, 7, 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '11:15:00', 'Scheduled', 'Growth checkup'),
(1, 9, 6, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '14:30:00', 'Scheduled', 'ECG follow-up'),
(1, 10, 5, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '09:30:00', 'Scheduled', 'Annual health check');

INSERT INTO medicines (hospital_id, name, category, manufacturer, batch_no, expiry_date, stock_quantity, unit_price) VALUES
(1, 'Paracetamol 500mg', 'Analgesic', 'Cipla', 'PCM2401', DATE_ADD(CURDATE(), INTERVAL 18 MONTH), 240, 2.50),
(1, 'Amoxicillin 250mg', 'Antibiotic', 'Sun Pharma', 'AMX2317', DATE_ADD(CURDATE(), INTERVAL 10 MONTH), 8, 6.00),
(1, 'Atorvastatin 10mg', 'Cardiac', 'Dr. Reddys', 'ATR2405', DATE_ADD(CURDATE(), INTERVAL 24 MONTH), 120, 8.75),
(1, 'Cetirizine 10mg', 'Antihistamine', 'Zydus', 'CTZ2402', DATE_ADD(CURDATE(), INTERVAL 14 MONTH), 60, 1.80),
(1, 'Insulin Glargine', 'Diabetes', 'Biocon', 'INS2399', DATE_ADD(CURDATE(), INTERVAL 6 MONTH), 5, 450.00);

INSERT INTO diagnostic_tests (hospital_id, patient_id, doctor_id, test_name, category, test_date, status, result, price) VALUES
(1, 1, 1, 'ECG', 'Cardiology', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Completed', 'Normal sinus rhythm', 500.00),
(1, 3, 2, 'MRI Brain', 'Radiology', DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'In Progress', NULL, 6500.00),
(1, 5, 3, 'X-Ray Knee', 'Radiology', CURDATE(), 'Pending', NULL, 800.00),
(1, 2, 5, 'Complete Blood Count', 'Pathology', CURDATE(), 'Pending', NULL, 350.00);

INSERT INTO invoices (hospital_id, patient_id, description, amount, status, razorpay_payment_id, paid_at) VALUES
(1, 1, 'Cardiology consultation + ECG', 1200.00, 'Paid', 'pay_demo_seed_001', NOW()),
(1, 3, 'MRI Brain scan', 6500.00, 'Unpaid', NULL, NULL),
(1, 5, 'X-Ray + Orthopedic consultation', 1500.00, 'Unpaid', NULL, NULL);

-- ==================== v3 TABLES ====================
CREATE TABLE prescriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  patient_id INT NOT NULL,
  doctor_id INT NULL,
  medicine_id INT NULL,
  dosage VARCHAR(60),
  frequency VARCHAR(60),
  duration_days INT,
  quantity INT NOT NULL DEFAULT 1,
  instructions VARCHAR(255),
  prescribed_date DATE NOT NULL,
  status ENUM('Active','Dispensed','Cancelled') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  role ENUM('Super Admin','Admin','Doctor','Receptionist','Pharmacist','Lab Technician') NOT NULL DEFAULT 'Receptionist',
  status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  password_hash VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_user_email_hospital (email, hospital_id),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

CREATE TABLE user_hospitals (
  user_id INT NOT NULL,
  hospital_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, hospital_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

CREATE TABLE app_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NULL,
  setting_key VARCHAR(60) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_setting_per_hospital (hospital_id, setting_key),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

INSERT INTO prescriptions (hospital_id, patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status) VALUES
(1, 1, 5, 1, '500mg', '1-0-1 after food', 5, 10, 'Take with plenty of water', DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Active'),
(1, 3, 2, 3, '10mg', '0-0-1 at night', 30, 30, 'Do not skip doses', DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'Active'),
(1, 5, 3, 4, '10mg', '0-0-1', 7, 7, 'May cause drowsiness', DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Dispensed');

-- All seed users log in with the password: medicare123
INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash) VALUES
(1, 'Admin', 'admin@medicare.com', '9000000100', 'Admin', 'Active', '$2a$10$3nxyVmVQAXt.wQO6Sbdxm.nBj7cN5tj55c7RvqUoZbKOG8tusGC6e'),
(1, 'Reception Desk 1', 'reception@medicare.com', '9000000101', 'Receptionist', 'Active', '$2a$10$3nxyVmVQAXt.wQO6Sbdxm.nBj7cN5tj55c7RvqUoZbKOG8tusGC6e'),
(1, 'Pharmacy Counter', 'pharmacy@medicare.com', '9000000102', 'Pharmacist', 'Active', '$2a$10$3nxyVmVQAXt.wQO6Sbdxm.nBj7cN5tj55c7RvqUoZbKOG8tusGC6e');

INSERT INTO user_hospitals (user_id, hospital_id)
SELECT u.id, h.id
FROM users u
JOIN hospitals h ON h.id = u.hospital_id
WHERE u.email IN ('admin@medicare.com', 'reception@medicare.com', 'pharmacy@medicare.com');

INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash)
SELECT h.id, 'Yashoda Admin', 'admin@yashoda.com', '9000000200', 'Admin', 'Active', '$2a$10$R3ahQMiPOuLGqYAo15Cp.edIy4y1Ma5lotmHo.D.2LUi6UQNxMEui'
FROM hospitals h
WHERE h.slug = 'yashoda-hospital';

INSERT INTO user_hospitals (user_id, hospital_id)
SELECT u.id, h.id
FROM users u
JOIN hospitals h ON h.slug = 'yashoda-hospital'
WHERE u.email = 'admin@yashoda.com';

INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash)
VALUES (NULL, 'Platform Super Admin', 'superadmin@medicare.com', '9000000000', 'Super Admin', 'Active', '$2a$10$GitACpw1iWqAN/xecF5E8eDrEzC14FfV9OxdSwLS7QC6Tg1qjlrtW');

INSERT INTO app_settings (hospital_id, setting_key, setting_value) VALUES
(1, 'hospital_name', 'MediCare Hospital'),
(1, 'hospital_email', 'administrator@medicare.com'),
(1, 'hospital_phone', '040-12345678'),
(1, 'hospital_address', 'Hyderabad, Telangana'),
(1, 'currency_symbol', '₹'),
(1, 'low_stock_threshold', '10');
CREATE TABLE wards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  name VARCHAR(80) NOT NULL,
  ward_type ENUM('General','Semi-Private','Private','ICU','Isolation') NOT NULL DEFAULT 'General',
  floor VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_ward_name_hospital (hospital_id, name),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

CREATE TABLE beds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  ward_id INT NOT NULL,
  bed_number VARCHAR(20) NOT NULL,
  status ENUM('Available','Occupied','Cleaning','Blocked') NOT NULL DEFAULT 'Available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_ward_bed (ward_id, bed_number),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE CASCADE
);

CREATE TABLE admissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  patient_id INT NOT NULL,
  bed_id INT NULL,
  doctor_id INT NULL,
  reason VARCHAR(255),
  admitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expected_discharge DATE NULL,
  discharged_at DATETIME NULL,
  status ENUM('Admitted','Discharged') NOT NULL DEFAULT 'Admitted',
  notes VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (bed_id) REFERENCES beds(id) ON DELETE SET NULL,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
);

INSERT INTO wards (hospital_id, name, ward_type, floor) VALUES
(1, 'General Ward A', 'General', 'Ground'),
(1, 'General Ward B', 'General', '1st'),
(1, 'Semi-Private Wing', 'Semi-Private', '2nd'),
(1, 'ICU', 'ICU', '1st');

-- Beds: G-01..G-08, B-01..B-06, S-01..S-04, ICU-01..ICU-04  (22 beds)
INSERT INTO beds (hospital_id, ward_id, bed_number)
SELECT 1, w.id, b.bn FROM wards w
JOIN (
  SELECT 'General Ward A' AS wn, 'G-01' AS bn UNION ALL SELECT 'General Ward A','G-02' UNION ALL
  SELECT 'General Ward A','G-03' UNION ALL SELECT 'General Ward A','G-04' UNION ALL
  SELECT 'General Ward A','G-05' UNION ALL SELECT 'General Ward A','G-06' UNION ALL
  SELECT 'General Ward A','G-07' UNION ALL SELECT 'General Ward A','G-08' UNION ALL
  SELECT 'General Ward B','B-01' UNION ALL SELECT 'General Ward B','B-02' UNION ALL
  SELECT 'General Ward B','B-03' UNION ALL SELECT 'General Ward B','B-04' UNION ALL
  SELECT 'General Ward B','B-05' UNION ALL SELECT 'General Ward B','B-06' UNION ALL
  SELECT 'Semi-Private Wing','S-01' UNION ALL SELECT 'Semi-Private Wing','S-02' UNION ALL
  SELECT 'Semi-Private Wing','S-03' UNION ALL SELECT 'Semi-Private Wing','S-04' UNION ALL
  SELECT 'ICU','ICU-01' UNION ALL SELECT 'ICU','ICU-02' UNION ALL
  SELECT 'ICU','ICU-03' UNION ALL SELECT 'ICU','ICU-04'
) b ON b.wn = w.name
WHERE w.hospital_id = 1;

-- One sample active admission using whatever patient/doctor exists in YOUR db
INSERT INTO admissions (hospital_id, patient_id, bed_id, doctor_id, reason, admitted_at, expected_discharge, status)
SELECT 1, p.id, bd.id, d.id, 'Observation', NOW(), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Admitted'
FROM patients p, doctors d, beds bd
WHERE p.hospital_id = 1 AND d.hospital_id = 1 AND bd.hospital_id = 1 AND bd.status = 'Available'
ORDER BY p.id, d.id, bd.id LIMIT 1;

UPDATE beds SET status = 'Occupied'
WHERE id = (SELECT bed_id FROM admissions WHERE status = 'Admitted' ORDER BY id DESC LIMIT 1);
CREATE TABLE doctor_schedules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  doctor_id INT NOT NULL,
  day_of_week TINYINT NOT NULL,          -- 0=Sunday ... 6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_minutes INT NOT NULL DEFAULT 30,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_doc_day_start (doctor_id, day_of_week, start_time),
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
);

-- Seed: every existing doctor works Mon-Sat, 09:00-13:00, 30-minute slots
INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes)
SELECT d.id, dow.n, '09:00:00', '13:00:00', 30
FROM doctors d
JOIN (SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3
      UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) dow;
CREATE TABLE ai_chat_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,                          -- NULL for visitors on the landing page
  scope ENUM('public','private') NOT NULL,
  question VARCHAR(500) NOT NULL,
  answer VARCHAR(1000),
  source VARCHAR(60),                        -- which lookup answered (e.g. 'Pharmacy stock')
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
