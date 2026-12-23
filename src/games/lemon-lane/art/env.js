// The world: sky, sun, sea, village, boats, walls, awnings, tiles, plants. Each helper paints flat gouache shapes into
// the layer it is called from. Light comes from palette.js LIGHTS.
import { P, SKY, mix, tone } from './palette.js';
import { blob, dab, poly, slab, stroke, hatch, band, rand, smooth } from './brush.js';
import { path, line, circle, rect, g, blobTone, slabTone, cast, scatter, n1 } from './shapes.js';

let uid = 0;
const id = (p) => `${p}${++uid}`;

/** Vertical gradient defs + rect. stops: [[offset, color], ...] */
export function vgrad(x, y, w, h, stops) {
  const gid = id('vg');
  return `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${rect(x, y, w, h, `url(#${gid})`)}`;
}

export function rgrad(cx, cy, r, color, a0 = 0.7, extra = '') {
  const gid = id('rg');
  return `<defs><radialGradient id="${gid}"><stop offset="0" stop-color="${color}" stop-opacity="${a0}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r)}" fill="url(#${gid})"${extra}/>`;
}

/** A sky: gradient plus a few dry-brush bands of the lighter colour. `filterId` is a dry filter present in the layer. */
export function sky(W, H, L, filterId, { bandsNear = null, clouds = true } = {}) {
  const [a, b, c] = L.sky;
  let s = vgrad(0, 0, W, H, [[0, a], [0.55, b], [1, c]]);
  // two or three deliberate clouds instead of pale bands: soft heaps with a violet belly, placed in the upper sky
  const r = rand(11);
  const night = L.id === 'night';
  const tint = night ? '#7C92D6' : mix(b, '#FFFFFF', 0.62);
  const belly = night ? '#3B4E98' : mix(c, '#B7A4E6', 0.45);
  for (let i = 0; i < (clouds ? 3 : 0); i += 1) {
    const w = W * (0.2 + r() * 0.16);
    s += cloud(r() * (W - w), H * (0.06 + i * 0.17) + r() * 20, w, w * 0.2, 5 + i * 3, { tint, belly, alpha: night ? 0.5 : 0.88 });
  }
  if (bandsNear) s += rect(-20, bandsNear.y, W + 40, bandsNear.h, L.sunColor, { filter: `url(#${filterId})`, opacity: 0.5 });
  return s;
}

/** The sun or the moon: halo, disc and a ring of lighter paint. */
export function sun(x, y, r, color, { moon = false, halo = 1 } = {}) {
  // a solid disc with a hard halo: opaque rings, no milky ramp
  let s = rgrad(x, y, r * 3.2 * halo, color, moon ? 0.35 : 0.3);
  if (!moon) {
    s += path(blob(x, y, r * 1.95, r * 1.95, 3, 0.01), '#FFF0A0', { opacity: 0.3 });
    s += path(blob(x, y, r * 1.45, r * 1.45, 4, 0.012), '#FFE15A', { opacity: 0.42 });
  } else s += path(blob(x, y, r * 1.5, r * 1.5, 4, 0.012), '#E8F0FF', { opacity: 0.3 });
  // the daytime sun is hot: a solid cadmium-yellow core inside a thin orange ring, then a small pale highlight
  if (!moon) s += path(blob(x, y, r * 1.06, r * 1.06, 5, 0.012), '#F08A1C');
  s += path(blob(x, y, r, r, 5, 0.012), moon ? mix(color, '#FFFFFF', 0.25) : '#FFD60A');
  s += path(blob(x - r * 0.14, y - r * 0.16, r * (moon ? 0.7 : 0.46), r * (moon ? 0.7 : 0.46), 6, 0.02), moon ? mix(color, '#FFFFFF', 0.6) : '#FFEB6A', { opacity: moon ? 0.9 : 0.8 });
  if (moon) {
    s += path(blob(x - r * 0.3, y - r * 0.2, r * 0.22, r * 0.2, 7), mix(color, P.shadow, 0.12), { opacity: 0.45 });
    s += path(blob(x + r * 0.28, y + r * 0.26, r * 0.28, r * 0.24, 8), mix(color, P.shadow, 0.12), { opacity: 0.4 });
    s += path(blob(x + r * 0.1, y - r * 0.45, r * 0.13, r * 0.12, 9), mix(color, P.shadow, 0.12), { opacity: 0.4 });
  }
  return s;
}

/** A cumulus: flat white heaps with a cobalt-violet belly. */
export function cloud(x, y, w, h, seed = 1, { tint = '#FFFFFF', belly = '#B7C7F0', alpha = 1 } = {}) {
  const r = rand(seed * 53 + 2);
  let s = '';
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i += 1) {
    const cx = x + (i / (n - 1)) * w;
    const k = 0.55 + 0.45 * Math.sin((i / (n - 1)) * Math.PI);
    s += path(blob(cx + 3, y + h * 0.15, w * 0.18 * k + 14, h * 0.5 * k + 8, seed + i), belly, { opacity: alpha * 0.9 });
  }
  for (let i = 0; i < n; i += 1) {
    const cx = x + (i / (n - 1)) * w;
    const k = 0.55 + 0.45 * Math.sin((i / (n - 1)) * Math.PI);
    s += path(blob(cx, y - h * 0.1 * k, w * 0.18 * k + 12, h * 0.5 * k + 6, seed + 20 + i), tint, { opacity: alpha });
  }
  return s;
}

