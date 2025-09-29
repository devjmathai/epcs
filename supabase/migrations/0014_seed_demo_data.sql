-- 0014: Seed demo data for local development

-- Ministries (names are unique)
insert into public.ministries (name)
values
  ('IT & Electronics'),
  ('Health & Family Welfare'),
  ('Education')
on conflict (name) do nothing;

-- Agencies
insert into public.agencies (name, ministry_id)
select 'National Informatics Centre (NIC)', m.id from public.ministries m where m.name = 'IT & Electronics'
on conflict do nothing;
insert into public.agencies (name, ministry_id)
select 'Digital India Corporation', m.id from public.ministries m where m.name = 'IT & Electronics'
on conflict do nothing;
insert into public.agencies (name, ministry_id)
select 'National Health Authority', m.id from public.ministries m where m.name = 'Health & Family Welfare'
on conflict do nothing;
insert into public.agencies (name, ministry_id)
select 'University Grants Commission (UGC)', m.id from public.ministries m where m.name = 'Education'
on conflict do nothing;

-- Events
-- Helper timestamps
with vars as (
  select
    now() as now,
    (now() + interval '15 days') as future_15,
    (now() + interval '25 days') as future_25,
    (now() - interval '15 days') as past_15,
    (now() - interval '30 days') as past_30
)
insert into public.events (title, ministry_id, description, venue, start_at, end_at, status, expected_participants)
select 'Digital India Summit', m.id, 'A summit on the future of Digital India.', 'Pragati Maidan, New Delhi', v.future_15, v.future_15 + interval '2 hours', 'published', 500
from public.ministries m cross join vars v where m.name = 'IT & Electronics'
on conflict do nothing;

with vars as (
  select now() as now
)
insert into public.events (title, ministry_id, description, venue, start_at, end_at, status, expected_participants)
select 'National Health Conference', m.id, 'Advancements in public health.', 'BKC, Mumbai', v.now, v.now + interval '3 hours', 'ongoing', 1200
from public.ministries m cross join vars v where m.name = 'Health & Family Welfare'
on conflict do nothing;

with vars as (
  select (now() - interval '15 days') as past_15
)
insert into public.events (title, ministry_id, description, venue, start_at, end_at, status, expected_participants)
select 'Skill Development Workshop', m.id, 'Workshop for upskilling youth.', 'IISC, Bengaluru', v.past_15, v.past_15 + interval '1 day', 'completed', 300
from public.ministries m cross join vars v where m.name = 'Education'
on conflict do nothing;

-- Participants
insert into public.participants (name, email, mobile, age, gender, category)
values
  ('Ravi Kumar', 'ravi.k@example.com', '9123456780', 28, 'Male', 'Youth'),
  ('Sunita Patil', 'sunita.p@example.com', '9123456781', 35, 'Female', 'Women'),
  ('Amit Singh', 'amit.s@example.com', '9123456782', 42, 'Male', 'General')
on conflict do nothing;

-- Registrations (link to the seeded events)
insert into public.registrations (event_id, participant_id)
select e.id, p.id
from public.events e
join public.participants p on p.email in ('ravi.k@example.com','sunita.p@example.com')
where e.title = 'Digital India Summit'
on conflict do nothing;

insert into public.registrations (event_id, participant_id)
select e.id, p.id
from public.events e
join public.participants p on p.email = 'amit.s@example.com'
where e.title = 'National Health Conference'
on conflict do nothing;

-- AI attendance records (mode = 'ai')
insert into public.attendance_records (event_id, mode, count, confidence)
select e.id, 'ai', 1150, 0.92 from public.events e where e.title = 'National Health Conference'
on conflict do nothing;

insert into public.attendance_records (event_id, mode, count, confidence)
select e.id, 'ai', 312, 0.98 from public.events e where e.title = 'Skill Development Workshop'
on conflict do nothing;

