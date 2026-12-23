// Chapters 2 to 5: noon wall, market afternoon, lantern lane, night. Each place has a far, mid and near layer in
// landscape and portrait. The near layer is shared (counter or ground); far and mid carry the place and its hour.
import { P, LIGHTS, mix } from './palette.js';
import { blob, poly, slab, stroke, rand, band } from './brush.js';
import { path, line, circle, rect, cast, scatter } from './shapes.js';
import { sky, sun, cloud, sea, village, boat, gull, lighthouse, awning, bougainvillea, lemonTree, lantern, star, wall, rgrad, vgrad, cobbles } from './env.js';
import { svgDoc } from './filters.js';
import { SIZES, GEOM, L, ground, counterTop, counterFace, groundKind, nets } from './scenes.js';

const dims = (o) => ({ ...SIZES[o], G: GEOM[o] });

/** The stand's posts, beam and (from chapter 2) the hung awning. */
function standFrame(o, Lt, { lit = false, awn = true, stripe = null } = {}) {
  const { W, G } = dims(o);
  const postTop = o === 'l' ? 56 : 120;
  const pl = o === 'l' ? 34 : 26;
  const pr = W - pl;
  let s = '';
  for (const px of [pl, pr]) s += path(slab(px - 9, postTop, 18, G.back + 10 - postTop, px, 3), P.cobaltDeep) + path(slab(px - 9, postTop, 6, G.back + 10 - postTop, px + 1, 2), P.cobaltLight, { opacity: 0.8 });
  s += path(slab(pl - 18, postTop - 8, pr - pl + 36, 20, 7, 4), P.cobalt) + path(slab(pl - 18, postTop - 8, pr - pl + 36, 6, 8, 3), P.cobaltLight, { opacity: 0.7 });
  if (awn) s += cast(`M${pl} ${postTop + 12}H${pr}V${postTop + 150}H${pl}Z`, G.quay + 20, { ...Lt, scaleY: 0.12 }, { alpha: 0.16 }) + awning(pl, postTop + 8, pr - pl, o === 'l' ? 84 : 70, 14);
  return { s, postTop, pl, pr };
}

function washOver(o, Lt, mul = 1) {
  const { W, G } = dims(o);
  return rect(0, 0, W, G.back + 10, Lt.wash, { opacity: Lt.washAlpha * 0.6 * mul, style: 'mix-blend-mode:screen' });
}

/** Near layer shared by all counter scenes after chapter 1. */
function nearCounter(ch) {
  return (o, kind = 'counter') => {
    const { W, H, G } = dims(o);
    const Lt = L(ch);
    let s = '';
    if (kind === 'ground') {
      s += path(blob(W - 130, H - 54, 70, 26, 3), '#B79A62') + path(blob(W - 130, H - 62, 50, 16, 4), '#D1B87C');
      s += path(slab(70, H - 90, 110, 70, 9, 6), '#C99A55') + path(slab(70, H - 90, 110, 14, 10, 4), '#E0B26B') + scatter(76, H - 118, 96, 40, 6, 12, 18, [P.lemon, P.lemonDeep], 4);
      s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.4, style: 'mix-blend-mode:screen' });
      return svgDoc(W, H, s, { seed: 13 + ch });
    }
    s += cobbles(-20, G.faceBottom - 6, W + 40, H - G.faceBottom + 20, 12 + ch, Lt, { rows: 4, base: mix(P.stone, Lt.wash, 0.3) });
    const sx = Lt.dx >= 0 ? 1 : -1;
    s += path(poly([[40, G.faceBottom], [W + 60, G.faceBottom], [W + 60 + sx * 140, G.faceBottom + 60], [160 + sx * 40, G.faceBottom + 60]], 4, 3), P.shadow, { opacity: Lt.shadowAlpha * 1.1, style: 'mix-blend-mode:multiply' });
    s += counterFace(W, G, Lt) + counterTop(W, G, Lt);
    if (ch === 5) s += rect(0, 0, W, H, '#1E4FA8', { opacity: 0.12, style: 'mix-blend-mode:multiply' });
    s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.5, style: 'mix-blend-mode:screen' });
    return svgDoc(W, H, s, { seed: 13 + ch });
  };
}

// ---- Chapter 2: noon wall --------------------------------------------------------------------------