/** A flat wash of dry-brush streaks (mist, limewash drag, sea shimmer). */
export function streaks(x, y, w, h, color, filterId, opacity = 0.6) {
  return rect(x, y, w, h, color, { filter: `url(#${filterId})`, opacity });
}

/** Sea from y0 to y1: three flat bands and drifting foam strokes; sunlit glints under the sun. */
export function sea(W, y0, y1, L, filterId, { glintX = null, deep = P.seaDeep, mid = P.sea, shallow = P.seaLight } = {}) {
  const h = y1 - y0;
  let s = vgrad(0, y0, W, h, [[0, mix(shallow, L.sky[2], 0.35)], [0.35, mid], [1, deep]]);
  const r = rand(21);
  for (let i = 0; i < 14; i += 1) {
    const yy = y0 + 6 + (i / 14) * h * 0.95;
    const k = 0.4 + (i / 14) * 0.9;
    s += line(`M${r() * W} ${yy}h${60 * k + r() * 120 * k}`, mix(shallow, '#FFFFFF', 0.25), 2 + k * 2.4, { opacity: 0.55 });
  }
  s += rect(-10, y0 + h * 0.25, W + 20, h * 0.18, P.foam, { filter: `url(#${filterId})`, opacity: 0.45 });
  s += rect(-10, y0 + h * 0.62, W + 20, h * 0.16, P.foam, { filter: `url(#${filterId})`, opacity: 0.35 });
  if (glintX != null) {
    for (let i = 0; i < 12; i += 1) {
      const k = i / 11;
      const wdt = 18 + k * 120;
      const yy = y0 + 6 + k * h * 0.9;
      s += path(slab(glintX - wdt / 2 + (r() - 0.5) * 30, yy, wdt, 4 + k * 5, 30 + i, 2), L.sunColor, { opacity: 0.85 - k * 0.35 });
    }
  }
  return s;
}

/** Stepped white cubes with terracotta roofs and blue doors climbing a hill. Returns the group. */
export function village(x, y, w, h, seed, L, { light = 1, tintFar = 0 } = {}) {
  const r = rand(seed * 71 + 5);
  const hill = `M${x} ${y + h}Q${x + w * 0.25} ${y + h * 0.35} ${x + w * 0.55} ${y + h * 0.42}Q${x + w * 0.85} ${y + h * 0.5} ${x + w} ${y + h * 0.1}L${x + w} ${y + h}Z`;
  let s = path(hill, mix(P.leafLight, '#BFD0B0', 0.35 + tintFar));
  const cols = 6;
  const rows = 4;
  for (let rr = 0; rr < rows; rr += 1) {
    for (let c = 0; c < cols; c += 1) {
      const bx = x + (c + 0.1 + r() * 0.3) * (w / cols);
      const by = y + h * (0.28 + rr * 0.17) + (c / cols) * h * 0.05 - (c > 3 ? (c - 3) * h * 0.07 : 0);
      const bw = (w / cols) * (0.5 + r() * 0.3);
      const bh = bw * (0.7 + r() * 0.5);
      const wall = mix(P.lime, L.wash, 0.12);
      s += path(slab(bx + 3, by + 4, bw, bh, seed * 10 + rr * 7 + c, 2), mix(P.cobaltLight, '#FFFFFF', 0.2 - tintFar * 0.1));
      s += path(slab(bx, by, bw, bh, seed * 10 + rr * 7 + c + 1, 2), wall);
      s += path(`M${bx - 3} ${by}L${bx + bw + 3} ${by}L${bx + bw - 2} ${by - bh * 0.18}L${bx + 2} ${by - bh * 0.18}Z`, r() > 0.3 ? P.terracotta : P.terracottaLight);
      s += path(slab(bx + bw * 0.62, by + bh * 0.4, bw * 0.2, bh * 0.58, 3, 1), P.cobalt);
      if (r() > 0.5) s += path(slab(bx + bw * 0.14, by + bh * 0.3, bw * 0.22, bh * 0.2, 4, 1), P.cobaltDeep);
    }
  }
  s += scatter(x, y + h * 0.5, w, h * 0.5, 14, 4, 9, [P.leaf, P.leafLight, P.boug], seed);
  return s;
}

