-- Step 11 (final version): the daily AI limits. One counter per student, per day, per kind of use:
--   'all'  = the AI helper (summaries, quizzes, questions)    'sort' = AI folder sorting
-- Run this whole file in Supabase > SQL Editor > New query > Run. It is safe to run again: it rebuilds the counters.
-- It also fixes the error "Could not choose the best candidate function", which came from two versions of bump_ai_usage.

-- 1. Remove every old version of the functions.
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('bump_ai_usage', 'refund_ai_usage', 'get_ai_usage', 'ai_today')
  loop
    execute 'drop function ' || r.sig || ' cascade';
  end loop;
end $$;

-- 2. The counters.
drop table if exists public.ai_usage cascade;
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  bucket text not null default 'all',
  calls int not null default 0,
  primary key (user_id, day, bucket)
);
alter table public.ai_usage enable row level security;
create policy "ai usage select own" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

-- 3. "Today" is the day in India, so the limits reset at midnight India time.
create function public.ai_today() returns date language sql stable as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- Adds one use. Returns the new count, or -1 when the daily limit is already used up.
create function public.bump_ai_usage(max_calls int, bucket_name text default 'all')
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return -1; end if;
  insert into public.ai_usage as u (user_id, day, bucket, calls) values (auth.uid(), public.ai_today(), bucket_name, 1)
  on conflict (user_id, day, bucket) do update set calls = u.calls + 1 where u.calls < max_calls
  returning calls into n;
  return coalesce(n, -1);
end $$;

-- Gives one use back, for example when no AI service could answer.
create function public.refund_ai_usage(bucket_name text default 'all')
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return 0; end if;
  update public.ai_usage set calls = greatest(calls - 1, 0)
  where user_id = auth.uid() and day = public.ai_today() and bucket = bucket_name returning calls into n;
  return coalesce(n, 0);
end $$;

-- How many uses so far today.
create function public.get_ai_usage(bucket_name text default 'all')
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select calls from public.ai_usage where user_id = auth.uid() and day = public.ai_today() and bucket = bucket_name), 0)
$$;

revoke all on function public.bump_ai_usage(int, text) from public;
revoke all on function public.refund_ai_usage(text) from public;
revoke all on function public.get_ai_usage(text) from public;
grant execute on function public.bump_ai_usage(int, text) to authenticated;
-- Students must not call the refund themselves, or they could reset their own limit.
revoke execute on function public.refund_ai_usage(text) from public, anon, authenticated;
grant execute on function public.get_ai_usage(text) to authenticated;
grant usage on schema public to authenticated;
grant select on public.ai_usage to authenticated;

notify pgrst, 'reload schema';