function ch2Far(o) {
  const { W, H, G } = dims(o);
  const Lt = L(2);
  const hz = o === 'l' ? 392 : 390;
  let s = sky(W, hz + 30, Lt, 'dryA');
  const sx = o === 'l' ? 880 : 640;
  const sy = o === 'l' ? 214 : 250;
  s += sun(sx, sy, 50, Lt.sunColor, { halo: 1.2 });
  s += cloud(o === 'l' ? 120 : 80, 120, 200, 26, 31, { tint: '#FFFFFF', belly: '#DCE9FA', alpha: 0.85 });
  s += cloud(o === 'l' ? 560 : 400, 70, 180, 22, 33, { tint: '#FFFFFF', belly: '#DCE9FA', alpha: 0.75 });
  s += village(o === 'l' ? -20 : -30, hz - 200, o === 'l' ? 640 : 520, 240, 6, Lt, { tintFar: 0.05 });
  s += rect(-10, hz - 4, W + 20, 8, P.seaDeep, { opacity: 0.9 });
  s += sea(W, hz, G.quay + 6, Lt, 'dryA', { glintX: o === 'l' ? 900 : 620, shallow: '#9DEBDD' });
  s += boat(o === 'l' ? 520 : 300, hz + 44, 0.6, P.terracotta, 3, Lt);
  s += gull(o === 'l' ? 420 : 560, 210, 1.4) + gull(o === 'l' ? 470 : 600, 238, 1);
  s += rect(0, 0, W, G.quay + 6, Lt.wash, { opacity: Lt.washAlpha, style: 'mix-blend-mode:screen' });
  return svgDoc(W, H, s, { seed: 5 });
}

function ch2Mid(o, kind = 'counter') {
  const { W, H, G } = dims(o);
  const Lt = L(2);
  let s = ground(W, G.quay, G.front + 40, 8, Lt);
  s += rect(-10, G.quay - 2, W + 20, 14, '#CDB68C') + rect(-10, G.quay + 8, W + 20, 6, P.shadow, { opacity: 0.35 });
  const wx = o === 'l' ? 330 : 270;
  const wy = o === 'l' ? 292 : 300;
  const ww = W - wx + 20;
  const wh = G.quay + 22 - wy;
  const door = o === 'l' ? { x: 640, y: wy + 50, w: 92, h: wh - 50 } : { x: 520, y: wy + 40, w: 86, h: wh - 40 };
  s += wall(wx, wy, ww, wh, 14, Lt, { door, windows: o === 'l' ? [{ x: wx + 70, y: wy + 40, w: 50, h: 70 }, { x: 860, y: wy + 40, w: 50, h: 70 }] : [{ x: wx + 50, y: wy + 30, w: 44, h: 60 }, { x: 740, y: wy + 30, w: 44, h: 60 }] });
  // two pots with bare stems wait for the bougainvillea
  for (const px of o === 'l' ? [520, 780] : [350, 700]) {
    s += cast(`M${px - 24} ${G.quay + 22}h48v-44h-48z`, G.quay + 22, Lt, { alpha: 0.4 });
    s += path(`M${px - 26} ${G.quay + 22}L${px - 20} ${G.quay - 26}H${px + 20}L${px + 26} ${G.quay + 22}Z`, P.terracotta) + path(`M${px - 26} ${G.quay - 30}h52v10h-52z`, P.terracottaLight);
    s += line(`M${px} ${G.quay - 26}Q${px - 14} ${G.quay - 60} ${px - 8} ${G.quay - 92}M${px} ${G.quay - 26}Q${px + 16} ${G.quay - 56} ${px + 22} ${G.quay - 82}`, '#6B4A2E', 4);
  }
  const f = standFrame(o, Lt);
  s += f.s;
  // the stand's stool
  s += path(`M${o === 'l' ? 420 : 300} ${G.back}v-50h40v50`, '#6B4A2E', { opacity: 0 });
  if (kind === 'ground') s += groundKind(o, Lt);
  s += washOver(o, Lt);
  return svgDoc(W, H, s, { seed: 8 });
}

// ---- Chapter 3: market afternoon --------------------------------------------------------------------

