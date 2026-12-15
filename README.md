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

## Adding a post

```md
---
title: Post title
date: 2026-12-20        # date published
written: 2026-07-23     # optional: journal date for a backlog post
summary: One line for the list page.
---
```

## Domain

`public/CNAME` holds `lwang.dev`. In the repo's Settings → Pages, set Source to "GitHub Actions", enter `lwang.dev` as the custom domain, and turn on Enforce HTTPS.