/** A small fishing boat on the water, with its reflection. Origin at the waterline centre. */
export function boat(x, y, k, hullColor, seed, L) {
  const hull = `M${-70 * k} ${-14 * k}Q${-60 * k} ${14 * k} ${-30 * k} ${16 * k}L${40 * k} ${16 * k}Q${72 * k} ${6 * k} ${84 * k} ${-18 * k}Z`;
  let s = `<g transform="translate(${x} ${y})">`;
  s += path(`M${-70 * k} ${22 * k}Q0 ${34 * k} ${84 * k} ${22 * k}L${70 * k} ${36 * k}Q0 ${44 * k} ${-56 * k} ${36 * k}Z`, hullColor, { opacity: 0.3 });
  s += path(hull, mix(hullColor, P.shadow, 0.3), { transform: 'translate(3 3)' });
  s += path(hull, hullColor);
  s += path(`M${-66 * k} ${-12 * k}L${80 * k} ${-16 * k}L${78 * k} ${-8 * k}L${-62 * k} ${-4 * k}Z`, P.tile);
  s += path(`M${-18 * k} ${-14 * k}L${-18 * k} ${-40 * k}L${22 * k} ${-40 * k}L${28 * k} ${-14 * k}Z`, P.tile);
  s += path(slab(-10 * k, -34 * k, 14 * k, 12 * k, seed, 2), P.cobaltDeep);
  s += path(`M${-24 * k} ${-40 * k}L${34 * k} ${-40 * k}L${30 * k} ${-46 * k}L${-20 * k} ${-46 * k}Z`, P.terracotta);
  s += line(`M${44 * k} ${-16 * k}L${44 * k} ${-96 * k}`, '#6B4A2E', 3.4 * k);
  s += path(`M${46 * k} ${-92 * k}L${46 * k} ${-30 * k}L${84 * k} ${-26 * k}Z`, P.lime, { opacity: 0.95 });
  s += `</g>`;
  return s;
}

export function gull(x, y, k = 1) {
  return line(`M${x - 14 * k} ${y}Q${x - 7 * k} ${y - 9 * k} ${x} ${y}Q${x + 7 * k} ${y - 9 * k} ${x + 14 * k} ${y}`, '#FFFFFF', 3 * k) + line(`M${x - 14 * k} ${y + 1.5}Q${x - 7 * k} ${y - 7 * k} ${x} ${y + 1.5}`, P.cobaltLight, 1.2 * k, { opacity: 0.5 });
}

/** A lighthouse stub: white tower with a cobalt band and a lamp. */
export function lighthouse(x, y, k, L) {
  return `<g transform="translate(${x} ${y})">${path(`M${-16 * k} 0L${-11 * k} ${-74 * k}L${11 * k} ${-74 * k}L${16 * k} 0Z`, P.lime)}${path(`M${-14 * k} ${-26 * k}L${14 * k} ${-26 * k}L${13 * k} ${-42 * k}L${-13 * k} ${-42 * k}Z`, P.cobalt)}${path(slab(-14 * k, -90 * k, 28 * k, 16 * k, 3, 2), P.cobaltDeep)}${path(slab(-9 * k, -88 * k, 18 * k, 12 * k, 4, 2), P.lemonLight)}${path(`M${-17 * k} ${-90 * k}L0 ${-104 * k}L${17 * k} ${-90 * k}Z`, P.terracotta)}${path(`M${-16 * k} 0L${-11 * k} ${-74 * k}L${-5 * k} ${-74 * k}L${-9 * k} 0Z`, '#FFFFFF', { opacity: 0.5 })}</g>`;
}