function sail(x, y, k, hull, sailC) {
  return `<g transform="translate(${x} ${y})">${path(`M${-40 * k} 0Q${-30 * k} ${16 * k} ${-8 * k} ${16 * k}H${34 * k}Q${50 * k} ${6 * k} ${52 * k} ${-6 * k}Z`, hull)}${line(`M${6 * k} 0V${-96 * k}`, '#6B4A2E', 3 * k)}${path(`M${10 * k} ${-92 * k}V${-12 * k}H${48 * k}Z`, sailC)}${path(`M${2 * k} ${-84 * k}V${-12 * k}H${-30 * k}Z`, mix(sailC, '#FFFFFF', 0.5))}</g>`;
}

function bunting(x0, y0, x1, y1, sag, n, colors) {
  let s = line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`, '#6B4A2E', 2.6);
  for (let i = 1; i < n; i += 1) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
    s += path(`M${x - 11} ${y}L${x + 11} ${y}L${x} ${y + 26}Z`, colors[i % colors.length]);
  }
  return s;
}

function stall(x, y, w, h, c1, seed, Lt) {
  let s = cast(`M${x} ${y + h}h${w}v${-h}h${-w}z`, y + h + 6, Lt, { alpha: 0.28 });
  s += path(slab(x + 6, y + h * 0.42, w - 12, h * 0.58, seed, 3), '#B8935A') + path(slab(x + 6, y + h * 0.42, w - 12, 10, seed + 1, 3), '#D9B47A');
  s += awning(x, y, w, h * 0.36, 8).replace(/#1E4FA8/g, c1);
  for (let i = 0; i < 4; i += 1) s += path(blob(x + 22 + i * ((w - 44) / 3), y + h * 0.42 - 2, 17, 11, seed + i * 3), [P.lemon, P.terracottaLight, '#F07AAA', P.leafLight][(i + seed) % 4]);
  return s;
}

function ch3Far(o) {
  const { W, H, G } = dims(o);
  const Lt = L(3);
  const hz = o === 'l' ? 372 : 340;
  let s = sky(W, hz + 30, Lt, 'dryA');
  s += sun(o === 'l' ? 900 : 640, o === 'l' ? 215 : 235, 62, Lt.sunColor);
  s += cloud(80, 100, 260, 40, 41, { tint: '#FFFFFF', belly: '#C9DCF4', alpha: 0.95 }) + cloud(o === 'l' ? 520 : 400, 160, 230, 36, 43, { tint: '#FFFFFF', belly: '#C9DCF4', alpha: 0.9 }) + cloud(o === 'l' ? 800 : 560, 60, 240, 34, 45, { tint: '#FFF4DC', belly: '#E8CDB8', alpha: 0.9 });
  s += sea(W, hz, G.quay + 6, Lt, 'dryA', { glintX: o === 'l' ? 1000 : 700, shallow: '#C7EEDD' });
  // a harbor full of masts
  const bs = o === 'l' ? [[120, 40, 0.9], [250, 62, 1.1], [420, 36, 0.8], [600, 70, 1.15], [790, 40, 0.85], [930, 60, 1], [1100, 48, 0.9]] : [[100, 40, 0.8], [260, 66, 1], [430, 38, 0.8], [600, 64, 1.05], [790, 44, 0.85]];
  bs.forEach(([x, dy, k], i) => { s += sail(x, hz + dy, k, [P.cobalt, P.terracotta, P.cobaltDeep, '#2F7F6A'][i % 4], [P.lime, '#FFEFD0', P.lemonLight][i % 3]); });
  s += gull(o === 'l' ? 380 : 300, 120, 1.3) + gull(o === 'l' ? 430 : 350, 146, 1) + gull(o === 'l' ? 700 : 560, 98, 1.2);
  s += rect(0, 0, W, G.quay + 6, Lt.wash, { opacity: Lt.washAlpha, style: 'mix-blend-mode:screen' });
  return svgDoc(W, H, s, { seed: 6 });
}

function ch3Mid(o, kind = 'counter') {
  const { W, H, G } = dims(o);
  const Lt = L(3);
  let s = ground(W, G.quay, G.front + 40, 9, Lt);
  s += rect(-10, G.quay - 2, W + 20, 14, '#CDB68C') + rect(-10, G.quay + 8, W + 20, 6, P.shadow, { opacity: 0.35 });
  const top = o === 'l' ? 140 : 230;
  const ph = G.quay + 20 - top;
  s += stall(o === 'l' ? 26 : 16, top + 70, o === 'l' ? 230 : 190, ph - 70, P.lemon, 2, Lt) + stall(o === 'l' ? 930 : 690, top + 90, o === 'l' ? 230 : 190, ph - 90, '#F2705A', 4, Lt);
  s += stall(o === 'l' ? 270 : 220, top + 150, 150, ph - 150, P.cobalt, 7, Lt) + stall(o === 'l' ? 770 : 540, top + 150, 150, ph - 150, '#F2705A', 9, Lt);
  s += bunting(o === 'l' ? 40 : 30, top - 40, o === 'l' ? 1160 : 870, top - 30, 40, 18, [P.lemon, '#F2705A', P.cobalt, P.tile, P.boug]);
  s += bunting(o === 'l' ? 40 : 30, top + 10, o === 'l' ? 600 : 440, top + 40, 30, 10, [P.cobalt, P.lemon, '#F2705A']);
  s += bunting(o === 'l' ? 600 : 440, top + 40, o === 'l' ? 1160 : 870, top + 8, 30, 10, [P.cobalt, P.lemon, '#F2705A']);
  const f = standFrame(o, Lt);
  s += f.s;
  if (kind === 'ground') s += groundKind(o, Lt);
  s += washOver(o, Lt);
  return svgDoc(W, H, s, { seed: 9 });
}

// ---- Chapter 4: lantern eve ---------------------------------------------------------------------------

function hills(W, y, color, seed, amp) {
  return path(band(-10, W + 10, y, amp, y + 260, seed, 90), color);
}

function ch4Far(o) {
  const { W, H, G } = dims(o);
  const Lt = L(4);
  const hz = o === 'l' ? 372 : 350;
  let s = sky(W, hz + 30, Lt, 'dryA', { bandsNear: { y: hz - 90, h: 60 } });
  s += rgrad(o === 'l' ? 360 : 300, hz - 6, 300, '#FFB868', 0.55);
  s += sun(o === 'l' ? 360 : 300, hz - 10, 44, Lt.sunColor, { halo: 1.2 });
  for (const [x, y, r] of [[180, 70, 3], [420, 40, 2.5], [900, 80, 3], [1040, 130, 2.5], [700, 50, 2], [300, 120, 2]]) s += star(o === 'l' ? x : x * 0.7, y, r * 1.8);
  s += cloud(o === 'l' ? 700 : 400, 150, 300, 36, 51, { tint: '#F7B7C8', belly: '#8A5FA8', alpha: 0.8 }) + cloud(o === 'l' ? 140 : 100, 200, 220, 28, 53, { tint: '#FFC9A0', belly: '#B2619E', alpha: 0.7 });
  s += sea(W, hz, G.quay + 6, Lt, 'dryA', { glintX: o === 'l' ? 360 : 300, shallow: '#E39A86', mid: '#2F6FA8', deep: '#1B2F7A' });
  // hills and a bell tower in violet silhouette
  s += hills(W, hz - 70, '#5B3F8A', 3, 26) + hills(W, hz - 20, '#3B2F7A', 5, 18);
  const tx = o === 'l' ? 880 : 620;
  s += path(`M${tx - 18} ${hz - 10}V${hz - 120}H${tx + 18}V${hz - 10}Z`, '#2B2468') + path(`M${tx - 24} ${hz - 120}L${tx} ${hz - 160}L${tx + 24} ${hz - 120}Z`, '#2B2468') + path(`M${tx - 8} ${hz - 100}a8 14 0 0 1 16 0v18h-16z`, '#F5D27A');
  s += rect(0, 0, W, G.quay + 6, Lt.wash, { opacity: Lt.washAlpha, style: 'mix-blend-mode:screen' });
  return svgDoc(W, H, s, { seed: 7 });
}

function lanternString(x0, y0, x1, y1, sag, n, seed) {
  const r = rand(seed);
  let s = line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`, '#5A4A2E', 2.4);
  const cols = [P.terracottaLight, P.lemon, P.bougLight, '#F28C4B'];
  const out = [];
  for (let i = 1; i < n; i += 1) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
    out.push([x, y + 22, cols[Math.floor(r() * cols.length)]]);
  }
  return { cord: s, items: out };
}

