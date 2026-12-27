// Rosedle's family board: the Today, Week, Month, All time and Words views,
// the player cards, and the arithmetic behind them. rosedle.ts fetches the
// players and the daily history and hands them over with set(); everything
// here is drawing and counting. All of the wording is in src/data/rosedle.ts.
//
// Two kinds of numbers. Running totals (games, wins, streaks, wins by number
// of guesses) go back to the day each player joined. Anything per day (the
// podium, weeks, months, word recaps, trends, head to head, perfect weeks)
// comes from the daily history, which only starts when the database began
// saving it.
import { LAUNCH_DATE, ROSEDLE } from '../data/rosedle';
import { paintPeople, personSlot } from './avatar';
import { pointsChart, type ChartLine } from './rosedle-chart';
import { shareText } from './share-text';
import type { BoardRow, HistoryRow, OpenerRow } from './rosedle-sync';

const F = ROSEDLE.family;
const TRIES = 6;
// A loss counts as one more than the most guesses allowed.
const LOSS = TRIES + 1;

export type View = 'today' | 'week' | 'month' | 'all' | 'words';
type AllSort = 'avg' | 'points' | 'games' | 'win';
type BadgeKey = keyof typeof F.badges;

interface Result { guesses: number; won: boolean }
interface Me { name: string; pid?: string }
interface Options {
	el: HTMLElement;
	signal: AbortSignal;
	today: () => number;
	me: () => Me | null;
	wordFor: (day: number) => string;
}

const fill = (text: string, vals: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vals ? String(vals[k]) : m));
const two = (n: number) => n.toFixed(2);

// One day's result as a score (guesses, or 7 for a loss) and as points
// (6 for a first-try win down to 1 for a sixth-guess win, 0 for a loss).
export const scoreOf = (h: Result) => (h.won ? h.guesses : LOSS);
export const pointsOf = (h: Result) => (h.won ? LOSS - h.guesses : 0);

// Puzzle numbers and calendar dates. No. 1 is LAUNCH_DATE.
const [LY, LM, LD] = LAUNCH_DATE.split('-').map(Number);
export const dateOf = (day: number) => new Date(Date.UTC(LY, LM - 1, LD + day - 1));
// The Monday on or before a day, as a puzzle number.
export const weekStartOf = (day: number) => day - ((dateOf(day).getUTCDay() + 6) % 7);
// The first puzzle of a day's calendar month.
export const monthStartOf = (day: number) => day - (dateOf(day).getUTCDate() - 1);
const shortDate = (day: number) => dateOf(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const monthName = (day: number) => dateOf(day).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });

// All the guesses behind a player's wins, from the running totals.
const winGuessesOf = (r: BoardRow) => (typeof r.win_guesses === 'number' ? r.win_guesses : (r.dist ?? []).reduce((s, n, i) => s + n * (i + 1), 0));
// All-time average guesses per game, from the running totals.
export function avgOf(r: BoardRow) {
	if (r.played <= 0) return Infinity;
	return (winGuessesOf(r) + LOSS * Math.max(0, r.played - r.wins)) / r.played;
}
// All-time points, scored the same way as the week and month: each win is
// worth LOSS minus its guesses, and a loss is worth nothing.
export const allPointsOf = (r: BoardRow) => (r.wins > 0 ? Math.max(0, LOSS * r.wins - winGuessesOf(r)) : 0);
const winPctOf = (r: BoardRow) => (r.played ? Math.min(100, Math.round((r.wins / r.played) * 100)) : 0);
const streakOf = (r: BoardRow, today: number) => (r.last_win >= today - 1 ? r.streak : 0);
const avgText = (r: BoardRow) => (r.played > 0 ? two(avgOf(r)) : F.notYet);

// Points for everyone with a result between two days, most points first.
export function standings(history: HistoryRow[], from: number, to: number) {
	const by = new Map<string, { pid: string; points: number; days: number; total: number }>();
	for (const h of history) {
		if (h.day < from || h.day > to) continue;
		const s = by.get(h.pid) ?? { pid: h.pid, points: 0, days: 0, total: 0 };
		s.points += pointsOf(h);
		s.days += 1;
		s.total += scoreOf(h);
		by.set(h.pid, s);
	}
	return [...by.values()].sort((a, b) => b.points - a.points || a.total / a.days - b.total / b.days);
}

// The podium for one day: up to three places by guesses, among the winners.
// Everyone with the same number of guesses shares a place.
export function podium(history: HistoryRow[], day: number) {
	const wins = history.filter((h) => h.day === day && h.won);
	const counts = [...new Set(wins.map((h) => h.guesses))].sort((a, b) => a - b).slice(0, 3);
	return counts.map((guesses) => ({ guesses, pids: wins.filter((h) => h.guesses === guesses).map((h) => h.pid) }));
}

export function daySummary(history: HistoryRow[], day: number) {
	const rows = history.filter((h) => h.day === day);
	return {
		played: rows.length,
		solved: rows.filter((h) => h.won).length,
		avg: rows.length ? rows.reduce((s, h) => s + scoreOf(h), 0) / rows.length : NaN,
	};
}

// How a did against b on the days they both finished, from a's side.
export function headToHead(history: HistoryRow[], a: string, b: string) {
	const mine = new Map(history.filter((h) => h.pid === a).map((h) => [h.day, scoreOf(h)]));
	let w = 0;
	let l = 0;
	let t = 0;
	for (const h of history) {
		if (h.pid !== b || !mine.has(h.day)) continue;
		const x = mine.get(h.day)!;
		const y = scoreOf(h);
		if (x < y) w++;
		else if (x > y) l++;
		else t++;
	}
	return { n: w + l + t, w, l, t };
}

