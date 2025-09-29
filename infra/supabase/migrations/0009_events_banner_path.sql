-- 0009: add banner_path to events to persist banner image location

alter table public.events
  add column if not exists banner_path text;