function ch4Mid(o, kind = 'counter') {
  const { W, H, G } = dims(o);
  const Lt = L(4);
  let s = ground(W, G.quay, G.front + 40, 10, Lt, { base: mix(P.stone, '#B58AC8', 0.25) });
  s += rect(-10, G.quay - 2, W + 20, 14, '#A88AB5') + rect(-10, G.quay + 8, W + 20, 6, P.shadow, { opacity: 0.4 });
  // the lane's two white walls with arches, in violet dusk light
  const tint = mix(P.lime, '#E8B8D8', 0.35);
  const wy = o === 'l' ? 120 : 210;
  s += wall(o === 'l' ? 0 : -20, wy, o === 'l' ? 250 : 200, G.quay + 22 - wy, 16, Lt, { tint, door: o === 'l' ? { x: 90, y: wy + 190, w: 84, h: G.quay + 22 - wy - 190 } : null, windows: o === 'l' ? [{ x: 40, y: wy + 60, w: 44, h: 70 }] : [{ x: 40, y: wy + 40, w: 40, h: 62 }] });
  s += wall(o === 'l' ? 950 : 700, wy, o === 'l' ? 270 : 220, G.quay + 22 - wy, 17, Lt, { tint, windows: [{ x: o === 'l' ? 1010 : 750, y: wy + 70, w: 46, h: 74 }, { x: o === 'l' ? 1120 : 840, y: wy + 70, w: 46, h: 74 }] });
  // the dry fountain basin being tiled: a low round basin in the little square
  const fx = o === 'l' ? 600 : 450;
  const fy = G.quay + 10;
  s += cast(`M${fx - 90} ${fy}h180v-26h-180z`, fy + 4, Lt, { alpha: 0.3 });
  s += path(blob(fx, fy - 8, 100, 30, 3), P.cobaltDeep) + path(blob(fx, fy - 14, 94, 26, 4), P.tile) + path(blob(fx, fy - 18, 74, 18, 5), '#9DB7E8');
  for (let i = 0; i < 12; i += 1) s += path(slab(fx - 92 + i * 15.4, fy - 34, 12, 10, i, 1), i % 2 ? P.cobalt : P.lemon);
  s += path(`M${fx - 6} ${fy - 20}V${fy - 62}Q${fx} ${fy - 74} ${fx + 6} ${fy - 62}V${fy - 20}Z`, P.lemonDeep);
  // a ladder and a bucket of grout at the left
  const lx = o === 'l' ? 300 : 230;
  s += line(`M${lx} ${G.quay + 14}L${lx + 40} ${G.quay - 110}M${lx + 34} ${G.quay + 14}L${lx + 74} ${G.quay - 110}`, '#8E6A3A', 6);
  for (let i = 1; i < 6; i += 1) s += line(`M${lx + i * 6.5} ${G.quay + 14 - i * 21}h34`, '#8E6A3A', 4);
  s += path(slab(lx + 100, G.quay - 10, 36, 30, 3, 4), P.cobalt) + path(blob(lx + 118, G.quay - 8, 18, 6, 6), '#BFC8E4');
  const f = standFrame(o, Lt, { lit: true });
  s += f.s;
  // strings of lanterns converging toward the sea
  const strings = [[34, 44, 1166, 54, 36], [34, 90, 1166, 100, 46], [250, 130, 950, 140, 28]];
  strings.forEach(([x0, y0, x1, y1, sag], i) => {
    const sx = o === 'l' ? 1 : W / 1200;
    const ls = lanternString(x0 * sx, (o === 'l' ? y0 : y0 + 110), x1 * sx, (o === 'l' ? y1 : y1 + 110), sag, 12, 5 + i);
    s += ls.cord;
    ls.items.forEach(([x, y, c], j) => { s += lantern(x, y, 0.8 + 0.1 * (i === 2 ? -1 : 0), c, true); void j; });
  });
  if (kind === 'ground') s += groundKind(o, Lt);
  s += washOver(o, Lt);
  return svgDoc(W, H, s, { seed: 10 });
}

