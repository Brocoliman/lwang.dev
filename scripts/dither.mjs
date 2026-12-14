// Turns the grayscale sources in src/assets/dither-src/ into 1-bit dithers, one PNG per theme.
// Rules are in DESIGN.md ("Dithering"); per-image settings are in dither.config.json.
// The dithering itself lives in src/lib/dither-core.js, which the browser uses too.
// Writes:
//   public/images/dithered/<name>-{dark,light}.png   static images (and the no-JS fallback)
//   public/images/dithered/src/<name>.png            the resized grayscale source, for live canvases
//   src/assets/dithered.json                         sizes and settings for Dither.astro
// Also dithers the thumbnail of `workingTo` in src/music.ts as "working-to", when it can be fetched.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { renderImage, grayFromRGBA } from '../src/lib/dither-core.js';

const SRC = 'src/assets/dither-src/';
const OUT = 'public/images/dithered/';
const GRAY_OUT = `${OUT}src/`;
const MANIFEST = 'src/assets/dithered.json';
const CACHE = 'node_modules/.cache/lwang-dither/';

// Settings for the "Working to" thumbnail: an 88px square, dithered like a photo.
const WORKING_TO = { name: 'working-to', width: 88, scale: 1, method: 'fs', spot: 'rose', threshold: 0.95 };

async function render(entry, input) {
  const { name, width, scale, method, spot, threshold } = entry;
  if (![1, 2].includes(scale)) throw new Error(`${name}: scale must be 1 or 2`);

  const { data, info } = await sharp(input).resize({ width }).toColourspace('srgb').ensureAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const { gray, opaque } = grayFromRGBA(data, w, h);
  const image = { gray, opaque, w, h, method, spot, threshold };

  const save = (theme) =>
    sharp(Buffer.from(renderImage(image, theme).buffer), { raw: { width: w, height: h, channels: 4 } })
      .resize({ width: w * scale, height: h * scale, kernel: 'nearest' })
      .png({ compressionLevel: 9 })
      .toFile(`${OUT}${name}-${theme}.png`);

  // The source for live canvases: gray in RGB, alpha strictly 0 or 255 so the browser reads it back exactly.
  const src = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = Math.round(gray[i] * 255);
    src[i * 4] = src[i * 4 + 1] = src[i * 4 + 2] = v;
    src[i * 4 + 3] = opaque[i] ? 255 : 0;
  }
  const saveGray = sharp(src, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${GRAY_OUT}${name}.png`);

  await Promise.all([save('dark'), save('light'), saveGray]);
  return [name, { width: w * scale, height: h * scale, w, h, scale, method, spot, threshold }];
}

// The YouTube thumbnail for `workingTo`: hqdefault's black letterbox trimmed off, then a centered square.
// Cached per video id; returns null if there's no URL, no network and no cache.
async function workingToThumbnail() {
  const musicTs = await readFile('src/music.ts', 'utf8');
  const url = musicTs.match(/workingTo\s*=\s*\{[^}]*\burl:\s*["'`]([^"'`]+)["'`]/)?.[1];
  const id = url && (url.match(/[?&]v=([\w-]{11})/) ?? url.match(/youtu\.be\/([\w-]{11})/) ?? url.match(/\/(?:embed|shorts)\/([\w-]{11})/))?.[1];
  if (!id) return null;
  const cached = `${CACHE}${id}.jpg`;
  try {
    const res = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await mkdir(CACHE, { recursive: true });
    await writeFile(cached, Buffer.from(await res.arrayBuffer()));
  } catch (err) {
    try { await readFile(cached); } catch { console.warn(`dither: no thumbnail for ${id} (${err.message}); using music-wave`); return null; }
  }
  const { data, info } = await sharp(cached).trim({ background: '#000000', threshold: 40 }).toBuffer({ resolveWithObject: true });
  const inset = 0.04; // stay clear of the soft edge the letterbox leaves behind
  const side = Math.floor(Math.min(info.width, info.height) * (1 - 2 * inset));
  return sharp(data)
    .extract({ left: Math.round((info.width - side) / 2), top: Math.round((info.height - side) / 2), width: side, height: side })
    .toBuffer();
}

const config = JSON.parse(await readFile('dither.config.json', 'utf8'));
await mkdir(GRAY_OUT, { recursive: true });
const jobs = config.map((entry) => render(entry, SRC + entry.source));
const thumb = await workingToThumbnail();
if (thumb) jobs.push(render(WORKING_TO, thumb));
const manifest = Object.fromEntries(await Promise.all(jobs));
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`dither: ${jobs.length} images → ${OUT}`);
