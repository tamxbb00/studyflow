-- Fixes "Could not choose the best candidate function" (two bump_ai_usage functions exist).
-- Run this whole file once in Supabase > SQL Editor > New query > Run.

-- 1. Remove every existing version of the function.
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'bump_ai_usage'
  loop
    execute 'drop function ' || r.sig || ' cascade';
  end loop;
end $$;

-- 2. Recreate the usage table (it only holds daily counters).
drop table if exists public.ai_usage cascade;
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  calls int not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;

-- 3. One function.
create function public.bump_ai_usage(max_calls int)
returns int language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then return -1; end if;
  insert into public.ai_usage (user_id, day, calls) values (uid, current_date, 0) on conflict do nothing;
  update public.ai_usage set calls = calls + 1
    where user_id = uid and day = current_date and calls < max_calls returning calls into n;
  if n is null then return -1; end if;
  return n;
end $$;
revoke all on function public.bump_ai_usage(int) from public;
grant execute on function public.bump_ai_usage(int) to authenticated;

notify pgrst, 'reload schema';