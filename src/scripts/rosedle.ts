// Rosedle, the game on /rosedle. One puzzle a day, counted from LAUNCH_DATE
// in the player's own time zone, with each day's answer from answerFor().
// Today's board and the player's stats are kept in their browser, and the
// game still works if that storage is off. Players who join the family board
// also keep a copy online (rosedle-sync.ts), so one code carries their streak
// to every device they play on.
import wordList from '../data/rosedle-words.txt?raw';
import { ANSWER, LAUNCH_DATE, ROSEDLE, type Mark } from '../data/rosedle';
import { DAILY_ANSWERS } from '../data/rosedle-answers';
import { onPage, reducedMotion } from './page';
import { dateOf, daySummary, FamilyBoard } from './rosedle-board';
import { cleanCode, sync, syncOn, type HistoryRow, type Remote } from './rosedle-sync';
import { shareText } from './share-text';
import { alreadyHere, canPaste, codesHere, findDouble, isCode, pasteCode, type Double } from './sign-in';

const LENGTH = 5;
const TRIES = 6;
const FLIP_STEP = 280; // ms between tiles turning over
const FLIP_TIME = 480; // ms for one tile to turn over
const WORDS = new Set(wordList.split(/\s+/).filter(Boolean));

// The answers are stored in ROT13 so the page source doesn't spoil them.
const rot13 = (w: string) => w.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const ANSWERS = DAILY_ANSWERS.map(rot13);

// Every answer counts as a real word, even names like PHILS that aren't in the guess list.
WORDS.add(ANSWER);
ANSWERS.forEach((w) => WORDS.add(w));

// Each day takes the next word from the list, starting at No. 1. After the
// list runs out, it's the home word.
export function answerFor(day: number) {
	return ANSWERS[day - 1] ?? ANSWER;
}

// The "-2" keys started with the daily answers, so boards and stats from
// the AROSE-only tryout don't carry over.
const GAME_KEY = 'rosedle-game-2';
const STATS_KEY = 'rosedle-stats-2';
// This device's place on the family board: the player's code and name.
const SYNC_KEY = 'rosedle-sync-2';
// Catch-up games for past days, by puzzle number. Kept on this device only.
const PRACTICE_KEY = 'rosedle-practice-2';
// Every finished day's result on this device, by puzzle number: guesses and
// whether it was won. It feeds the word garden.
const LOG_KEY = 'rosedle-log-2';
// Set once the home-screen app's first-launch welcome has been answered.
const APP_KEY = 'rosedle-app-2';
// A code this device signed out of in Rosedle, so it isn't picked up again
// from Side Quests on the next visit.
const OUT_KEY = 'rosedle-out-2';
// Side Quests' saved profile (src/scripts/profile.ts). Rosedle only reads it:
// someone who made their profile there first is the same player here.
const SIDE_QUESTS_KEY = 'sq-profile-1';

// The home-screen app's offline helper (public/rosedle/sw.js). Registering it
// is harmless in a normal browser tab, and a failure changes nothing.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/rosedle/sw.js', { scope: '/rosedle/' }).catch(() => {});

// Whether the page is running as the home-screen app.
const inApp = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

type Status = 'playing' | 'won' | 'lost';
interface Game { day: number; guesses: string[]; status: Status }
interface Stats { played: number; wins: number; streak: number; maxStreak: number; dist: number[]; lastWin: number; lastPlayed: number }
interface Me { code: string; name: string; pid?: string }

// Marks each letter of a guess. Letters that are in the right spot claim
// their match first, so a repeated letter only lights up as many times as
// it appears in the answer.
export function score(guess: string, answer: string): Mark[] {
	const marks: Mark[] = Array(LENGTH).fill('absent');
	const left: Record<string, number> = {};
	for (let i = 0; i < LENGTH; i++) {
		if (guess[i] === answer[i]) marks[i] = 'correct';
		else left[answer[i]] = (left[answer[i]] || 0) + 1;
	}
	for (let i = 0; i < LENGTH; i++) {
		if (marks[i] !== 'correct' && left[guess[i]]) {
			marks[i] = 'present';
			left[guess[i]]--;
		}
	}
	return marks;
}

// Puzzle number for a date, in local time. Day one is LAUNCH_DATE.
export function dayNumber(date = new Date()) {
	const [y, m, d] = LAUNCH_DATE.split('-').map(Number);
	const launch = Date.UTC(y, m - 1, d);
	const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
	return Math.max(1, Math.floor((today - launch) / 86400000) + 1);
}

function read<T>(key: string): T | null {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : null;
	} catch {
		return null;
	}
}

function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage is off or full. The game carries on; it just won't remember.
	}
}

function drop(key: string) {
	try {
		localStorage.removeItem(key);
	} catch {
		// Nothing saved to remove.
	}
}

// A saved board for the given day, checked and tidied, or null if it isn't one.
function checkGame(saved: unknown, day: number): Game | null {
	const g = saved as Partial<Game> | null;
	if (!g || g.day !== day || !Array.isArray(g.guesses) || g.guesses.length > TRIES) return null;
	if (!g.guesses.every((x) => typeof x === 'string' && /^[a-z]{5}$/.test(x))) return null;
	const answer = answerFor(day);
	const won = g.guesses.includes(answer);
	const status: Status = won ? 'won' : g.guesses.length === TRIES ? 'lost' : 'playing';
	return { day, guesses: g.guesses.slice(0, won ? g.guesses.indexOf(answer) + 1 : TRIES), status };
}

function loadGame(day: number): Game {
	return checkGame(read(GAME_KEY), day) ?? { day, guesses: [], status: 'playing' };
}

// Stats, checked and tidied, from this device or from the family board.
function checkStats(saved: unknown): Stats {
	const s: Stats = { played: 0, wins: 0, streak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0], lastWin: 0, lastPlayed: 0 };
	if (!saved || typeof saved !== 'object') return s;
	const raw = saved as Record<string, unknown>;
	for (const k of ['played', 'wins', 'streak', 'maxStreak', 'lastWin', 'lastPlayed'] as const) {
		const v = raw[k];
		if (typeof v === 'number' && Number.isInteger(v) && v >= 0) s[k] = v;
	}
	if (Array.isArray(raw.dist) && raw.dist.length === TRIES && raw.dist.every((v) => Number.isInteger(v) && v >= 0)) s.dist = [...(raw.dist as number[])];
	return s;
}

function loadStats(): Stats {
	return checkStats(read(STATS_KEY));
}

