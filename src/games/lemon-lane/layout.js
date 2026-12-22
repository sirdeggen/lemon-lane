// Where every control sits, in CSS pixels. One function per screen kind returns named rectangles; the views
// place their buttons from these, and test/lemon-lane-layout.test.js proves they are big enough, inside the
// safe area, and never touch. Art is placed separately, in the scene's own units (see ui/stage.js).

export const IPAD_VIEWS = [
  { w: 1024, h: 768, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 768, h: 1024, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 1366, h: 1024, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 1024, h: 1366, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 1133, h: 744, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 744, h: 1133, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 1194, h: 834, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 834, h: 1194, top: 24, right: 0, bottom: 20, left: 0 },
  { w: 390, h: 844, top: 47, right: 0, bottom: 34, left: 0 },
];

export const KINDS = ['title', 'plate', 'puzzle', 'rest', 'lane', 'choice', 'studio', 'lab', 'grownups', 'confirm', 'chooser'];

const M = 10; // margin from the safe edge
const GAP = 12;
export const TILE = 72;
export const MAIN = 84;
const rect = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

function frame(w, h, ins = {}) {
  const l = (ins.left || 0) + M;
  const t = (ins.top || 0) + M;
  const r = w - (ins.right || 0) - M;
  const b = h - (ins.bottom || 0) - M;
  return { l, t, r, b, w: r - l, h: b - t, portrait: h > w, narrow: w < 600 };
}

/** The top bar: Home, Lane, chapter ribbon, Sound, Voice. */
function bar(f, { lane = true, ribbon = true, home = true } = {}) {
  const out = {};
  if (home) out.home = rect(f.l, f.t, TILE, TILE);
  if (lane) out.lane = rect(f.l + TILE + GAP, f.t, TILE, TILE);
  out.voice = rect(f.r - TILE, f.t, TILE, TILE);
  out.sound = rect(f.r - 2 * TILE - GAP, f.t, TILE, TILE);
  if (ribbon) {
    const left = f.l + (lane ? 2 : 1) * (TILE + GAP);
    const right = out.sound.x - GAP;
    const avail = right - left;
    if (avail >= 240) {
      const rw = Math.min(avail, 420);
      out.ribbon = rect(left + (avail - rw) / 2, f.t + (TILE - 48) / 2, rw, 48);
    } else {
      const rw = Math.min(f.w - 2 * (TILE + GAP), 360);
      out.ribbon = rect(f.l + (f.w - rw) / 2, f.t + TILE + GAP, rw, 44);
    }
  }
  out.barBottom = out.ribbon && out.ribbon.y > f.t + TILE ? out.ribbon.y + out.ribbon.h : f.t + TILE;
  return out;
}

/** The sign board for the line and its speaker tile, in the space left between `left` and `right`. */
function sign(f, left, right, bottom, height = 96) {
  const sp = rect(left, bottom - height + (height - 64) / 2, 64, 64);
  const bx = left + 64 + GAP;
  const bw = Math.max(160, Math.min(right - bx, Math.round(Math.max(f.w, f.h) * 0.62)));
  const board = rect(bx + Math.max(0, (right - bx - bw) / 2), bottom - height, bw, height);
  return { speaker: rect(board.x - 64 - GAP, sp.y, 64, 64), sign: board };
}

function puzzleLayout(f) {
  const o = bar(f);
  const primW = f.narrow ? 150 : 208;
  const primary = rect(f.r - primW, f.b - MAIN, primW, MAIN);
  // hint sits left of the action, on the same row, so it never covers the counter's purse
  let hint;
  if (f.narrow) hint = rect(primary.x + (primW - TILE) / 2, primary.y - GAP - TILE, TILE, TILE);
  else hint = rect(primary.x - GAP - TILE, f.b - TILE, TILE, TILE);
  const undo = rect(f.l, f.b - TILE, TILE, TILE);
  const tipout = rect(f.l + TILE + GAP, f.b - TILE, TILE, TILE);
  Object.assign(o, { primary, hint, undo, tipout });
  if (f.portrait) {
    const rowTop = f.narrow ? hint.y : Math.min(primary.y, hint.y);
    Object.assign(o, sign(f, f.l, f.r, rowTop - GAP, 96));
  } else {
    Object.assign(o, sign(f, tipout.x + TILE + GAP, hint.x - GAP, f.b, 96));
  }
  return o;
}

