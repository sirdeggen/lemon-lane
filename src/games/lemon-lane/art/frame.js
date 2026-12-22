// The painted tile border for plates, the slate and the weather book: alternating pinwheel tiles in cobalt and white,
// a lemon hairline on the inner edge and four-petal corner tiles. Drawn once per size.
import { P } from './palette.js';

const cache = new Map();

function pinwheel(x, y, t, dark) {
  const a = dark ? P.cobalt : P.tile;
  const b = dark ? P.tile : P.cobalt;
  return `<g transform="translate(${x} ${y})"><rect width="${t}" height="${t}" fill="${a}"/><path d="M0 0L${t} 0L${t / 2} ${t / 2}Z M${t} ${t}L0 ${t}L${t / 2} ${t / 2}Z" fill="${b}"/><circle cx="${t / 2}" cy="${t / 2}" r="${t * 0.11}" fill="${P.lemon}"/></g>`;
}

/** A border of tiles around the box (x, y, w, h); the border sits inside it and is `t` wide. */
export function frame(x, y, w, h, t = 28) {
  const key = `${x}|${y}|${w}|${h}|${t}`;
  if (cache.has(key)) return cache.get(key);
  let s = '';
  const nx = Math.max(2, Math.round(w / t));
  const ny = Math.max(2, Math.round(h / t));
  const tw = w / nx;
  const th = h / ny;
  for (let i = 0; i < nx; i += 1) {
    s += pinwheel(x + i * tw, y, tw, i % 2 === 0) + pinwheel(x + i * tw, y + h - t, tw, i % 2 === 1);
  }
  for (let j = 1; j < ny - 1; j += 1) {
    s += pinwheel(x, y + j * th, t, j % 2 === 0) + pinwheel(x + w - t, y + j * th, t, j % 2 === 1);
  }
  s += `<rect x="${x + t}" y="${y + t}" width="${w - 2 * t}" height="${h - 2 * t}" fill="none" stroke="${P.lemon}" stroke-width="3"/>`;
  // four-petal corner tiles
  for (const [cx, cy] of [[x + t, y + t], [x + w - t, y + t], [x + t, y + h - t], [x + w - t, y + h - t]]) {
    s += `<g transform="translate(${cx} ${cy})"><circle r="${t * 1.05}" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="4"/>${[0, 90, 180, 270].map((a) => `<ellipse cx="0" cy="${-t * 0.52}" rx="${t * 0.26}" ry="${t * 0.4}" fill="${P.cobalt}" transform="rotate(${a})"/>`).join('')}<circle r="${t * 0.2}" fill="${P.lemon}"/></g>`;
  }
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${P.cobaltDeep}" stroke-width="3"/>`;
  const out = `<g class="frame">${s}</g>`;
  if (cache.size > 40) cache.clear();
  cache.set(key, out);
  return out;
}
