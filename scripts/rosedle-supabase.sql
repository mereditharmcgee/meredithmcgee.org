-- Rosedle family board and sync codes.
--
-- Run this once in the Supabase SQL editor (SQL Editor, New query, paste,
-- Run). Running it again is safe: it only creates what is missing and
-- replaces the functions. Nobody's saved games, stats or history are touched.
--
-- Two main tables. rosedle_players holds each player's name, stats and latest
-- board. rosedle_results keeps one line per player per day they finished:
-- how many guesses, whether they won, and the word they opened with. None
-- of the other words they guessed.
-- (rosedle_combined only keeps a copy of profiles that were combined.)
-- The page never touches any table directly. It can only call the
-- functions below, so a player's code is the only way to change their row,
-- and nothing the page can read shows codes, or which words anyone guessed
-- on which day. It can only count opening words, once a day is over.

create table if not exists public.rosedle_players (
	code text primary key,
	name text not null check (char_length(name) between 1 and 24),
	stats jsonb not null default '{}'::jsonb,
	game jsonb not null default '{}'::jsonb,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

-- A public id for each player, so the board can tell people apart (two
-- people can share a name) without ever showing anyone's code.
alter table public.rosedle_players add column if not exists pid uuid not null default gen_random_uuid();
create unique index if not exists rosedle_players_pid on public.rosedle_players (pid);

-- One line per player per finished day. A loss is saved as 6 guesses, not won.
create table if not exists public.rosedle_results (
	code text not null references public.rosedle_players (code) on delete cascade,
	day int not null check (day between 1 and 5000),
	guesses smallint not null check (guesses between 1 and 6),
	won boolean not null,
	created_at timestamptz not null default now(),
	primary key (code, day)
);

-- The word each finished game opened with. Empty for games from before this
-- was saved.
alter table public.rosedle_results add column if not exists opener text;

alter table public.rosedle_players enable row level security;
alter table public.rosedle_results enable row level security;
revoke all on public.rosedle_players, public.rosedle_results from public;
do $$ begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'revoke all on public.rosedle_players, public.rosedle_results from anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'revoke all on public.rosedle_players, public.rosedle_results from authenticated';
	end if;
end $$;

-- A whole number from a stats field, or 0 if it is missing or not a number.
create or replace function public.rosedle_int(j jsonb, k text)
returns int language sql immutable set search_path = public as $$
	select case when (j ->> k) ~ '^[0-9]{1,6}$' then (j ->> k)::int else 0 end;
$$;

-- An opening word: five plain letters, or nothing.
create or replace function public.rosedle_word(w text)
returns text language sql immutable set search_path = public as $$
	select case when w ~ '^[a-z]{5}$' then w end;
$$;

-- Records a finished board as that day's result, if it is one. The first
-- result saved for a day stays, so saving the same game again changes nothing
-- except to fill in its opening word if that is missing.
create or replace function public.rosedle_record(p_code text, p_game jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
	d int := rosedle_int(p_game, 'day');
	st text := p_game ->> 'status';
	n int := case when jsonb_typeof(p_game -> 'guesses') = 'array' then jsonb_array_length(p_game -> 'guesses') else 0 end;
begin
	if d < 1 or d > 5000 or st not in ('won', 'lost') or n < 1 or n > 6 then
		return;
	end if;
	if st = 'lost' and n <> 6 then
		return;
	end if;
	insert into rosedle_results as r (code, day, guesses, won, opener)
	values (p_code, d, n, st = 'won', rosedle_word(p_game -> 'guesses' ->> 0))
	on conflict (code, day) do update set opener = excluded.opener
	where r.opener is null and excluded.opener is not null
		and r.guesses = excluded.guesses and r.won = excluded.won;
end $$;

-- Join: makes a player with a new six-character code like K7Q-M2X and
-- returns the code. Letters and digits that look alike (0 and O, 1 and I)
-- are left out.
create or replace function public.rosedle_join(p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
	alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
	clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
	bytes bytea;
	new_code text;
begin
	if char_length(clean) < 1 or char_length(clean) > 24 then
		raise exception 'Name must be 1 to 24 characters';
	end if;
	loop
		bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
		new_code := '';
		for i in 0..5 loop
			new_code := new_code || substr(alphabet, 1 + get_byte(bytes, i) % length(alphabet), 1);
		end loop;
		new_code := substr(new_code, 1, 3) || '-' || substr(new_code, 4, 3);
		begin
			insert into rosedle_players (code, name) values (new_code, clean);
			return new_code;
		exception when unique_violation then
			-- That code is taken. Go round again for a new one.
		end;
	end loop;
end $$;

-- Side Quests profiles (December 2026). Each player can also have a person
-- (look), drawn by the page from a few small choices, and their Full Stack
-- card if they choose to show it (card, null until then). A look or card
-- never holds drawing code, colors typed by hand, or quiz answers.
alter table public.rosedle_players add column if not exists look jsonb not null default '{}'::jsonb;
alter table public.rosedle_players add column if not exists card jsonb;
alter table public.rosedle_players add column if not exists profile_at timestamptz;

-- Get: a player's name, public id, stats, board, person and card, by their
-- code. Null if no match.
create or replace function public.rosedle_get(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
	select jsonb_build_object('name', name, 'pid', pid, 'stats', stats, 'game', game, 'look', look, 'card', card)
	from rosedle_players
	where code = upper(btrim(coalesce(p_code, '')));
$$;

-- Save: updates a player's stats and board, by their code, and records a
-- finished board in the history. True if the code matched.
create or replace function public.rosedle_save(p_code text, p_stats jsonb, p_game jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare
	c text := upper(btrim(coalesce(p_code, '')));
begin
	if pg_column_size(p_stats) > 2000 or pg_column_size(p_game) > 2000 then
		raise exception 'Too much data';
	end if;
	if jsonb_typeof(p_stats) is distinct from 'object' or jsonb_typeof(p_game) is distinct from 'object' then
		raise exception 'Stats and game must be objects';
	end if;
	update rosedle_players
	set stats = p_stats, game = p_game, updated_at = now()
	where code = c;
	if not found then
		return false;
	end if;
	perform rosedle_record(c, p_game);
	return true;
end $$;

-- Board: everyone's numbers, today's result and person, with no codes and no guesses.
-- dist is each player's wins by number of guesses (1 to 6), and win_guesses
-- adds up the guesses behind all of their wins, for the all-time average.
-- Its columns have changed before, so it is dropped and made again each run.
drop function if exists public.rosedle_board();
create function public.rosedle_board()
returns table (
	pid uuid, name text, played int, wins int, streak int, max_streak int, last_win int, last_played int,
	game_day int, game_status text, game_guesses int, win_guesses int, dist int[], look jsonb
)
language sql stable security definer set search_path = public as $$
	select
		p.pid,
		p.name,
		rosedle_int(p.stats, 'played'),
		rosedle_int(p.stats, 'wins'),
		rosedle_int(p.stats, 'streak'),
		rosedle_int(p.stats, 'maxStreak'),
		rosedle_int(p.stats, 'lastWin'),
		rosedle_int(p.stats, 'lastPlayed'),
		rosedle_int(p.game, 'day'),
		case when p.game ->> 'status' in ('playing', 'won', 'lost') then p.game ->> 'status' else '' end,
		case when jsonb_typeof(p.game -> 'guesses') = 'array' then least(jsonb_array_length(p.game -> 'guesses'), 6) else 0 end,
		(select coalesce(sum(d.n::int * d.i), 0)::int
			from jsonb_array_elements_text(case when jsonb_typeof(p.stats -> 'dist') = 'array' then p.stats -> 'dist' else '[]'::jsonb end)
				with ordinality as d(n, i)
			where d.i <= 6 and d.n ~ '^[0-9]{1,6}$'),
		array(select case when (p.stats -> 'dist' ->> i) ~ '^[0-9]{1,6}$' then (p.stats -> 'dist' ->> i)::int else 0 end
			from generate_series(0, 5) as i),
		p.look
	from rosedle_players p
	-- Someone who made a Side Quests profile but has never opened Rosedle
	-- has no game yet, and stays off the board until they play.
	where rosedle_int(p.stats, 'played') > 0 or p.game ? 'day'
	order by p.updated_at desc
	limit 200;
$$;

-- History: every saved result from day p_from on, by public id. Guess counts
-- only, never words or codes.
create or replace function public.rosedle_history(p_from int)
returns table (pid uuid, day int, guesses int, won boolean)
language sql stable security definer set search_path = public as $$
	select p.pid, r.day, r.guesses::int, r.won
	from rosedle_results r
	join rosedle_players p on p.code = r.code
	where r.day >= greatest(coalesce(p_from, 1), 1)
	order by r.day, p.pid
	limit 20000;
$$;

-- Openers: how many times each player has opened with each word, by public
-- id. Only days before p_before count, and never today or later in Eastern
-- time (day 1 was November 27, 2026), so today's words can't be looked up.
create or replace function public.rosedle_openers(p_before int)
returns table (pid uuid, word text, times int)
language sql stable security definer set search_path = public as $$
	select p.pid, r.opener, count(*)::int
	from rosedle_results r
	join rosedle_players p on p.code = r.code
	where r.opener is not null
		and r.day < least(coalesce(p_before, 1), (now() at time zone 'America/New_York')::date - date '2026-11-27' + 1)
	group by p.pid, r.opener
	order by p.pid, count(*) desc, r.opener
	limit 20000;
$$;

-- Side Quests. The page decides what a look means and checks it again
-- when it reads one back; these checks only refuse anything that isn't
-- even shaped like a look: an object of at most 24 known keys, every value
-- a small whole number (0 to 63) or a short lowercase name, at most 1 KB.
create or replace function public.sq_look_ok(p_look jsonb)
returns boolean language sql immutable set search_path = public as $$
	select jsonb_typeof(p_look) = 'object'
		and pg_column_size(p_look) <= 1024
		and (select count(*) from jsonb_object_keys(p_look)) <= 24
		and not exists (
			select 1 from jsonb_each(p_look) as e(k, v)
			where e.k not in ('v', 'base', 'skin', 'hs', 'color', 'scarf', 'glasses', 'beard', 'ex', 'top', 'bottom', 'layer',
				'layerColor', 'hat', 'hatColor', 'ears', 'necklace', 'prop', 'pose')
				or not (
					(jsonb_typeof(e.v) = 'number' and (e.v #>> '{}') ~ '^[0-9]{1,2}$' and (e.v #>> '{}')::int <= 63)
					or (jsonb_typeof(e.v) = 'string' and (e.v #>> '{}') ~ '^[a-z0-9]{1,16}$')
				)
		);
$$;

-- A Full Stack card, checked the same way: an object of the share link's
-- keys, every piece of text short, at most 2 KB. Never the answers.
create or replace function public.sq_card_ok(p_card jsonb)
returns boolean language sql immutable set search_path = public as $$
	select jsonb_typeof(p_card) = 'object'
		and pg_column_size(p_card) <= 2048
		and not exists (select 1 from jsonb_object_keys(p_card) as k where k not in ('v', 'n', 'k', 'l', 'e', 'w', 'p', 'b', 'a'))
		and not exists (select 1 from jsonb_path_query(p_card, 'strict $.**') as x where jsonb_typeof(x) = 'string' and char_length(x #>> '{}') > 40);
$$;

-- Tells the page this database has the Side Quests setup.
create or replace function public.sq_version()
returns int language sql immutable set search_path = public as $$
	select 1;
$$;

-- Saves a player's person, by their code. True if the code matched.
create or replace function public.sq_save_look(p_code text, p_look jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
	if not sq_look_ok(p_look) then
		raise exception 'That is not a look';
	end if;
	update rosedle_players set look = p_look, profile_at = now()
	where code = upper(btrim(coalesce(p_code, '')));
	return found;
end $$;

-- Changes a player's name, with the same rule as joining. True if the code matched.
create or replace function public.sq_set_name(p_code text, p_name text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
	clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
	if char_length(clean) < 1 or char_length(clean) > 24 then
		raise exception 'Name must be 1 to 24 characters';
	end if;
	update rosedle_players set name = clean, profile_at = now()
	where code = upper(btrim(coalesce(p_code, '')));
	return found;
end $$;

-- Shows or hides a player's Full Stack card on their profile. True if the code matched.
create or replace function public.sq_share_card(p_code text, p_card jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
	if not sq_card_ok(p_card) then
		raise exception 'That is not a card';
	end if;
	update rosedle_players set card = p_card, profile_at = now()
	where code = upper(btrim(coalesce(p_code, '')));
	return found;
end $$;

create or replace function public.sq_hide_card(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
	update rosedle_players set card = null, profile_at = now()
	where code = upper(btrim(coalesce(p_code, '')));
	return found;
end $$;

-- A public profile, by public id: name, person, the card if shown, and the
-- Rosedle numbers. Never the code, never a guess. Null if no match.
create or replace function public.sq_profile(p_pid text)
returns jsonb language sql stable security definer set search_path = public as $$
	select jsonb_build_object(
		'pid', p.pid,
		'name', p.name,
		'look', p.look,
		'card', p.card,
		'played', rosedle_int(p.stats, 'played'),
		'wins', rosedle_int(p.stats, 'wins'),
		'streak', rosedle_int(p.stats, 'streak'),
		'max_streak', rosedle_int(p.stats, 'maxStreak'),
		'last_win', rosedle_int(p.stats, 'lastWin'),
		'last_played', rosedle_int(p.stats, 'lastPlayed'),
		'first_day', (select min(r.day) from rosedle_results r where r.code = p.code),
		'on_board', rosedle_int(p.stats, 'played') > 0 or p.game ? 'day'
	)
	from rosedle_players p
	where p.pid::text = lower(btrim(coalesce(p_pid, '')));
$$;

-- Bringing games along (December 2026). A phone, or a second profile made by
-- mistake, can hold finished days that a player's own record is missing.
-- These two functions add only the missing days and work the totals out here,
-- so no phone's copy can wipe out a longer history.

-- A copy of every profile that was combined into another, in case one ever
-- has to be brought back by hand. The page can't read it.
create table if not exists public.rosedle_combined (
	from_code text not null,
	into_code text not null,
	player jsonb not null,
	results jsonb not null,
	combined_at timestamptz not null default now()
);
alter table public.rosedle_combined enable row level security;
revoke all on public.rosedle_combined from public;
do $$ begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'revoke all on public.rosedle_combined from anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'revoke all on public.rosedle_combined from authenticated';
	end if;
end $$;

-- Bring: adds finished days a player's record is missing, by their code, and
-- returns their totals. p_days is a list like
-- [{"d": 12, "g": 4, "w": true, "o": "crane"}], where o, the opening word, can
-- be left out.
-- A day already saved is never changed. Some players finished games before
-- days were saved one by one; those are in their totals already, so for them
-- only days after their first saved day can be added. Null if no match.
create or replace function public.rosedle_bring(p_code text, p_days jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
	c text := upper(btrim(coalesce(p_code, '')));
	s jsonb;
	saved int;
	after_day int := 0;
	last_win int;
	run_start int;
	old_win int;
	old_streak int;
	best int;
	streak int := 0;
	added jsonb;
begin
	if jsonb_typeof(p_days) is distinct from 'array' or pg_column_size(p_days) > 60000 then
		raise exception 'Days must be a list';
	end if;
	select stats into s from rosedle_players where code = c for update;
	if not found then
		return null;
	end if;
	select count(*), coalesce(min(day), 0) into saved, after_day from rosedle_results where code = c;
	if rosedle_int(s, 'played') <= saved then
		after_day := 0;
	elsif saved = 0 then
		after_day := rosedle_int(s, 'lastPlayed');
	end if;

	with new_days as (
		insert into rosedle_results (code, day, guesses, won, opener)
		select distinct on (x.d) c, x.d, x.g, x.w, x.o
		from (
			select rosedle_int(e, 'd') as d, rosedle_int(e, 'g') as g, (e -> 'w') = 'true'::jsonb as w, rosedle_word(e ->> 'o') as o
			from jsonb_array_elements(p_days) as e
			where jsonb_typeof(e) = 'object' and jsonb_typeof(e -> 'w') = 'boolean'
		) as x
		where x.d between 1 and 5000 and x.d > after_day and x.g between 1 and 6 and (x.w or x.g = 6)
		order by x.d
		on conflict (code, day) do nothing
		returning guesses, won
	)
	select jsonb_build_object(
		'n', count(*),
		'wins', count(*) filter (where won),
		'dist', (select jsonb_agg((select count(*) from new_days n where n.won and n.guesses = i) order by i) from generate_series(1, 6) as i)
	) into added from new_days;
	if (added ->> 'n')::int = 0 then
		return s;
	end if;

	-- The streak: the run of won days up to the latest win, joined to the
	-- streak they already had when that one reaches back further.
	select coalesce(max(day), 0) into last_win from rosedle_results where code = c and won;
	old_win := rosedle_int(s, 'lastWin');
	old_streak := rosedle_int(s, 'streak');
	with runs as (
		select day, day - row_number() over (order by day) as grp from rosedle_results where code = c and won
	), spans as (
		select min(day) as a, max(day) as b, count(*)::int as n from runs group by grp
	)
	select coalesce(max(n), 0), coalesce(max(a) filter (where b = last_win), 0) into best, run_start from spans;
	if last_win > 0 and not exists (select 1 from rosedle_results where code = c and not won and day > last_win) then
		if old_streak > 0 and old_win >= run_start - 1 and old_win <= last_win then
			run_start := least(run_start, old_win - old_streak + 1);
		end if;
		streak := last_win - run_start + 1;
	end if;

	s := s || jsonb_build_object(
		'played', rosedle_int(s, 'played') + (added ->> 'n')::int,
		'wins', rosedle_int(s, 'wins') + (added ->> 'wins')::int,
		'dist', (select jsonb_agg(rosedle_int(jsonb_build_object('n', s -> 'dist' -> i), 'n') + (added -> 'dist' ->> i)::int order by i) from generate_series(0, 5) as i),
		'lastWin', greatest(last_win, old_win),
		'lastPlayed', greatest(rosedle_int(s, 'lastPlayed'), (select max(day) from rosedle_results where code = c)),
		'streak', streak,
		'maxStreak', greatest(rosedle_int(s, 'maxStreak'), best, streak)
	);
	update rosedle_players set stats = s, updated_at = now() where code = c;
	return s;
end $$;

-- Combine: moves everything saved on a second profile into the first one and
-- takes the second off the board. It needs both codes, and both must have the
-- same first name, so two different people can't be combined by a wrong tap.
-- Returns the totals, or null if either code matches nobody.
create or replace function public.rosedle_combine(p_from text, p_into text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
	a rosedle_players%rowtype;
	b rosedle_players%rowtype;
	days jsonb;
	totals jsonb;
begin
	select * into a from rosedle_players where code = upper(btrim(coalesce(p_from, ''))) for update;
	if not found then
		return null;
	end if;
	select * into b from rosedle_players where code = upper(btrim(coalesce(p_into, ''))) for update;
	if not found then
		return null;
	end if;
	if a.code = b.code or split_part(lower(a.name), ' ', 1) <> split_part(lower(b.name), ' ', 1) then
		raise exception 'Those are not the same person';
	end if;
	select coalesce(jsonb_agg(jsonb_build_object('d', day, 'g', guesses, 'w', won, 'o', opener)), '[]'::jsonb) into days
	from rosedle_results where code = a.code;
	insert into rosedle_combined (from_code, into_code, player, results) values (a.code, b.code, to_jsonb(a), days);
	totals := rosedle_bring(b.code, days);
	update rosedle_players set
		look = case when b.look = '{}'::jsonb then a.look else b.look end,
		card = coalesce(b.card, a.card),
		-- Whichever board is further along: the later day, or on the same day the finished one.
		game = case
			when rosedle_int(a.game, 'day') > rosedle_int(b.game, 'day') then a.game
			when rosedle_int(a.game, 'day') = rosedle_int(b.game, 'day') and b.game ->> 'status' = 'playing' and a.game ->> 'status' in ('won', 'lost') then a.game
			else b.game end,
		updated_at = now()
	where code = b.code;
	delete from rosedle_players where code = a.code;
	return totals;
end $$;

-- Start the history with everyone's latest finished game.
do $$ declare r record; begin
	for r in select code, game from public.rosedle_players loop
		perform public.rosedle_record(r.code, r.game);
	end loop;
end $$;

revoke execute on function public.rosedle_join(text), public.rosedle_get(text), public.rosedle_save(text, jsonb, jsonb),
	public.rosedle_board(), public.rosedle_history(int), public.rosedle_openers(int), public.rosedle_record(text, jsonb),
	public.rosedle_bring(text, jsonb), public.rosedle_combine(text, text),
	public.sq_version(), public.sq_save_look(text, jsonb), public.sq_set_name(text, text), public.sq_share_card(text, jsonb),
	public.sq_hide_card(text), public.sq_profile(text), public.sq_look_ok(jsonb), public.sq_card_ok(jsonb) from public;
do $$
declare
	fns constant text := 'public.rosedle_join(text), public.rosedle_get(text), public.rosedle_save(text, jsonb, jsonb), public.rosedle_board(), '
		|| 'public.rosedle_history(int), public.rosedle_openers(int), public.rosedle_bring(text, jsonb), public.rosedle_combine(text, text), public.sq_version(), public.sq_save_look(text, jsonb), public.sq_set_name(text, text), '
		|| 'public.sq_share_card(text, jsonb), public.sq_hide_card(text), public.sq_profile(text)';
begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'grant execute on function ' || fns || ' to anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'grant execute on function ' || fns || ' to authenticated';
	end if;
end $$;
