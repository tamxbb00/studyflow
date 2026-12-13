-- Step 16: folders a student adds inside one university semester (for example "Extra notes" in Semester 1).
-- Run this whole file once in Supabase > SQL Editor > New query > Run.
-- scope is empty for the folders on the My Subjects page, and looks like anna-r2025:<programme>:<semester> for a semester folder.

alter table public.folders add column if not exists scope text not null default '' check (char_length(scope) <= 160);

create index if not exists folders_scope on public.folders (user_id, scope);