/** Cobbles filling a polygon region: stone slabs with violet gaps. */
export function cobbles(x, y, w, h, seed, L, { rows = 6, base = P.stone } = {}) {
  const r = rand(seed * 337 + 1);
  // paving in several pigments, with deep violet gaps: warm stone, rose clay, cool lilac and the odd blue-grey slab
  const tints = ['#FFF6DC', '#D9B98A', '#E3A7A6', '#AFA6D6', '#9DB7D8'];
  let s = rect(x, y, w, h, mix(base, P.shadow, 0.4));
  for (let rr = 0; rr < rows; rr += 1) {
    const t0 = rr / rows;
    const t1 = (rr + 1) / rows;
    const yy = y + h * Math.pow(t0, 1.35);
    const hh = h * Math.pow(t1, 1.35) - h * Math.pow(t0, 1.35);
    const nPer = Math.round(10 + rr * 3);
    const cw = w / nPer;
    for (let c = -1; c < nPer; c += 1) {
      const cx = x + c * cw + (rr % 2) * (cw / 2) + (r() - 0.5) * 6;
      const col = mix(base, tints[Math.floor(r() * tints.length)], 0.22 + r() * 0.3);
      s += path(slab(cx + 2, yy + 2, cw - 4, hh - 3, seed * 50 + rr * 30 + c, 5), col);
      if (r() > 0.55) s += path(slab(cx + 5, yy + 4, (cw - 8) * 0.5, Math.max(2, hh * 0.28), 5, 3), '#FFFFFF', { opacity: 0.3 });
      if (r() > 0.8) s += path(slab(cx + cw * 0.4, yy + hh * 0.55, cw * 0.5, Math.max(2, hh * 0.3), 6, 3), P.shadow, { opacity: 0.12 });
    }
  }
  return s;
}

/** Azulejo front: rows of pinwheel tiles in cobalt and white, with a lemon trim and glazed double lines. */
export function azulejo(x, y, w, h, size = 62, seed = 1) {
  let s = rect(x, y, w, h, P.tile);
  const cols = Math.ceil(w / size);
  const rows = Math.ceil(h / size);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const tx = x + c * size;
      const ty = y + r * size;
      const m = (r + c) % 2;
      const cx = tx + size / 2;
      const cy = ty + size / 2;
      s += path(slab(tx + 2, ty + 2, size - 4, size - 4, seed + c * 7 + r, 3), m ? '#EEF1F7' : P.tile);
      // quarter-circle corners, then a four-point star
      s += path(`M${tx + 3} ${ty + 3}h${size * 0.3}a${size * 0.3} ${size * 0.3} 0 0 1 -${size * 0.3} ${size * 0.3}z`, P.cobalt);
      s += path(`M${tx + size - 3} ${ty + size - 3}h-${size * 0.3}a${size * 0.3} ${size * 0.3} 0 0 1 ${size * 0.3} -${size * 0.3}z`, P.cobalt);
      s += path(`M${cx} ${cy - size * 0.28}L${cx + size * 0.12} ${cy - size * 0.12}L${cx + size * 0.28} ${cy}L${cx + size * 0.12} ${cy + size * 0.12}L${cx} ${cy + size * 0.28}L${cx - size * 0.12} ${cy + size * 0.12}L${cx - size * 0.28} ${cy}L${cx - size * 0.12} ${cy - size * 0.12}Z`, m ? P.cobalt : P.cobaltLight);
      s += circle(cx, cy, size * 0.06, P.lemon);
      // the painted-glaze double line, offset (1.2, 0.8)
      s += path(slab(tx + 2, ty + 2, size - 4, size - 4, seed + c, 3), 'none', { stroke: P.cobalt, 'stroke-width': 1.6 });
      s += path(slab(tx + 3.2, ty + 2.8, size - 4, size - 4, seed + c, 3), 'none', { stroke: P.cobaltLight, 'stroke-width': 1.2, opacity: 0.4 });
    }
  }
  return s;
}

/** Striped awning, cobalt and white, with a scalloped valance. Occupies x..x+w, y..y+h; the valance hangs from y+h. */
export function awning(x, y, w, h, stripes = 10, { sway = false } = {}) {
  const sw = w / stripes;
  let s = '';
  for (let i = 0; i < stripes; i += 1) {
    const top = x + i * sw;
    const bot = x + i * sw - (i - stripes / 2) * 3;
    s += path(`M${top} ${y}L${top + sw} ${y}L${bot + sw + (i - stripes / 2 + 1) * 3 * 0} ${y + h}L${bot - 0} ${y + h}Z`, i % 2 ? P.tile : P.cobalt);
  }
  s += rect(x, y, w, 8, P.cobaltDeep);
  let v = '';
  for (let i = 0; i < stripes; i += 1) {
    const x0 = x + i * sw;
    v += path(`M${x0} ${y + h}h${sw}v18q${-sw / 2} 22 ${-sw} 0z`, i % 2 ? P.tile : P.cobalt);
  }
  return `<g class="awning">${s}<g class="valance">${v}</g></g>`;
}