// The family streak: days in a row with at least min people finishing. Today
// counts once enough have played, and until then doesn't break the run.
export function familyStreak(history: HistoryRow[], today: number, min: number) {
	const count = new Map<number, number>();
	for (const h of history) count.set(h.day, (count.get(h.day) ?? 0) + 1);
	const played = count.get(today) ?? 0;
	let days = 0;
	for (let d = played >= min ? today : today - 1; d >= 1 && (count.get(d) ?? 0) >= min; d--) days++;
	return { days, left: Math.max(0, min - played) };
}
// Writes it into an element: the streak, then a smaller line about today.
export function paintFamilyStreak(el: HTMLElement, history: HistoryRow[], today: number) {
	const T = F.together;
	const { days, left } = familyStreak(history, today, T.min);
	el.replaceChildren(h('strong', {}, fill(!days ? T.none : days === 1 ? T.lineOne : T.line, { n: days })), h('span', { class: 'caption' }, fill(left ? T.rule : T.done, { min: T.min, left })));
}

// The first full week the history covers: the first Monday with at least
// three people's results already being saved. Earlier weeks would only be
// partly there, and would look like everyone had a bad one.
export function firstFullWeek(history: HistoryRow[]) {
	const count = new Map<number, number>();
	for (const h of history) count.set(h.day, (count.get(h.day) ?? 0) + 1);
	const from = Math.min(...[...count].filter(([, n]) => n >= 3).map(([d]) => d));
	if (!Number.isFinite(from)) return null;
	const monday = weekStartOf(from);
	return monday === from ? from : monday + 7;
}

// Calendar weeks, Monday to Sunday, where the player won all seven days.
export function perfectWeeks(history: HistoryRow[], pid: string) {
	const won = new Set(history.filter((h) => h.pid === pid && h.won).map((h) => h.day));
	let n = 0;
	for (const monday of new Set([...won].map(weekStartOf))) {
		if (Array.from({ length: 7 }, (_, i) => monday + i).every((d) => won.has(d))) n++;
	}
	return n;
}

// The winners of every finished week or month in the history, newest first.
// Everyone tied on the most points shares the win.
export interface Champion { start: number; end: number; pids: string[]; points: number }
const endOfMonth = (start: number) => {
	const d = dateOf(start);
	return start + new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate() - 1;
};
export function champions(history: HistoryRow[], today: number, kind: 'week' | 'month'): Champion[] {
	const startOf = kind === 'week' ? weekStartOf : monthStartOf;
	const current = startOf(today);
	const starts = [...new Set(history.map((x) => startOf(x.day)))].filter((s) => s < current).sort((a, b) => b - a);
	const out: Champion[] = [];
	for (const start of starts) {
		const end = kind === 'week' ? start + 6 : endOfMonth(start);
		const table = standings(history, Math.max(1, start), end);
		if (!table.length || table[0].points <= 0) continue;
		out.push({ start, end, points: table[0].points, pids: table.filter((s) => s.points === table[0].points).map((s) => s.pid) });
	}
	return out;
}

// A person's favorite opening word, in a sentence. A word is a favorite once
// it's been used twice; two or three can tie.
export function starterLine(openers: OpenerRow[], pid: string) {
	const K = F.card;
	const mine = openers.filter((o) => o.pid === pid);
	const games = mine.reduce((s, o) => s + o.times, 0);
	const most = Math.max(0, ...mine.map((o) => o.times));
	if (most < 2) return games < 3 ? K.starterSoon : fill(K.starterNone, { n: games });
	const top = mine.filter((o) => o.times === most).map((o) => o.word.toUpperCase()).sort();
	if (top.length > 3) return fill(K.starterMany, { n: top.length, times: most });
	if (top.length > 1) return fill(K.starterTie, { words: `${top.slice(0, -1).join(', ')} and ${top[top.length - 1]}`, times: most });
	return fill(K.starterOne, { word: top[0], times: most, games });
}

export function badgesOf(r: BoardRow, history: HistoryRow[], titles: { week: number; month: number } = { week: 0, month: 0 }) {
	const dist = r.dist ?? [];
	const out: { key: BadgeKey; count: number }[] = [];
	if ((dist[0] ?? 0) > 0) out.push({ key: 'firstTry', count: dist[0] });
	if ((dist[5] ?? 0) > 0) out.push({ key: 'clutch', count: dist[5] });
	if (r.max_streak >= 7) out.push({ key: 'hotStreak', count: 1 });
	const weeks = r.pid ? perfectWeeks(history, r.pid) : 0;
	if (weeks > 0) out.push({ key: 'perfectWeek', count: weeks });
	if (r.played >= 30) out.push({ key: 'regular', count: 1 });
	if (titles.week > 0) out.push({ key: 'weeklyChamp', count: titles.week });
	if (titles.month > 0) out.push({ key: 'monthlyChamp', count: titles.month });
	return out;
}

// A small element builder: h('p', { class: 'caption' }, 'text', child).
function h(tag: string, attrs: Record<string, string | boolean | undefined> = {}, ...kids: (Node | string | null | undefined | false)[]) {
	const el = document.createElement(tag);
	for (const [k, v] of Object.entries(attrs)) {
		if (v === undefined || v === false) continue;
		el.setAttribute(k, v === true ? '' : v);
	}
	for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
	return el;
}

interface Line {
	pid?: string;
	name: string;
	rank?: number | null;
	muted?: boolean;
	cells: { text: string; muted?: boolean }[];
}

