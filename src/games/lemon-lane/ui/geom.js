// Where the pieces of a puzzle stand, in the picture's own units, worked out from the window. Pure: nothing here
// touches the page, so test/lemon-lane-geom.test.js can check every window shape. A piece is a thing she can touch, so
// it is whole in the window, at least `MIN_PX` across, and clear of its neighbours and of the buttons and the words.
import { stageFit } from './fit.js';
import { GEOM } from '../art/scenes.js';

export const MIN_PX = 60;
const PURSE_W = 380; // the purse's own size, in art units
const PURSE_H = 152;
const SLOT = 76;
const ROW = 72;

/** Convert a rectangle in art units to client pixels, for the picture `fit`. */
export const toClient = (fit, r) => ({ x: fit.ox + r.x * fit.s, y: fit.oy + r.y * fit.s, w: r.w * fit.s, h: r.h * fit.s });
/** Convert a client rectangle to art units. */
export const toArt = (fit, r) => ({ x: (r.x - fit.ox) / fit.s, y: (r.y - fit.oy) / fit.s, w: r.w / fit.s, h: r.h / fit.s });

/**
 * The purse (or till) and its coins. `k` is how much bigger than its drawn size the purse stands, so that the coins are
 * at least MIN_PX apart whatever the picture's scale. `x`, `y` is the purse's top left in art units; `cols` coins to a
 * row, `pitchX` and `pitchY` apart. Coin n is at (x + (44 + col * pitchX / k) * k, ...) = x + 44k + col * pitchX.
 * `play` is the window's free rectangle on a phone on its side (the purse then stands at its lower right).
 */
export function purseGeom(w, h, { play = null, coins = 8 } = {}) {
  const fit = stageFit(w, h, 'counter');
  const G = GEOM[fit.o];
  const k = Math.max(1, (MIN_PX + 2) / (SLOT * fit.s));
  const pitchX = SLOT * k;
  const pitchY = Math.max(ROW * k, (MIN_PX + 2) / fit.s);
  const wA = PURSE_W * k;
  const rows = Math.max(2, Math.ceil(coins / 5));
  const hA = Math.max(PURSE_H * k, 44 * k + (rows - 1) * pitchY + 44 * k);
  let x = G.purse[0];
  let y = G.purse[1];
  if (play && (fit.compact || fit.s < 0.8)) {
    const r = toArt(fit, play);
    x = r.x + r.w - wA;
    y = r.y + r.h - hA;
  }
  // inside the picture, and (below it, in a tall window) inside the window too
  x = Math.max(4, Math.min(fit.W - wA - 4, x));
  y = Math.max(4, Math.min(fit.H - hA - 4, y));
  return { fit, k, x, y, w: wA, h: hA, pitchX, pitchY, cols: 5, rows };
}

/** The client rectangle of coin number n (0 based) of the purse: its touch square. */
export function coinBox(g, n) {
  const col = n % g.cols;
  const row = Math.floor(n / g.cols);
  const cx = g.x + 44 * g.k + col * g.pitchX;
  const cy = g.y + 44 * g.k + row * g.pitchY;
  const side = MIN_PX / g.fit.s;
  return toClient(g.fit, { x: cx - side / 2, y: cy - side / 2, w: side, h: side });
}
