// Where the picture stands in the window. The picture is scenery; the buttons and words belong to the window. So the
// whole picture is kept (never cropped to a strip): it is fitted to the window and the rest is painted out with the
// colours of its own sky and a tiled wall. A window of the picture's own shape (1024 x 768, 768 x 1024) is covered
// exactly as before. Pure: it only does the sums.
import { SIZES } from '../art/scenes.js';

/** Where a tall phone's picture starts: just under the Home / Sound row. */
export const COMPACT_TOP = 120;

/** A phone on its side: too short for a bar above and a row of tiles below the picture. */
export const isCompactLandscape = (w, h) => w > h && h < 480;

export const orientationOf = (w, h) => (h > w ? 'p' : 'l');

/**
 * The picture's box in the window: { o, W, H, s, ox, oy, fill }. `fill` says which edges the picture leaves bare:
 * 'x' (left and right), 'y' (top and bottom) or null (the window is the picture's own shape, or covered).
 */
export const COMPACT_S = 0.56;

export function stageFit(w, h, kind = 'counter') {
  const o = orientationOf(w, h);
  const { W, H } = SIZES[o];
  if (isCompactLandscape(w, h)) {
    // a phone on its side: the picture is a little over half size, so the faces, the counter and the floor are all in
    // the window between the two rails. A counter scene hangs 100 px up (the scale clears the chapter sign, the
    // counter's front runs under the sign board); the others stand on the window's floor
    const s = COMPACT_S;
    const anchor = kind === 'counter' ? -100 : h - H * s;
    const oy = Math.max(h - H * s, Math.min(0, anchor));
    const ox = (w - W * s) / 2;
    return { o, W, H, s, ox, oy, fill: ox > 1 ? 'x' : null, compact: true };
  }
  const cover = Math.max(w / W, h / H);
  const contain = Math.min(w / W, h / H);
  // a window within three percent of the picture's own shape is covered; there is nothing worth painting out
  if (cover / contain < 1.03) return { o, W, H, s: cover, ox: (w - W * cover) / 2, oy: (h - H * cover) / 2, fill: null };
  const s = contain;
  const ox = (w - W * s) / 2;
  if (o === 'p' && w / W <= h / H) {
    const gap = h - H * s;
    // a tall window: the picture hangs just under the top buttons, the tiled wall carries on below it
    return { o, W, H, s, ox, oy: gap > 2 * COMPACT_TOP ? COMPACT_TOP : gap / 2, fill: 'y' };
  }
  if (w / W > h / H) return { o, W, H, s, ox, oy: 0, fill: 'x' };
  return { o, W, H, s, ox: 0, oy: (h - H * s) / 2, fill: 'y' };
}
