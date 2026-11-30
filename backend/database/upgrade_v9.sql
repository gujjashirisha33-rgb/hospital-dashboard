-- MediCare v9 upgrade: assign users to multiple hospitals safely.
-- Run after the tenant migration: mysql -u root -p hospital_db < database/upgrade_v9.sql

USE hospital_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS user_hospitals (
  user_id INT NOT NULL,
  hospital_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, hospital_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

INSERT IGNORE INTO user_hospitals (user_id, hospital_id)
SELECT id, hospital_id FROM users WHERE hospital_id IS NOT NULL;

INSERT INTO hospitals (name, slug, status, plan, theme_color, address, email, phone, currency_symbol)
VALUES ('Yashoda Hospital', 'yashoda-hospital', 'Active', 'Starter', '#0E7C7B', 'Hyderabad, Telangana', 'administrator@yashoda.com', '040-12345678', '₹')
ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), email = VALUES(email);

ALTER TABLE users MODIFY role ENUM('Super Admin','Admin','Doctor','Receptionist','Pharmacist','Lab Technician') NOT NULL DEFAULT 'Receptionist';

DELETE uh FROM user_hospitals uh
JOIN users u ON u.id = uh.user_id
WHERE u.email = 'admin@medicare.com'
  AND uh.hospital_id <> (SELECT id FROM hospitals WHERE slug = 'medicare-hospital');

UPDATE users u
JOIN hospitals h ON h.slug = 'medicare-hospital'
SET u.hospital_id = h.id
WHERE u.email = 'admin@medicare.com';

INSERT IGNORE INTO user_hospitals (user_id, hospital_id)
SELECT u.id, h.id
FROM users u
JOIN hospitals h ON h.slug = 'medicare-hospital'
WHERE u.email = 'admin@medicare.com';

INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash)
SELECT h.id, 'Yashoda Admin', 'admin@yashoda.com', '9000000200', 'Admin', 'Active', '$2a$10$R3ahQMiPOuLGqYAo15Cp.edIy4y1Ma5lotmHo.D.2LUi6UQNxMEui'
FROM hospitals h
WHERE h.slug = 'yashoda-hospital'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@yashoda.com');

INSERT IGNORE INTO user_hospitals (user_id, hospital_id)
SELECT u.id, h.id
FROM users u
JOIN hospitals h ON h.slug = 'yashoda-hospital'
WHERE u.email = 'admin@yashoda.com';

INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash)
SELECT NULL, 'Platform Super Admin', 'superadmin@medicare.com', '9000000000', 'Super Admin', 'Active', '$2a$10$GitACpw1iWqAN/xecF5E8eDrEzC14FfV9OxdSwLS7QC6Tg1qjlrtW'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'superadmin@medicare.com');