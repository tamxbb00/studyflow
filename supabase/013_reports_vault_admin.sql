-- Step 19: report button, "new in my groups" counters, private vault (encrypted files) and the owner usage page.
-- Run this whole file once in Supabase > SQL Editor > New query > Run. Safe to run again.
-- Needs 004_ai_usage.sql and 012_groups.sql to be run first.

-- ============ 1. Reports (a classmate reports a group file or a whole group) ============
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  file_id uuid references public.group_files (id) on delete cascade,
  target_name text not null default '' check (char_length(target_name) <= 200),
  reason text not null check (reason in ('wrong', 'copyright', 'abuse', 'other')),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create unique index if not exists reports_once on public.reports (reporter_id, group_id, coalesce(file_id, '00000000-0000-0000-0000-000000000000'::uuid));
alter table public.reports enable row level security;
-- No policies on purpose: students only write through report_item(), and only the owner reads (admin_reports()).

create or replace function public.report_item(gid uuid, fid uuid, why text, details text default '') returns void
language plpgsql security definer set search_path = public as $$
declare tname text := '';
begin
  if auth.uid() is null then raise exception 'signin'; end if;
  if not public.is_group_member(gid) then raise exception 'not_found'; end if;
  if (select count(*) from public.reports where reporter_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many_reports'; end if;
  if fid is not null then
    select file_name into tname from public.group_files where id = fid and group_id = gid;
    if tname is null then raise exception 'not_found'; end if;
  else
    select name into tname from public.groups where id = gid;
  end if;
  insert into public.reports (group_id, file_id, target_name, reason, note)
  values (gid, fid, tname, why, left(coalesce(details, ''), 300))
  on conflict do nothing;
end $$;

-- ============ 2. "New in my groups": counts files added by others since the student last opened the group ============
create table if not exists public.group_seen (
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
alter table public.group_seen enable row level security;

create or replace function public.group_new_counts() returns table (group_id uuid, n int)
language sql stable security definer set search_path = public as $$
  select m.group_id, count(f.id)::int
  from public.group_members m
  left join public.group_seen s on s.user_id = m.user_id and s.group_id = m.group_id
  join public.group_files f on f.group_id = m.group_id
       and f.created_at > coalesce(s.seen_at, m.joined_at)
       and f.uploaded_by is distinct from m.user_id
  where m.user_id = auth.uid()
  group by m.group_id
$$;

create or replace function public.mark_group_seen(gid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_group_member(gid) then return; end if;
  insert into public.group_seen (user_id, group_id, seen_at) values (auth.uid(), gid, now())
  on conflict (user_id, group_id) do update set seen_at = now();
end $$;

-- ============ 3. Owner role and usage page ============
create table if not exists public.app_admins (user_id uuid primary key references auth.users (id) on delete cascade);
alter table public.app_admins enable row level security;
-- To make yourself the owner, run once (replace the email):
--   insert into public.app_admins select id from auth.users where email = 'you@example.com' on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid())
$$;

create or replace function public.admin_usage(days int default 14) returns table (day date, bucket text, calls bigint, students bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return query
    select u.day, u.bucket, sum(u.calls)::bigint, count(distinct u.user_id)::bigint
    from public.ai_usage u
    where u.day > public.ai_today() - greatest(least(days, 90), 1)
    group by u.day, u.bucket
    order by u.day desc, u.bucket;
end $$;

create or replace function public.admin_overview() returns table (students bigint, groups bigint, group_files bigint, open_reports bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return query select
    (select count(*) from auth.users)::bigint,
    (select count(*) from public.groups)::bigint,
    (select count(*) from public.group_files)::bigint,
    (select count(*) from public.reports where status = 'open')::bigint;
end $$;

create or replace function public.admin_reports() returns table (id uuid, created_at timestamptz, reason text, note text, status text, group_id uuid, group_name text, target_name text, is_file boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return query
    select r.id, r.created_at, r.reason, r.note, r.status, r.group_id, g.name, r.target_name, (r.file_id is not null)
    from public.reports r join public.groups g on g.id = r.group_id
    order by (r.status = 'open') desc, r.created_at desc
    limit 100;
end $$;

create or replace function public.admin_resolve_report(rid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.reports set status = 'done' where id = rid;
end $$;

-- ============ 4. Private vault: files are encrypted in the browser, the server only holds scrambled bytes ============
create table if not exists public.vault_keys (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  salt text not null,
  check_blob text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.vault_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name_enc text not null check (char_length(name_enc) <= 1000),
  path text not null,
  size bigint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists vault_files_user on public.vault_files (user_id, created_at desc);
alter table public.vault_keys enable row level security;
alter table public.vault_files enable row level security;

drop policy if exists "vault keys select own" on public.vault_keys;
drop policy if exists "vault keys insert own" on public.vault_keys;
drop policy if exists "vault keys delete own" on public.vault_keys;
create policy "vault keys select own" on public.vault_keys for select to authenticated using (user_id = (select auth.uid()));
create policy "vault keys insert own" on public.vault_keys for insert to authenticated with check (user_id = (select auth.uid()));
create policy "vault keys delete own" on public.vault_keys for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "vault files select own" on public.vault_files;
drop policy if exists "vault files insert own" on public.vault_files;
drop policy if exists "vault files delete own" on public.vault_files;
create policy "vault files select own" on public.vault_files for select to authenticated using (user_id = (select auth.uid()));
create policy "vault files insert own" on public.vault_files for insert to authenticated with check (user_id = (select auth.uid()));
create policy "vault files delete own" on public.vault_files for delete to authenticated using (user_id = (select auth.uid()));

-- At most 50 vault files per student.
create or replace function public.vault_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.vault_files where user_id = new.user_id) >= 50 then raise exception 'vault_full'; end if;
  return new;
end $$;
drop trigger if exists vault_limit_trg on public.vault_files;
create trigger vault_limit_trg before insert on public.vault_files for each row execute function public.vault_limit();

insert into storage.buckets (id, name, public, file_size_limit)
values ('vault', 'vault', false, 12582912)
on conflict (id) do update set public = false, file_size_limit = 12582912;

drop policy if exists "vault objects select" on storage.objects;
drop policy if exists "vault objects insert" on storage.objects;
drop policy if exists "vault objects delete" on storage.objects;
create policy "vault objects select" on storage.objects for select to authenticated using (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vault objects insert" on storage.objects for insert to authenticated with check (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vault objects delete" on storage.objects for delete to authenticated using (bucket_id = 'vault' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============ 5. Permissions ============
revoke all on function public.report_item(uuid, uuid, text, text), public.group_new_counts(), public.mark_group_seen(uuid),
  public.is_admin(), public.admin_usage(int), public.admin_overview(), public.admin_reports(), public.admin_resolve_report(uuid) from public, anon;
grant execute on function public.report_item(uuid, uuid, text, text), public.group_new_counts(), public.mark_group_seen(uuid),
  public.is_admin(), public.admin_usage(int), public.admin_overview(), public.admin_reports(), public.admin_resolve_report(uuid) to authenticated;
grant usage on schema public to authenticated;
grant select, insert, delete on public.vault_keys, public.vault_files to authenticated;

notify pgrst, 'reload schema';