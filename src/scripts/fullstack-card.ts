// A Full Stack card on Side Quests: checked piece by piece, then turned into
// the few lines a profile shows, with a link that opens the whole card the way
// a shared link does. A card holds exactly what a share link holds (see
// sharePack and shareUnpack in src/fullstack/template.html), never answers.
// The checks follow shareUnpack's; the quiz checks the link again when it
// opens. The words come from src/data/fullstack.json, through the small
// subset src/pages/play.astro puts on the page (FullStackWords).

export interface FullStackWords {
	archetypes: string[];
	adjectives: Record<string, string>;
	characters: Record<string, string>;
	layers: Record<string, string>;
	big5: Record<string, string>;
	big5Order: string[];
	enneagram: Record<string, string>;
	tasteWords: string[];
	palettes: string[];
}

export interface CardView {
	title: string;
	line: string;
	rows: [string, string][];
	link: string;
	card: Record<string, unknown>;
}

const str = (x: unknown): x is string => typeof x === 'string';
const arr = Array.isArray;

// The same link the quiz makes: the card as JSON, in URL-safe base64.
const b64 = (t: string) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Whether two cards are the same. The database keeps a card's keys in its
// own order, so they're compared with their keys sorted.
export function sameCard(a: unknown, b: unknown) {
	const c = (x: unknown) => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v));
	return c(a) === c(b);
}

export function readCard(raw: unknown, W: FullStackWords): CardView | null {
	if (!raw || typeof raw !== 'object' || arr(raw)) return null;
	const d = raw as Record<string, unknown>;
	if (d.v !== 1) return null;
	if (!str(d.l) || !/^[EI]\??[SN]\??[TF]\??[JP]\??$/.test(d.l)) return null;
	const e = d.e;
	if (!arr(e) || e.length < 1 || e.length > 2 || !e.every((t) => Number.isInteger(t) && t >= 1 && t <= 9) || e[0] === e[1]) return null;
	const w = d.w;
	if (!arr(w) || w.length !== 3 || !(w[0] === '' || W.archetypes.includes(w[0])) || !arr(w[1]) || w[1].length > 2 || !w[1].every((x) => W.archetypes.includes(x)) || !str(w[2]) || !/^[ml-]{0,8}$/.test(w[2])) return null;
	const p = d.p;
	if (!arr(p) || p.length !== 3 || !['single', 'blend', 'leans', 'mixed'].includes(p[0]) || !str(p[1]) || !/^[ABCD]{0,2}$/.test(p[1])) return null;
	const b = d.b;
	if (!arr(b) || b.length !== 3 || !(b[0] === '' || W.big5Order.includes(b[0])) || !(b[1] === '' || W.big5Order.includes(b[1])) || typeof b[2] !== 'number') return null;
	const a = d.a;
	if (!arr(a) || a.length !== 2 || !arr(a[0]) || a[0].length > 3 || !a[0].every((x) => str(x) && W.tasteWords.includes(x)) || !str(a[1]) || !(a[1] === '' || W.palettes.includes(a[1]))) return null;
	if (d.k !== undefined && (typeof d.k !== 'object' || d.k === null || arr(d.k))) return null;

	const top = (w[0] as string) || '';
	const tops = (w[1] as string[]).length ? (w[1] as string[]) : top ? [top] : [];
	if (!tops.length) return null;
	const kind = p[0] as string;
	const styles = (p[1] as string).split('');
	if (styles.length !== (kind === 'mixed' ? 0 : kind === 'blend' ? 2 : 1)) return null;
	const tied = kind === 'blend' && p[2] === 1;
	const adj = kind === 'single' || kind === 'leans' || (kind === 'blend' && !tied) ? W.adjectives[styles[0]] ?? '' : '';
	// The quiz's own one-liner: "Driven Builder", or just "Builder" without an adjective.
	const key = top ? (adj ? `${adj} ${top}` : top) : '';
	const title = top ? (adj ? `The ${adj} ${top}` : `The ${top}`) : `The ${tops.join(' and ')}`;
	const bt = (b[0] as string) || (b[1] as string);

	const card: Record<string, unknown> = { v: 1, n: str(d.n) ? d.n.replace(/\s+/g, ' ').trim().slice(0, 30) : '', k: d.k ?? {}, l: d.l, e, w, p, b, a };
	const L = W.layers;
	const rows: [string, string][] = [];
	rows.push([L.work, top || tops.join(', ')]);
	if (adj) rows.push([L.pressure, adj]);
	rows.push([L.letters, d.l.replace(/\?/g, '')]);
	rows.push([L.enneagram, (e as number[]).map((t) => `${t} ${W.enneagram[String(t)] ?? ''}`.trim()).join(' and ')]);
	if (bt && W.big5[bt]) rows.push([L.big5, W.big5[bt]]);
	if ((a[0] as string[]).length) rows.push([L.aesthetic, (a[0] as string[]).join(', ')]);
	return { title, line: key ? W.characters[key] ?? '' : '', rows, link: `/personality/#s=${b64(JSON.stringify(card))}`, card };
}
