-- 0016: Demo users, profiles, and event assignments
-- NOTE: This script creates profiles for demo users that should be created via Supabase Auth
-- The actual users need to be created through the authentication system

-- =============================================================================
-- DEMO USER PROFILES
-- =============================================================================
-- These profiles correspond to demo users that should exist in auth.users
-- For development, create these users through Supabase Auth with these emails

-- Clear existing profiles to avoid conflicts
DELETE FROM public.profiles;
DELETE FROM public.event_assignments;

-- Insert demo user profiles (assumes users exist in auth.users with these IDs)
INSERT INTO public.profiles (user_id, role, ministry_id, full_name) VALUES
  -- Admin Users
  ('admin001-0000-0000-0000-000000000001', 'admin', null, 'Dr. Rajesh Kumar (Admin)'),
  ('admin002-0000-0000-0000-000000000002', 'admin', null, 'Ms. Priya Sharma (Admin)'),

  -- Ministry Users (one for each ministry)
  ('ministry1-0000-0000-0000-000000000001', 'ministry', '11111111-1111-1111-1111-111111111111', 'Suresh Gupta (MeitY)'),
  ('ministry2-0000-0000-0000-000000000002', 'ministry', '22222222-2222-2222-2222-222222222222', 'Dr. Meera Reddy (Health)'),
  ('ministry3-0000-0000-0000-000000000003', 'ministry', '33333333-3333-3333-3333-333333333333', 'Prof. Ashok Verma (Education)'),
  ('ministry4-0000-0000-0000-000000000004', 'ministry', '44444444-4444-4444-4444-444444444444', 'Ravi Singh (Rural Dev)'),
  ('ministry5-0000-0000-0000-000000000005', 'ministry', '55555555-5555-5555-5555-555555555555', 'Dr. Kavitha Nair (Agriculture)'),
  ('ministry6-0000-0000-0000-000000000006', 'ministry', '66666666-6666-6666-6666-666666666666', 'Manish Joshi (Skill Dev)'),
  ('ministry7-0000-0000-0000-000000000007', 'ministry', '77777777-7777-7777-7777-777777777777', 'Sunita Agarwal (Women & Child)'),
  ('ministry8-0000-0000-0000-000000000008', 'ministry', '88888888-8888-8888-8888-888888888888', 'Dr. Vikram Chandra (Science)'),

  -- Manager Users (event managers from various agencies)
  ('manager01-0000-0000-0000-000000000001', 'manager', '11111111-1111-1111-1111-111111111111', 'Amit Kumar Singh (NIC)'),
  ('manager02-0000-0000-0000-000000000002', 'manager', '11111111-1111-1111-1111-111111111111', 'Pooja Agrawal (DIC)'),
  ('manager03-0000-0000-0000-000000000003', 'manager', '22222222-2222-2222-2222-222222222222', 'Dr. Kiran Shetty (NHA)'),
  ('manager04-0000-0000-0000-000000000004', 'manager', '22222222-2222-2222-2222-222222222222', 'Sneha Banerjee (AIIMS)'),
  ('manager05-0000-0000-0000-000000000005', 'manager', '33333333-3333-3333-3333-333333333333', 'Rahul Verma (UGC)'),
  ('manager06-0000-0000-0000-000000000006', 'manager', '33333333-3333-3333-3333-333333333333', 'Geeta Sharma (AICTE)'),
  ('manager07-0000-0000-0000-000000000007', 'manager', '44444444-4444-4444-4444-444444444444', 'Dinesh Yadav (NRLM)'),
  ('manager08-0000-0000-0000-000000000008', 'manager', '44444444-4444-4444-4444-444444444444', 'Lakshmi Pillai (MGNREGA)'),
  ('manager09-0000-0000-0000-000000000009', 'manager', '55555555-5555-5555-5555-555555555555', 'Sanjay Das (ICAR)'),
  ('manager10-0000-0000-0000-000000000010', 'manager', '55555555-5555-5555-5555-555555555555', 'Divya Kumari (NSSO)'),

  -- Participant Users (for self-registration testing)
  ('partici1-0000-0000-0000-000000000001', 'participant', null, 'Rajesh Participant'),
  ('partici2-0000-0000-0000-000000000002', 'participant', null, 'Anita Participant'),
  ('partici3-0000-0000-0000-000000000003', 'participant', null, 'Mohammed Participant');

