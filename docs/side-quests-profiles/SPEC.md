# Side Quests profiles: spec

Draft for Meredith's review, December 6, 2026. The mockup is `mockup.html` in this folder (open it in a browser; the avatar maker on screen 3 works). How to run the build session is in `HANDOFF.md`. All new wording in this spec and in the mockup is a placeholder for Meredith to rewrite.

## 1. What this is

One profile per person across Side Quests: a first name, a person drawn with Meredith's Upstream character builder, and whatever they choose to add, like their Rosedle numbers and their Full Stack card. You make your person once and it shows up everywhere: at the top of Side Quests, on the Rosedle family board, on your Full Stack card.

It is built by growing two things that already exist, not by replacing them. Rosedle's family board already has a profile in all but name (a name, a private code and a public id that follow you across phones), and The Full Stack already has a small look-maker on the Upstream builder with careful rules for faces. The profile is the Rosedle player record with a look added, and the avatar maker is The Full Stack's look-maker with more options.

## 2. Goals and limits

Goals:

- Everyone already on the Rosedle family board keeps their code, streak, stats, history and trophies. Nobody starts over, and nothing they have now breaks.
- One code opens your profile on any phone or computer, and in the home-screen app.
- The avatar maker is fun, quick, and draws every person well, on every skin tone, by the same rules The Full Stack uses.
- People can start from one of Meredith's Upstream neighbors and make it their own, without the neighbor ever changing.
- The Full Stack card shows on a profile only when its owner turns that on. Answers are never part of a profile.

Not in this update:

- Passwords, emails or sign-in with another service. The code stays the key.
- Comments, messages, friend lists or anything social beyond what the family board already shows.
- Search engines. Side Quests stays out of search results and the sitemap, like now.
- Any change to how Rosedle plays, to its daily words, or to The Full Stack's questions and scoring.
- Any change to an Upstream original. The site only ever holds copies.

## 3. What exists today

Read these before building. Everything below is on `main` as of December 6, 2026.

### 3.1 Rosedle players are already profiles

- `scripts/rosedle-supabase.sql` sets up two tables. `rosedle_players` holds `code` (the private key, like `K7Q-M2X`), `name` (1 to 24 characters), `stats`, `game`, `pid` (a public uuid) and timestamps. `rosedle_results` keeps one line per player per finished day. Both tables are locked: the page can only call security definer functions (`rosedle_join`, `rosedle_get`, `rosedle_save`, `rosedle_board`, `rosedle_history`), and nothing it can read shows a code or a guessed word. The script is safe to run again and keeps every row.
- `src/scripts/rosedle-sync.ts` makes the calls. It reads `PUBLIC_ROSEDLE_SYNC_URL` and `PUBLIC_ROSEDLE_SYNC_KEY` from the environment first, which is how tests point it at a local stand-in.
- `src/scripts/rosedle.ts` keeps the player's code in `localStorage` under `rosedle-sync-2`. The other Rosedle keys are `rosedle-game-2`, `rosedle-stats-2`, `rosedle-practice-2`, `rosedle-log-2` and `rosedle-app-2`. Never rename or reshape any of them.
- `src/scripts/rosedle-board.ts` draws the family board: Today, Week, Month, All time and Words, the podium, records, player cards, badges and trophies.
- The board is visible to anyone who opens /rosedle. A code is private: anyone who has it can play as that person.

### 3.2 The Full Stack's look-maker

In `src/fullstack/template.html`, in "THE PEOPLE" and "the taker's look":

- Six people, one per work type, each a set of builder options Meredith approved (`PEOPLE`).
- A look holds only what the taker changed, as indexes into fixed palettes: `skin` (8 tones), `hs` (17 hairstyles), `color` (9 hair colors), `scarf` (8 headscarf colors), `glasses` (0 or 1), `beard` (`none` or `full`), plus `base`, the person it was made on. `cleanLook` drops anything that isn't a real choice.
- The look is saved on the phone and rides in a shared card's link. The quiz promises takers "Your look stays on this phone unless you share your card." Keep that promise true: a look only goes to a profile when its owner chooses.
- The face rules in "mouths", `apart`, `browOn` and the frame colors (section 5.3) were worked out with care. They apply to every person this update draws.
- Answers save to Supabase separately (`scripts/fullstack-supabase.sql`). A shared card link carries only the card's facts (name, the six bands, the look), checked piece by piece before anything is drawn.

### 3.3 The Upstream builder

