// The chalk board (p14, p15) on a window too small for the picture's own layout: the slate, its rows and the baskets in
// window pixels. Each row is one thing to touch (its name, its bundles of five strokes, and its lane for glasses);
// the glasses on a lane are only pictures. Pure; test/lemon-lane-geom.test.js holds it to the rules on every shape.
import { toArt } from './geom.js';

const G = 4;

/** `rows` is how many rows the slate has, `half` whether there is a basket of half glasses too. */
export function tallyPx(P, rows, half, strokes = 7) {
  const wide = P.w / P.h > 1.5;
  const T = wide ? 56 : 60;
  // on a tall window the baskets stand under the slate, so the rows share what is left
  const rh = wide ? Math.max(T, Math.min(76, Math.floor(P.h / rows))) : Math.max(T, Math.min(72, Math.floor((P.h - 96) / rows)));
  const out = { T, wide, rh, rows: [], baskets: [], slate: null };
  const basketW = T + 6;
  if (wide) {
    const sw = P.w - basketW - 10;
    const y = P.y + Math.max(0, Math.floor((P.h - rows * rh) / 2));
    out.slate = { x: P.x, y: y - 6, w: sw, h: rows * rh + 12 };
    const labelW = T + 4;
    const bundleW = T + 8;
    for (let i = 0; i < rows; i += 1) {
      const ry = y + i * rh;
      const labelR = { x: P.x + 6, y: ry, w: labelW, h: rh };
      const strokeR = { x: labelR.x + labelW + 4, y: ry, w: Math.ceil(strokes / 5) * bundleW, h: rh };
      const laneX = strokeR.x + strokeR.w + 6;
      const lane = { x: laneX, y: ry, w: P.x + sw - 6 - laneX, h: rh };
      out.rows.push({ row: { x: P.x, y: ry, w: sw, h: rh }, label: labelR, strokes: strokeR, lane, bundleW });
    }
    const bx = P.x + sw + 10;
    for (let k = 0; k < (half ? 2 : 1); k += 1) out.baskets.push({ x: bx, y: out.slate.y + 4 + k * (T + 24), w: basketW, h: T + 6, cap: { x: bx - 4, y: out.slate.y + 4 + k * (T + 24) + T + 8, w: basketW + 8 } });
  } else {
    const sw = P.w;
    out.slate = { x: P.x, y: P.y, w: sw, h: rows * rh + 12 };
    const labelW = T;
    const bundleW = T + 4;
    for (let i = 0; i < rows; i += 1) {
      const ry = P.y + 6 + i * rh;
      const labelR = { x: P.x + 4, y: ry, w: labelW, h: rh };
      const strokeR = { x: labelR.x + labelW + 2, y: ry, w: Math.ceil(strokes / 5) * bundleW, h: rh };
      const laneX = strokeR.x + strokeR.w + 4;
      const lane = { x: laneX, y: ry, w: P.x + sw - 4 - laneX, h: rh };
      out.rows.push({ row: { x: P.x, y: ry, w: sw, h: rh }, label: labelR, strokes: strokeR, lane, bundleW });
    }
    const by = out.slate.y + out.slate.h + 12;
    const n = half ? 2 : 1;
    for (let k = 0; k < n; k += 1) out.baskets.push({ x: P.x + P.w / 2 - (n * (basketW + 70)) / 2 + k * (basketW + 70), y: by, w: basketW, h: T + 6, cap: { x: P.x + P.w / 2 - (n * (basketW + 70)) / 2 + k * (basketW + 70) + basketW + 2, y: by + 6, w: 64 } });
  }
  return out;
}

export function tallyLayout(fit, P, rows, half, strokes) {
  const b = tallyPx(P, rows, half, strokes);
  const A = (r) => toArt(fit, r);
  return {
    b,
    slate: A(b.slate),
    rows: b.rows.map((r) => ({ row: A(r.row), label: A(r.label), strokes: A(r.strokes), lane: A(r.lane), bundleW: r.bundleW / fit.s })),
    baskets: b.baskets.map((r) => ({ ...A(r), cap: A(r.cap) })),
  };
}
