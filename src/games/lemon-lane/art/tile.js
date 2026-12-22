// A painted tile: 8 by 8 gouache blobs in the glazes, with a cobalt grout line. The story tiles and her own tiles
// share this renderer, so they look alike.
import { GLAZES } from '../tiles.js';
import { P } from './palette.js';
import { blob } from './brush.js';

const cache = new Map();

/** SVG markup (a group) for a tile of `cells` (64 glaze indexes), drawn in a `size` by `size` box at the origin. */
export function tileGroup(cells, size = 64, { seed = 1, grout = true } = {}) {
  const key = `${cells.join('')}|${size}|${seed}|${grout}`;
  if (cache.has(key)) return cache.get(key);
  const cell = size / 8;
  let s = `<rect width="${size}" height="${size}" fill="${P.tile}"/>`;
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const c = cells[y * 8 + x] | 0;
      if (c === 0) continue;
      s += `<path d="${blob(x * cell + cell / 2, y * cell + cell / 2, cell * 0.54, cell * 0.54, seed + x * 3 + y * 11, 0.07)}" fill="${GLAZES[c]?.hex || P.tile}"/>`;
    }
  }
  if (grout) s += `<rect x="${size * 0.02}" y="${size * 0.02}" width="${size * 0.96}" height="${size * 0.96}" fill="none" stroke="${P.cobalt}" stroke-width="${Math.max(1.5, size * 0.045)}"/><rect x="${size * 0.035}" y="${size * 0.03}" width="${size * 0.96}" height="${size * 0.96}" fill="none" stroke="${P.cobaltLight}" stroke-width="${Math.max(1, size * 0.03)}" opacity="0.4"/>`;
  const out = `<g>${s}</g>`;
  if (cache.size > 200) cache.clear();
  cache.set(key, out);
  return out;
}

export const tileSvg = (cells, size = 64, opts) => `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${tileGroup(cells, size, opts)}</svg>`;
