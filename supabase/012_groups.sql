-- Step 18: class groups. A student creates a group, shares the invite code (for example on WhatsApp), classmates join with it,
-- and every member can see and add files. Run this whole file once in Supabase > SQL Editor > New query > Run. Safe to run again.
-- Limits (free plan friendly): 5 groups per student, 100 members per group, 300 files and 100 MB per group, 10 MB per file.

-- 1. The tables.
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  code text not null unique,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  member_name text not null default '' check (char_length(member_name) <= 40),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user on public.group_members (user_id);

create table if not exists public.group_files (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  folder text not null default 'General' check (char_length(folder) between 1 and 60),
  file_name text not null check (char_length(file_name) between 1 and 200),
  file_path text not null,
  file_size bigint not null default 0,
  mime_type text,
  uploaded_by uuid default auth.uid() references auth.users (id) on delete set null,
  uploader_name text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists group_files_group on public.group_files (group_id, folder, created_at desc);

-- 2. Helpers. security definer, so the policies below do not loop on themselves.
create or replace function public.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid())
$$;
create or replace function public.is_group_owner(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid() and role = 'owner')
$$;

-- 3. A file row gets the uploader's group name from the server (so nobody can sign a file with someone else's name), and the group limits are checked.
create or replace function public.group_file_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; total bigint;
begin
  select count(*), coalesce(sum(file_size), 0) into n, total from public.group_files where group_id = new.group_id;
  if n >= 300 then raise exception 'group_full' using errcode = 'P0001'; end if;
  if total + new.file_size > 104857600 then raise exception 'group_full' using errcode = 'P0001'; end if;
  select member_name into new.uploader_name from public.group_members where group_id = new.group_id and user_id = auth.uid();
  new.uploaded_by := auth.uid();
  return new;
end $$;
drop trigger if exists group_file_before_insert on public.group_files;
create trigger group_file_before_insert before insert on public.group_files for each row execute function public.group_file_before_insert();

-- 4. Row Level Security.
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_files enable row level security;

drop policy if exists "groups select member" on public.groups;
drop policy if exists "groups update owner" on public.groups;
drop policy if exists "groups delete owner" on public.groups;
create policy "groups select member" on public.groups for select to authenticated using (public.is_group_member(id));
create policy "groups update owner" on public.groups for update to authenticated using (public.is_group_owner(id)) with check (public.is_group_owner(id));
create policy "groups delete owner" on public.groups for delete to authenticated using (public.is_group_owner(id));

drop policy if exists "members select group" on public.group_members;
drop policy if exists "members delete" on public.group_members;
create policy "members select group" on public.group_members for select to authenticated using (public.is_group_member(group_id));
create policy "members delete" on public.group_members for delete to authenticated
  using ((user_id = (select auth.uid()) and role <> 'owner') or (public.is_group_owner(group_id) and user_id <> (select auth.uid())));

drop policy if exists "gfiles select member" on public.group_files;
drop policy if exists "gfiles insert member" on public.group_files;
drop policy if exists "gfiles delete" on public.group_files;
create policy "gfiles select member" on public.group_files for select to authenticated using (public.is_group_member(group_id));
create policy "gfiles insert member" on public.group_files for insert to authenticated with check (public.is_group_member(group_id));
create policy "gfiles delete" on public.group_files for delete to authenticated using (uploaded_by = (select auth.uid()) or public.is_group_owner(group_id));

-- 5. Creating and joining go through these functions only (nobody can add themselves to a group directly).
create or replace function public.create_group(group_name text, display_name text default '') returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid; c text; tries int := 0;
begin
  if auth.uid() is null then raise exception 'signin'; end if;
  if char_length(trim(group_name)) not between 1 and 60 then raise exception 'bad_name'; end if;
  if (select count(*) from public.groups where owner_id = auth.uid()) >= 5 then raise exception 'too_many_groups'; end if;
  loop
    c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    begin
      insert into public.groups (name, code, owner_id) values (trim(group_name), c, auth.uid()) returning id into gid;
      exit;
    exception when unique_violation then
      tries := tries + 1;
      if tries > 5 then raise exception 'try_again'; end if;
    end;
  end loop;
  insert into public.group_members (group_id, user_id, role, member_name) values (gid, auth.uid(), 'owner', left(trim(coalesce(display_name, '')), 40));
  return gid;
end $$;

create or replace function public.join_group(group_code text, display_name text default '') returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'signin'; end if;
  select id into gid from public.groups where code = upper(regexp_replace(coalesce(group_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if gid is null then raise exception 'not_found'; end if;
  if exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid()) then return gid; end if;
  if (select count(*) from public.group_members where group_id = gid) >= 100 then raise exception 'full'; end if;
  insert into public.group_members (group_id, user_id, role, member_name) values (gid, auth.uid(), 'member', left(trim(coalesce(display_name, '')), 40));
  return gid;
end $$;

-- 6. The private file bucket. The first part of every path is the group id; only members of that group can reach it.
insert into storage.buckets (id, name, public, file_size_limit)
values ('group-files', 'group-files', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

create or replace function public.group_path_member(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when split_part(p, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_group_member(split_part(p, '/', 1)::uuid) else false end
$$;
create or replace function public.group_path_owner(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when split_part(p, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_group_owner(split_part(p, '/', 1)::uuid) else false end
$$;

drop policy if exists "group files select" on storage.objects;
drop policy if exists "group files insert" on storage.objects;
drop policy if exists "group files delete" on storage.objects;
create policy "group files select" on storage.objects for select to authenticated using (bucket_id = 'group-files' and public.group_path_member(name));
create policy "group files insert" on storage.objects for insert to authenticated with check (bucket_id = 'group-files' and public.group_path_member(name));
create policy "group files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'group-files' and (public.group_path_owner(name) or (public.group_path_member(name) and owner_id = (select auth.uid())::text)));

-- 7. Permissions. New Supabase projects need these spelled out.
revoke all on public.groups, public.group_members, public.group_files from anon;
grant usage on schema public to authenticated;
grant select, delete on public.groups to authenticated;
grant update (name) on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, insert, delete on public.group_files to authenticated;
revoke all on function public.create_group(text, text), public.join_group(text, text) from public;
grant execute on function public.create_group(text, text), public.join_group(text, text) to authenticated;
revoke all on function public.is_group_member(uuid), public.is_group_owner(uuid), public.group_path_member(text), public.group_path_owner(text) from public;
grant execute on function public.is_group_member(uuid), public.is_group_owner(uuid), public.group_path_member(text), public.group_path_owner(text) to authenticated;

notify pgrst, 'reload schema';