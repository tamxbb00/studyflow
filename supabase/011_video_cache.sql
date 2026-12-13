    -- Step 17: the shared cache for Learn videos, so the free YouTube quota lasts.
-- Run this whole file once in Supabase > SQL Editor > New query > Run. It is safe to run again.
-- Only the server (service_role) can read or write it. Students never touch this table directly.

create table if not exists public.video_cache (
  cache_key text primary key,
  results jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.video_cache enable row level security;
revoke all on public.video_cache from anon, authenticated;
grant all on public.video_cache to service_role;

notify pgrst, 'reload schema';