-- 0010: Reporting views and materialized views for faster drilldowns

-- Safety: ensure agency_id exists on event_assignments (should be created in 0005)
alter table if exists public.event_assignments
  add column if not exists agency_id uuid references public.agencies(id) on delete set null;

-- Views (RLS applies through underlying tables)
create or replace view public.v_event_self_registered_counts as
  select r.event_id, count(*)::bigint as self_registered
  from public.registrations r
  group by r.event_id;

create or replace view public.v_event_latest_ai as
  select distinct on (ar.event_id)
    ar.event_id,
    ar.count,
    ar.confidence,
    ar.created_at
  from public.attendance_records ar
  where ar.mode = 'ai'
  order by ar.event_id, ar.created_at desc;

create or replace view public.v_event_ai_by_location as
  select ar.event_id, ar.location_id, sum(ar.count)::bigint as ai_count
  from public.attendance_records ar
  where ar.mode = 'ai'
  group by ar.event_id, ar.location_id;

create or replace view public.v_event_ai_by_agency as
  select ar.event_id, ea.agency_id, sum(ar.count)::bigint as ai_count
  from public.attendance_records ar
  left join public.event_assignments ea
    on ea.event_id = ar.event_id and ea.user_id = ar.recorded_by
  where ar.mode = 'ai'
  group by ar.event_id, ea.agency_id;

-- Optional materialized views
create materialized view if not exists public.mv_event_self_registered_counts as
  select * from public.v_event_self_registered_counts with no data;
create materialized view if not exists public.mv_event_ai_by_location as
  select * from public.v_event_ai_by_location with no data;
create materialized view if not exists public.mv_event_ai_by_agency as
  select * from public.v_event_ai_by_agency with no data;

-- Helpful indexes for materialized views
create index if not exists mv_selfreg_event_idx on public.mv_event_self_registered_counts(event_id);
create index if not exists mv_aibyloc_event_idx on public.mv_event_ai_by_location(event_id);
create index if not exists mv_aibyagency_event_idx on public.mv_event_ai_by_agency(event_id, agency_id);

-- Note: PostgreSQL does not support RLS on materialized views.
-- Do not expose these MVs directly to clients. The reports function uses the normal views above.

-- Refresh helper
create or replace function public.refresh_report_materialized_views() returns void
language plpgsql security definer as $$
begin
  refresh materialized view public.mv_event_self_registered_counts;
  refresh materialized view public.mv_event_ai_by_location;
  refresh materialized view public.mv_event_ai_by_agency;
end;
$$;
