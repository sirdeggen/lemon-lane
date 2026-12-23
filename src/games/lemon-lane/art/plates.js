// The story plates: each chapter's opening is its own picture, not one frame with a new backdrop.
// c1 the quay steps and the boat at first light, c2 the arched door at noon, c3 between the market stalls,
// c4 the upper lane under lanterns, c5 the lane at night, end the long supper table.
// Each plate has a far and mid layer behind the figures and a near layer in front of them (nets, crates, a table).
import { P, mix } from './palette.js';
import { blob, poly, slab, rand } from './brush.js';
import { path, line, rect, cast } from './shapes.js';
import { sky, sun, cloud, sea, village, boat, gull, lighthouse, awning, bougainvillea, lemonTree, lantern, star, wall, rgrad, cobbles, azulejo } from './env.js';
import { svgDoc } from './filters.js';
import { SIZES, L } from './scenes.js';

/** Where the figures' feet stand in each plate, per orientation. */
export const PLATE_GROUND = {
  c1: { l: 722, p: 960 }, c2: { l: 720, p: 960 }, c3: { l: 720, p: 960 }, c4: { l: 720, p: 960 }, c5: { l: 720, p: 960 }, c5b: { l: 720, p: 960 }, end: { l: 736, p: 975 },
};

const dims = (o) => ({ ...SIZES[o] });
const lemonHeap = (x, y, n, seed) => {
  const r = rand(seed);
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const dx = (r() - 0.5) * 70;
    const dy = -r() * 30;
    s += path(blob(x + dx + 2, y + dy + 3, 15, 12, seed + i), P.lemonDeep, { opacity: 0.8 }) + path(blob(x + dx, y + dy, 15, 12, seed + i + 9), P.lemon) + path(blob(x + dx - 4, y + dy - 4, 5, 3, seed + i), P.lemonLight);
  }
  return s;
};
const crate = (x, y, w, h, seed) => path(slab(x + 4, y + 5, w, h, seed, 3), P.shadow, { opacity: 0.0 }) + path(slab(x, y, w, h, seed, 4), '#C99A55') + path(slab(x, y, w, 14, seed + 1, 3), '#E0B26B') + line(`M${x + 6} ${y + h * 0.5}H${x + w - 6}M${x + 6} ${y + h * 0.8}H${x + w - 6}`, '#8E6A3A', 3) + path(slab(x, y + h - 8, w, 8, seed + 2, 2), '#8E6A3A');
const basket = (x, y, k, fill) => `<g transform="translate(${x} ${y}) scale(${k})">${path('M-44 -6Q0 -54 44 -6L36 46L-36 46Z', '#C99A55')}${line('M-40 6H40M-36 20H36M-32 34H32', '#8E6A32', 3.4)}${line('M-44 -6Q0 -64 44 -6', '#8E6A32', 5)}${fill}</g>`;
const rope = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${[0, 1, 2, 3].map((i) => `<ellipse cx="0" cy="${-i * 7}" rx="${52 - i * 4}" ry="${17 - i}" fill="none" stroke="${i % 2 ? '#B79A62' : '#D1B87C'}" stroke-width="9"/>`).join('')}${path('M40 -6Q96 0 130 12', 'none', { stroke: '#C7AA70', 'stroke-width': 9, 'stroke-linecap': 'round' })}</g>`;
const pot = (x, y, k, flower = P.boug) => `<g transform="translate(${x} ${y}) scale(${k})">${path('M-34 -52L34 -52L26 0L-26 0Z', P.terracotta)}${path('M-38 -62H38V-48H-38Z', P.terracottaDeep)}${path('M-30 -50L-18 -50L-14 0L-24 0Z', P.terracottaLight, { opacity: 0.6 })}${path(blob(-14, -84, 26, 22, 3), P.leaf)}${path(blob(18, -80, 24, 20, 4), P.leafDeep)}${path(blob(0, -96, 22, 18, 5), P.leafLight)}${[[-18, -92], [10, -100], [24, -84], [-2, -78]].map(([a, b], i) => path(blob(a, b, 9, 8, 7 + i), flower)).join('')}</g>`;

// ---- c1: the quay steps and the boat at first light -------------------------------------------------------

function c1(o) {
  const { W, H } = dims(o);
  const Lt = L(1);
  const land = o === 'l';
  const hz = land ? 330 : 430;
  const qy = land ? 600 : 760; // the quay's edge
  const far = () => {
    let s = sky(W, hz + 30, Lt, 'dryA');
    s += sun(land ? 190 : 250, hz - 70, 54, Lt.sunColor);
    s += cloud(land ? 520 : 480, 110, 230, 34, 2, { tint: '#FFE3D2', belly: '#F2A9A0' }) + cloud(land ? 860 : 120, 170, 180, 28, 4, { tint: '#FFE3D2', belly: '#F2A9A0' });
    s += village(land ? 700 : 480, hz - 190, land ? 520 : 440, 220, 5, Lt, { tintFar: 0.1 });
    s += lighthouse(land ? 640 : 410, hz + 6, 0.8, Lt);
    s += sea(W, hz, qy + 20, Lt, 'dryA', { glintX: land ? 190 : 250 });
    s += boat(land ? 470 : 360, hz + 110, 0.9, P.terracotta, 3, Lt) + boat(land ? 880 : 700, hz + 70, 0.55, P.cobalt, 5, Lt);
    s += gull(land ? 560 : 300, 150, 1.4) + gull(land ? 640 : 380, 185, 1.1);
    return svgDoc(W, H, s, { seed: 61 });
  };
  const mid = () => {
    let s = cobbles(-20, qy, W + 40, H - qy + 20, 7, Lt, { rows: 6, base: mix(P.stone, '#E9B2A2', 0.28) });
    // the quay wall and coping, and the stone steps going down to the water at the left
    s += path(slab(-10, qy - 18, W + 20, 30, 4, 4), '#CDB78F') + path(slab(-10, qy - 18, W + 20, 9, 5, 3), '#F4E6C5');
    const x0 = land ? 40 : 20;
    for (let i = 0; i < 5; i += 1) s += path(slab(x0 + i * 22, qy - 10 - i * 5 + 0, 300 - i * 44, 22, 20 + i, 3), mix('#D9C59B', '#FFFFFF', i * 0.06)) + path(slab(x0 + i * 22, qy + 8 - i * 5, 300 - i * 44, 8, 30 + i, 2), '#9A86B8', { opacity: 0.7 });
    // bollards and a mooring ring
    s += path(slab(land ? 960 : 740, qy - 74, 40, 74, 8, 8), '#6E5A44') + path(slab(land ? 952 : 732, qy - 84, 56, 18, 9, 7), '#8A7358') + line(`M${land ? 1000 : 780} ${qy - 66}Q${land ? 1060 : 840} ${qy - 20} ${land ? 1120 : 900} ${qy - 40}`, '#B79A62', 7);
    // the shadow of the whole quay edge, long and violet toward the right
    s += cast(`M0 ${qy - 18}H${W}V${qy}H0Z`, qy + 10, { ...Lt, scaleY: 0.2 }, { alpha: 0.4 });
    s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.5, style: 'mix-blend-mode:screen' });
    return svgDoc(W, H, s, { seed: 62 });
  };
  const near = () => {
    // the bow of the boat comes in from the bottom left; coiled rope, a net and a lemon crate in front of the feet
    let s = `<g transform="translate(${land ? -40 : -60} ${H - (land ? 70 : 90)})">${path('M0 40Q100 -50 360 -40L350 80H0Z', mix(P.terracotta, P.shadow, 0.3), { transform: 'translate(6 8)' })}${path('M0 40Q100 -50 360 -40L350 80H0Z', P.terracotta)}${path('M0 40Q100 -50 360 -40L356 -28Q104 -36 8 52Z', P.tile)}${path('M30 60Q130 -20 330 -14L330 4Q130 -4 20 76Z', P.terracottaLight, { opacity: 0.55 })}</g>`;
    s += rope(land ? 1010 : 720, H - 60, 1.05);
    s += crate(land ? 760 : 520, H - 100, 130, 80, 40) + lemonHeap(land ? 826 : 586, H - 96, 8, 44);
    s += `<g opacity="0.95">${line(`M${land ? 300 : 200} ${H - 20}Q${land ? 420 : 320} ${H - 70} ${land ? 560 : 440} ${H - 22}`, '#8E7A52', 3)}${line(`M${land ? 330 : 230} ${H - 20}Q${land ? 440 : 340} ${H - 60} ${land ? 560 : 440} ${H - 34}`, '#8E7A52', 2)}</g>`;
    s += cast(`M${land ? 760 : 520} ${H - 100}h130v80h-130z`, H - 14, { ...Lt, scaleY: 0.3 }, { alpha: 0.35 });
    return svgDoc(W, H, s, { seed: 63 });
  };
  return { far: far(), mid: mid(), near: near() };
}

// ---- c2: the arched door at noon -----------------------------------------------------------------------------

function c2(o) {
  const { W, H } = dims(o);
  const Lt = L(2);
  const land = o === 'l';
  const gy = land ? 560 : 730; // the foot of the wall
  const far = () => {
    let s = sky(W, gy, Lt, 'dryA');
    s += sun(land ? 940 : 700, land ? 120 : 130, 54, Lt.sunColor);
    s += cloud(land ? 200 : 100, 90, 200, 28, 3) + cloud(land ? 520 : 400, 150, 170, 22, 6);
    return svgDoc(W, H, s, { seed: 71 });
  };
  const mid = () => {
    const top = land ? 70 : 150;
    let s = '';
    // one long white wall with an arched cobalt door in the middle and a shuttered window each side
    s += wall(-20, top, W + 40, gy - top + 14, 12, Lt, { roof: true, door: { x: W / 2 - 112, y: top + (land ? 150 : 170), w: 224, h: gy - top - (land ? 150 : 170) + 10 }, windows: [{ x: land ? 170 : 90, y: top + 170, w: 76, h: 120 }, { x: land ? 880 : 690, y: top + 170, w: 76, h: 120 }] });
    // bougainvillea over the arch and down the left side
    s += bougainvillea(W / 2 - 250, top + 40, 500, 150, 14, { density: 1.7 });
    s += bougainvillea(land ? -10 : -20, top + 40, 190, 330, 15, { density: 1.3 });
    // the ground with noon shadows hard and short, pooled under the wall
    s += cobbles(-20, gy, W + 40, H - gy + 20, 16, Lt, { rows: 6, base: mix(P.stone, '#FFF6DC', 0.2) });
    s += path(poly([[-20, gy], [W + 20, gy], [W + 20, gy + 40], [-20, gy + 40]], 3, 2), P.cast, { opacity: 0.55, style: 'mix-blend-mode:multiply' });
    s += path(slab(W / 2 - 150, gy, 300, 90, 8, 10), P.cast, { opacity: 0.35, style: 'mix-blend-mode:multiply' });
    s += lemonTree(land ? 1100 : 810, gy + 10, 0.9, 6, Lt);
    return svgDoc(W, H, s, { seed: 72 });
  };
  const near = () => {
    let s = pot(land ? 70 : 60, H - 28, 1.15, P.boug) + pot(land ? 160 : 150, H - 14, 0.9, P.lemon);
    s += basket(land ? 1080 : 800, H - 38, 1.15, lemonHeap(0, 0, 10, 8));
    s += cast(`M${land ? 1030 : 750} ${H - 90}h110v60h-110z`, H - 8, { ...Lt, scaleY: 0.18 }, { alpha: 0.5 });
    return svgDoc(W, H, s, { seed: 73 });
  };
  return { far: far(), mid: mid(), near: near() };
}

// ---- c3: between the market stalls -----------------------------------------------------------------------

function c3(o) {
  const { W, H } = dims(o);
  const Lt = L(3);
  const land = o === 'l';
  const gy = land ? 600 : 760;
  const stall = (x, y, w, h, flip, seed) => {
    let s = path(slab(x + 6, y + 70, w, h, seed, 4), P.cast, { opacity: 0.0 });
    s += path(slab(x, y + 70, 14, h - 70, seed + 1, 2), '#6B4A2E') + path(slab(x + w - 14, y + 70, 14, h - 70, seed + 2, 2), '#6B4A2E');
    s += awning(x - 8, y, w + 16, land ? 80 : 70, 8);
    s += path(slab(x, y + h - 120, w, 120, seed + 3, 4), '#C99A55') + azulejo(x + 6, y + h - 112, w - 12, 100, 50, seed);
    s += path(slab(x - 6, y + h - 126, w + 12, 16, seed + 4, 3), '#E0B26B');
    for (let i = 0; i < 4; i += 1) s += lemonHeap(x + 40 + i * ((w - 80) / 3), y + h - 132, 5, seed + i * 3);
    return s;
  };
  const far = () => {
    let s = sky(W, gy - 60, Lt, 'dryA');
    s += sun(land ? 1010 : 720, land ? 210 : 260, 50, Lt.sunColor);
    s += cloud(land ? 180 : 80, 90, 220, 32, 3) + cloud(land ? 560 : 380, 150, 190, 28, 5);
    s += village(land ? 220 : 120, 280, land ? 760 : 660, 220, 9, Lt, { tintFar: 0.05 });
    s += sea(W, land ? 410 : 480, land ? 520 : 640, Lt, 'dryA', { glintX: land ? 1010 : 720 });
    s += boat(land ? 580 : 440, land ? 470 : 560, 0.7, P.cobalt, 4, Lt) + gull(land ? 380 : 250, 130, 1.2);
    return svgDoc(W, H, s, { seed: 81 });
  };
  const mid = () => {
    let s = cobbles(-20, gy - 40, W + 40, H - gy + 60, 17, Lt, { rows: 6, base: mix(P.stone, '#FFD27A', 0.3) });
    s += stall(land ? -30 : -40, land ? 140 : 230, land ? 330 : 270, land ? 480 : 520, false, 20);
    s += stall(land ? 900 : 670, land ? 140 : 230, land ? 330 : 270, land ? 480 : 520, true, 30);
    // bunting across the lane between the stall awnings
    const by = land ? 170 : 260;
    s += line(`M${land ? 290 : 220} ${by}Q${W / 2} ${by + 70} ${land ? 920 : 690} ${by}`, '#5A4A2E', 2.6);
    for (let i = 1; i < 12; i += 1) {
      const t = i / 12;
      const x = (land ? 290 : 220) + ((land ? 920 : 690) - (land ? 290 : 220)) * t;
      const y = (1 - t) * (1 - t) * by + 2 * t * (1 - t) * (by + 70) + t * t * by;
      s += path(`M${x - 11} ${y}L${x + 11} ${y}L${x} ${y + 30}Z`, [P.boug, P.lemon, P.cobalt, P.tile, P.terracottaLight][i % 5]);
    }
    s += cast(`M0 ${gy - 40}H${W}V${gy + 20}H0Z`, gy + 30, Lt, { alpha: 0.25 });
    s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.5, style: 'mix-blend-mode:screen' });
    return svgDoc(W, H, s, { seed: 82 });
  };
  const near = () => {
    let s = crate(land ? 30 : 20, H - 120, 160, 100, 50) + crate(land ? 96 : 80, H - 190, 120, 78, 52) + lemonHeap(land ? 106 : 90, H - 186, 7, 53) + lemonHeap(land ? 98 : 84, H - 118, 7, 54);
    s += basket(land ? 1070 : 790, H - 46, 1.35, lemonHeap(0, 0, 11, 55));
    s += basket(land ? 960 : 700, H - 24, 0.95, path(blob(0, -4, 36, 16, 3), '#F2A25C') + path(blob(-14, -12, 10, 8, 5), '#F28C3A') + path(blob(14, -10, 10, 8, 6), '#F28C3A'));
    return svgDoc(W, H, s, { seed: 83 });
  };
  return { far: far(), mid: mid(), near: near() };
}

// ---- c4: the upper lane under the first lanterns ---------------------------------------------------------

function c4(o) {
  const { W, H } = dims(o);
  const Lt = L(4);
  const land = o === 'l';
  const hz = land ? 330 : 400;
  const gy = land ? 620 : 770;
  const strings = land ? [[0, 70, W, 100, 40], [80, 170, W - 80, 190, 40]] : [[0, 120, W, 150, 34], [60, 230, W - 60, 250, 36]];
  const far = () => {
    let s = sky(W, hz + 40, Lt, 'dryA');
    s += sun(land ? 360 : 300, hz - 20, 64, Lt.sunColor);
    s += village(land ? 380 : 260, hz - 170, land ? 620 : 520, 220, 7, Lt, { tintFar: 0.12 });
    s += sea(W, hz + 20, gy - 40, Lt, 'dryA', { glintX: land ? 360 : 300, shallow: '#E39A86', mid: '#2F6FA8', deep: '#1B2F7A' });
    s += star(land ? 900 : 700, 80, 5) + star(land ? 760 : 560, 130, 4);
    return svgDoc(W, H, s, { seed: 91 });
  };
  const mid = () => {
    const tint = mix(P.lime, '#E8B8D8', 0.35);
    let s = cobbles(-20, gy - 30, W + 40, H - gy + 50, 31, Lt, { rows: 6, base: mix(P.stone, '#B58AC8', 0.3) });
    s += wall(land ? -20 : -30, land ? 40 : 120, land ? 340 : 270, gy - (land ? 40 : 120) + 10, 41, Lt, { tint, door: { x: land ? 110 : 70, y: land ? 300 : 360, w: 90, h: gy - (land ? 300 : 360) + 10 }, windows: [{ x: land ? 230 : 170, y: land ? 150 : 220, w: 44, h: 70 }] });
    s += wall(land ? 880 : 650, land ? 70 : 150, land ? 350 : 280, gy - (land ? 70 : 150) + 10, 42, Lt, { tint, windows: [{ x: land ? 930 : 700, y: land ? 190 : 270, w: 44, h: 70 }, { x: land ? 1060 : 800, y: land ? 190 : 270, w: 44, h: 70 }] });
    s += bougainvillea(land ? 880 : 650, land ? 60 : 140, 300, 220, 19, { density: 1.2 });
    // the dry fountain basin in the little square, ringed with half-laid tiles
    const fx = W / 2;
    const fy = gy + 40;
    s += cast(`M${fx - 120} ${fy}h240v-40h-240z`, fy + 14, Lt, { alpha: 0.4 });
    s += path(blob(fx, fy + 6, 130, 36, 3), P.cobaltDeep) + path(blob(fx, fy - 4, 120, 32, 4), '#E8E0D0') + path(blob(fx, fy - 8, 96, 22, 5), '#B8B0C8');
    for (let i = 0; i < 12; i += 1) s += path(slab(fx - 112 + i * 20, fy - 34 + Math.abs(i - 5.5) * 0.8, 15, 13, i, 1), i % 2 ? P.cobalt : P.lemon);
    s += path(`M${fx - 9} ${fy - 14}V${fy - 84}Q${fx} ${fy - 104} ${fx + 9} ${fy - 84}V${fy - 14}Z`, P.lemonDeep);
    strings.forEach(([x0, y0, x1, y1, sag], i) => {
      s += line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`, '#5A4A2E', 2.6);
      const n = 12 - i * 2;
      for (let k = 1; k < n; k += 1) {
        const t = k / n;
        const x = x0 + (x1 - x0) * t;
        const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
        s += lantern(x, y + 24, 0.95 - i * 0.12, [P.terracottaLight, P.lemon, P.bougLight, '#F28C4B'][(k + i) % 4], true);
      }
    });
    s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.5, style: 'mix-blend-mode:screen' });
    return svgDoc(W, H, s, { seed: 92 });
  };
  const near = () => {
    let s = pot(land ? 80 : 60, H - 20, 1.3, P.bougLight) + pot(land ? 1110 : 830, H - 30, 1.1, P.lemon);
    s += rgrad(W / 2, H - 20, 420, P.lemonLight, 0.22);
    s += `<g transform="translate(${land ? 960 : 700} ${H - 28})">${path('M-18 -4L18 -4L14 -50L-14 -50Z', P.cobaltDeep)}${path(blob(0, -66, 22, 28, 3), P.lemonLight)}${rgrad(0, -66, 90, P.lemonLight, 0.6)}${path('M-8 -92h16v8h-16z', P.cobaltDeep)}</g>`;
    return svgDoc(W, H, s, { seed: 93 });
  };
  return { far: far(), mid: mid(), near: near() };
}

