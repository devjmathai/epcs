-- 0002_roles_and_rls.sql
-- App roles via JWT claims and tighter RLS

-- Helper: safe drop policy
do $$ begin
  -- Drop permissive public read policies from 0001 if present
  execute 'drop policy if exists "public read" on ministries';
  execute 'drop policy if exists "public read" on agencies';
  execute 'drop policy if exists "public read" on locations';
  execute 'drop policy if exists "public read" on events';
  execute 'drop policy if exists "public read" on participants';
  execute 'drop policy if exists "public read" on registrations';
  execute 'drop policy if exists "public read" on media_assets';
  execute 'drop policy if exists "public read" on attendance_records';
  execute 'drop policy if exists "public read" on ai_snapshots';
  -- Drop previous authenticated write placeholders
  execute 'drop policy if exists "authenticated write events" on events';
  execute 'drop policy if exists "authenticated write attendance" on attendance_records';
exception when others then null; end $$;

-- Helper functions to read claims from JWT app_metadata
create or replace function app_claim_role() returns text
language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'app_role'), '');
$$;

create or replace function app_claim_ministry_id() returns uuid
language sql stable as $$
  select nullif((auth.jwt() -> 'app_metadata' ->> 'ministry_id'), '')::uuid;
$$;

-- Convenience boolean helpers
create or replace function is_admin() returns boolean
language sql stable as $$ select app_claim_role() = 'admin'; $$;

create or replace function is_ministry() returns boolean
language sql stable as $$ select app_claim_role() = 'ministry'; $$;

create or replace function is_manager() returns boolean
language sql stable as $$ select app_claim_role() = 'manager'; $$;

create or replace function is_participant() returns boolean
language sql stable as $$ select app_claim_role() = 'participant'; $$;

-- Master data: allow all authenticated to read
create policy "md select authenticated" on ministries for select to authenticated using (true);
create policy "md select authenticated" on agencies for select to authenticated using (true);
create policy "md select authenticated" on locations for select to authenticated using (true);

-- Events RLS
-- Select: admin OR ministry limited to their ministry OR manager assigned OR participant for published/ongoing/completed
create policy "events select by role" on events for select to authenticated using (
  is_admin()
  or (is_ministry() and events.ministry_id = app_claim_ministry_id())
  or (is_manager() and exists (
      select 1 from event_assignments ea
      where ea.event_id = events.id and ea.user_id = auth.uid()
  ))
  or (is_participant() and events.status in ('published','ongoing','completed'))
);

-- Insert: admin OR ministry for their ministry
create policy "events insert admin" on events for insert to authenticated with check (is_admin());
create policy "events insert ministry" on events for insert to authenticated with check (is_ministry() and (ministry_id = app_claim_ministry_id()));

-- Update/Delete: admin OR ministry on own ministry's events
create policy "events update admin" on events for update to authenticated using (is_admin()) with check (true);
create policy "events update ministry" on events for update to authenticated using (is_ministry() and events.ministry_id = app_claim_ministry_id()) with check (true);

create policy "events delete admin" on events for delete to authenticated using (is_admin());
create policy "events delete ministry" on events for delete to authenticated using (is_ministry() and events.ministry_id = app_claim_ministry_id());

-- Event assignments: select for admin/ministry/managers assigned; write only admin/ministry
create policy "assignments select by role" on event_assignments for select to authenticated using (
  is_admin()
  or (is_ministry())
  or (is_manager() and exists (
    select 1 from event_assignments ea2 where ea2.event_id = event_assignments.event_id and ea2.user_id = auth.uid()
  ))
);

create policy "assignments insert admin" on event_assignments for insert to authenticated with check (is_admin());
create policy "assignments insert ministry" on event_assignments for insert to authenticated with check (
  is_ministry() and exists (
    select 1 from events e where e.id = event_assignments.event_id and e.ministry_id = app_claim_ministry_id()
  )
);

create policy "assignments delete admin" on event_assignments for delete to authenticated using (is_admin());
create policy "assignments delete ministry" on event_assignments for delete to authenticated using (
  is_ministry() and exists (
    select 1 from events e where e.id = event_assignments.event_id and e.ministry_id = app_claim_ministry_id()
  )
);