// Of two sets of stats for one player, used only while the database can't add
// up the days itself (before its rosedle_bring function is there). The copy with more games wins, so a phone that started fresh can't wipe
// out a longer history when it signs in with an older code.
function pickStats(mine: Stats, theirs: Stats) {
	if (theirs.played !== mine.played) return theirs.played > mine.played ? theirs : mine;
	return theirs.lastPlayed > mine.lastPlayed ? theirs : mine;
}

// Whether board a is further along than board b: finished beats unfinished,
// then more guesses wins.
function ahead(a: Game, b: Game) {
	const done = (g: Game) => g.status !== 'playing';
	if (done(a) !== done(b)) return done(a);
	return a.guesses.length > b.guesses.length;
}

const RANK: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };
const SPOKEN: Record<Mark, string> = { correct: 'correct', present: 'in the word, wrong spot', absent: 'not in the word' };

function clock(ms: number) {
	const t = Math.max(0, Math.floor(ms / 1000));
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

onPage((signal) => {
	const root = document.querySelector<HTMLElement>('[data-rosedle]');
	if (!root) return;

	const R = ROSEDLE;
	const board = root.querySelector<HTMLElement>('[data-board]')!;
	const rows = [...board.querySelectorAll<HTMLElement>('.rd-row')];
	const keys = new Map([...root.querySelectorAll<HTMLButtonElement>('[data-key]')].map((b) => [b.dataset.key!, b]));
	const toastEl = root.querySelector<HTMLElement>('[data-toast]')!;
	const announceEl = root.querySelector<HTMLElement>('[data-announce]')!;
	const numEl = root.querySelector<HTMLElement>('[data-num]')!;
	const help = document.getElementById('rd-help') as HTMLDialogElement;
	const statsBox = document.getElementById('rd-stats') as HTMLDialogElement;
	const shareMsg = statsBox.querySelector<HTMLElement>('[data-share-msg]')!;
	const shareBox = statsBox.querySelector<HTMLTextAreaElement>('[data-share-text]')!;
	// The Family board tab, when the site has a Supabase project set up.
	const familyEl = syncOn ? statsBox.querySelector<HTMLElement>('[data-family]') : null;
	const panelYou = statsBox.querySelector<HTMLElement>('#rd-panel-you')!;
	const tabs = [...statsBox.querySelectorAll<HTMLButtonElement>('[data-tab]')];
	let me: Me | null = familyEl ? read<Me>(SYNC_KEY) : null;
	if (me && (typeof me.code !== 'string' || typeof me.name !== 'string')) me = null;
	let pushTimer = 0;

	// Set by startDay() before anything reads it.
	let game!: Game;
	// The row being typed: one letter (or '') per box, the box the next
	// letter goes in, and whether the player chose that box themselves by
	// tapping it or using the arrow keys.
	let slots: string[] = Array(LENGTH).fill('');
	let cursor = 0;
	let picked = false;
	let busy = false;
	// Today's puzzle number, and whether the board is showing a past day
	// being caught up on. A catch-up game never touches stats, streaks,
	// today's saved board or the family board.
	let today = 0;
	let practicing = false;
	let toastTimer = 0;
	let clockTimer = 0;
	let dayTimer = 0;
	const timers: number[] = [];
	const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
	signal.addEventListener('abort', () => {
		timers.forEach(clearTimeout);
		clearTimeout(toastTimer);
		clearInterval(clockTimer);
		clearInterval(dayTimer);
		clearTimeout(pushTimer);
	});

	function toast(text: string, ms = 1600) {
		toastEl.textContent = text;
		toastEl.classList.add('on');
		clearTimeout(toastTimer);
		if (ms > 0) toastTimer = window.setTimeout(() => toastEl.classList.remove('on'), ms);
	}

	// Marks a guess against today's answer.
	const mark = (g: string) => score(g, answerFor(game.day));

	function tilesOf(r: number) {
		return [...rows[r].querySelectorAll<HTMLElement>('.rd-tile')];
	}

	function paintTile(tile: HTMLElement, letter: string, mark?: Mark) {
		tile.textContent = letter;
		tile.toggleAttribute('data-filled', Boolean(letter));
		if (mark) tile.dataset.state = mark;
		else delete tile.dataset.state;
	}

	// What a screen reader hears for a row: its number, then each letter's result.
	function spoken(guess: string) {
		return mark(guess).map((m, i) => `${guess[i].toUpperCase()} ${SPOKEN[m]}`).join(', ');
	}

	function labelRow(r: number) {
		const guess = game.guesses[r];
		rows[r].setAttribute('aria-label', guess ? `Guess ${r + 1}: ${spoken(guess)}` : `Guess ${r + 1}`);
	}

	function paintKeys() {
		const best: Record<string, Mark> = {};
		for (const g of game.guesses) {
			mark(g).forEach((m, i) => {
				const l = g[i];
				if (!best[l] || RANK[m] > RANK[best[l]]) best[l] = m;
			});
		}
		keys.forEach((btn, k) => {
			if (k.length !== 1) return;
			const m = best[k];
			if (m) {
				btn.dataset.state = m;
				btn.setAttribute('aria-label', `${k.toUpperCase()}, ${SPOKEN[m]}`);
			} else {
				delete btn.dataset.state;
				btn.removeAttribute('aria-label');
			}
		});
	}

	function paintBoard() {
		for (let r = 0; r < TRIES; r++) {
			const guess = game.guesses[r];
			const marks = guess ? mark(guess) : null;
			const letters = guess ? [...guess] : r === game.guesses.length ? slots : [];
			tilesOf(r).forEach((t, i) => {
				t.classList.remove('pop', 'flip', 'hop');
				paintTile(t, letters[i] ?? '', marks?.[i]);
			});
			labelRow(r);
		}
		paintKeys();
		paintCursor();
	}

	function startDay() {
		today = dayNumber();
		practicing = false;
		practiceEl.hidden = true;
		numEl.hidden = false;
		root!.toggleAttribute('data-practicing', false);
		game = loadGame(today);
		clearSlots();
		busy = false;
		numEl.textContent = `No. ${today}`;
		paintBoard();
		void pull();
	}

	function finish(fresh: boolean) {
		if (!practicing) logResult(fresh);
		if (practicing) {
			const msg = game.status === 'won' ? R.messages.wins[game.guesses.length - 1] : R.messages.lose.replace('{word}', answerFor(game.day).toUpperCase());
			toast(msg, game.status === 'won' ? 2200 : 5000);
			showPractice();
			return;
		}
		if (fresh) {
			const s = loadStats();
			if (s.lastPlayed !== game.day) {
				s.played++;
				s.lastPlayed = game.day;
				if (game.status === 'won') {
					s.wins++;
					s.dist[game.guesses.length - 1]++;
					s.streak = s.lastWin === game.day - 1 ? s.streak + 1 : 1;
					s.lastWin = game.day;
					s.maxStreak = Math.max(s.maxStreak, s.streak);
				} else {
					s.streak = 0;
				}
				write(STATS_KEY, s);
				push();
			}
		}
		const msg = game.status === 'won' ? R.messages.wins[game.guesses.length - 1] : R.messages.lose.replace('{word}', answerFor(game.day).toUpperCase());
		toast(msg, game.status === 'won' ? 2200 : 5000);
		later(() => openStats(), fresh ? 1900 : 500);
	}

	function shake() {
		const row = rows[game.guesses.length];
		row.classList.remove('shake');
		void row.offsetWidth;
		row.classList.add('shake');
		later(() => row.classList.remove('shake'), 600);
	}

	function clearSlots() {
		slots = Array(LENGTH).fill('');
		cursor = 0;
		picked = false;
	}

	const rowFull = () => slots.every(Boolean);

	// Outlines the box the next letter goes in. Once the row is full there's
	// nowhere to type, so the outline only shows if the player picked a box.
	function paintCursor() {
		const active = game.status === 'playing' && !busy;
		rows.forEach((row, r) =>
			row.querySelectorAll<HTMLElement>('.rd-tile').forEach((t, i) => {
				t.toggleAttribute('data-cursor', active && r === game.guesses.length && i === cursor && (picked || !rowFull()));
			}),
		);
		board.toggleAttribute('data-picking', active);
	}

	// The first empty box after i, or else the first empty box in the row, or -1.
	function nextEmpty(i: number) {
		const after = slots.findIndex((x, j) => j > i && !x);
		return after !== -1 ? after : slots.findIndex((x) => !x);
	}

	// Puts a letter in the chosen box, then moves on to the next empty one.
	// With a full row and no box picked, extra letters are ignored, as before.
	function type(letter: string) {
		if (busy || game.status !== 'playing') return;
		if (rowFull() && !picked) return;
		const i = cursor;
		slots[i] = letter;
		const tile = tilesOf(game.guesses.length)[i];
		paintTile(tile, letter);
		if (!reducedMotion()) {
			tile.classList.remove('pop');
			void tile.offsetWidth;
			tile.classList.add('pop');
		}
		const next = nextEmpty(i);
		cursor = next === -1 ? i : next;
		picked = false;
		paintCursor();
	}

	// Clears the chosen box, or if it's empty, the nearest letter to its left,
	// the way a normal backspace works.
	function erase() {
		if (busy || game.status !== 'playing') return;
		let i = cursor;
		if (!slots[i]) {
			i = cursor - 1;
			while (i >= 0 && !slots[i]) i--;
			if (i < 0) return;
		}
		slots[i] = '';
		cursor = i;
		picked = false;
		paintTile(tilesOf(game.guesses.length)[i], '');
		paintCursor();
	}

	// Moves the outline to a box in the row being typed.
	function pick(i: number) {
		if (busy || game.status !== 'playing') return;
		cursor = Math.max(0, Math.min(LENGTH - 1, i));
		picked = true;
		paintCursor();
	}

	function submit() {
		if (busy || game.status !== 'playing') return;
		const typed = slots.join('');
		if (!rowFull()) return (toast(R.messages.notEnough), shake());
		if (!WORDS.has(typed)) return (toast(R.messages.notAWord), shake());

		const guess = typed;
		const r = game.guesses.length;
		const marks = mark(guess);
		game.guesses.push(guess);
		clearSlots();
		if (guess === answerFor(game.day)) game.status = 'won';
		else if (game.guesses.length === TRIES) game.status = 'lost';
		if (practicing) savePractice();
		else {
			write(GAME_KEY, game);
			push();
		}

		busy = true;
		paintCursor();
		const still = reducedMotion();
		const step = still ? 0 : FLIP_STEP;
		const tiles = tilesOf(r);
		tiles.forEach((tile, i) => {
			if (still) return paintTile(tile, guess[i], marks[i]);
			tile.style.setProperty('--delay', `${i * step}ms`);
			tile.classList.add('flip');
			later(() => paintTile(tile, guess[i], marks[i]), i * step + FLIP_TIME / 2);
		});

		const done = still ? 0 : (LENGTH - 1) * step + FLIP_TIME;
		later(() => {
			tiles.forEach((t) => t.classList.remove('flip'));
			paintKeys();
			busy = false;
			paintCursor();
			labelRow(r);
			announceEl.textContent = `${spoken(guess)}.`;
			if (game.status === 'won' && !still) {
				tiles.forEach((t, i) => {
					t.style.setProperty('--delay', `${i * 90}ms`);
					t.classList.add('hop');
				});
			}
			if (game.status !== 'playing') finish(true);
		}, done);
	}

	function press(key: string) {
		if (rolledOver()) return;
		if (key === 'enter') submit();
		else if (key === 'back') erase();
		else if (key === 'arrowleft') pick(cursor - 1);
		else if (key === 'arrowright') pick(cursor + 1);
		else if (/^[a-z]$/.test(key)) type(key);
	}

	// Today's board, even while a past day is on screen.
	const todayGame = () => (practicing ? loadGame(today) : game);

	function renderStats() {
		const s = loadStats();
		const g = todayGame();
		const streak = s.lastWin >= today - 1 ? s.streak : 0;
		const set = (k: string, v: number) => (statsBox.querySelector(`[data-stat="${k}"]`)!.textContent = String(v));
		set('played', s.played);
		set('winPct', s.played ? Math.round((s.wins / s.played) * 100) : 0);
		set('streak', streak);
		set('maxStreak', s.maxStreak);

		const top = Math.max(1, ...s.dist);
		statsBox.querySelectorAll<HTMLElement>('[data-dist] li').forEach((li, i) => {
			const bar = li.querySelector<HTMLElement>('.rd-dist-bar')!;
			bar.style.setProperty('--w', String(s.dist[i] / top));
			bar.querySelector('span')!.textContent = String(s.dist[i]);
			li.toggleAttribute('data-today', g.status === 'won' && g.guesses.length === i + 1);
		});

		const doneBox = statsBox.querySelector<HTMLElement>('[data-done]')!;
		doneBox.hidden = g.status === 'playing';
		// After a loss, the word stays here for the rest of the day.
		const lost = statsBox.querySelector<HTMLElement>('[data-lost-word]')!;
		lost.hidden = g.status !== 'lost';
		lost.textContent = g.status === 'lost' ? R.stats.lostWord.replace('{word}', answerFor(g.day).toUpperCase()) : '';
	}

	function tickClock() {
		const now = new Date();
		const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
		statsBox.querySelector('[data-clock]')!.textContent = clock(midnight.getTime() - now.getTime());
		rolledOver();
	}

	function openStats() {
		if (help.open) help.close();
		renderStats();
		tickClock();
		clearInterval(clockTimer);
		clockTimer = window.setInterval(tickClock, 1000);
		if (!statsBox.open) {
			showTab('you');
			statsBox.showModal();
		}
	}

	function openHelp() {
		if (statsBox.open) statsBox.close();
		if (!help.open) help.showModal();
	}

	function newDay() {
		if (statsBox.open) statsBox.close();
		toastEl.classList.remove('on');
		startDay();
	}

	function todayText() {
		const g = todayGame();
		const result = g.status === 'won' ? g.guesses.length : 'X';
		const grid = g.guesses.map((x) => score(x, answerFor(g.day)).map((m) => R.share.emoji[m]).join('')).join('\n');
		return `${R.name} No. ${g.day} ${result}/${TRIES}\n\n${grid}\n${R.share.url}`;
	}

	async function share() {
		const text = todayText();
		const did = await shareText(text);
		if (did === 'shared' || did === 'cancelled') return;
		const ok = did === 'copied';
		shareMsg.textContent = ok ? R.stats.copied : R.stats.copyFailed;
		if (ok) later(() => (shareMsg.textContent = ''), 2500);
		else {
			// Some browsers block the clipboard. Show the text so it can be copied by hand.
			shareBox.value = text;
			shareBox.hidden = false;
			shareBox.select();
		}
	}

	// On-screen keys. A mouse or finger tap drops focus afterwards, so a
	// later press of the real Enter key submits instead of re-tapping the
	// last letter. Keyboard users who tab onto the keys keep their place.
	root.querySelector('.rd-keys')!.addEventListener(
		'click',
		(e) => {
			const btn = (e.target as Element).closest<HTMLButtonElement>('[data-key]');
			if (!btn) return;
			// The tap that ends a press and hold on delete has already done its deleting.
			if (btn.dataset.key === 'back' && performance.now() < skipBackUntil) {
				btn.blur();
				return;
			}
			press(btn.dataset.key!);
			if ((e as MouseEvent).detail > 0) btn.blur();
		},
		{ signal },
	);

	// Press and hold the on-screen delete key to keep deleting, like a phone
	// keyboard: after a short pause it clears a letter at a time until the
	// finger lifts. A real keyboard's delete key already repeats on its own.
	const HOLD_DELAY = 450; // ms before repeating starts
	const HOLD_STEP = 110; // ms between deletes while held
	const backKey = keys.get('back')!;
	let holdTimer = 0;
	let holding = false;
	let skipBackUntil = 0;
	const stopHold = () => {
		clearTimeout(holdTimer);
		clearInterval(holdTimer);
		holdTimer = 0;
		if (holding) skipBackUntil = performance.now() + 500;
		holding = false;
	};
	backKey.addEventListener(
		'pointerdown',
		(e) => {
			if (e.button !== 0) return;
			stopHold();
			skipBackUntil = 0;
			holdTimer = window.setTimeout(() => {
				holding = true;
				press('back');
				holdTimer = window.setInterval(() => press('back'), HOLD_STEP);
			}, HOLD_DELAY);
		},
		{ signal },
	);
	for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) backKey.addEventListener(type, stopHold, { signal });
	// Keep a long press from opening the phone's copy menu.
	backKey.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
	signal.addEventListener('abort', stopHold);

	document.addEventListener(
		'keydown',
		(e) => {
			if (e.ctrlKey || e.metaKey || e.altKey || (e.repeat && e.key === 'Enter')) return;
			if (document.querySelector('dialog[open]')) return;
			const target = e.target as HTMLElement;
			if (target.closest('input, textarea, select')) return;
			const key = e.key === 'Backspace' ? 'back' : e.key.toLowerCase();
			const onControl = target.closest('button, a');
			// Typing means playing: move focus off a button so Enter submits.
			if (/^[a-z]$/.test(key) && onControl) board.focus({ preventScroll: true });
			else if (onControl && (key === 'enter' || key === ' ')) return;
			if (key === 'enter' || key === 'back' || key === 'arrowleft' || key === 'arrowright' || /^[a-z]$/.test(key)) {
				e.preventDefault();
				press(key);
			}
		},
		{ signal },
	);

	// Tapping a box in the row being typed picks where the next letter goes.
	board.addEventListener(
		'click',
		(e) => {
			const tile = (e.target as Element).closest<HTMLElement>('.rd-tile');
			const row = tile?.parentElement as HTMLElement | undefined;
			if (!tile || !row || rows.indexOf(row) !== game.guesses.length) return;
			pick([...row.children].indexOf(tile));
		},
		{ signal },
	);

	document.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((btn) =>
		btn.addEventListener('click', () => (btn.dataset.open === 'rd-stats' ? openStats() : openHelp()), { signal }),
	);
	for (const dlg of [help, statsBox]) {
		dlg.querySelector('[data-close]')!.addEventListener('click', () => dlg.close(), { signal });
		// A click on the dimmed backdrop lands on the dialog itself.
		dlg.addEventListener('click', (e) => e.target === dlg && dlg.close(), { signal });
	}
	statsBox.addEventListener('close', () => clearInterval(clockTimer), { signal });
	statsBox.querySelector('[data-share]')!.addEventListener('click', share, { signal });
	// A page left open past midnight moves on to the new puzzle: checked
	// every minute, when the tab comes back into view, and on the next key press.
	function rolledOver() {
		if (busy || dayNumber() === today) return false;
		newDay();
		return true;
	}
	dayTimer = window.setInterval(rolledOver, 60000);
	// Coming back to the tab also picks up anything played on another device.
	document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && !rolledOver() && void pull(), { signal });

	// Family board and sync codes. Everything here is skipped when the site
	// has no Supabase project, and any call that fails leaves the game as is.

	// Sends this device's stats and board up, a moment after the last change.
	function push() {
		if (!me || practicing) return;
		const code = me.code;
		clearTimeout(pushTimer);
		pushTimer = window.setTimeout(() => void sync.save(code, loadStats(), game).catch(() => {}), 400);
	}

	// The finished days in this device's log that belong to a player: the ones
	// marked with one of these codes, and with loose, any from before days
	// were marked or from playing without a code.
	function daysHere(codes: string[], loose: boolean) {
		const out: { d: number; g: number; w: boolean; o?: string }[] = [];
		for (const [d, v] of Object.entries(read<Record<string, unknown>>(LOG_KEY) ?? {})) {
			const r = v as { g?: unknown; w?: unknown; c?: unknown; o?: unknown } | null;
			const day = Number(d);
			if (!r || !Number.isInteger(day) || day < 1 || day > today || typeof r.g !== 'number' || typeof r.w !== 'boolean') continue;
			if (typeof r.c === 'string' ? codes.includes(r.c) : loose) out.push({ d: day, g: r.g, w: r.w, ...(typeof r.o === 'string' ? { o: r.o } : {}) });
		}
		return out;
	}

	// Signs this device in with a code that matched. What's been played here
	// comes along if it was played without a code, or on a profile that is
	// gone. If someone else is still using the games on this device (a shared
	// phone), they stay with that person and this player's own take over.
	// Returns another profile here that is probably the same person, if any.
	let gone = '';
	async function signIn(code: string, remote: Remote) {
		const codes = codesHere();
		const last = read<string>(OUT_KEY) || '';
		me = { code, name: remote.name, pid: remote.pid };
		write(SYNC_KEY, me);
		drop(OUT_KEY);
		let theirs = false;
		if (last && last !== code) {
			try {
				theirs = Boolean(await sync.get(last));
			} catch {
				// Can't tell whose games these are, so leave them out.
				theirs = true;
			}
		}
		if (theirs) {
			write(STATS_KEY, checkStats(remote.stats));
			write(GAME_KEY, checkGame(remote.game, today) ?? { day: today, guesses: [], status: 'playing' });
			startDay();
		} else if (last !== code && checkStats(remote.stats).played > 0) {
			try {
				await sync.bring(code, daysHere([gone, last, code].filter(Boolean), true));
			} catch {
				// An older database: pull() settles it the way it used to.
			}
		}
		await pull();
		return me ? findDouble(codes, me) : null;
	}

	// Brings in what this player did on their other devices, and sends up
	// anything this device has that the copy online doesn't.
	async function pull() {
		if (!me || practicing) return;
		const mine = me;
		let remote: Remote | null;
		try {
			remote = await sync.get(mine.code);
		} catch {
			return;
		}
		if (signal.aborted || me !== mine) return;
		if (!remote) {
			// This profile is gone: combined into another one, most likely. If
			// Side Quests has the one that's left, carry on with that.
			gone = mine.code;
			forget();
			return void fromSideQuests();
		}
		if ((remote.name && remote.name !== mine.name) || (remote.pid && remote.pid !== mine.pid)) {
			me = { ...mine, name: remote.name || mine.name, pid: remote.pid || mine.pid };
			write(SYNC_KEY, me);
		}
		const local = loadStats();
		let theirs = checkStats(remote.stats);
		let stats = local;
		if (JSON.stringify(local) !== JSON.stringify(theirs)) {
			stats = pickStats(local, theirs);
			// Where the two differ, the board keeps its own count and this
			// device adds any finished day it's missing. This device's count
			// only stands when it's ahead on both games and days (a save that
			// didn't get through), or the board has nothing yet.
			if (theirs.played > 0) {
				try {
					const added = await sync.bring(mine.code, daysHere([mine.code], false));
					if (signal.aborted || me?.code !== mine.code) return;
					if (added) {
						theirs = checkStats(added);
						// A game finished here while that was in the air counts too.
						const now = loadStats();
						stats = now.played > theirs.played && now.lastPlayed >= theirs.lastPlayed ? now : theirs;
					}
				} catch {
					// An older database, or no signal: the pick above stands.
				}
			}
		}
		if (stats !== local) write(STATS_KEY, stats);
		const theirGame = checkGame(remote.game, game.day);
		let adopted = false;
		if (theirGame && !busy && ahead(theirGame, game)) {
			game = theirGame;
			clearSlots();
			write(GAME_KEY, game);
			paintBoard();
			adopted = true;
		}
		if (adopted && game.status !== 'playing') finish(false);
		else if (statsBox.open) renderStats();
		if (JSON.stringify(stats) !== JSON.stringify(theirs) || JSON.stringify(game) !== JSON.stringify(theirGame)) push();
	}

	function forget() {
		me = null;
		drop(SYNC_KEY);
		renderFamily();
	}

	function showTab(which: 'you' | 'family') {
		if (!familyEl) return;
		tabs.forEach((t) => {
			const on = t.dataset.tab === which;
			t.setAttribute('aria-selected', String(on));
			t.tabIndex = on ? 0 : -1;
		});
		panelYou.hidden = which !== 'you';
		familyEl.hidden = which !== 'family';
		if (which === 'family') {
			renderFamily();
			void pull();
			void loadBoard();
		}
	}

	const gamesText = (n: number) => (n === 1 ? R.family.gamesOne : R.family.gamesMany.replace('{n}', String(n)));

	// Asks about a second profile this device was using under the same name.
	let double: Double | null = null;
	function askDouble(d: Double | null) {
		if (!familyEl) return;
		double = d;
		const box = familyEl.querySelector<HTMLElement>('[data-double]')!;
		box.hidden = !d;
		if (d) box.querySelector('[data-double-text]')!.textContent = R.family.double.replace('{name}', d.name).replace('{games}', gamesText(d.played));
	}

	function familyMsg(text: string) {
		if (familyEl) familyEl.querySelector('[data-family-msg]')!.textContent = text;
	}

	// Shows the join forms to someone new, or the board and their code to a member.
	function renderFamily() {
		if (!familyEl) return;
		familyEl.querySelector<HTMLElement>('[data-same]')!.hidden = true;
		if (!me) askDouble(null);
		familyEl.querySelector<HTMLElement>('[data-family-join]')!.hidden = Boolean(me);
		familyEl.querySelector<HTMLElement>('[data-family-board]')!.hidden = !me;
		if (me) familyEl.querySelector('[data-my-code]')!.textContent = me.code;
	}

	// The family board's views and player cards (rosedle-board.ts).
	const familyBoard = familyEl
		? new FamilyBoard({ el: familyEl.querySelector<HTMLElement>('[data-family-board]')!, signal, today: () => today, me: () => me, wordFor: answerFor })
		: null;

	// Fetches the players and the daily history together. The history only
	// exists once the database has the December 2026 setup; without it the
	// board shows Today alone, as before. Opening words came later still, and
	// without them the player cards just leave out the favorite starter.
	async function loadBoard() {
		if (!familyBoard || !me) return;
		familyMsg(R.family.loading);
		const [players, history, openers] = await Promise.allSettled([sync.board(), sync.history(1), sync.openers(today)]);
		if (signal.aborted) return;
		if (players.status === 'rejected') return familyMsg(R.family.offline);
		familyBoard.set(Array.isArray(players.value) ? players.value : [], history.status === 'fulfilled' && Array.isArray(history.value) ? history.value : null, openers.status === 'fulfilled' && Array.isArray(openers.value) ? openers.value : null);
		familyMsg('');
	}

	if (familyEl) {
		tabs.forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab === 'family' ? 'family' : 'you'), { signal }));
		statsBox.querySelector('[role="tablist"]')!.addEventListener(
			'keydown',
			(e) => {
				const k = (e as KeyboardEvent).key;
				if (k !== 'ArrowLeft' && k !== 'ArrowRight') return;
				const next = tabs.find((t) => t.getAttribute('aria-selected') !== 'true')!;
				showTab(next.dataset.tab === 'family' ? 'family' : 'you');
				next.focus();
			},
			{ signal },
		);
		statsBox.querySelector('[data-to-family]')?.addEventListener('click', () => showTab('family'), { signal });

		// Joining. If that first name is already on the board, ask before
		// making a second profile for the same person.
		const joinForm = familyEl.querySelector<HTMLFormElement>('[data-join-form]')!;
		const sameBox = familyEl.querySelector<HTMLElement>('[data-same]')!;
		const codeInput = familyEl.querySelector<HTMLInputElement>('#rd-code')!;
		async function join(name: string, sure: boolean) {
			const btn = joinForm.querySelector('button')!;
			btn.disabled = true;
			sameBox.hidden = true;
			familyMsg(R.family.joining);
			try {
				const here = sure ? [] : await alreadyHere(name);
				if (here.length) {
					sameBox.querySelector('[data-same-text]')!.textContent = R.family.same.replace('{name}', here[0].name).replace('{games}', gamesText(here[0].played));
					sameBox.querySelector('[data-same-no]')!.textContent = R.family.sameNo.replace('{name}', name);
					sameBox.hidden = false;
					return familyMsg('');
				}
				const code = await sync.join(name);
				me = { code, name };
				write(SYNC_KEY, me);
				drop(OUT_KEY);
				await sync.save(code, loadStats(), game).catch(() => {});
				await pull();
				joinForm.querySelector('input')!.value = '';
				renderFamily();
				await loadBoard();
			} catch {
				familyMsg(R.family.joinFailed);
			} finally {
				btn.disabled = false;
			}
		}
		const typedName = () => joinForm.querySelector('input')!.value.trim().replace(/\s+/g, ' ');
		joinForm.addEventListener(
			'submit',
			(e) => {
				e.preventDefault();
				if (typedName()) void join(typedName(), false);
			},
			{ signal },
		);
		joinForm.querySelector('input')!.addEventListener('input', () => (sameBox.hidden = true), { signal });
		sameBox.querySelector('[data-same-yes]')!.addEventListener(
			'click',
			() => {
				sameBox.hidden = true;
				familyMsg(R.family.sameHelp);
				codeInput.focus();
			},
			{ signal },
		);
		sameBox.querySelector('[data-same-no]')!.addEventListener('click', () => typedName() && void join(typedName(), true), { signal });

		// Signing in with a code, typed or pasted.
		const codeForm = familyEl.querySelector<HTMLFormElement>('[data-code-form]')!;
		async function enterCode(raw: string) {
			const btn = codeForm.querySelector('button')!;
			const code = cleanCode(raw);
			if (!isCode(code)) return familyMsg(R.family.badCode);
			btn.disabled = true;
			familyMsg(R.family.loading);
			try {
				const remote = await sync.get(code);
				if (!remote) return familyMsg(R.family.badCode);
				const other = await signIn(code, remote);
				codeInput.value = '';
				renderFamily();
				renderStats();
				askDouble(other);
				await loadBoard();
			} catch {
				familyMsg(R.family.offline);
			} finally {
				btn.disabled = false;
			}
		}
		codeForm.addEventListener(
			'submit',
			(e) => {
				e.preventDefault();
				void enterCode(codeInput.value);
			},
			{ signal },
		);
		async function pasteAndEnter() {
			const code = await pasteCode();
			if (signal.aborted) return;
			if (code) {
				codeInput.value = code;
				return enterCode(code);
			}
			familyMsg(R.family.pasteNone);
			codeInput.focus();
		}
		const pasteBtn = familyEl.querySelector<HTMLButtonElement>('[data-paste-code]')!;
		pasteBtn.hidden = !canPaste();
		pasteBtn.addEventListener('click', () => void pasteAndEnter(), { signal });
		// The app's first-open welcome has the same button.
		const appPaste = root.querySelector<HTMLButtonElement>('[data-app-paste]')!;
		appPaste.hidden = !canPaste();
		appPaste.addEventListener(
			'click',
			() => {
				const pasted = pasteAndEnter();
				write(APP_KEY, true);
				root.querySelector<HTMLElement>('[data-app-welcome]')!.hidden = true;
				openStats();
				showTab('family');
				void pasted;
			},
			{ signal },
		);

		// Combining a second profile into this one, or leaving it be.
		familyEl.querySelector('[data-double-yes]')!.addEventListener(
			'click',
			async () => {
				if (!me || !double) return;
				const from = double.code;
				askDouble(null);
				familyMsg(R.family.loading);
				try {
					const stats = await sync.combine(from, me.code);
					if (!stats) return familyMsg(R.family.doubleFailed);
					write(STATS_KEY, checkStats(stats));
					await pull();
					renderStats();
					await loadBoard();
					familyMsg(R.family.doubleDone);
				} catch {
					familyMsg(R.family.doubleFailed);
				}
			},
			{ signal },
		);
		familyEl.querySelector('[data-double-no]')!.addEventListener('click', () => askDouble(null), { signal });

		const copyBtn = familyEl.querySelector<HTMLButtonElement>('[data-copy-code]')!;
		copyBtn.addEventListener(
			'click',
			async () => {
				if (!me) return;
				try {
					await navigator.clipboard.writeText(me.code);
					copyBtn.textContent = R.family.copied;
					later(() => (copyBtn.textContent = R.family.copy), 2000);
				} catch {
					// Copying is blocked here, so select the code for a manual copy.
					const range = document.createRange();
					range.selectNodeContents(familyEl.querySelector('[data-my-code]')!);
					const sel = window.getSelection();
					sel?.removeAllRanges();
					sel?.addRange(range);
				}
			},
			{ signal },
		);

		familyEl.querySelector('[data-leave]')!.addEventListener(
			'click',
			() => {
				const code = me?.code ?? '';
				forget();
				write(OUT_KEY, code);
				familyMsg(R.family.signedOut.replace('{code}', code));
			},
			{ signal },
		);
		renderFamily();
		void fromSideQuests();
	}

	// Someone who made their profile on Side Quests first already has a code
	// on this device. With no code of Rosedle's own, it is picked up with the
	// same steps as entering a code by hand, so games played here carry over.
	// A code signed out of on Side Quests (or in Rosedle) is left alone.
	async function fromSideQuests() {
		if (me || !familyEl) return;
		const saved = read<{ code?: unknown }>(SIDE_QUESTS_KEY);
		const code = typeof saved?.code === 'string' ? cleanCode(saved.code) : '';
		if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(code) || read<string>(OUT_KEY) === code) return;
		let remote: Remote | null;
		try {
			remote = await sync.get(code);
		} catch {
			return;
		}
		if (signal.aborted || me || !remote) return;
		const other = await signIn(code, remote);
		renderFamily();
		renderStats();
		askDouble(other);
		if (!familyEl.hidden) await loadBoard();
	}

	// Catching up on past days.
	const practiceEl = root.querySelector<HTMLElement>('[data-practice]')!;
	const archive = document.getElementById('rd-archive') as HTMLDialogElement;
	const shortDay = (day: number) => dateOf(day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
	const readPractice = () => read<Record<string, unknown>>(PRACTICE_KEY) ?? {};
	const resultText = (g: Game) => `${g.status === 'won' ? g.guesses.length : 'X'}/${TRIES}`;

	function savePractice() {
		const all = readPractice();
		all[String(game.day)] = game.guesses;
		write(PRACTICE_KEY, all);
	}

	function showPractice() {
		const P = R.practice;
		const vals = { n: game.day, date: shortDay(game.day) };
		practiceEl.querySelector('[data-practice-text]')!.textContent = (game.status === 'playing' ? P.banner : P.done).replace(/\{(\w+)\}/g, (m, k: string) => String((vals as Record<string, unknown>)[k] ?? m));
		practiceEl.hidden = false;
		numEl.hidden = true;
		root!.toggleAttribute('data-practicing', true);
	}

	function startPractice(day: number) {
		if (day < 1 || day >= today) return;
		for (const d of [archive, statsBox, help, garden]) if (d.open) d.close();
		toastEl.classList.remove('on');
		practicing = true;
		const saved = checkGame(readPractice()[String(day)] !== undefined ? { day, guesses: readPractice()[String(day)] } : null, day);
		game = saved ?? { day, guesses: [], status: 'playing' };
		clearSlots();
		busy = false;
		numEl.textContent = `No. ${day}`;
		paintBoard();
		showPractice();
		board.focus({ preventScroll: true });
	}

	// The list of past days, newest first, with no words. Days already played
	// are marked: caught up on this device, or played on the day if the
	// family board's history shows it.
	async function openArchive() {
		const P = R.practice;
		const list = archive.querySelector('[data-archive]')!;
		const practiced = readPractice();
		const draw = (played: Map<number, string>) => {
			const items: HTMLElement[] = [];
			for (let d = today - 1; d >= 1; d--) {
				const g = checkGame(practiced[String(d)] !== undefined ? { day: d, guesses: practiced[String(d)] } : null, d);
				let status = '';
				if (played.has(d)) status = P.played.replace('{result}', played.get(d)!);
				else if (g && g.status !== 'playing') status = P.practiced.replace('{result}', resultText(g));
				else if (g && g.guesses.length) status = P.started;
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'rd-archive-day';
				btn.dataset.practiceDay = String(d);
				if (status) btn.dataset.done = '';
				const num = document.createElement('span');
				num.className = 'rd-archive-num';
				num.textContent = P.item.replace('{n}', String(d));
				const date = document.createElement('span');
				date.textContent = shortDay(d);
				const st = document.createElement('span');
				st.className = 'rd-archive-status';
				st.textContent = status;
				btn.append(num, date, st);
				const li = document.createElement('li');
				li.append(btn);
				items.push(li);
			}
			if (!items.length) {
				const li = document.createElement('li');
				li.className = 'caption';
				li.textContent = P.empty;
				items.push(li);
			}
			list.replaceChildren(...items);
		};
		draw(new Map());
		for (const d of [statsBox, help, garden]) if (d.open) d.close();
		if (!archive.open) archive.showModal();
		// Days played for real, from the family board's history.
		const mine = me;
		if (mine?.pid) {
			try {
				const rows = await sync.history(1);
				if (signal.aborted || !archive.open) return;
				const played = new Map(rows.filter((r) => r.pid === mine.pid).map((r) => [r.day, `${r.won ? r.guesses : 'X'}/${TRIES}`] as const));
				draw(played);
			} catch {
				// Without the history, only catch-up games are marked.
			}
		}
	}

	// Your word garden.
	const garden = document.getElementById('rd-garden') as HTMLDialogElement;
	interface Played { day: number; guesses: number; won: boolean; late?: boolean }

	function logResult(fresh: boolean) {
		if (game.status === 'playing') return;
		const log = read<Record<string, unknown>>(LOG_KEY) ?? {};
		// Marked with whose game it was. Seeing a finished board again doesn't
		// change whose it is.
		const had = (log[String(game.day)] as { c?: unknown } | undefined)?.c;
		const c = !fresh && typeof had === 'string' ? had : me?.code;
		log[String(game.day)] = { g: game.guesses.length, w: game.status === 'won', o: game.guesses[0], ...(c ? { c } : {}) };
		write(LOG_KEY, log);
	}

	// Everything this player has finished: this device's log, plus the family
	// board's history when joined, plus catch-up games marked as late.
	function playedWords(history: HistoryRow[] | null) {
		const out = new Map<number, Played>();
		for (const [d, v] of Object.entries(read<Record<string, unknown>>(LOG_KEY) ?? {})) {
			const day = Number(d);
			const r = v as { g?: unknown; w?: unknown };
			if (Number.isInteger(day) && day >= 1 && day <= today && typeof r.w === 'boolean' && Number.isInteger(r.g) && (r.g as number) >= 1 && (r.g as number) <= TRIES) {
				out.set(day, { day, guesses: r.g as number, won: r.w });
			}
		}
		const pid = me?.pid;
		if (history && pid) for (const h of history) if (h.pid === pid && h.day <= today) out.set(h.day, { day: h.day, guesses: h.guesses, won: h.won });
		for (const [d, v] of Object.entries(readPractice())) {
			const day = Number(d);
			const g = checkGame({ day, guesses: v }, day);
			if (g && g.status !== 'playing' && day < today && !out.has(day)) out.set(day, { day, guesses: g.guesses.length, won: g.status === 'won', late: true });
		}
		return [...out.values()].sort((a, b) => b.day - a.day);
	}

	function drawGarden(history: HistoryRow[] | null) {
		const G = R.garden;
		const box = garden.querySelector('[data-garden]')!;
		const words = playedWords(history);
		const word = (d: number) => answerFor(d).toUpperCase();
		const parts: Node[] = [];
		if (!words.length) {
			const p = document.createElement('p');
			p.className = 'caption';
			p.textContent = G.empty;
			box.replaceChildren(p);
			return;
		}

		// A few lines about how it's gone, from real games only.
		const real = words.filter((w) => !w.late);
		const lines: string[] = [];
		const wins = real.filter((w) => w.won);
		if (wins.length) {
			const best = wins.reduce((a, b) => (b.guesses < a.guesses ? b : a));
			lines.push(G.best.replace('{word}', word(best.day)).replace('{n}', `${best.guesses}/${TRIES}`));
		}
		const score = (w: { guesses: number; won: boolean }) => (w.won ? w.guesses : TRIES + 1);
		const hardest = real.reduce<Played | null>((a, b) => (!a || score(b) > score(a) ? b : a), null);
		if (hardest && real.length >= 2 && (!hardest.won || hardest.guesses >= 5)) lines.push(G.trouble.replace('{word}', word(hardest.day)));
		if (history) {
			const rated = real.filter((w) => w.day < today || w.day === today).map((w) => ({ w, s: daySummary(history, w.day) })).filter((x) => x.s.played >= 2);
			if (rated.length >= 2) {
				const beat = rated.filter((x) => score(x.w) < x.s.avg).length;
				lines.push(G.beat.replace('{b}', String(beat)).replace('{n}', String(rated.length)));
			}
			const past = [...new Set(history.map((h) => h.day))].filter((d) => d < today).map((d) => ({ d, s: daySummary(history, d) })).filter((x) => x.s.played >= 3);
			if (past.length) {
				const tough = past.reduce((a, b) => (b.s.avg > a.s.avg ? b : a));
				lines.push(G.familyToughest.replace('{word}', word(tough.d)).replace('{avg}', tough.s.avg.toFixed(2)));
			}
		}
		if (lines.length) {
			const ul = document.createElement('ul');
			ul.className = 'rd-garden-lines';
			for (const t of lines) {
				const li = document.createElement('li');
				li.textContent = t;
				ul.append(li);
			}
			parts.push(ul);
		}

		const section = (title: string, list: Played[], kind: 'bloom' | 'away') => {
			if (!list.length) return;
			const sec = document.createElement('section');
			sec.className = 'rd-garden-section';
			const h = document.createElement('h3');
			h.className = 'label';
			h.textContent = title;
			const ol = document.createElement('ol');
			ol.className = 'rd-garden-grid';
			for (const w of list) {
				const li = document.createElement('li');
				li.className = `rd-flower rd-flower-${kind}`;
				if (w.late) li.dataset.late = '';
				const name = document.createElement('span');
				name.className = 'rd-flower-word';
				name.textContent = word(w.day);
				const meta = document.createElement('span');
				meta.className = 'rd-flower-meta';
				meta.textContent = `No. ${w.day}, ${w.won ? w.guesses : 'X'}/${TRIES}${w.late ? `, ${G.late}` : ''}`;
				li.append(name, meta);
				ol.append(li);
			}
			sec.append(h, ol);
			parts.push(sec);
		};
		section(G.bloom, words.filter((w) => w.won), 'bloom');
		section(G.away, words.filter((w) => !w.won), 'away');
		box.replaceChildren(...parts);
	}

	async function openGarden() {
		drawGarden(null);
		for (const d of [statsBox, help, archive]) if (d.open) d.close();
		if (!garden.open) garden.showModal();
		if (!me?.pid) return;
		try {
			const rows = await sync.history(1);
			if (signal.aborted || !garden.open) return;
			drawGarden(Array.isArray(rows) ? rows : null);
		} catch {
			// Without the history, the garden shows what this device saved.
		}
	}

	statsBox.querySelector('[data-open-garden]')!.addEventListener('click', () => void openGarden(), { signal });
	garden.querySelector('[data-close]')!.addEventListener('click', () => garden.close(), { signal });
	garden.addEventListener('click', (e) => e.target === garden && garden.close(), { signal });
	garden.querySelector('[data-garden-catchup]')!.addEventListener('click', () => void openArchive(), { signal });

	statsBox.querySelector('[data-open-archive]')!.addEventListener('click', () => void openArchive(), { signal });
	archive.querySelector('[data-close]')!.addEventListener('click', () => archive.close(), { signal });
	archive.addEventListener('click', (e) => {
		if (e.target === archive) return archive.close();
		const btn = (e.target as Element).closest<HTMLElement>('[data-practice-day]');
		if (btn) startPractice(Number(btn.dataset.practiceDay));
	}, { signal });
	practiceEl.querySelector('[data-practice-back]')!.addEventListener('click', () => {
		startDay();
		if (game.status !== 'playing') toastEl.classList.remove('on');
	}, { signal });

	// The home-screen app. On iPhone it starts with its own empty saves, so the
	// first time it opens with nothing saved, offer to bring a streak along
	// with a family board code. The install steps in How to play are hidden
	// once it's running as the app.
	const welcome = root.querySelector<HTMLElement>('[data-app-welcome]')!;
	help.querySelector<HTMLElement>('[data-install]')!.hidden = inApp();
	if (inApp() && familyEl && !me && !read(APP_KEY) && !read(GAME_KEY) && !read(STATS_KEY)) welcome.hidden = false;
	const answerWelcome = () => {
		write(APP_KEY, true);
		welcome.hidden = true;
	};
	welcome.querySelector('[data-app-dismiss]')!.addEventListener('click', answerWelcome, { signal });
	welcome.querySelector('[data-app-code]')!.addEventListener(
		'click',
		() => {
			answerWelcome();
			openStats();
			showTab('family');
			familyEl?.querySelector<HTMLInputElement>('#rd-code')?.focus();
		},
		{ signal },
	);

	// Inside the Side Quests app (it marks this session when it opens), the
	// home link goes back to Side Quests, since an app has no back button.
	if (inApp()) {
		let sq = false;
		try {
			sq = sessionStorage.getItem('sq-in-app-1') === '1';
		} catch {
			// No session storage: leave the link as it is.
		}
		const home = document.querySelector<HTMLAnchorElement>('[data-home]');
		if (sq && home) {
			home.href = '/play/';
			home.dataset.sq = '';
			home.querySelector('.rd-home-name')!.textContent = `← ${home.dataset.sqLabel ?? ''}`;
		}
	}

	startDay();
	if (game.status !== 'playing') finish(false);
	else if (!read(GAME_KEY) && !read(STATS_KEY)) later(openHelp, 300);
});
