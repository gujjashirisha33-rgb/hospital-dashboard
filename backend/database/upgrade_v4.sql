-- MediCare v4 upgrade: login & authentication
-- Adds a password column to users. Every EXISTING user gets the default
-- password "medicare123" (change it after first login via the Users page).
-- Run in MySQL Workbench or: mysql -u root -p hospital_db < database/upgrade_v4.sql
--
-- NOTE: if the ALTER line errors with "Duplicate column name 'password_hash'",
-- the column already exists - just run the UPDATE line on its own.

USE hospital_db;
SET NAMES utf8mb4;

ALTER TABLE users ADD COLUMN password_hash VARCHAR(100) NULL;

UPDATE users SET password_hash = '$2a$10$DzRMTS96E2.BB926Z0bxdO/R/CCh66ze4D2M1LPFbaxbqRbLLWJNq' WHERE password_hash IS NULL;
