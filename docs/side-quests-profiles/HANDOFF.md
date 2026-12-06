# Side Quests profiles: handoff

How to run the session that designs and builds the update in `SPEC.md`. Part one is for Meredith. Part two is for the Claude Code session.

## Part one: for Meredith

### Where to run it

Run it as a Claude Code session on the web, in the cloud, the same way Rosedle was built. Start it from your laptop, though, so you can attach files from your Upstream folder.

- Repository: `mereditharmcgee/meredithmcgee.org`.
- Environment: `meredithmcgee-org`. It already reaches the Supabase project and installs the site's packages when a session starts.
- Branch: let the session make its own. It opens a draft pull request for each phase, and nothing goes live until you say so.

Why the cloud and not the laptop: the cloud machine already has a database for testing, a browser for checking every screen, and the network settings this site needs. On the laptop, testing the database part would be much harder. The one thing the cloud can't reach is your Upstream folder, and attaching a few files covers that.

### What to give it

When you start the session, attach these from your Upstream Neighborhood folder:

1. `START-HERE.md` and `WORLD.md`, so it knows who everyone is and the lock rules.
2. `builder/cast2.js`, the locked neighbors.
3. `builder/sheets.js`, for how each neighbor is shown.
4. The builder's two library files from `builder/` (the second one says it loads after `lib.js`), so it can check they match the copies already on the site.

It doesn't need anything else from you. It never needs your Supabase password or secret key: when the database changes, it hands you SQL to paste into the SQL editor, like before. GitHub is already connected.

### What to paste as the first message

> Read docs/side-quests-profiles/HANDOFF.md, then SPEC.md, and open mockup.html. I've attached the Upstream files the handoff asks for. Start with phase 0, and check with me before you change anything.

### What happens next

Phase 0 changes nothing on the site. The session copies the neighbors in, draws all of them, and comes back with a sheet for you to pick starters from, plus the open decisions in section 11 of the spec. After that, each phase is a pull request you look at and say yes to, the same rhythm as Rosedle.

## Part two: for the session

### Who you're working with

Meredith is a public health researcher, writer and grant writer. This is her personal site, and Side Quests is the corner of it where she builds fun things, mostly for her family. Work like a collaborator:

- Before creating, deleting, overwriting or renaming any file, show her what will change and wait for her yes.
- If something is ambiguous, ask instead of guessing. Bring a recommendation, not a menu.
- Write to her in plain, warm, direct prose. Use contractions. Never use em dashes, in anything: chat, code comments, commit messages, docs, wording on the site.
- Wording on the site is hers. New wording you add goes in `src/data/` and is a placeholder she'll rewrite. Never rewrite wording she already has.
- When something is done and checked, say so plainly. When something isn't tested, say that.
- If she asks for a Rosedle hint, give a hint, starting gentle. Never the answer unless she asks for it outright.

### Read first

1. `CLAUDE.md`, all of it.
2. `docs/side-quests-profiles/SPEC.md`, and open `mockup.html` in a browser (Playwright is fine). `avatar-prototype.js` is the mockup's drawing code, worth reading before you write the real module.
3. The attached `START-HERE.md` and `WORLD.md`. Follow their rules for the cast.
4. In `src/fullstack/template.html`: "THE PEOPLE", "the taker's look" and "mouths". The face rules there are the most important thing to carry over.
5. `src/scripts/rosedle.ts`, `rosedle-board.ts`, `rosedle-sync.ts` and `scripts/rosedle-supabase.sql`.

### Rules that don't bend

- Rosedle: never change a word on a day that has been played, `LAUNCH_DATE`, or the saved-game keys (`rosedle-*-2`). Never show a word that hasn't been played yet in a screenshot, a test fixture, a commit or a message. The answers in `src/data/rosedle-answers.ts` are stored in ROT13 so they don't spoil at a glance; don't decode them into anything anyone might see.
- The real database: never write to the Supabase project, and never test against it. Meredith runs SQL herself. Every SQL change must be safe to run again and keep every player, stat and result. Old pages must keep working against the new database, and new pages against the old one until she runs the SQL.
- Upstream: the site only holds copies, exactly as they are, with a README saying where and when they came from, and only of the starters Meredith picks. Never edit the builder or the cast. Flat style, never mirror a figure. Names, backstories and descriptions are Meredith's. Anyone drawn from a real person isn't a starter unless she says so.
- Faces: section 5.3 of the spec, every time.
- The repository is public. No family names, real codes, or anything private in commits, docs or test data. Sample people are made up.
- Git: one branch and one draft pull request per phase. Merge only when Meredith says yes in her own words. After a merge, GitHub Pages deploys in about a minute; check the change on the live site before calling it done.