export class FamilyBoard {
	private view: View = 'today';
	private sort: AllSort = 'avg';
	private card: string | null = null;
	// The points chart: each week or a running total, and who you're next to.
	private chartMode: 'weeks' | 'total' = 'weeks';
	private rival: string | null = null;
	private players: BoardRow[] = [];
	private history: HistoryRow[] | null = null;
	private openers: OpenerRow[] | null = null;
	// Every finished week's and month's winners, newest first, worked out on each draw.
	private weekChamps: Champion[] = [];
	private monthChamps: Champion[] = [];
	private out: HTMLElement;

	constructor(private o: Options) {
		this.out = o.el.querySelector<HTMLElement>('[data-board-view]')!;
		o.el.addEventListener('click', (e) => this.click(e), { signal: o.signal });
		o.el.addEventListener(
			'change',
			(e) => {
				const pick = (e.target as Element).closest<HTMLSelectElement>('[data-rival]');
				if (!pick) return;
				this.rival = pick.value;
				this.redrawChart('[data-rival]');
			},
			{ signal: o.signal },
		);
	}

	// Everything needs the database's December 2026 setup: player ids, wins
	// by guesses, and the daily history. Before that, only Today shows.
	private get full() {
		return this.history !== null && this.players.length > 0 && this.players.every((r) => typeof r.pid === 'string' && Array.isArray(r.dist));
	}

	set(players: BoardRow[], history: HistoryRow[] | null, openers: OpenerRow[] | null = null) {
		this.players = players;
		this.history = history;
		this.openers = openers;
		if (this.card && !players.some((r) => r.pid === this.card)) this.card = null;
		this.render();
	}

