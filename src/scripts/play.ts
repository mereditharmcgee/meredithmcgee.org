// Side Quests profiles on /play (src/pages/play.astro): the signed-in home,
// making a profile, the avatar maker, profiles and the code screen. Drawing is
// src/scripts/avatar.ts; saving and calls are src/scripts/profile.ts. With
// no family board database, or an older one, the page stays as it always was.
import {
	BEARDS,
	CLOTHES,
	EARRINGS,
	EXPRESSIONS,
	GLASSES,
	HAIR_COLOR_ORDER,
	HAIR_COLORS,
	HAIRS,
	HATS,
	LAYERS,
	MAKER,
	NECKLACES,
	POSES,
	PROPS,
	SCARVES,
	SKINS,
} from '../data/avatar';
import { PROFILE as P } from '../data/profile';
import { LAUNCH_DATE, ROSEDLE } from '../data/rosedle';
import { STARTERS } from '../upstream/starters';
import { choicesOf, clean, describe, isDeep, loadBuilder, paintPeople, personSlot, personSVG, setSlotLook, tidy, type Crop, type Look, type Row } from './avatar';
import { readCard, sameCard, type CardView, type FullStackWords } from './fullstack-card';
import { onPage } from './page';
import * as profile from './profile';
import type { Me, PublicProfile } from './profile';
import { badgesOf, champions, paintFamilyStreak } from './rosedle-board';
import { sync, syncOn, type BoardRow, type HistoryRow, type Remote } from './rosedle-sync';
import { alreadyHere, canPaste, codesHere, findDouble, pasteCode, type Double } from './sign-in';

const fill = (text: string, vals: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vals ? String(vals[k]) : m));

// Today's Rosedle number, as Rosedle works it out (src/scripts/rosedle.ts).
function today() {
	const [y, m, d] = LAUNCH_DATE.split('-').map(Number);
	const now = new Date();
	return Math.max(1, Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 86400000) + 1);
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

// A neighbor's first name, without a title: "Dr. Elena Ruiz" is Elena.
const firstName = (name: string) => name.replace(/^(Dr|Ms|Mr|Mrs|Pastor)\.?\s+/i, '').split(/\s+/)[0] ?? '';
// Starters are shown by first name only, never by their story role. The
// School teachers have placeholder names for now, so they wait.
const STARTS = STARTERS.filter((s) => s.name.trim()).map((s) => ({ id: s.id, name: firstName(s.name) }));

const personOf = (name: string, look: Look) => fill(P.personOf, { name, desc: describe(look) });

// The home-screen app's offline helper (public/play/sw.js). It only looks
// after /play/. Registering it is harmless in a normal browser tab.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/play/sw.js', { scope: '/play/' }).catch(() => {});

// Whether the page is running as a home-screen app.
const inApp = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