-- =============================================================================
-- EVENT ASSIGNMENTS (Assign managers to events)
-- =============================================================================

INSERT INTO public.event_assignments (event_id, user_id, role, agency_id) VALUES
  -- Digital India Summit assignments
  ('e1111111-1111-1111-1111-111111111111', 'manager01-0000-0000-0000-000000000001', 'manager', 'a1111111-1111-1111-1111-111111111111'),
  ('e1111111-1111-1111-1111-111111111111', 'manager02-0000-0000-0000-000000000002', 'manager', 'a1111111-1111-1111-1111-111111111112'),

  -- National eHealth Conference assignments
  ('e2222222-2222-2222-2222-222222222222', 'manager03-0000-0000-0000-000000000003', 'manager', 'a2222222-2222-2222-2222-222222222221'),
  ('e2222222-2222-2222-2222-222222222222', 'manager04-0000-0000-0000-000000000004', 'manager', 'a2222222-2222-2222-2222-222222222222'),

  -- National Education Technology Forum assignments
  ('e3333333-3333-3333-3333-333333333333', 'manager05-0000-0000-0000-000000000005', 'manager', 'a3333333-3333-3333-3333-333333333331'),
  ('e3333333-3333-3333-3333-333333333333', 'manager06-0000-0000-0000-000000000006', 'manager', 'a3333333-3333-3333-3333-333333333332'),

  -- Rural Development Congress assignments
  ('e4444444-4444-4444-4444-444444444444', 'manager07-0000-0000-0000-000000000007', 'manager', 'a4444444-4444-4444-4444-444444444441'),
  ('e4444444-4444-4444-4444-444444444444', 'manager08-0000-0000-0000-000000000008', 'manager', 'a4444444-4444-4444-4444-444444444442'),

  -- AgriTech Innovation Expo assignments
  ('e5555555-5555-5555-5555-555555555555', 'manager09-0000-0000-0000-000000000009', 'manager', 'a5555555-5555-5555-5555-555555555551'),
  ('e5555555-5555-5555-5555-555555555555', 'manager10-0000-0000-0000-000000000010', 'manager', 'a5555555-5555-5555-5555-555555555552'),

  -- Completed Events assignments
  ('e6666666-6666-6666-6666-666666666666', 'manager01-0000-0000-0000-000000000001', 'manager', 'a1111111-1111-1111-1111-111111111111'),
  ('e6666666-6666-6666-6666-666666666666', 'manager06-0000-0000-0000-000000000006', 'manager', 'a3333333-3333-3333-3333-333333333332'),

  ('e7777777-7777-7777-7777-777777777777', 'manager02-0000-0000-0000-000000000002', 'manager', 'a1111111-1111-1111-1111-111111111112'),
  ('e7777777-7777-7777-7777-777777777777', 'manager08-0000-0000-0000-000000000008', 'manager', 'a4444444-4444-4444-4444-444444444442'),

  ('e8888888-8888-8888-8888-888888888888', 'manager03-0000-0000-0000-000000000003', 'manager', 'a2222222-2222-2222-2222-222222222221'),
  ('e8888888-8888-8888-8888-888888888888', 'manager05-0000-0000-0000-000000000005', 'manager', 'a3333333-3333-3333-3333-333333333331'),

  -- Regional Events assignments
  ('e9999999-9999-9999-9999-999999999999', 'manager01-0000-0000-0000-000000000001', 'manager', 'a1111111-1111-1111-1111-111111111111'),
  ('e9999999-9999-9999-9999-999999999999', 'manager02-0000-0000-0000-000000000002', 'manager', 'a1111111-1111-1111-1111-111111111112'),

  ('ea000000-0000-0000-0000-000000000000', 'manager03-0000-0000-0000-000000000003', 'manager', 'a2222222-2222-2222-2222-222222222221'),
  ('ea000000-0000-0000-0000-000000000000', 'manager04-0000-0000-0000-000000000004', 'manager', 'a2222222-2222-2222-2222-222222222222');

-- =============================================================================
-- UPDATE ATTENDANCE RECORDS WITH RECORDED_BY
-- =============================================================================

-- Update attendance records to reference who recorded them
UPDATE public.attendance_records
SET recorded_by = 'manager01-0000-0000-0000-000000000001'
WHERE event_id = 'e6666666-6666-6666-6666-666666666666';

