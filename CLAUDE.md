# lwang.dev

Lucas Wang's personal site: Astro 7, static, deployed to GitHub Pages on every push to `main`. Design work happens on feature branches (currently `redesign-dither`). Never push unless asked.

## Sources of truth
- **DESIGN.md** is the spec for every visual and behavioral rule: tokens, layout, entries, rules, whole dots, motion, the player. Read the relevant section before changing UI, and update it in the same change. Many components open with a comment pointing to their DESIGN.md section; keep those comments accurate.
- **README.md** covers content: where things live and how to add a Read, Paper or post.
- Content lives in `src/content/*` (schemas in `src/content.config.ts`), `src/site.ts` and `src/music.ts`.

## Commands
```sh
npm run dev                                   # localhost:4321, drafts visible; regenerates dithers first
SHOW_DRAFTS=1 npm run build                   # build with drafts (the screenshot checks need a post)
npm run screenshots                           # serves dist/, screenshots every page and runs all checks
npm run dither                                # regenerate dithered images after editing dither.config.json or a source
```
`npm run screenshots` writes `screenshots/<page>-<w>x<h>-<theme>.png` plus motion, toc, sticky, sky, player, og and favicon shots, and exits 1 with a list of problems. It checks contrast (4.5:1), sideways scroll, exact-scale dithers, whole dots, rules staying in the text column, the sticky margin note and more. Run it after any UI change, then open the screenshots and look at them; passing checks aren't enough. The player checks need network access to YouTube.

## Architecture
- `src/layouts/Base.astro` → `Frame.astro` (200px sticky sidebar plus the content column, max 1220px) → `Page.astro` (inner pages). `reading` pages use a 660px text column, a 40px gap and a 280px margin; everything that isn't an entry or a post stays 660px.
- `src/components/Entry.astro` renders every listed entry (Reads, Paper notes, Posts index, Projects, Music writing). Use the `response` variant for other people's work and the default ("own") for Lucas's own. `ReadList.astro` wraps it for Reads and Paper notes.
- `src/components/Rule.astro` draws the dotted rule between consecutive entries and sections. A post's `##` headings draw their own (`.prose h2::before`).
- Whole dots: every dot row and rule is `5n − 2` px wide. All of that math is in `src/lib/dots.js` (`fitDots`, `proportionalDots`, `fitRules`). Never hard-code a dot width anywhere else.
- Sidebar dot table of contents: `Sidebar.astro`, fed by the `toc` prop that pages pass to `Page`.
- Dithering: `src/lib/dither-core.js` holds pure functions shared by `scripts/dither.mjs` (build time) and `Dither.astro` (live canvases). Sources are in `src/assets/dither-src/`, settings in `dither.config.json`. An optional `spotMap` image sets the share of colored dots per pixel (the Honing logo's radial cyan). Light-theme spot colors are vivid on purpose; they sit on black ink, not on the page. Generated output (`public/images/dithered/`, `src/assets/dithered.json`, `public/og/`) is gitignored.

## Gotchas
- Navigation uses Astro's `<ClientRouter />`. Page scripts must register through `onPage(init)` from `src/lib/page.js` and hand teardown to `cleanup`, or they won't rerun after navigation and will leak listeners.
- Astro 7 uses its own Markdown processor: `markdown.rehypePlugins` needs `@astrojs/markdown-remark`, which isn't installed. Prefer CSS or component-level solutions over Markdown plugins.
- The font (Atkinson Hyperlegible Mono) has no real italics. Response titles are marked with curly quotes (`On “…”`), not italics, and blockquotes are never italic.
- Bold is for headings only. The accent color is only for hover, focus, the current toc row and the playing track's ring, never for text. Drafts are shown with a dashed muted outline, never in color.
- Dithers render at exact integer scale with `image-rendering: pixelated`. Never scale them with CSS.
- Drafts (`draft: true`) appear in dev and with `SHOW_DRAFTS=1`, and never on the live build.
- Label every code-repository link "Repository".
- External links get their icon from CSS automatically (any `a[href^="http"]`, plus `/cv`). Muted links must set `--ext: var(--ext-muted)`; links that don't leave the page despite an external href (track lists) are excluded by `[data-track-list]`.

## Working style
- Read each file's current state before editing. The user sometimes edits files between sessions.
- Commit work in progress before starting a new round. Commit on the branch; don't push.
- Write code comments and DESIGN.md in plain, concrete sentences that match the surrounding density.
