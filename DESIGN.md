# lwang.dev design

A neutral, quiet interface. Character comes from 1-bit dithered images, with a little color inside them. The interface itself has almost no color.

## Principles
- Neutral greys only in the interface. No tinted backgrounds, gradients, shadows or rounded corners.
- One typeface: Atkinson Hyperlegible Mono, for everything, including long-form prose. Small, calm sizes.
- Images are 1-bit dithers, shown at exact pixel scale. Each image may carry one spot color, in its brightest areas only.
- One interaction color (accent), used for hover underlines, focus rings and the current row of the dot table of contents. It is never used for text or fills.
- No motion except what answers an action (hover, focus, a click). The sky's once-a-minute update is a redraw, not an animation. See "Motion".

## Tokens
| Token | Dark (default) | Light | Use |
|---|---|---|---|
| --bg | #171717 | #e8e8e5 | Page background |
| --panel | #202020 | #f4f4f2 | Tiles, code blocks |
| --panel-hover | #262626 | #ebebe8 | A homepage tile under the pointer |
| --ink | #d6d6d2 | #181818 | Text, image dots |
| --muted | #8f8f8a | #5e5e5a | Dates, meta, captions |
| --accent | #f0b44c | #8a5a00 | Hover underline, focus ring, current table-of-contents row |
| --quote | #b4b4af | #4f4f4b | Blockquote text (8.6:1 and 6.7:1 on --bg) |

Spot colors are used only inside dithered images and are baked in by the script. They are not CSS tokens.

| Spot | Dark variant | Light variant |
|---|---|---|
| amber | #f0b44c | #8a5a00 |
| cyan | #8fd3e8 | #1f6f8a |
| rose | #e3879e | #a83a5a |

Pick a spot color per image, to suit the picture. Keep a rough balance across any one page so no color dominates.

Type (--measure is 660px, the text column):
- --font-ui: "Atkinson Hyperlegible Mono", ui-monospace, monospace
- --text-small: 0.8125rem (13px): dates, meta, captions
- --text-ui: 0.875rem (14px): body of the interface, tile items, nav
- --text-name: 0.9375rem (15px): site name, prose h2
- --text-prose: 0.9375rem (15px), line-height 1.65: post bodies, project summaries, and Reads and Paper notes takes
- --text-title: 1.5rem (24px), line-height 1.25: page titles
- 17px (1.0625rem): entry titles on Reads and Paper notes

Bold (700) marks item titles and headings. Everything else is 400. No uppercase labels, and no letter-spacing declarations anywhere.

