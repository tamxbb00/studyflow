-- Step 13: daily tasks, and "delete my account". Run this whole file once in Supabase > SQL Editor > New query > Run.

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  day date not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tasks_owner_day on public.tasks (user_id, day);

alter table public.tasks enable row level security;

drop policy if exists "tasks select own" on public.tasks;
drop policy if exists "tasks insert own" on public.tasks;
drop policy if exists "tasks update own" on public.tasks;
drop policy if exists "tasks delete own" on public.tasks;
create policy "tasks select own" on public.tasks for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks insert own" on public.tasks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks update own" on public.tasks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tasks delete own" on public.tasks for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

-- Lets a student delete their own account. Everything they own (profile, notes, folders, tasks, saved answers, usage)
-- is removed with it, because those tables point at auth.users with "on delete cascade".
-- The app deletes the stored files first, because files live in Storage and not in these tables.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;