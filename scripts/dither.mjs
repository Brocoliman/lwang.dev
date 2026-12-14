// Turns the grayscale sources in src/assets/dither-src/ into 1-bit dithers, one PNG per theme.
// Rules are in DESIGN.md ("Dithering"); per-image settings are in dither.config.json.
// Writes public/images/dithered/<name>-{dark,light}.png and src/assets/dithered.json (sizes for Dither.astro).
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const SRC = 'src/assets/dither-src/';
const OUT = 'public/images/dithered/';
const MANIFEST = 'src/assets/dithered.json';

// Must match --ink in src/styles/global.css.
const INK = { dark: '#d6d6d2', light: '#181818' };
const SPOTS = {
  amber: { dark: '#f0b44c', light: '#8a5a00' },
  cyan: { dark: '#8fd3e8', light: '#1f6f8a' },
  rose: { dark: '#e3879e', light: '#a83a5a' },
};

// 8×8 Bayer matrix, values 0–63.
const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// values: Float32Array of 0–1, opaque: Uint8Array mask. Returns a Uint8Array of dots (1 = dot).
function dither(values, opaque, w, h, method) {
  const dots = new Uint8Array(w * h);
  if (method === 'bayer') {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (opaque[i]) dots[i] = values[i] > (BAYER[y % 8][x % 8] + 0.5) / 64 ? 1 : 0;
      }
    return dots;
  }
  if (method !== 'fs') throw new Error(`Unknown dither method "${method}"`);
  // Floyd–Steinberg. Error only moves between opaque pixels, so transparent areas stay empty.
  const v = Float32Array.from(values);
  const push = (x, y, e) => {
    if (x < 0 || x >= w || y >= h) return;
    const j = y * w + x;
    if (opaque[j]) v[j] += e;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!opaque[i]) continue;
      const q = v[i] >= 0.5 ? 1 : 0;
      dots[i] = q;
      const err = v[i] - q;
      push(x + 1, y, (err * 7) / 16);
      push(x - 1, y + 1, (err * 3) / 16);
      push(x, y + 1, (err * 5) / 16);
      push(x + 1, y + 1, (err * 1) / 16);
    }
  return dots;
}

async function render(entry) {
  const { name, source, width, scale, method, spot, threshold } = entry;
  if (![1, 2].includes(scale)) throw new Error(`${name}: scale must be 1 or 2`);
  if (spot !== null && !SPOTS[spot]) throw new Error(`${name}: unknown spot "${spot}"`);

  const { data, info } = await sharp(SRC + source)
    .resize({ width })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, n = w * h;

  const g = new Float32Array(n), inv = new Float32Array(n), opaque = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [r, gr, b, a] = data.subarray(i * 4, i * 4 + 4);
    g[i] = (0.2126 * r + 0.7152 * gr + 0.0722 * b) / 255;
    inv[i] = 1 - g[i];
    opaque[i] = a >= 128 ? 1 : 0;
  }

  const darkDots = dither(g, opaque, w, h, method);
  const lightDots = dither(inv, opaque, w, h, method);
  const isSpot = (i) => spot !== null && darkDots[i] && g[i] > threshold;

  const paint = (dots, theme) => {
    const px = Buffer.alloc(n * 4); // transparent by default
    const ink = rgb(INK[theme]);
    const spotRgb = spot && rgb(SPOTS[spot][theme]);
    for (let i = 0; i < n; i++) {
      // The light variant takes the spot wherever the dark one has it, dot or not, so highlights match.
      const color = isSpot(i) ? spotRgb : dots[i] ? ink : null;
      if (!color) continue;
      px.set([...color, 255], i * 4);
    }
    return sharp(px, { raw: { width: w, height: h, channels: 4 } })
      .resize({ width: w * scale, height: h * scale, kernel: 'nearest' })
      .png({ compressionLevel: 9 })
      .toFile(`${OUT}${name}-${theme}.png`);
  };
  await Promise.all([paint(darkDots, 'dark'), paint(lightDots, 'light')]);
  return [name, { width: w * scale, height: h * scale }];
}

const config = JSON.parse(await readFile('dither.config.json', 'utf8'));
await mkdir(OUT, { recursive: true });
const manifest = Object.fromEntries(await Promise.all(config.map(render)));
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`dither: ${config.length} images → ${OUT}`);
