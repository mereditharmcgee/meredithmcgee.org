// The avatar maker's choices for Side Quests: every list and palette a
// person is made from, with the names people see or hear. The names are
// placeholders for Meredith to change freely. What must not change is the
// order of anything already here, because a saved look stores a choice by its
// place in the list (skin 3 is the fourth tone). New choices only ever go on
// the end. The drawing rules for each choice are in src/scripts/avatar.ts.
//
// Skin, hair, hair color, headscarf color, glasses and beard mean exactly
// what they mean in The Full Stack (src/fullstack/template.html, "the
// taker's look"), with the same order, so a look can move between the two.

// [name read to screen readers, color]
export const SKINS: [string, string][] = [
	['Skin tone 1', '#f2d3b8'],
	['Skin tone 2', '#e0b08a'],
	['Skin tone 3', '#d9a37a'],
	['Skin tone 4', '#c98d62'],
	['Skin tone 5', '#b97a4e'],
	['Skin tone 6', '#8a5a3c'],
	['Skin tone 7', '#6b4630'],
	['Skin tone 8', '#4e3222'],
];

// [name, color, and a brow color where the hair itself is too light or too
// bright to read as a brow]. Cherry stays last so stored numbers never change,
// and is shown fifth, beside the other reds (HAIR_COLOR_ORDER).
export const HAIR_COLORS: [string, string, string?][] = [
	['Black', '#1c1517'],
	['Dark brown', '#3a2417'],
	['Brown', '#6b3a22'],
	['Auburn', '#8e3a1e', '#6a2a15'],
	['Red', '#b9502b', '#7d3319'],
	['Blonde', '#e8c55a', '#8a6a34'],
	['Gray', '#8a8794'],
	['White', '#d8d6d2', '#8a8794'],
	['Cherry', '#8a1226', '#3d1a18'],
];
export const HAIR_COLOR_ORDER = [0, 1, 2, 3, 8, 4, 5, 6, 7];

export const SCARVES: [string, string][] = [
	['Black', '#26232a'],
	['Navy', '#2f3a5f'],
	['Teal', '#2f8f8a'],
	['Plum', '#7a4f7e'],
	['Rose', '#c44569'],
	['Gold', '#e9b44c'],
	['Gray', '#8a8794'],
	['Cream', '#ead9b8'],
];

// [the builder's style name, the name people see]. 'hijab' is the headscarf.
export const HAIRS: [string, string][] = [
	['fade', 'Fade'],
	['short2', 'Short'],
	['part', 'Side part'],
	['recede', 'Receding'],
	['sides', 'Bald on top'],
	['none', 'No hair'],
	['curls', 'Short curls'],
	['twists', 'Twists'],
	['afro', 'Afro'],
	['locs', 'Locs'],
	['bob', 'Bob'],
	['wavy', 'Shoulder length'],
	['long', 'Long'],
	['pony', 'Ponytail'],
	['bun', 'Bun'],
	['curly', 'Curly'],
	['hijab', 'Headscarf'],
];

// Clothes, hats: colors the Upstream neighbors wear (src/upstream/starters.ts),
// so a person made here looks like they live in the neighborhood.
export const CLOTHES: [string, string][] = [
	['Navy', '#2f3a5f'],
	['Denim', '#4a6fa5'],
	['Blue', '#3d7ea6'],
	['Sky', '#8fb4de'],
	['Teal', '#2f8f8a'],
	['Seafoam', '#3fa79d'],
	['Green', '#4f9a5a'],
	['Sage', '#7fae8a'],
	['Gold', '#e9b44c'],
	['Orange', '#d9603b'],
	['Brick', '#a6492f'],
	['Rose', '#c44569'],
	['Pink', '#cf4480'],
	['Purple', '#56478c'],
	['Plum', '#6b4c6e'],
	['Cream', '#f1e6d0'],
	['Khaki', '#c9b48a'],
	['Brown', '#5b4a3a'],
	['Charcoal', '#4a4458'],
	['Black', '#2a2630'],
	['Gray', '#8a8794'],
];

