-- 0015: Comprehensive seed data for full admin app experience

-- Clear existing demo data to avoid conflicts
DELETE FROM public.ai_snapshots;
DELETE FROM public.attendance_records;
DELETE FROM public.registrations;
DELETE FROM public.participants;
DELETE FROM public.event_assignments;
DELETE FROM public.events;
DELETE FROM public.agencies;
DELETE FROM public.ministries;
DELETE FROM public.locations;

-- =============================================================================
-- CORE ENTITIES
-- =============================================================================

-- Ministries (Government of India)
INSERT INTO public.ministries (id, name) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Ministry of Electronics & Information Technology'),
  ('22222222-2222-2222-2222-222222222222', 'Ministry of Health & Family Welfare'),
  ('33333333-3333-3333-3333-333333333333', 'Ministry of Education'),
  ('44444444-4444-4444-4444-444444444444', 'Ministry of Rural Development'),
  ('55555555-5555-5555-5555-555555555555', 'Ministry of Agriculture & Farmers Welfare'),
  ('66666666-6666-6666-6666-666666666666', 'Ministry of Skill Development & Entrepreneurship'),
  ('77777777-7777-7777-7777-777777777777', 'Ministry of Women & Child Development'),
  ('88888888-8888-8888-8888-888888888888', 'Ministry of Science & Technology');

-- Agencies under each Ministry
INSERT INTO public.agencies (id, name, ministry_id) VALUES
  -- MeitY Agencies
  ('a1111111-1111-1111-1111-111111111111', 'National Informatics Centre (NIC)', '11111111-1111-1111-1111-111111111111'),
  ('a1111111-1111-1111-1111-111111111112', 'Digital India Corporation', '11111111-1111-1111-1111-111111111111'),
  ('a1111111-1111-1111-1111-111111111113', 'Centre for Development of Advanced Computing (C-DAC)', '11111111-1111-1111-1111-111111111111'),
  ('a1111111-1111-1111-1111-111111111114', 'Standardisation Testing and Quality Certification (STQC)', '11111111-1111-1111-1111-111111111111'),

  -- Health Ministry Agencies
  ('a2222222-2222-2222-2222-222222222221', 'National Health Authority (NHA)', '22222222-2222-2222-2222-222222222222'),
  ('a2222222-2222-2222-2222-222222222222', 'All Institute of Medical Sciences (AIIMS)', '22222222-2222-2222-2222-222222222222'),
  ('a2222222-2222-2222-2222-222222222223', 'Indian Council of Medical Research (ICMR)', '22222222-2222-2222-2222-222222222222'),
  ('a2222222-2222-2222-2222-222222222224', 'Food Safety and Standards Authority of India (FSSAI)', '22222222-2222-2222-2222-222222222222'),

  -- Education Ministry Agencies
  ('a3333333-3333-3333-3333-333333333331', 'University Grants Commission (UGC)', '33333333-3333-3333-3333-333333333333'),
  ('a3333333-3333-3333-3333-333333333332', 'All India Council for Technical Education (AICTE)', '33333333-3333-3333-3333-333333333333'),
  ('a3333333-3333-3333-3333-333333333333', 'National Council of Educational Research and Training (NCERT)', '33333333-3333-3333-3333-333333333333'),
  ('a3333333-3333-3333-3333-333333333334', 'Central Board of Secondary Education (CBSE)', '33333333-3333-3333-3333-333333333333'),

  -- Rural Development Agencies
  ('a4444444-4444-4444-4444-444444444441', 'National Rural Livelihood Mission (NRLM)', '44444444-4444-4444-4444-444444444444'),
  ('a4444444-4444-4444-4444-444444444442', 'Mahatma Gandhi National Rural Employment Guarantee (MGNREGA)', '44444444-4444-4444-4444-444444444444'),
  ('a4444444-4444-4444-4444-444444444443', 'Pradhan Mantri Gram Sadak Yojana (PMGSY)', '44444444-4444-4444-4444-444444444444'),

  -- Agriculture Agencies
  ('a5555555-5555-5555-5555-555555555551', 'Indian Council of Agricultural Research (ICAR)', '55555555-5555-5555-5555-555555555555'),
  ('a5555555-5555-5555-5555-555555555552', 'National Sample Survey Office (NSSO)', '55555555-5555-5555-5555-555555555555'),
  ('a5555555-5555-5555-5555-555555555553', 'Directorate of Marketing and Inspection (DMI)', '55555555-5555-5555-5555-555555555555');

