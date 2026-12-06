// Side Quests profiles: who is signed in on this browser, what is saved on
// this phone, and the calls to the family board for profiles. A profile is
// a Rosedle player (scripts/rosedle-supabase.sql) with a person added, so the
// same code opens both.
//
// Saved on this phone under sq-profile-1: the code, name, public id and
// person. Side Quests also reads Rosedle's saved code (rosedle-sync-2), so
// someone who joined the family board in Rosedle is already signed in here,
// but it never writes any of Rosedle's keys. Signing out here only marks that
// code as signed out on Side Quests.
import { choicesOf, clean, tidy, type Look } from './avatar';
import { cleanCode, rpc, RpcError, sync, type BoardRow, type HistoryRow, type Remote } from './rosedle-sync';

const KEY = 'sq-profile-1';
const ROSEDLE_KEY = 'rosedle-sync-2';

export interface Me {
	code: string;
	name: string;
	pid?: string;
	look: Look;
	// The person was changed on this phone and hasn't reached the board yet.
	unsent?: boolean;
}

// What sq_profile returns: everything public about a player.
export interface PublicProfile {
	pid: string;
	name: string;
	look: unknown;
	card: unknown;
	played: number;
	wins: number;
	streak: number;
	max_streak: number;
	last_win: number;
	last_played: number;
	first_day: number | null;
	on_board: boolean;
}

const isCode = (c: unknown): c is string => typeof c === 'string' && /^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(c);
const cleanName = (n: unknown) => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, 24) : '');
const isPid = (p: unknown): p is string => typeof p === 'string' && /^[0-9a-f-]{36}$/i.test(p);

function read(key: string): Record<string, unknown> | null {
	try {
		const raw = localStorage.getItem(key);
		const v = raw ? JSON.parse(raw) : null;
		return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
	} catch {
		return null;
	}
}
function write(value: unknown) {
	try {
		localStorage.setItem(KEY, JSON.stringify(value));
	} catch {
		// Storage is full or blocked. Side Quests still works for this visit.
	}
}

// Who is signed in on this browser, or null.
export function readMe(): Me | null {
	const mine = read(KEY);
	if (mine && isCode(mine.code)) {
		return { code: mine.code, name: cleanName(mine.name), pid: isPid(mine.pid) ? mine.pid : undefined, look: clean(mine.look), unsent: mine.unsent === true };
	}
	const theirs = read(ROSEDLE_KEY);
	if (theirs && isCode(theirs.code) && theirs.code !== mine?.out) {
		return { code: theirs.code, name: cleanName(theirs.name), pid: isPid(theirs.pid) ? theirs.pid : undefined, look: {} };
	}
	return null;
}

export function saveMe(me: Me) {
	write({ code: me.code, name: me.name, pid: me.pid, look: tidy(me.look), face: faceOf(me.look), unsent: me.unsent || undefined });
}

// The face of a look in The Full Stack's terms (skin, hair, hair color,
// headscarf, glasses, beard: the same lists in the same order), saved beside
// the look so The Full Stack can offer it without knowing about neighbors.
// A part a neighbor has that isn't one of the choices is left out.
function faceOf(look: Look) {
	const c = choicesOf(clean(look));
	const face: Record<string, number | string> = {};
	if (c.skin >= 0) face.skin = c.skin;
	if (c.hs) face.hs = c.hs;
	if (c.hs === 'hijab' ? c.scarf >= 0 : c.color >= 0) face[c.hs === 'hijab' ? 'scarf' : 'color'] = c.hs === 'hijab' ? c.scarf : c.color;
	face.glasses = c.glasses;
	if (c.beard === 'none' || c.beard === 'full') face.beard = c.beard;
	return face;
}

// The Full Stack's copy of a finished card on this phone (fullstack-card-1,
// written by the quiz): the card's facts, exactly what a share link holds,
// and its person's face. Never the answers. The card is checked by
// src/scripts/fullstack-card.ts before anything uses it.
export function fullStackCopy(): { card: unknown; face: Look } | null {
	const saved = read('fullstack-card-1');
	if (!saved || saved.v !== 1) return null;
	const f = saved.face && typeof saved.face === 'object' ? (saved.face as Record<string, unknown>) : {};
	const face: Look = clean({ skin: f.skin, hs: f.hs, color: f.color, scarf: f.scarf, glasses: f.glasses, beard: f.beard });
	return { card: saved.card, face };
}

