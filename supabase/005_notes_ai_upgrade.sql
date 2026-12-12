-- Step 12: notes upgrades and saved AI answers. Needs 002_notes.sql first. (The daily limits now live in 004_ai_usage.sql.) Run this whole file once in Supabase > SQL Editor > New query > Run.

-- 1. Notes: store the readable text of each file (for search), and let students rename and move their own notes.
alter table public.notes add column if not exists content text;

drop policy if exists "notes update own" on public.notes;
create policy "notes update own" on public.notes for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant update on public.notes to authenticated;

-- 2. Saved AI answers, so asking the same thing about the same note again is free.
create table if not exists public.ai_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note_id uuid not null references public.notes (id) on delete cascade,
  task text not null,
  lang text not null,
  question text not null default '',
  answer text not null,
  provider text,
  created_at timestamptz not null default now(),
  unique (user_id, note_id, task, lang, question)
);

alter table public.ai_answers enable row level security;

drop policy if exists "ai answers select own" on public.ai_answers;
drop policy if exists "ai answers insert own" on public.ai_answers;
drop policy if exists "ai answers update own" on public.ai_answers;
drop policy if exists "ai answers delete own" on public.ai_answers;
create policy "ai answers select own" on public.ai_answers for select to authenticated using ((select auth.uid()) = user_id);
create policy "ai answers insert own" on public.ai_answers for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "ai answers update own" on public.ai_answers for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "ai answers delete own" on public.ai_answers for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.ai_answers to authenticated;

notify pgrst, 'reload schema';