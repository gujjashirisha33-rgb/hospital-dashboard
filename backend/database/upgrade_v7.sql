-- MediCare v7 upgrade: Doctor availability & slot booking
-- Safe to run on an EXISTING hospital_db - only ADDs the new table + seed rows.
-- Run in MySQL Workbench or: mysql -u root -p hospital_db < backend/database/upgrade_v7.sql

USE hospital_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS doctor_schedules (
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
INSERT IGNORE INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes)
SELECT d.id, dow.n, '09:00:00', '13:00:00', 30
FROM doctors d
JOIN (SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3
      UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) dow;
