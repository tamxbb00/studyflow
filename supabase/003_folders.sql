-- Step 10: the student's own subject folders (My Subjects). Run this whole file once in Supabase > SQL Editor > New query > Run.

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  keywords text not null default '' check (char_length(keywords) <= 5000),  -- syllabus words the student pasted, plus words learned from their files
  created_at timestamptz not null default now()
);

create index if not exists folders_owner on public.folders (user_id, created_at);

alter table public.folders enable row level security;

drop policy if exists "folders select own" on public.folders;
drop policy if exists "folders insert own" on public.folders;
drop policy if exists "folders update own" on public.folders;
drop policy if exists "folders delete own" on public.folders;

create policy "folders select own" on public.folders for select to authenticated using ((select auth.uid()) = user_id);
create policy "folders insert own" on public.folders for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "folders update own" on public.folders for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "folders delete own" on public.folders for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.folders to authenticated;