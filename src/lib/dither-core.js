// 1-bit dithering, shared by scripts/dither.mjs (build time) and the browser (live canvases),
// so the two can't drift apart. Pure functions over typed arrays; no DOM, no Node APIs.
// Rules are in DESIGN.md ("Dithering" and "Motion").

// Must match --ink in src/styles/global.css.
export const INK = { dark: [214, 214, 210], light: [24, 24, 24] };
// The light variants are vivid, not dark: in the light theme a spot sits inside a near-black field of ink
// dots, never on the light page, and a dark color there reads as mud.
export const SPOTS = {
  amber: { dark: [240, 180, 76], light: [245, 166, 35] },
  cyan: { dark: [143, 211, 232], light: [43, 181, 230] },
  rose: { dark: [227, 135, 158], light: [239, 91, 134] },
};

// Spot pixels only show once exposure is above this, so the color arrives last as an image develops.
export const SPOT_MIN_EXPOSURE = 0.97;

const BAYER8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];
export const bayerThreshold = (x, y) => (BAYER8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;

/**
 * Dots for one set of values (0–1). A pixel is on when value × exposure clears the threshold:
 * the 8×8 Bayer cell for "bayer", or 0.5 with Floyd–Steinberg error diffusion for "fs".
 * Error only moves between opaque pixels, so transparent areas stay empty.
 */
export function dither(values, opaque, w, h, method, exposure = 1) {
  const n = w * h, dots = new Uint8Array(n);
  if (method === 'bayer') {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (opaque[i] && values[i] * exposure > bayerThreshold(x, y)) dots[i] = 1;
      }
    return dots;
  }
  if (method !== 'fs') throw new Error(`Unknown dither method "${method}"`);
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) v[i] = values[i] * exposure;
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
      push(x + 1, y + 1, err / 16);
    }
  return dots;
}

/**
 * RGBA pixels (w×h, transparent background) for one theme.
 * spotMask marks the spot pixels, decided once from the dark variant so a highlight is the same
 * shape in both themes; they take the spot color whether or not that theme has a dot there.
 * `spot` is one spot name, or a list of names where spotMask value k picks the k-th (1-based).
 */
export function paint(dots, spotMask, w, h, theme, spot, out = new Uint8ClampedArray(w * h * 4)) {
  out.fill(0);
  const ink = INK[theme];
  const colors = (Array.isArray(spot) ? spot : spot ? [spot] : []).map((name) => SPOTS[name][theme]);
  for (let i = 0, n = w * h; i < n; i++) {
    const k = spotMask ? spotMask[i] : 0;
    const c = k && colors[k - 1] ? colors[k - 1] : dots[i] ? ink : null;
    if (!c) continue;
    out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255;
  }
  return out;
}

/**
 * Whether the dot at (x, y) takes the spot color, where `share` (0–1) of the dots should. Uses the Bayer cell
 * offset from the one that places the dots, so the colored dots spread evenly instead of following the dot pattern.
 */
export const inSpotShare = (x, y, share) => bayerThreshold(x + 3, y + 5) < share;

/**
 * One dithered image, as RGBA for the given theme and exposure.
 * Dark: dither the gray g; dots where g > threshold become spot pixels (once exposure > SPOT_MIN_EXPOSURE).
 * With a `spotMap` (0–1 per pixel) the map decides instead: that share of the dots there become spot pixels,
 * so color can fade across a shape without changing its dots.
 * Light: dither 1 − g so the image reads as a positive, then paint the dark variant's spot pixels.
 */
export function renderImage({ gray, opaque, w, h, method, spot, threshold, spotMap = null }, theme, exposure = 1, out) {
  const darkDots = dither(gray, opaque, w, h, method, exposure);
  let spotMask = null;
  if (spot && exposure > SPOT_MIN_EXPOSURE) {
    spotMask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (darkDots[i] && (spotMap ? inSpotShare(x, y, spotMap[i]) : gray[i] > threshold)) spotMask[i] = 1;
      }
  }
  let dots = darkDots;
  if (theme === 'light') {
    const inv = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) inv[i] = 1 - gray[i];
    dots = dither(inv, opaque, w, h, method, exposure);
  }
  return paint(dots, spotMask, w, h, theme, spot, out);
}

/** Gray (0–1) and an opaque mask from RGBA bytes; alpha at or above 128 counts as opaque. */
export function grayFromRGBA(rgba, w, h) {
  const n = w * h, gray = new Float32Array(n), opaque = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    gray[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    opaque[i] = rgba[i * 4 + 3] >= 128 ? 1 : 0;
  }
  return { gray, opaque };
}
