-- Important questions by unit: students add questions that keep coming in exams, and vote "this was asked".
-- Run this once in the Supabase SQL editor (after 013, which creates is_admin()).
create table if not exists public.important_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_key text not null check (char_length(subject_key) between 1 and 200),  -- for example 'anna:CY25C01'
  unit int not null check (unit between 1 and 5),
  question text not null check (char_length(question) between 5 and 400),
  source_url text check (source_url is null or (char_length(source_url) <= 300 and source_url ~* '^https?://')),
  created_at timestamptz not null default now()
);
create index if not exists important_questions_subject on public.important_questions (subject_key, unit);

create table if not exists public.important_votes (
  question_id uuid not null references public.important_questions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (question_id, user_id)
);

alter table public.important_questions enable row level security;
alter table public.important_votes enable row level security;

drop policy if exists "iq select" on public.important_questions;
drop policy if exists "iq insert own" on public.important_questions;
drop policy if exists "iq delete own or admin" on public.important_questions;
create policy "iq select" on public.important_questions for select to authenticated using (true);
create policy "iq insert own" on public.important_questions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "iq delete own or admin" on public.important_questions for delete to authenticated using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "iv select" on public.important_votes;
drop policy if exists "iv insert own" on public.important_votes;
drop policy if exists "iv delete own" on public.important_votes;
create policy "iv select" on public.important_votes for select to authenticated using (true);
create policy "iv insert own" on public.important_votes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "iv delete own" on public.important_votes for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, delete on public.important_questions to authenticated;
grant select, insert, delete on public.important_votes to authenticated;