`src/fullstack/upstream-lib.js` and `upstream-lib2.js` are Meredith's character builder from the Upstream channel, kept byte for byte and never edited here. `C2(options)` returns the inside of an SVG as a string, feet at y=0, x centered. The Full Stack wraps both files in one function so their names stay out of the page, and calls only `C2`.

The full cast (about 40 locked neighbors) is not in this repository. It lives in Meredith's Upstream Neighborhood folder on her computer, in `builder/cast2.js` and `builder/sheets.js`, with `WORLD.md` and `START-HERE.md` describing who everyone is and the lock rules.

### 3.4 Side Quests

`/play` (`src/pages/play.astro`, wording in `src/data/play.ts`, pictures in `src/styles/play.css`) lists Rosedle and The Full Stack. It is unlisted, `noindex`, and left out of the sitemap.

### 3.5 The Rosedle app

Rosedle installs to a home screen (`public/rosedle/manifest.webmanifest`, `public/rosedle/sw.js`, scope `/rosedle/`). On iPhone a home-screen app keeps its own storage, which is why the code matters.

## 4. The experience

Screen numbers match the mockup.

### 4.1 Side Quests home (screen 1)

Signed out: the page that's live now, plus a card to make a profile. Signed in: a greeting with your person (bust, waving) and your name, your Rosedle streak, a "Today in the family" row of heads showing who has played today's Rosedle (ringed if they have), and the two game cards speaking to you ("You solved No. 10 in 3", "Your card: The Driven Builder", or "Take the quiz"). Tapping your person opens your profile. The today row never shows words or guess patterns from today's game.

"Signed in" means this browser has a code: Side Quests reads Rosedle's saved code (`rosedle-sync-2`) as well as its own key, so a family member who already joined Rosedle is signed in on Side Quests the first time they open it.

### 4.2 Making a profile (screen 2)

Two doors on one screen. "Already on the Rosedle family board?" takes a code and signs in; the profile is their existing player, with everything attached. Otherwise: first name, then the avatar maker. Saving creates a player through the same join as Rosedle, so a new Side Quests person can play Rosedle later with the same code. The code warning uses Rosedle's own wording.

### 4.3 The avatar maker (screen 3)

See section 5. It opens on the person you have, or on a friendly default for a new profile. "Looks like me" saves. Undo steps back one change at a time. Leaving without saving asks once.

### 4.4 Profile page (screen 5)

Your person (full figure), name, "Playing Rosedle since No. N", the four Rosedle numbers (Played, Win %, Streak, Best), trophies and badges from the board, and your Full Stack card if you've turned it on. Your own profile adds a switch for the card, "Change my look" and "My code". Someone else's profile shows the same things without the controls and never shows their code.

Profiles open from your person on Side Quests, from a name or person on the Rosedle board, and by link (`/play/#p=<pid>` or similar; the build session chooses). A pid is not secret, since the board already lists them.

### 4.5 Rosedle family board (screen 6)

The board stays as it is, with people added: a full figure standing on each podium step (first place waving), and a head beside each name in the lists, records and player cards. People with no look yet get a plain default person, never a blank. Players who have made a profile but never played Rosedle don't appear on the board. Nothing about the board ever shows a word.

### 4.6 The Full Stack (screen 7)

When a signed-in person reaches the look step, the quiz offers their Side Quests look once ("Use my look" or "Not this time"). Using it copies the face and hair rows into the quiz's look; clothes and props stay with their work type, so a Builder still wears overalls. At the end, one switch adds the card to their profile, with a line that only the card goes there and never the answers. Turning the card on or off from the profile page does the same thing.

The quiz still works exactly as now for anyone without a profile.

### 4.7 Your code and this phone (screen 8)

Code box (with copy), Rosedle's code warning, how to bring everything to a new phone or the app, "Change my name", "Change my look", and "Sign out on this phone", which clears this browser's saved code and keeps everything on the server.

### 4.8 When things go wrong

- No connection: Side Quests shows your saved person and name from the phone, says it couldn't reach the family board, and tries again later. Rosedle keeps working as it does now.
- The builder fails to load or throws: people are replaced by their initial in a circle, and everything else works.
- Scripts off: Side Quests reads as it does today. Rosedle already needs scripts.
- A look that doesn't pass the checks (old, edited by hand, from a future version) is drawn as the default person rather than failing.

## 5. The avatar maker and the look

### 5.1 Tabs

