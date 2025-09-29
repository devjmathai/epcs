-- Enable extensions
create extension if not exists pgcrypto;

-- Roles note: use Supabase Auth (auth.users). Application roles managed via JWT claims.

-- Master data
create table if not exists ministries (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  ministry_id uuid not null references ministries(id) on delete cascade
);

-- Generic hierarchical locations (state/district/block)
create table if not exists locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text not null check (level in ('state','district','block')),
  parent_id uuid references locations(id) on delete cascade
);

-- Events
create type event_status as enum ('draft','pending','approved','published','ongoing','completed','archived');

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  ministry_id uuid references ministries(id),
  description text,
  venue text,
  start_at timestamptz,
  end_at timestamptz,
  status event_status not null default 'draft',
  expected_participants integer default 0,
  location_id uuid references locations(id),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

-- Event assignments (managers)
create table if not exists event_assignments (
  event_id uuid references events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null default 'manager',
  primary key (event_id, user_id)
);

-- Participants and registrations
create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  mobile text,
  age integer,
  gender text,
  category text
);

create table if not exists registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  participant_id uuid references participants(id) on delete set null,
  registered_at timestamptz not null default now()
);

-- Media + Attendance
create type attendance_mode as enum ('manual','ai','qr');

create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  storage_path text not null,
  mime_type text,
  gps_lat double precision,
  gps_lng double precision,
  captured_at timestamptz,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists attendance_records (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  mode attendance_mode not null,
  count integer not null,
  confidence numeric,
  location_id uuid references locations(id),
  recorded_by uuid references auth.users(id),
  media_asset_id uuid references media_assets(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists ai_snapshots (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  media_asset_id uuid references media_assets(id) on delete cascade,
  count integer not null,
  confidence numeric,
  created_at timestamptz not null default now()
);

-- RLS
alter table ministries enable row level security;
alter table agencies enable row level security;
alter table locations enable row level security;
alter table events enable row level security;
alter table event_assignments enable row level security;
alter table participants enable row level security;
alter table registrations enable row level security;
alter table media_assets enable row level security;
alter table attendance_records enable row level security;
alter table ai_snapshots enable row level security;

-- Simple open read for now (tighten later)
create policy "public read" on ministries for select using (true);
create policy "public read" on agencies for select using (true);
create policy "public read" on locations for select using (true);
create policy "public read" on events for select using (true);
create policy "public read" on participants for select using (true);
create policy "public read" on registrations for select using (true);
create policy "public read" on media_assets for select using (true);
create policy "public read" on attendance_records for select using (true);
create policy "public read" on ai_snapshots for select using (true);

-- Write policies placeholders (replace with role-based checks)
create policy "authenticated write events" on events for all to authenticated using (auth.role() = 'authenticated') with check (true);
create policy "authenticated write attendance" on attendance_records for all to authenticated using (auth.role() = 'authenticated') with check (true);

