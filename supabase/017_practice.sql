-- Step 17: "My practice" in Important questions: a student's own question list for a subject (typed, or read from a photo or PDF),
-- with marks, a written answer, an optional answer key, and a tick when it is done. Also the optional notes a student uploads for a subject.
-- Run this whole file once in Supabase > SQL Editor > New query > Run. It is safe to run again.

create table if not exists public.practice_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_key text not null check (char_length(subject_key) between 1 and 200),
  subject_title text not null default '' check (char_length(subject_title) <= 200),
  question text not null check (char_length(question) between 5 and 600),
  marks int not null default 2 check (marks between 1 and 20),
  answer_key text not null default '' check (char_length(answer_key) <= 6000),
  my_answer text not null default '' check (char_length(my_answer) <= 8000),
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists practice_questions_user on public.practice_questions (user_id, subject_key, done);

create table if not exists public.practice_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_key text not null check (char_length(subject_key) between 1 and 200),
  content text not null default '' check (char_length(content) <= 12000),
  updated_at timestamptz not null default now(),
  primary key (user_id, subject_key)
);

alter table public.practice_questions enable row level security;
alter table public.practice_notes enable row level security;

drop policy if exists "pq select own" on public.practice_questions;
drop policy if exists "pq insert own" on public.practice_questions;
drop policy if exists "pq update own" on public.practice_questions;
drop policy if exists "pq delete own" on public.practice_questions;
create policy "pq select own" on public.practice_questions for select to authenticated using ((select auth.uid()) = user_id);
create policy "pq insert own" on public.practice_questions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "pq update own" on public.practice_questions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "pq delete own" on public.practice_questions for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "pn select own" on public.practice_notes;
drop policy if exists "pn insert own" on public.practice_notes;
drop policy if exists "pn update own" on public.practice_notes;
drop policy if exists "pn delete own" on public.practice_notes;
create policy "pn select own" on public.practice_notes for select to authenticated using ((select auth.uid()) = user_id);
create policy "pn insert own" on public.practice_notes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "pn update own" on public.practice_notes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "pn delete own" on public.practice_notes for delete to authenticated using ((select auth.uid()) = user_id);

-- A student can hold at most 300 practice questions in total.
create or replace function public.practice_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.practice_questions where user_id = auth.uid()) >= 300 then raise exception 'practice_full'; end if;
  return new;
end $$;
drop trigger if exists practice_limit on public.practice_questions;
create trigger practice_limit before insert on public.practice_questions for each row execute function public.practice_limit();

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.practice_questions to authenticated;
grant select, insert, update, delete on public.practice_notes to authenticated;
revoke all on public.practice_questions, public.practice_notes from anon;

notify pgrst, 'reload schema';