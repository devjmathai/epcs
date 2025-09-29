-- 0007: add full_name column to profiles for display purposes

alter table public.profiles
  add column if not exists full_name text;

