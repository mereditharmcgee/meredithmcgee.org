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
- `src/data/` - All wording and facts: home, approach, logicModel, study, work, projects, writing, packages (every price on the site), packageScenes, consultForm
- `src/lib/` - Build-time feeds: `groundLevel.ts` (Ground Level posts), `parabola.ts` (Parabola Papers pieces), `covers.ts` (which post covers show). Each falls back to a saved copy in `src/data/*-cache.json`
- `src/scripts/` - Page behavior: motion (reveal, counting numbers), scenes, logicModel, page helpers
- `src/styles/` - `global.css` (tokens, base, header and footer) plus one stylesheet per page family: home, how-i-work, work-with-me, pages (About, Work, case studies, Writing, Contact), and the shared walk, scene and logic-model sheets
- `scripts/refresh-ground-level.mjs` - Run by a daily scheduled task to refresh the saved Ground Level posts
- `src/pages/personality/index.html.ts` - The Full Stack, a personality quiz at /personality. It is one self-contained page, put together at build time from `src/fullstack/template.html` (styles, markup, script), `src/data/fullstack.json` (every question and line of wording) and `src/fullstack/upstream-lib*.js` (Meredith's character drawing library from the Upstream channel, kept byte for byte, never edited here). It does not use the site layout or `global.css`, and it is kept out of search results. Answers save to Supabase through `FULLSTACK_SYNC_URL` and `FULLSTACK_SYNC_KEY` in `src/consts.ts`; the database setup is `scripts/fullstack-supabase.sql`, and `scripts/fullstack-answers-view.sql` adds a readable copy of the answers (`fullstack_answers`) to the Supabase Table Editor. A finished card can be shared as a link: the card's own facts (name, the six bands, the person's look) ride in the part of the address after the `#`, which is never sent to a server, and are checked piece by piece before anything is drawn. The answers behind a card are never in a link. The scoring in the template was checked against a reference with 300 answer sets, using test scripts that are not in this repository yet. Change wording in the JSON freely, but leave keys, item order and scoring alone unless you can retest them
- `src/pages/rosedle.astro` - Rosedle, the family word game at /rosedle (not in the nav). Wording, the answer, the launch date and the family board's labels are in `src/data/rosedle.ts`; the daily answers are in `src/data/rosedle-answers.ts`, stored in ROT13 so they don't spoil at a glance; the guess list is `src/data/rosedle-words.txt`. The game is `src/scripts/rosedle.ts`, the family board's views, player cards and stats are `src/scripts/rosedle-board.ts`, and calls to Supabase go through `src/scripts/rosedle-sync.ts` using `ROSEDLE_SYNC_URL` and `ROSEDLE_SYNC_KEY` in `src/consts.ts`. The database setup is `scripts/rosedle-supabase.sql` (safe to run again; it keeps every player, stat and result). Never change a word on a day that has already been played, or `LAUNCH_DATE`, or the saved-game keys, or people lose their boards and streaks
- `public/` - Static assets. Page images live in `public/img/`, already compressed. `public/tools/kappa/` is a prebuilt app from another repository

### Styling Conventions

- Wrap page content in `<main id="main">`, with `<Header />` before it and `<Footer />` after
- `.wrap` is the max-width content wrapper, `.sec` gives a section its vertical padding, `.stack` spaces its children, `.band` is a linen background band
- Type roles: `.label`, `.lede`, `.h2`, `.h3`, `.h4`, `.body-lg`, `.card-text`, `.caption`, `.stat`
- Buttons: `.btn` (outline) and `.btn.solid`. Text links that act as actions: `.textlink`, `.more`, `.go`
- Page headers: `.phero` with `.p-plain`, or `.p-study`, `.p-write`, `.p-build`, `.p-fund` for a verb's color
- Sections that rise in on scroll take `.rv`. Everything must still read with scripts off and with reduced motion
- No em dashes anywhere, including comments. Do not rewrite Meredith's wording; it lives in `src/data/` or in named constants at the top of a page
