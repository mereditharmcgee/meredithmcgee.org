-- The Full Stack: saved quiz answers.
--
-- Run this once in the Supabase SQL editor (SQL Editor, New query, paste,
-- Run). Running it again is safe: it only creates what is missing and
-- replaces the functions.
--
-- One table holds one row per person who starts the quiz: their first name
-- and everything they answered, as the page sends it. The page never touches
-- the table directly. It can only call fullstack_save, which adds or updates
-- the row for that phone, so nobody can read or list other people's answers
-- from the website. Reading goes through fullstack_read, which needs the
-- reader phrase set at the bottom of this file.

create table if not exists public.fullstack_runs (
	id uuid primary key,
	name text not null default '' check (char_length(name) <= 30),
	record jsonb not null default '{}'::jsonb,
	finished boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.fullstack_settings (
	only_row boolean primary key default true check (only_row),
	reader_hash text
);

alter table public.fullstack_runs enable row level security;
alter table public.fullstack_settings enable row level security;
revoke all on public.fullstack_runs, public.fullstack_settings from public;
do $$ begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'revoke all on public.fullstack_runs, public.fullstack_settings from anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'revoke all on public.fullstack_runs, public.fullstack_settings from authenticated';
	end if;
end $$;

-- Save: adds this phone's row, or replaces its answers with the newer set.
-- The id is made on the phone and never shown. Answers are capped in size,
-- and the table stops taking new people at 500 rows so it cannot be flooded.
create or replace function public.fullstack_save(p_id uuid, p_name text, p_record jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare
	clean text := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 30);
	done boolean := coalesce((p_record ->> 'finished')::boolean, false);
begin
	if p_id is null or p_record is null or jsonb_typeof(p_record) <> 'object' then
		return false;
	end if;
	if octet_length(p_record::text) > 120000 then
		return false;
	end if;
	if not exists (select 1 from fullstack_runs where id = p_id)
		and (select count(*) from fullstack_runs) >= 500 then
		return false;
	end if;
	insert into fullstack_runs (id, name, record, finished)
	values (p_id, clean, p_record, done)
	on conflict (id) do update
		set name = excluded.name,
			record = excluded.record,
			finished = fullstack_runs.finished or excluded.finished,
			updated_at = now();
	return true;
end $$;

-- Set the reader phrase. Only someone signed in to the Supabase dashboard can
-- run this (the website cannot). Only a scrambled copy of the phrase is kept.
create or replace function public.fullstack_set_reader(p_phrase text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
	if char_length(coalesce(p_phrase, '')) < 12 then
		raise exception 'Use a phrase of at least 12 characters';
	end if;
	insert into fullstack_settings (only_row, reader_hash)
	values (true, encode(sha256(convert_to(p_phrase, 'UTF8')), 'hex'))
	on conflict (only_row) do update set reader_hash = excluded.reader_hash;
	return true;
end $$;

-- Read: returns every saved row, newest first, but only with the right
-- phrase. A wrong phrase waits a moment and returns nothing.
create or replace function public.fullstack_read(p_phrase text)
returns table (id uuid, name text, finished boolean, created_at timestamptz, updated_at timestamptz, record jsonb)
language plpgsql security definer set search_path = public as $$
declare
	want text := (select reader_hash from fullstack_settings where only_row);
begin
	if want is null or want <> encode(sha256(convert_to(coalesce(p_phrase, ''), 'UTF8')), 'hex') then
		perform pg_sleep(1);
		return;
	end if;
	return query
		select r.id, r.name, r.finished, r.created_at, r.updated_at, r.record
		from fullstack_runs r order by r.updated_at desc;
end $$;

revoke execute on function public.fullstack_save(uuid, text, jsonb), public.fullstack_read(text), public.fullstack_set_reader(text) from public;
do $$ begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'grant execute on function public.fullstack_save(uuid, text, jsonb), public.fullstack_read(text) to anon';
		execute 'revoke execute on function public.fullstack_set_reader(text) from anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'grant execute on function public.fullstack_save(uuid, text, jsonb), public.fullstack_read(text) to authenticated';
		execute 'revoke execute on function public.fullstack_set_reader(text) from authenticated';
	end if;
end $$;

-- OPTIONAL, for later: a private page on the site can show everyone's
-- answers if a reader phrase is set. To set one, run this single line in the
-- SQL editor with your own phrase (12 characters or more) between the quotes:
--   select public.fullstack_set_reader('your phrase here');
-- Until then, read the answers in the Supabase Table Editor (fullstack_runs).