// ---- c5: the lane at night, the stand shut up and the tape on the counter ----------------------------

function c5(o) {
  const { W, H } = dims(o);
  const Lt = L(5);
  const land = o === 'l';
  const hz = land ? 330 : 400;
  const gy = land ? 620 : 770;
  const far = () => {
    let s = sky(W, hz + 40, Lt, 'dryA');
    const r = rand(19);
    for (let i = 0; i < 60; i += 1) s += star(r() * W, r() * (hz - 10), 1.2 + r() * 2.8, '#FFF3B0');
    s += sun(land ? 930 : 660, land ? 130 : 150, 56, Lt.sunColor, { moon: true });
    s += village(land ? 300 : 200, hz - 150, land ? 640 : 560, 200, 7, Lt, { tintFar: 0.2 });
    s += sea(W, hz + 20, gy - 40, Lt, 'dryA', { glintX: land ? 930 : 660, shallow: '#C6D6F2', mid: '#3F5FA8', deep: '#16286E' });
    return svgDoc(W, H, s, { seed: 101 });
  };
  const mid = () => {
    let s = cobbles(-20, gy - 30, W + 40, H - gy + 50, 33, Lt, { rows: 6, base: mix(P.stone, '#5C6FB8', 0.4) });
    s += wall(land ? -20 : -30, land ? 70 : 150, land ? 330 : 260, gy - (land ? 70 : 150) + 10, 43, Lt, { tint: mix(P.lime, '#4F63B0', 0.62), door: { x: land ? 100 : 60, y: land ? 300 : 350, w: 90, h: gy - (land ? 300 : 350) + 10 }, windows: [{ x: land ? 220 : 160, y: land ? 160 : 230, w: 44, h: 70 }] });
    s += wall(land ? 890 : 660, land ? 90 : 170, land ? 340 : 270, gy - (land ? 90 : 170) + 10, 44, Lt, { tint: mix(P.lime, '#4F63B0', 0.62), windows: [{ x: land ? 950 : 710, y: land ? 210 : 290, w: 44, h: 70 }] });
    // two windows lit warm, and a string of lanterns
    s += rgrad(land ? 972 : 732, land ? 245 : 325, 120, P.lemonLight, 0.5) + rgrad(land ? 242 : 182, land ? 195 : 265, 110, P.lemonLight, 0.45);
    const y0 = land ? 100 : 170;
    s += line(`M${land ? 330 : 260} ${y0}Q${W / 2} ${y0 + 70} ${land ? 890 : 660} ${y0 + 10}`, '#5A4A2E', 2.4);
    for (let k = 1; k < 8; k += 1) {
      const t = k / 8;
      const x = (land ? 330 : 260) + ((land ? 890 : 660) - (land ? 330 : 260)) * t;
      const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (y0 + 70) + t * t * (y0 + 10);
      s += lantern(x, y + 22, 0.85, [P.terracottaLight, P.lemon, P.bougLight][k % 3], true);
    }
    s += rect(0, 0, W, H, '#1E4FA8', { opacity: 0.14, style: 'mix-blend-mode:multiply' });
    return svgDoc(W, H, s, { seed: 102 });
  };
  const near = () => {
    // the counter's tiled edge crosses the bottom, with a brass lamp and the paper tape rolled up on it
    const y = H - (land ? 150 : 170);
    let s = path(slab(-10, y, W + 20, H - y + 10, 6, 6), P.cobalt) + azulejo(0, y + 22, W, H - y - 10, 66, 5) + path(slab(-10, y - 6, W + 20, 28, 7, 5), P.tile) + path(slab(-10, y - 6, W + 20, 8, 8, 3), P.cobaltLight, { opacity: 0.7 });
    s += `<g transform="translate(${land ? 150 : 110} ${y - 6})">${path('M-24 0L24 0L18 -14L-18 -14Z', P.brass)}${path('M-6 -14H6V-70H-6Z', P.brassEdge)}${path('M-30 -70Q0 -110 30 -70Z', P.brass)}${rgrad(0, -64, 150, P.lemonLight, 0.5)}</g>`;
    s += `<g transform="translate(${land ? 1040 : 760} ${y - 8})">${path(blob(0, -10, 54, 18, 3), '#F4EEDC')}${path(blob(-12, -34, 40, 26, 4), '#FBF6E6')}${line('M-40 -30H20M-40 -22H14', '#B8A98A', 2)}</g>`;
    s += rect(0, 0, W, H, '#1E4FA8', { opacity: 0.12, style: 'mix-blend-mode:multiply' });
    return svgDoc(W, H, s, { seed: 103 });
  };
  return { far: far(), mid: mid(), near: near() };
}

