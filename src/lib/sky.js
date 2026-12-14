// The Now tile's sky: procedural hills, the sun at its real position, and the moon opposite it
// (ported from docs/motion-prototype.html). Pure functions; Sky.astro draws the result on a canvas.
import { dither, paint } from './dither-core.js';

export const CITIES = {
  nh: { name: 'New Haven', lat: 41.31, lon: -72.92, tz: 'America/New_York' },
  ba: { name: 'Bay Area', lat: 37.77, lon: -122.42, tz: 'America/Los_Angeles' },
};
export const W = 105, H = 75, SCALE = 2;
const RAD = Math.PI / 180;
const SUN_HORIZON = -0.83; // the sun's upper edge at the horizon, with refraction
const DRAWN_ABOVE = -2; // the sun this close below the horizon still draws, behind the hills

const days = (date) => date.getTime() / 86400000 + 2440587.5 - 2451545.0;

// Ecliptic longitude and latitude (radians) to elevation and azimuth (degrees, azimuth clockwise from north).
function eclipticToHorizon(lam, beta, date, lat, lon) {
  const n = days(date), eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(beta) * Math.sin(eps), Math.cos(lam));
  const dec = Math.asin(Math.sin(beta) * Math.cos(eps) + Math.cos(beta) * Math.sin(eps) * Math.sin(lam));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360, Hr = (gmst + lon) * RAD - ra, la = lat * RAD;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(Hr));
  const az = Math.atan2(-Math.sin(Hr) * Math.cos(dec), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(Hr));
  return { elev: el / RAD, az: (az / RAD + 360) % 360 };
}

function sunLongitude(date) {
  const n = days(date), L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) % 360;
  return (L + 1.915 * Math.sin(g * RAD) + 0.02 * Math.sin(2 * g * RAD)) * RAD;
}

export const sunPos = (date, lat, lon) => eclipticToHorizon(sunLongitude(date), 0, date, lat, lon);

/** Low-precision lunar position, good to about a degree, plus its elongation from the sun (0 new, 180 full; under 180 waxing).
 *  Only the elongation is used: it sets the moon's phase. */
export function moonPos(date, lat, lon) {
  const d = days(date), L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d;
  const D = 297.85 + 12.190749 * d, Ms = 357.529 + 0.98560028 * d;
  const lam = (L + 6.289 * Math.sin(M * RAD) - 1.274 * Math.sin((M - 2 * D) * RAD) + 0.658 * Math.sin(2 * D * RAD)
    - 0.186 * Math.sin(Ms * RAD) - 0.059 * Math.sin((2 * M - 2 * D) * RAD) - 0.057 * Math.sin((M - 2 * D + Ms) * RAD)) * RAD;
  const beta = 5.128 * Math.sin(F * RAD) * RAD;
  const elong = ((((lam - sunLongitude(date)) / RAD) % 360) + 360) % 360;
  return { ...eclipticToHorizon(lam, beta, date, lat, lon), elong };
}

const sunUp = (date, city) => sunPos(date, city.lat, city.lon).elev > SUN_HORIZON;

/** The next sunrise or sunset after `from` (dir 1), or the last one before it (dir −1), to the minute, within 36 hours. */
export function sunCrossing(city, from, dir = 1) {
  const up = sunUp(from, city);
  for (let m = 1; m <= 36 * 60; m++) {
    const t = new Date(from.getTime() + dir * m * 60000);
    if (sunUp(t, city) !== up) return dir > 0 ? t : new Date(t.getTime() + 60000);
  }
  return null;
}

/**
 * The moon, opposite the sun: it rises as the sun sets, crosses the sky through the night and sets as the
 * sun rises. Its place is the fraction of the night gone by (f, 0–1); only its phase is real.
 */
export function moonOpposite(city, now = new Date()) {
  const { elong } = moonPos(now, city.lat, city.lon);
  if (sunUp(now, city)) return { up: false, f: 0, elong, rises: sunCrossing(city, now) };
  const set = sunCrossing(city, now, -1), rise = sunCrossing(city, now);
  const f = set && rise ? (now - set) / (rise - set) : 0.5;
  return { up: true, f, elong, sets: rise };
}

export const illumination = (elong) => (1 - Math.cos(elong * RAD)) / 2;

/** Where both bodies are now, for one city. */
export function skyState(city, now = new Date()) {
  return { sun: sunPos(now, city.lat, city.lon), moon: moonOpposite(city, now) };
}

export const isUp = (state, body) => (body === 'sun' ? state.sun.elev > SUN_HORIZON : state.moon.up);

/**
 * The caption for the lit body, in the city's time zone.
 * "2:01 pm. Sun 23° up, sets 4:52 pm."  "10:00 pm. Moon up, waxing, 26% lit, sets 7:11 am."
 * With nothing lit, it is about whichever body is up.
 */
