// Side Quests avatar prototype, written for the mockup on Dec 6 2026.
// It draws a person from a "look" with Meredith's Upstream builder (C2, passed
// in as window.__draw) and applies every face rule The Full Stack applies
// (src/fullstack/template.html, "the taker's look" and "mouths"). It is a
// reference for the build session, not production code.
window.SQ = (function () {
	const draw = window.__draw;
	const BODY = { sh: 40, wa: 36, hp: 42, th: 106, leg: 146 };

	// Palettes. The first four are The Full Stack's, unchanged, so a look made
	// there means the same thing here.
	const SKINS = ['#f2d3b8', '#e0b08a', '#d9a37a', '#c98d62', '#b97a4e', '#8a5a3c', '#6b4630', '#4e3222'];
	const HCOLS = [['Black', '#1c1517'], ['Dark brown', '#3a2417'], ['Brown', '#6b3a22'], ['Auburn', '#8e3a1e', '#6a2a15'], ['Red', '#b9502b', '#7d3319'], ['Blonde', '#e8c55a', '#8a6a34'], ['Gray', '#8a8794'], ['White', '#d8d6d2', '#8a8794'], ['Cherry', '#8a1226', '#3d1a18']];
	const HCOL_SHOW = [0, 1, 2, 3, 8, 4, 5, 6, 7];
	const SCARVES = [['Black', '#26232a'], ['Navy', '#2f3a5f'], ['Teal', '#2f8f8a'], ['Plum', '#7a4f7e'], ['Rose', '#c44569'], ['Gold', '#e9b44c'], ['Gray', '#8a8794'], ['Cream', '#ead9b8']];
	const HAIRS = [['fade', 'Fade', 1, { hat: 'none' }], ['short2', 'Short', 1], ['part', 'Side part', 1], ['recede', 'Receding', 1], ['sides', 'Bald on top', 1], ['none', 'No hair', 1],
		['curls', 'Short curls', 1], ['twists', 'Twists', 1], ['afro', 'Afro', 1], ['locs', 'Locs', 1], ['bob', 'Bob', 1], ['wavy', 'Shoulder length', 1], ['long', 'Long', 1],
		['pony', 'Ponytail', 1], ['bun', 'Bun', 1], ['curly', 'Curly', 1], ['hijab', 'Headscarf', 0, { tuck: 1 }]];
	const HAIR_BY = {};
	HAIRS.forEach((h) => (HAIR_BY[h[0]] = h));
	const FRAME = '#2a2030', FRAME_DEEP = '#d6a84a';

	// New for Side Quests. Clothing colors are the ones the six Full Stack
	// people wear, plus two; the build session should take the real list from
	// the colors the neighbors wear in cast2.js.
	const CLOTH = [['Gold', '#e9b44c'], ['Denim', '#4a6fa5'], ['Teal', '#3fa79d'], ['Navy', '#2f3a5f'], ['Rose', '#c44569'], ['Plum', '#7a4f7e'],
		['Orange', '#e8792b'], ['Green', '#35938a'], ['Charcoal', '#4a4458'], ['Cream', '#f4f1ea'], ['Cherry', '#8a1226'], ['Olive', '#6b7a3a']];
	const LAYERS = [['none', 'None'], ['coat', 'Coat'], ['vest', 'Vest'], ['overalls', 'Overalls'], ['hoodie', 'Hoodie']];
	const HATS = [['none', 'None'], ['beanie', 'Beanie'], ['cap', 'Cap'], ['flatcap', 'Flat cap'], ['newsboy', 'Newsboy'], ['sun', 'Sun hat']];
	const EARS = [['none', 'None'], ['hoops', 'Hoops'], ['studs', 'Studs']];
	const PROPS = [['none', 'Nothing'], ['phone', 'Phone'], ['book', 'Book'], ['cup', 'Coffee'], ['notebook', 'Notebook'], ['tablet', 'Tablet']];
	// Holding is not a pose of its own: a hold with nothing in the hand reads as
	// a stray fist (seen on the contact sheet), so picking a prop is what makes
	// the left hand hold it, whatever the pose.
	const POSES = [['wave', 'Waving', 'down', 'wave'], ['hips', 'Hands on hips', 'hip', 'hip'], ['calm', 'Calm', 'front', 'front'], ['down', 'Arms down', 'down', 'down']];
	const EXES = [['smile', 'Smile'], ['soft', 'Soft'], ['laugh', 'Laugh'], ['think', 'Thinking'], ['curious', 'Curious']];
	const CROP = { full: '-110 -372 220 392', bust: '-74 -366 148 148', bustTall: '-80 -384 160 160', head: '-68 -376 136 136', headTall: '-74 -392 148 148' };

	const DEFAULT = { skin: 3, hs: 'short2', color: 1, scarf: 2, glasses: 0, beard: 'none', top: 0, bottom: 3, layer: 'none', layerColor: 1,
		hat: 'none', hatColor: 3, ears: 'none', necklace: 0, prop: 'none', pose: 'wave', ex: 'smile' };

	// Colour helpers and the two contrast rules, as in The Full Stack.
	const rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
	const hexOf = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
	const lumOf = (h) => { const c = rgbOf(h); return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000; };
	const farOf = (a, b) => { const x = rgbOf(a), y = rgbOf(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
	const darker = (h, k) => hexOf(rgbOf(h).map((v) => v * k));
	const apart = (c, skin, min) => { let out = c; for (let i = 0; i < 7 && farOf(out, skin) < min; i++) out = darker(out, 0.9); return out; };
	const browOn = (c, skin) => { const sl = lumOf(skin); return [c, darker(c, 0.62), '#2b1d16'].find((x) => sl - lumOf(x) >= 36) || '#2b1d16'; };

	// Mouths: The Full Stack's rule, word for word in behaviour. On deep skin
	// nobody is drawn laughing, and the mouth is always a deeper shade, never a
	// lighter one. Open round mouths are never used.
	const EX_OK = ['soft', 'smile', 'laugh', 'think', 'curious'];
	const isDeep = (skin) => lumOf(skin) < 90;
	const LIB_DEEP_LIP = '#a8705e';
	const deepLip = (skin) => (lumOf(skin) < 70 ? '#6a2a2a' : '#4f1f1e');
	const mouthFix = (svg, skin) => (isDeep(skin) ? svg.split('stroke="' + LIB_DEEP_LIP + '"').join('stroke="' + deepLip(skin) + '"') : svg);
	const lipFor = (skin) => { const l = lumOf(skin); return l < 120 ? '#5e2a26' : l < 145 ? '#6e3530' : l <= 170 ? '#8a4038' : '#7a3a34'; };
	function faceRule(o) {
		const deep = isDeep(o.skin);
		o.ex = EX_OK.includes(o.ex) ? o.ex : 'soft';
		if (deep && o.ex === 'laugh') o.ex = 'smile';
		delete o.deep;
		if (deep) delete o.lip; else o.lip = lipFor(o.skin);
		return o;
	}

	// A look from anywhere (a phone, the database, a link) is read back with
	// care: anything that is not one of the choices on offer falls back.
	const keys = (list) => list.map((x) => x[0]);
	function clean(l) {
		const o = Object.assign({}, DEFAULT);
		if (!l || typeof l !== 'object') return o;
		const idx = (k, n) => { if (Number.isInteger(l[k]) && l[k] >= 0 && l[k] < n) o[k] = l[k]; };
		const one = (k, list) => { if (keys(list).includes(l[k])) o[k] = l[k]; };
		idx('skin', SKINS.length); idx('color', HCOLS.length); idx('scarf', SCARVES.length); idx('glasses', 2); idx('necklace', 2);
		idx('top', CLOTH.length); idx('bottom', CLOTH.length); idx('layerColor', CLOTH.length); idx('hatColor', CLOTH.length);
		one('hs', HAIRS); one('layer', LAYERS); one('hat', HATS); one('ears', EARS); one('prop', PROPS); one('pose', POSES); one('ex', EXES);
		if (['none', 'full'].includes(l.beard)) o.beard = l.beard;
		if (o.hs === 'hijab') { o.beard = 'none'; o.hat = 'none'; o.ears = 'none'; }
		return o;
	}

	// What the builder is given for a look.
	function opts(look) {
		const L = clean(look);
		const skin = SKINS[L.skin], deep = isDeep(skin), scarf = L.hs === 'hijab';
		const hair = apart(HCOLS[L.color][1], skin, 34);
		const pose = POSES.find((p) => p[0] === L.pose);
		const o = Object.assign({}, BODY, { skin, top: CLOTH[L.top][1], pants: CLOTH[L.bottom][1], ex: L.ex, la: pose[2], ra: pose[3] });
		const h = HAIR_BY[L.hs];
		o.hs = L.hs === 'none' ? undefined : L.hs;
		Object.assign(o, h[3] || {});
		o.hair = scarf ? SCARVES[L.scarf][1] : hair;
		if (!deep) o.brow = browOn(HCOLS[L.color][2] || hair, skin);
		if (L.glasses) o.glasses = deep ? FRAME_DEEP : FRAME;
		if (L.beard === 'full' && !scarf) o.beard = apart(hair, skin, 44);
		const lc = CLOTH[L.layerColor][1];
		if (L.layer === 'coat') o.coat = lc;
		if (L.layer === 'vest') o.vest = lc;
		if (L.layer === 'overalls') { o.overalls = lc; o.pants = lc; }
		if (L.layer === 'hoodie') { o.hoodie = 1; o.top = lc; }
		if (L.hat !== 'none' && !scarf) { o.hat = L.hat; o.hatc = CLOTH[L.hatColor][1]; }
		if (L.ears === 'hoops' && !scarf) o.earring = 1;
		if (L.ears === 'studs' && !scarf) o.stud = 2;
		// a gold chain vanishes on a gold top, so the chain takes whichever metal
		// stands furthest from what it sits on
		if (L.necklace) { const under = L.layer === 'hoodie' ? lc : CLOTH[L.top][1]; o.necklace = ['#e9b44c', '#c9ccd3', '#2a2030'].sort((a, b) => farOf(b, under) - farOf(a, under))[0]; }
		if (L.prop !== 'none') { o.propL = L.prop; o.la = 'hold'; if (L.pose === 'calm') o.ra = 'down'; }
		return faceRule(o);
	}

	const tall = (L) => ['afro', 'bun', 'curly'].includes(L.hs) || L.hat !== 'none';
	// One person as an SVG string. crop: full, bust or head. label: what a
	// screen reader hears; without one the drawing is hidden from them.
	function svg(look, o) {
		o = o || {};
		const L = clean(look);
		let crop = o.crop || 'full';
		if (crop === 'bust' && tall(L)) crop = 'bustTall';
		if (crop === 'head' && tall(L)) crop = 'headTall';
		let inner = '';
		try { const po = opts(L); inner = mouthFix(draw(po), po.skin); } catch (e) { console.error(e); }
		const a11y = o.label ? 'role="img" aria-label="' + String(o.label).replace(/[&<>"']/g, '') + '"' : 'aria-hidden="true"';
		return '<svg class="person' + (o.cls ? ' ' + o.cls : '') + '" viewBox="' + CROP[crop] + '" ' + a11y + ' focusable="false">' + inner + '</svg>';
	}

	return { SKINS, HCOLS, HCOL_SHOW, SCARVES, HAIRS, CLOTH, LAYERS, HATS, EARS, PROPS, POSES, EXES, DEFAULT, clean, opts, svg, isDeep };
})();
