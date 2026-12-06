-- Step 8: notes folders. Run this whole file once in Supabase > SQL Editor > New query > Run.

-- 1. A private storage bucket for the files (10 MB per file).
insert into storage.buckets (id, name, public, file_size_limit)
values ('notes', 'notes', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

-- 2. Each student can touch only files inside their own folder (the first part of the path is their user id).
drop policy if exists "notes files select own" on storage.objects;
drop policy if exists "notes files insert own" on storage.objects;
drop policy if exists "notes files delete own" on storage.objects;

create policy "notes files select own" on storage.objects for select to authenticated
  using (bucket_id = 'notes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "notes files insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'notes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "notes files delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'notes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3. The list of notes (one row per file), also private to each student.
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  section text not null,        -- for example '10', '11', '12'
  subject text not null,        -- for example 'maths'
  file_name text not null,      -- the name the student sees
  file_path text not null,      -- where it is stored in the bucket
  file_size bigint not null default 0,
  mime_type text,
  created_at timestamptz not null default now()
);

create index if not exists notes_lookup on public.notes (user_id, section, subject);

alter table public.notes enable row level security;

drop policy if exists "notes select own" on public.notes;
drop policy if exists "notes insert own" on public.notes;
drop policy if exists "notes delete own" on public.notes;

create policy "notes select own" on public.notes for select to authenticated using ((select auth.uid()) = user_id);
create policy "notes insert own" on public.notes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notes delete own" on public.notes for delete to authenticated using ((select auth.uid()) = user_id);

-- New Supabase projects do not give the signed-in role access automatically.
grant usage on schema public to authenticated;
grant select, insert, delete on public.notes to authenticated;