-- MediCare v3 upgrade: Prescriptions, Users, Settings (+ Reports needs no new tables)
-- Safe to run on an EXISTING hospital_db - only ADDs new tables + seed rows.
-- Run: mysql -u root -p hospital_db < database/upgrade_v3.sql

USE hospital_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS prescriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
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
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  phone VARCHAR(20),
  role ENUM('Admin','Doctor','Receptionist','Pharmacist','Lab Technician') NOT NULL DEFAULT 'Receptionist',
  status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(60) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Seed prescriptions using whatever patients/doctors/medicines exist in YOUR db
INSERT INTO prescriptions (patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status)
SELECT p.id, d.id, m.id, '500mg', '1-0-1 after food', 5, 10, 'Take with plenty of water', DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Active'
FROM patients p, doctors d, medicines m ORDER BY p.id, d.id, m.id LIMIT 1;

INSERT INTO prescriptions (patient_id, doctor_id, medicine_id, dosage, frequency, duration_days, quantity, instructions, prescribed_date, status)
SELECT p.id, d.id, m.id, '10mg', '0-0-1 at night', 30, 30, 'Do not skip doses', DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'Active'
FROM patients p, doctors d, medicines m ORDER BY p.id DESC, d.id DESC, m.id DESC LIMIT 1;

INSERT INTO users (name, email, phone, role, status) VALUES
('Admin', 'admin@medicare.com', '9000000100', 'Admin', 'Active'),
('Reception Desk 1', 'reception@medicare.com', '9000000101', 'Receptionist', 'Active'),
('Pharmacy Counter', 'pharmacy@medicare.com', '9000000102', 'Pharmacist', 'Active');

INSERT INTO app_settings (setting_key, setting_value) VALUES
('hospital_name', 'MediCare Hospital'),
('hospital_email', 'administrator@medicare.com'),
('hospital_phone', '040-12345678'),
('hospital_address', 'Hyderabad, Telangana'),
('currency_symbol', '₹'),
('low_stock_threshold', '10')
ON DUPLICATE KEY UPDATE setting_value = setting_value;
