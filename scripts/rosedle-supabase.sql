-- Rosedle family board and sync codes.
--
-- Run this once in the Supabase SQL editor (SQL Editor, New query, paste,
-- Run). Running it again is safe: it only creates what is missing and
-- replaces the functions. Nobody's saved games, stats or history are touched.
--
-- Two tables. rosedle_players holds each player's name, stats and latest
-- board. rosedle_results keeps one line per player per day they finished:
-- how many guesses, and whether they won. Never the words they guessed.
-- The page never touches either table directly. It can only call the
-- functions below, so a player's code is the only way to change their row,
-- and nothing the page can read shows codes or guesses.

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

-- Records a finished board as that day's result, if it is one. The first
-- result saved for a day stays, so saving the same game again changes nothing.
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
	insert into rosedle_results (code, day, guesses, won)
	values (p_code, d, n, st = 'won')
	on conflict (code, day) do nothing;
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

-- Get: a player's name, public id, stats and board, by their code. Null if no match.
create or replace function public.rosedle_get(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
	select jsonb_build_object('name', name, 'pid', pid, 'stats', stats, 'game', game)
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

-- Board: everyone's numbers and today's result, with no codes and no guesses.
-- dist is each player's wins by number of guesses (1 to 6), and win_guesses
-- adds up the guesses behind all of their wins, for the all-time average.
-- Its columns have changed before, so it is dropped and made again each run.
drop function if exists public.rosedle_board();
create function public.rosedle_board()
returns table (
	pid uuid, name text, played int, wins int, streak int, max_streak int, last_win int, last_played int,
	game_day int, game_status text, game_guesses int, win_guesses int, dist int[]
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
			from generate_series(0, 5) as i)
	from rosedle_players p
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

-- Start the history with everyone's latest finished game.
do $$ declare r record; begin
	for r in select code, game from public.rosedle_players loop
		perform public.rosedle_record(r.code, r.game);
	end loop;
end $$;

revoke execute on function public.rosedle_join(text), public.rosedle_get(text), public.rosedle_save(text, jsonb, jsonb),
	public.rosedle_board(), public.rosedle_history(int), public.rosedle_record(text, jsonb) from public;
do $$ begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'grant execute on function public.rosedle_join(text), public.rosedle_get(text), public.rosedle_save(text, jsonb, jsonb), public.rosedle_board(), public.rosedle_history(int) to anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'grant execute on function public.rosedle_join(text), public.rosedle_get(text), public.rosedle_save(text, jsonb, jsonb), public.rosedle_board(), public.rosedle_history(int) to authenticated';
	end if;
end $$;
