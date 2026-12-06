// Meredith's Upstream character builder, for pages that draw people outside
// The Full Stack. The two library files are the same byte-for-byte copies The
// Full Stack uses (src/fullstack/upstream-lib.js and upstream-lib2.js), never
// edited. Like The Full Stack, both are wrapped in one function so their names
// stay out of the page, and only C2 comes back.
//
// src/scripts/avatar.ts loads this file on its own, after the page is up, so
// its 160 KB never holds anything else back.
import lib1 from '../fullstack/upstream-lib.js?raw';
import lib2 from '../fullstack/upstream-lib2.js?raw';

export type Draw = (options: Record<string, unknown>) => string;

export function makeBuilder(): Draw {
	return new Function(`${lib1}\n${lib2}\nreturn C2;`)() as Draw;
}