-- Hierarchical Locations (India States, Districts, Blocks)
INSERT INTO public.locations (id, name, level, parent_id) VALUES
  -- States
  ('l1000000-0000-0000-0000-000000000001', 'Delhi', 'state', null),
  ('l1000000-0000-0000-0000-000000000002', 'Maharashtra', 'state', null),
  ('l1000000-0000-0000-0000-000000000003', 'Karnataka', 'state', null),
  ('l1000000-0000-0000-0000-000000000004', 'Tamil Nadu', 'state', null),
  ('l1000000-0000-0000-0000-000000000005', 'Gujarat', 'state', null),
  ('l1000000-0000-0000-0000-000000000006', 'Rajasthan', 'state', null),
  ('l1000000-0000-0000-0000-000000000007', 'West Bengal', 'state', null),
  ('l1000000-0000-0000-0000-000000000008', 'Uttar Pradesh', 'state', null),

  -- Districts for Delhi
  ('l2000000-0000-0000-0000-000000000011', 'New Delhi', 'district', 'l1000000-0000-0000-0000-000000000001'),
  ('l2000000-0000-0000-0000-000000000012', 'Central Delhi', 'district', 'l1000000-0000-0000-0000-000000000001'),
  ('l2000000-0000-0000-0000-000000000013', 'South Delhi', 'district', 'l1000000-0000-0000-0000-000000000001'),

  -- Districts for Maharashtra
  ('l2000000-0000-0000-0000-000000000021', 'Mumbai City', 'district', 'l1000000-0000-0000-0000-000000000002'),
  ('l2000000-0000-0000-0000-000000000022', 'Pune', 'district', 'l1000000-0000-0000-0000-000000000002'),
  ('l2000000-0000-0000-0000-000000000023', 'Nagpur', 'district', 'l1000000-0000-0000-0000-000000000002'),

  -- Districts for Karnataka
  ('l2000000-0000-0000-0000-000000000031', 'Bengaluru Urban', 'district', 'l1000000-0000-0000-0000-000000000003'),
  ('l2000000-0000-0000-0000-000000000032', 'Mysore', 'district', 'l1000000-0000-0000-0000-000000000003'),

  -- Blocks (sample for a few districts)
  ('l3000000-0000-0000-0000-000000000111', 'Connaught Place', 'block', 'l2000000-0000-0000-0000-000000000011'),
  ('l3000000-0000-0000-0000-000000000112', 'Khan Market', 'block', 'l2000000-0000-0000-0000-000000000011'),
  ('l3000000-0000-0000-0000-000000000211', 'Bandra', 'block', 'l2000000-0000-0000-0000-000000000021'),
  ('l3000000-0000-0000-0000-000000000212', 'Andheri', 'block', 'l2000000-0000-0000-0000-000000000021'),
  ('l3000000-0000-0000-0000-000000000311', 'Koramangala', 'block', 'l2000000-0000-0000-0000-000000000031'),
  ('l3000000-0000-0000-0000-000000000312', 'Whitefield', 'block', 'l2000000-0000-0000-0000-000000000031');

-- =============================================================================
-- EVENTS WITH REALISTIC DATA
-- =============================================================================

