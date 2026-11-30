-- =============================================================================
-- KIMS Hospital Integration & MediCare Admin Super Admin Promotion
-- =============================================================================
-- This script:
-- 1. Adds KIMS Hospital (matching MediCare & Yashoda structure)
-- 2. Creates KIMS admin user: admin@kims.com with role 'Admin'
-- 3. Promotes MediCare admin (admin@medicare.com) to Super Admin role
-- 4. Sets up multi-hospital access for Super Admin via user_hospitals table
-- =============================================================================

USE hospital_db;

-- ========== STEP 1: Insert KIMS Hospital ==========
-- Insert KIMS hospital with same structure as MediCare and Yashoda
INSERT INTO hospitals (name, slug, status, plan, logo_url, theme_color, address, email, phone, currency_symbol)
VALUES
('KIMS Hospital', 'kims-hospital', 'Active', 'Starter', NULL, '#0E7C7B', 'Hyderabad, Telangana', 'administrator@kims.com', '040-87654321', '₹');

-- ========== STEP 2: Create KIMS Admin User ==========
-- Password: medicare123
-- Hash: $2a$10$9/kIU9.e1F1awNZB/gEcTelD3UODNWOjX8YmvLmuvTy6C.ccZ3d/6
-- Generated using: bcryptjs v2.4.3 with 10 salt rounds (same as app)
INSERT INTO users (hospital_id, name, email, phone, role, status, password_hash)
SELECT h.id, 'Admin', 'admin@kims.com', '9000000300', 'Admin', 'Active', '$2a$10$9/kIU9.e1F1awNZB/gEcTelD3UODNWOjX8YmvLmuvTy6C.ccZ3d/6'
FROM hospitals h
WHERE h.slug = 'kims-hospital';

-- Map KIMS admin to KIMS hospital in user_hospitals
INSERT INTO user_hospitals (user_id, hospital_id)
SELECT u.id, h.id
FROM users u
JOIN hospitals h ON h.slug = 'kims-hospital'
WHERE u.email = 'admin@kims.com';

-- ========== STEP 3: Promote MediCare Admin to Super Admin ==========
-- Update admin@medicare.com role to Super Admin and set hospital_id to NULL
UPDATE users
SET role = 'Super Admin', hospital_id = NULL
WHERE email = 'admin@medicare.com';

-- ========== STEP 4: Grant Super Admin Access to All Hospitals ==========
-- Add entries in user_hospitals so Super Admin can access all 3 hospitals
-- (MediCare, Yashoda, KIMS)
INSERT INTO user_hospitals (user_id, hospital_id)
SELECT u.id, h.id
FROM users u, hospitals h
WHERE u.email = 'admin@medicare.com'
  AND h.id NOT IN (
    SELECT uh.hospital_id
    FROM user_hospitals uh
    WHERE uh.user_id = u.id
  );

-- ========== VERIFICATION QUERIES ==========
-- Run these to verify the setup:

-- Check all hospitals
-- SELECT id, name, slug, status FROM hospitals ORDER BY id;

-- Check all admin users
-- SELECT id, email, role, hospital_id, status FROM users WHERE role IN ('Admin', 'Super Admin') ORDER BY id;

-- Check Super Admin access (should be 3 rows for all hospitals)
-- SELECT uh.*, h.name as hospital_name FROM user_hospitals uh JOIN hospitals h ON h.id = uh.hospital_id WHERE uh.user_id IN (SELECT id FROM users WHERE email = 'admin@medicare.com');

-- =============================================================================
-- NOTES:
-- =============================================================================
-- 1. KIMS Hospital starts with empty data (no patients, appointments, etc.)
--    Only the hospital record and admin user are created.
-- 
-- 2. Admin passwords are "medicare123" for all three hospitals.
--    Change them in production via the dashboard Users page.
--
-- 3. The MediCare Super Admin can now:
--    - Log in with admin@medicare.com / medicare123
--    - See all 3 hospitals in a switcher dropdown (to be implemented in UI)
--    - Switch active hospital context and view/manage all tenant data
--
-- 4. Normal hospital admins (Yashoda, KIMS) remain scoped to their hospital:
--    - admin@yashoda.com can only see Yashoda data
--    - admin@kims.com can only see KIMS data
--
-- 5. If re-running this script:
--    - Comment out the KIMS hospital INSERT (will cause unique constraint error)
--    - Or use IGNORE flag: INSERT IGNORE INTO hospitals ...
-- =============================================================================
