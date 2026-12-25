# lwang.dev design

A neutral, quiet interface. Character comes from 1-bit dithered images, with a little color inside them. The interface itself has almost no color.

## Principles
- Neutral greys only in the interface. No tinted backgrounds, gradients, shadows or rounded corners.
- Atkinson Hyperlegible Mono for navigation, headings, dates, captions and notation. Baskerville for post and entry bodies.
- Images are 1-bit dithers, shown at exact pixel scale. Each image may carry one spot color, in its brightest areas only.
- One accent for hover underlines, focus rings, the current table of contents row and the loaded track’s ring. A faint tint sits behind inline notation. Text stays neutral.
- No motion except what answers an action (hover, focus, a click, playing a track). The sky's once-a-minute update is a redraw, not an animation. See "Motion".

## Tokens
| Token | Dark (default) | Light | Use |
|---|---|---|---|
| --bg | #171717 | #e8e8e5 | Page background |
| --panel | #202020 | #f4f4f2 | Tiles, code blocks |
| --panel-hover | #262626 | #ebebe8 | A homepage tile under the pointer; the player window |
| --ink | #d6d6d2 | #181818 | Text, image dots |
| --muted | #8f8f8a | #5e5e5a | Dates, meta, captions |
| --accent | #f0b44c | #8a5a00 | Hover underline, focus ring, current table-of-contents row, the playing track's ring, inline notation background at 14% |
| --quote | #b4b4af | #4f4f4b | Blockquote text (8.6:1 and 6.7:1 on --bg) |
| --rule | #5a5a56 | #5a5a56 | The dots of the rule between entries and sections |

Spot colors are used only inside dithered images and are baked in by the script. They are not CSS tokens.

| Spot | Dark variant | Light variant |
|---|---|---|
| amber | #f0b44c | #f5a623 |
| cyan | #8fd3e8 | #2bb5e6 |
| rose | #e3879e | #ef5b86 |

The light variants are vivid, not dark. In the light theme the dither is inverted, so a spot always sits inside a near-black field of ink dots, never on the light page; a dark color there reads as mud. They are not the light --accent, which stays #8a5a00 for underlines and focus on the light page.

Pick a spot color per image, to suit the picture. Keep a rough balance across any one page so no color dominates.

Type (--measure is 660px, the text column):
- --font-ui: "Atkinson Hyperlegible Mono", ui-monospace, monospace
- --font-prose: Baskerville, Georgia, serif. Use installed fonts.
- --text-small: 0.8125rem (13px): dates, meta, captions
- --text-ui: 0.875rem (14px): body of the interface, tile items, nav
- --text-name: 0.9375rem (15px): site name, section headings (h2) on inner pages
- --text-prose: 1.1875rem (19px) for posts. Entry bodies use 1.125rem (18px). Both use 1.5 line height.
- --text-title: 1.5rem (24px), line-height 1.25: page titles
- 18px (1.125rem), line-height 1.35, bold: entry headings (see "Entries")

Bold (700) is for headings only: page titles, section headings, entry headings, tile headings, the site name, the current nav section and the current table-of-contents title. Other item titles (homepage tiles, tracks, compositions) are regular weight in ink, with their meta in --muted. No uppercase labels, and no letter-spacing declarations anywhere.

## Layout
### Frame (every page)
- One centered block, 1220px at most, with 56px of padding above and below. On a 1440px screen the margins on both sides are equal (110px). The page itself keeps --pad at its sides, so narrower screens never touch the edge.
- Columns: a 200px sidebar, a 40px gap, then the content column (980px at full width).
- The sidebar sticks to the top (position: sticky; top: 56px; height: calc(100vh − 112px)). Top to bottom:
  - "Lucas Wang", bold, linking home.
  - The nav, one per line: Projects, Paper notes, Reads, Tidbits, Posts, Music. Tidbits appears only when there are visible entries. The current section is bold, with aria-current="page".
  - On any inner page with two or more h2 sections, the dot table of contents, nested under the current section.
  - Below the nav, 10px further down than the gap between nav rows: "CV" (to /cv) and "Google Scholar".
  - The theme toggle, pinned at the bottom: a framed button (below). Its label names the theme it switches to ("Light" or "Dark"), with aria-label "Switch to light theme" or "Switch to dark theme".
