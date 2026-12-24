// Getting someone back to the profile they already have, shared by Rosedle
// and Side Quests: pasting a code, noticing when a new name is already on the
// board, and finding a second profile this phone was using.
import { cleanCode, sync, type BoardRow, type HistoryRow } from './rosedle-sync';

const CODE = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/;
export const isCode = (c: unknown): c is string => typeof c === 'string' && CODE.test(c);

// Whether this browser can read a copied code. It only ever happens on a tap,
// and iPhones show their own small Paste button to confirm.
export const canPaste = () => typeof navigator.clipboard?.readText === 'function';

// A code somewhere in copied text: on its own, or inside a message.
export function codeIn(text: string) {
	const alone = cleanCode(text.trim().slice(0, 12));
	if (text.trim().length <= 9 && isCode(alone)) return alone;
	return /(?:^|[^A-Z0-9-])([A-Z0-9]{3}-[A-Z0-9]{3})(?![A-Z0-9-])/i.exec(text)?.[1].toUpperCase() ?? null;
}

// The copied code, or null if there isn't one or the browser said no.
export async function pasteCode() {
	try {
		return codeIn(await navigator.clipboard.readText());
	} catch {
		return null;
	}
}

// The same first name, whatever the capitals: "Kelly" and "kelly C". The
// database checks the same thing before it combines two profiles.
const firstName = (name: string) => name.trim().toLowerCase().split(' ')[0];
export const sameFirstName = (a: string, b: string) => Boolean(firstName(a)) && firstName(a) === firstName(b);

// Whoever on the board already has this first name, most games first. Empty if the board
// can't be reached, so joining is never blocked by this.
export async function alreadyHere(name: string): Promise<BoardRow[]> {
	try {
		const players = await sync.board();
		return (Array.isArray(players) ? players : []).filter((r) => sameFirstName(r.name, name)).sort((a, b) => b.played - a.played);
	} catch {
		return [];
	}
}

// Finished days a profile has saved, or 0 if that can't be told.
export function savedDays(history: HistoryRow[] | null, pid?: string) {
	return pid && history ? history.filter((h) => h.pid === pid).length : 0;
}

function saved(key: string): unknown {
	try {
		return JSON.parse(localStorage.getItem(key) || 'null');
	} catch {
		return null;
	}
}

// Every code this browser is signed in with or last signed out of, in either
// place. Read it before saving a new sign-in, which replaces some of them.
export function codesHere(): string[] {
	const sq = saved('sq-profile-1') as { code?: unknown; out?: unknown } | null;
	const rd = saved('rosedle-sync-2') as { code?: unknown } | null;
	return [...new Set([rd?.code, saved('rosedle-out-2'), sq?.code, sq?.out].filter(isCode))];
}

// Another profile this phone was using that has the same first name: most
// likely the same person, who made a second one by mistake.
export interface Double { code: string; name: string; played: number }
export async function findDouble(codes: string[], me: { code: string; name: string }): Promise<Double | null> {
	for (const code of codes) {
		if (code === me.code) continue;
		try {
			const r = await sync.get(code);
			if (r && sameFirstName(r.name, me.name)) return { code, name: r.name, played: typeof r.stats?.played === 'number' ? r.stats.played : 0 };
		} catch {
			// Can't tell right now, so don't ask.
		}
	}
	return null;
}
