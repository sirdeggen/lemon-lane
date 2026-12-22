// Small SVG element builders on top of brush.js, so scenes read like a list of brush strokes.
import { blob, slab, poly, stroke, dab, rand, smooth } from './brush.js';
import { P, mix, tone } from './palette.js';

export const n1 = (n) => Math.round(n * 10) / 10;
const attrs = (o) => Object.entries(o || {}).map(([k, v]) => ` ${k}="${v}"`).join('');

export const path = (d, fill, extra) => `<path d="${d}" fill="${fill}"${attrs(extra)}/>`;
export const line = (d, color, w, extra) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${attrs(extra)}/>`;
export const g = (inner, extra) => `<g${attrs(extra)}>${inner}</g>`;
export const rect = (x, y, w, h, fill, extra) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}"${attrs(extra)}/>`;
export const circle = (x, y, r, fill, extra) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${attrs(extra)}/>`;

/** A two-tone gouache blob: shade offset behind, base, and a smaller sunlit patch. */
export function blobTone(cx, cy, rx, ry, base, seed, { lit = true, off = 3 } = {}) {
  const t = tone(base);
  let s = path(blob(cx + off, cy + off * 1.2, rx, ry, seed + 1), t.shade);
  s += path(blob(cx, cy, rx, ry, seed), t.base);
  if (lit) s += path(blob(cx - rx * 0.22, cy - ry * 0.26, rx * 0.5, ry * 0.45, seed + 2), t.lit, { opacity: 0.85 });
  return s;
}

/** A two-tone slab (wall, board, crate): shade strip right and below, base, lit strip top-left. */
export function slabTone(x, y, w, h, base, seed, { rad = 4, edge = 4 } = {}) {
  const t = tone(base);
  return path(slab(x + edge * 0.6, y + edge, w, h, seed + 1, rad), t.shade) + path(slab(x, y, w, h, seed, rad), t.base) + path(slab(x + 2, y + 2, Math.max(2, w * 0.38), Math.max(2, h - 4), seed + 2, rad), t.lit, { opacity: 0.55 });
}

/**
 * A cast shadow of the given path data for an object standing on the ground line y = gy.
 * `L` is a light from palette.js. The shadow is a violet shape that multiplies what it falls on.
 */
export function cast(d, gy, L, { alpha = null, fill = P.shadow, extra } = {}) {
  const { dx, scaleY } = L;
  const m = `matrix(1 0 ${n1(-dx)} ${n1(-scaleY)} ${n1(dx * gy)} ${n1(gy * (1 + scaleY))})`;
  return `<path d="${d}" fill="${fill}" opacity="${alpha ?? L.shadowAlpha}" transform="${m}" style="mix-blend-mode:multiply"${attrs(extra)}/>`;
}

/** Scatter n small dabs inside a box with a seeded random, for foliage, grain and sparkle. */
export function scatter(x, y, w, h, n, rMin, rMax, colors, seed) {
  const r = rand(seed * 1597 + 3);
  let out = '';
  for (let i = 0; i < n; i += 1) {
    const c = colors[Math.floor(r() * colors.length)];
    const rad = rMin + r() * (rMax - rMin);
    out += path(dab(x + r() * w, y + r() * h, rad, seed + i), c);
  }
  return out;
}

export { blob, slab, poly, stroke, dab, rand, smooth, P, mix, tone };
