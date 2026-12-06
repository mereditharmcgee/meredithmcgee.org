// Draws Side Quests people: one person from one look, by Meredith's Upstream
// builder (src/upstream/builder.ts), with every face rule The Full Stack uses
// (src/fullstack/template.html, "the taker's look" and "mouths"). Side Quests
// and Rosedle's family board both draw through here, and nowhere else.
//
// A look is a few small choices (src/data/avatar.ts), never drawing code. Any
// look from outside this page (the phone, the database, a link) goes through
// clean() before anything else touches it, and the builder only ever sees
// options made here from a cleaned look, because the builder writes what it
// is given into the page.
//
// A look can start from an Upstream neighbor (base). The neighbor's own
// options are the starting point, and only the parts the person changed are
// replaced, part by part: skin, hair, glasses, beard, expression, clothes,
// hat, earrings, necklace, and pose with what's in hand. Body, shoes and
// mobility aids are always the neighbor's own. Until a person changes their
// skin, hair or face, the neighbor's face is drawn as the neighbor's, apart
// from the mouth rule, which applies to everyone.
import {
	BEARDS,
	CLOTHES,
	DEFAULT_LOOK,
	EARRINGS,
	EXPRESSIONS,
	HAIR_COLORS,
	HAIRS,
	HATS,
	LAYERS,
	POSES,
	PROPS,
	SCARVES,
	SKINS,
} from '../data/avatar';
import type { Draw } from '../upstream/builder';
import { STARTERS, type Starter } from '../upstream/starters';

export interface Look {
	v?: number;
	base?: string;
	skin?: number;
	hs?: string;
	color?: number;
	scarf?: number;
	glasses?: number;
	beard?: string;
	ex?: string;
	top?: number;
	bottom?: number;
	layer?: string;
	layerColor?: number;
	hat?: string;
	hatColor?: number;
	ears?: string;
	necklace?: number;
	prop?: string;
	pose?: string;
}
export type Row = Exclude<keyof Look, 'v' | 'base'>;
type Opts = Record<string, unknown>;

export const ROWS: Row[] = ['skin', 'hs', 'color', 'scarf', 'glasses', 'beard', 'ex', 'top', 'bottom', 'layer', 'layerColor', 'hat', 'hatColor', 'ears', 'necklace', 'prop', 'pose'];
const ids = (list: [string, string][]) => list.map((x) => x[0]);
// Rows that are a place in a list, and how long the list is.
const SIZE: Partial<Record<Row, number>> = {
	skin: SKINS.length,
	color: HAIR_COLORS.length,
	scarf: SCARVES.length,
	glasses: 2,
	top: CLOTHES.length,
	bottom: CLOTHES.length,
	layerColor: CLOTHES.length,
	hatColor: CLOTHES.length,
	necklace: 2,
};
// Rows that are one of a list of names.
const NAMES: Partial<Record<Row, string[]>> = {
	hs: ids(HAIRS),
	beard: ids(BEARDS),
	ex: ids(EXPRESSIONS),
	layer: ids(LAYERS),
	hat: ids(HATS),
	ears: ids(EARRINGS),
	prop: ids(PROPS),
	pose: ids(POSES),
};

export const STARTER_BY = new Map<string, Starter>(STARTERS.map((s) => [s.id, s]));

// A look from anywhere, checked choice by choice. Anything that isn't one of
// the choices on offer is dropped, and the person is drawn without it.
export function clean(raw: unknown): Look {
	const out: Look = {};
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
	const l = raw as Record<string, unknown>;
	const own = (k: string) => Object.prototype.hasOwnProperty.call(l, k);
	const put = out as Record<string, unknown>;
	for (const k of ROWS) {
		if (!own(k)) continue;
		const v = l[k];
		const n = SIZE[k];
		if (n !== undefined) {
			if (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n) put[k] = v;
		} else if (typeof v === 'string' && NAMES[k]!.includes(v)) put[k] = v;
	}
	if (own('base') && typeof l.base === 'string' && STARTER_BY.has(l.base)) out.base = l.base;
	return out;
}

