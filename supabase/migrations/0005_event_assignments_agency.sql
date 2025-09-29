-- 0005: Add agency_id to event_assignments for by-agency reporting

alter table public.event_assignments
  add column if not exists agency_id uuid references public.agencies(id) on delete set null;

-- Helpful index for report joins
create index if not exists event_assignments_event_user_idx on public.event_assignments(event_id, user_id);
create index if not exists attendance_records_event_idx on public.attendance_records(event_id);

