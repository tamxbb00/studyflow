-- Step 11: the daily AI limit. Run this whole file once in Supabase > SQL Editor > New query > Run.

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;

drop policy if exists "ai usage select own" on public.ai_usage;
create policy "ai usage select own" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

-- Students cannot write this table directly. They can only call the function below, which adds one use per call.
create or replace function public.bump_ai_usage(max_calls int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  c int;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  insert into public.ai_usage as u (user_id, day, count)
  values (auth.uid(), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = u.count + 1 where u.count < max_calls
  returning count into c;
  return coalesce(c, -1);  -- -1 means the daily limit is used up
end;
$$;

revoke all on function public.bump_ai_usage(int) from public;
grant execute on function public.bump_ai_usage(int) to authenticated;
grant usage on schema public to authenticated;
grant select on public.ai_usage to authenticated;