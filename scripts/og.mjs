// Link previews (DESIGN.md, "Link previews"): 1200×630 PNGs, drawn with satori and rendered with resvg.
// Writes:
//   public/og/site.png           every page but posts
//   public/og/posts/<id>.png     one per post (drafts only with SHOW_DRAFTS=1, as for the pages)
// The picture on the right is now-hills, dithered at 300×200 (Floyd–Steinberg, amber spot) through the same
// src/lib/dither-core.js as the site's images, then scaled 2× with nearest-neighbor.
import { readFile, readdir, mkdir, writeFile, rm } from 'node:fs/promises';
import sharp from 'sharp';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { parse } from 'yaml';
import { renderImage, grayFromRGBA } from '../src/lib/dither-core.js';

const OUT = 'public/og/';
const W = 1200, H = 630, PAD = 64, GAP = 48;
const SCENE = { w: 300, h: 200, scale: 2 };
const TEXT_W = W - 2 * PAD - GAP - SCENE.w * SCENE.scale; // the left column
const BG = '#171717', INK = '#d6d6d2', MUTED = '#8f8f8a';
const showDrafts = process.env.SHOW_DRAFTS === '1';

const fontDir = 'node_modules/@fontsource/atkinson-hyperlegible-mono/files/';
const fonts = [
  { name: 'Atkinson Hyperlegible Mono', weight: 400, style: 'normal', data: await readFile(`${fontDir}atkinson-hyperlegible-mono-latin-400-normal.woff`) },
  { name: 'Atkinson Hyperlegible Mono', weight: 700, style: 'normal', data: await readFile(`${fontDir}atkinson-hyperlegible-mono-latin-700-normal.woff`) },
];

// Same format as fmtDate in src/site.ts.
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** A satori element. */
const h = (type, style, ...children) => ({ type, props: { style, children: children.length === 1 ? children[0] : children } });
const text = (size, color, bold, content, extra = {}) =>
  h('div', { fontSize: size, color, fontWeight: bold ? 700 : 400, lineHeight: 1.25, ...extra }, content);

// The mono face's advance (em per character), measured once with satori itself: ten characters on a
// solid background, rasterized, and the background's width read back.
async function advance() {
  const svg = await satori(h('div', { display: 'flex' },
    h('div', { fontSize: 100, background: '#ff0000', color: '#ff0000', fontFamily: 'Atkinson Hyperlegible Mono' }, 'M'.repeat(10))),
  { width: 2000, height: 200, fonts });
  const { pixels, width } = new Resvg(svg).render();
  let right = 0;
  for (let x = 0; x < width; x++) if (pixels[(50 * width + x) * 4 + 3] > 0) right = x + 1;
  return right / 10 / 100;
}
const ADVANCE = await advance();

/** How many lines `s` wraps to at `size` in the text column, breaking at spaces like satori does. */
function lineCount(s, size) {
  const perLine = Math.floor(TEXT_W / (ADVANCE * size));
  let lines = 1, used = 0;
  for (const word of s.split(/\s+/)) {
    const need = used ? used + 1 + word.length : word.length;
    if (need <= perLine) used = need;
    else { lines += Math.ceil(word.length / perLine); used = word.length % perLine || perLine; }
  }
  return lines;
}

async function scene() {
  const { data, info } = await sharp('src/assets/dither-src/now-hills.png')
    .resize(SCENE.w, SCENE.h, { fit: 'cover' }).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { gray, opaque } = grayFromRGBA(data, info.width, info.height);
  const config = JSON.parse(await readFile('dither.config.json', 'utf8')).find((e) => e.name === 'now-hills');
  const rgba = renderImage({ gray, opaque, w: SCENE.w, h: SCENE.h, method: 'fs', spot: 'amber', threshold: config.threshold }, 'dark');
  const png = await sharp(Buffer.from(rgba.buffer), { raw: { width: SCENE.w, height: SCENE.h, channels: 4 } })
    .resize(SCENE.w * SCENE.scale, SCENE.h * SCENE.scale, { kernel: 'nearest' }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}
const SCENE_SRC = await scene();

/** The card: the left column's children, then the scene, vertically centered on the right. */
async function card(left, file) {
  const root = h('div', {
    width: W, height: H, padding: PAD, boxSizing: 'border-box', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    background: BG, fontFamily: 'Atkinson Hyperlegible Mono',
  },
    h('div', { width: TEXT_W, height: H - 2 * PAD, display: 'flex', flexDirection: 'column' }, ...left),
    { type: 'img', props: { src: SCENE_SRC, width: SCENE.w * SCENE.scale, height: SCENE.h * SCENE.scale } },
  );
  const svg = await satori(root, { width: W, height: H, fonts });
  await writeFile(file, new Resvg(svg, { fitTo: { mode: 'original' } }).render().asPng());
}

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}posts/`, { recursive: true });

// The site: name and line at the bottom of the upper area, the domain at the very bottom.
await card([
  h('div', { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 48 },
    text(56, INK, true, 'Lucas Wang'),
    text(24, MUTED, false, 'CS and math at Yale. ML research and orchestral composition.', { marginTop: 16, lineHeight: 1.4 }),
  ),
  text(20, MUTED, false, 'lwang.dev'),
], `${OUT}site.png`);

// Posts: the title at 48px, or 40px or 34px if it would take more than 3 lines.
const dir = 'src/content/posts/';
let count = 0;
for (const file of (await readdir(dir)).filter((f) => f.endsWith('.md'))) {
  const front = parse((await readFile(dir + file, 'utf8')).match(/^---\n([\s\S]*?)\n---/)[1]);
  if (front.draft && !showDrafts) continue;
  const size = [48, 40, 34].find((s) => lineCount(front.title, s) <= 3) ?? 34;
  await card([
    text(20, MUTED, false, 'Lucas Wang, Posts'),
    h('div', { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' },
      text(size, INK, true, front.title, { lineHeight: 1.2 }),
      text(22, MUTED, false, fmtDate(front.date), { marginTop: 20 }),
    ),
    text(20, MUTED, false, 'lwang.dev'),
  ], `${OUT}posts/${file.replace(/\.md$/, '')}.png`);
  count++;
}
console.log(`og: site and ${count} posts → ${OUT} (text column ${TEXT_W}px, ${Math.floor(TEXT_W / (ADVANCE * 48))} characters a line at 48px)`);
