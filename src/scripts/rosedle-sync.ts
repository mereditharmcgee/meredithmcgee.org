// Rosedle's family board and sync codes: small calls to the Supabase project
// named in consts.ts, through the functions in scripts/rosedle-supabase.sql.
// Any call can fail (no signal, the project asleep), and the game carries on
// without it.
import { ROSEDLE_SYNC_KEY, ROSEDLE_SYNC_URL } from '../consts';

// A test build can point at a stand-in database through these two variables.
const SYNC_URL = (import.meta.env.PUBLIC_ROSEDLE_SYNC_URL as string | undefined) || ROSEDLE_SYNC_URL;
const SYNC_KEY = (import.meta.env.PUBLIC_ROSEDLE_SYNC_KEY as string | undefined) || ROSEDLE_SYNC_KEY;

export const syncOn = Boolean(SYNC_URL && SYNC_KEY);

export interface Remote {
	name: string;
	pid?: string;
	stats: Record<string, unknown>;
	game: Record<string, unknown>;
	// The player's Side Quests person and Full Stack card. Missing until the
	// database has the Side Quests setup.
	look?: unknown;
	card?: unknown;
}

export interface BoardRow {
	// The player's public id. Missing until the database has the December 2026 setup.
	pid?: string;
	name: string;
	played: number;
	wins: number;
	streak: number;
	max_streak: number;
	last_win: number;
	last_played: number;
	game_day: number;
	game_status: string;
	game_guesses: number;
	// Total guesses behind all of the player's wins, and wins by number of
	// guesses (1 to 6). Missing until the database has the December 2026 setup.
	win_guesses?: number;
	dist?: number[];
	// The player's Side Quests person, checked by src/scripts/avatar.ts before
	// it is drawn. Missing until the database has the Side Quests setup.
	look?: unknown;
}

// One player's result on one day: how many guesses, and whether they won.
export interface HistoryRow {
	pid: string;
	day: number;
	guesses: number;
	won: boolean;
}

// How many times one player has opened with one word, over days that are done.
export interface OpenerRow {
	pid: string;
	word: string;
	times: number;
}

// A failed call. status is the HTTP status, or 0 when the call never got an answer.
export class RpcError extends Error {
	constructor(
		message: string,
		public status: number,
	) {
		super(message);
	}
}

// Side Quests (src/scripts/profile.ts) makes its calls through here too.
export async function rpc<T>(fn: string, args: object): Promise<T> {
	const headers: Record<string, string> = { 'Content-Type': 'application/json', apikey: SYNC_KEY };
	// Older Supabase keys are tokens that also go in the Authorization header.
	if (SYNC_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${SYNC_KEY}`;
	const stop = new AbortController();
	const timer = setTimeout(() => stop.abort(), 8000);
	try {
		const res = await fetch(`${SYNC_URL.replace(/\/+$/, '')}/rest/v1/rpc/${fn}`, {
			method: 'POST',
			headers,
			body: JSON.stringify(args),
			signal: stop.signal,
		}).catch((e: unknown) => {
			throw new RpcError(`${fn} got no answer: ${String(e)}`, 0);
		});
		if (!res.ok) throw new RpcError(`${fn} failed with ${res.status}`, res.status);
		return (await res.json()) as T;
	} finally {
		clearTimeout(timer);
	}
}

export const sync = {
	join: (name: string) => rpc<string>('rosedle_join', { p_name: name }),
	get: (code: string) => rpc<Remote | null>('rosedle_get', { p_code: code }),
	save: (code: string, stats: object, game: object) => rpc<boolean>('rosedle_save', { p_code: code, p_stats: stats, p_game: game }),
	board: () => rpc<BoardRow[]>('rosedle_board', {}),
	history: (from: number) => rpc<HistoryRow[]>('rosedle_history', { p_from: from }),
	openers: (before: number) => rpc<OpenerRow[]>('rosedle_openers', { p_before: before }),
	// Adds finished days a player's record is missing, and returns their totals.
	bring: (code: string, days: { d: number; g: number; w: boolean; o?: string }[]) => rpc<Record<string, unknown> | null>('rosedle_bring', { p_code: code, p_days: days }),
	// Moves a second profile's days into the first and takes it off the board.
	combine: (from: string, into: string) => rpc<Record<string, unknown> | null>('rosedle_combine', { p_from: from, p_into: into }),
};

// Tidies a typed code: capitals, no spaces, and the dash in the middle.
export function cleanCode(raw: string) {
	const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
	return s.length === 6 ? `${s.slice(0, 3)}-${s.slice(3)}` : s;
}
