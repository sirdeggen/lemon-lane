// The jug puzzles' pieces on a window too small for the picture's own layout (a phone, upright or on its side):
// every piece is placed in window pixels inside the free rectangle `play`, then handed back in the picture's units.
// Pure; test/lemon-lane-geom.test.js proves them whole, big enough, and apart on every shape.
import { toArt } from './geom.js';
import { GEOM } from '../art/scenes.js';

const G = 4;

/**
 * Window rectangles for every thing she can touch (hit squares), and the pictures' places, for a free rectangle `P`
 * in the picture `fit`. `faces` is the span between the two people's faces: nothing stands on a face while there is room.
 */
export function mixBoxes(fit, P, two) {
  const wide = P.w / P.h > 1.2;
  const T = wide ? 58 : 62; // a touch square: 56 is the least on a phone on its side, 60 elsewhere
  const pitch = T + G;
  const GE = GEOM[fit.o];
  const faceL = fit.ox + (GE.audreyX + 75) * fit.s;
  const faceR = fit.ox + (GE.guestX - 75) * fit.s;
  const sq = (cx, cy, w = T, h = T) => ({ x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h });
  const out = { T, sprites: {}, jugs: [], chips: [], cups: [], cards: [], glasses: null };
  const chips3 = (cx, top) => [0, 1, 2].map((k) => ({ x: Math.round(cx - 1.5 * pitch + G / 2 + k * pitch), y: top, w: T, h: T }));
  if (wide) {
    const chipTop = P.y + P.h - T;
    const base = chipTop - G;
    if (!two) {
      // the three supplies and the three chips share the bottom row; the jug stands over the chips
      const rowW = 6 * pitch + 20;
      const x0 = P.x + (P.w - rowW) / 2;
      ['lemon', 'sugar', 'water'].forEach((w, i) => { out.sprites[w] = sq(x0 + T / 2 + i * pitch, chipTop + T / 2); });
      const jx = x0 + 3 * pitch + 20 + 1.5 * pitch;
      const jh = Math.max(84, Math.min(132, base - P.y - 2));
      out.jugs.push({ cx: jx, base, hit: { x: Math.round(jx - 54), y: Math.round(base - jh), w: 108, h: jh } });
      out.chips.push(chips3(jx, chipTop));
      out.cups.push(sq(jx + 54 + 8 + T / 2, base - T / 2 - 6));
      const cw = 118;
      out.cards.push({ x: Math.round(Math.max(P.x + 4, faceL + 6)), y: P.y + 2, w: cw, h: Math.round(cw * 0.72) });
      out.glasses = [jx + 54 + 8 + T + 20, base];
    } else {
      // a jug and a cup either side of the supplies, the chips of each under its jug
      const cA = P.x + 0.23 * P.w;
      const cB = P.x + 0.77 * P.w;
      const sx = P.x + P.w / 2;
      const sp = Math.min(70, (P.h - T) / 2);
      ['lemon', 'sugar', 'water'].forEach((w, i) => { out.sprites[w] = sq(sx, P.y + P.h / 2 + (i - 1) * sp); });
      [[cA, 0], [cB, 1]].forEach(([c, i]) => {
        const left = c - 89;
        const jx = i ? left + T + 8 + 54 : left + 54;
        const cupx = i ? left + T / 2 : left + 108 + 8 + T / 2;
        out.jugs.push({ cx: jx, base, hit: { x: Math.round(jx - 54), y: Math.round(base - 84), w: 108, h: 84 } });
        out.chips.push(chips3(c, chipTop));
        out.cups.push(sq(cupx, base - T / 2 - 4));
        out.cards.push({ x: Math.round(jx - 42), y: P.y + 2, w: 84, h: 61 });
      });
      out.glasses = [sx, P.y + 24];
    }
  } else {
    // upright: the supplies in a row under the faces, the jug under them with the cup beside it, the chips at the foot
    const row = Math.max(P.y + T / 2 + 4, Math.min(P.y + 84, P.y + P.h * 0.26));
    ['lemon', 'sugar', 'water'].forEach((w, i) => { out.sprites[w] = sq(P.x + P.w * (1 + 2 * i) / 6, row); });
    const chipRows = two ? 2 : 1;
    const chipTop = P.y + P.h - chipRows * T - (chipRows - 1) * G;
    const base = chipTop - G - 2;
    const jugH = Math.max(84, Math.min(150, base - (row + T / 2 + 8)));
    if (!two) {
      const jx = P.x + P.w / 2;
      out.jugs.push({ cx: jx, base, hit: { x: Math.round(jx - 54), y: Math.round(base - jugH), w: 108, h: jugH } });
      out.chips.push(chips3(jx, chipTop));
      out.cups.push(sq(P.x + P.w - T / 2 - 2, base - T / 2 - 6));
      out.cards.push({ x: P.x + 2, y: Math.round(base - 96), w: Math.round(P.w / 2 - 62), h: 76 });
      out.glasses = [P.x + P.w - 120, base];
    } else {
      [0, 1].forEach((i) => {
        const bx = P.x + (i ? P.w / 2 + 3 : 0);
        const bw = P.w / 2 - 3;
        // a jug and its cup side by side (the cup outermost), the chips of the jug in two rows under both
        const used = 84 + G + T;
        const left = bx + (bw - used) / 2;
        const jx = i ? left + T + G + 42 : left + 42;
        const cupx = i ? left + T / 2 : left + 84 + G + T / 2;
        out.jugs.push({ cx: jx, base, hit: { x: Math.round(jx - 42), y: Math.round(base - jugH), w: 84, h: jugH } });
        out.chips.push([0, 1, 2].map((k) => ({ x: Math.round(bx + bw / 2 - T - G / 2 + (k % 2) * pitch), y: chipTop + Math.floor(k / 2) * pitch, w: T, h: T })));
        out.cups.push(sq(cupx, base - T / 2 - 4));
        out.cards.push({ x: Math.round(bx + (i ? bw - 96 : 0)), y: Math.round(row + T / 2 + 8), w: 96, h: 62 });
      });
      out.glasses = [P.x + P.w / 2 - 60, P.y + 20];
    }
  }
  return out;
}

/** The same, in the picture's units, for `fit`: what the jug view lays its art by. */
export function mixLayout(fit, P, two) {
  const b = mixBoxes(fit, P, two);
  const A = (r) => toArt(fit, r);
  const pt = (px, py) => [(px - fit.ox) / fit.s, (py - fit.oy) / fit.s];
  return {
    b,
    T: b.T,
    sprites: Object.fromEntries(Object.entries(b.sprites).map(([k, r]) => [k, pt(r.x + r.w / 2, r.y + r.h / 2)])),
    jugs: b.jugs.map((j) => ({ x: pt(j.cx, 0)[0], base: pt(0, j.base)[1], hit: A(j.hit) })),
    chips: b.chips.map((row) => row.map((r) => A(r))),
    cups: b.cups.map((r) => A(r)),
    cards: b.cards.map((r) => A(r)),
    glasses: pt(...b.glasses),
  };
}