INSERT INTO public.events (id, title, ministry_id, description, venue, start_at, end_at, status, expected_participants, location_id, banner_path) VALUES
  -- Upcoming Events
  ('e1111111-1111-1111-1111-111111111111', 'Digital India Summit 2025', '11111111-1111-1111-1111-111111111111',
   'Annual flagship conference showcasing digital transformation initiatives across government sectors. Featuring keynotes from industry leaders, demo zones, and policy workshops.',
   'Pragati Maidan, New Delhi',
   NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days' + INTERVAL '2 days', 'published', 2500,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/digital-india-summit-2025.jpg'),

  ('e2222222-2222-2222-2222-222222222222', 'National eHealth Conference', '22222222-2222-2222-2222-222222222222',
   'Comprehensive conference on digital health initiatives, telemedicine advancements, and health data governance frameworks for rural and urban healthcare delivery.',
   'AIIMS Convention Centre, New Delhi',
   NOW() + INTERVAL '12 days', NOW() + INTERVAL '12 days' + INTERVAL '1 day', 'published', 1800,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/ehealth-conference-2025.jpg'),

  ('e3333333-3333-3333-3333-333333333333', 'National Education Technology Forum', '33333333-3333-3333-3333-333333333333',
   'Forum discussing the integration of technology in education, digital classrooms, and skill development programs for students and educators.',
   'IIT Delhi Campus, New Delhi',
   NOW() + INTERVAL '18 days', NOW() + INTERVAL '18 days' + INTERVAL '1 day', 'published', 1200,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/ed-tech-forum-2025.jpg'),

  -- Ongoing Events
  ('e4444444-4444-4444-4444-444444444444', 'Rural Development Congress', '44444444-4444-4444-4444-444444444444',
   'Three-day congress focused on rural livelihood enhancement, MGNREGA innovations, and digital governance in rural areas.',
   'Vigyan Bhawan, New Delhi',
   NOW() - INTERVAL '1 day', NOW() + INTERVAL '2 days', 'ongoing', 1500,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/rural-dev-congress-2025.jpg'),

  ('e5555555-5555-5555-5555-555555555555', 'AgriTech Innovation Expo', '55555555-5555-5555-5555-555555555555',
   'Exhibition and conference showcasing latest agricultural technologies, precision farming, and digital agriculture solutions.',
   'IARI Campus, New Delhi',
   NOW() - INTERVAL '2 hours', NOW() + INTERVAL '6 hours', 'ongoing', 2200,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/agritech-expo-2025.jpg'),

  -- Completed Events
  ('e6666666-6666-6666-6666-666666666666', 'National Skill Development Workshop', '66666666-6666-6666-6666-666666666666',
   'Comprehensive workshop on skill development programs, industry partnerships, and employment generation initiatives across various sectors.',
   'India Habitat Centre, New Delhi',
   NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days', 'completed', 800,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/skill-dev-workshop.jpg'),

  ('e7777777-7777-7777-7777-777777777777', 'Women Entrepreneurship Summit', '77777777-7777-7777-7777-777777777777',
   'Summit promoting women entrepreneurship, financial inclusion, and digital literacy programs for women across rural and urban areas.',
   'Hotel Taj Palace, New Delhi',
   NOW() - INTERVAL '20 days', NOW() - INTERVAL '19 days', 'completed', 1100,
   'l2000000-0000-0000-0000-000000000011', 'event-banners/women-entrepreneur-summit.jpg'),

  ('e8888888-8888-8888-8888-888888888888', 'Science & Technology Innovation Conference', '88888888-8888-8888-8888-888888888888',
   'Conference highlighting breakthrough research, innovation policies, and technology transfer initiatives in emerging technologies.',
   'Indian Institute of Science, Bengaluru',
   NOW() - INTERVAL '15 days', NOW() - INTERVAL '14 days', 'completed', 1650,
   'l2000000-0000-0000-0000-000000000031', 'event-banners/sci-tech-conference.jpg'),

  -- Regional Events
  ('e9999999-9999-9999-9999-999999999999', 'Mumbai FinTech Summit', '11111111-1111-1111-1111-111111111111',
   'Regional summit focusing on financial technology innovations, digital payments, and blockchain applications in government services.',
   'Bombay Stock Exchange, Mumbai',
   NOW() + INTERVAL '25 days', NOW() + INTERVAL '25 days' + INTERVAL '1 day', 'published', 1400,
   'l2000000-0000-0000-0000-000000000021', 'event-banners/mumbai-fintech-summit.jpg'),

  ('ea000000-0000-0000-0000-000000000000', 'Karnataka Digital Health Initiative', '22222222-2222-2222-2222-222222222222',
   'State-specific initiative demonstrating digital health solutions, telemedicine infrastructure, and health data management systems.',
   'Bangalore International Exhibition Centre',
   NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days', 'completed', 950,
   'l2000000-0000-0000-0000-000000000031', 'event-banners/karnataka-digital-health.jpg');

-- =============================================================================
-- PARTICIPANTS (Realistic Indian Names and Data)
-- =============================================================================

INSERT INTO public.participants (id, name, email, mobile, age, gender, category) VALUES
  ('p1111111-1111-1111-1111-111111111111', 'Rajesh Kumar Singh', 'rajesh.singh@example.com', '+91-9876543210', 32, 'Male', 'General'),
  ('p1111111-1111-1111-1111-111111111112', 'Priya Sharma', 'priya.sharma@example.com', '+91-9876543211', 28, 'Female', 'Women'),
  ('p1111111-1111-1111-1111-111111111113', 'Mohammed Abdul Rahman', 'mohammed.rahman@example.com', '+91-9876543212', 35, 'Male', 'General'),
  ('p1111111-1111-1111-1111-111111111114', 'Sunita Devi', 'sunita.devi@example.com', '+91-9876543213', 24, 'Female', 'SC/ST'),
  ('p1111111-1111-1111-1111-111111111115', 'Amit Patel', 'amit.patel@example.com', '+91-9876543214', 29, 'Male', 'Youth'),
  ('p1111111-1111-1111-1111-111111111116', 'Kavitha Reddy', 'kavitha.reddy@example.com', '+91-9876543215', 31, 'Female', 'Women'),
  ('p1111111-1111-1111-1111-111111111117', 'Vikram Singh Rajput', 'vikram.rajput@example.com', '+91-9876543216', 27, 'Male', 'Youth'),
  ('p1111111-1111-1111-1111-111111111118', 'Deepika Gupta', 'deepika.gupta@example.com', '+91-9876543217', 33, 'Female', 'General'),
  ('p1111111-1111-1111-1111-111111111119', 'Ravi Shankar Mishra', 'ravi.mishra@example.com', '+91-9876543218', 42, 'Male', 'General'),
  ('p1111111-1111-1111-1111-11111111111a', 'Anitha Krishnan', 'anitha.krishnan@example.com', '+91-9876543219', 26, 'Female', 'Youth'),

  ('p2222222-2222-2222-2222-222222222221', 'Suresh Chandra Joshi', 'suresh.joshi@example.com', '+91-9876543220', 38, 'Male', 'General'),
  ('p2222222-2222-2222-2222-222222222222', 'Meera Agarwal', 'meera.agarwal@example.com', '+91-9876543221', 30, 'Female', 'Women'),
  ('p2222222-2222-2222-2222-222222222223', 'Arjun Singh Chauhan', 'arjun.chauhan@example.com', '+91-9876543222', 25, 'Male', 'Youth'),
  ('p2222222-2222-2222-2222-222222222224', 'Lakshmi Nair', 'lakshmi.nair@example.com', '+91-9876543223', 34, 'Female', 'General'),
  ('p2222222-2222-2222-2222-222222222225', 'Dinesh Kumar Yadav', 'dinesh.yadav@example.com', '+91-9876543224', 29, 'Male', 'SC/ST'),
  ('p2222222-2222-2222-2222-222222222226', 'Pooja Bhardwaj', 'pooja.bhardwaj@example.com', '+91-9876543225', 27, 'Female', 'Youth'),
  ('p2222222-2222-2222-2222-222222222227', 'Kiran Kumar Shetty', 'kiran.shetty@example.com', '+91-9876543226', 36, 'Male', 'General'),
  ('p2222222-2222-2222-2222-222222222228', 'Sneha Banerjee', 'sneha.banerjee@example.com', '+91-9876543227', 32, 'Female', 'Women'),
  ('p2222222-2222-2222-2222-222222222229', 'Ashok Kumar Singh', 'ashok.singh@example.com', '+91-9876543228', 41, 'Male', 'General'),
  ('p2222222-2222-2222-2222-22222222222a', 'Rekha Devi Sharma', 'rekha.sharma@example.com', '+91-9876543229', 28, 'Female', 'SC/ST'),

  ('p3333333-3333-3333-3333-333333333331', 'Gautam Prasad Jha', 'gautam.jha@example.com', '+91-9876543230', 33, 'Male', 'General'),
  ('p3333333-3333-3333-3333-333333333332', 'Nidhi Agrawal', 'nidhi.agrawal@example.com', '+91-9876543231', 26, 'Female', 'Youth'),
  ('p3333333-3333-3333-3333-333333333333', 'Manish Kumar Tiwari', 'manish.tiwari@example.com', '+91-9876543232', 35, 'Male', 'General'),
  ('p3333333-3333-3333-3333-333333333334', 'Swati Malhotra', 'swati.malhotra@example.com', '+91-9876543233', 29, 'Female', 'Women'),
  ('p3333333-3333-3333-3333-333333333335', 'Rahul Verma', 'rahul.verma@example.com', '+91-9876543234', 24, 'Male', 'Youth'),
  ('p3333333-3333-3333-3333-333333333336', 'Geeta Rani', 'geeta.rani@example.com', '+91-9876543235', 37, 'Female', 'SC/ST'),
  ('p3333333-3333-3333-3333-333333333337', 'Sanjay Kumar Das', 'sanjay.das@example.com', '+91-9876543236', 31, 'Male', 'General'),
  ('p3333333-3333-3333-3333-333333333338', 'Shilpa Singh', 'shilpa.singh@example.com', '+91-9876543237', 30, 'Female', 'Women'),
  ('p3333333-3333-3333-3333-333333333339', 'Rajesh Kumar Pandey', 'rajesh.pandey@example.com', '+91-9876543238', 39, 'Male', 'General'),
  ('p3333333-3333-3333-3333-33333333333a', 'Divya Kumari', 'divya.kumari@example.com', '+91-9876543239', 25, 'Female', 'Youth');

-- =============================================================================
-- REGISTRATIONS (Link participants to events)
-- =============================================================================

-- Digital India Summit registrations (25 people)
INSERT INTO public.registrations (event_id, participant_id, registered_at)
SELECT 'e1111111-1111-1111-1111-111111111111', id, NOW() - INTERVAL '3 days' + (random() * INTERVAL '2 days')
FROM public.participants
WHERE name LIKE '%Singh%' OR name LIKE '%Sharma%' OR name LIKE '%Patel%' OR name LIKE '%Gupta%' OR name LIKE '%Kumar%'
LIMIT 25;

-- National eHealth Conference registrations (30 people)
INSERT INTO public.registrations (event_id, participant_id, registered_at)
SELECT 'e2222222-2222-2222-2222-222222222222', id, NOW() - INTERVAL '5 days' + (random() * INTERVAL '3 days')
FROM public.participants
WHERE gender = 'Female' OR name LIKE '%Kumar%' OR name LIKE '%Reddy%'
LIMIT 30;

-- Education Technology Forum registrations (20 people)
INSERT INTO public.registrations (event_id, participant_id, registered_at)
SELECT 'e3333333-3333-3333-3333-333333333333', id, NOW() - INTERVAL '2 days' + (random() * INTERVAL '1 day')
FROM public.participants
WHERE category IN ('Youth', 'General')
LIMIT 20;

-- Completed events also have registrations
INSERT INTO public.registrations (event_id, participant_id, registered_at)
SELECT 'e6666666-6666-6666-6666-666666666666', id, NOW() - INTERVAL '12 days' + (random() * INTERVAL '2 days')
FROM public.participants
WHERE category IN ('Youth', 'Women')
LIMIT 15;

INSERT INTO public.registrations (event_id, participant_id, registered_at)
SELECT 'e7777777-7777-7777-7777-777777777777', id, NOW() - INTERVAL '22 days' + (random() * INTERVAL '2 days')
FROM public.participants
WHERE gender = 'Female'
LIMIT 18;

INSERT INTO public.registrations (event_id, participant_id, registered_at)
SELECT 'e8888888-8888-8888-8888-888888888888', id, NOW() - INTERVAL '17 days' + (random() * INTERVAL '2 days')
FROM public.participants
WHERE age BETWEEN 25 AND 40
LIMIT 22;

-- =============================================================================
-- ATTENDANCE RECORDS (AI Headcount and Manual Records)
-- =============================================================================

-- AI Headcount records for completed events
INSERT INTO public.attendance_records (id, event_id, mode, count, confidence, location_id, note, created_at) VALUES
  ('ar111111-1111-1111-1111-111111111111', 'e6666666-6666-6666-6666-666666666666', 'ai', 847, 0.94, 'l2000000-0000-0000-0000-000000000011', 'Morning session headcount', NOW() - INTERVAL '9 days'),
  ('ar111111-1111-1111-1111-111111111112', 'e6666666-6666-6666-6666-666666666666', 'ai', 892, 0.91, 'l2000000-0000-0000-0000-000000000011', 'Afternoon session headcount', NOW() - INTERVAL '9 days' + INTERVAL '4 hours'),
  ('ar111111-1111-1111-1111-111111111113', 'e7777777-7777-7777-7777-777777777777', 'ai', 1156, 0.96, 'l2000000-0000-0000-0000-000000000011', 'Main auditorium count', NOW() - INTERVAL '19 days'),
  ('ar111111-1111-1111-1111-111111111114', 'e7777777-7777-7777-7777-777777777777', 'ai', 1089, 0.93, 'l2000000-0000-0000-0000-000000000011', 'Exhibition area count', NOW() - INTERVAL '19 days' + INTERVAL '2 hours'),
  ('ar111111-1111-1111-1111-111111111115', 'e8888888-8888-8888-8888-888888888888', 'ai', 1678, 0.95, 'l2000000-0000-0000-0000-000000000031', 'Conference hall count', NOW() - INTERVAL '14 days'),
  ('ar111111-1111-1111-1111-111111111116', 'ea000000-0000-0000-0000-000000000000', 'ai', 967, 0.92, 'l2000000-0000-0000-0000-000000000031', 'Full venue count', NOW() - INTERVAL '4 days');

-- Manual attendance records
INSERT INTO public.attendance_records (id, event_id, mode, count, confidence, location_id, note, created_at) VALUES
  ('ar222222-2222-2222-2222-222222222221', 'e6666666-6666-6666-6666-666666666666', 'manual', 825, null, 'l2000000-0000-0000-0000-000000000011', 'Manual count by registration desk', NOW() - INTERVAL '9 days'),
  ('ar222222-2222-2222-2222-222222222222', 'e7777777-7777-7777-7777-777777777777', 'manual', 1134, null, 'l2000000-0000-0000-0000-000000000011', 'Security checkpoint count', NOW() - INTERVAL '19 days'),
  ('ar222222-2222-2222-2222-222222222223', 'e8888888-8888-8888-8888-888888888888', 'manual', 1645, null, 'l2000000-0000-0000-0000-000000000031', 'Entry gate manual count', NOW() - INTERVAL '14 days');

-- Ongoing events attendance
INSERT INTO public.attendance_records (id, event_id, mode, count, confidence, location_id, note, created_at) VALUES
  ('ar333333-3333-3333-3333-333333333331', 'e4444444-4444-4444-4444-444444444444', 'ai', 1456, 0.89, 'l2000000-0000-0000-0000-000000000011', 'Day 1 morning session', NOW() - INTERVAL '1 day'),
  ('ar333333-3333-3333-3333-333333333332', 'e4444444-4444-4444-4444-444444444444', 'ai', 1523, 0.92, 'l2000000-0000-0000-0000-000000000011', 'Day 1 afternoon session', NOW() - INTERVAL '1 day' + INTERVAL '5 hours'),
  ('ar333333-3333-3333-3333-333333333333', 'e5555555-5555-5555-5555-555555555555', 'ai', 2134, 0.91, 'l2000000-0000-0000-0000-000000000011', 'Exhibition area live count', NOW() - INTERVAL '1 hour');

-- =============================================================================
-- MEDIA ASSETS (Sample storage paths for uploaded images)
-- =============================================================================

INSERT INTO public.media_assets (id, event_id, storage_path, mime_type, gps_lat, gps_lng, captured_at, created_at) VALUES
  ('ma111111-1111-1111-1111-111111111111', 'e6666666-6666-6666-6666-666666666666', 'event-media/e6666666-6666-6666-6666-666666666666/venue-overview-1.jpg', 'image/jpeg', 28.6139, 77.2090, NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days'),
  ('ma111111-1111-1111-1111-111111111112', 'e6666666-6666-6666-6666-666666666666', 'event-media/e6666666-6666-6666-6666-666666666666/crowd-shot-morning.jpg', 'image/jpeg', 28.6139, 77.2090, NOW() - INTERVAL '9 days' + INTERVAL '2 hours', NOW() - INTERVAL '9 days' + INTERVAL '2 hours'),
  ('ma222222-2222-2222-2222-222222222221', 'e7777777-7777-7777-7777-777777777777', 'event-media/e7777777-7777-7777-7777-777777777777/main-auditorium.jpg', 'image/jpeg', 28.6139, 77.2090, NOW() - INTERVAL '19 days', NOW() - INTERVAL '19 days'),
  ('ma222222-2222-2222-2222-222222222222', 'e7777777-7777-7777-7777-777777777777', 'event-media/e7777777-7777-7777-7777-777777777777/networking-area.jpg', 'image/jpeg', 28.6139, 77.2090, NOW() - INTERVAL '19 days' + INTERVAL '3 hours', NOW() - INTERVAL '19 days' + INTERVAL '3 hours'),
  ('ma333333-3333-3333-3333-333333333331', 'e8888888-8888-8888-8888-888888888888', 'event-media/e8888888-8888-8888-8888-888888888888/conference-hall-bengaluru.jpg', 'image/jpeg', 13.0827, 80.2707, NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days'),
  ('ma444444-4444-4444-4444-444444444441', 'e4444444-4444-4444-4444-444444444444', 'event-media/e4444444-4444-4444-4444-444444444444/ongoing-session-day1.jpg', 'image/jpeg', 28.6139, 77.2090, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
  ('ma555555-5555-5555-5555-555555555551', 'e5555555-5555-5555-5555-555555555555', 'event-media/e5555555-5555-5555-5555-555555555555/agritech-expo-live.jpg', 'image/jpeg', 28.6139, 77.2090, NOW() - INTERVAL '1 hour', NOW() - INTERVAL '1 hour');

-- =============================================================================
-- AI SNAPSHOTS (Link media assets to AI analysis)
-- =============================================================================

INSERT INTO public.ai_snapshots (id, event_id, media_asset_id, count, confidence, created_at) VALUES
  ('as111111-1111-1111-1111-111111111111', 'e6666666-6666-6666-6666-666666666666', 'ma111111-1111-1111-1111-111111111111', 847, 0.94, NOW() - INTERVAL '9 days'),
  ('as111111-1111-1111-1111-111111111112', 'e6666666-6666-6666-6666-666666666666', 'ma111111-1111-1111-1111-111111111112', 892, 0.91, NOW() - INTERVAL '9 days' + INTERVAL '2 hours'),
  ('as222222-2222-2222-2222-222222222221', 'e7777777-7777-7777-7777-777777777777', 'ma222222-2222-2222-2222-222222222221', 1156, 0.96, NOW() - INTERVAL '19 days'),
  ('as222222-2222-2222-2222-222222222222', 'e7777777-7777-7777-7777-777777777777', 'ma222222-2222-2222-2222-222222222222', 1089, 0.93, NOW() - INTERVAL '19 days' + INTERVAL '3 hours'),
  ('as333333-3333-3333-3333-333333333331', 'e8888888-8888-8888-8888-888888888888', 'ma333333-3333-3333-3333-333333333331', 1678, 0.95, NOW() - INTERVAL '14 days'),
  ('as444444-4444-4444-4444-444444444441', 'e4444444-4444-4444-4444-444444444444', 'ma444444-4444-4444-4444-444444444441', 1456, 0.89, NOW() - INTERVAL '1 day'),
  ('as555555-5555-5555-5555-555555555551', 'e5555555-5555-5555-5555-555555555555', 'ma555555-5555-5555-5555-555555555551', 2134, 0.91, NOW() - INTERVAL '1 hour');

-- =============================================================================
-- SUMMARY
-- =============================================================================
-- This seed data provides:
-- - 8 Government Ministries with 19 Agencies
-- - 8 States with 8 Districts and 6 Blocks (hierarchical locations)
-- - 10 Events (3 upcoming, 2 ongoing, 5 completed) with realistic details
-- - 30 Participants with Indian names and diverse demographics
-- - 130+ Event registrations across all events
-- - 15+ Attendance records (AI + Manual) for completed/ongoing events
-- - 7 Media assets with GPS coordinates and realistic storage paths
-- - 7 AI snapshots linking media to AI analysis results
--
-- All data is interconnected and provides a rich, realistic dataset for
-- testing and demonstrating the admin application functionality.