- The framed button (`.framed` in global.css), used by the theme toggle and the player's Previous and Next: a 1px solid --muted border (the only border on the site, besides the draft tag's dashed outline), square corners, 2px 10px padding, --text-small, --muted text. On hover and focus it previews the other theme: from dark it fills #e8e8e5 with #181818 text; from light it fills #171717 with #d6d6d2 text. The focus ring still applies.
- The footer ends the content column on every page, 64px below the content, at --text-small in --muted: "Lucas Wang" (bold, ink) and "© {year}" on the left; on the right GitHub, X, LinkedIn and Google Scholar from `site.links`, CV, the email address as text, and "High school portfolio" from `site.oldPortfolio`. Its links are --muted and underline on hover.
- Below 900px wide the sidebar becomes a bar at the top: the name on the left, the toggle on the right, the nav wrapping on the line below, then CV and Google Scholar. The table of contents is hidden.

### Links out
- `site.links` in src/site.ts: GitHub, X, LinkedIn, Google Scholar. `site.cv` is the CV on Google Drive.
- /cv redirects to `site.cv` through Astro's `redirects` (astro.config.mjs, which repeats the URL), so lwang.dev/cv works on the static GitHub Pages build. Links to /cv carry data-astro-reload so the client router doesn't try to swap in the redirect page.
- The Projects page has "Google Scholar" at the right of its Publications heading.

