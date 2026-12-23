// The Lane: one scene looking down the lane to the sea, built from what she has done. Items come from the save
// (derived, never stored). The light is the furthest chapter she has reached.
import { P, LIGHTS, mix } from './palette.js';
import { blob, poly, slab, stroke, rand } from './brush.js';
import { path, line, circle, rect, cast, scatter } from './shapes.js';
import { sky, sun, cloud, sea, village, boat, gull, awning, bougainvillea, lemonTree, lantern, star, wall, rgrad, cobbles } from './env.js';
import { svgDoc } from './filters.js';
import { SIZES, L } from './scenes.js';
import { crate } from './props.js';

/** Where things stand, in art units, per orientation. Feet positions for people; tiles in a projected quad. */
export const LANE = {
  l: {
    horizon: 330, ground: 430,
    stand: { x: 30, w: 430, counter: 700 },
    fountain: [660, 575], bench: [930, 660], tree: [520, 650], door: [110, 330],
    tiles: { far: [[420, 600], [900, 600]], near: [[270, 800], [980, 800]] },
    ring: [[560, 600], [610, 622], [720, 622], [770, 600], [665, 640], [660, 560]],
    people: {
      audrey: [200, 716, 0.74, 'bust'], mia: [880, 668, 0.62, 'bust'], olivia: [980, 668, 0.62, 'bust'], luke: [520, 690, 0.66, 'full'], tristan: [790, 690, 0.66, 'full'],
      hugh: [400, 744, 0.66, 'full'], daddy: [1100, 724, 0.8, 'full'], bella: [1150, 640, 0.66, 'full'], mommy: [1040, 650, 0.72, 'full'], tomas: [640, 716, 0.7, 'full'], rosa: [700, 760, 0.86, 'full'],
    },
    // the resting scene shows what she made, large and calm: Audrey stands in front of her stand, the neighbors in two rows
    rest: {
      audrey: [205, 850, 0.98, 'full'],
      slots: [[330, 706, 0.7], [880, 706, 0.7], [412, 774, 0.72], [868, 778, 0.72], [520, 612, 0.58], [820, 612, 0.58]],
    },
    // on the lane the neighbors stand round the pavement, never on it
    lane: [[330, 706, 0.7], [412, 774, 0.72], [520, 612, 0.58], [820, 612, 0.58], [1060, 704, 0.7], [1132, 748, 0.72], [1150, 646, 0.62], [1004, 642, 0.62], [740, 612, 0.58], [600, 612, 0.58]],
    cat: [330, 660], sign: [600, 40],
  },
  p: {
    horizon: 260, ground: 330,
    stand: { x: 20, w: 400, counter: 780 },
    fountain: [470, 560], bench: [700, 640], tree: [450, 700], door: [70, 300],
    tiles: { far: [[210, 610], [680, 610]], near: [[130, 930], [690, 930]] },
    ring: [[360, 590], [410, 614], [530, 614], [580, 590], [470, 636], [470, 548]],
    people: {
      audrey: [190, 790, 0.78, 'bust'], mia: [640, 650, 0.62, 'bust'], olivia: [740, 650, 0.62, 'bust'], luke: [370, 650, 0.62, 'full'], tristan: [590, 650, 0.62, 'full'],
      hugh: [300, 800, 0.66, 'full'], daddy: [830, 790, 0.78, 'full'], bella: [840, 690, 0.64, 'full'], mommy: [780, 720, 0.7, 'full'], tomas: [560, 800, 0.7, 'full'], rosa: [450, 850, 0.8, 'full'],
    },
    rest: {
      audrey: [255, 930, 1.02, 'full'],
      slots: [[560, 604, 0.66], [700, 604, 0.66], [330, 594, 0.62], [820, 612, 0.66], [440, 600, 0.62]],
    },
    lane: [[560, 604, 0.66], [700, 604, 0.66], [330, 594, 0.62], [820, 612, 0.66], [440, 600, 0.62], [250, 560, 0.58], [620, 560, 0.58], [770, 560, 0.58], [60, 620, 0.6], [860, 700, 0.6]],
    cat: [300, 748], sign: [300, 40],
  },
};

