# Upstream starters

Avatar starters for Side Quests, copied from Meredith's Upstream
Neighborhood folder on December 6, 2026.

## What is here

`starters.ts` holds the merged option set for each chosen starter
(the base look from `cast.js` plus the locked overrides from
`cast2.js`). The `scale` field is the height tier (`_k`). Groups
match the Upstream cast groups.

Thirty-eight of the forty neighbors are included, plus Meredith
herself as the host. John and Hank are excluded (drawn from real
people). Meredith uses the `curtain` hairstyle added to the C2
builder for this purpose. The four School group teachers have empty
names because their current names are placeholders for Meredith to
rewrite.

## builder.ts

`builder.ts` loads the site's copies of the builder
(`src/fullstack/upstream-lib.js` and `upstream-lib2.js`, never edited)
for Side Quests and the Rosedle board, the same way The Full Stack
does. `src/scripts/avatar.ts` is the only thing that uses it.

## Rules

- These are reference copies. The originals live in the Upstream
  Neighborhood folder outside this repository.
- Never edit the option sets here. If the originals change, copy
  the new version.
- Never commit `cast.js`, `cast2.js`, `WORLD.md` or `START-HERE.md`
  from the Upstream folder. This repository is public.
- The builder files (`src/fullstack/upstream-lib.js` and
  `upstream-lib2.js`) are the site's copies of the same builder the
  cast was drawn with. They matched byte for byte on GitHub as of
  this date.

## How starters.ts was made

A Node script merged each starter's base options (from `cast.js`)
with the locked overrides (from `cast2.js`) using the same logic
the cast's own `O2` function uses: `{...c.o, ...(OV[c.id] || {})}`.
The `_k` scale and `_locked` date were pulled out as metadata; the
rest became the `options` object. The script then wrote the result
as a TypeScript file.

To regenerate after the cast changes:

1. Read `cast.js` and `cast2.js` from the Upstream Neighborhood
   folder.
2. For each starter, merge `c.o` with `OV[c.id]`, remove `_k`,
   `_locked` and `_height`, and store `_k` as `scale` (default 1).
3. Exclude `john` and `hank`.
4. Verify every starter draws identically: load the site's builder
   (`upstream-lib.js` and `upstream-lib2.js`), call `C2` with the
   merged options from both sources, and compare the SVG output
   after normalizing the builder's auto-incrementing clipPath IDs.
5. The generation and verification scripts are in the session
   scratchpad (`gen-starters.mjs`, `verify-starters.mjs`) and can
   be saved to `scripts/` if this needs to run again.
