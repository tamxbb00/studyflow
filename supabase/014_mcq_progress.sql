-- MCQ practice progress: one row each time a student finishes checking a practice quiz for a subject.
-- Run this once in the Supabase SQL editor.
create table if not exists public.mcq_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_key text not null check (char_length(subject_key) between 1 and 200), -- for example 'anna:CY25C01'
  quiz_key text not null check (char_length(quiz_key) between 1 and 64),        -- a short fingerprint, so the same quiz counts once
  created_at timestamptz not null default now(),
  unique (user_id, subject_key, quiz_key)
);

create index if not exists mcq_progress_user on public.mcq_progress (user_id, subject_key);

alter table public.mcq_progress enable row level security;

drop policy if exists "mcq select own" on public.mcq_progress;
drop policy if exists "mcq insert own" on public.mcq_progress;
drop policy if exists "mcq delete own" on public.mcq_progress;

create policy "mcq select own" on public.mcq_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "mcq insert own" on public.mcq_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mcq delete own" on public.mcq_progress for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, delete on public.mcq_progress to authenticated;