-- Allow admin (via app_claim_role()) to manage ministries and agencies

drop policy if exists "md select authenticated" on ministries;
drop policy if exists "md select authenticated" on agencies;

-- Select for authenticated users
create policy "md select authenticated" on ministries for select to authenticated using (true);
create policy "md select authenticated" on agencies for select to authenticated using (true);

-- Admin write policies
drop policy if exists "ministries admin write" on ministries;
create policy "ministries admin write" on ministries for all to authenticated using (app_claim_role() = 'admin') with check (app_claim_role() = 'admin');

drop policy if exists "agencies admin write" on agencies;
create policy "agencies admin write" on agencies for all to authenticated using (app_claim_role() = 'admin') with check (app_claim_role() = 'admin');