// Whether The Full Stack was taken on this phone, from its save existing.
// The save holds answers, so it is never opened here.
export function hasFullStack() {
	try {
		return localStorage.getItem('fullstack.v2') !== null;
	} catch {
		return false;
	}
}

export const shareCard = (code: string, card: object) => rpc<boolean>('sq_share_card', { p_code: code, p_card: card });
export const hideCard = (code: string) => rpc<boolean>('sq_hide_card', { p_code: code });

export function signOut(code: string) {
	write({ out: code });
}

// Brings this phone's copy up to date from the board. Returns the updated
// profile, or null if the code no longer matches anyone. Throws when the
// board can't be reached.
export async function refresh(me: Me): Promise<{ me: Me; remote: Remote } | null> {
	const remote = await sync.get(me.code);
	if (!remote) return null;
	const next: Me = { ...me, name: cleanName(remote.name) || me.name, pid: isPid(remote.pid) ? remote.pid : me.pid };
	if (me.unsent) {
		// This phone has a newer person than the board. Send it up.
		try {
			if (await saveLook(me.code, me.look)) next.unsent = false;
		} catch {
			// Still unsent. It tries again next time.
		}
	} else if (remote.look !== undefined) next.look = clean(remote.look);
	saveMe(next);
	return { me: next, remote };
}

// Whether the database has the Side Quests setup: 'on', 'off' (an older
// database, so profile features stay hidden), or 'offline'.
export type Availability = 'on' | 'off' | 'offline';
let available: Promise<Availability> | null = null;
export function availability() {
	available ??= rpc<number>('sq_version', {})
		.then((): Availability => 'on')
		.catch((e: unknown): Availability => (e instanceof RpcError && (e.status === 404 || e.status === 400) ? 'off' : 'offline'));
	return available;
}

export const saveLook = (code: string, look: Look) => rpc<boolean>('sq_save_look', { p_code: code, p_look: tidy(look) });
export const setName = (code: string, name: string) => rpc<boolean>('sq_set_name', { p_code: code, p_name: cleanName(name) });

export async function publicProfile(pid: string): Promise<PublicProfile | null> {
	if (!isPid(pid)) return null;
	const p = await rpc<PublicProfile | null>('sq_profile', { p_pid: pid });
	return p && typeof p === 'object' && isPid(p.pid) ? { ...p, name: cleanName(p.name) } : null;
}

// Makes a new player with this name and person. Returns their profile.
export async function join(name: string, look: Look): Promise<Me> {
	const code = await sync.join(cleanName(name));
	const me: Me = { code, name: cleanName(name), look: clean(look), unsent: true };
	saveMe(me);
	try {
		if (await saveLook(code, me.look)) me.unsent = false;
	} catch {
		// Kept on this phone as unsent; refresh() sends it later.
	}
	try {
		const r = await refresh(me);
		if (r) return r.me;
	} catch {
		// Offline right after joining. The code is saved, which is what matters.
	}
	saveMe(me);
	return me;
}

// Signs in with a code. Returns the profile, or null if the code matches nobody.
export async function signIn(raw: string): Promise<Me | null> {
	const code = cleanCode(raw);
	if (!isCode(code)) return null;
	const remote = await sync.get(code);
	if (!remote) return null;
	const me: Me = { code, name: cleanName(remote.name), pid: isPid(remote.pid) ? remote.pid : undefined, look: clean(remote.look) };
	saveMe(me);
	return me;
}

// The family board and its history, for the today row and for badges.
export async function board(): Promise<{ players: BoardRow[]; history: HistoryRow[] | null }> {
	const [players, history] = await Promise.allSettled([sync.board(), sync.history(1)]);
	if (players.status === 'rejected') throw players.reason;
	return {
		players: Array.isArray(players.value) ? players.value : [],
		history: history.status === 'fulfilled' && Array.isArray(history.value) ? history.value : null,
	};
}