export function sceneLayout(kind, w, h, ins = {}) {
  const f = frame(w, h, ins);
  switch (kind) {
    case 'title': {
      const o = bar(f, { lane: false, ribbon: false });
      const ww = f.portrait || f.narrow ? Math.min(260, Math.floor((f.w - GAP) / 2) - 4) : Math.min(210, Math.floor((f.w - 4 * GAP - 132 * 2) / 4));
      if (f.portrait || f.narrow) {
        const y2 = f.b - MAIN;
        const y1 = y2 - GAP - MAIN;
        const total = 2 * ww + GAP;
        const x = f.l + (f.w - total) / 2;
        Object.assign(o, { b1: rect(x, y1, ww, MAIN), b2: rect(x + ww + GAP, y1, ww, MAIN), b3: rect(x, y2, ww, MAIN), b4: rect(x + ww + GAP, y2, ww, MAIN) });
        o.grownups = rect(f.l, y1 - GAP - 64, 132, 64);
      } else {
        const total = 4 * ww + 3 * GAP;
        const x = f.l + 132 + GAP + (f.w - 132 - GAP - total) / 2;
        const y = f.b - MAIN;
        Object.assign(o, { b1: rect(x, y, ww, MAIN), b2: rect(x + ww + GAP, y, ww, MAIN), b3: rect(x + 2 * (ww + GAP), y, ww, MAIN), b4: rect(x + 3 * (ww + GAP), y, ww, MAIN) });
        o.grownups = rect(f.l, f.b - 64, 132, 64);
      }
      return o;
    }
    case 'plate': {
      const o = bar(f, { lane: false, ribbon: false });
      o.skip = rect(f.r - MAIN, f.b - MAIN, MAIN, MAIN);
      Object.assign(o, sign(f, f.l, o.skip.x - GAP, f.b, 108));
      return o;
    }
    case 'puzzle':
      return puzzleLayout(f);
    case 'rest':
    case 'confirm': {
      const o = bar(f, { lane: false, ribbon: false });
      const n = kind === 'rest' ? 3 : 2;
      const bw = Math.min(220, Math.floor((f.w - (n - 1) * GAP) / n));
      const wide = f.narrow || f.portrait;
      const total = n * bw + (n - 1) * GAP;
      const y = f.b - MAIN;
      for (let i = 0; i < n; i += 1) o[`b${i + 1}`] = rect(f.l + (f.w - total) / 2 + i * (bw + GAP), y, bw, MAIN);
      if (wide && n === 3 && f.narrow) {
        // three tiles do not fit across a phone: stack the third under
        o.b1 = rect(f.l, y - GAP - MAIN, Math.floor((f.w - GAP) / 2), MAIN);
        o.b2 = rect(f.l + Math.floor((f.w - GAP) / 2) + GAP, y - GAP - MAIN, Math.floor((f.w - GAP) / 2), MAIN);
        o.b3 = rect(f.l, y, f.w, MAIN);
      }
      const top = Math.min(...Object.keys(o).filter((k) => /^b\d$/.test(k)).map((k) => o[k].y));
      Object.assign(o, sign(f, f.l, f.r, top - GAP, 96));
      return o;
    }
    case 'lane': {
      const o = bar(f, { lane: false, ribbon: false });
      o.time = rect(f.l + TILE + GAP, f.t, TILE, TILE);
      o.back = rect(f.r - 168, f.b - MAIN, 168, MAIN);
      if (f.narrow) Object.assign(o, sign(f, f.l, f.r, o.back.y - GAP, 96));
      else Object.assign(o, sign(f, f.l, o.back.x - GAP, f.b, 96));
      return o;
    }
    case 'choice': {
      const o = bar(f, { lane: false });
      const cw = Math.min(220, Math.floor((f.w - 2 * GAP) / 3));
      const ch = Math.round(cw * 1.1);
      Object.assign(o, sign(f, f.l, f.r, f.b, 96));
      const cy = Math.max(o.barBottom + GAP, o.sign.y - GAP - ch - 8);
      const three = 3 * cw + 2 * GAP;
      o.choiceA = rect(f.l + (f.w - three) / 2, cy, cw, ch);
      o.choiceB = rect(o.choiceA.x + cw + GAP, cy, cw, ch);
      o.choiceC = rect(o.choiceB.x + cw + GAP, cy, cw, ch);
      return o;
    }
    case 'studio': {
      const o = bar(f, { lane: true });
      const top = o.barBottom + GAP;
      const stripH = TILE + 8;
      const area = { x: f.l, y: top, w: f.w, h: f.b - top - stripH - GAP - MAIN - GAP };
      o.area = rect(area.x, area.y, area.w, area.h);
      // the palette: seven glazes in a column (landscape) or a row (portrait)
      if (f.portrait) {
        const rowW = 7 * TILE + 6 * 6;
        o.palette = rect(f.l + (f.w - rowW) / 2, top, rowW, TILE);
        o.tools = rect(f.l, o.palette.y + TILE + 8, f.w, TILE);
        o.paint = rect(f.l, o.tools.y + TILE + 8, f.w, o.area.y + o.area.h - (o.tools.y + TILE + 8));
      } else {
        o.palette = rect(f.l, top, TILE, 7 * TILE + 6 * 6);
        o.tools = rect(f.r - TILE, top, TILE, 6 * TILE + 5 * 6);
        o.paint = rect(f.l + TILE + GAP, top, f.w - 2 * (TILE + GAP), o.area.h);
      }
      o.strip = rect(f.l, f.b - MAIN - GAP - stripH, f.w, stripH);
      o.save = rect(f.l + f.w / 2 - 190 - GAP / 2, f.b - MAIN, 190, MAIN);
      o.laying = rect(f.l + f.w / 2 + GAP / 2, f.b - MAIN, 190, MAIN);
      return o;
    }
    case 'lab': {
      const o = bar(f, { lane: true });
      const top = o.barBottom + GAP;
      o.tabs = rect(f.l + (f.w - 2 * 168 - GAP) / 2, top, 2 * 168 + GAP, TILE);
      o.save = rect(f.r - 220, f.b - MAIN, 220, MAIN);
      o.area = rect(f.l, o.tabs.y + TILE + GAP, f.w, o.save.y - GAP - (o.tabs.y + TILE + GAP));
      return o;
    }
    case 'chooser': {
      const o = bar(f, { lane: false, ribbon: false });
      return o;
    }
    case 'grownups': {
      const o = bar(f, { lane: false, ribbon: false, home: false });
      o.close = rect(f.r - 168, f.b - MAIN, 168, MAIN);
      return o;
    }
    default:
      return bar(f);
  }
}

/** Rectangles that count as controls (not art areas or ribbons). */
export const CONTROL_KEYS = (rects) => Object.keys(rects).filter((k) => !['ribbon', 'sign', 'barBottom', 'area', 'paint', 'strip', 'palette', 'tools', 'tabs'].includes(k));