/** Flags for the items in the lane, as a short string (also the cache key). */
export const sigOf = (d) => `lane:${d.awning ? 'a' : ''}${d.bougainvillea ? 'b' : ''}${d.bench ? 'n' : ''}${d.fountain ? 'f' : ''}${d.lanterns ? 'l' : ''}${d.sign2 ? 's' : ''}${d.tomasPlays || d.tomasWaits ? 't' : ''}`;

export function laneFar(ch, o) {
  const { W, H } = SIZES[o];
  const A = LANE[o];
  const Lt = L(ch);
  const hz = A.horizon;
  let s = sky(W, hz + 40, Lt, 'dryA');
  const night = ch === 5;
  const sx = o === 'l' ? LIGHTS[ch - 1].sun.x * W : 640;
  const sy = o === 'l' ? Math.min(hz - 20, LIGHTS[ch - 1].sun.y * H) : 200;
  if (night) {
    const r = rand(9);
    for (let i = 0; i < 40; i += 1) s += star(r() * W, r() * (hz - 30), 1.4 + r() * 2.4, '#FFF3B0');
  }
  s += sun(sx, o === 'l' ? Math.min(sy, hz - 40) : 190, ch === 2 ? 46 : 54, Lt.sunColor, { moon: night });
  if (ch === 3) s += cloud(60, 90, 240, 38, 3, { tint: '#FFFFFF', belly: '#C9DCF4' }) + cloud(o === 'l' ? 520 : 400, 150, 220, 34, 5, { tint: '#FFFFFF', belly: '#C9DCF4' });
  s += village(o === 'l' ? 330 : 200, hz - 190, o === 'l' ? 540 : 520, 210, 7, Lt, { tintFar: 0.1 });
  const deepSea = night ? { shallow: '#C6D6F2', mid: '#3F5FA8', deep: '#16286E' } : ch === 4 ? { shallow: '#E39A86', mid: '#2F6FA8', deep: '#1B2F7A' } : {};
  s += sea(W, hz, A.ground + 20, Lt, 'dryA', { glintX: sx, ...deepSea });
  s += boat(o === 'l' ? 700 : 420, hz + 44, 0.55, P.terracotta, 3, Lt) + gull(o === 'l' ? 560 : 360, 150, 1.3);
  return svgDoc(W, H, s, { seed: 21 + ch });
}