export const BEARDS: [string, string][] = [
	['none', 'No beard'],
	['full', 'Beard'],
];
export const GLASSES: [number, string][] = [
	[0, 'No glasses'],
	[1, 'Glasses'],
];
export const EXPRESSIONS: [string, string][] = [
	['smile', 'Smile'],
	['soft', 'Soft'],
	['laugh', 'Laugh'],
	['think', 'Thinking'],
	['curious', 'Curious'],
];
export const LAYERS: [string, string][] = [
	['none', 'No layer'],
	['coat', 'Coat'],
	['vest', 'Vest'],
	['overalls', 'Overalls'],
	['hoodie', 'Hoodie'],
];
export const HATS: [string, string][] = [
	['none', 'No hat'],
	['beanie', 'Beanie'],
	['cap', 'Cap'],
	['flatcap', 'Flat cap'],
	['newsboy', 'Newsboy'],
	['sun', 'Sun hat'],
];
export const EARRINGS: [string, string][] = [
	['none', 'No earrings'],
	['hoops', 'Hoops'],
	['studs', 'Studs'],
];
export const NECKLACES: [number, string][] = [
	[0, 'No necklace'],
	[1, 'Necklace'],
];
export const PROPS: [string, string][] = [
	['none', 'Nothing'],
	['phone', 'Phone'],
	['book', 'Book'],
	['cup', 'Coffee'],
	['notebook', 'Notebook'],
	['tablet', 'Tablet'],
];
export const POSES: [string, string][] = [
	['wave', 'Waving'],
	['hips', 'Hands on hips'],
	['calm', 'Calm'],
	['down', 'Arms down'],
];

// A new person, before any choices, and the plain person drawn for anyone
// on the board who hasn't made one.
export const DEFAULT_LOOK = {
	skin: 3,
	hs: 'short2',
	color: 1,
	scarf: 2,
	glasses: 0,
	beard: 'none',
	ex: 'smile',
	top: 11,
	bottom: 0,
	layer: 'none',
	layerColor: 1,
	hat: 'none',
	hatColor: 0,
	ears: 'none',
	necklace: 0,
	prop: 'none',
	pose: 'wave',
};

// The maker's tabs and the headings inside them.
export const MAKER = {
	tabs: { start: 'Start', skin: 'Skin', hair: 'Hair', face: 'Face', clothes: 'Clothes', extras: 'Extras', pose: 'Pose' },
	tabsLabel: 'Parts of your person',
	headings: {
		start: 'Start from a neighbor',
		skin: 'Skin',
		hair: 'Hair',
		hairColor: 'Hair color',
		scarfColor: 'Headscarf color',
		glasses: 'Glasses',
		beard: 'Beard',
		expression: 'Expression',
		top: 'Top',
		bottom: 'Pants',
		layer: 'Outer layer',
		layerColor: 'Layer color',
		hat: 'Hat',
		hatColor: 'Hat color',
		ears: 'Earrings',
		necklace: 'Necklace',
		prop: 'Something to hold',
		pose: 'Pose',
	},
	startIntro: 'Pick someone from Upstream and make them yours. They stay just as they are. You get a copy to change.',
	scratch: 'Start from scratch',
	// Shown when this phone has a finished Full Stack. Skin, hair and face come over.
	fromFullStack: 'Start from my Full Stack look',
	// Shown when this phone has The Full Stack but hasn't opened it since profiles came in.
	fullStackNudge: 'Took The Full Stack on this phone? Open it once and your look can come here too.',
	fullStackNudgeLink: 'Open The Full Stack',
	scarfNote: 'With the headscarf there are no hats, earrings or beards.',
	keepNote: 'Your neighbor’s own outfit stays until you pick new clothes.',
	undo: 'Undo',
	save: 'Looks like me',
	saving: 'Saving',
	cancel: 'Cancel',
	leave: 'Leave without saving your person?',
	preview: 'Your person',
};