// ---- Chapter 5: the night ------------------------------------------------------------------------------

function nightSky(o, Lt, hz, clouds = true) {
  const { W, G } = dims(o);
  let s = sky(W, hz + 30, Lt, 'dryA', { clouds });
  const r = rand(77);
  for (let i = 0; i < 40; i += 1) s += star(r() * W, r() * (hz - 40), 1.6 + r() * 2.8, r() > 0.7 ? '#FFFFFF' : '#FFF3B0');
  const mx = o === 'l' ? 840 : 600;
  const my = o === 'l' ? 226 : 250;
  s += sun(mx, my, 64, '#FFF3B0', { moon: true });
  s += cloud(o === 'l' ? 80 : 40, 210, 340, 34, 61, { tint: '#6C86C8', belly: '#3B4F94', alpha: 0.55 }) + cloud(o === 'l' ? 640 : 400, 250, 300, 30, 63, { tint: '#7C93D2', belly: '#3B4F94', alpha: 0.5 });
  return { s, mx, my };
}

function ch5Far(o, kind) {
  const { W, H, G } = dims(o);
  const Lt = L(5);
  const hz = o === 'l' ? 380 : 360;
  const { s: sk, mx } = nightSky(o, Lt, hz, kind !== 'roof'); // on the roof the clouds are the clues, so the painted sky holds none
  let s = sk;
  // the far village with lit windows
  s += hills(W, hz - 60, '#1B2F7A', 4, 20);
  const r = rand(5);
  for (let i = 0; i < 18; i += 1) {
    const x = (i / 18) * W + r() * 30;
    const y = hz - 48 + r() * 30;
    const bw = 34 + r() * 22;
    const bh = 24 + r() * 26;
    s += path(slab(x, y, bw, bh, i, 2), '#26398A') + path(`M${x - 3} ${y}L${x + bw / 2} ${y - 14}L${x + bw + 3} ${y}Z`, '#1B2A6E');
    if (r() > 0.35) s += path(slab(x + bw * 0.3, y + bh * 0.3, 8, 10, i + 3, 1), '#FFD27A');
    if (r() > 0.6) s += path(slab(x + bw * 0.6, y + bh * 0.5, 7, 9, i + 4, 1), '#FFD27A');
  }
  s += sea(W, hz, G.quay + 6, Lt, 'dryA', { glintX: mx, shallow: '#C6D6F2', mid: '#3F5FA8', deep: '#16286E' });
  s += lighthouse(o === 'l' ? 120 : 90, hz + 6, 0.9, Lt) + path(`M${o === 'l' ? 120 : 90} ${hz - 90}L${o === 'l' ? 700 : 500} ${hz - 150}L${o === 'l' ? 700 : 500} ${hz - 30}Z`, '#FFF3B0', { opacity: 0.14 });
  s += boat(o === 'l' ? 560 : 300, hz + 66, 0.8, '#26398A', 2, Lt);
  s += rect(0, 0, W, G.quay + 6, '#1E4FA8', { opacity: 0.18, style: 'mix-blend-mode:multiply' });
  return svgDoc(W, H, s, { seed: 11 });
}

