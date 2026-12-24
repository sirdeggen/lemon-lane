// Rosa's roof table on a window too small for the picture's own layout (a phone, upright or on its side): the clues in
// the sky, the book button, the weather tokens, the frame for tomorrow, the pantry and the stand, each placed in window
// pixels inside the free rectangle `play`. Pure; test/lemon-lane-geom.test.js holds it to the rules on every shape.
import { toArt } from './geom.js';

const G = 4;

/** Window rectangles of everything she can touch on the roof, plus the table they stand on. */
export function roofPx(P) {
  const wide = P.w / P.h > 1.5;
  const T = wide ? 58 : 62; // 56 is the least on a phone on its side, 60 elsewhere
  const out = { T, wide, tokens: [], pantry: [], shelf: [], slot: null, cloud: null, vane: null, book: null, table: null, rows: [] };
  const rows = wide ? 3 : 4;
  const gap = Math.max(4, Math.min(16, Math.floor((P.h - rows * T) / (rows - 1))));
  const total = rows * T + (rows - 1) * gap;
  const y0 = P.y + Math.max(0, P.h - total);
  const rowY = (i) => y0 + i * (T + gap);
  const pitch = wide ? T : T + G;
  const rect = (x, y, w = T, h = T) => ({ x: Math.round(x), y: Math.round(y), w, h });
  const centre = (w) => P.x + (P.w - w) / 2;
  // row 0: the book button, the cloud and the weathervane, all clues in the sky
  const bookW = 112;
  const vaneW = 128;
  const cloudW = Math.min(180, P.w - bookW - vaneW - 2 * G - 8);
  let x = centre(bookW + cloudW + vaneW + 2 * G);
  out.book = rect(x, rowY(0), bookW);
  out.cloud = rect(x + bookW + G, rowY(0), cloudW);
  out.vane = rect(x + bookW + cloudW + 2 * G, rowY(0), vaneW);
  // row 1: the three weather tokens and the frame for tomorrow
  const slotW = Math.max(T + 40, Math.min(150, P.w - 3 * pitch - 12));
  x = centre(3 * pitch + 8 + slotW);
  for (let i = 0; i < 3; i += 1) out.tokens.push(rect(x + i * pitch, rowY(1)));
  out.slot = rect(x + 3 * pitch + 8, rowY(1), slotW);
  // the pantry and the stand: side by side on a wide window, one over the other on an upright one
  if (wide) {
    x = centre(8 * pitch + 16);
    for (let i = 0; i < 4; i += 1) out.pantry.push(rect(x + i * pitch, rowY(2)));
    for (let i = 0; i < 4; i += 1) out.shelf.push(rect(x + 4 * pitch + 16 + i * pitch, rowY(2)));
  } else {
    x = centre(4 * pitch);
    for (let i = 0; i < 4; i += 1) out.pantry.push(rect(x + i * pitch, rowY(2)));
    for (let i = 0; i < 4; i += 1) out.shelf.push(rect(x + i * pitch, rowY(3)));
  }
  const all = [out.book, out.cloud, out.vane, ...out.tokens, out.slot, ...out.pantry, ...out.shelf];
  const x0 = Math.min(...all.map((r) => r.x));
  const x1 = Math.max(...all.map((r) => r.x + r.w));
  // the table is the plank the tokens stand on: it runs from just above the first row of tokens to the bottom
  out.table = rect(x0 - 8, rowY(1) - 6, x1 - x0 + 16, P.y + P.h - (rowY(1) - 6) + 2, 0);
  out.table.w = x1 - x0 + 16;
  out.table.h = P.y + P.h - (rowY(1) - 6) + 2;
  out.shelfHit = { x: out.shelf[0].x, y: out.shelf[0].y, w: out.shelf[3].x + out.shelf[3].w - out.shelf[0].x, h: T };
  return out;
}

/** The overlay of Rosa's book: three page buttons down the left, the history table to the right, a way to close it. */
export function bookPx(P) {
  const T = P.w / P.h > 1.5 ? 58 : 62;
  const pad = 8;
  const pages = [0, 1, 2].map((i) => ({ x: P.x + pad, y: P.y + pad + i * (T + 4), w: Math.min(190, Math.floor(P.w * 0.42)), h: T }));
  const closeW = 96;
  const close = { x: P.x + P.w - closeW - pad, y: P.y + P.h - T - pad, w: closeW, h: T };
  const table = { x: pages[0].x + pages[0].w + 14, y: P.y + pad, w: P.x + P.w - pad - (pages[0].x + pages[0].w + 14), h: close.y - P.y - pad - 6 };
  return { pages, close, table, panel: { ...P } };
}

export function roofLayout(fit, P) {
  const b = roofPx(P);
  const A = (r) => toArt(fit, r);
  return {
    b,
    tokens: b.tokens.map(A),
    pantry: b.pantry.map(A),
    shelf: b.shelf.map(A),
    slot: A(b.slot),
    cloud: A(b.cloud),
    vane: A(b.vane),
    book: A(b.book),
    table: A(b.table),
    shelfHit: A(b.shelfHit),
  };
}
