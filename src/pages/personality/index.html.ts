// The Full Stack, a personality quiz at /personality.
//
// The quiz is one self-contained page that was tested as a single file, so
// this route puts that file together at build time and serves it as it is.
// It does not use the site's layout, header, footer or global stylesheet.
//
//   src/fullstack/template.html   the page: styles, markup and script
//   src/data/fullstack.json       every question, answer key and line of wording
//   src/fullstack/upstream-lib*.js  Meredith's character drawing library from the
//                                 Upstream channel, byte for byte. Never edit it here
//   src/consts.ts                 FULLSTACK_SYNC_URL and FULLSTACK_SYNC_KEY, and ROSEDLE_SYNC_URL
//                                 and ROSEDLE_SYNC_KEY for Side Quests profiles (the card switch)
//   scripts/fullstack-supabase.sql  the database setup
//
// To change wording, edit fullstack.json. The page reads it fresh on every build.
import type { APIRoute } from 'astro';
import { FULLSTACK_SYNC_KEY, FULLSTACK_SYNC_URL, ROSEDLE_SYNC_KEY, ROSEDLE_SYNC_URL } from '../../consts';
import rawData from '../../data/fullstack.json?raw';
import template from '../../fullstack/template.html?raw';
import lib1 from '../../fullstack/upstream-lib.js?raw';
import lib2 from '../../fullstack/upstream-lib2.js?raw';

const SITE = 'https://meredithmcgee.org';
const PATH = '/personality/';

// Put one value where its mark is. The mark must be there exactly once, and the
// value goes in untouched (no pattern handling, so a "$" in it stays a "$").
function place(html: string, mark: string, value: string): string {
	const parts = html.split(mark);
	if (parts.length !== 2) {
		throw new Error(`fullstack template must contain ${mark} exactly once (found ${parts.length - 1})`);
	}
	return parts[0] + value + parts[1];
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function build(): string {
	const raw = rawData.trim();
	const data = JSON.parse(raw); // fails the build if the file is not valid JSON
	const scored = (data.ORDER as string[]).filter((id) => !id.startsWith('R:'));
	if (scored.length !== 49) {
		throw new Error(`fullstack.json ORDER holds ${scored.length} items, expected 49`);
	}

	// Saving is on only when both values are set, and only with values that are
	// safe to sit inside a quoted string in the page's script.
	const url = FULLSTACK_SYNC_URL.trim().replace(/\/+$/, '');
	const key = FULLSTACK_SYNC_KEY.trim();
	const syncOn = url !== '' && key !== '';
	if (syncOn && !/^https:\/\/[a-z0-9.-]+$/.test(url)) {
		throw new Error('FULLSTACK_SYNC_URL should look like https://abcdefgh.supabase.co');
	}
	if (syncOn && !/^[A-Za-z0-9._-]+$/.test(key)) {
		throw new Error('FULLSTACK_SYNC_KEY holds characters a publishable key never has');
	}
	if (/^sb_secret_/.test(key)) {
		throw new Error('FULLSTACK_SYNC_KEY is a secret key. Only the publishable key belongs here');
	}

	// Side Quests profiles live in the Rosedle project (src/scripts/rosedle-sync.ts). A test build can
	// point them at a stand-in through the same two variables Rosedle uses.
	const env = import.meta.env as Record<string, string | undefined>;
	const sqUrl = (env.PUBLIC_ROSEDLE_SYNC_URL || ROSEDLE_SYNC_URL).trim().replace(/\/+$/, '');
	const sqKey = (env.PUBLIC_ROSEDLE_SYNC_KEY || ROSEDLE_SYNC_KEY).trim();
	const sqOn = sqUrl !== '' && sqKey !== '';
	if (sqOn && !/^https?:\/\/[a-z0-9.:-]+$/.test(sqUrl)) {
		throw new Error('ROSEDLE_SYNC_URL should look like https://abcdefgh.supabase.co');
	}
	if (sqOn && (!/^[A-Za-z0-9._-]+$/.test(sqKey) || /^sb_secret_/.test(sqKey))) {
		throw new Error('ROSEDLE_SYNC_KEY should be the publishable key');
	}

	for (const lib of [lib1, lib2]) {
		const low = lib.toLowerCase();
		if (low.includes('</script') || low.includes('<!--')) {
			throw new Error('the drawing library holds text that would end the script block it is placed in');
		}
	}

	const title = String(data.UI.title);
	const lead = String(data.UI.lead);
	const head = [
		`<meta name="description" content="${attr(lead)}">`,
		// A family quiz, shared by link. It stays out of search results.
		'<meta name="robots" content="noindex">',
		'<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">',
		'<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">',
		'<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
		`<link rel="canonical" href="${SITE}${PATH}">`,
		'<meta property="og:type" content="website">',
		`<meta property="og:url" content="${SITE}${PATH}">`,
		`<meta property="og:title" content="${attr(title)}">`,
		`<meta property="og:description" content="${attr(lead)}">`,
		'<link rel="preload" href="/fonts/Fraunces-Variable.woff2" as="font" type="font/woff2" crossorigin>',
	].join('\n');

	// As it is on disk, apart from the escapes a script block needs.
	const safeData = raw.replace(/<\//g, '<\\/').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

	let html = template;
	html = place(html, '<!--HEAD-->', head);
	// The preview carried Fraunces inside the page. The site already hosts the same file.
	html = place(html, 'url(data:font/woff2;base64,/*FONT*/)', 'url(/fonts/Fraunces-Variable.woff2)');
	html = place(html, '/*SYNC_URL*/', syncOn ? url : '');
	html = place(html, '/*SYNC_KEY*/', syncOn ? key : '');
	html = place(html, '/*SQ_URL*/', sqOn ? sqUrl : '');
	html = place(html, '/*SQ_KEY*/', sqOn ? sqKey : '');
	html = place(html, '/*DATA*/', safeData);
	html = place(html, '/*LIB1*/', lib1);
	html = place(html, '/*LIB2*/', lib2);

	if (html.includes('\u2014') || html.includes('\u2013')) {
		throw new Error('a dash was found in the built quiz page');
	}
	return html;
}

export const GET: APIRoute = () =>
	new Response(build(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