## Layout
### Frame (every page)
- One centered block, 1220px at most, with 56px of padding above and below. On a 1440px screen the margins on both sides are equal (110px). The page itself keeps --pad at its sides, so narrower screens never touch the edge.
- Columns: a 200px sidebar, a 40px gap, then the content column (980px at full width).
- The sidebar sticks to the top (position: sticky; top: 56px; height: calc(100vh − 112px)). Top to bottom:
  - "Lucas Wang", bold, linking home.
  - The nav, one per line: Projects, Paper notes, Reads, Posts, Music. The current section is bold, with aria-current="page".
  - On Reads, Paper notes and post pages, the dot table of contents, nested under the current section.
  - The theme toggle, pinned at the bottom: a small framed button with a 1px solid --muted border (the only border on the site, besides the draft tag's dashed outline), square corners, 2px 10px padding, --text-small, --muted text. Its label names the theme it switches to ("Light" or "Dark"), with aria-label "Switch to light theme" or "Switch to dark theme". On hover and focus it previews that theme: from dark it fills #e8e8e5 with #181818 text; from light it fills #171717 with #d6d6d2 text. The focus ring still applies.
- The footer ends the content column on every page, 64px below the content, at --text-small in --muted: "Lucas Wang" (bold, ink) and "© {year}" on the left; on the right GitHub, X and LinkedIn from `site.links`, the email address as text, and "High school portfolio" from `site.oldPortfolio`. Its links are --muted and underline on hover.
- Below 900px wide the sidebar becomes a bar at the top: the name on the left, the toggle on the right, the nav wrapping on the line below. The table of contents is hidden.

### Homepage
- The content column, 980px. Grid: 250px then three equal columns, 10px gaps, every row sized to its content; tiles in the same row stretch to equal height. The page is as tall as its content and scrolls like any other.
- Tiles are --panel blocks separated by the 10px gap of --bg. No borders or hairlines. Tile padding is 18px. Each tile has a bold heading that links to its page (Now has no page, so its heading is plain), then its items: a bold title plus a muted meta line.
- Placement:
  - Now: column 1, rows 1–3. The live sky (see "Motion"), the city switch, then the lines in `site.now`, the first of which is "First-year at Yale studying computer science and math."
  - Row 1: Projects across columns 2–3, with the Publications link at the right of its heading; Working to in column 4.
  - Row 2: Paper notes, Posts and Reads, one column each, up to 3 items each, newest first.
  - Row 3: Music across columns 2–4.
- Projects shows its items in 3 columns, each with a dithered thumbnail above the text. Every project thumbnail is 88×88. Thumbnail and title are one link, so hovering either develops the image; only the title underlines.
- Working to: the heading "Working to", the music-wave image, then the track's title (bold) and artist (muted), all one link to the music page's player (/music/#working-to). The image is 192px wide so it fits the column at exact 2× scale.
- Music: Wanderer's Chronicles with its scoring ("For orchestra"), and "Inspirations", whose muted line lists `composers`, as many whole names as fit on one line.
- The four-column grid needs a window at least 1260px wide (so the Working to column fits its image). Narrower, tiles stack in the order Now, Projects, Working to, Paper notes, Posts, Reads, Music, and project thumbnails sit to the left of their text.

### Reading pages: Reads, Paper notes, posts
- The content column becomes two columns: 660px of text, a 40px gap, and a 280px margin.
- The page title at --text-title, bold; the lede, if any, muted under it; then 64px before the first entry.
- Reads and Paper notes: each entry is one grid row, with an id anchor.
  - Text column: the title, bold at 17px, then the take.
  - Margin, aligned to the top of the title: the author (ink, 14px), "Read {Mon D, YYYY}" (muted, 13px), and the source's domain (its hostname without "www."), muted and underlined, linking to the source.
  - 64px between entries. No dividers.
  - Draft entries with no take show only the Draft tag, no placeholder.
- Posts: the text column holds the post; the margin holds the date at the top ("Written …" and "Edited …" when there are both). At 1100px and wider, each footnote is shown in the margin level with the line that references it (pushed down if it would overlap the one above), and the list at the end is hidden. Narrower, or without JS, footnotes stay at the end.
- Below 1100px the margin folds into the text column: an entry's margin lines become one muted line under its title, separated by commas, and a post's date sits above its text.
- Blockquotes keep the mono face with no italics, indented 22px, in --quote.
- Other inner pages (Projects, Posts list, Music) are one 660px column. A page's lede is optional: Reads, Posts and Music have one; Projects and Paper notes don't.
- Prose uses --text-prose; its h2s use --text-name, bold. Code blocks sit on --panel at --text-small.
- Drafts are marked with a muted, dashed 1px outline and the word "Draft" in muted. Never use the accent or a spot color for drafts.

### Dot table of contents
- In the sidebar on Reads and Paper notes (one row per entry) and on a post (one row per h2; the footnotes' own heading is left out).
- A row is a link to the entry's anchor, with aria-label set to its title. It is drawn as a 3px-tall row of --muted dots on a 5px pitch (a repeating radial-gradient; the one gradient on the site).
- Each row's width is proportional to its entry's or section's text length: 16px at least, 140px for the longest.
- As the page scrolls, the row for the entry at the middle of the viewport turns --accent (aria-current="location"). An IntersectionObserver watches the entries; no scroll listeners.
- On hover or focus anywhere in the table, the rows shrink to 28px and each shows its title at --text-small, cut off with an ellipsis at the sidebar's width: the current one bold and ink, the others muted. With reduced motion, this happens without a transition.

## Links and focus
- Links are --ink with no underline. On hover they get an underline: text-decoration-color var(--accent), 2px thick, 3px offset.
- Exception: links inside prose (post bodies, project write-ups, Reads and Papers takes) keep a 1px --muted underline at rest, so they are not marked by color alone. On hover it becomes the 2px accent underline.
- Links under an entry (a project's papers, code and site) and entry titles that go to another site (the Earlier projects) also keep that 1px --muted underline at rest. A project's links form a vertical list, one per line, because their labels can contain commas and would run together on one line.
- :focus-visible gets a 2px solid var(--accent) outline with a 2px offset.

## Dithering
- Sources live in src/assets/dither-src/. They are grayscale PNG, JPG or WEBP. Alpha is respected: transparent pixels produce no dots.
- Each image has an entry in dither.config.json: { name, source, width, scale, method, spot, threshold }.
  - width: output width in source pixels. Resize the source to this width first.
  - scale: display magnification, an integer 1 or 2.
  - method: "fs" (Floyd–Steinberg) or "bayer" (8×8 ordered).
  - spot: "amber", "cyan", "rose" or null.
  - threshold: 0–1. Pixels brighter than this become spot pixels.
- Output for each image, at width × scale with nearest-neighbor upscaling, as transparent PNG:
  - <name>-dark.png: dither the luminance g. Dots are --ink (dark). Dots where g > threshold get the spot's dark variant.
  - <name>-light.png: dither the inverted luminance 1 − g, so the image reads as a positive on a light background. Dots are --ink (light). Then, wherever the dark variant has a spot pixel, set that pixel to the spot's light variant. A highlight shows as the same colored shape in both themes.
- Render with <img width height> at the displayed size and image-rendering: pixelated. Never scale with CSS by a non-integer factor. The same holds for the live canvases that replace them (see "Motion").
- The dithering is one module of pure functions over typed arrays, src/lib/dither-core.js, used by both scripts/dither.mjs and the browser, so the static images and the live canvases can't drift apart.
- The script also writes each image's resized grayscale source to public/images/dithered/src/<name>.png (gray in RGB, alpha strictly 0 or 255) for the canvases to dither live.
- Don't dither video thumbnails or other photos for small slots: at 88px a photo turns into an unreadable mosaic. Dithers need a shape that reads at a glance (a logo, a torus, a waveform, hills).

## Music data
- `workingTo` in src/music.ts is edited by hand every few weeks: { title, artist, url }. Nothing about it is typed anywhere else.
- `queue` in src/music.ts is the player's backfill after `workingTo`: { title, artist, url } each, with titles shortened by hand from YouTube's.

## Music page player
"Working to" is the first section of the music page (src/components/Player.astro), id "working-to".
- A YouTube player for [workingTo, ...queue]. The video and its controls are one block, at most 480px wide and centered in the column. Under the video: the title (bold) and artist (muted); then one line with the elapsed time, a dotted progress bar you can drag (ink dots up to the playhead, sparser muted dots after it, a 4×16 square playhead, a native range input underneath for keyboard and screen readers) and the total time, both times in muted --text-small and blank until YouTube reports the length; then "Previous", "Play"/"Pause" (bold ink) and "Next" as plain text buttons.
- Previous restarts the track when it is more than 3 seconds in, otherwise goes back one; Next and the end of a track go forward; both wrap around.
- Below the player block, at the column's full width, a "Queue" heading and one line per track: title on the left, artist in muted --text-small on the right. The playing track's title is bold, the rest regular weight (and aria-current marks it). Clicking one plays it.
- YouTube's terms require the video to stay visible and at least 200×200, so it is never hidden, covered or audio-only: it is 16:9 at the player block's width (480px at most, full width on phones), with a 200px minimum height. YouTube's own controls are off (controls: 0), and it loads from youtube-nocookie.com.
- The position updates on a 250ms timer while playing, never a frame loop.
- Without JS, or until YouTube's player is ready, only the queue shows, as plain links to the videos.
- The video itself is in full color, like the composition embeds below it; it is YouTube's content, not one of the site's images.
- `composers` renders as "Inspirations" on the homepage and the music page. `also` renders on the music page only, as a muted "Also: …" line under Inspirations.
- Each composition's `scoring` is its muted line on the homepage.

## Motion
Every behavior here follows docs/motion-prototype.html, which is the reference. Under `prefers-reduced-motion: reduce`, no tween or spin runs: the end state appears at once.

- Tile hover: a homepage tile's background goes to --panel-hover over 120ms. Tiles never become links; only their contents are.
- Images develop. With JS, each dithered image is redrawn on a <canvas> that replaces its build-time <img> (which stays the fallback without JS).
  - At rest an image is drawn at exposure 0.72: a pixel is on when gray × exposure clears the threshold (the Bayer cell, or 0.5 with Floyd–Steinberg error diffusion).
  - On hover or focus of the image's link (or the image itself, where it has no link), exposure goes to 1.0 over 300ms in 6 discrete steps, and back down on leave.
  - Spot pixels appear only once exposure is above 0.97, so the color arrives last.
  - In the light theme the inverted rule from "Dithering" applies, at the same exposure.
- The ModelLabs torus is raymarched live at 88×88 and dithered every frame. It spins only while hovered (1.4 rad/s), and its frame loop stops on leave. At rest no requestAnimationFrame loop runs anywhere on the page.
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
- Uppercase eyebrow labels, decorative numbering, arrows appended to links.
- Hairline dividers between tiles.
- Color in the interface beyond the accent on hover and focus.
