-- 0008: allow admin/ministry to update event_assignments (e.g., set agency_id)

drop policy if exists "assignments update admin" on public.event_assignments;
drop policy if exists "assignments update ministry" on public.event_assignments;

create policy "assignments update admin" on public.event_assignments
  for update to authenticated
  using (app_claim_role() = 'admin')
  with check (app_claim_role() = 'admin');

create policy "assignments update ministry" on public.event_assignments
  for update to authenticated
  using (
    app_claim_role() = 'ministry' and exists (
      select 1 from public.events e where e.id = event_assignments.event_id and e.ministry_id = app_claim_ministry_id()
    )
  )
  with check (
    app_claim_role() = 'ministry' and exists (
      select 1 from public.events e where e.id = event_assignments.event_id and e.ministry_id = app_claim_ministry_id()
    )
  );