	private click(e: Event) {
		const t = (e.target as Element).closest<HTMLElement>('[data-view], [data-sort], [data-card], [data-back], [data-mode], [data-share-recap]');
		if (!t || !this.o.el.contains(t)) return;
		if (t.dataset.shareRecap !== undefined) return void this.shareRecap(t.closest<HTMLElement>('.rd-recap')!);
		if (t.dataset.mode) {
			this.chartMode = t.dataset.mode as 'weeks' | 'total';
			return this.redrawChart(`[data-mode="${this.chartMode}"]`);
		}
		if (t.dataset.view) {
			this.view = t.dataset.view as View;
			this.card = null;
		} else if (t.dataset.sort) {
			this.sort = t.dataset.sort as AllSort;
		} else if (t.dataset.card) {
			this.card = t.dataset.card;
		} else {
			this.card = null;
		}
		this.render();
		if (t.dataset.card || t.dataset.back !== undefined) this.out.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: false });
	}

	private isMe(r: { pid?: string; name: string }) {
		const me = this.o.me();
		if (!me) return false;
		return me.pid && r.pid ? r.pid === me.pid : r.name.toLowerCase() === me.name.toLowerCase();
	}

	private nameOf(pid: string) {
		return this.players.find((r) => r.pid === pid)?.name ?? '';
	}

	private names(pids: string[]) {
		return pids.map((p) => this.nameOf(p)).filter(Boolean).join(', ');
	}

	render() {
		const full = this.full;
		const views = this.o.el.querySelector<HTMLElement>('[data-views]')!;
		views.hidden = !full;
		if (!full) this.view = 'today';
		views.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === this.view)));
		this.weekChamps = full ? champions(this.history!, this.o.today(), 'week') : [];
		this.monthChamps = full ? champions(this.history!, this.o.today(), 'month') : [];
		this.renderTotals(full);

		const parts: Node[] = [];
		if (!this.players.length) parts.push(h('p', { class: 'caption' }, F.empty));
		else if (full && this.card) parts.push(...this.cardView(this.card));
		else if (this.view === 'week' || this.view === 'month') parts.push(...this.periodView(this.view));
		else if (this.view === 'all') parts.push(...this.allView());
		else if (this.view === 'words') parts.push(...this.wordsView());
		else parts.push(...this.todayView(full));
		this.out.replaceChildren(...parts);
		if (this.people) paintPeople(this.out);
	}

	// People (Side Quests profiles) show once the database has the Side
	// Quests setup, which sends a look with every player. Before that the
	// board is drawn as it always was. Someone without a look yet is the
	// plain default person.
	private get people() {
		return this.players.some((r) => 'look' in r);
	}
	private lookOf(pid: string) {
		return this.players.find((r) => r.pid === pid)?.look ?? {};
	}
	private head(pid: string | undefined, name: string) {
		if (!this.people || !pid) return null;
		return personSlot(this.lookOf(pid), { crop: 'head', initial: name, cls: 'sq-head-ring rd-head' });
	}

	private renderTotals(full: boolean) {
		const el = this.o.el.querySelector<HTMLElement>('[data-totals]')!;
		el.hidden = !full;
		const together = this.o.el.querySelector<HTMLElement>('[data-together]');
		if (together) together.hidden = !full;
		if (!full) return;
		const today = this.o.today();
		if (together) paintFamilyStreak(together, this.history!, today);
		const done = this.players.filter((r) => r.game_day === today && (r.game_status === 'won' || r.game_status === 'lost')).length;
		const games = this.players.reduce((s, r) => s + r.played, 0);
		const total = this.players.reduce((s, r) => s + (r.played > 0 ? avgOf(r) * r.played : 0), 0);
		el.textContent = fill(F.totals, { played: done, players: this.players.length, games, avg: games ? two(total / games) : F.notYet });
	}

	// A table of players. Names open their card once the full board is on.
	private table(heads: (string | { text: string; sort: AllSort })[], lines: Line[]) {
		const full = this.full;
		const head = h(
			'tr',
			{},
			...heads.map((x) => {
				if (typeof x === 'string') return h('th', { scope: 'col' }, x);
				const on = this.sort === x.sort;
				return h(
					'th',
					{ scope: 'col', 'aria-sort': on ? (x.sort === 'avg' ? 'ascending' : 'descending') : undefined },
					h('button', { type: 'button', class: 'rd-sort', 'data-sort': x.sort, 'aria-pressed': String(on) }, x.text),
				);
			}),
		);
		const body = h('tbody');
		for (const line of lines.slice(0, 60)) {
			const me = this.isMe(line);
			const name = h('th', { scope: 'row' });
			if (line.rank) name.append(h('span', { class: 'rd-rank' }, `${line.rank}.`));
			const head = this.head(line.pid, line.name);
			if (head) name.append(head);
			name.append(full && line.pid ? h('button', { type: 'button', class: 'rd-name', 'data-card': line.pid }, line.name) : line.name);
			if (me) name.append(h('span', { class: 'rd-you' }, ` (${F.you})`));
			if (line.pid) name.append(...this.trophiesFor(line.pid));
			body.append(
				h(
					'tr',
					{ 'data-me': me, 'data-unranked': line.muted },
					name,
					...line.cells.map((c) => h('td', { class: c.muted ? 'rd-notyet' : undefined }, c.text)),
				),
			);
		}
		return h('table', { class: 'rd-table' }, h('caption', { class: 'sr-only' }, F.heading), h('thead', {}, head), body);
	}

	// The latest week's and month's winners carry a trophy next to their name.
	private trophiesFor(pid: string): Node[] {
		const T = F.trophies;
		const out: Node[] = [];
		if (this.weekChamps[0]?.pids.includes(pid)) out.push(h('span', { class: 'rd-trophy', role: 'img', title: T.weekTitle, 'aria-label': T.weekTitle }, T.week));
		if (this.monthChamps[0]?.pids.includes(pid)) out.push(h('span', { class: 'rd-trophy', role: 'img', title: T.monthTitle, 'aria-label': T.monthTitle }, T.month));
		return out;
	}

	private todayView(full: boolean): Node[] {
		const today = this.o.today();
		const result = (r: BoardRow) => (r.game_day !== today ? 8 : r.game_status === 'won' ? r.game_guesses : r.game_status === 'lost' ? 7 : 8);
		const lines = [...this.players]
			.sort((a, b) => result(a) - result(b) || streakOf(b, today) - streakOf(a, today) || a.name.localeCompare(b.name))
			.map((r): Line => {
				const t = result(r);
				const text = t <= TRIES ? `${t}/${TRIES}` : t === 7 ? `X/${TRIES}` : F.notYet;
				return { pid: r.pid, name: r.name, cells: [{ text, muted: t === 8 }, { text: String(streakOf(r, today)) }, { text: String(winPctOf(r)) }] };
			});
		const C = F.columns;
		const parts: Node[] = [this.table([C.name, C.today, C.streak, C.winPct], lines)];
		// Mondays open with last week's recap.
		const recap = full && weekStartOf(today) === today ? this.recap() : null;
		if (recap) parts.unshift(recap);
		if (full && today > 1) parts.push(this.yesterday(today - 1));
		return parts;
	}

	private yesterday(day: number) {
		const history = this.history!;
		const sum = daySummary(history, day);
		const box = h('section', { class: 'rd-yesterday' }, h('h3', { class: 'label' }, fill(F.yesterday, { n: day, word: this.o.wordFor(day).toUpperCase() })));
		if (!sum.played) {
			box.append(h('p', { class: 'caption' }, F.yesterdayNone));
			return box;
		}
		const places = podium(history, day);
		if (places.length) {
			// Shown 2nd, 1st, 3rd, like a real podium.
			const order = [1, 0, 2].filter((i) => places[i]);
			box.append(
				h(
					'ol',
					{ class: 'rd-podium' },
					...order.map((i) =>
						h(
							'li',
							{ 'data-place': String(i + 1) },
							this.podiumPeople(places[i].pids, i === 0),
							h('span', { class: 'rd-podium-names' }, this.names(places[i].pids)),
							h('span', { class: 'rd-podium-step' }, h('span', { class: 'rd-podium-place' }, F.places[i]), h('span', {}, `${places[i].guesses}/${TRIES}`)),
						),
					),
				),
			);
		}
		box.append(h('p', { class: 'caption' }, fill(F.yesterdaySummary, { solved: sum.solved, played: sum.played, avg: two(sum.avg) })));
		return box;
	}

	// Everyone on one step of the podium, standing. First place waves.
	private podiumPeople(pids: string[], first: boolean) {
		if (!this.people) return null;
		const shown = pids.slice(0, 3);
		return h(
			'span',
			{ class: 'rd-podium-people', 'aria-hidden': 'true', 'data-n': String(shown.length) },
			...shown.map((pid) => {
				const look = this.lookOf(pid);
				return personSlot(first && look && typeof look === 'object' ? { ...look, pose: 'wave' } : look, { crop: 'full', initial: this.nameOf(pid) });
			}),
		);
	}

	private periodView(kind: 'week' | 'month'): Node[] {
		const history = this.history!;
		const today = this.o.today();
		const start = kind === 'week' ? weekStartOf(today) : monthStartOf(today);
		const label = kind === 'week' ? fill(F.weekLabel, { date: shortDate(start) }) : monthName(today);
		const table = standings(history, Math.max(1, start), today);
		const parts: Node[] = [h('h3', { class: 'label' }, label)];
		const recap = kind === 'week' ? this.recap() : null;
		if (recap) parts.unshift(recap);
		if (!table.length) parts.push(h('p', { class: 'caption' }, F.periodEmpty));
		else {
			let rank = 0;
			let prev = -1;
			const lines = table.map((s, i): Line => {
				if (s.points !== prev) rank = i + 1;
				prev = s.points;
				return { pid: s.pid, name: this.nameOf(s.pid), rank, cells: [{ text: String(s.points) }, { text: String(s.days) }, { text: two(s.total / s.days) }] };
			});
			const C = F.columns;
			parts.push(this.table([C.name, C.points, C.days, C.avg], lines));
		}
		parts.push(h('p', { class: 'caption' }, kind === 'week' ? F.pointsNote : F.monthNote));
		if (kind === 'week') parts.push(this.chartBox(null));

		// Last week's or last month's winner, then every earlier winner.
		const champs = kind === 'week' ? this.weekChamps : this.monthChamps;
		const icon = F.trophies[kind];
		let earlier = champs;
		if (champs[0] && champs[0].end === start - 1) {
			// The recap already names last week's winner.
			if (!recap) parts.push(h('p', { class: 'rd-lastwin' }, `${icon} `, fill(kind === 'week' ? F.lastWeek : F.lastMonth, { names: this.names(champs[0].pids), points: champs[0].points })));
			earlier = champs.slice(1);
		}
		if (earlier.length) {
			const when = (c: Champion) => (kind === 'week' ? fill(F.weekLabel, { date: shortDate(c.start) }) : monthName(c.start));
			parts.push(
				h(
					'section',
					{ class: 'rd-trophies' },
					h('h3', { class: 'label' }, F.trophyCase),
					h('ol', {}, ...earlier.map((c) => h('li', {}, `${icon} `, fill(F.trophyLine, { when: when(c), names: this.names(c.pids), points: c.points })))),
				),
			);
		}
		return parts;
	}

	// Last week, in a few lines. Null until there's a finished week to tell.
	private recapLines(): { date: string; lines: string[] } | null {
		const history = this.history!;
		const today = this.o.today();
		const end = weekStartOf(today) - 1;
		const start = end - 6;
		const champ = this.weekChamps[0];
		if (!champ || champ.end !== end) return null;
		const C = F.recap;
		const table = standings(history, Math.max(1, start), end).filter((s) => this.nameOf(s.pid));
		const next = table.find((s) => s.points < champ.points);
		const seconds = next ? table.filter((s) => s.points === next.points).map((s) => s.pid) : [];
		const lines = [
			fill(C.winner, { names: this.together(champ.pids), points: champ.points }) + (next && next.points > 0 ? fill(C.second, { names: this.together(seconds), points: next.points }) : ''),
		];
		const longest = Math.max(0, ...this.players.map((r) => streakOf(r, today)));
		if (longest >= 2) lines.push(fill(C.streak, { names: this.together(this.players.filter((r) => streakOf(r, today) === longest).map((r) => r.pid!)), n: longest }));
		const days = Array.from({ length: 7 }, (_, i) => start + i)
			.filter((d) => d >= 1)
			.map((d) => ({ d, ...daySummary(history, d) }))
			.filter((s) => s.played >= 3);
		const word = (d: number) => this.o.wordFor(d).toUpperCase();
		if (days.length >= 2) {
			const hard = days.reduce((a, b) => (b.avg > a.avg ? b : a));
			const easy = days.reduce((a, b) => (b.avg < a.avg ? b : a));
			if (hard.avg > easy.avg) lines.push(fill(C.hardest, { word: word(hard.d), avg: two(hard.avg) }), fill(C.easiest, { word: word(easy.d), avg: two(easy.avg) }));
		}
		const wins = history.filter((x) => x.day >= start && x.day <= end && x.won && this.nameOf(x.pid));
		const fewest = Math.min(...wins.map((x) => x.guesses));
		if (wins.length && fewest <= 3) lines.push(fill(C.best, { n: fewest, names: this.together([...new Set(wins.filter((x) => x.guesses === fewest).map((x) => x.pid))]) }));
		return { date: shortDate(start), lines };
	}

	// "Dot", "Dot and Bea", "Dot, Bea and Cal", in the order of the alphabet.
	private together(pids: string[]) {
		const all = pids.map((p) => this.nameOf(p)).filter(Boolean).sort((a, b) => a.localeCompare(b));
		return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : (all[0] ?? '');
	}

	private recap(): HTMLElement | null {
		const r = this.recapLines();
		if (!r) return null;
		const C = F.recap;
		return h(
			'section',
			{ class: 'rd-recap' },
			h('h3', { class: 'label' }, C.heading),
			h('ul', {}, ...r.lines.map((t) => h('li', {}, t))),
			h('button', { type: 'button', class: 'btn solid', 'data-share-recap': true }, C.share),
			h('p', { class: 'caption', role: 'status', 'aria-live': 'polite' }),
		);
	}

	private async shareRecap(box: HTMLElement) {
		const r = this.recapLines();
		if (!r) return;
		const C = F.recap;
		const text = `${fill(C.title, { date: r.date })}\n\n${r.lines.join('\n')}\n${ROSEDLE.share.url}`;
		const did = await shareText(text);
		if (this.o.signal.aborted) return;
		const note = box.querySelector<HTMLElement>('[role="status"]')!;
		note.textContent = did === 'copied' ? C.copied : did === 'failed' ? C.copyFailed : '';
		if (did !== 'failed' || box.querySelector('textarea')) return;
		const area = h('textarea', { class: 'rd-share-text', readonly: true, rows: '8', 'aria-label': C.heading }) as HTMLTextAreaElement;
		area.value = text;
		box.append(area);
		area.select();
	}

	// Points across weeks: you, one other person, and everyone else behind.
	// On a person's card the other person is fixed; on the Week board they're
	// picked from a list. Before there's a full week, a line says so.
	private chartBox(fixed: string | null): HTMLElement {
		const C = F.chart;
		const box = h('section', { class: 'rd-weeks', 'data-chart': fixed ?? '' }, h('h3', { class: 'label' }, C.heading));
		const history = this.history!;
		const today = this.o.today();
		const first = firstFullWeek(history);
		const me = this.o.me()?.pid;
		const thisWeek = weekStartOf(today);
		if (first === null || first >= thisWeek || !me) {
			box.append(h('p', { class: 'caption' }, C.soon));
			return box;
		}

		// Every week's points for everyone with a result since then.
		const starts: number[] = [];
		for (let w = first; w <= thisWeek; w += 7) starts.push(w);
		const tables = starts.map((w) => new Map(standings(history, w, Math.min(w + 6, today)).map((s) => [s.pid, s.points] as const)));
		const sum = (pid: string) => tables.reduce((t, m) => t + (m.get(pid) ?? 0), 0);
		const people = [...new Set([me, ...tables.flatMap((m) => [...m.keys()])])].filter((p) => this.nameOf(p)).sort((a, b) => sum(b) - sum(a) || this.nameOf(a).localeCompare(this.nameOf(b)));
		const others = people.filter((p) => p !== me);
		// To begin with, you're next to whoever has the most points besides you.
		const picked = fixed ?? (this.rival && others.includes(this.rival) ? this.rival : (others[0] ?? null));
		const other = picked === me ? null : picked;
		const name = other ? this.nameOf(other) : '';

		const weekly = this.chartMode === 'weeks';
		let lines: ChartLine[];
		let ticks: { at: number; text: string }[];
		let start: number;
		let when: (at: number) => string;
		if (weekly) {
			// The latest eight weeks, so the dates always have room.
			const from = Math.max(0, starts.length - 8);
			lines = people.map((pid) => ({ pid, name: this.nameOf(pid), values: tables.slice(from).map((m) => m.get(pid) ?? 0) }));
			const shown = starts.slice(from);
			const every = Math.ceil(shown.length / 5);
			ticks = shown.map((w, i) => ({ at: i, text: w === thisWeek ? C.thisWeek : shortDate(w) })).filter((t) => (shown.length - 1 - t.at) % every === 0);
			start = shown.length - 2;
			when = (at) => shortDate(shown[at]);
		} else {
			const by = new Map(people.map((pid) => [pid, Array<number>(today - first + 1).fill(0)] as const));
			for (const x of history) if (x.day >= first && x.day <= today) by.get(x.pid)?.splice(x.day - first, 1, pointsOf(x));
			lines = people.map((pid) => {
				let t = 0;
				return { pid, name: this.nameOf(pid), values: by.get(pid)!.map((v) => (t += v)) };
			});
			const every = Math.ceil(starts.length / 5);
			ticks = starts.map((w) => ({ at: w - first, text: shortDate(w) })).filter((_, i) => (starts.length - 1 - i) % every === 0);
			start = today - first;
			when = (at) => shortDate(first + at);
		}
		const valueOf = (pid: string | null, at: number) => lines.find((l) => l.pid === pid)?.values[at] ?? 0;
		const last = lines[0].values.length - 1;
		const say = (at: number) => {
			const text = weekly ? (at === last ? C.sayNow : C.sayWeek) : C.sayTotal;
			// With nobody to compare with, the second half of the line goes.
			return fill(other ? text : text.replace(/, \{name\}.*$/, ''), { when: when(at), mine: valueOf(me, at), name, theirs: valueOf(other, at) });
		};

		box.append(
			h(
				'div',
				{ class: 'rd-views rd-modes', role: 'group', 'aria-label': C.modesLabel },
				...(['weeks', 'total'] as const).map((m) => h('button', { type: 'button', 'data-mode': m, 'aria-pressed': String(m === this.chartMode) }, C.modes[m])),
			),
		);
		if (!fixed && others.length > 1) {
			const select = h('select', { id: 'rd-rival', 'data-rival': true }, ...others.map((pid) => h('option', { value: pid, selected: pid === other }, this.nameOf(pid))));
			box.append(h('p', { class: 'rd-rival' }, h('label', { for: 'rd-rival' }, C.compare), select));
		}
		const key = (who: string, text: string) => h('li', { 'data-who': who }, h('span', { 'aria-hidden': 'true' }), text);
		box.append(
			pointsChart({ lines, ticks, open: weekly, start, label: fill(other ? C.label : C.label.replace(' and {name}', ''), { name }), say }, me, other),
			h('ul', { class: 'rd-key-list' }, key('mine', C.you), other ? key('other', name) : null, people.length > (other ? 2 : 1) ? key('rest', C.rest) : null),
		);

		// The same numbers as a table: the last three full weeks and this one.
		const cols = starts.slice(-4);
		const from = starts.length - cols.length;
		box.append(
			h(
				'details',
				{ class: 'rd-numbers' },
				h('summary', {}, C.table),
				this.table(
					[F.columns.name, ...cols.map((w) => (w === thisWeek ? C.thisWeek : shortDate(w)))],
					people.map((pid): Line => ({ pid, name: this.nameOf(pid), cells: cols.map((_, i) => ({ text: String(tables[from + i].get(pid) ?? 0) })) })),
				),
			),
		);
		return box;
	}

	// Redraws only the chart, keeping the reader's place on the page.
	private redrawChart(focus: string) {
		const old = this.out.querySelector<HTMLElement>('[data-chart]');
		if (!old) return;
		const open = old.querySelector('details')?.open;
		const next = this.chartBox(old.dataset.chart || null);
		if (open) next.querySelector('details')!.open = true;
		old.replaceWith(next);
		if (this.people) paintPeople(next);
		next.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
	}

	private allView(): Node[] {
		const min = F.minGames;
		const metric: Record<AllSort, (r: BoardRow) => number> = {
			avg: (r) => avgOf(r),
			points: (r) => -allPointsOf(r),
			games: (r) => -r.played,
			win: (r) => -winPctOf(r),
		};
		const m = metric[this.sort];
		const sorted = [...this.players].sort(
			(a, b) => Number(b.played >= min) - Number(a.played >= min) || m(a) - m(b) || b.played - a.played || a.name.localeCompare(b.name),
		);
		let rank = 0;
		let prev = NaN;
		const lines = sorted.map((r, i): Line => {
			const ranked = r.played >= min;
			if (ranked && m(r) !== prev) rank = i + 1;
			if (ranked) prev = m(r);
			return {
				pid: r.pid,
				name: r.name,
				rank: ranked ? rank : null,
				muted: !ranked,
				cells: [{ text: avgText(r), muted: r.played === 0 }, { text: String(allPointsOf(r)) }, { text: String(r.played) }, { text: String(winPctOf(r)) }],
			};
		});
		const C = F.columns;
		return [
			this.table([C.name, { text: C.avg, sort: 'avg' }, { text: C.points, sort: 'points' }, { text: C.games, sort: 'games' }, { text: C.winPct, sort: 'win' }], lines),
			h('p', { class: 'caption' }, fill(F.allNote, { n: min })),
			this.records(),
		];
	}

	// Family records from the running totals, so they go back to day one.
	private records() {
		const R = F.records;
		const list = h('dl', { class: 'rd-records' });
		const add = (label: string, text: string | Node) => text && list.append(h('div', {}, h('dt', {}, label), h('dd', {}, text)));
		// Each record holder with their head, then the same text as before.
		const holders = (rows: BoardRow[], text: string) => {
			const heads = rows.map((r) => this.head(r.pid, r.name)).filter((x): x is HTMLSpanElement => Boolean(x));
			return heads.length ? h('span', { class: 'rd-rec' }, h('span', { class: 'rd-rec-heads' }, ...heads), text) : text;
		};
		const counted = (pick: (r: BoardRow) => number) => {
			const rows = this.players.filter((r) => pick(r) > 0).sort((a, b) => pick(b) - pick(a) || a.name.localeCompare(b.name));
			return rows.length ? holders(rows, rows.map((r) => `${r.name} (${pick(r)})`).join(', ')) : '';
		};
		const best = (pick: (r: BoardRow) => number) => {
			const top = Math.max(0, ...this.players.map(pick));
			const rows = this.players.filter((r) => pick(r) === top);
			return top > 0 ? holders(rows, `${rows.map((r) => r.name).join(', ')} (${top})`) : '';
		};
		add(R.firstTry, counted((r) => r.dist?.[0] ?? 0));
		add(R.streak, best((r) => r.max_streak));
		add(R.games, best((r) => r.played));
		add(R.clutch, counted((r) => r.dist?.[5] ?? 0));
		return h('section', { class: 'rd-records-box' }, h('h3', { class: 'label' }, R.heading), list);
	}

	private wordsView(): Node[] {
		const history = this.history!;
		const today = this.o.today();
		const days = [...new Set(history.map((x) => x.day))].filter((d) => d >= 1 && d < today).sort((a, b) => b - a);
		if (!days.length) return [h('p', { class: 'caption' }, F.wordsEmpty)];
		const sums = days.map((d) => ({ d, ...daySummary(history, d) }));
		const word = (d: number) => this.o.wordFor(d).toUpperCase();
		const parts: Node[] = [];
		const rated = sums.filter((s) => s.played >= 3);
		if (rated.length >= 2) {
			const tough = rated.reduce((a, b) => (b.avg > a.avg ? b : a));
			const easy = rated.reduce((a, b) => (b.avg < a.avg ? b : a));
			parts.push(
				h(
					'div',
					{ class: 'rd-word-extremes' },
					h('p', {}, fill(F.wordsToughest, { word: word(tough.d), avg: two(tough.avg) })),
					h('p', {}, fill(F.wordsEasiest, { word: word(easy.d), avg: two(easy.avg) })),
				),
			);
		}
		parts.push(
			h(
				'ol',
				{ class: 'rd-words' },
				...sums.map((s) => {
					const top = podium(history, s.d)[0];
					return h(
						'li',
						{},
						h('p', { class: 'rd-word-head' }, h('span', { class: 'rd-word-num' }, `No. ${s.d}`), h('span', { class: 'rd-word' }, word(s.d))),
						h('p', { class: 'caption' }, fill(F.wordLine, { solved: s.solved, played: s.played, avg: two(s.avg) })),
						top ? h('p', { class: 'caption' }, fill(F.wordBest, { names: this.names(top.pids), n: `${top.guesses}/${TRIES}` })) : null,
					);
				}),
			),
		);
		return parts;
	}

	private cardView(pid: string): Node[] {
		const r = this.players.find((x) => x.pid === pid)!;
		const history = this.history!;
		const today = this.o.today();
		const K = F.card;
		const me = this.isMe(r);

		const stats = h(
			'dl',
			{ class: 'rd-card-stats' },
			...(
				[
					[K.games, String(r.played)],
					[K.winPct, String(winPctOf(r))],
					[K.avg, r.played ? two(avgOf(r)) : '0'],
					[K.streak, String(streakOf(r, today))],
					[K.best, String(r.max_streak)],
				] as const
			).map(([label, value]) => h('div', {}, h('dt', {}, label), h('dd', {}, value))),
		);

		// Wins by number of guesses, then losses as X.
		const dist = Array.from({ length: TRIES }, (_, i) => r.dist?.[i] ?? 0);
		const losses = Math.max(0, r.played - r.wins);
		const bars = [...dist.map((n, i) => [String(i + 1), n] as const), ['X', losses] as const];
		const top = Math.max(1, ...bars.map(([, n]) => n));
		const chart = h(
			'ol',
			{ class: 'rd-dist' },
			...bars.map(([label, n]) =>
				h('li', {}, h('span', { class: 'rd-dist-n' }, label), h('span', { class: 'rd-dist-bar', style: `--w: ${n / top}` }, h('span', {}, String(n)))),
			),
		);

		const earned = badgesOf(r, history, {
			week: this.weekChamps.filter((c) => c.pids.includes(pid)).length,
			month: this.monthChamps.filter((c) => c.pids.includes(pid)).length,
		});
		const badges = earned.length
			? h(
					'ul',
					{ class: 'rd-badges' },
					...earned.map((b) =>
						h(
							'li',
							{},
							h('span', { class: 'rd-badge-name' }, b.count > 1 ? `${F.badges[b.key].label} ×${b.count}` : F.badges[b.key].label),
							h('span', { class: 'rd-badge-text' }, F.badges[b.key].text),
						),
					),
				)
			: h('p', { class: 'caption' }, K.noBadges);

		// Lately: the last 7 saved results against the all-time average, with
		// a line of the last 14 (higher is fewer guesses).
		const mine = history.filter((x) => x.pid === pid).sort((a, b) => a.day - b.day);
		const recent = mine.slice(-7);
		const lately = h('section', {}, h('h3', { class: 'label' }, K.trendHeading));
		if (recent.length >= 3) {
			const avg = recent.reduce((s, x) => s + scoreOf(x), 0) / recent.length;
			lately.append(h('p', {}, fill(K.trend, { n: recent.length, recent: two(avg), all: r.played ? two(avgOf(r)) : two(avg) })), sparkline(mine.slice(-14)));
		} else {
			lately.append(h('p', { class: 'caption' }, K.trendSoon));
		}

		const parts: Node[] = [
			h('button', { type: 'button', class: 'rd-linkbtn', 'data-back': true }, `← ${F.back}`),
			h('h3', { class: 'h4 rd-card-name', tabindex: '-1', 'data-focus': true }, this.head(pid, r.name), r.name, me ? h('span', { class: 'rd-you' }, ` (${F.you})`) : null, ...this.trophiesFor(pid)),
			...(this.people ? [h('a', { class: 'textlink rd-profile-link', href: `/play/#p=${encodeURIComponent(pid)}` }, fill(F.profileLink, { name: r.name }))] : []),
			stats,
			...(this.openers ? [h('section', {}, h('h3', { class: 'label' }, K.starter), h('p', {}, starterLine(this.openers, pid)))] : []),
			h('section', {}, h('h3', { class: 'label' }, K.guesses), chart),
			h('section', {}, h('h3', { class: 'label' }, K.badges), badges),
			lately,
		];

		const mePid = this.o.me()?.pid;
		if (mePid && mePid !== pid) {
			const v = headToHead(history, mePid, pid);
			parts.push(
				h(
					'section',
					{},
					h('h3', { class: 'label' }, K.versus),
					h('p', {}, v.n ? fill(K.h2h, { n: v.n, w: v.w, l: v.l, t: v.t, name: r.name }) : fill(K.h2hNone, { name: r.name })),
				),
			);
		}
		if (mePid && this.history!.some((x) => x.pid === pid)) parts.push(this.chartBox(pid));
		return parts;
	}
}

// A small line of results, oldest to newest. Fewer guesses sit higher, and
// a loss is an open dot at the bottom.
function sparkline(results: HistoryRow[]) {
	const ns = 'http://www.w3.org/2000/svg';
	const W = 168;
	const H = 44;
	const svg = document.createElementNS(ns, 'svg');
	svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
	svg.setAttribute('class', 'rd-spark');
	svg.setAttribute('aria-hidden', 'true');
	const x = (i: number) => (results.length === 1 ? W / 2 : 6 + (i * (W - 12)) / (results.length - 1));
	const y = (s: number) => 6 + ((s - 1) / (LOSS - 1)) * (H - 12);
	const line = document.createElementNS(ns, 'polyline');
	line.setAttribute('points', results.map((r, i) => `${x(i)},${y(scoreOf(r))}`).join(' '));
	svg.append(line);
	results.forEach((r, i) => {
		const dot = document.createElementNS(ns, 'circle');
		dot.setAttribute('cx', String(x(i)));
		dot.setAttribute('cy', String(y(scoreOf(r))));
		dot.setAttribute('r', '3.2');
		if (!r.won) dot.setAttribute('class', 'rd-spark-loss');
		svg.append(dot);
	});
	return svg;
}