// Colors and the contrast rules, as in The Full Stack.
const rgbOf = (h: string) => {
	const n = parseInt(h.slice(1), 16);
	return [n >> 16, (n >> 8) & 255, n & 255];
};
const hexOf = (a: number[]) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const lumOf = (h: string) => {
	const c = rgbOf(h);
	return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000;
};
const farOf = (a: string, b: string) => {
	const x = rgbOf(a);
	const y = rgbOf(b);
	return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
const darker = (h: string, k: number) => hexOf(rgbOf(h).map((v) => v * k));
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
// A hair or beard color that would vanish against the skin is taken a few
// steps darker until it stands apart.
function apart(c: string, skin: string, min: number) {
	let out = c;
	for (let i = 0; i < 7 && farOf(out, skin) < min; i++) out = darker(out, 0.9);
	return out;
}
// Brows are thin, so they need to be clearly darker than the skin.
const browOn = (c: string, skin: string) => {
	const sl = lumOf(skin);
	return [c, darker(c, 0.62), '#2b1d16'].find((x) => sl - lumOf(x) >= 36) || '#2b1d16';
};
type Palette = readonly (readonly [string, string, ...(string | undefined)[]])[];
const nearest = (list: Palette, hex: unknown, dflt: number) => {
	if (!isHex(hex)) return dflt;
	let best = dflt;
	let d = Infinity;
	list.forEach(([, c], i) => {
		const x = farOf(c, hex);
		if (x < d) {
			d = x;
			best = i;
		}
	});
	return best;
};
const exact = (list: Palette, hex: unknown) => list.findIndex(([, c]) => typeof hex === 'string' && c.toLowerCase() === hex.toLowerCase());

// Mouths: The Full Stack's rule. On deep skin (brightness under 90) the
// builder draws the lips lighter than the skin, a way Black people have been
// caricatured, so in the finished drawing that color is swapped for a deeper
// one; nobody on deep skin is drawn laughing (they smile); and the open round
// mouths are never used on anyone. Everywhere else the lips are set from the
// skin. The mouth is always a deeper shade than the skin, never a lighter one.
const EX_OK = ['soft', 'smile', 'laugh', 'think', 'curious'];
export const isDeep = (skin: string) => lumOf(skin) < 90;
const LIB_DEEP_LIP = '#a8705e';
const deepLip = (skin: string) => (lumOf(skin) < 70 ? '#6a2a2a' : '#4f1f1e');
const mouthFix = (svg: string, skin: string) => (isDeep(skin) ? svg.split(`stroke="${LIB_DEEP_LIP}"`).join(`stroke="${deepLip(skin)}"`) : svg);
const lipFor = (skin: string) => {
	const l = lumOf(skin);
	return l < 120 ? '#5e2a26' : l < 145 ? '#6e3530' : l <= 170 ? '#8a4038' : '#7a3a34';
};

// Glasses frames are dark, except on the two deepest skin tones, where dark
// frames vanish and a gold wire frame is drawn instead.
const FRAME = '#2a2030';
const FRAME_DEEP = '#d6a84a';

// A person made from scratch has the body The Full Stack's six people share.
const BODY: Opts = { sh: 40, wa: 36, hp: 42, th: 106, leg: 146 };

// What else a hairstyle needs. The fade leaves out the builder's strand line,
// which sits too high on so short a cut (a hat name the builder doesn't know
// is its way to leave the lines out). The headscarf is tucked in at the neck.
const HAIR_EXTRA: Record<string, Opts> = { fade: { hat: 'none' }, hijab: { tuck: 1 } };

// Each pose as [left arm, right arm].
const POSE_ARMS: Record<string, [string, string]> = { wave: ['down', 'wave'], hips: ['hip', 'hip'], calm: ['front', 'front'], down: ['down', 'down'] };

// Which of a neighbor's options belong to which part. Changing a part drops
// the neighbor's options for that part and puts the maker's in. Anything not
// listed here is the neighbor's outfit, which goes as a whole when the person
// picks new clothes. BODY_KEYS are never changed: build, shoes, a wheelchair,
// a cane, a pregnancy, a prosthetic leg.
const HAIR_KEYS = ['hs', 'hair', 'hairD', 'L1', 'L2', 'bangs', 'topknot', 'tie2', 'band', 'band2', 'clip', 'sweep', 'partLine', 'braid', 'braid2', 'tail', 'ftail', 'ftailW', 'tuck', 'capCut'];
const GLASS_KEYS = ['glasses', 'rect', 'rectS', 'gw', 'oval', 'shades'];
const BEARD_KEYS = ['beard', 'beardLen', 'beardTop', 'stache', 'stache2', 'goatee', 'mouthDy'];
const FACE_KEYS = ['ex', 'lip', 'brow'];
const HAT_KEYS = ['hat', 'hatc'];
const EAR_KEYS = ['earring', 'stud', 'hoopR'];
const NECK_KEYS = ['necklace', 'neckIn', 'pearls'];
const ARM_KEYS = ['la', 'ra', 'propL', 'propR', 'gripX', 'gripY', 'gripRot', 'bagK', 'angR', 'lapboard'];
const BODY_KEYS = ['skin', 'sh', 'wa', 'hp', 'th', 'leg', 'al', 'aw', 'hk', 'hr', 'ss', 'lo', 'head', 'stance', 'chair', 'cane', 'whitecane', 'prosthetic', 'belly', 'bellyT', 'shoe', 'sole', 'boot', 'flat', 'ears', 'bw', 'lowBrow', 'jaw', 'tattoo', 'tattooB'];
const NOT_OUTFIT = new Set([...HAIR_KEYS, ...GLASS_KEYS, ...BEARD_KEYS, ...FACE_KEYS, ...HAT_KEYS, ...EAR_KEYS, ...NECK_KEYS, ...ARM_KEYS, ...BODY_KEYS]);
const drop = (o: Opts, keys: string[]) => keys.forEach((k) => delete o[k]);

// The pose a neighbor stands in, in the maker's terms.
function poseOf(so: Opts) {
	const arms = [so.la, so.ra];
	if (arms.includes('wave')) return 'wave';
	if (arms.includes('hip')) return 'hips';
	if (arms.includes('front')) return 'calm';
	return 'down';
}

// The choices a look stands for, as the maker shows them: the person's own
// changes over the neighbor's (or the default's). For a neighbor, a part the
// maker has no choice for reads as '' or -1, so nothing is shown as picked.
export type Choices = Required<Omit<Look, 'v' | 'base'>>;
export function choicesOf(look: Look): Choices {
	const st = look.base ? STARTER_BY.get(look.base) : undefined;
	if (!st) return { ...DEFAULT_LOOK, ...stripBase(look) };
	const so = st.options;
	const scarf = so.hs === 'hijab';
	const hs = typeof so.hs === 'string' ? (ids(HAIRS).includes(so.hs) ? so.hs : '') : 'none';
	const hat = typeof so.hat === 'string' ? (ids(HATS).includes(so.hat) ? so.hat : '') : 'none';
	const from: Choices = {
		skin: exact(SKINS, so.skin),
		hs,
		color: scarf ? DEFAULT_LOOK.color : exact(HAIR_COLORS, so.hair),
		scarf: scarf ? exact(SCARVES, so.hair) : DEFAULT_LOOK.scarf,
		glasses: so.glasses || so.rect || so.oval || so.shades ? 1 : 0,
		beard: so.beard ? 'full' : so.stache ? '' : 'none',
		ex: typeof so.ex === 'string' && EX_OK.includes(so.ex) ? so.ex : 'soft',
		top: exact(CLOTHES, so.top),
		bottom: exact(CLOTHES, so.pants),
		layer: '',
		layerColor: -1,
		hat,
		hatColor: exact(CLOTHES, so.hatc),
		ears: so.earring ? 'hoops' : so.stud ? 'studs' : 'none',
		necklace: so.necklace || so.pearls ? 1 : 0,
		prop: so.propL || so.propR ? '' : 'none',
		pose: poseOf(so),
	};
	return { ...from, ...stripBase(look) };
}
const stripBase = (look: Look) => {
	const o: Look = { ...look };
	delete o.base;
	delete o.v;
	return o;
};

// Keeps only the choices that differ from where the look started (the
// neighbor or the default), so a saved look is small and a neighbor's own
// parts stay theirs.
export function tidy(look: Look): Look {
	const L = clean(look);
	const from = L.base ? choicesOf({ base: L.base }) : (DEFAULT_LOOK as Choices);
	const out: Look = { v: 1 };
	if (L.base) out.base = L.base;
	for (const k of ROWS) if (L[k] !== undefined && L[k] !== from[k]) (out as Record<string, unknown>)[k] = L[k];
	return out;
}

// Everything the builder is given for one look.
export function optionsFor(look: Look): { o: Opts; scale: number } {
	const st = look.base ? STARTER_BY.get(look.base) : undefined;
	const scratch = !st;
	const R: Look = st ? look : { ...DEFAULT_LOOK, ...look };
	const so: Opts = st ? st.options : {};
	const o: Opts = st ? { ...st.options } : { ...BODY };
	const has = (k: Row) => R[k] !== undefined;

	// Skin. Bare arms are drawn as sleeves in the skin color, so they follow it.
	if (has('skin')) {
		const old = o.skin;
		o.skin = SKINS[R.skin!][1];
		if (o.sleeve !== undefined && o.sleeve === old) o.sleeve = o.skin;
	}
	const skin = o.skin as string;
	const deep = isDeep(skin);

	// Hair. hairCol is the hair's own color, which a headscarf covers.
	const hatBefore: Opts = {};
	HAT_KEYS.forEach((k) => k in o && (hatBefore[k] = o[k]));
	const hs = has('hs') ? R.hs! : typeof o.hs === 'string' ? o.hs : 'none';
	const scarf = hs === 'hijab';
	const wasScarf = so.hs === 'hijab';
	const hairCol: string | undefined = has('color') ? HAIR_COLORS[R.color!][1] : !wasScarf && isHex(so.hair) ? so.hair : wasScarf || scratch ? HAIR_COLORS[DEFAULT_LOOK.color][1] : undefined;
	if (has('hs')) {
		drop(o, HAIR_KEYS);
		if (hs !== 'none') o.hs = hs;
		Object.assign(o, HAIR_EXTRA[hs] ?? {});
		if (hatBefore.hat) Object.assign(o, hatBefore);
	}
	if (scarf) {
		o.hair = has('scarf') || scratch || !wasScarf ? SCARVES[R.scarf ?? DEFAULT_LOOK.scarf][1] : so.hair;
		if (has('scarf')) delete o.hairD;
	} else {
		if (hairCol) o.hair = hairCol;
		else delete o.hair;
		if (has('color')) delete o.hairD;
	}

	const faceTouched = scratch || (['skin', 'hs', 'color', 'scarf', 'glasses', 'beard', 'ex'] as Row[]).some(has);
	const toned = scratch || has('skin') || has('color') || has('hs');
	if (faceTouched) {
		if (!scarf && toned && isHex(o.hair)) o.hair = apart(o.hair, skin, 34);
		// Brows: darker than the skin. On deep skin the builder's own near-black brow is used.
		if (deep) delete o.brow;
		else {
			// Under a headscarf the brows follow the hair color, never the scarf.
			const own = has('color')
				? HAIR_COLORS[R.color!][2] || (scarf ? HAIR_COLORS[R.color!][1] : (o.hair as string))
				: isHex(so.brow) && !toned
					? so.brow
					: isHex(o.hair) && !scarf
						? o.hair
						: isHex(so.brow)
							? so.brow
							: hairCol || '#2b1d16';
			o.brow = browOn(own, skin);
		}
		// Glasses.
		if (has('glasses')) {
			drop(o, GLASS_KEYS);
			if (R.glasses) o.glasses = deep ? FRAME_DEEP : FRAME;
		} else if (has('skin')) {
			for (const k of ['glasses', 'rect', 'oval']) if (isHex(o[k])) o[k] = deep ? FRAME_DEEP : FRAME;
		}
		// Beard: a full beard or none. A mustache alone sits on the mouth and
		// can read as large bright lips, so it is never drawn without a beard.
		const beardCol = has('color') || scratch || !isHex(so.beard) ? (isHex(o.hair) && !scarf ? o.hair : hairCol || '#2b1d16') : so.beard;
		if (has('beard')) {
			drop(o, BEARD_KEYS);
			if (R.beard === 'full') o.beard = apart(beardCol, skin, 44);
		} else if (o.beard && toned) o.beard = apart(beardCol, skin, 44);
		if (!o.beard) drop(o, BEARD_KEYS);
		else if (o.stache) o.stache = o.beard;
		if (has('ex')) o.ex = R.ex;
		o.ex = typeof o.ex === 'string' && EX_OK.includes(o.ex) ? o.ex : 'soft';
		if (deep && o.ex === 'laugh') o.ex = 'smile';
		if (deep) delete o.lip;
		else o.lip = lipFor(skin);
	} else {
		// A neighbor's face as drawn, with the mouth rule.
		if (typeof o.ex === 'string' && !EX_OK.includes(o.ex)) o.ex = 'soft';
		if (deep && o.ex === 'laugh') o.ex = 'smile';
	}
	delete o.deep;

	// Clothes: the neighbor's whole outfit, or the maker's top, pants and layer.
	if (scratch || (['top', 'bottom', 'layer', 'layerColor'] as Row[]).some(has)) {
		if (st) for (const k of Object.keys(o)) if (!NOT_OUTFIT.has(k)) delete o[k];
		const top = R.top ?? nearest(CLOTHES, so.top, DEFAULT_LOOK.top);
		const bottom = R.bottom ?? nearest(CLOTHES, so.pants, DEFAULT_LOOK.bottom);
		const layer = R.layer ?? 'none';
		const lc = CLOTHES[R.layerColor ?? DEFAULT_LOOK.layerColor][1];
		o.top = CLOTHES[top][1];
		o.pants = CLOTHES[bottom][1];
		if (layer === 'coat') o.coat = lc;
		if (layer === 'vest') o.vest = lc;
		if (layer === 'overalls') {
			o.overalls = lc;
			o.pants = lc;
		}
		if (layer === 'hoodie') {
			o.hoodie = 1;
			o.top = lc;
		}
	}

	// Hat. Picking only a color recolors the neighbor's own hat.
	if (has('hat')) {
		if (st || R.hat !== 'none') drop(o, HAT_KEYS);
		if (R.hat !== 'none') {
			o.hat = R.hat;
			o.hatc = CLOTHES[R.hatColor ?? DEFAULT_LOOK.hatColor][1];
		}
	} else if (has('hatColor') && typeof o.hat === 'string' && o.hat !== 'none') o.hatc = CLOTHES[R.hatColor!][1];
	if (hs === 'fade' && !o.hat) o.hat = 'none';

	// Earrings.
	if (has('ears')) {
		drop(o, EAR_KEYS);
		if (R.ears === 'hoops') o.earring = 1;
		if (R.ears === 'studs') o.stud = 2;
	}

	// A necklace takes whichever metal stands furthest from what it sits on,
	// since a gold chain vanishes on a gold top.
	if (has('necklace')) {
		drop(o, NECK_KEYS);
		if (R.necklace) {
			const under = isHex(o.top) ? o.top : CLOTHES[DEFAULT_LOOK.top][1];
			o.necklace = ['#e9b44c', '#c9ccd3', '#2a2030'].sort((a, b) => farOf(b, under) - farOf(a, under))[0];
		}
	}

	// With the headscarf there are no hats, earrings or facial hair.
	if (scarf) {
		drop(o, BEARD_KEYS);
		drop(o, EAR_KEYS);
		drop(o, HAT_KEYS);
	}
	// A hat sinks into an afro, and studs vanish under it (seen on the
	// contact sheets), so with an afro neither is drawn.
	if (hs === 'afro') {
		if (has('hat') || has('hs')) drop(o, HAT_KEYS);
		if (o.stud) delete o.stud;
	}

	// Pose, and what's in hand. Holding needs something to hold: an empty hand
	// in the holding pose reads as a fist, so picking a thing is what makes
	// the left hand hold it.
	if (scratch || has('pose') || has('prop')) {
		drop(o, ARM_KEYS);
		const pose = R.pose ?? poseOf(so);
		[o.la, o.ra] = POSE_ARMS[pose] ?? POSE_ARMS.down;
		const prop = R.prop ?? 'none';
		if (prop !== 'none') {
			o.propL = prop;
			o.la = 'hold';
			if (pose === 'calm') o.ra = 'down';
		}
	}
	return { o, scale: st?.scale ?? 1 };
}

// Loading the builder. It is loaded once, after the page is up, and a page
// that draws people keeps working without it (people show as an initial).
let draw: Draw | null = null;
let loading: Promise<boolean> | null = null;
export function loadBuilder(): Promise<boolean> {
	loading ??= import('../upstream/builder')
		.then((m) => {
			draw = m.makeBuilder();
			return true;
		})
		.catch((e) => {
			console.error(e);
			return false;
		});
	return loading;
}

// Crops. The full figure leaves room for the tallest neighbor in a hat; the
// bust and head are found from where the head sits, so a neighbor in a
// wheelchair or a child is framed the same as anyone. Tall hair and hats get a
// little more room on top, and the sun hat's wide brim gets its own crop.
export type Crop = 'full' | 'bust' | 'head';
const FULL = [-118, -404, 236, 424];
const TALL_HAIR = ['afro', 'bun', 'curly', 'hitop', 'pigtails2', 'twistbob'];
function boxOf(crop: Crop, o: Opts, k: number) {
	if (crop === 'full') return FULL;
	const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
	const hy = -((o.chair || o.sit ? 96 : num(o.leg, 150)) + num(o.th, 108) + 8 + 40 * num(o.hk, 1));
	const hat = typeof o.hat === 'string' && o.hat !== 'none' ? o.hat : '';
	const tall = Boolean(hat) || TALL_HAIR.includes(String(o.hs)) || Boolean(o.topknot);
	let b: number[];
	if (hat === 'sun') b = crop === 'bust' ? [-92, hy - 92, 184] : [-90, hy - 100, 180];
	else if (crop === 'bust') b = tall ? [-80, hy - 84, 160] : [-74, hy - 66, 148];
	else b = tall ? [-74, hy - 92, 148] : [-68, hy - 76, 136];
	return [b[0] * k, b[1] * k, b[2] * k, b[2] * k];
}

// Drawn people, kept by look so each one is drawn once per page. The
// builder numbers the clip shapes it makes, and a copy of a drawing gets new
// numbers so two copies on one page never share them.
const drawn = new Map<string, { inner: string; o: Opts; k: number }>();
let copies = 0;
function drawOnce(look: Look) {
	const key = JSON.stringify(look);
	let d = drawn.get(key);
	if (!d) {
		const { o, scale } = optionsFor(look);
		let inner = mouthFix(draw!(o), o.skin as string);
		if (scale !== 1) inner = `<g transform="scale(${scale})">${inner}</g>`;
		d = { inner, o, k: scale };
		drawn.set(key, d);
		return d;
	}
	const n = ++copies;
	return { ...d, inner: d.inner.replace(/(id="|url\(#|href="#)(d\d+)/g, `$1$2x${n}`) };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// One person as SVG markup, or null if the builder isn't loaded or fails.
// label: what a screen reader hears; without one the drawing is hidden from them.
export function personSVG(raw: unknown, opts: { crop?: Crop; label?: string; cls?: string } = {}): string | null {
	if (!draw) return null;
	const look = clean(raw);
	const crop = opts.crop ?? 'full';
	try {
		const d = drawOnce(look);
		const box = boxOf(crop, d.o, d.k).map((n) => Math.round(n * 10) / 10).join(' ');
		const a11y = opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true"';
		return `<svg class="person${opts.cls ? ` ${esc(opts.cls)}` : ''}" viewBox="${box}" ${a11y} focusable="false">${d.inner}</svg>`;
	} catch (e) {
		console.error(e);
		return null;
	}
}

// A place on the page for a person. It shows the initial until the builder
// has drawn them, and stays that way if the builder can't load.
const looks = new WeakMap<HTMLElement, unknown>();
export function personSlot(look: unknown, opts: { crop: Crop; initial: string; label?: string; cls?: string }) {
	const el = document.createElement('span');
	el.className = `sq-person sq-${opts.crop}${opts.cls ? ` ${opts.cls}` : ''}`;
	el.dataset.sqPerson = opts.crop;
	el.dataset.initial = (opts.initial.trim()[0] || '?').toUpperCase();
	if (opts.label) {
		el.setAttribute('role', 'img');
		el.setAttribute('aria-label', opts.label);
		el.dataset.label = opts.label;
	} else el.setAttribute('aria-hidden', 'true');
	looks.set(el, look);
	return el;
}
export function setSlotLook(el: HTMLElement, look: unknown, label?: string) {
	looks.set(el, look);
	if (label !== undefined) {
		el.dataset.label = label;
		el.setAttribute('aria-label', label);
	}
	if (el.dataset.painted !== undefined) paintOne(el);
}

function paintOne(el: HTMLElement) {
	const svg = personSVG(looks.get(el), { crop: el.dataset.sqPerson as Crop });
	if (!svg) return;
	el.innerHTML = svg;
	el.dataset.painted = '';
}

// Draws every person slot inside root as it comes into view.
export function paintPeople(root: ParentNode) {
	const slots = [...root.querySelectorAll<HTMLElement>('[data-sq-person]:not([data-painted])')];
	if (!slots.length) return;
	void loadBuilder().then((ok) => {
		if (!ok) return;
		if (!('IntersectionObserver' in window)) return slots.forEach(paintOne);
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					io.unobserve(e.target);
					paintOne(e.target as HTMLElement);
				}
			},
			{ rootMargin: '200px' },
		);
		slots.forEach((s) => (s.isConnected ? io.observe(s) : paintOne(s)));
	});
}

// A few words about a look, for screen readers: "wavy brown hair, a rose
// top, waving". Parts that aren't one of the maker's choices are left out.
export function describe(look: Look) {
	const c = choicesOf(clean(look));
	const name = (list: [string | number, string][], v: unknown) => list.find((x) => x[0] === v)?.[1].toLowerCase() ?? '';
	const parts: string[] = [];
	const hair = name(HAIRS, c.hs);
	if (c.hs === 'hijab') parts.push(`a ${SCARVES[c.scarf]?.[0].toLowerCase() ?? ''} headscarf`.replace('  ', ' '));
	else if (c.hs === 'none') parts.push('no hair');
	else if (hair) parts.push(`${hair} ${HAIR_COLORS[c.color]?.[0].toLowerCase() ?? ''} hair`.replace(/\s+/g, ' ').trim());
	if (c.glasses) parts.push('glasses');
	if (c.beard === 'full') parts.push('a beard');
	if (c.top >= 0) parts.push(`a ${CLOTHES[c.top][0].toLowerCase()} top`);
	const pose = name(POSES, c.pose);
	if (pose) parts.push(pose);
	return parts.join(', ');
}
