-- The Full Stack: a readable copy of the saved answers.
--
-- Run this once in the Supabase SQL editor, after fullstack-supabase.sql.
-- Running it again is safe: it replaces the view and nothing else. If the
-- columns are ever renamed or reordered, drop the view first, then run this.
--
-- It adds fullstack_answers to the Table Editor: one row per person, in
-- plain columns (their character, the six layers, what they typed).
-- It holds nothing of its own: it reads fullstack_runs every time it is opened.
-- The website cannot read it. Only someone signed in to the dashboard can.
create or replace view public.fullstack_answers with (security_invoker = true) as
select
	r.name as "Name",
	case when r.finished then 'yes' else 'not yet' end as "Finished",
	to_char(r.updated_at at time zone 'America/New_York', 'Mon DD, HH12:MI AM') as "Last saved (Eastern)",
	r.record #>> '{result,profile_name}' as "Character",
	(select 'Type ' || string_agg(x, ' and ') from jsonb_array_elements_text(
		case when jsonb_typeof(r.record #> '{result,pressure,styles}') = 'array' then r.record #> '{result,pressure,styles}' else '[]'::jsonb end) x)
		|| coalesce(' (' || (r.record #>> '{result,pressure,adjective}') || ')', '') as "Under pressure",
	r.record #>> '{result,work,top}' as "Work type",
	r.record #>> '{result,letters,code}' as "Four letters",
	(r.record #>> '{result,enneagram,type}') || coalesce(' ' || (array['The Reformer', 'The Helper', 'The Achiever', 'The Individualist', 'The Investigator',
		'The Loyalist', 'The Enthusiast', 'The Challenger', 'The Peacemaker'])[case when (r.record #>> '{result,enneagram,type}') ~ '^[1-9]$'
		then (r.record #>> '{result,enneagram,type}')::int end], '') as "Enneagram pick",
	(select string_agg(case t.k when 'E' then 'Extraversion' when 'A' then 'Agreeableness' when 'C' then 'Conscientiousness' when 'O' then 'Openness'
			when 'S' then 'Steadiness' else t.k end || ' ' || (t.v ->> 'band'), ', ' order by position(t.k in 'EACOS'))
		from jsonb_each(case when jsonb_typeof(r.record #> '{result,big5,traits}') = 'object' then r.record #> '{result,big5,traits}' else '{}'::jsonb end) as t(k, v)) as "Big Five",
	(select string_agg(x, ', ') from jsonb_array_elements_text(
		case when jsonb_typeof(r.record #> '{result,aesthetic,words}') = 'array' then r.record #> '{result,aesthetic,words}' else '[]'::jsonb end) x) as "Taste",
	r.record #>> '{typed,T-1}' as "What people come to them for",
	r.record #>> '{typed,T-2}' as "What they do all day",
	r.record #>> '{typed,T-3}' as "Proud of",
	case when jsonb_typeof(r.record #> '{typed,T-4}') = 'array'
		then (select string_agg(x, ', ') from jsonb_array_elements_text(r.record #> '{typed,T-4}') x where btrim(x) <> '')
		else r.record #>> '{typed,T-4}' end as "Three words",
	(select string_agg(t.k || ': ' || case t.v ->> 'fit' when 'yes' then 'that''s me' when 'no' then 'not quite' else coalesce(t.v ->> 'fit', '') end
			|| case when btrim(coalesce(t.v ->> 'note', '')) <> '' then ' (' || btrim(t.v ->> 'note') || ')' else '' end, '; ')
		from jsonb_each(case when jsonb_typeof(r.record -> 'reactions') = 'object' then r.record -> 'reactions' else '{}'::jsonb end) as t(k, v)) as "Their reactions",
	r.record ->> 'at' as "Last screen"
from public.fullstack_runs r
order by r.updated_at desc;

revoke all on public.fullstack_answers from public;
do $$ begin
	if exists (select 1 from pg_roles where rolname = 'anon') then
		execute 'revoke all on public.fullstack_answers from anon';
	end if;
	if exists (select 1 from pg_roles where rolname = 'authenticated') then
		execute 'revoke all on public.fullstack_answers from authenticated';
	end if;
end $$;