onPage((signal) => {
	// Inside the app, mark this session as the Side Quests app, so Rosedle and
	// The Full Stack know to show their way back here (an app has no back button).
	if (inApp()) {
		try {
			sessionStorage.setItem('sq-in-app-1', '1');
		} catch {
			// No session storage: the back links just don't show.
		}
	}
	const found = document.querySelector<HTMLElement>('[data-sq]');
	if (!found || !syncOn) return;
	const root: HTMLElement = found;
	const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
	const views = [...root.querySelectorAll<HTMLElement>('[data-sq-view]')];

	let me: Me | null = profile.readMe();
	// The Full Stack's words for cards (put on the page by play.astro), and
	// this phone's copy of a finished Full Stack card, if there is one.
	let FS: FullStackWords | null = null;
	try {
		FS = JSON.parse(document.getElementById('sq-fullstack-words')?.textContent || 'null');
	} catch {
		FS = null;
	}
	const fullStack = profile.fullStackCopy();
	const myCard: CardView | null = fullStack && FS ? readCard(fullStack.card, FS) : null;
	let remote: Remote | null = null;
	let on: profile.Availability | null = null;
	let boardData: { players: BoardRow[]; history: HistoryRow[] | null } | null = null;

	// ---------- views ----------
	let current = 'home';
	let lastHash = location.hash;
	function show(view: string, focus = true) {
		current = view;
		views.forEach((v) => (v.hidden = v.dataset.sqView !== view));
		if (focus && view !== 'home') root.querySelector<HTMLElement>(`[data-sq-view="${view}"] [tabindex="-1"]`)?.focus({ preventScroll: true });
		window.scrollTo({ top: 0 });
	}

	function route() {
		const hash = location.hash;
		// Leaving the maker with changes asks once.
		if (current === 'maker' && hash !== '#maker' && maker.dirty() && !saving) {
			if (!window.confirm(MAKER.leave)) {
				history.replaceState(null, '', lastHash || '#maker');
				return;
			}
			maker.reset();
		}
		lastHash = hash;
		if (on !== 'on' && on !== 'offline' && hash && hash !== '#') {
			// Profiles aren't available here: everything is the home page.
			show('home', false);
			if (on === 'off') msg('[data-sq-msg]', P.unavailable);
			return;
		}
		if (hash === '#join') return me ? (location.hash = '#me') : show('join');
		if (hash === '#maker') return maker.open() ? show('maker') : (location.hash = me ? '#me' : '#join');
		if (hash === '#code') return me ? (renderCode(), show('code')) : (location.hash = '#join');
		if (hash === '#me') return me?.pid ? (location.hash = `#p=${me.pid}`) : me ? (renderOwnLocal(), show('profile')) : (location.hash = '#join');
		const p = /^#p=([0-9a-f-]{36})$/i.exec(hash);
		if (p) {
			show('profile');
			return void renderProfile(p[1].toLowerCase());
		}
		show('home', false);
		renderHome();
	}

	function msg(sel: string, text: string) {
		$(sel).textContent = text;
	}

	// ---------- home ----------
	const helloPerson = personSlot({}, { crop: 'bust', initial: '?' });
	$('[data-sq-hello-person]').append(helloPerson);
	const makeArt = personSlot({ pose: 'wave' }, { crop: 'full', initial: '?' });
	$('[data-sq-make-art]').append(makeArt);

	function streakOf(stats: Record<string, unknown> | undefined) {
		const n = (k: string) => (typeof stats?.[k] === 'number' ? (stats[k] as number) : 0);
		return n('lastWin') >= today() - 1 ? n('streak') : 0;
	}

	// This phone's Rosedle game, read only. Fresher than the board's copy if
	// the person just played here.
	function localGame(): { day: number; status: string; n: number } | null {
		const pick = (g: unknown) => {
			if (!g || typeof g !== 'object') return null;
			const x = g as Record<string, unknown>;
			return typeof x.day === 'number' && typeof x.status === 'string' && Array.isArray(x.guesses) ? { day: x.day, status: x.status, n: x.guesses.length } : null;
		};
		let mine = null;
		try {
			mine = pick(JSON.parse(localStorage.getItem('rosedle-game-2') || 'null'));
		} catch {
			// Nothing saved here.
		}
		const theirs = pick(remote?.game);
		const t = today();
		if (mine?.day === t && (mine.status !== 'playing' || !theirs || theirs.day !== t)) return mine;
		return theirs?.day === t ? theirs : mine?.day === t ? mine : null;
	}

	// Inside the app for the first time, signed out: ask for a code, since on
	// iPhone the app keeps its own saves. Answered once.
	const welcome = $('[data-sq-welcome]');
	const welcomed = () => {
		try {
			return localStorage.getItem('sq-app-1') !== null;
		} catch {
			return true;
		}
	};
	$('[data-sq-welcome-no]').addEventListener(
		'click',
		() => {
			try {
				localStorage.setItem('sq-app-1', '1');
			} catch {
				// Can't remember the answer; it just shows again next time.
			}
			welcome.hidden = true;
		},
		{ signal },
	);
	$('[data-sq-install]').hidden = inApp();

	function renderHome() {
		const signedIn = Boolean(me) && on !== 'off';
		welcome.hidden = !(inApp() && !me && on === 'on' && !welcomed());
		$('[data-sq-out]').hidden = signedIn;
		$('[data-sq-in]').hidden = !signedIn;
		$('[data-sq-make]').hidden = signedIn || on !== 'on';
		const action = $('[data-quest="rosedle"] [data-quest-action]');
		action.textContent = QUEST_ROSEDLE;
		$('[data-quest="stack"] [data-quest-action]').textContent = signedIn && myCard ? fill(P.fullStackYours, { title: myCard.title }) : QUEST_STACK;
		if (!signedIn || !me) {
			$('[data-sq-today]').hidden = true;
			paintPeople(root);
			return;
		}
		$('[data-sq-hello]').textContent = fill(P.hello, { name: me.name });
		setSlotLook(helloPerson, { ...me.look, pose: 'wave' });
		const streak = streakOf(remote?.stats);
		const played = typeof remote?.stats?.played === 'number' && remote.stats.played > 0;
		$('[data-sq-streak]').textContent = remote && played ? fill(P.streak, { n: streak === 1 ? P.streakDay : fill(P.streakDays, { n: streak }) }) : '';
		const g = localGame();
		const t = today();
		if (g?.status === 'won') action.textContent = fill(P.rosedleWon, { day: t, n: g.n });
		else if (g?.status === 'lost') action.textContent = fill(P.rosedleLost, { day: t });
		else if (g && g.n > 0) action.textContent = fill(P.rosedlePlaying, { day: t });
		renderToday();
		paintPeople(root);
	}
	const QUEST_ROSEDLE = $('[data-quest="rosedle"] [data-quest-action]').textContent ?? '';
	const QUEST_STACK = $('[data-quest="stack"] [data-quest-action]').textContent ?? '';

	// Who in the family has played today's Rosedle. Never a word or a pattern.
	function renderToday() {
		const box = $('[data-sq-today]');
		const players = boardData?.players.filter((r) => typeof r.pid === 'string') ?? [];
		box.hidden = !players.length;
		if (!players.length) return;
		const t = today();
		const done = (r: BoardRow) => r.game_day === t && (r.game_status === 'won' || r.game_status === 'lost');
		const sorted = [...players].sort((a, b) => Number(done(b)) - Number(done(a)) || a.name.localeCompare(b.name));
		const list = $('[data-sq-heads]');
		list.replaceChildren(
			...sorted.slice(0, 24).map((r) =>
				h(
					'li',
					{ 'data-done': done(r) },
					h('a', { href: `#p=${r.pid}`, 'aria-label': fill(done(r) ? P.playedToday : P.notToday, { name: r.name }), title: r.name }, personSlot(r.look ?? {}, { crop: 'head', initial: r.name, cls: 'sq-head-ring' })),
				),
			),
		);
		const n = players.filter(done).length;
		$('[data-sq-today-line]').textContent = n ? fill(P.todayLine, { played: n, players: players.length, day: t }) : fill(P.todayNone, { day: t });
		const together = $('[data-sq-together]');
		together.hidden = !boardData?.history;
		if (boardData?.history) paintFamilyStreak(together, boardData.history, t);
	}

	async function loadHome() {
		on = await profile.availability();
		if (signal.aborted) return;
		route();
		if (on !== 'off') await refreshMe();
	}

	// Brings the signed-in person, their Rosedle numbers and the board up to date.
	async function refreshMe() {
		if (!me) return;
		try {
			const r = await profile.refresh(me);
			if (signal.aborted) return;
			if (!r) {
				// The code no longer matches anyone. If it was combined into
				// another profile that Rosedle has here, carry on with that one.
				profile.signOut(me.code);
				me = profile.readMe();
				remote = null;
				if (me) return void refreshMe();
			} else {
				me = r.me;
				remote = r.remote;
			}
			boardData = await profile.board().catch(() => null);
		} catch {
			msg('[data-sq-msg]', P.offline);
		}
		if (signal.aborted) return;
		if (current === 'home') renderHome();
		// Your own profile opened before the board gave you a public id: open it properly now.
		else if (location.hash === '#me' && me?.pid) route();
		else if (current === 'profile' && me?.pid && profileFor === me.pid) setSlotLook(profPerson, me.look, personOf(me.name, me.look));
	}

	// ---------- making a profile ----------
	let draftName = '';
	const F = ROSEDLE.family;
	const gamesText = (n: number) => (n === 1 ? F.gamesOne : fill(F.gamesMany, { n }));
	const sameBox = $('[data-sq-same]');
	const nameInput = $<HTMLInputElement>('#sq-name-in');
	const codeInput = $<HTMLInputElement>('#sq-code-in');
	function startMaker() {
		const name = nameInput.value.replace(/\s+/g, ' ').trim();
		sameBox.hidden = true;
		if (!name) return;
		draftName = name;
		location.hash = '#maker';
	}
	// If that first name is already on the Rosedle board, ask before making a
	// second profile for the same person.
	$('[data-sq-name-form]').addEventListener(
		'submit',
		async (e) => {
			e.preventDefault();
			const name = nameInput.value.replace(/\s+/g, ' ').trim();
			if (!name) return;
			const btn = (e.currentTarget as HTMLFormElement).querySelector('button')!;
			btn.disabled = true;
			msg('[data-sq-join-msg]', P.checking);
			const here = await alreadyHere(name);
			btn.disabled = false;
			msg('[data-sq-join-msg]', '');
			if (signal.aborted) return;
			if (!here.length) return startMaker();
			$('[data-sq-same-text]').textContent = fill(F.same, { name: here[0].name, games: gamesText(here[0].played) });
			$('[data-sq-same-no]').textContent = fill(F.sameNo, { name });
			sameBox.hidden = false;
		},
		{ signal },
	);
	nameInput.addEventListener('input', () => (sameBox.hidden = true), { signal });
	$('[data-sq-same-no]').addEventListener('click', startMaker, { signal });
	$('[data-sq-same-yes]').addEventListener(
		'click',
		() => {
			sameBox.hidden = true;
			msg('[data-sq-join-msg]', F.sameHelp);
			codeInput.focus();
		},
		{ signal },
	);

	// Signing in with a code, typed or pasted. note is where to say how it went.
	async function enterCode(raw: string, note: string) {
		const btns = root.querySelectorAll<HTMLButtonElement>('[data-sq-code-form] button, [data-sq-welcome-paste]');
		const codes = codesHere();
		btns.forEach((b) => (b.disabled = true));
		msg(note, P.checking);
		try {
			const found = await profile.signIn(raw);
			if (!found) return msg(note, P.badCode);
			me = found;
			codeInput.value = '';
			msg(note, '');
			if (location.hash && location.hash !== '#') location.hash = '#';
			else renderHome();
			askDouble(await findDouble(codes, found));
			void refreshMe();
		} catch {
			msg(note, P.joinFailed);
		} finally {
			btns.forEach((b) => (b.disabled = false));
		}
	}
	$('[data-sq-code-form]').addEventListener(
		'submit',
		(e) => {
			e.preventDefault();
			void enterCode(codeInput.value, '[data-sq-join-msg]');
		},
		{ signal },
	);
	for (const [sel, note] of [
		['[data-sq-paste]', '[data-sq-join-msg]'],
		['[data-sq-welcome-paste]', '[data-sq-msg]'],
	]) {
		const btn = $<HTMLButtonElement>(sel);
		btn.hidden = !canPaste();
		btn.addEventListener(
			'click',
			async () => {
				const code = await pasteCode();
				if (code) return enterCode(code, note);
				msg(note, F.pasteNone);
			},
			{ signal },
		);
	}

	// A second profile this phone was using under the same name: offer to
	// combine it into the one just signed in to.
	let double: Double | null = null;
	function askDouble(d: Double | null) {
		double = d;
		$('[data-sq-double]').hidden = !d;
		if (d) $('[data-sq-double-text]').textContent = fill(F.double, { name: d.name, games: gamesText(d.played) });
	}
	$('[data-sq-double-no]').addEventListener('click', () => askDouble(null), { signal });
	$('[data-sq-double-yes]').addEventListener(
		'click',
		async () => {
			if (!me || !double) return;
			const from = double.code;
			askDouble(null);
			msg('[data-sq-msg]', P.checking);
			try {
				const done = await sync.combine(from, me.code);
				await refreshMe();
				msg('[data-sq-msg]', done ? F.doubleDone : F.doubleFailed);
			} catch {
				msg('[data-sq-msg]', F.doubleFailed);
			}
		},
		{ signal },
	);

	// ---------- the avatar maker ----------
	let saving = false;
	const maker = (() => {
		let look: Look = {};
		let start = '';
		let undo: Look[] = [];
		let tab = 'start';
		let open = false;
		const stage = personSlot({}, { crop: 'full', initial: '?', label: MAKER.preview });
		$('[data-sq-stage]').append(stage);
		const panel = $('[data-sq-panel]');
		const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-sq-tabs] [data-tab]')];

		function set(next: Look) {
			undo.push(look);
			if (undo.length > 60) undo.shift();
			look = clean(next);
			draw();
		}
		function pick(row: Row, value: string | number) {
			set({ ...look, [row]: value });
		}
		function draw() {
			setSlotLook(stage, look, personOf(me?.name || draftName || MAKER.preview, look));
			paintPeople($('[data-sq-stage]'));
			($('[data-sq-undo]') as HTMLButtonElement).disabled = !undo.length;
			renderPanel();
		}

		// One choice: a drawing of the current look with that choice, or a swatch.
		function tile(row: Row | 'base', value: string | number, label: string, o: { crop?: Crop; swatch?: string; look?: Look; on?: boolean } = {}) {
			const c = choicesOf(look);
			const pressed = o.on ?? (row === 'base' ? false : c[row] === value);
			const btn = h('button', { type: 'button', class: o.swatch ? 'sq-swatch' : 'sq-tile', 'aria-pressed': String(pressed), 'data-row': row, 'data-value': String(value) });
			if (o.swatch) {
				btn.append(h('span', { class: 'sq-swatch-dot', style: `background:${o.swatch}`, 'aria-hidden': 'true' }), h('span', { class: 'sr-only' }, label));
				btn.title = label;
			} else {
				const svg = personSVG(o.look ?? { ...look, [row]: value }, { crop: o.crop ?? 'head' });
				const art = h('span', { class: 'sq-tile-art', 'aria-hidden': 'true' });
				if (svg) art.innerHTML = svg;
				btn.append(art, h('span', { class: 'sq-tile-name' }, label));
			}
			return btn;
		}
		const group = (heading: string, kids: Node[], swatches = false) =>
			h('section', { class: 'sq-group' }, h('h2', { class: 'label' }, heading), h('div', { class: swatches ? 'sq-swatches' : 'sq-tiles' }, ...kids));

		function renderPanel() {
			const c = choicesOf(look);
			const H = MAKER.headings;
			const scarf = c.hs === 'hijab';
			const afro = c.hs === 'afro';
			const deep = isDeep(SKINS[c.skin]?.[1] ?? (look.base ? String(STARTERS.find((s) => s.id === look.base)?.options.skin) : SKINS[3][1]));
			const parts: Node[] = [];
			if (tab === 'start') {
				parts.push(
					h('p', { class: 'caption' }, MAKER.startIntro),
					h('div', { class: 'sq-tiles sq-starts' }, ...STARTS.map((s) => tile('base', s.id, s.name, { crop: 'bust', look: { base: s.id }, on: look.base === s.id && Object.keys(tidy(look)).length <= 2 }))),
					h(
						'div',
						{ class: 'sq-starts-more' },
						fullStack && Object.keys(fullStack.face).length ? h('button', { type: 'button', class: 'btn', 'data-row': 'fullstack', 'data-value': '' }, MAKER.fromFullStack) : null,
						h('button', { type: 'button', class: 'btn sq-scratch', 'data-row': 'base', 'data-value': '' }, MAKER.scratch),
					),
				);
				// The Full Stack was taken here before profiles came in, and hasn't been opened since.
				if (!fullStack && profile.hasFullStack()) parts.push(h('p', { class: 'caption' }, `${MAKER.fullStackNudge} `, h('a', { class: 'textlink', href: '/personality/' }, MAKER.fullStackNudgeLink)));
			} else if (tab === 'skin') {
				parts.push(group(H.skin, SKINS.map(([name], i) => tile('skin', i, name, { crop: 'head' }))));
			} else if (tab === 'hair') {
				parts.push(group(H.hair, HAIRS.map(([id, name]) => tile('hs', id, name))));
				if (scarf) parts.push(group(H.scarfColor, SCARVES.map(([name, col], i) => tile('scarf', i, name, { swatch: col })), true));
				else parts.push(group(H.hairColor, HAIR_COLOR_ORDER.map((i) => tile('color', i, HAIR_COLORS[i][0], { swatch: HAIR_COLORS[i][1] })), true));
			} else if (tab === 'face') {
				parts.push(group(H.glasses, GLASSES.map(([v, name]) => tile('glasses', v, name))));
				if (!scarf) parts.push(group(H.beard, BEARDS.map(([v, name]) => tile('beard', v, name))));
				parts.push(group(H.expression, EXPRESSIONS.filter(([v]) => !(deep && v === 'laugh')).map(([v, name]) => tile('ex', v, name))));
				if (scarf) parts.push(h('p', { class: 'caption' }, MAKER.scarfNote));
			} else if (tab === 'clothes') {
				if (look.base && !(['top', 'bottom', 'layer', 'layerColor'] as Row[]).some((k) => look[k] !== undefined)) parts.push(h('p', { class: 'caption' }, MAKER.keepNote));
				parts.push(
					group(H.top, CLOTHES.map(([name, col], i) => tile('top', i, name, { swatch: col })), true),
					group(H.bottom, CLOTHES.map(([name, col], i) => tile('bottom', i, name, { swatch: col })), true),
					group(H.layer, LAYERS.map(([v, name]) => tile('layer', v, name, { crop: 'bust' }))),
				);
				if (c.layer && c.layer !== 'none') parts.push(group(H.layerColor, CLOTHES.map(([name, col], i) => tile('layerColor', i, name, { swatch: col })), true));
			} else if (tab === 'extras') {
				if (!scarf) {
					// Hats and studs don't sit right with an afro (src/scripts/avatar.ts).
					if (!afro) parts.push(group(H.hat, HATS.map(([v, name]) => tile('hat', v, name, { crop: 'head' }))));
					if (!afro && c.hat && c.hat !== 'none') parts.push(group(H.hatColor, CLOTHES.map(([name, col], i) => tile('hatColor', i, name, { swatch: col })), true));
					parts.push(group(H.ears, EARRINGS.filter(([v]) => !(afro && v === 'studs')).map(([v, name]) => tile('ears', v, name, { crop: 'head' }))));
				}
				parts.push(group(H.necklace, NECKLACES.map(([v, name]) => tile('necklace', v, name, { crop: 'bust' }))));
				parts.push(group(H.prop, PROPS.map(([v, name]) => tile('prop', v, name, { crop: 'full' }))));
				if (scarf) parts.push(h('p', { class: 'caption' }, MAKER.scarfNote));
			} else if (tab === 'pose') {
				parts.push(group(H.pose, POSES.map(([v, name]) => tile('pose', v, name, { crop: 'full' }))));
			}
			panel.replaceChildren(...parts);
		}

		panel.addEventListener(
			'click',
			(e) => {
				const b = (e.target as Element).closest<HTMLButtonElement>('button[data-row]');
				if (!b) return;
				const row = b.dataset.row as Row | 'base' | 'fullstack';
				const v = b.dataset.value ?? '';
				// Keep the same tile focused after the panel is drawn again.
				const again = `button[data-row="${row}"][data-value="${CSS.escape(v)}"]`;
				// The Full Stack's face (skin, hair and face), on the default clothes and pose.
				if (row === 'fullstack') set(fullStack ? { ...fullStack.face } : {});
				else if (row === 'base') set(v ? { base: v } : {});
				else pick(row, /^\d+$/.test(v) && !['hs', 'beard', 'ex', 'layer', 'hat', 'ears', 'prop', 'pose'].includes(row) ? Number(v) : v);
				panel.querySelector<HTMLElement>(again)?.focus({ preventScroll: true });
			},
			{ signal },
		);

		function selectTab(id: string, focus = false) {
			tab = id;
			tabs.forEach((t) => {
				const on = t.dataset.tab === id;
				t.setAttribute('aria-selected', String(on));
				t.tabIndex = on ? 0 : -1;
				if (on) {
					panel.setAttribute('aria-labelledby', t.id);
					if (focus) t.focus();
				}
			});
			renderPanel();
		}
		tabs.forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab!), { signal }));
		$('[data-sq-tabs]').addEventListener(
			'keydown',
			(e) => {
				const k = (e as KeyboardEvent).key;
				const i = tabs.findIndex((t) => t.dataset.tab === tab);
				const j = k === 'ArrowRight' ? i + 1 : k === 'ArrowLeft' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? tabs.length - 1 : -2;
				if (j === -2) return;
				e.preventDefault();
				selectTab(tabs[(j + tabs.length) % tabs.length].dataset.tab!, true);
			},
			{ signal },
		);
		$('[data-sq-undo]').addEventListener(
			'click',
			() => {
				const prev = undo.pop();
				if (prev === undefined) return;
				look = prev;
				draw();
			},
			{ signal },
		);

		return {
			// Opens on the person you have, or a default for a new profile.
			open() {
				if (!me && !draftName) return false;
				if (!open) {
					look = me ? clean(me.look) : {};
					start = JSON.stringify(tidy(look));
					undo = [];
					open = true;
					msg('[data-sq-maker-msg]', '');
					selectTab(me ? 'skin' : 'start');
					void loadBuilder().then(() => !signal.aborted && current === 'maker' && draw());
					draw();
				}
				return true;
			},
			dirty: () => open && JSON.stringify(tidy(look)) !== start,
			reset() {
				open = false;
			},
			look: () => look,
			saved() {
				start = JSON.stringify(tidy(look));
				open = false;
			},
		};
	})();

	$('[data-sq-cancel]').addEventListener('click', () => (location.hash = me ? '#me' : '#join'), { signal });
	$('[data-sq-save]').addEventListener(
		'click',
		async () => {
			const btn = $<HTMLButtonElement>('[data-sq-save]');
			const look = maker.look();
			btn.disabled = true;
			saving = true;
			msg('[data-sq-maker-msg]', MAKER.saving);
			try {
				if (me) {
					me = { ...me, look, unsent: true };
					profile.saveMe(me);
					try {
						if (await profile.saveLook(me.code, look)) me.unsent = false;
						profile.saveMe(me);
						codeNote = P.lookSaved;
					} catch {
						codeNote = P.lookFailed;
					}
					maker.saved();
					location.hash = '#me';
				} else {
					me = await profile.join(draftName, look);
					draftName = '';
					maker.saved();
					codeNote = fill(P.welcome, { code: me.code });
					location.hash = '#code';
					void refreshMe();
				}
			} catch {
				msg('[data-sq-maker-msg]', P.joinFailed);
			} finally {
				btn.disabled = false;
				saving = false;
			}
		},
		{ signal },
	);
	window.addEventListener('beforeunload', (e) => maker.dirty() && e.preventDefault(), { signal });

	// ---------- profiles ----------
	const profPerson = personSlot({}, { crop: 'full', initial: '?' });
	$('[data-sq-profile-person]').append(profPerson);
	let profileFor = '';

	function stat(label: string, value: string | number) {
		return h('div', {}, h('dt', {}, label), h('dd', {}, String(value)));
	}
	function fillProfile(p: { name: string; look: unknown; played: number; wins: number; streak: number; max_streak: number; last_win: number; first_day?: number | null }, own: boolean) {
		const look = clean(p.look);
		$('[data-sq-profile-name]').textContent = p.name;
		setSlotLook(profPerson, look, personOf(p.name, look));
		paintPeople($('[data-sq-profile-person]'));
		$('[data-sq-profile-since]').textContent = p.first_day ? fill(P.since, { n: p.first_day }) : p.played ? '' : P.noRosedle;
		const streak = p.last_win >= today() - 1 ? p.streak : 0;
		const S = P.stats;
		$('[data-sq-profile-stats]').replaceChildren(
			stat(S.played, p.played),
			stat(S.winPct, p.played ? Math.min(100, Math.round((p.wins / p.played) * 100)) : 0),
			stat(S.streak, streak),
			stat(S.best, p.max_streak),
		);
		$('[data-sq-profile-own]').hidden = !own;
	}

	function renderBadges(pid: string) {
		const box = $('[data-sq-profile-badges]');
		const row = boardData?.players.find((r) => r.pid === pid);
		const history = boardData?.history;
		if (!row || !history) {
			box.hidden = true;
			return;
		}
		const t = today();
		const week = champions(history, t, 'week').filter((c) => c.pids.includes(pid)).length;
		const month = champions(history, t, 'month').filter((c) => c.pids.includes(pid)).length;
		const B = ROSEDLE.family.badges;
		const earned = badgesOf(row, history, { week, month });
		box.hidden = false;
		$('[data-sq-badge-list]').replaceChildren(
			...(earned.length
				? earned.map((b) => h('li', {}, h('span', { class: 'sq-badge-name' }, b.count > 1 ? `${B[b.key].label} ×${b.count}` : B[b.key].label), h('span', { class: 'caption' }, B[b.key].text)))
				: [h('li', { class: 'caption' }, P.noBadges)]),
		);
	}

	async function renderProfile(pid: string) {
		profileFor = pid;
		const own = me?.pid === pid;
		$('[data-sq-card]').hidden = true;
		msg('[data-sq-profile-msg]', P.loading);
		if (own && me) {
			const st = remote?.stats ?? {};
			const n = (k: string) => (typeof st[k] === 'number' ? (st[k] as number) : 0);
			fillProfile({ name: me.name, look: me.look, played: n('played'), wins: n('wins'), streak: n('streak'), max_streak: n('maxStreak'), last_win: n('lastWin') }, true);
		}
		let p: PublicProfile | null = null;
		try {
			[p] = await Promise.all([profile.publicProfile(pid), boardData ? null : profile.board().then((b) => (boardData = b))]);
		} catch {
			if (profileFor === pid) msg('[data-sq-profile-msg]', P.offline);
			return;
		}
		if (signal.aborted || profileFor !== pid) return;
		if (!p) {
			msg('[data-sq-profile-msg]', P.notFound);
			$('[data-sq-profile-name]').textContent = '';
			$('[data-sq-profile-stats]').replaceChildren();
			$('[data-sq-profile-badges]').hidden = true;
			$('[data-sq-card]').hidden = true;
			return;
		}
		msg('[data-sq-profile-msg]', '');
		// Your own person on this phone is newer than the board's copy only
		// if it hasn't been sent yet.
		fillProfile(own && me?.unsent ? { ...p, look: me.look } : p, own);
		renderBadges(pid);
		renderCard(p, own);
	}

	// ---------- the Full Stack card on a profile ----------
	// Anyone's profile shows their card if they turned it on. Your own has the
	// switch when this phone has your finished card, or a nudge to open The
	// Full Stack once if it was taken here before profiles came in.
	let cardOn = false;
	let cardBusy = false;
	const cardSwitch = $<HTMLButtonElement>('[data-sq-card-switch]');
	function showCard(view: CardView | null) {
		const box = $('[data-sq-card-box]');
		box.hidden = !view;
		if (!view) return box.replaceChildren();
		box.replaceChildren(
			h('p', { class: 'h4 sq-fscard-title' }, view.title),
			...(view.line ? [h('p', { class: 'card-text' }, view.line)] : []),
			h('dl', { class: 'sq-fscard-rows' }, ...view.rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
			h('a', { class: 'textlink', href: view.link }, P.seeCard),
		);
	}
	function paintSwitch() {
		cardSwitch.setAttribute('aria-checked', String(cardOn));
		cardSwitch.disabled = cardBusy;
	}
	function renderCard(p: PublicProfile, own: boolean) {
		const theirs = FS ? readCard(p.card, FS) : null;
		const canSwitch = own && Boolean(myCard);
		const nudge = own && !myCard && profile.hasFullStack();
		$('[data-sq-card-own]').hidden = !canSwitch;
		$('[data-sq-card-nudge]').hidden = !nudge;
		msg('[data-sq-card-msg]', '');
		cardOn = Boolean(theirs);
		paintSwitch();
		showCard(theirs);
		$('[data-sq-card]').hidden = !(theirs || canSwitch || nudge);
		// Shown already, but the card on this phone has changed since (a new look): bring the profile up to date.
		if (canSwitch && theirs && me && !sameCard(theirs.card, myCard!.card)) {
			void profile
				.shareCard(me.code, myCard!.card)
				.then((ok) => ok && showCard(myCard))
				.catch(() => {});
		}
	}
	cardSwitch.addEventListener(
		'click',
		async () => {
			if (!me || !myCard || cardBusy) return;
			const next = !cardOn;
			cardBusy = true;
			paintSwitch();
			msg('[data-sq-card-msg]', '');
			try {
				const ok = next ? await profile.shareCard(me.code, myCard.card) : await profile.hideCard(me.code);
				if (ok) {
					cardOn = next;
					showCard(next ? myCard : null);
				}
				msg('[data-sq-card-msg]', ok ? (next ? P.cardOn : P.cardOff) : P.cardFailed);
			} catch {
				msg('[data-sq-card-msg]', P.cardFailed);
			} finally {
				cardBusy = false;
				paintSwitch();
			}
		},
		{ signal },
	);

	// Your own profile before the board has given you a public id.
	function renderOwnLocal() {
		if (!me) return;
		const s = remote?.stats ?? {};
		const n = (k: string) => (typeof s[k] === 'number' ? (s[k] as number) : 0);
		fillProfile({ name: me.name, look: me.look, played: n('played'), wins: n('wins'), streak: n('streak'), max_streak: n('maxStreak'), last_win: n('lastWin') }, true);
		$('[data-sq-profile-badges]').hidden = true;
		// No public id yet, so no card from the board: only the nudge, if it applies.
		const nudge = !myCard && profile.hasFullStack();
		$('[data-sq-card-own]').hidden = true;
		$('[data-sq-card-box]').hidden = true;
		$('[data-sq-card-nudge]').hidden = !nudge;
		$('[data-sq-card]').hidden = !nudge;
		msg('[data-sq-profile-msg]', '');
	}

	// ---------- your code ----------
	let codeNote = '';
	const codePerson = personSlot({}, { crop: 'head', initial: '?', cls: 'sq-head-ring' });
	$('[data-sq-code-person]').append(codePerson);
	function renderCode() {
		if (!me) return;
		$('[data-sq-my-code]').textContent = me.code;
		setSlotLook(codePerson, me.look);
		paintPeople($('[data-sq-code-person]'));
		msg('[data-sq-code-msg]', codeNote);
		codeNote = '';
		$('[data-sq-rename]').hidden = true;
		$('[data-sq-rename-open]').hidden = false;
	}
	const copyBtn = $<HTMLButtonElement>('[data-sq-copy]');
	copyBtn.addEventListener(
		'click',
		async () => {
			if (!me) return;
			try {
				await navigator.clipboard.writeText(me.code);
				copyBtn.textContent = P.copied;
				setTimeout(() => (copyBtn.textContent = P.copy), 2000);
			} catch {
				// Copying is blocked here, so select the code for a manual copy.
				const range = document.createRange();
				range.selectNodeContents($('[data-sq-my-code]'));
				const sel = window.getSelection();
				sel?.removeAllRanges();
				sel?.addRange(range);
			}
		},
		{ signal },
	);
	$('[data-sq-rename-open]').addEventListener(
		'click',
		() => {
			const form = $('[data-sq-rename]');
			form.hidden = false;
			$('[data-sq-rename-open]').hidden = true;
			const input = form.querySelector('input')!;
			input.value = me?.name ?? '';
			input.focus();
		},
		{ signal },
	);
	$('[data-sq-rename]').addEventListener(
		'submit',
		async (e) => {
			e.preventDefault();
			if (!me) return;
			const form = e.currentTarget as HTMLFormElement;
			const name = form.querySelector('input')!.value.replace(/\s+/g, ' ').trim();
			if (!name) return;
			const btn = form.querySelector('button')!;
			btn.disabled = true;
			try {
				if (await profile.setName(me.code, name)) {
					me = { ...me, name };
					profile.saveMe(me);
					form.hidden = true;
					$('[data-sq-rename-open]').hidden = false;
					msg('[data-sq-code-msg]', P.nameSaved);
				} else msg('[data-sq-code-msg]', P.nameFailed);
			} catch {
				msg('[data-sq-code-msg]', P.nameFailed);
			} finally {
				btn.disabled = false;
			}
		},
		{ signal },
	);
	$('[data-sq-signout]').addEventListener(
		'click',
		() => {
			if (!me) return;
			const code = me.code;
			profile.signOut(code);
			me = null;
			remote = null;
			askDouble(null);
			location.hash = '#';
			msg('[data-sq-msg]', fill(P.signedOut, { code }));
		},
		{ signal },
	);

	// Setting the hash fires both popstate and hashchange; route once.
	const onNav = () => location.hash !== lastHash && route();
	window.addEventListener('hashchange', onNav, { signal });
	// The site's page router handles same-page # links itself and skips the
	// hashchange event, so links between views are followed here instead.
	root.addEventListener(
		'click',
		(e) => {
			const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
			if (!a || e.defaultPrevented || (e as MouseEvent).button !== 0 || (e as MouseEvent).metaKey || (e as MouseEvent).ctrlKey) return;
			e.preventDefault();
			e.stopPropagation();
			const href = a.getAttribute('href')!;
			if (href === location.hash || (href === '#' && !location.hash)) route();
			else location.hash = href;
		},
		{ signal, capture: true },
	);
	window.addEventListener('popstate', onNav, { signal });
	void loadHome();
});