export function describeSky(city, lit, now = new Date()) {
  const fmt = (t) => t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: city.tz }).toLowerCase();
  const state = skyState(city, now), { sun, moon } = state;
  const body = lit ?? (isUp(state, 'sun') ? 'sun' : 'moon');
  if (body === 'sun') {
    const next = sunCrossing(city, now);
    return isUp(state, 'sun')
      ? `${fmt(now)}. Sun ${Math.round(sun.elev)}° up${next ? `, sets ${fmt(next)}` : ''}.`
      : `Sun down${next ? `, rises ${fmt(next)}` : ''}.`;
  }
  const phase = moon.elong < 180 ? 'waxing' : 'waning', pct = Math.round(illumination(moon.elong) * 100);
  return moon.up
    ? `${fmt(now)}. Moon up, ${phase}, ${pct}% lit${moon.sets ? `, sets ${fmt(moon.sets)}` : ''}.`
    : `Moon down${moon.rises ? `, rises ${fmt(moon.rises)}` : ''}.`;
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
export const SUN_R = H * 0.13, MOON_R = H * 0.11;

/**
 * Azimuth and elevation onto the frame: due south is the center, the horizon sits at 56% height.
 * A body is kept fully inside the frame sideways and no higher than 10% from the top.
 */
export function project({ az, elev }, r) {
  const x = W * 0.5 + ((((az - 180 + 540) % 360) - 180) / 80) * W * 0.45, hz = H * 0.56;
  const y = hz - (elev / 40) * (hz - H * 0.12);
  return [Math.min(W - r - 1, Math.max(r + 1, x)), Math.max(y, H * 0.1)];
}
/** The moon's place on its arc: left to right across the frame, highest at midnight. */
const moonXY = (m) => { const hz = H * 0.56; return [W * (0.12 + 0.76 * m.f), hz - Math.sin(Math.PI * m.f) * (hz - H * 0.16)]; };

/** Where a body is drawn, in sky pixels. */
export const bodyXY = (state, body) => (body === 'sun' ? project(state.sun, SUN_R) : moonXY(state.moon));

const hash = (x, y) => { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return h - Math.floor(h); };

/**
 * RGBA (W×H) for one theme. `lit` is 'sun', 'moon' or null; `glow` (0–1) scatters that body's dots
 * around it, denser closer in. The sun's disc and glow are amber; the moon's lit part and glow are cyan,
 * its dark side sparse ink dots so the whole disc reads.
 */
export function renderSky(state, lit, glow, theme) {
  const { sun, moon } = state, day = Math.min(1, Math.max(0, (sun.elev + 8) / 14));
  const [sx, sy] = bodyXY(state, 'sun'), [mx, my] = bodyXY(state, 'moon');
  const n = W * H, gray = new Float32Array(n), tint = new Uint8Array(n), opaque = new Uint8Array(n).fill(1);
  const sunShown = sun.elev > DRAWN_ABOVE, moonShown = moon.up;
  const cosE = Math.cos(moon.elong * RAD), waxing = moon.elong < 180;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let v = (0.03 + 0.52 * Math.pow(y / H, 1.6)) * (0.2 + 0.8 * day);
      if (sunShown) {
        const d2 = (x - sx) ** 2 + (y - sy) ** 2;
        if (d2 < SUN_R * SUN_R) { v = 0.97; tint[i] = 1; }
        else if (lit === 'sun' && glow > 0 && hash(x, y) < glow * 0.24 * Math.exp(-d2 / (2 * (SUN_R * 1.5) ** 2))) tint[i] = 1;
      }
      if (moonShown) {
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        if (d2 < MOON_R * MOON_R) {
          // Lit on the right while waxing, on the left while waning.
          const u = dx / MOON_R, s = Math.sqrt(Math.max(0, 1 - (dy / MOON_R) ** 2));
          const isLit = waxing ? u > s * cosE : -u > s * cosE;
          v = isLit ? 0.97 : 0.2;
          tint[i] = isLit ? 2 : 0;
        } else if (lit === 'moon' && glow > 0 && tint[i] === 0 && hash(x + 31, y + 17) < glow * 0.2 * Math.exp(-d2 / (2 * (MOON_R * 1.7) ** 2))) tint[i] = 2;
      }
      gray[i] = v;
    }
  if (day < 0.35) for (const [x, y] of STARS) { const i = y * W + x; if (!tint[i]) gray[i] = 0.9; }
  for (const [rid, shade] of LAYERS)
    for (let x = 0; x < W; x++)
      for (let y = Math.max(0, Math.ceil(rid[x])); y < H; y++) {
        const i = y * W + x, depth = Math.min(1, (y - rid[x]) / (H * 0.35));
        gray[i] = (shade * (1 - 0.5 * depth) + 0.02) * (0.35 + 0.65 * day);
        tint[i] = 0;
      }

  let dots = dither(gray, opaque, W, H, 'fs');
  if (theme === 'light') {
    const inv = new Float32Array(n);
    for (let i = 0; i < n; i++) inv[i] = 1 - gray[i];
    dots = dither(inv, opaque, W, H, 'fs');
  }
  return paint(dots, tint, W, H, theme, ['amber', 'cyan']);
}

/** Which drawn body is nearer a point on the frame (in sky pixels); null if neither is up. */
export function nearestBody(state, px, py) {
  const up = [];
  for (const body of ['sun', 'moon']) if (isUp(state, body)) up.push([body, bodyXY(state, body)]);
  if (!up.length) return null;
  if (px == null) return up[0][0];
  return up.map(([k, [x, y]]) => [k, (x - px) ** 2 + (y - py) ** 2]).sort((a, b) => a[1] - b[1])[0][0];
}