// ---- end: the Lantern Supper, one long table ---------------------------------------------------------------

function end(o) {
  const { W, H } = dims(o);
  const Lt = L(5);
  const land = o === 'l';
  const gy = land ? 640 : 800;
  const far = () => {
    let s = sky(W, gy, Lt, 'dryA');
    const r = rand(29);
    for (let i = 0; i < 70; i += 1) s += star(r() * W, r() * (gy - 200), 1.2 + r() * 3, '#FFF3B0');
    s += sun(land ? 900 : 640, 120, 52, Lt.sunColor, { moon: true });
    s += village(land ? 260 : 140, gy - 330, land ? 680 : 600, 210, 7, Lt, { tintFar: 0.22 });
    s += sea(W, gy - 140, gy + 20, Lt, 'dryA', { glintX: land ? 900 : 640, shallow: '#C6D6F2', mid: '#3F5FA8', deep: '#16286E' });
    return svgDoc(W, H, s, { seed: 111 });
  };
  const mid = () => {
    let s = cobbles(-20, gy - 20, W + 40, H - gy + 40, 34, Lt, { rows: 6, base: mix(P.stone, '#5C6FB8', 0.4) });
    // strings of lit lanterns across the whole picture; on a tall screen they hang in four wide swags down the sky, each
    // lantern with a small halo, so that every one is seen as a lantern and not as one yellow cloud
    const strings = land ? [[60, 0], [130, 1], [200, 2]] : [[96, 0], [226, 1], [356, 2], [486, 3]];
    for (const [y0, i] of strings) {
      const sag = land ? 40 + i * 6 : 64;
      const slope = land ? 20 : (i % 2 ? -30 : 30);
      s += line(`M0 ${y0}Q${W / 2} ${y0 + sag * 2} ${W} ${y0 + slope}`, '#5A4A2E', 2.4);
      const n = land ? 13 - i : 8;
      for (let k = 1; k < n; k += 1) {
        const t = k / n;
        const x = W * t;
        const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (y0 + sag * 2) + t * t * (y0 + slope);
        s += lantern(x, y + 22, land ? 0.8 : 1.0, [P.terracottaLight, P.lemon, P.bougLight, '#F28C4B'][(k + i) % 4], true, land ? 1 : 0.62);
      }
    }
    s += rect(0, 0, W, H, '#1E4FA8', { opacity: 0.1, style: 'mix-blend-mode:multiply' });
    return svgDoc(W, H, s, { seed: 112 });
  };
  const near = () => {
    // the table: a white cloth with a cobalt scallop hem, glasses, a jug and lemons on it
    const ty = H - (land ? 190 : 210);
    let s = path(slab(-10, ty, W + 20, H - ty + 10, 3, 4), '#F6F1E3') + path(slab(-10, ty + 16, W + 20, H - ty, 4, 2), P.tile);
    s += path(`M-10 ${ty + 54}h${W + 20}v18q${-(W + 20) / 2} 0 0 0z`, 'none');
    for (let i = 0; i < 20; i += 1) s += path(`M${i * (W / 19) - 8} ${ty + 56}q${W / 38} 30 ${W / 19} 0z`, i % 2 ? P.cobalt : P.cobaltLight);
    s += path(slab(-10, ty + 40, W + 20, 16, 6, 2), P.cobalt);
    s += rect(0, ty + 70, W, H - ty - 70, P.cast, { opacity: 0.18, style: 'mix-blend-mode:multiply' });
    s += path(slab(-10, ty - 10, W + 20, 22, 9, 4), '#FFFFFF') + path(slab(-10, ty + 6, W + 20, 8, 10, 2), P.cast, { opacity: 0.22 });
    const gl = (x, y, fill) => `<g transform="translate(${x} ${y})">${path('M-14 0L14 0L11 -40L-11 -40Z', '#DFF2F6', { opacity: 0.55 })}${path('M-12 -2L12 -2L10 -22L-10 -22Z', fill)}${line('M-12 -40H12', '#FFFFFF', 3, { opacity: 0.7 })}</g>`;
    const xs = land ? [110, 210, 330, 470, 700, 850, 980, 1090] : [70, 160, 260, 380, 520, 640, 740, 830];
    xs.forEach((x, i) => { s += gl(x, ty - 2 + (i % 2) * 8, i % 3 === 0 ? '#F3D34A' : i % 3 === 1 ? '#F8E26E' : '#F3D34A'); });
    s += `<g transform="translate(${land ? 580 : 440} ${ty - 4})">${path('M-42 0L42 0L36 -90Q0 -112 -36 -90Z', '#EAF6F8', { opacity: 0.6 })}${path('M-40 -2L40 -2L35 -66L-35 -66Z', '#F3D34A')}${line('M-36 -90H36', '#FFFFFF', 3, { opacity: 0.8 })}</g>`;
    s += lemonHeap(land ? 410 : 320, ty - 2, 7, 61) + lemonHeap(land ? 780 : 600, ty - 2, 8, 63);
    s += `<g transform="translate(${land ? 1130 : 860} ${ty - 4})">${rgrad(0, -50, 110, P.lemonLight, 0.55)}${path(blob(0, -50, 22, 30, 3), P.lemonLight)}${path('M-14 -2h28l-4 -16h-20z', P.cobaltDeep)}</g>`;
    return svgDoc(W, H, s, { seed: 113 });
  };
  return { far: far(), mid: mid(), near: near() };
}

const SCENES = { c1, c2, c3, c4, c5, c5b: c5, end };
const memo = new Map();
/** One layer of one plate: `id` is the chapter or c5b or end. */
export function plateLayer(id, layer, o) {
  const key = `${id}|${o}`;
  if (!memo.has(key)) memo.set(key, SCENES[id](o));
  return memo.get(key)[layer];
}
