-- 0013: User invites table to support code-based invitation acceptance

create table if not exists public.user_invites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  role text not null default 'ministry',
  ministry_id uuid references public.ministries(id) on delete set null,
  code text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz
);

alter table public.user_invites enable row level security;

-- No public policies: only service role (Edge Functions with service key) can access.

create index if not exists user_invites_user_idx on public.user_invites(user_id);
create index if not exists user_invites_code_idx on public.user_invites(code);

