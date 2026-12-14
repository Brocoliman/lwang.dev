# lwang.dev design

A neutral, quiet interface. Character comes from 1-bit dithered images, with a little color inside them. The interface itself has almost no color.

## Principles
- Neutral greys only in the interface. No tinted backgrounds, gradients, shadows or rounded corners.
- One typeface: Atkinson Hyperlegible Mono, for everything, including long-form prose. Small, calm sizes.
- Images are 1-bit dithers, shown at exact pixel scale. Each image may carry one spot color, in its brightest areas only.
- One interaction color (accent), used for hover underlines and focus rings. It is never used for text or fills.
- No motion except what answers an action (hover, focus, a click). The sun's once-a-minute update is a redraw, not an animation. See "Motion".

## Tokens
| Token | Dark (default) | Light | Use |
|---|---|---|---|
| --bg | #171717 | #e8e8e5 | Page background |
| --panel | #202020 | #f4f4f2 | Tiles, code blocks |
| --panel-hover | #262626 | #ebebe8 | A homepage tile under the pointer |
| --ink | #d6d6d2 | #181818 | Text, image dots |
| --muted | #8f8f8a | #5e5e5a | Dates, meta, captions |
| --accent | #f0b44c | #8a5a00 | Hover underline, focus ring |

Spot colors are used only inside dithered images and are baked in by the script. They are not CSS tokens.

| Spot | Dark variant | Light variant |
|---|---|---|
| amber | #f0b44c | #8a5a00 |
| cyan | #8fd3e8 | #1f6f8a |
| rose | #e3879e | #a83a5a |

Pick a spot color per image, to suit the picture. Keep a rough balance across any one page so no color dominates.

Type (keep the existing --measure 40rem and --pad):
- --font-ui: "Atkinson Hyperlegible Mono", ui-monospace, monospace
- --text-small: 0.8125rem (13px): dates, meta, captions
- --text-ui: 0.875rem (14px): body of the interface, tile items, nav
- --text-name: 0.9375rem (15px): site name, prose h2
- --text-prose: 0.9375rem (15px), line-height 1.65: post bodies, project summaries, and Reads and Paper notes takes
- --text-title: 1.5rem (24px), line-height 1.25: page titles

Bold (700) marks item titles and headings. Everything else is 400. No uppercase labels, and no letter-spacing declarations anywhere.

## Layout
- Homepage: one screen on desktop (checked at 1280×720 and 1440×900).
  - Four columns: 260px, then three equal 1fr columns. Three rows: auto, minmax(0, 1fr), auto.
  - Tiles are --panel blocks separated by a 10px gap of --bg. There are no borders or hairlines, except the theme toggle's frame.
  - Now takes column 1 across all rows: the live sun (see "Motion"), then the lines in `site.now`, the first of which is "First-year at Yale studying computer science and math."
  - Row 1: Projects across columns 2–3, Elsewhere in column 4.
  - Row 2: Paper notes, Posts and Reads, one column each. The Paper notes heading links to /papers/.
  - Row 3: Music across columns 2–4.
  - Tile padding is 18px. Each tile has a bold heading that links to its page (Now and Elsewhere have no page, so their headings are plain), then its items: a bold title plus a muted meta line.
  - Row-2 tiles list up to 3 items, newest first. Row 2 takes whatever height is left, and an item that doesn't fit is dropped whole. Never show part of an item.
  - Projects shows its items in 3 columns, each with a dithered thumbnail above the text. Every project thumbnail is 88×88. Thumbnail and title are one link, so hovering either develops the image; only the title underlines.
  - Elsewhere is a vertical list of the outside links: GitHub, X, LinkedIn, Email, High school portfolio. They appear nowhere else on the homepage. Only Email has a muted line under it: the address itself, as text.
  - Music: the heading, then the music-wave image directly below it, then the items to the right of the image, starting right after it and following each other. Nothing is pushed to the far right.
  - Music items, all from src/music.ts: each composition with its scoring ("For orchestra"); "Inspirations", whose muted line lists `composers`, as many whole names as fit on one line; and "Working to", whose muted line "<title>, <artist>" links to the player on the music page (/music/#working-to), with the 1px muted underline at rest. The homepage has no player; it would not fit one screen.
  - Below 900px wide, tiles stack in the order Now, Projects, Elsewhere, Paper notes, Posts, Reads, Music, and project thumbnails sit to the left of their text.
- Header, on every page: only the site name (bold), then nav links and the theme toggle, right-aligned. It wraps on phones.
  - The theme toggle is a small framed button, set 24px further from the nav than the nav links are from each other. It has a 1px solid --muted border, square corners, 2px 10px padding, --text-small, and --muted text.
  - Its label names the theme it switches to ("Light" or "Dark"), with aria-label "Switch to light theme" or "Switch to dark theme".
  - On hover and focus it previews that theme: from dark it fills #e8e8e5 with #181818 text; from light it fills #171717 with #d6d6d2 text. The focus ring still applies.
- Inner pages: one column of 40rem.
  - On post pages at 1100px and wider, a 260px left column holds an "All posts" link and links to the post's h2 sections. Below that width, it disappears.
  - A page's lede (the muted line under its title) is optional: Posts and Music have one; Projects and Paper notes don't.
  - Draft Reads and Paper notes entries with no take show only the Draft tag, no placeholder.
  - Page titles use --text-title in the Mono face. Prose uses --text-prose, and its h2s use --text-name, bold.
  - Code blocks sit on --panel at --text-small.
- Drafts are marked with a muted, dashed 1px outline and the word "Draft" in muted. Never use the accent or a spot color for drafts.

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
- The sun, in the Now tile (src/lib/sun.js, src/components/Sun.astro):
  - Procedural hills and the sun at its real position for the current time, from the solar formula in `sunPos`. Azimuth maps across the frame with due south at the center; elevation maps up from a horizon at 56% of the height. 105×75 pixels at scale 2, Floyd–Steinberg; the sun's disc is the amber spot.
  - Under the picture: "Sun in" then two buttons, "New Haven" and "Bay Area" (aria-pressed), with a muted "|" between. New Haven is the default; the choice is remembered in localStorage.
  - Switching cities slides the sun to its new position over 700ms, the short way round in azimuth.
  - On hover or focus of the picture, amber dots scatter around the sun, denser closer in (no solid ring), and a muted caption appears in the city's time zone: "26° above the horizon at 1:23 pm, sets at 4:52 pm" or "Below the horizon at 9:10 pm, rises at 7:09 am". Two lines are reserved for it so the tile doesn't move.
  - At night the sky darkens and a few fixed stars appear.
  - It redraws once a minute while the page is open, on a timer.
  - Without JS it is the static now-hills image, and the city buttons stay hidden.
- The theme toggle and links don't change.

## Do not
- Rounded corners, shadows, gradients, glass effects, card hover lifts.
- Uppercase eyebrow labels, decorative numbering, arrows appended to links.
- Hairline dividers between tiles.
- Color in the interface beyond the accent on hover and focus.