-- Attendance records
-- Select for admin/ministry/managers assigned to the event
create policy "attendance select by role" on attendance_records for select to authenticated using (
  is_admin()
  or (is_ministry() and exists (
    select 1 from events e where e.id = attendance_records.event_id and e.ministry_id = app_claim_ministry_id()
  ))
  or (is_manager() and exists (
    select 1 from event_assignments ea where ea.event_id = attendance_records.event_id and ea.user_id = auth.uid()
  ))
);

-- Insert: admin/ministry; managers can insert for assigned events
create policy "attendance insert admin" on attendance_records for insert to authenticated with check (is_admin());
create policy "attendance insert ministry" on attendance_records for insert to authenticated with check (
  is_ministry() and exists (
    select 1 from events e where e.id = attendance_records.event_id and e.ministry_id = app_claim_ministry_id()
  )
);
create policy "attendance insert manager" on attendance_records for insert to authenticated with check (
  is_manager() and exists (
    select 1 from event_assignments ea where ea.event_id = attendance_records.event_id and ea.user_id = auth.uid()
  )
);

-- AI snapshots mirror attendance rules
create policy "ai_snapshots select by role" on ai_snapshots for select to authenticated using (
  is_admin()
  or (is_ministry() and exists (
    select 1 from events e where e.id = ai_snapshots.event_id and e.ministry_id = app_claim_ministry_id()
  ))
  or (is_manager() and exists (
    select 1 from event_assignments ea where ea.event_id = ai_snapshots.event_id and ea.user_id = auth.uid()
  ))
);
create policy "ai_snapshots insert admin" on ai_snapshots for insert to authenticated with check (is_admin());
create policy "ai_snapshots insert ministry" on ai_snapshots for insert to authenticated with check (
  is_ministry() and exists (
    select 1 from events e where e.id = ai_snapshots.event_id and e.ministry_id = app_claim_ministry_id()
  )
);
create policy "ai_snapshots insert manager" on ai_snapshots for insert to authenticated with check (
  is_manager() and exists (
    select 1 from event_assignments ea where ea.event_id = ai_snapshots.event_id and ea.user_id = auth.uid()
  )
);

-- Media assets read/write similar to attendance
create policy "media select by role" on media_assets for select to authenticated using (
  is_admin()
  or (is_ministry() and exists (
    select 1 from events e where e.id = media_assets.event_id and e.ministry_id = app_claim_ministry_id()
  ))
  or (is_manager() and exists (
    select 1 from event_assignments ea where ea.event_id = media_assets.event_id and ea.user_id = auth.uid()
  ))
);
create policy "media insert admin" on media_assets for insert to authenticated with check (is_admin());
create policy "media insert ministry" on media_assets for insert to authenticated with check (
  is_ministry() and exists (
    select 1 from events e where e.id = media_assets.event_id and e.ministry_id = app_claim_ministry_id()
  )
);
create policy "media insert manager" on media_assets for insert to authenticated with check (
  is_manager() and exists (
    select 1 from event_assignments ea where ea.event_id = media_assets.event_id and ea.user_id = auth.uid()
  )
);

-- Participants & registrations: keep restricted (admin only) for now
create policy "participants select admin" on participants for select to authenticated using (is_admin());
create policy "registrations select admin" on registrations for select to authenticated using (is_admin());
-- Self-registration (participant) can be added later with dedicated endpoint and checks

-- Storage buckets and policies
insert into storage.buckets (id, name, public)
values ('event-banners','event-banners', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('event-media','event-media', false)
on conflict (id) do nothing;

-- Storage policies on storage.objects
create policy if not exists "storage read public banners" on storage.objects
  for select to anon, authenticated using (bucket_id = 'event-banners');

create policy if not exists "storage insert banners authenticated" on storage.objects
  for insert to authenticated with check (bucket_id = 'event-banners');

create policy if not exists "storage read media" on storage.objects
  for select to authenticated using (bucket_id = 'event-media');

create policy if not exists "storage write media authenticated" on storage.objects
  for insert to authenticated with check (bucket_id = 'event-media');

