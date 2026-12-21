// Turns photos and artwork in src/assets/dither-src/ into 1-bit dithers, one PNG per theme.
// Rules are in DESIGN.md ("Dithering"); per-image settings are in dither.config.json.
// The dithering itself lives in src/lib/dither-core.js, which the browser uses too.
// Writes:
//   public/images/dithered/<name>-{dark,light}.png   static images (and the no-JS fallback)
//   public/images/dithered/src/<name>.png            the resized grayscale source, for live canvases
//   public/images/dithered/src/<name>-spot.png       the resized spot map, for images that have one
//   src/assets/dithered.json                         sizes and settings for Dither.astro
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { renderImage, grayFromRGBA } from '../src/lib/dither-core.js';

const SRC = 'src/assets/dither-src/';
const OUT = 'public/images/dithered/';
const GRAY_OUT = `${OUT}src/`;
const MANIFEST = 'src/assets/dithered.json';

// Honor camera orientation before resizing. grayFromRGBA handles color and grayscale alike.
const readRGBA = (input, w, h) =>
  sharp(input).autoOrient().resize(h ? { width: w, height: h, fit: 'fill' } : { width: w }).toColourspace('srgb').ensureAlpha().raw()
    .toBuffer({ resolveWithObject: true });

// The browser reads a gray PNG back exactly when its RGB is gray and its alpha is strictly 0 or 255.
function grayPNG(gray, opaque, w, h, file) {
  const src = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = Math.round(gray[i] * 255);
    src[i * 4] = src[i * 4 + 1] = src[i * 4 + 2] = v;
    src[i * 4 + 3] = opaque[i] ? 255 : 0;
  }
  return sharp(src, { raw: { width: w, height: h, channels: 4 } }).png().toFile(file);
}

async function render(entry, input) {
  const { name, width, scale, method, spot, threshold } = entry;
  if (![1, 2].includes(scale)) throw new Error(`${name}: scale must be 1 or 2`);

  const { data, info } = await readRGBA(input, width);
  const w = info.width, h = info.height;
  const { gray, opaque } = grayFromRGBA(data, w, h);
  // The spot map, if any: a grayscale image whose value is the share of dots there that take the spot color.
  // Rounded to 1/255 now, as the browser will read it.
  const spotMap = entry.spotMap
    ? grayFromRGBA((await readRGBA(SRC + entry.spotMap, w, h)).data, w, h).gray.map((v) => Math.round(v * 255) / 255)
    : null;
  const image = { gray, opaque, w, h, method, spot, threshold, spotMap };

  const save = (theme) =>
    sharp(Buffer.from(renderImage(image, theme).buffer), { raw: { width: w, height: h, channels: 4 } })
      .resize({ width: w * scale, height: h * scale, kernel: 'nearest' })
      .png({ compressionLevel: 9 })
      .toFile(`${OUT}${name}-${theme}.png`);

  // The sources for live canvases.
  const saveGray = grayPNG(gray, opaque, w, h, `${GRAY_OUT}${name}.png`);
  const saveMap = spotMap && grayPNG(spotMap, new Uint8Array(w * h).fill(1), w, h, `${GRAY_OUT}${name}-spot.png`);

  await Promise.all([save('dark'), save('light'), saveGray, saveMap]);
  return [name, { width: w * scale, height: h * scale, w, h, scale, method, spot, threshold, spotMap: Boolean(spotMap) }];
}

const config = JSON.parse(await readFile('dither.config.json', 'utf8'));
await mkdir(GRAY_OUT, { recursive: true });
const jobs = config.map((entry) => render(entry, SRC + entry.source));
const manifest = Object.fromEntries(await Promise.all(jobs));
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`dither: ${jobs.length} images → ${OUT}`);
