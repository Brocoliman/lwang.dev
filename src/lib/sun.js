// The Now tile's scene: procedural hills and the sun at its real position (ported from docs/motion-prototype.html).
// Pure functions; the client in Sun.astro draws the result on a canvas.
import { dither, paint } from './dither-core.js';

export const CITIES = {
  nh: { name: 'New Haven', lat: 41.31, lon: -72.92, tz: 'America/New_York' },
  ba: { name: 'Bay Area', lat: 37.77, lon: -122.42, tz: 'America/Los_Angeles' },
};
export const W = 105, H = 75, SCALE = 2;
const HORIZON = -0.83; // degrees: the sun's upper edge at the horizon, with refraction

/** Solar elevation and azimuth in degrees (azimuth clockwise from north). */
export function sunPos(date, lat, lon) {
  const r = Math.PI / 180, n = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) % 360;
  const lam = L + 1.915 * Math.sin(g * r) + 0.02 * Math.sin(2 * g * r), eps = 23.439 - 0.0000004 * n;
  const ra = Math.atan2(Math.cos(eps * r) * Math.sin(lam * r), Math.cos(lam * r));
  const dec = Math.asin(Math.sin(eps * r) * Math.sin(lam * r));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360, Hr = (gmst + lon) * r - ra, la = lat * r;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(Hr));
  const az = Math.atan2(-Math.sin(Hr) * Math.cos(dec), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(Hr));
  return { elev: el / r, az: (az / r + 360) % 360 };
}

/** The next sunrise or sunset after `from`, scanning minute by minute for up to 36 hours. */
export function nextCrossing(city, from) {
  const up = sunPos(from, city.lat, city.lon).elev > HORIZON;
  for (let m = 1; m <= 36 * 60; m++) {
    const t = new Date(from.getTime() + m * 60000);
    if ((sunPos(t, city.lat, city.lon).elev > HORIZON) !== up) return { t, rises: !up };
  }
  return null;
}

/** "26° above the horizon at 1:23 pm, sets at 4:52 pm", in the city's time zone. */
export function describeSun(city, now = new Date()) {
  const fmt = (t) => t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: city.tz }).toLowerCase();
  const s = sunPos(now, city.lat, city.lon), next = nextCrossing(city, now);
  return s.elev > HORIZON
    ? `${Math.round(s.elev)}° above the horizon at ${fmt(now)}${next ? `, sets at ${fmt(next.t)}` : ''}`
    : `Below the horizon at ${fmt(now)}${next ? `, rises at ${fmt(next.t)}` : ''}`;
}

// Fixed hills: a few octaves of sines per ridge, from a seeded generator, so they never change.
function ridge(seed, octaves, amp, base) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const phases = Array.from({ length: octaves }, () => [rnd() * 6.28, rnd() * 6.28]);
  return Array.from({ length: W }, (_, x) => {
    let y = 0, A = 1;
    for (let o = 0; o < octaves; o++) {
      const f = (2 ** o * 3) / W;
      y += A * (Math.sin((x * f * 6.28) / 3 + phases[o][0]) * 0.6 + Math.sin(x * f * 6.28 * 0.71 + phases[o][1]) * 0.4);
      A *= 0.5;
    }
    return H * base - y * H * amp;
  });
}
const LAYERS = [[ridge(11, 3, 0.1, 0.56), 0.62], [ridge(23, 4, 0.088, 0.66), 0.4], [ridge(37, 5, 0.076, 0.77), 0.2], [ridge(51, 5, 0.064, 0.88), 0.06]];
const STARS = Array.from({ length: 22 }, (_, i) => [(i * 37 + 11) % W, (i * 53 + 7) % Math.floor(H * 0.5)]);

/** Azimuth and elevation onto the frame: due south is the center, the horizon sits at 56% height. */
export function project({ az, elev }) {
  const x = W * 0.5 + ((az - 180) / 80) * W * 0.45, hz = H * 0.56;
  return [x, hz - (elev / 40) * (hz - H * 0.12)];
}

/**
 * RGBA (W×H) for one theme. `glow` (0–1) scatters amber dots around the sun, densest near it.
 * Floyd–Steinberg; the sun's disc and the glow are the spot pixels, painted amber in both themes.
 */
export function renderSun(state, glow, theme) {
  const [sx, sy] = project(state), day = Math.min(1, Math.max(0, (state.elev + 8) / 14)), rad = H * 0.13;
  const n = W * H, gray = new Float32Array(n), halo = new Uint8Array(n), opaque = new Uint8Array(n).fill(1);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = (0.03 + 0.52 * Math.pow(y / H, 1.6)) * (0.2 + 0.8 * day);
      const dx = x - sx, dy = y - sy, d2 = dx * dx + dy * dy;
      if (state.elev > -2) {
        if (d2 < rad * rad) v = 0.97;
        else if (glow > 0) {
          const p = glow * 0.32 * Math.exp(-d2 / (2 * Math.pow(rad * 1.7, 2)));
          const hs = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          if (hs - Math.floor(hs) < p) halo[y * W + x] = 1;
        }
      }
      gray[y * W + x] = v;
    }
  if (day < 0.35) for (const [x, y] of STARS) gray[y * W + x] = 0.9;
  for (const [rid, shade] of LAYERS)
    for (let x = 0; x < W; x++)
      for (let y = Math.max(0, Math.ceil(rid[x])); y < H; y++) {
        const depth = Math.min(1, (y - rid[x]) / (H * 0.35));
        gray[y * W + x] = (shade * (1 - 0.5 * depth) + 0.02) * (0.35 + 0.65 * day);
        halo[y * W + x] = 0;
      }

  const darkDots = dither(gray, opaque, W, H, 'fs');
  const spotMask = new Uint8Array(n);
  for (let i = 0; i < n; i++) spotMask[i] = (darkDots[i] && gray[i] > 0.9) || halo[i] ? 1 : 0;
  let dots = darkDots;
  if (theme === 'light') {
    const inv = new Float32Array(n);
    for (let i = 0; i < n; i++) inv[i] = 1 - gray[i];
    dots = dither(inv, opaque, W, H, 'fs');
  }
  return paint(dots, spotMask, W, H, theme, 'amber');
}
