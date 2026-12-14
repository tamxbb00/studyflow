-- Assignments: 4 per Anna University subject, each with a due date. Run this once in Supabase > SQL Editor > New query > Run.
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_key text not null check (char_length(subject_key) between 1 and 200), -- for example 'anna:CY25C01'
  subject_title text not null default '' check (char_length(subject_title) <= 200),
  n smallint not null check (n between 1 and 4),
  due date,
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, subject_key, n)
);

create index if not exists assignments_user on public.assignments (user_id, due);

alter table public.assignments enable row level security;

drop policy if exists "assignments select own" on public.assignments;
drop policy if exists "assignments insert own" on public.assignments;
drop policy if exists "assignments update own" on public.assignments;
drop policy if exists "assignments delete own" on public.assignments;
create policy "assignments select own" on public.assignments for select to authenticated using ((select auth.uid()) = user_id);
create policy "assignments insert own" on public.assignments for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "assignments update own" on public.assignments for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "assignments delete own" on public.assignments for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;