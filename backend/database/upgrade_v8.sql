-- MediCare v8 upgrade: AI Assistant
-- The assistant itself needs NO data tables - it reads your existing ones.
-- This adds only an audit log so every question/answer is recorded (good practice
-- for healthcare systems). Safe to run on an existing hospital_db.

USE hospital_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS ai_chat_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,                          -- NULL for visitors on the landing page
  scope ENUM('public','private') NOT NULL,
  question VARCHAR(500) NOT NULL,
  answer VARCHAR(1000),
  source VARCHAR(60),                        -- which lookup answered (e.g. 'Pharmacy stock')
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
