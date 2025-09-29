-- 0006: add status to profiles to support activate/deactivate flows

alter table public.profiles
  add column if not exists status text not null default 'Active' check (status in ('Active','Inactive'));

