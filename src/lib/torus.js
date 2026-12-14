// The ModelLabs torus, raymarched (ported from docs/motion-prototype.html).
// Returns gray and an opaque mask for renderImage() in dither-core.js.
const R = 0.62, r = 0.3, TILT = 0.9;
const LIGHT = (() => { const l = [-0.5, -0.7, -0.5], n = Math.hypot(...l); return l.map((v) => v / n); })();
const sdf = (x, y, z) => Math.hypot(Math.hypot(x, z) - R, y) - r;

export const TORUS_REST_SPIN = 0.6;
export const TORUS_SPIN_SPEED = 1.4; // radians per second while hovered

export function renderTorus(S, spin, out = { gray: new Float32Array(S * S), opaque: new Uint8Array(S * S) }) {
  const ct = Math.cos(TILT), st = Math.sin(TILT), cs = Math.cos(spin), ss = Math.sin(spin);
  const rot = (x, y, z) => { const x1 = cs * x + ss * z, z1 = -ss * x + cs * z; return [x1, ct * y - st * z1, st * y + ct * z1]; };
  const L = rot(...LIGHT), e = 1e-3;
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const u = (i - S / 2) / (S * 0.42), v = (j - S / 2) / (S * 0.42);
      let t = 0, hit = false, P;
      for (let k = 0; k < 48; k++) {
        P = rot(u, v, -3 + t);
        const d = sdf(...P);
        if (d < 1e-3) { hit = true; break; }
        t += d;
        if (t > 6) break;
      }
      const idx = j * S + i;
      out.opaque[idx] = hit ? 1 : 0;
      if (!hit) { out.gray[idx] = 0; continue; }
      const [px, py, pz] = P;
      const nx = sdf(px + e, py, pz) - sdf(px - e, py, pz);
      const ny = sdf(px, py + e, pz) - sdf(px, py - e, pz);
      const nz = sdf(px, py, pz + e) - sdf(px, py, pz - e);
      const nl = Math.hypot(nx, ny, nz) || 1;
      const lam = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nl);
      out.gray[idx] = Math.min(1, 0.06 + 0.9 * Math.pow(lam, 1.2));
    }
  return out;
}
