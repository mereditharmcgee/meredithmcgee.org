# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at localhost:4321
npm run build    # Build production site to ./dist/
npm run preview  # Preview production build locally
```

## Architecture

Professional portfolio website for Meredith McGee, MPH - a public health writer, evaluator, and researcher. Built with Astro.

### Design System

Tokens are defined once in the `:root` block of `src/styles/global.css`, copied from the approved preview. Use the tokens, not raw color values.

- Neutrals: `--paper` (#fcf9f8, page background), `--linen` (bands), `--line` (rules), `--muted`, `--ink` (#221013, text)
- Brand: raspberry, `--raspberry-700` (#5f0c27), also available as `--brand`
- Ramps: `--raspberry-*`, `--tea-*`, `--olive-*`, `--blue-*` (100, 300, 500, 700)
- The four verbs each own a color everywhere on the site: study is tea, write is raspberry, build is blue, fund is olive
- Links are `--olive-700` and turn `--brand` on hover
- `--tea-500`, `--olive-500` and `--blue-500` are never text on a light background. Text on a dark fill is `--paper`
- Fonts: Fraunces for headlines (`--font-display`, self-hosted in `public/fonts/`, always with `font-variation-settings: 'SOFT' 100`), Recia for everything else (`--font-body`, loaded from Fontshare in `BaseHead.astro` because its license does not allow the files to be committed). Nothing loads from Google Fonts
- Brand mark: the MM avatar in `public/img/brand/`. Do not redraw, recolor or crop it

### Key Files

- `src/consts.ts` - Site title and description
- `src/styles/global.css` - Global styles, color variables, button styles, responsive breakpoints
- `astro.config.mjs` - Update `site` URL before deploying

### Structure

- `src/pages/` - Page routes: index, about, work, work/[slug] (case studies), work/archive, how-i-work, writing, contact, work-with-me, work-with-me/[slug] (the three packages), observatory (unlisted), play (Side Quests, the unlisted page of games and quizzes; its wording and list are in `src/data/play.ts`, and each card's title and blurb come from the project's own data)
- `src/components/` - Header, Footer and Wordmark; Scene (the shared pinned scroll engine) and LogicModel; ConsultForm and PackageBlocks; `study/` (the report block pieces); EmberClick (About only); WorkCard (archive only)
- `src/data/` - All wording and facts: home, approach, logicModel, study, work, projects, writing, packages (every price on the site), packageScenes, consultForm, play, profile and avatar (Side Quests)
- `src/lib/` - Build-time feeds: `groundLevel.ts` (Ground Level posts), `parabola.ts` (Parabola Papers pieces), `covers.ts` (which post covers show). Each falls back to a saved copy in `src/data/*-cache.json`
- `src/scripts/` - Page behavior: motion (reveal, counting numbers), scenes, logicModel, page helpers, and Rosedle and Side Quests (below)
- `src/styles/` - `global.css` (tokens, base, header and footer) plus one stylesheet per page family: home, how-i-work, work-with-me, pages (About, Work, case studies, Writing, Contact), and the shared walk, scene and logic-model sheets; `play.css` is Side Quests and `people.css` is the drawn people on Side Quests and Rosedle
- `scripts/refresh-ground-level.mjs` - Run by a daily scheduled task to refresh the saved Ground Level posts
- `src/pages/personality/index.html.ts` - The Full Stack, a personality quiz at /personality. It is one self-contained page, put together at build time from `src/fullstack/template.html` (styles, markup, script), `src/data/fullstack.json` (every question and line of wording) and `src/fullstack/upstream-lib*.js` (Meredith's character drawing library from the Upstream channel, kept byte for byte, never edited here). It does not use the site layout or `global.css`, and it is kept out of search results. Answers save to Supabase through `FULLSTACK_SYNC_URL` and `FULLSTACK_SYNC_KEY` in `src/consts.ts`; the database setup is `scripts/fullstack-supabase.sql`, and `scripts/fullstack-answers-view.sql` adds a readable copy of the answers (`fullstack_answers`) to the Supabase Table Editor. A finished card can be shared as a link: the card's own facts (name, the six bands, the person's look) ride in the part of the address after the `#`, which is never sent to a server, and are checked piece by piece before anything is drawn. The answers behind a card are never in a link. The scoring in the template was checked against a reference with 300 answer sets, using test scripts that are not in this repository yet. Change wording in the JSON freely, but leave keys, item order and scoring alone unless you can retest them. The quiz also ties into Side Quests profiles: for someone signed in on Side Quests (it reads `sq-profile-1`, or `rosedle-sync-2` unless they signed out on Side Quests), the finished screen has a switch that puts the card on their profile and the look editor offers their Side Quests look once per phone (`fullstack-sq-asked-1`). A card on a profile is exactly what a share link holds (`sharePack`), never answers. Whenever the quiz shows a finished card it keeps a copy on the phone in `fullstack-card-1` (the share-link facts and the person's face rows), which Side Quests reads; answers never go in it. The quiz reaches Side Quests through `ROSEDLE_SYNC_URL` and `ROSEDLE_SYNC_KEY`, placed into the page at build time. Its wording is the `PROFILE` block in `src/data/fullstack.json`
- `src/pages/rosedle.astro` - Rosedle, the family word game at /rosedle (not in the nav). Wording, the answer, the launch date and the family board's labels are in `src/data/rosedle.ts`; the daily answers are in `src/data/rosedle-answers.ts`, stored in ROT13 so they don't spoil at a glance; the guess list is `src/data/rosedle-words.txt`. The game is `src/scripts/rosedle.ts`, the family board's views, player cards and stats are `src/scripts/rosedle-board.ts`, and calls to Supabase go through `src/scripts/rosedle-sync.ts` using `ROSEDLE_SYNC_URL` and `ROSEDLE_SYNC_KEY` in `src/consts.ts`. The database setup is `scripts/rosedle-supabase.sql` (safe to run again; it keeps every player, stat and result). Never change a word on a day that has already been played, or `LAUNCH_DATE`, or the saved-game keys, or people lose their boards and streaks
- Side Quests profiles, on `src/pages/play.astro` (Side Quests). A profile is a Rosedle player with a person added, so one code opens both. The page's views take turns by the part of the address after `#`: home, `#join` (make a profile or sign in with a code), `#maker` (the avatar maker), `#p=<public id>` or `#me` (a profile) and `#code` (your code). With scripts off, or with no database or an older one, only home shows, exactly as before. The views are `src/scripts/play.ts`; who is signed in, saving and the calls are `src/scripts/profile.ts`; the wording is `src/data/profile.ts` (all placeholders for Meredith). Side Quests saves under `sq-profile-1` and reads Rosedle's `rosedle-sync-2` to find an existing code, but never writes any Rosedle key; signing out marks the code as signed out on Side Quests only. The other way round, Rosedle with no code of its own picks up the Side Quests code (the same steps as entering a code, so games already played on that phone carry over), unless it was signed out there; Rosedle remembers a code signed out of in Rosedle under `rosedle-out-2` so it isn't picked up again. The database part is in `scripts/rosedle-supabase.sql` (the `look`, `card` and `profile_at` columns and the `sq_` functions); `rosedle_board` leaves out anyone who has never opened Rosedle. A profile can show the owner's Full Stack card (`src/scripts/fullstack-card.ts` checks it piece by piece and turns it into the compact card; `play.astro` puts the few quiz words it needs on the page). The owner's switch and the maker's "Start from my Full Stack look" use the quiz's copy in `fullstack-card-1`; if the quiz was taken on the phone before that copy existed, Side Quests only checks that `fullstack.v2` exists (it never opens it, because it holds answers) and asks the person to open The Full Stack once. Side Quests saves the person's face rows beside their look in `sq-profile-1` so the quiz can offer them. Side Quests is also the home-screen app (`public/play/`: `manifest.webmanifest`, the icons, drawn from Meredith's starter by the avatar module, and `sw.js`). The manifest starts at `/play/` and covers the whole site, so Rosedle and The Full Stack open inside the app; the offline helper only looks after `/play/`, so the rest of the site is never under it. Inside the app, Side Quests marks the session (`sq-in-app-1` in session storage), and only then do Rosedle's home link and the quiz's top link go back to Side Quests, so Rosedle's own older app and normal tabs are unchanged. The first time the app opens signed out it asks for a code (answered once, `sq-app-1`), because on iPhone each home-screen app keeps its own saves. Rosedle's own app (`public/rosedle/`) is left as it is for everyone who added it, and its install steps now point to Side Quests. The app's wording is `PLAY_APP` in `src/data/play.ts`
- People (the avatars) are drawn in one place, `src/scripts/avatar.ts`, for Side Quests and the Rosedle board. A look is a few choices stored as places in the lists in `src/data/avatar.ts` (never colors or drawing code), and everything read from outside goes through `clean()` first. Only ever add choices to the end of a list, never reorder or remove one, or saved people change. Skin, hair, hair color, headscarf, glasses and beard use The Full Stack's lists in the same order. The face rules come from The Full Stack and apply to everyone drawn: no open mouths, no laughing and a deeper mouth color on deep skin, hair and brows that stand apart from the skin, gold frames on the two deepest tones, no mustache without a beard, no hats, earrings or beard with the headscarf, and no hats or studs with the afro. A look can start from an Upstream neighbor (`base`, from `src/upstream/starters.ts`); the neighbor's own options are kept part by part until the person changes that part, and the clothes go as a whole outfit. An untouched neighbor draws exactly like the original apart from the mouth rule. The builder loads separately through `src/upstream/builder.ts`, only on pages that draw people and after they're up; if it fails, people show as an initial. Check any new choice on all eight skin tones in every crop before it ships
- `public/` - Static assets. Page images live in `public/img/`, already compressed. `public/tools/kappa/` is a prebuilt app from another repository

### Styling Conventions

- Wrap page content in `<main id="main">`, with `<Header />` before it and `<Footer />` after
- `.wrap` is the max-width content wrapper, `.sec` gives a section its vertical padding, `.stack` spaces its children, `.band` is a linen background band
- Type roles: `.label`, `.lede`, `.h2`, `.h3`, `.h4`, `.body-lg`, `.card-text`, `.caption`, `.stat`
- Buttons: `.btn` (outline) and `.btn.solid`. Text links that act as actions: `.textlink`, `.more`, `.go`
- Page headers: `.phero` with `.p-plain`, or `.p-study`, `.p-write`, `.p-build`, `.p-fund` for a verb's color
- Sections that rise in on scroll take `.rv`. Everything must still read with scripts off and with reduced motion
- No em dashes anywhere, including comments. Do not rewrite Meredith's wording; it lives in `src/data/` or in named constants at the top of a page
