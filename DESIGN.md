# lwang.dev design

A neutral, quiet interface. Character comes from 1-bit dithered images, with a little color inside them. The interface itself has almost no color.

## Principles
- Neutral greys only in the interface. No tinted backgrounds, gradients, shadows or rounded corners.
- One type family: Atkinson Hyperlegible Mono for the interface, headings and lists, and Atkinson Hyperlegible Next for long-form prose. Small, calm sizes.
- Images are 1-bit dithers, shown at exact pixel scale. Each image may carry one spot color, in its brightest areas only.
- One interaction color (accent), used for hover underlines and focus rings. It is never used for text or fills.
- No motion except what answers an action.

## Tokens
| Token | Dark (default) | Light | Use |
|---|---|---|---|
| --bg | #171717 | #e8e8e5 | Page background |
| --panel | #202020 | #f4f4f2 | Tiles, code blocks |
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
- --font-prose: "Atkinson Hyperlegible Next", system-ui, sans-serif
- --text-small: 0.8125rem (13px): dates, meta, captions
- --text-ui: 0.875rem (14px): body of the interface, tile items, nav
- --text-name: 0.9375rem (15px): site name, prose h2
- --text-prose: 1.0625rem (17px), line-height 1.65: post bodies and project summaries
- --text-title: 1.5rem (24px), line-height 1.25: page titles

Bold (700) marks item titles and headings. Everything else is 400. No uppercase labels, no letter-spacing tricks.

## Layout
- Homepage: one screen on desktop (checked at 1280×720 and 1440×900).
  - Four columns: 260px, 1fr, 1fr, 300px. Three rows: 1fr, 1fr, auto.
  - Tiles are --panel blocks separated by a 10px gap of --bg. There are no borders or hairlines anywhere.
  - Now takes column 1 across all rows. Projects and Papers take columns 2–3 in rows 1 and 2. Posts and Reads take column 4 in rows 1 and 2. Music takes columns 2–4 in row 3.
  - Tile padding is 18px. Each tile has a bold heading that links to its page, then 2–3 items: a bold title plus a muted meta line.
  - Projects shows its items in 3 columns, each with a dithered thumbnail above the text.
  - Below 900px wide, tiles stack in the order Now, Projects, Papers, Posts, Reads, Music, and project thumbnails sit to the left of their text.
- Header, on every page: site name (bold), a one-line description (muted), then nav links and the theme toggle, right-aligned. It wraps on phones.
- Inner pages: one column of 40rem.
  - On post pages at 1100px and wider, a 260px left column holds an "All posts" link and links to the post's h2 sections. Below that width, it disappears.
  - Page titles use --text-title in the Mono face. Prose uses --font-prose at --text-prose, and its h2s use the Mono face at --text-name, bold.
  - Code blocks sit on --panel at --text-small.
- Drafts are marked with a muted, dashed 1px outline and the word "Draft" in muted. Never use the accent or a spot color for drafts.

## Links and focus
- Links are --ink with no underline. On hover they get an underline: text-decoration-color var(--accent), 2px thick, 3px offset.
- Exception: links inside prose (post bodies, project write-ups, Reads and Papers takes) keep a 1px --muted underline at rest, so they are not marked by color alone. On hover it becomes the 2px accent underline.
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
- Render with <img width height> at the displayed size and image-rendering: pixelated. Never scale with CSS by a non-integer factor.

## Do not
- Rounded corners, shadows, gradients, glass effects, card hover lifts.
- Uppercase eyebrow labels, decorative numbering, arrows appended to links.
- Hairline dividers between tiles.
- Color in the interface beyond the accent on hover and focus.