export function bougainvillea(x, y, w, h, seed, { density = 1 } = {}) {
  const r = rand(seed * 211 + 4);
  let s = path(stroke([[x, y + h], [x + w * 0.3, y + h * 0.5], [x + w * 0.7, y + h * 0.3], [x + w, y]], 9, seed), '#5A4A2E');
  s += scatter(x - 10, y - 6, w + 20, h + 10, Math.round(40 * density), 9, 17, [P.leaf, P.leafLight, P.leafDeep], seed + 1);
  for (let i = 0; i < Math.round(52 * density); i += 1) {
    const px = x + r() * w;
    const py = y + (1 - px / (x + w)) * h * 0.3 + r() * h * 0.9;
    const col = [P.boug, P.bougLight, P.bougDeep, P.boug][Math.floor(r() * 4)];
    s += path(blob(px, py, 7 + r() * 8, 6 + r() * 7, seed + i, 0.12), col);
  }
  return s;
}

export function lemonTree(x, y, k, seed, L) {
  let s = path(`M${x - 9 * k} ${y}L${x - 5 * k} ${y - 90 * k}L${x + 5 * k} ${y - 90 * k}L${x + 9 * k} ${y}Z`, '#6B4A2E');
  for (const [dx, dy, rx, ry, c] of [[0, -150, 70, 58, P.leafDeep], [-40, -126, 48, 40, P.leaf], [44, -130, 46, 40, P.leaf], [-8, -166, 50, 40, P.leafLight], [26, -108, 36, 30, P.leafDeep]]) s += path(blob(x + dx * k + 3, y + dy * k + 4, rx * k, ry * k, seed + dx), P.leafDeep, { opacity: 0.6 }) + path(blob(x + dx * k, y + dy * k, rx * k, ry * k, seed + dy), c);
  s += scatter(x - 64 * k, y - 190 * k, 130 * k, 90 * k, 9, 4 * k, 6 * k, [P.leafLight], seed + 3);
  for (const [dx, dy] of [[-30, -130], [20, -116], [-6, -150], [44, -144], [-52, -108]]) s += path(blob(x + dx * k, y + dy * k, 12 * k, 10 * k, seed + dx), P.lemon) + path(blob(x + dx * k - 3, y + dy * k - 3, 5 * k, 3 * k, seed), P.lemonLight);
  s += path(`M${x - 34 * k} ${y - 2}L${x + 34 * k} ${y - 2}L${x + 26 * k} ${y + 52 * k}L${x - 26 * k} ${y + 52 * k}Z`, P.cobalt) + path(`M${x - 36 * k} ${y - 8 * k}h${72 * k}v${12 * k}h${-72 * k}z`, P.cobaltDeep) + path(`M${x - 34 * k} ${y - 2}h${68 * k}v${5 * k}h${-68 * k}z`, P.cobaltLight, { opacity: 0.5 });
  return s;
}

/** A paper lantern at (x, y): glowing body, ribs, tassel. */
export function lantern(x, y, k, color = P.terracottaLight, lit = false, halo = 1) {
  let s = line(`M${x} ${y - 30 * k}V${y - 16 * k}`, '#5A4A2E', 2);
  s += path(blob(x + 2, y + 2, 17 * k, 21 * k, 5), mix(color, P.shadow, 0.3));
  s += path(blob(x, y, 17 * k, 21 * k, 6), lit ? mix(color, P.lemonLight, 0.55) : color);
  s += line(`M${x - 17 * k} ${y}Q${x} ${y + 8 * k} ${x + 17 * k} ${y}M${x - 12 * k} ${y - 14 * k}Q${x} ${y - 8 * k} ${x + 12 * k} ${y - 14 * k}M${x - 12 * k} ${y + 14 * k}Q${x} ${y + 20 * k} ${x + 12 * k} ${y + 14 * k}`, mix(color, P.shadow, 0.4), 1.6);
  s += path(slab(x - 7 * k, y - 24 * k, 14 * k, 6 * k, 3, 1), P.cobaltDeep) + path(slab(x - 6 * k, y + 20 * k, 12 * k, 4 * k, 4, 1), P.cobaltDeep) + line(`M${x} ${y + 24 * k}v${8 * k}`, color, 2.6);
  // a lit lantern throws a halo: a wide orange wash, a pale yellow ring and a hot white core
  if (lit) s += rgrad(x, y, 150 * k * halo, '#FFA640', 0.34) + rgrad(x, y, 96 * k * halo, P.lemonLight, 0.7) + rgrad(x, y, 34 * k, '#FFFDE8', 0.95);
  return s;
}

