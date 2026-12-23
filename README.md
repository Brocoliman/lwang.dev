# lwang.dev

Personal site. Astro, deployed to GitHub Pages on every push to `main`.

## Run it

```sh
npm install
npm run dev        # http://localhost:4321, drafts visible
npm run build      # production build, drafts hidden
```

## Where things live

| What | File |
| --- | --- |
| Name, intro, Now lines, links | `src/site.ts` |
| Channels and newsletters I follow (Favorite channels beside the Reads title, Follow on the homepage) | `site.follows` in `src/site.ts` |
| Music page (pieces, writing, favorites, playlists) | `src/music.ts` |
| Projects | `src/content/projects/*.md` |
| Publications (citations on the Projects page) | `src/content/publications/*.md` |
| Paper notes | `src/content/papers/*.md` |
| Reads (essays and talks) | `src/content/reads/*.md` |
| Tidbits (words and concepts) | `src/content/tidbits.md` |
| Posts | `src/content/posts/*.md` |
| Colors and type | `src/styles/global.css` |
| Images | `public/images/` |

## Adding a Read or Paper

```md
---
title: Title of the piece
author: Author
url: https://...
read: 2026-12-14
kind: interview   # Reads only, optional: article (default), talk, interview or podcast
---

Your take, 2–4 sentences.
```

`kind` sets the margin's date line: "Read …", "Talk, watched …", "Interview, watched …" or "Podcast, listened …".

An entry with `draft: true` shows in `npm run dev` and stays off the live site. Remove the line when the take is written.

## Adding a tidbit

Put a new `##` heading and your note at the top of `src/content/tidbits.md`. The page follows file order. The first two visible notes also appear under Now on the homepage.

```md
## Zeugma

*Vocabulary · Dec 23, 2026*

“She lost her keys and her patience.” One verb does two jobs, one literal and one figurative.
```

The italic line is optional. To keep a note in draft, put `<!-- draft -->` immediately below its heading. Preview with `npm run dev` at `/tidbits/`. The heading gives the note its link (`/tidbits/#zeugma`).

## Adding a post

```md
---
title: Post title
date: 2026-12-20        # date published
written: 2026-07-23     # optional: journal date for a backlog post
summary: One line for the list page.
---
```

Leave a blank line between paragraphs. Use `*italics*` for terms and backticks for inline code or chords.

### Optional post image

Put a photo or drawing in `src/assets/dither-src/`. Color and grayscale PNG, JPEG and WebP files work. Add an entry to the array in `dither.config.json`.

```json
{ "name": "keyboard", "source": "keyboard.jpg", "width": 120, "scale": 2, "method": "fs", "spot": "amber", "threshold": 0.9 }
```

Use the name in the post’s frontmatter and describe the image.

```yaml
image: keyboard
imageAlt: Piano keys seen from above
```

Run `npm run dither` if the dev server is already running. Dev startup and builds do this automatically. The image sits under the date, above any sidenotes. Keep width × scale at or below 280px. Try `fs` for photos and `bayer` for regular dot patterns. Set `spot` to `null` for monochrome.

## Domain

`public/CNAME` holds `lwang.dev`. In the repo's Settings → Pages, set Source to "GitHub Actions", enter `lwang.dev` as the custom domain, and turn on Enforce HTTPS.
