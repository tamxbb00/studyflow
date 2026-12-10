-- Step 14: flashcards that come back for revision after 1, 3, 7, 14 and 30 days.
-- Run this whole file once in Supabase > SQL Editor > New query > Run.

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  front text not null check (char_length(front) between 1 and 500),
  back text not null check (char_length(back) between 1 and 1000),
  source text not null default '' check (char_length(source) <= 120),
  stage int not null default 0 check (stage between 0 and 4),
  due date not null,
  created_at timestamptz not null default now()
);

create index if not exists flashcards_owner_due on public.flashcards (user_id, due);

alter table public.flashcards enable row level security;

drop policy if exists "flashcards select own" on public.flashcards;
drop policy if exists "flashcards insert own" on public.flashcards;
drop policy if exists "flashcards update own" on public.flashcards;
drop policy if exists "flashcards delete own" on public.flashcards;
create policy "flashcards select own" on public.flashcards for select to authenticated using ((select auth.uid()) = user_id);
create policy "flashcards insert own" on public.flashcards for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "flashcards update own" on public.flashcards for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "flashcards delete own" on public.flashcards for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.flashcards to authenticated;