### Homepage
- The content column, 980px. Grid: 250px then three equal columns, 10px gaps, every row sized to its content; tiles in the same row stretch to equal height. The page is as tall as its content and scrolls like any other.
- Tiles are --panel blocks separated by the 10px gap of --bg. No borders or hairlines. Tile padding is 18px. Each tile has a bold heading that links to its page (Now has no page, so its heading is plain), then its items: a regular-weight title in ink plus a muted meta line.
- Tidbits, Paper notes, Posts and Reads show “View all {count}” at the right when the published count exceeds the tile’s limit. The count excludes drafts, even in preview. It uses muted 13px text with a thin underline. The heading and count form one link with a single tab stop. Hover or keyboard focus underlines both in the accent color.
- Placement:
  - Now and Tidbits share column 1 across rows 1–3. Now fills the space above Tidbits. Now shows the live sky (see "Motion"), the city switch, then the lines in `site.now`.
  - Tidbits shows up to two entries, newest first. Each title links to its anchor on /tidbits/ and has the optional margin text below it. The tile disappears when there are no visible entries.
  - Row 1: Projects across columns 2–3, with the Publications link at the right of its heading; Working to in column 4.
  - Row 2: Paper notes, Posts and Reads, one column each, up to 3 items each, newest first.
  - The Reads tile ends with a muted 13px line at the bottom of the tile: "Follow" (linking to /reads/#follow, which opens Favorite channels there), then each name in `site.follows`, comma-separated, linking out. Each name stays on one line.
  - Row 3: Music across columns 2–4.
- Projects shows its items in 3 columns, each with a dithered thumbnail above the text. Every project thumbnail is 88×88. Thumbnail and title are one link, so hovering either develops the image; only the title underlines.
- Working to: the heading "Working to", the music-wave image, then the track's title (ink) and artist (muted), all one link. With JS a click plays `workingTo` in the pop-up player; without it the link goes to /music/#working-to. The image is 192px wide so it fits the column at exact 2× scale.
- Music: Wanderer's Chronicles with its scoring ("For orchestra"), and "Inspirations", whose muted line lists `composers`, as many whole names as fit on one line.
- The four-column grid needs a window at least 1260px wide (so the Working to column fits its image). Narrower, tiles stack in the order Now, Tidbits, Projects, Working to, Paper notes, Posts, Reads, Music, and project thumbnails sit to the left of their text.

### Reading pages
- Every page that lists entries (Reads, Paper notes, Tidbits, Posts, Projects, Music) and every post. The content column becomes two columns: a text column of up to 660px, a 40px gap, and a 280px margin. The text column shrinks (`minmax(0, 660px)`) between 1100px and the 1280px where the frame reaches full width, so nothing scrolls sideways.
- Everything on these pages that isn't an entry or a post (page header, section headings, track lists, the video, citations) stays in the 660px column.
- The page title is bold at --text-title with a muted lede when present. Reading pages have 64px before the first entry or section. An individual post has 36px below its title.
- Posts: the text column holds the post; the margin holds the date at the top ("Written …" and "Edited …" when there are both). At 1100px and wider, each footnote is shown in the margin level with the line that references it (pushed down if it would overlap the one above), and the list at the end is hidden. Narrower, or without JS, footnotes stay at the end.
- Below 1100px the margin folds into the text column, and a post's date sits above its text.
- Reads has "Favorite channels" beside its header: the channels and newsletters in `site.follows`, in the margin column level with the page title (Page.astro's `head-margin` slot, on the same 660px + 40px + 280px grid as an entry). The heading is a 14px bold button with a small muted chevron; each item, 10px apart, is the name (ink, underlined in --muted, linking out) over a muted 13px line, "{kind} · {note}".
  - It starts closed: under the heading, the names alone, comma-separated (each linking out, each kept on one line; the line wraps between names). Clicking the heading opens it: the line swaps for the full list, the box's height tweens between the two over 240ms (none under reduced motion). The chevron flips while open.
  - At 1100px and wider the slot takes no height, so the header is only as tall as the title and lede whatever the box holds: the box hangs into the margin column, and the first entry's margin note is kept at least 40px below it by a margin-top, which tweens over the same 240ms as the box. Closed, the names line ends well above the note, so the note stays level with its heading; open, the note moves down while the text column stays put. That desync is accepted, since the reader asked for it. The note still sticks as usual. Narrower, opening pushes the first entry down.
  - It opens by itself when reached through /reads/#follow (the homepage's Follow link), and stays open without JS (then the slot takes its full height, as there is no script to move the note).
  - Below 1100px it folds under the lede, 24px down. It has no table-of-contents row.
- A page's lede is optional: Reads, Tidbits, Posts and Music have one; Projects and Paper notes don't.
- A post can have one dither up to 280px wide under its date, with 20px between them. Sidenotes start at least 16px below both. On narrow screens the image follows the date above the prose.
- Post paragraphs have 1em between them. Use italics for occasional terms. Post h2s are 18px mono. Inline code and chord notation use 15px mono over a 14% accent tint. Short examples stay together and long ones wrap within the column. Code blocks sit on --panel at --text-small.

### Entries
src/components/Entry.astro, used for every list of entries: Reads and Paper notes (through ReadList.astro), Tidbits, the Posts index, Projects (main and Earlier) and Writing on the Music page.
- Each entry is one grid row with an `id` anchor: heading and body in the text column, the margin note in the margin column beside them.
- Two variants, decided by whose words they are:
  - Response (Reads, Paper notes): someone else's work, with my take on it. The heading is `<span class="on">On</span> “{title}”`: "On" regular weight in --muted, the quoted title bold in ink, with curly quotation marks. The font has no italics, so the quotation marks are what mark it as a title. The margin: the author (ink, 14px), a muted date line (13px), and the source's domain (its hostname without "www."), muted and underlined, linking to the source.
  - Own (Tidbits, Posts, Projects, Music writing): my own work. The heading is the plain title, bold in ink, with no "On" and no quotation marks; on the Posts index it links to the post. The margin: the date or years, then any links, one per line. Anything an entry doesn't have is left out.
- The Posts index and homepage show each post’s `written` date when present and fall back to `date`. Both lists sort by the displayed date, newest first.
- Tidbits shows each `##` section of src/content/tidbits.md in full, in file order, newest at the top. The title links to its own anchor. An optional italic line at the start of the note appears as plain text in the margin, usually the topic and date.
- The date line on Reads follows the entry's `kind` (src/content.config.ts: article, talk, interview or podcast; article by default): "Read Dec 11, 2026", "Talk, watched …", "Interview, watched …", "Podcast, listened …". Paper notes always read "Read {date}".
- Heading: 18px, line-height 1.35, and it may run the full text column. An entry directly in a page is an h2 (a table-of-contents target); one inside a section (Music's Writing, Projects' Earlier) is an h3.
- Entry bodies use 18px prose capped at 60ch, 16px below the heading. Blockquotes keep --quote and upright prose, indented 22px.
- Margin notes stick. At 1100px and wider each note is `position: sticky; top: 56px; align-self: start` inside its own entry's row, level with the heading: it follows a long entry down the page and leaves when the entry ends, so it never overlaps the next note.
- Below 1100px nothing sticks, and the margin folds under the heading as one muted line, its parts separated by commas; a project's links follow on their own lines, since their labels can contain commas.
- Draft entries with no take show only the Draft tag, no placeholder. Drafts are marked with a muted, dashed 1px outline and the word "Draft" in muted. Never use the accent or a spot color for drafts.

### Section headings and separators
- Section headings (h2) on inner pages are 15px bold with 16px below them, and nothing above. On Projects, Publications and Earlier are sections and each main project is an entry; on Music each part is a section.
- No dot row sits above any heading. Between consecutive entries, and between consecutive sections, there is one dotted rule instead (src/components/Rule.astro, `.rule` in global.css): 72px above it, 32px below it to the next heading, and nothing above the first entry or section.
- The rule spans the text column only, never the margin, so a margin note stays beside its entry rather than inside a box: 132 dots (658px) in the 660px column. It is drawn like a table-of-contents row, in --rule, with aria-hidden="true".
- A post's sections are its "## " headings, so each one but the post's first element draws the same rule above itself (`.prose h2::before`).

### Whole dots
- Every dot row and rule ends on a complete dot. Dots are 3px on a 5px pitch, so every width is 5n − 2 for a whole number of dots n. All the arithmetic is in src/lib/dots.js.
- Table-of-contents rows: the proportional length rounded to a whole number of dots, 4 at least and 28 (138px) for the longest (`proportionalDots`). On hover they shrink to 6 dots (28px).
- Rules: n = floor((column width + 2) / 5) (`fitDots`). They are built at 658px for the 660px column; wherever the column is narrower (below 1100px, or between 1100px and 1280px) a ResizeObserver set up in Page.astro refits each one on load and on every resize.

### Dot table of contents
- In the sidebar on any inner page with two or more sections: Reads, Paper notes and Tidbits (one row per entry), a post (one row per h2; the footnotes' own heading is left out), Music (one per section) and Projects (Publications, one per main project, then Earlier). These are the only proportional dot rows on the site.
- A row is a link to the entry's anchor, with aria-label set to its title. It is drawn as a 3px-tall row of --muted dots on a 5px pitch (a repeating radial-gradient, the same one the rules use).
- Each row's width is proportional to its entry's or section's text length, in whole dots (see "Whole dots").
- As the page scrolls, the row for the entry at the middle of the viewport turns --accent (aria-current="location"). An IntersectionObserver watches the entries; no scroll listeners.
- On hover or focus anywhere in the table, the rows shrink to 28px and each shows its title at --text-small, cut off with an ellipsis at the sidebar's width: the current one bold and ink, the others muted. With reduced motion, this happens without a transition.

## Links and focus
- Links are --ink with no underline. On hover they get an underline: text-decoration-color var(--accent), 2px thick, 3px offset.
- Exception: links inside prose (post bodies, project write-ups, Reads and Papers takes) keep a 1px --muted underline at rest, so they are not marked by color alone. On hover it becomes the 2px accent underline.
- An entry's margin links (a project's papers, repository and site) also keep that 1px --muted underline at rest. They form a vertical list, one per line, because their labels can contain commas and would run together on one line.
- A link to a code repository is always labeled "Repository", never "Code".
- :focus-visible gets a 2px solid var(--accent) outline with a 2px offset.

### External links
- Every link that leaves the site ends in the external-link icon: a 9×9 pixel box with an arrow leaving its top-right corner (`a[href^="http"]::after` and the /cv link, in global.css). That covers Reads and Paper notes sources, project links and citations, Google Scholar, the playlists, the sidebar's CV and Google Scholar, the footer, and links in prose.
- It is drawn behind two no-break spaces at the end of the link text, so the link's underline (at rest or on hover) runs under the icon too, and the icon never wraps onto a line alone. Its bottom sits on the text baseline. It is hidden from screen readers.
- Ink links get an ink icon; muted links (the footer, a Reads source) set `--ext` to the muted one. The icons are inline SVGs in global.css, one per color per theme.
- Not on the Working to and Favorites track lists: with JS they play in the pop-up player and don't leave the page.

## Dithering
- Sources live in src/assets/dither-src/. Choose a color or grayscale PNG, JPG or WebP. Apply camera orientation before resizing and use luminance for the dots. Transparent pixels produce no dots.
- Each image has an entry in dither.config.json: { name, source, width, scale, method, spot, threshold }.
  - width: output width in source pixels. Resize the source to this width first.
  - scale: display magnification, an integer 1 or 2.
  - method: "fs" (Floyd–Steinberg) or "bayer" (8×8 ordered).
  - spot: "amber", "cyan", "rose" or null.
  - threshold: 0–1. Pixels brighter than this become spot pixels.
  - spotMap (optional): a grayscale image in dither-src/, resized to the output. Its value (0–1) is the share of the dots there that take the spot color, and it replaces the threshold, so color can fade across a shape without changing its dots. Which dots get the color follows the Bayer cell offset by (3, 5), so they spread evenly in both methods.
- Output for each image, at width × scale with nearest-neighbor upscaling, as transparent PNG:
  - <name>-dark.png: dither the luminance g. Dots are --ink (dark). Dots where g > threshold get the spot's dark variant.
  - <name>-light.png: dither the inverted luminance 1 − g, so the image reads as a positive on a light background. Dots are --ink (light). Then, wherever the dark variant has a spot pixel, set that pixel to the spot's light variant. A highlight shows as the same colored shape in both themes.
- Render with <img width height> at the displayed size and image-rendering: pixelated. Never scale with CSS by a non-integer factor. The same holds for the live canvases that replace them (see "Motion").
- The dithering is one module of pure functions over typed arrays, src/lib/dither-core.js, used by both scripts/dither.mjs and the browser, so the static images and the live canvases can't drift apart.
- The script also writes each image's resized grayscale source to public/images/dithered/src/<name>.png (gray in RGB, alpha strictly 0 or 255) for the canvases to dither live, and its spot map, if any, to <name>-spot.png.
- The waveform (music-wave and player-wave) uses a spot map made from its own brightness (music-wave-spot.png): no rose below gray 0.55, easing up to 60% of the dots at full brightness, so each bright patch is a thinning scatter of rose over about the area the old solid patch covered. The player shifts the map along with the image as it scrolls.
- The Honing logo uses a spot map (honing-logo-spot.png): over the whole H, the share of cyan dots falls off radially from the H's top-right corner, from all of them there to 15% at 60px and beyond, so the top of the right bar is solid cyan and the bottom of the left bar barely tinted. 57% of the H's dots are cyan in all.
- Don't dither video thumbnails or other photos for small slots: at 88px a photo turns into an unreadable mosaic. Dithers need a shape that reads at a glance (a logo, a torus, a waveform, hills).

## Music data
- `workingTo` in src/music.ts is edited by hand every few weeks: { title, artist, url }. Nothing about it is typed anywhere else.
- `queue` follows `workingTo` in the Working to list: { title, artist, url } each, with titles shortened by hand from YouTube's.
- `music.favorites` are { title, composer, url }. `composers` renders as "Inspirations" on the homepage and the music page; `genres` renders on the music page only. Each composition's `scoring` is its muted line on the homepage.
- `playerLists` builds the two lists the player plays from, "working-to" ([workingTo, ...queue]) and "favorites", keeping only entries with a YouTube URL.

## Music page
Sections, each an h2 with a rule between it and the one before: Working to, Compositions, Writing (only while it has entries to show), Favorites, Inspirations, Playlists.
- Working to and Favorites are track lists (src/components/TrackList.astro): one line per track, a pixel ring, the title in ink, then ", " and the artist in muted. A long line wraps under the title's start, not under the ring. No subheads or grouping.
  - The ring is a 5×5 pixel ring at 2px per pixel, an inline 10×10 SVG with shape-rendering="crispEdges": the path `M1 0h3v1H1zM0 1h1v3H0zM4 1h1v3H4zM1 4h3v1H1z` in --muted. The track the player has loaded gets the filled shape `M1 0h3v1h1v3H4v1H1V4H0V1h1z` in --accent, and aria-current="true".
  - Each line links to its YouTube video; with JS a click plays it in the pop-up player instead.
- Writing: Entry.astro entries (own variant, h3), with no margin note.
- Compositions: each piece's YouTube embed at the column's width, its title in ink and its note in muted under it.
- Inspirations: the composers line, then a muted --text-small line "Genres: …".
- Playlists: a plain list of links, no rings.

## Player
The pop-up player, src/components/Player.astro, rendered once in Base.astro.
- Opened by the homepage Working to tile and any Working to or Favorites entry on the music page. Each keeps its href (/music/#working-to or the YouTube URL) for readers without JS; with JS a plain click is taken over, and modified clicks (new tab) still follow the link.
- Fixed 24px from the bottom-right corner, 380px wide, 12px padding, on --panel-hover. No border, shadow or rounded corners. Below 600px wide it spans the width less 16px on each side and sits on the bottom edge.
- Inside, top to bottom, 12px apart:
  - The player-wave image (104×40) on the left; on the right a 32px close button with a 5×5 pixel "x" (10px, --muted, ink on hover), aria-label "Close player".
  - The YouTube embed at exactly 356×200, YouTube's minimum for an embedded player. It is never smaller, hidden or covered; on a narrow window it stays 356×200, centered. YouTube's own controls are on (they are how a track is paused), and it loads from youtube-nocookie.com.
  - The text on the left, stacked and left-aligned: a muted --text-small line naming the list ("Working to" or "Favorites"), the title in ink, the artist in muted. Previous and Next on the right, as framed buttons.
- Previous and Next move through the list the track came from, wrapping around; the end of a track plays the next. Close stops playback and hides the window.
- While it's open, the page gets bottom padding as tall as the window, so the footer can scroll clear of it.
- role="region", aria-label "Music player", and a visually hidden aria-live="polite" line that announces "Now playing: {title}, {artist}" when the track changes. It doesn't trap focus.
- Across pages: Base.astro has Astro's <ClientRouter />, and the player has transition:persist, so the same element and the same iframe move to each new page and the music keeps playing. Play state and track changes come from the YouTube IFrame API, loaded the first time the player opens.
- Without JS the player never appears.

## Page scripts and navigation
- With the ClientRouter, a bundled script runs once per visit. Every page script registers through `onPage` (src/lib/page.js): it runs on each `astro:page-load` and its cleanups run on `astro:before-swap`. That covers the sky, the torus and the developing images, the table-of-contents observer, the theme toggle, a post's sidenotes, and the player's trigger links and playing marks.
- The router copies each new page's <html> attributes over the old ones, so the inline theme script in Base.astro also sets the current theme on the incoming page before the swap. The theme never flashes on navigation.
- Page changes have no transition animation (`transition:animate="none"` on <html>).

## Tab icon
- public/favicon.svg, favicon-32.png, favicon-16.png and apple-touch-icon.png (180px, drawn on a 45px grid at 4×), from the bitmaps in docs/icons/. The SVG is the 32px bitmap as one <rect> per run of same-colored pixels, shape-rendering="crispEdges", viewBox "0 0 32 32".
- Linked in Base.astro in that order: the SVG, the 32 and 16 PNGs, then apple-touch-icon.
- The same icon in both themes and at every time of day.

## Link previews
- scripts/og.mjs, run by `prebuild`, draws 1200×630 PNGs with satori and @resvg/resvg-js in Atkinson Hyperlegible Mono (the @fontsource files): public/og/site.png, and public/og/posts/<id>.png for each post (drafts only with SHOW_DRAFTS=1). public/og/ is generated and not committed.
- Background #171717, 64px padding. A left column of text in #d6d6d2, muted text in #8f8f8a. On the right the hills scene, 600×400, vertically centered: now-hills dithered at 300×200 with Floyd–Steinberg and the amber spot through dither-core.js (the dark variant), scaled 2× nearest-neighbor.
- Site: "Lucas Wang" 56px bold at the bottom of the upper area, "CS and math at Yale. ML research and orchestral composition." under it at 24px muted, "lwang.dev" at the bottom at 20px muted.
- Posts: "Lucas Wang, Posts" at the top (20px muted); the title at 48px bold, stepped down to 40px and then 34px if it would take more than 3 lines; the date at 22px muted; "lwang.dev" at the bottom.
- Base.astro sets og:title, og:description, og:image (absolute, from the `site` URL in astro.config.mjs), og:url and twitter:card=summary_large_image. Posts use their own image; every other page uses the site image.

## Motion
Every behavior here follows docs/motion-prototype.html, which is the reference. Under `prefers-reduced-motion: reduce`, no tween or spin runs: the end state appears at once.

- Tile hover: a homepage tile's background goes to --panel-hover over 120ms. Tiles never become links; only their contents are.
- Images develop. With JS, each dithered image is redrawn on a <canvas> that replaces its build-time <img> (which stays the fallback without JS).
  - At rest an image is drawn at exposure 0.72: a pixel is on when gray × exposure clears the threshold (the Bayer cell, or 0.5 with Floyd–Steinberg error diffusion).
  - On hover or focus of the image's link (or the image itself, where it has no link), exposure goes to 1.0 over 300ms in 6 discrete steps, and back down on leave.
  - Spot pixels appear only once exposure is above 0.97, so the color arrives last.
  - In the light theme the inverted rule from "Dithering" applies, at the same exposure.
- The ModelLabs torus is raymarched live at 88×88 and dithered every frame. It spins only while hovered (1.4 rad/s), and its frame loop stops on leave. At rest no requestAnimationFrame loop runs anywhere on the page.
- The player's waveform (player-wave, 104×40 at scale 1, Floyd–Steinberg, rose spot): while a track plays it scrolls left continuously (24 image pixels a second, wrapping) and is dithered again every frame, at exposure 1. When playback pauses or the player closes the loop stops and it rests at exposure 0.72. Under reduced motion it never scrolls.
- The sky, in the Now tile (src/lib/sky.js, src/components/Sky.astro):
  - Procedural hills, the sun at its real position for the current time, and the moon opposite it. 105×75 pixels at scale 2, Floyd–Steinberg. The hills cover either body near the horizon.
  - The sun comes from the solar formula in `sunPos`, projected with azimuth across the frame (due south at the center) and elevation up from a horizon at 56% of the height, kept inside the frame.
  - The moon is opposite the sun: it rises as the sun sets, crosses the frame left to right through the night on an arc (highest at the middle of the night) and sets as the sun rises. Its place is the fraction of the night gone by, so it is never up in daytime and the two are never up together. Only its phase is real (from `moonPos`).
  - The sun is a disc of radius H×0.13 in the amber spot.
  - The moon is a disc of radius H×0.11. Its phase comes from its elongation from the sun: lit on the right while waxing, on the left while waning. The lit part is solid cyan; the dark side is sparse ink dots (gray 0.2), so the whole disc reads. In the light theme the dots use the light ink and the cyan its light variant.
  - Under the picture, the city label is just two buttons, "New Haven" and "Bay Area" (aria-pressed), with a muted "|" between. New Haven is the default; the choice is remembered in localStorage. Switching cities slides the sun over 700ms (the short way round in azimuth), and the moon along its arc when it is up in both cities.
  - Hovering or focusing the picture lights whichever body is up: amber dots scatter around the sun, or cyan dots around the moon, denser closer in (no solid ring). A body that's down is never lit.
  - A muted caption about the lit body, in the city's time zone: "2:01 pm. Sun 23° up, sets 4:52 pm." or "10:00 pm. Moon up, waxing, 26% lit, sets 7:11 am." The moon sets when the sun rises. Two lines are reserved for it so the tile doesn't move.
  - At night the sky darkens and a few fixed stars appear.
  - It redraws once a minute while the page is open, on a timer.
  - Without JS it is the static now-hills image, and the city buttons stay hidden.
- The theme toggle and links don't change.

## Do not
- Rounded corners, shadows, gradients, glass effects, card hover lifts.
- Uppercase eyebrow labels, decorative numbering, arrows appended to links (the one exception is the external-link icon, above).
- Hairline dividers between tiles.
- Colored prose or decoration beyond the accent uses listed above.
