// The points chart on the family board: one line for you, one for the person
// you're comparing with, and everyone else in a quiet color behind. Tapping,
// dragging or the arrow keys move the marker, and the line of text above the
// chart says what each of you had there. The numbers behind it are always in
// a table too (rosedle-board.ts), so nothing depends on reading the chart.
export interface ChartLine { pid: string; name: string; values: number[] }
export interface ChartData {
	lines: ChartLine[];
	// Where the dates go along the bottom.
	ticks: { at: number; text: string }[];
	// Whether the last point is still being played (this week so far).
	open: boolean;
	// Which point is chosen to begin with.
	start: number;
	label: string;
	// The line of text for a point.
	say: (at: number) => string;
}

const NS = 'http://www.w3.org/2000/svg';
const W = 320;
const H = 176;
const LEFT = 28;
const RIGHT = 14;
const TOP = 12;
const BOTTOM = 26;

function s(tag: string, attrs: Record<string, string | number>, text?: string) {
	const el = document.createElementNS(NS, tag);
	for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
	if (text !== undefined) el.textContent = text;
	return el;
}

// Round numbers up the side: three or four steps that cover the highest point.
export function stepsFor(top: number) {
	const step = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((n) => top / n <= 4) ?? 2000;
	const n = Math.max(1, Math.ceil(top / step));
	return Array.from({ length: n + 1 }, (_, i) => i * step);
}

export function pointsChart(d: ChartData, mine: string, other: string | null): HTMLElement {
	const n = Math.max(0, ...d.lines.map((l) => l.values.length));
	const steps = stepsFor(Math.max(1, ...d.lines.flatMap((l) => l.values)));
	const top = steps[steps.length - 1];
	const x = (i: number) => (n === 1 ? (LEFT + W - RIGHT) / 2 : LEFT + 8 + (i * (W - LEFT - RIGHT - 8)) / (n - 1));
	const y = (v: number) => TOP + (1 - v / top) * (H - TOP - BOTTOM);

	const box = document.createElement('div');
	box.className = 'rd-chart';
	const say = document.createElement('p');
	say.className = 'rd-chart-say';
	say.setAttribute('aria-live', 'polite');
	const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', tabindex: 0, 'aria-label': d.label });

	for (const v of steps) {
		svg.append(s('line', { class: 'rd-chart-grid', x1: LEFT, x2: W - RIGHT + 4, y1: y(v), y2: y(v) }), s('text', { class: 'rd-chart-text', x: LEFT - 6, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
	}
	for (const t of d.ticks) svg.append(s('text', { class: 'rd-chart-text', x: x(t.at), y: H - 6, 'text-anchor': t.at === n - 1 && n > 1 ? 'end' : 'middle', dx: t.at === n - 1 && n > 1 ? RIGHT : 0 }, t.text));

	const rank = (l: ChartLine) => (l.pid === mine ? 2 : l.pid === other ? 1 : 0);
	const kind = ['rest', 'other', 'mine'];
	const marker = s('line', { class: 'rd-chart-marker', y1: TOP, y2: H - BOTTOM });
	const dots: { l: ChartLine; el: SVGElement }[] = [];
	const lines = [...d.lines].sort((a, b) => rank(a) - rank(b));
	const few = n <= 12;
	// The last step into an unfinished week is faint, because it only looks
	// like a drop: that week isn't over.
	const path = (l: ChartLine, who: string) => {
		const at = l.values.map((v, i) => `${x(i)},${y(v)}`);
		const cut = d.open && at.length > 1;
		svg.append(s('polyline', { class: 'rd-chart-line', 'data-who': who, points: (cut ? at.slice(0, -1) : at).join(' ') }));
		if (cut) svg.append(s('polyline', { class: 'rd-chart-line rd-chart-soft', 'data-who': who, points: at.slice(-2).join(' ') }));
	};
	for (const l of lines.filter((q) => rank(q) === 0)) path(l, 'rest');
	svg.append(marker);
	for (const l of lines.filter((q) => rank(q) > 0)) {
		const who = kind[rank(l)];
		path(l, who);
		// Your points are round and theirs are square, so the two read apart
		// by shape as well as color. An unfinished week is hollow.
		if (few) l.values.forEach((v, i) => svg.append(point(who, x(i), y(v), 3.4, d.open && i === n - 1)));
		const el = point(who, 0, 0, 5.4, false);
		dots.push({ l, el });
		svg.append(el);
	}

	let at = Math.min(Math.max(0, d.start), n - 1);
	function move(to: number) {
		at = Math.min(Math.max(0, to), n - 1);
		marker.setAttribute('x1', String(x(at)));
		marker.setAttribute('x2', String(x(at)));
		for (const { l, el } of dots) {
			const hollow = d.open && at === n - 1;
			el.toggleAttribute('data-open', hollow);
			place(el, x(at), y(l.values[at] ?? 0), 5.4);
		}
		say.textContent = d.say(at);
	}
	const toPointer = (e: PointerEvent) => {
		const r = svg.getBoundingClientRect();
		const px = ((e.clientX - r.left) / r.width) * W;
		let best = 0;
		for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
		if (best !== at) move(best);
	};
	svg.addEventListener('pointerdown', (e) => toPointer(e as PointerEvent));
	svg.addEventListener('pointermove', (e) => toPointer(e as PointerEvent));
	svg.addEventListener('keydown', (e) => {
		const k = (e as KeyboardEvent).key;
		const to = k === 'ArrowLeft' ? at - 1 : k === 'ArrowRight' ? at + 1 : k === 'Home' ? 0 : k === 'End' ? n - 1 : null;
		if (to === null) return;
		e.preventDefault();
		move(to);
	});
	move(at);
	box.append(say, svg);
	return box;
}

function point(who: string, cx: number, cy: number, r: number, open: boolean) {
	const el = who === 'mine' ? s('circle', { r }) : s('rect', { width: r * 1.8, height: r * 1.8, rx: 1 });
	el.setAttribute('class', 'rd-chart-dot');
	el.setAttribute('data-who', who);
	if (open) el.setAttribute('data-open', '');
	place(el, cx, cy, r);
	return el;
}
function place(el: SVGElement, cx: number, cy: number, r: number) {
	if (el.tagName === 'circle') {
		el.setAttribute('cx', String(cx));
		el.setAttribute('cy', String(cy));
	} else {
		el.setAttribute('x', String(cx - r * 0.9));
		el.setAttribute('y', String(cy - r * 0.9));
	}
}