export function laneMid(ch, o, sig) {
  const { W, H } = SIZES[o];
  const A = LANE[o];
  const Lt = L(ch);
  // the signature is `lane:<flags>`: look at the flags only (the prefix itself spells a, n and l)
  const flags = sig.slice(sig.indexOf(':') + 1);
  const has = (c) => flags.includes(c);
  const tint = ch === 4 ? mix(P.lime, '#E8B8D8', 0.35) : ch === 5 ? mix(P.lime, '#6C86C8', 0.3) : null;
  let s = cobbles(-20, A.ground, W + 40, H - A.ground, 31, Lt, { rows: 8, base: mix(P.stone, ch === 5 ? '#5C6FB8' : ch === 4 ? '#B58AC8' : Lt.wash, ch === 5 ? 0.4 : 0.3) });
  // left walls with the blue door; right houses
  const wy = o === 'l' ? 90 : 170;
  s += wall(o === 'l' ? -10 : -20, wy, o === 'l' ? 330 : 250, A.ground + 30 - wy, 41, Lt, { tint, door: { x: A.door[0], y: A.door[1], w: 84, h: A.ground + 30 - A.door[1] }, windows: [{ x: o === 'l' ? 230 : 160, y: wy + 70, w: 44, h: 66 }] });
  s += wall(o === 'l' ? 880 : 640, wy + 20, o === 'l' ? 340 : 280, A.ground + 30 - wy - 20, 42, Lt, { tint, windows: [{ x: o === 'l' ? 940 : 690, y: wy + 100, w: 44, h: 70 }, { x: o === 'l' ? 1060 : 790, y: wy + 100, w: 44, h: 70 }] });
  if (has('b')) s += bougainvillea(o === 'l' ? 20 : 10, wy - 10, o === 'l' ? 300 : 230, 290, 9, { density: 1.2 });
  // the stand: posts, counter, awning
  const st = A.stand;
  const top = o === 'l' ? 470 : 600;
  s += path(slab(st.x, top, 16, st.counter - top, 5, 3), P.cobaltDeep) + path(slab(st.x + st.w - 16, top, 16, st.counter - top, 6, 3), P.cobaltDeep);
  s += path(slab(st.x - 8, top - 6, st.w + 16, 16, 7, 4), P.cobalt);
  if (has('a')) s += awning(st.x - 6, top + 4, st.w + 12, 60, 10);
  s += cast(`M${st.x} ${st.counter}h${st.w}v-100h-${st.w}z`, st.counter + 70, { ...Lt, scaleY: Math.max(0.12, Lt.scaleY * 0.4) }, { alpha: 0.2 });
  s += path(slab(st.x - 6, st.counter - 4, st.w + 12, 86, 8, 6), P.tile);
  for (let i = 0; i < Math.ceil((st.w + 12) / 44); i += 1) s += path(`M${st.x - 2 + i * 44} ${st.counter + 6}l20 -3l20 3l-20 24z`, i % 2 ? P.cobalt : P.cobaltLight, { opacity: 0.9 }) + path(`M${st.x + 2 + i * 44} ${st.counter + 40}l16 -4l16 4l-16 20z`, i % 2 ? P.cobaltLight : P.cobalt, { opacity: 0.85 });
  s += path(slab(st.x - 6, st.counter - 8, st.w + 12, 12, 9, 4), P.cobalt) + path(slab(st.x - 6, st.counter - 8, st.w + 12, 4, 10, 2), P.cobaltLight, { opacity: 0.7 });
  // lemon tree in a blue pot
  if (has('a') || ch >= 1) s += cast(`M${A.tree[0] - 12} ${A.tree[1]}h24v-120h-24z`, A.tree[1] + 52, Lt, { alpha: 0.3 }) + lemonTree(A.tree[0], A.tree[1], 0.62, 5, Lt);
  // fountain in the little square
  if (has('f')) {
    const [fx, fy] = A.fountain;
    s += cast(`M${fx - 100} ${fy}h200v-40h-200z`, fy + 10, Lt, { alpha: 0.28 });
    s += path(blob(fx, fy + 4, 116, 34, 3), P.cobaltDeep) + path(blob(fx, fy - 4, 108, 30, 4), P.tile) + path(blob(fx, fy - 8, 86, 20, 5), '#7FD2E6');
    for (let i = 0; i < 14; i += 1) s += path(slab(fx - 106 + i * 15.2, fy - 28 + Math.abs(i - 6.5) * 0.4, 12, 11, i, 1), i % 2 ? P.cobalt : P.lemon);
    s += path(`M${fx - 8} ${fy - 10}V${fy - 74}Q${fx} ${fy - 92} ${fx + 8} ${fy - 74}V${fy - 10}Z`, P.lemonDeep) + path(blob(fx, fy - 84, 22, 14, 7), P.lemon) + path(blob(fx - 6, fy - 88, 8, 5, 8), P.lemonLight);
  }
  // the bench
  if (has('n')) {
    const [bx, by] = A.bench;
    s += cast(`M${bx - 100} ${by}h200v-70h-200z`, by + 40, Lt, { alpha: 0.3 });
    s += path(slab(bx - 108, by - 66, 216, 18, 3, 3), P.cobalt) + path(slab(bx - 108, by - 66, 216, 6, 4, 2), P.cobaltLight, { opacity: 0.8 });
    s += path(slab(bx - 108, by - 10, 216, 20, 5, 3), P.cobaltDeep) + path(slab(bx - 108, by - 12, 216, 8, 6, 3), P.cobalt);
    s += path(slab(bx - 100, by + 8, 14, 44, 7, 2), P.cobaltDeep) + path(slab(bx + 86, by + 8, 14, 44, 8, 2), P.cobaltDeep);
    s += path(slab(bx - 96, by - 66, 12, 56, 9, 2), P.cobaltDeep) + path(slab(bx + 84, by - 66, 12, 56, 10, 2), P.cobaltDeep);
  }
  // strings of lanterns converging toward the sea
  if (has('l')) {
    const strings = o === 'l' ? [[0, 60, 1200, 90, 30], [120, 150, 1060, 170, 34], [300, 220, 900, 230, 24]] : [[0, 120, 900, 140, 26], [100, 200, 800, 220, 30]];
    strings.forEach(([x0, y0, x1, y1, sag], i) => {
      s += line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`, '#5A4A2E', 2.4);
      const n = 11 - i * 2;
      for (let k = 1; k < n; k += 1) {
        const t = k / n;
        const x = x0 + (x1 - x0) * t;
        const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
        s += lantern(x, y + 24, 0.8 - i * 0.12, [P.terracottaLight, P.lemon, P.bougLight, '#F28C4B'][(k + i) % 4], true);
      }
    });
  }
  if (o === 'p') s += laneForeground(Lt);
  s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.5, style: 'mix-blend-mode:screen' });
  if (ch === 5) s += rect(0, 0, W, H, '#1E4FA8', { opacity: 0.14, style: 'mix-blend-mode:multiply' });
  return svgDoc(W, H, s, { seed: 31 + ch });
}

/**
 * The near end of a tall lane, beside the pavement: the awning's striped shadow across the cobbles, a pot of
 * bougainvillea at the left and Rosa's lemon barrow at the right. They stand where the pavement never reaches.
 */
function laneForeground(Lt) {
  let s = '';
  // the awning's cast stripes, leaning the way this hour's light says
  const lean = Lt.dx * 160;
  for (let i = 0; i < 6; i += 1) {
    const x0 = 20 + i * 132;
    s += path(`M${x0} 780h58l${lean + 30} 200h-58z`, P.cast, { opacity: 0.1 + Lt.shadowAlpha * 0.08, style: 'mix-blend-mode:multiply' });
  }
  // the pot
  s += `<ellipse cx="70" cy="944" rx="66" ry="12" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/>`;
  s += bougainvillea(-4, 758, 160, 140, 17, { density: 1.4 });
  s += path('M24 890L112 890L102 950L34 950Z', P.terracottaDeep, { transform: 'translate(3 3)' }) + path('M24 888L112 888L102 948L34 948Z', P.terracotta) + path('M20 880h96v14h-96z', P.terracottaLight);
  // the barrow: a wooden tray on two shafts and one wheel, a heap of lemons
  s += `<g transform="translate(800 946) scale(.9)"><ellipse cx="0" cy="8" rx="150" ry="14" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/>${crate(8)}<g transform="translate(-14 -2)">${path('M-110 -20L-190 -62M110 -20L190 -62', 'none', { stroke: '#6B4A2E', 'stroke-width': 9, 'stroke-linecap': 'round' })}</g>${circle(0, -22, 34, '#6B4A2E')}${circle(0, -22, 24, '#C99A55')}${circle(0, -22, 7, '#6B4A2E')}</g>`;
  return s;
}

/** Nothing here changes while she plays: foreground cobbles in front of the pavement and a coil of rope. */
export function laneNear(ch, o) {
  const { W, H } = SIZES[o];
  const Lt = L(ch);
  let s = path(poly([[0, H - 30], [W, H - 30], [W, H], [0, H]], 3, 2), mix(P.stone, Lt.wash, 0.3), { opacity: 0.0 });
  s += path(blob(W - 90, H - 24, 60, 20, 3), '#B79A62', { opacity: 0.0 });
  return svgDoc(W, H, s, { seed: 40 });
}

export const LANE_BUILD = { far: laneFar, mid: laneMid, near: laneNear };