UPDATE public.attendance_records
SET recorded_by = 'manager02-0000-0000-0000-000000000002'
WHERE event_id = 'e7777777-7777-7777-7777-777777777777';

UPDATE public.attendance_records
SET recorded_by = 'manager03-0000-0000-0000-000000000003'
WHERE event_id = 'e8888888-8888-8888-8888-888888888888';

UPDATE public.attendance_records
SET recorded_by = 'manager07-0000-0000-0000-000000000007'
WHERE event_id = 'e4444444-4444-4444-4444-444444444444';

UPDATE public.attendance_records
SET recorded_by = 'manager09-0000-0000-0000-000000000009'
WHERE event_id = 'e5555555-5555-5555-5555-555555555555';

UPDATE public.attendance_records
SET recorded_by = 'manager03-0000-0000-0000-000000000003'
WHERE event_id = 'ea000000-0000-0000-0000-000000000000';

-- =============================================================================
-- UPDATE MEDIA ASSETS WITH UPLOADED_BY
-- =============================================================================

UPDATE public.media_assets
SET uploaded_by = 'manager01-0000-0000-0000-000000000001'
WHERE event_id = 'e6666666-6666-6666-6666-666666666666';

UPDATE public.media_assets
SET uploaded_by = 'manager02-0000-0000-0000-000000000002'
WHERE event_id = 'e7777777-7777-7777-7777-777777777777';

UPDATE public.media_assets
SET uploaded_by = 'manager03-0000-0000-0000-000000000003'
WHERE event_id = 'e8888888-8888-8888-8888-888888888888';

UPDATE public.media_assets
SET uploaded_by = 'manager07-0000-0000-0000-000000000007'
WHERE event_id = 'e4444444-4444-4444-4444-444444444444';

UPDATE public.media_assets
SET uploaded_by = 'manager09-0000-0000-0000-000000000009'
WHERE event_id = 'e5555555-5555-5555-5555-555555555555';

-- =============================================================================
-- DEMO USER CREATION INSTRUCTIONS
-- =============================================================================

/*
To complete the seeding process, create these demo users in Supabase Auth:

ADMIN USERS:
- admin@epcs.gov.in (ID: admin001-0000-0000-0000-000000000001)
- admin2@epcs.gov.in (ID: admin002-0000-0000-0000-000000000002)

MINISTRY USERS:
- meity@epcs.gov.in (ID: ministry1-0000-0000-0000-000000000001)
- health@epcs.gov.in (ID: ministry2-0000-0000-0000-000000000002)
- education@epcs.gov.in (ID: ministry3-0000-0000-0000-000000000003)
- rural@epcs.gov.in (ID: ministry4-0000-0000-0000-000000000004)
- agriculture@epcs.gov.in (ID: ministry5-0000-0000-0000-000000000005)
- skill@epcs.gov.in (ID: ministry6-0000-0000-0000-000000000006)
- women@epcs.gov.in (ID: ministry7-0000-0000-0000-000000000007)
- science@epcs.gov.in (ID: ministry8-0000-0000-0000-000000000008)

MANAGER USERS:
- manager1@epcs.gov.in (ID: manager01-0000-0000-0000-000000000001)
- manager2@epcs.gov.in (ID: manager02-0000-0000-0000-000000000002)
- manager3@epcs.gov.in (ID: manager03-0000-0000-0000-000000000003)
- manager4@epcs.gov.in (ID: manager04-0000-0000-0000-000000000004)
- manager5@epcs.gov.in (ID: manager05-0000-0000-0000-000000000005)
- manager6@epcs.gov.in (ID: manager06-0000-0000-0000-000000000006)
- manager7@epcs.gov.in (ID: manager07-0000-0000-0000-000000000007)
- manager8@epcs.gov.in (ID: manager08-0000-0000-0000-000000000008)
- manager9@epcs.gov.in (ID: manager09-0000-0000-0000-000000000009)
- manager10@epcs.gov.in (ID: manager10-0000-0000-0000-000000000010)

PARTICIPANT USERS:
- participant1@example.com (ID: partici1-0000-0000-0000-000000000001)
- participant2@example.com (ID: partici2-0000-0000-0000-000000000002)
- participant3@example.com (ID: partici3-0000-0000-0000-000000000003)

All users should have password: "password123"

After creating users, their profiles and event assignments will be automatically available.
*/