function ch5Mid(o, kind = 'counter') {
  const { W, H, G } = dims(o);
  const Lt = L(5);
  if (kind === 'roof') return roofMid(o);
  let s = ground(W, G.quay, G.front + 40, 11, Lt, { base: mix(P.stone, '#5C6FB8', 0.4) });
  s += rect(-10, G.quay - 2, W + 20, 14, '#6C79AA') + rect(-10, G.quay + 8, W + 20, 6, P.shadow, { opacity: 0.45 });
  const wy = o === 'l' ? 140 : 220;
  s += wall(o === 'l' ? 0 : -20, wy, o === 'l' ? 420 : 300, G.quay + 22 - wy, 18, Lt, { tint: mix(P.lime, '#6C86C8', 0.3), door: o === 'l' ? { x: 240, y: wy + 170, w: 92, h: G.quay + 22 - wy - 170 } : { x: 130, y: wy + 70, w: 80, h: G.quay + 22 - wy - 70 }, windows: [{ x: o === 'l' ? 60 : 40, y: wy + 70, w: 50, h: 78 }] });
  s += scatter(o === 'l' ? 330 : 280, wy + 20, 400, 200, 0, 1, 2, ['#fff'], 1);
  s += bougainvillea(o === 'l' ? 120 : 40, wy + 20, 300, 260, 7, { density: 0.9 });
  const f = standFrame(o, Lt, { lit: true });
  s += f.s;
  // the lamp: warm pool on the counter
  const lx = o === 'l' ? 560 : 450;
  s += line(`M${lx} ${f.postTop + 70}V${f.postTop + 110}`, '#5A4A2E', 3) + path(`M${lx - 22} ${f.postTop + 142}Q${lx} ${f.postTop + 100} ${lx + 22} ${f.postTop + 142}Z`, P.cobaltDeep) + path(blob(lx, f.postTop + 148, 12, 9, 3), '#FFF3B0');
  s += rgrad(lx, f.postTop + 150, 360, '#FFD27A', 0.5);
  const strings = [[34, 44, 1166, 54, 36]];
  strings.forEach(([x0, y0, x1, y1, sag], i) => {
    const sx = o === 'l' ? 1 : W / 1200;
    const ls = lanternString(x0 * sx, (o === 'l' ? y0 : y0 + 100), x1 * sx, (o === 'l' ? y1 : y1 + 100), sag, 12, 15 + i);
    s += ls.cord;
    ls.items.forEach(([x, y, c]) => { s += lantern(x, y, 0.8, c, true); });
  });
  if (kind === 'ground') s += groundKind(o, Lt);
  s += rect(0, 0, W, G.back + 10, '#1E4FA8', { opacity: 0.1, style: 'mix-blend-mode:multiply' });
  return svgDoc(W, H, s, { seed: 12 });
}