| Tab | Choices | Notes |
| --- | --- | --- |
| Start | Upstream neighbors chosen as starters, plus "from scratch" | Section 6 |
| Skin | The Full Stack's 8 tones | Same order and indexes |
| Hair | The Full Stack's 17 styles, then hair color (9) or, with the headscarf, scarf color (8) | Shown as heads in your current look |
| Face | Glasses, beard, expression | No mustache-only option (5.3). On the deepest tones a laugh is drawn as a smile |
| Clothes | Top color, pants color, an outer layer (none, coat, vest, overalls, hoodie) and its color | Colors from the neighbors' wardrobe (below) |
| Extras | Hat and hat color, earrings (hoops, studs), necklace, something to hold (phone, book, coffee, notebook, tablet) | The headscarf hides hats, earrings and beard |
| Pose | Waving, hands on hips, calm, arms down | Picking something to hold makes the left hand hold it |

The mockup's choices were each drawn and checked by eye on the lightest and deepest skin tones on December 6. The build session repeats that for all eight tones (5.5). More of the builder can be offered later (it carries 43 hairstyles, braids, tote bags, aprons, a cat, a cane, a hearing aid, a wheelchair and much more) once each option passes the same check and Meredith says yes.

The clothing palette in the mockup is the six Full Stack people's colors plus a few. The real palette should come from the colors the Upstream neighbors actually wear in `cast2.js`, so a person made here looks like they live in the neighborhood.

### 5.2 The look format

A look is a small JSON object of choices, never of drawing instructions:

```json
{
  "v": 1,
  "base": "neighbor-id or omitted",
  "skin": 3, "hs": "wavy", "color": 2, "scarf": 2,
  "glasses": 0, "beard": "none", "ex": "smile",
  "top": 4, "bottom": 3, "layer": "none", "layerColor": 1,
  "hat": "none", "hatColor": 3, "ears": "none", "necklace": 0,
  "prop": "none", "pose": "wave"
}
```

- Colors are indexes into fixed palettes, and everything else is one of a fixed list of names. A look never holds a color code, a builder option name or any other free text.
- `skin`, `hs`, `color`, `scarf`, `glasses` and `beard` mean exactly what they mean in The Full Stack, with the same indexes, so the two can share a look without translating. New palettes only ever grow at the end, so stored numbers never change meaning (The Full Stack already does this for Cherry).
- With a `base`, the look holds only the rows that differ from that neighbor, like The Full Stack's `lookTidy`.
- `v` is the format version. A reader drops what it doesn't know.

Reading a look back, from the phone, the database or a link, always goes through one `clean` function: each field is checked against its list or range and falls back to the default when it doesn't pass. The drawing code only ever sees a cleaned look. This matters for safety as well as looks: other people's looks are drawn on your screen, and the builder writes its input into SVG markup, so nothing unchecked may ever reach it.

### 5.3 Rules that never bend

These come from The Full Stack and from the Upstream rules, and apply to every person drawn anywhere on the site:

1. The mouth rules in The Full Stack's "mouths" section: no open round mouths; on the deepest skin tones nobody is drawn laughing (they smile), and the mouth is always a deeper shade than the skin, never a lighter one.
2. Hair and beard colors are darkened until they stand apart from the skin (`apart`), and brows always read darker than the skin (`browOn`).
3. Glasses frames are dark, except on the two deepest skin tones, where they are gold wire so they don't vanish.
4. No mustache without a beard. On light hair it reads as large bright lips, worst on deep skin.
5. With the headscarf there are no hats, earrings or facial hair.
6. Holding needs something to hold. An empty hand in the holding pose reads as a fist.
7. Accessories must stand out from what they sit on. A gold chain disappears on a gold top, so the necklace takes whichever metal stands furthest from the clothes.
8. Upstream style: flat color, no shading or outlines, two-dot eyes, no nose. Never mirror a figure.
9. People are drawn by the builder only. No photos, and no drawing by hand on top of the builder's output, apart from the mouth color swap The Full Stack already does.

### 5.4 Drawing

