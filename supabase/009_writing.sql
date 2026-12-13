-- Step 15: answer-writing practice. Each attempt (question, the student's answer and the AI's feedback) is saved privately.
-- Run this whole file once in Supabase > SQL Editor > New query > Run. It is safe to run again.

create table if not exists public.writing_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 1000),
  marks int not null check (marks in (2, 5, 10, 13, 15)),
  answer text not null check (char_length(answer) between 1 and 4000),
  score numeric(4, 1) not null check (score >= 0),
  feedback jsonb not null default '{}'::jsonb,
  seconds int not null default 0 check (seconds between 0 and 86400),
  created_at timestamptz not null default now()
);

create index if not exists writing_attempts_owner_time on public.writing_attempts (user_id, created_at desc);

alter table public.writing_attempts enable row level security;

drop policy if exists "writing select own" on public.writing_attempts;
drop policy if exists "writing insert own" on public.writing_attempts;
drop policy if exists "writing delete own" on public.writing_attempts;
create policy "writing select own" on public.writing_attempts for select to authenticated using ((select auth.uid()) = user_id);
create policy "writing insert own" on public.writing_attempts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "writing delete own" on public.writing_attempts for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, delete on public.writing_attempts to authenticated;

notify pgrst, 'reload schema';