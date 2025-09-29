-- 0003: profiles table and JWT claim fallbacks

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text check (role in ('admin','ministry','manager','participant')),
  ministry_id uuid null
);

alter table public.profiles enable row level security;

-- RLS: user can view and manage own profile; admin (via claim) can manage all
-- Drop existing policies to avoid duplicate errors on re-run
drop policy if exists "profiles select own or admin" on public.profiles;
drop policy if exists "profiles upsert own or admin" on public.profiles;
drop policy if exists "profiles update own or admin" on public.profiles;

create policy "profiles select own or admin" on public.profiles
  for select to authenticated
  using ( (select auth.uid()) = user_id or app_claim_role() = 'admin' );

create policy "profiles upsert own or admin" on public.profiles
  for insert to authenticated
  with check ( (select auth.uid()) = user_id or app_claim_role() = 'admin' );

create policy "profiles update own or admin" on public.profiles
  for update to authenticated
  using ( (select auth.uid()) = user_id or app_claim_role() = 'admin' )
  with check ( (select auth.uid()) = user_id or app_claim_role() = 'admin' );

-- Update claim helpers to fallback to profiles when JWT missing values
create or replace function app_claim_role() returns text
language sql stable as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'app_role'),
    (select role from public.profiles where user_id = auth.uid()),
    ''
  );
$$;

create or replace function app_claim_ministry_id() returns uuid
language sql stable as $$
  select coalesce(
    nullif((auth.jwt() -> 'app_metadata' ->> 'ministry_id'), '')::uuid,
    (select ministry_id from public.profiles where user_id = auth.uid())
  );
$$;