export function star(x, y, r, color = '#FFF3B0') {
  return path(`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`, color);
}

/** Rocks of stone wall with an arched blue door; (x, y) is the wall's top-left corner. */
export function wall(x, y, w, h, seed, L, { door = null, windows = [], roof = true, tint = null } = {}) {
  const col = tint || mix(P.lime, L.wash, L.washAlpha * 0.8);
  let s = path(slab(x + 8, y + 6, w, h, seed, 3), mix(P.cobaltLight, P.shadow, 0.3), { opacity: 0.6 });
  s += path(slab(x, y, w, h, seed + 1, 3), col);
  s += rect(x + 2, y + 2, w - 4, h - 4, mix(col, '#FFFFFF', 0.4), { filter: `url(#dragA)`, opacity: 0.35 });
  if (roof) {
    s += path(`M${x - 10} ${y}L${x + w + 10} ${y}L${x + w + 2} ${y - 22}L${x - 2} ${y - 22}Z`, P.terracottaDeep);
    for (let i = 0; i < Math.floor(w / 22); i += 1) s += path(`M${x - 4 + i * 22} ${y}q11 12 22 0L${x + 6 + i * 22} ${y - 22}L${x - 2 + i * 22} ${y - 22}Z`, i % 2 ? P.terracotta : P.terracottaLight);
  }
  for (const wd of windows) {
    s += path(slab(wd.x - 4, wd.y - 4, wd.w + 8, wd.h + 8, seed + 5, 3), P.tile);
    s += path(slab(wd.x, wd.y, wd.w, wd.h, seed + 6, 2), P.cobaltDeep);
    s += path(slab(wd.x - 16, wd.y - 3, 14, wd.h + 6, seed + 7, 2), P.leaf) + path(slab(wd.x + wd.w + 2, wd.y - 3, 14, wd.h + 6, seed + 8, 2), P.leaf);
    s += line(`M${wd.x + wd.w / 2} ${wd.y}v${wd.h}`, P.tile, 3);
    s += path(slab(wd.x - 8, wd.y + wd.h + 6, wd.w + 16, 10, seed + 9, 2), P.terracotta) + path(blob(wd.x + wd.w * 0.25, wd.y + wd.h + 2, 9, 8, seed + 10), P.leafLight) + path(blob(wd.x + wd.w * 0.65, wd.y + wd.h, 8, 9, seed + 11), P.boug);
  }
  if (door) {
    const { x: dx, y: dy, w: dw, h: dh } = door;
    s += path(`M${dx - 8} ${dy + dh}V${dy + dw / 2}Q${dx - 8} ${dy - 8} ${dx + dw / 2} ${dy - 8}Q${dx + dw + 8} ${dy - 8} ${dx + dw + 8} ${dy + dw / 2}V${dy + dh}Z`, P.tile);
    s += path(`M${dx} ${dy + dh}V${dy + dw / 2}Q${dx} ${dy} ${dx + dw / 2} ${dy}Q${dx + dw} ${dy} ${dx + dw} ${dy + dw / 2}V${dy + dh}Z`, P.cobalt);
    s += path(`M${dx + dw * 0.5 + 2} ${dy + 6}Q${dx + dw - 4} ${dy + 6} ${dx + dw - 4} ${dy + dw / 2}V${dy + dh}H${dx + dw * 0.5 + 2}Z`, P.cobaltDeep, { opacity: 0.55 });
    for (let i = 1; i < 4; i += 1) s += line(`M${dx + 4} ${dy + dh * 0.2 + i * (dh * 0.18)}H${dx + dw - 4}`, P.cobaltLight, 2, { opacity: 0.55 });
    s += circle(dx + dw - 12, dy + dh * 0.58, 5, P.lemonDeep);
  }
  return s;
}

export { id as uid, vgrad as grad };
