-- MediCare v6 upgrade: Bed Management (wards, beds, admissions)
-- Safe to run on an EXISTING hospital_db - only ADDs new tables + seed rows.
-- Run in MySQL Workbench or: mysql -u root -p hospital_db < backend/database/upgrade_v6.sql

USE hospital_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS wards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  ward_type ENUM('General','Semi-Private','Private','ICU','Isolation') NOT NULL DEFAULT 'General',
  floor VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS beds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ward_id INT NOT NULL,
  bed_number VARCHAR(20) NOT NULL,
  status ENUM('Available','Occupied','Cleaning','Blocked') NOT NULL DEFAULT 'Available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_ward_bed (ward_id, bed_number),
  FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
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
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (bed_id) REFERENCES beds(id) ON DELETE SET NULL,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
);

INSERT INTO wards (name, ward_type, floor) VALUES
('General Ward A', 'General', 'Ground'),
('General Ward B', 'General', '1st'),
('Semi-Private Wing', 'Semi-Private', '2nd'),
('ICU', 'ICU', '1st');

-- Beds: G-01..G-08, B-01..B-06, S-01..S-04, ICU-01..ICU-04  (22 beds)
INSERT INTO beds (ward_id, bed_number)
SELECT w.id, b.bn FROM wards w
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
) b ON b.wn = w.name;

-- One sample active admission using whatever patient/doctor exists in YOUR db
INSERT INTO admissions (patient_id, bed_id, doctor_id, reason, admitted_at, expected_discharge, status)
SELECT p.id, bd.id, d.id, 'Observation', NOW(), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Admitted'
FROM patients p, doctors d, beds bd
WHERE bd.status = 'Available'
ORDER BY p.id, d.id, bd.id LIMIT 1;

UPDATE beds SET status = 'Occupied'
WHERE id = (SELECT bed_id FROM admissions WHERE status = 'Admitted' ORDER BY id DESC LIMIT 1);