- One shared module draws a person from a look: clean the look, build the builder options, apply the face rules, call `C2`, apply the mouth fix, and wrap the result in an `<svg>` with a crop. `avatar-prototype.js` in this folder is a working reference; it is not production code.
- Crops: full figure, bust and head, with taller crops for tall hair and hats (the mockup's `bustTall` and `headTall`). The sun hat's brim is wider than the bust crop; give it its own or keep it to the full figure.
- Where a name sits beside the person, the drawing is decorative and hidden from screen readers. In the maker's preview and on a profile, it gets a short description built from the look ("Dana's person: wavy brown hair, a rose top, waving").
- The board can show up to 200 players. Draw lazily and keep drawn SVGs by look so each person is drawn once per page.
- The builder is about 160 KB before compression. Load it once, only on pages that draw people, after the page is usable, and never in a way that can stop Rosedle from working.

### 5.5 Checks before any option ships

A contact sheet for every option, on all eight skin tones, in every crop it's used in, looked at by a person: the build session first, then Meredith. Anything that draws wrong, collides, vanishes or reads badly on any tone is fixed in the choice list or left out. The library itself is never edited.

## 6. Upstream neighbors as starters

- The cast comes from Meredith's Upstream Neighborhood folder: `builder/cast2.js` (the locked option sets), with `WORLD.md` and `START-HERE.md` for who everyone is. The originals are never touched.
- This repository is public, and anything the site draws is sent to every visitor, so only the starters Meredith picks come into the repository: each one's option set copied exactly as it is in `cast2.js`, with a README saying where it came from, the date, and that it is never edited here. The full cast, `WORLD.md` and `START-HERE.md` are only read during the session (to draw the pick sheet) and are never committed.
- If the builder in that folder is newer than this repository's copies, check whether the cast needs the newer builder. If it does, updating `src/fullstack/upstream-lib*.js` is its own change, made only with Meredith's yes, and The Full Stack must draw exactly as before afterward (compare its six people and a set of looks before and after).
- Meredith picks which neighbors are starters. Anyone drawn from a real person (`WORLD.md` says who) stays out unless she says otherwise. Names and descriptions on starter tiles are hers to write.
- A copy is `base` plus changed rows. The neighbor's own options come from the bundled cast, which is trusted because it is built into the site; a person's changes only ever come through the cleaned rows in 5.2. Choosing a neighbor never changes the neighbor.
- Some neighbors wear things the maker doesn't offer (a toolbelt, a stethoscope). A copy keeps those until the person changes that part of the outfit. The build session decides exactly where that line falls and shows Meredith.

## 7. Data and privacy

### 7.1 Database

Add to `scripts/rosedle-supabase.sql`, which stays safe to run again and keeps every row. Sketch, for the build session to finish:

```sql
alter table public.rosedle_players add column if not exists look jsonb not null default '{}'::jsonb;
alter table public.rosedle_players add column if not exists card jsonb;            -- Full Stack card facts, null unless shared
alter table public.rosedle_players add column if not exists profile_at timestamptz; -- when the look or card last changed
```

Functions, all security definer, granted to `anon` and `authenticated` like the rest:

- `sq_save_look(p_code, p_look)`: checks the look's shape and size, saves it, returns true if the code matched.
- `sq_set_name(p_code, p_name)`: same rules as joining.
- `sq_share_card(p_code, p_card)` and `sq_hide_card(p_code)`.
- `sq_profile(p_pid)`: the public profile: name, look, card if shared, and the Rosedle numbers. Never the code.
- `rosedle_get` also returns `look` and `card`, and `rosedle_board` also returns `look` (it is already dropped and made again each run because its columns change), and leaves out players who have never played.

Joining stays `rosedle_join`. A Side Quests sign-up is a join followed by `sq_save_look`.

### 7.2 Checks on the server

The page's `clean` decides what a look means; the database refuses anything that isn't even shaped like one: an object of at most 24 known keys, every value a small whole number (0 to 63) or a short lowercase name (`^[a-z0-9]{1,16}$`), at most 1 KB. A card is checked the same way against the share link's facts, at most 2 KB. A failed check raises an error and saves nothing.

### 7.3 Who sees what

- Public to anyone who opens the board or a profile: first name, person, Rosedle numbers, trophies, and the Full Stack card only if its owner turned it on.
- Private: the code. It never leaves the owner's phone except to make calls, and no function returns it except `rosedle_join` to its creator.
- Never stored with a profile: Full Stack answers, Rosedle guesses.

### 7.4 Safe to roll out

- The SQL is run by Meredith in the Supabase SQL editor, like before. The build session never connects to the real project with anything but the public key, and never writes test data there.
- Old pages keep working against the new database (the new columns have defaults, and old functions keep their arguments), and new pages keep working against the old database until the SQL is run (they hide profile features if the new functions aren't there). Both directions get tested, as they were for the trophies update.

## 8. Building it

### 8.1 Files

A suggested layout; the build session may improve it and says why:

- `src/upstream/`: the chosen starters' option sets and their README. Moving the two builder files here too is optional; if they move, The Full Stack's build must produce the same page as before.
- `src/data/avatar.ts`: every choice list and palette, with labels (wording Meredith can change).
- `src/scripts/avatar.ts`: the shared drawing module (5.4), used by Side Quests and Rosedle.
- `src/scripts/profile.ts`: signed-in state, the calls in 7.1, local saving.
- `src/pages/play.astro` grows the signed-in home, profile, maker and code screens (as views on one page, or as pages under `/play/`).
- `src/scripts/rosedle-board.ts`: people on the podium and beside names.
- `src/fullstack/template.html`: the "use my look" offer and the card switch only. Scoring, questions and the share link format stay as they are.
- `CLAUDE.md`: describe all of the above.

### 8.2 Saved on the phone

New keys start with `sq-` and end in a version number (`sq-profile-1`, `sq-look-1`). Side Quests reads `rosedle-sync-2` to find an existing code and never writes Rosedle's keys. The Full Stack's own look key stays its own; using a profile look copies into it.

### 8.3 Pages and the site

Everything follows `CLAUDE.md`: tokens not raw colors (the builder's own palettes are the exception, as in The Full Stack), Fraunces with `'SOFT' 100`, wording in `src/data/`, `onPage` for scripts, reduced motion respected, no em dashes anywhere.

## 9. Phases

Each phase is its own pull request, merged only on Meredith's yes, and checked on the live site afterward.

**Phase 0: set up.** Meredith attaches the Upstream files (`HANDOFF.md` lists them) and answers the open decisions in section 11. The session checks the builder versions, draws every neighbor from the attached cast, and shows Meredith a sheet to pick starters from. Nothing is committed from the cast until she picks, and nothing changes on the live site.

**Phase 1: profiles, the maker, and people on the Rosedle board.** The SQL in 7.1, the shared drawing module, the maker, sign-up and sign-in on Side Quests, the profile page, the code screen, and people on the board. Done when: a current family member opens Side Quests on a phone that has Rosedle and is already signed in; they make a person; it appears on the board on another phone; nobody's streak, stats or history changes; old Rosedle pages keep working against the new database and new pages against the old one; every option passes the contact sheet check.

**Phase 2: The Full Stack.** The "use my look" offer and the card switch, on the quiz and on the profile. Done when: the quiz without a profile is unchanged; with a profile, the look carries over and the card shows only when switched on; answers never reach a profile.

**Phase 3: Side Quests as the app.** A manifest and service worker for `/play/` like Rosedle's, with Side Quests as the one icon. Rosedle's app keeps working for everyone who already added it.

## 10. Testing

- Build and type check: `npm run build`, and `node_modules/.bin/tsc --noEmit -p .` (`astro check` can hang on an install prompt).
- The database: a local Postgres 16 with `anon` and `authenticated` roles, the SQL run on it, and the stand-in for Supabase's REST layer in `test-kit/` pointed at it. Test the SQL twice over (it must be safe to re-run), on a copy seeded with made-up players, never real ones.
- The pages: headless Chromium with Playwright, against `astro preview` built with `PUBLIC_ROSEDLE_SYNC_URL` and `PUBLIC_ROSEDLE_SYNC_KEY` pointing at the stand-in. Use a fixed clock for anything about days.
- Phones: 320, 390 and a desktop width; no sideways scroll; keyboard order; screen reader names; reduced motion; scripts off.
- Spoilers: no screenshot or test fixture shared with anyone may show a Rosedle word that hasn't been played yet. Seed data uses made-up results.
- Contact sheets as in 5.5.

## 11. Decisions for Meredith

Recommendations first; she can change any of them.

1. Which neighbors are starters. Recommendation: a mix of eight to twelve, leaving out anyone drawn from a real person. Only the ones picked become public (section 6).
2. The card is off until turned on. Recommendation: yes, as specced.
3. Can people who only took The Full Stack (and aren't family) make a profile? Recommendation: yes, but they don't appear on the Rosedle board until they play, as specced.
4. Changing your name: allowed, recommended, with the same 1 to 24 character rule.
5. The working name Side Quests and all the placeholder wording.
6. Whether Side Quests becomes the one app (phase 3) or stays a page next to Rosedle's app.

## 12. Later, not now

More of the builder's wardrobe and props, seasonal extras (a Santa hat on Christmas, an Eagles scarf in January), your person reacting on the Rosedle board when you win, a trophy your person holds, and family photos as a group scene in an Upstream set.
