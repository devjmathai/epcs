-- 0011: Schedule hourly refresh of reporting materialized views (if pg_cron available)

-- On Supabase, extensions live in the "extensions" schema
create extension if not exists pg_cron with schema extensions;

do $cron$
begin
  -- Only proceed if the cron schema exists (pg_cron enabled)
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    -- Avoid duplicate job creation
    if not exists (select 1 from cron.job where jobname = 'refresh_report_mvs_hourly') then
      perform cron.schedule('refresh_report_mvs_hourly', '0 * * * *', 'SELECT public.refresh_report_materialized_views();');
    end if;
  end if;
end
$cron$;
