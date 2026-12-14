// Turns the grayscale sources in src/assets/dither-src/ into 1-bit dithers, one PNG per theme.
// Rules are in DESIGN.md ("Dithering"); per-image settings are in dither.config.json.
// The dithering itself lives in src/lib/dither-core.js, which the browser uses too.
// Writes:
//   public/images/dithered/<name>-{dark,light}.png   static images (and the no-JS fallback)
//   public/images/dithered/src/<name>.png            the resized grayscale source, for live canvases
//   src/assets/dithered.json                         sizes and settings for Dither.astro
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { renderImage, grayFromRGBA } from '../src/lib/dither-core.js';

const SRC = 'src/assets/dither-src/';
const OUT = 'public/images/dithered/';
const GRAY_OUT = `${OUT}src/`;
const MANIFEST = 'src/assets/dithered.json';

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

const config = JSON.parse(await readFile('dither.config.json', 'utf8'));
await mkdir(GRAY_OUT, { recursive: true });
const jobs = config.map((entry) => render(entry, SRC + entry.source));
const manifest = Object.fromEntries(await Promise.all(jobs));
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`dither: ${jobs.length} images → ${OUT}`);
