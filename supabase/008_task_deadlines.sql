-- Step 15: every daily task gets a finish-by time on the same day.
-- Run this whole file once in Supabase > SQL Editor > New query > Run.

alter table public.tasks add column if not exists deadline text;
alter table public.tasks drop constraint if exists tasks_deadline_format;
alter table public.tasks add constraint tasks_deadline_format check (deadline is null or deadline ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');