### The test kit

The cloud machine has Postgres 16 and Chromium with Playwright. These steps were run from scratch on December 6, 2026.

A local database with Supabase's two roles and the current SQL:

```bash
mkdir -p /var/lib/postgresql/sq-test && chown postgres /var/lib/postgresql/sq-test
su postgres -c "/usr/lib/postgresql/16/bin/initdb -D /var/lib/postgresql/sq-test -A trust -U postgres"
su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/lib/postgresql/sq-test -o '-p 54329 -k /var/lib/postgresql' -l /var/lib/postgresql/sq-test/log.txt start"
psql -h /var/lib/postgresql -p 54329 -U postgres -c "create role anon nologin; create role authenticated nologin;"
psql -h /var/lib/postgresql -p 54329 -U postgres -v ON_ERROR_STOP=1 -f scripts/rosedle-supabase.sql
```

Run the SQL file twice to prove it's safe to re-run. To test that nothing is lost, load made-up players and results first, run the new SQL, and compare.

The stand-in for Supabase's REST layer, `test-kit/supabase-shim.cjs`, answers `POST /rest/v1/rpc/<function>` for any `rosedle_`, `sq_` or `fullstack_` function, as the `anon` role, in PostgREST's shapes. `GET /__down` and `/__up` switch it off and on to test being offline. It needs the `pg` package, kept out of the site's dependencies:

```bash
mkdir -p /tmp/kit && (cd /tmp/kit && npm init -y && npm i pg)
NODE_PATH=/tmp/kit/node_modules node docs/side-quests-profiles/test-kit/supabase-shim.cjs &
```

Build the site against it and preview:

```bash
PUBLIC_ROSEDLE_SYNC_URL=http://localhost:54321 PUBLIC_ROSEDLE_SYNC_KEY=sb_publishable_test npm run build
npx astro preview --port 4330
```

Type check with `node_modules/.bin/tsc --noEmit -p .` (`astro check` can hang on an install prompt).

In Playwright, install a fixed clock (`page.clock.install`) for anything that depends on the day, and check 320, 390 and a desktop width for sideways scroll, keyboard order, reduced motion and scripts off. Screenshots you only look at yourself can use a scale of 1; ones for Meredith use 2, and must not show an unplayed Rosedle word.

Contact sheets (spec 5.5): `avatar-prototype.js` draws any look given `window.__draw` set to the builder's `C2` (wrap both library files in one function and return `C2`, as The Full Stack does). Lay every option out on all eight skin tones in each crop, screenshot, and look at every one.

### How each phase goes

1. Say what you're about to do and which files will change. Wait for her yes.
2. Build it on the branch.
3. Test it with the kit above. Fix what you find.
4. Open a draft pull request with what changed, how it was checked, and anything not checked.
5. Send her screenshots and a short summary in her terms, not code terms. If there's SQL, give her the exact steps to paste it, and say whether it has to happen before or after the merge.
6. Merge only on her yes. Check the live site. If the family needs to know something, offer a short text in her voice with minimal emoji.

### Phase 0, in detail

- Compare the attached builder files with `src/fullstack/upstream-lib.js` and `upstream-lib2.js` (byte for byte). Tell her if they differ and what that means (spec section 6).
- Draw every neighbor in the attached `cast2.js`, full figure and bust, on one sheet, working from the attachment. Mark anyone `WORLD.md` says is drawn from a real person. Don't commit the cast, `WORLD.md` or `START-HERE.md`: the repository is public. Once she picks, copy only the starters' option sets in, exactly as they are, with a README (spec section 6).
- Bring her: the starter sheet, the builder comparison, and the open decisions in spec section 11 with your recommendations.
- Nothing in phase 0 changes how the live site looks or behaves.

### Done means

Every phase in spec section 9 has met its "done when", Meredith has said yes to each one, each is checked on the live site, and `CLAUDE.md` describes everything that's new.