/** The roof terrace: a stone parapet with balusters, a chimney, a paved terracotta floor in perspective, pots. */
function roofMid(o) {
  const { W, H } = dims(o);
  const Lt = L(5);
  const top = o === 'l' ? 540 : 620;
  // the floor: square terracotta paving receding to the parapet
  let s = cobbles(-20, top, W + 40, H - top + 20, 52, Lt, { rows: 7, base: mix(P.terracotta, '#E9B2A2', 0.35) });
  s += path(poly([[-20, top], [W + 20, top], [W + 20, top + 36], [-20, top + 36]], 3, 2), P.cast, { opacity: 0.5, style: 'mix-blend-mode:multiply' });
  // the parapet: a low white wall with a cap and a row of balusters, and posts at both ends
  s += path(slab(-10, top - 92, W + 20, 20, 5, 4), '#EEEAF8') + path(slab(-10, top - 92, W + 20, 7, 6, 3), '#FFFFFF', { opacity: 0.8 });
  s += path(slab(-10, top - 14, W + 20, 16, 7, 3), '#E1DCF0');
  for (let x = 16; x < W; x += 44) s += path(`M${x} ${top - 72}h20q8 24 0 36q-8 14 0 58h-20q8 -44 0 -58q-8 -12 0 -36z`, '#F4F1FB') + path(`M${x} ${top - 72}h7v94h-7z`, P.cast, { opacity: 0.18, style: 'mix-blend-mode:multiply' });
  // chimney at the left, standing on the floor behind the parapet
  s += cast(`M60 ${top - 92}h80v-120h-80z`, top + 10, { ...Lt, scaleY: 0.5, dx: -0.35 }, { alpha: 0.35 });
  s += path(slab(60, top - 222, 80, 134, 3, 3), '#D8D2E8') + path(slab(52, top - 236, 96, 18, 4, 3), '#8E3A22') + path(slab(70, top - 212, 60, 10, 5, 2), '#B9B2D0', { opacity: 0.6 });
  // a lemon bush in a pot at the right
  s += path(`M${W - 150} ${top + 40}L${W - 140} ${top - 20}H${W - 60}L${W - 50} ${top + 40}Z`, P.terracotta) + path(blob(W - 100, top - 50, 56, 44, 5), P.leafDeep) + path(blob(W - 108, top - 56, 40, 32, 6), P.leaf) + path(blob(W - 120, top - 44, 9, 7, 7), P.lemon) + path(blob(W - 84, top - 70, 9, 7, 8), P.lemon);
  s += rect(0, 0, W, H, '#1E4FA8', { opacity: 0.16, style: 'mix-blend-mode:multiply' });
  return svgDoc(W, H, s, { seed: 14 });
}

function roofNear(o) {
  const { W, H } = dims(o);
  // nothing in front of the controls: only a soft dark edge at the very bottom
  return svgDoc(W, H, rect(0, H - 40, W, 40, P.cast, { opacity: 0.18, style: 'mix-blend-mode:multiply' }), { seed: 15 });
}

export const PLACES = {
  2: { far: ch2Far, mid: ch2Mid, near: nearCounter(2) },
  3: { far: ch3Far, mid: ch3Mid, near: nearCounter(3) },
  4: { far: ch4Far, mid: ch4Mid, near: nearCounter(4) },
  5: { far: ch5Far, mid: ch5Mid, near: (o, kind) => (kind === 'roof' ? roofNear(o) : nearCounter(5)(o, kind)) },
};
