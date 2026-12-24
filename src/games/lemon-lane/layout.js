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
export const CTW = 64; // a rail tile on a phone on its side: 64 wide, 56 high (56 is the least a finger needs there)
export const CTH = 56;
const RG = 4; // the gap between two tiles of a rail
const GL = 84; // a glaze tile is a little taller than the rest: its word needs room inside the frame
const GW = 192; // the Grown-ups tile: wide enough for its word and its icon
const rect = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

function frame(w, h, ins = {}) {
  const l = (ins.left || 0) + M;
  const t = (ins.top || 0) + M;
  const r = w - (ins.right || 0) - M;
  const b = h - (ins.bottom || 0) - M;
  // a phone on its side: too short for a bar above and a row of tiles below, so the buttons stand in a rail down each side
  return { l, t, r, b, w: r - l, h: b - t, portrait: h > w, narrow: w < 600, compact: w > h && h < 480 };
}

/** The top bar: Home, Lane, chapter ribbon, Sound, Voice. */
function bar(f, { lane = true, ribbon = true, home = true } = {}) {
  const out = {};
  if (f.compact) {
    // Home and Lane stand at the top of the left rail, Voice and Sound at the top of the right rail; the chapter sign hangs between
    if (home) out.home = rect(f.l, f.t, CTW, CTH);
    if (lane) out.lane = rect(f.l, f.t + CTH + RG, CTW, CTH);
    out.voice = rect(f.r - CTW, f.t, CTW, CTH);
    out.sound = rect(f.r - CTW, f.t + CTH + RG, CTW, CTH);
    if (ribbon) {
      const left = f.l + CTW + GAP;
      const right = f.r - CTW - GAP;
      const rw = Math.min(right - left, 372);
      out.ribbon = rect(left + (right - left - rw) / 2, f.t, rw, 44);
    }
    out.barBottom = f.t + (ribbon ? 44 : 0);
    return out;
  }
  if (home) out.home = rect(f.l, f.t, TILE, TILE);
  if (lane) out.lane = rect(f.l + TILE + GAP, f.t, TILE, TILE);
  out.voice = rect(f.r - TILE, f.t, TILE, TILE);
  out.sound = rect(f.r - 2 * TILE - GAP, f.t, TILE, TILE);
  if (ribbon) {
    const left = f.l + (lane ? 2 : 1) * (TILE + GAP);
    const right = out.sound.x - GAP;
    const avail = right - left;
    if (avail >= 240) {
      const rw = Math.min(avail, 440);
      out.ribbon = rect(left + (avail - rw) / 2, f.t + (TILE - 56) / 2 + 4, rw, 56);
    } else {
      const rw = Math.min(f.w - 2 * GAP, 372);
      out.ribbon = rect(f.l + (f.w - rw) / 2, f.t + TILE + GAP + 6, rw, 56);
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
  const primW = f.narrow ? 176 : 208;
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
    // what is left between the chapter sign and the line: where the pieces of the puzzle may stand
    o.play = rect(f.l, o.barBottom + GAP, f.w, o.sign.y - GAP - (o.barBottom + GAP));
  } else {
    Object.assign(o, sign(f, tipout.x + TILE + GAP, hint.x - GAP, f.b, 96));
  }
  return o;
}

/**
 * A phone on its side (844 x 390, 667 x 375): a rail of tiles down each side, the chapter sign at the top between
 * them, the line on the sign board along the bottom, and the middle (`play`) left to the picture and its pieces.
 */
function compactLayout(kind, f) {
  const o = kind === 'studio' || kind === 'lab' ? {} : bar(f, { lane: kind === 'puzzle', ribbon: kind === 'puzzle' });
  const left = f.l + CTW + GAP;
  const right = f.r - CTW - GAP;
  const signH = 68;
  const board = (l = left, r = right, bottom = f.b) => ({ speaker: rect(f.l, f.b - CTH, CTW, CTH), sign: rect(l, bottom - signH, r - l, signH) });
  // the lane and its resting scenes keep the whole pavement in view, so their line hangs at the top instead
  const boardTop = (rows) => ({ speaker: rect(f.l, f.t + rows * (CTH + RG), CTW, CTH), sign: rect(left, f.t, right - left, signH) });
  switch (kind) {
    case 'title': {
      // the doors in a block of two rows at the lower right; the Grown-ups tile at the foot of the left rail
      const bw = Math.min(176, Math.floor((f.w - 2 * (CTW + GAP) - GW - 2 * GAP) / 2));
      const x1 = f.r - 2 * bw - GAP / 2;
      for (let i = 0; i < 4; i += 1) o[`b${i + 1}`] = rect(x1 + (i % 2) * (bw + GAP / 2), f.b - 2 * CTH - GAP / 2 + Math.floor(i / 2) * (CTH + GAP / 2) - (i < 2 ? 0 : 0), bw, CTH);
      o.grownups = rect(f.l, f.b - CTH, GW, CTH);
      return o;
    }
    case 'plate': {
      o.skip = rect(f.r - CTW, f.b - 84, CTW, 84);
      Object.assign(o, board(left, right, f.b));
      return o;
    }
    case 'puzzle': {
      o.tipout = rect(f.l, f.b - 3 * CTH - 2 * RG, CTW, CTH);
      o.undo = rect(f.l, f.b - 2 * CTH - RG, CTW, CTH);
      o.primary = rect(f.r - CTW, f.b - 84, CTW, 84);
      o.hint = rect(f.r - CTW, f.b - 84 - RG - CTH, CTW, CTH);
      // the two things the story may leave on the counter (a jar of coins, a glass for the fiddler) have a place in each rail
      o.giftA = rect(f.l, f.t + 2 * (CTH + RG), CTW, CTH);
      o.giftB = rect(f.r - CTW, f.t + 2 * (CTH + RG), CTW, CTH);
      Object.assign(o, board());
      o.play = rect(left, o.barBottom + 4, right - left, o.sign.y - 4 - (o.barBottom + 4));
      return o;
    }
    case 'rest':
    case 'confirm': {
      const n = kind === 'rest' ? 3 : 2;
      const bw = 168;
      for (let i = 0; i < n; i += 1) o[`b${i + 1}`] = rect(f.r - bw, f.b - (n - i) * CTH - (n - 1 - i) * (GAP / 2), bw, CTH);
      Object.assign(o, kind === 'rest' ? boardTop(1) : board(left, o.b1.x - GAP, f.b));
      return o;
    }
    case 'lane': {
      o.time = rect(f.l, f.t + CTH + RG, CTW, CTH);
      o.back = rect(f.r - 130, f.b - CTH, 130, CTH);
      Object.assign(o, boardTop(2));
      return o;
    }
    case 'choice': {
      Object.assign(o, board());
      const top = f.t;
      const bottom = o.sign.y - GAP;
      const cw = Math.min(220, Math.floor((right - left - 2 * GAP) / 3));
      const ch = Math.min(Math.round(cw * 1.1), bottom - top, 200); // short enough to leave the people in view above and below
      const cy = top + Math.round((bottom - top - ch) / 2);
      const x0 = left + Math.round((right - left - (3 * cw + 2 * GAP)) / 2);
      o.choiceA = rect(x0, cy, cw, ch);
      o.choiceB = rect(x0 + cw + GAP, cy, cw, ch);
      o.choiceC = rect(x0 + 2 * (cw + GAP), cy, cw, ch);
      o.next = rect(f.r - CTW, f.b - 84, CTW, 84);
      return o;
    }
    case 'chooser': {
      o.back = rect(f.l, f.t + CTH + GAP / 2, CTW, CTH);
      o.area = rect(left, f.t, right - left, f.h);
      return o;
    }
    case 'grownups': {
      o.close = rect(f.r - 168, f.b - CTH, 168, CTH);
      o.area = rect(left, f.t, right - left, o.close.y - GAP - f.t);
      return o;
    }
    case 'studio': {
      const o2 = {};
      // the top row is Home and Back, Sound and Voice; glazes down the left, tools down the right, the board between
      o2.home = rect(f.l, f.t, CTW, CTH);
      o2.back = rect(f.l + CTW + GAP / 2, f.t, CTW, CTH);
      o2.voice = rect(f.r - CTW, f.t, CTW, CTH);
      o2.sound = rect(f.r - 2 * CTW - GAP / 2, f.t, CTW, CTH);
      const top = f.t + CTH + GAP;
      const rowH = Math.floor((f.b - top - 3 * (GAP / 2)) / 4);
      for (let i = 0; i < 7; i += 1) o2[`glaze${i}`] = rect(f.l + (i % 2) * (CTW + GAP / 2), top + Math.floor(i / 2) * (rowH + GAP / 2), CTW, rowH);
      for (let i = 0; i < 7; i += 1) o2[`tool${i}`] = rect(f.r - 2 * CTW - GAP / 2 + (i % 2) * (CTW + GAP / 2), top + Math.floor(i / 2) * (rowH + GAP / 2), CTW, rowH);
      const cl = f.l + 2 * CTW + GAP / 2 + GAP;
      const cr = f.r - 2 * CTW - GAP / 2 - GAP;
      const bw2 = Math.floor((cr - cl - GAP / 2) / 2);
      o2.save = rect(cl, f.b - CTH, bw2, CTH);
      o2.laying = rect(cl + bw2 + GAP / 2, f.b - CTH, bw2, CTH);
      o2.strip = rect(cl, f.b - CTH - GAP / 2 - 72, cr - cl, 72);
      o2.paint = rect(cl, top, cr - cl, o2.strip.y - GAP / 2 - top);
      return o2;
    }
    case 'lab': {
      const o2 = {};
      o2.home = rect(f.l, f.t, CTW, CTH);
      o2.back = rect(f.l + CTW + GAP / 2, f.t, CTW, CTH);
      o2.voice = rect(f.r - CTW, f.t, CTW, CTH);
      o2.sound = rect(f.r - 2 * CTW - GAP / 2, f.t, CTW, CTH);
      const tw = Math.min(150, Math.floor((right - left - GAP) / 2));
      const cx = f.l + f.w / 2;
      o2.tabScale = rect(cx - tw - GAP / 2, f.t, tw, CTH);
      o2.tabJug = rect(cx + GAP / 2, f.t, tw, CTH);
      o2.save = rect(f.r - 168, f.b - CTH, 168, CTH);
      o2.more = rect(f.l, f.b - CTH, CTW, CTH);
      o2.fewer = rect(f.l + CTW + GAP / 2, f.b - CTH, CTW, CTH);
      o2.paint = rect(f.l, f.t + CTH + GAP / 2, f.w, o2.save.y - GAP / 2 - (f.t + CTH + GAP / 2));
      return o2;
    }
    default:
      return null;
  }
}

export function sceneLayout(kind, w, h, ins = {}) {
  const f = frame(w, h, ins);
  if (f.compact) {
    const c = compactLayout(kind, f);
    if (c) return c;
  }
  switch (kind) {
    case 'title': {
      const o = bar(f, { lane: false, ribbon: false });
      const ww = f.portrait || f.narrow ? Math.min(260, Math.floor((f.w - GAP) / 2) - 4) : Math.min(224, Math.floor((f.w - GW - 4 * GAP) / 4));
      if (f.portrait || f.narrow) {
        const y2 = f.b - MAIN;
        const y1 = y2 - GAP - MAIN;
        const total = 2 * ww + GAP;
        const x = f.l + (f.w - total) / 2;
        Object.assign(o, { b1: rect(x, y1, ww, MAIN), b2: rect(x + ww + GAP, y1, ww, MAIN), b3: rect(x, y2, ww, MAIN), b4: rect(x + ww + GAP, y2, ww, MAIN) });
        // the small Grown-ups tile sits in the top row beside Home (on a tall tablet), so nothing crowds the buttons
        o.grownups = f.narrow ? rect(f.l, y1 - 44 - GAP - 64 - 4, GW, 64) : rect(f.l + TILE + GAP, f.t + (TILE - 64) / 2, GW, 64);
      } else {
        const total = 4 * ww + 3 * GAP;
        const x = f.r - total;
        const y = f.b - MAIN;
        Object.assign(o, { b1: rect(x, y, ww, MAIN), b2: rect(x + ww + GAP, y, ww, MAIN), b3: rect(x + 2 * (ww + GAP), y, ww, MAIN), b4: rect(x + 3 * (ww + GAP), y, ww, MAIN) });
        o.grownups = rect(f.l, f.b - 64, GW, 64);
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
      const bw = Math.min(kind === 'confirm' ? 270 : f.portrait ? 250 : 220, Math.floor((f.w - (n - 1) * GAP) / n));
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
      if (kind === 'rest' && !f.portrait && !f.narrow) {
        // landscape: the three choices stand in a column at the right, so the whole lane below stays in view and the
        // sign board takes the bottom left, short enough to fade once the lines are said
        const cwid = 216;
        for (let i = 0; i < 3; i += 1) o[`b${i + 1}`] = rect(f.r - cwid, f.b - MAIN - (2 - i) * (MAIN + GAP), cwid, MAIN);
        Object.assign(o, sign(f, f.l + 300, o.b1.x - GAP, f.b, 96));
        return o;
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
      const o = bar(f, { lane: false, ribbon: false });
      o.back = rect(f.l + TILE + GAP, f.t, TILE, TILE);
      const top = f.t + TILE + GAP;
      const bw = f.narrow ? Math.floor((f.w - GAP) / 2) : 236;
      const save = rect(f.l + f.w / 2 - bw - GAP / 2, f.b - MAIN, bw, MAIN);
      const laying = rect(f.l + f.w / 2 + GAP / 2, f.b - MAIN, bw, MAIN);
      const stripH = f.portrait && f.w < 900 ? 164 : 80;
      const strip = rect(f.l, save.y - GAP - stripH, f.w, stripH);
      o.save = save;
      o.laying = laying;
      o.strip = strip;
      const gap = 8;
      if (f.portrait && f.narrow) {
        const x0 = f.l + (f.w - 4 * TILE - 3 * gap) / 2;
        for (let i = 0; i < 7; i += 1) o[`glaze${i}`] = rect(x0 + (i % 4) * (TILE + gap), top + Math.floor(i / 4) * (GL + gap), TILE, GL);
        for (let i = 0; i < 7; i += 1) o[`tool${i}`] = rect(x0 + (i % 4) * (TILE + gap), top + 2 * (GL + gap) + Math.floor(i / 4) * (TILE + gap), TILE, TILE);
        const bt = top + 2 * (GL + gap) + 2 * (TILE + gap) + 4;
        o.paint = rect(f.l, bt, f.w, Math.max(80, strip.y - GAP - bt));
      } else if (f.portrait) {
        const rowW = 7 * TILE + 6 * gap;
        const x0 = f.l + (f.w - rowW) / 2;
        for (let i = 0; i < 7; i += 1) o[`glaze${i}`] = rect(x0 + i * (TILE + gap), top, TILE, GL);
        for (let i = 0; i < 7; i += 1) o[`tool${i}`] = rect(x0 + i * (TILE + gap), top + GL + gap, TILE, TILE);
        o.paint = rect(f.l, top + GL + TILE + 2 * gap + 4, f.w, strip.y - GAP - (top + GL + TILE + 2 * gap + 4));
      } else {
        for (let i = 0; i < 7; i += 1) o[`glaze${i}`] = rect(f.l + (i % 2) * (TILE + gap), top + Math.floor(i / 2) * (GL + gap), TILE, GL);
        for (let i = 0; i < 7; i += 1) o[`tool${i}`] = rect(f.r - 2 * TILE - gap + (i % 2) * (TILE + gap), top + Math.floor(i / 2) * (TILE + gap), TILE, TILE);
        const px = f.l + 2 * TILE + gap + 14;
        o.paint = rect(px, top, f.r - 2 * TILE - gap - 14 - px, strip.y - GAP - top);
      }
      return o;
    }
    case 'lab': {
      const o = bar(f, { lane: false, ribbon: false });
      o.back = rect(f.l + TILE + GAP, f.t, TILE, TILE);
      const top = f.t + TILE + GAP;
      o.tabScale = rect(f.l + f.w / 2 - 176 - GAP / 2, top, 176, 72);
      o.tabJug = rect(f.l + f.w / 2 + GAP / 2, top, 176, 72);
      const sw = f.narrow ? 140 : 232;
      const bw2 = f.narrow ? 84 : 150;
      const save = rect(f.r - sw, f.b - MAIN, sw, MAIN);
      o.save = save;
      o.more = rect(f.l, f.b - TILE, bw2, TILE);
      o.fewer = rect(f.l + bw2 + GAP, f.b - TILE, bw2, TILE);
      o.paint = rect(f.l, top + 72 + GAP, f.w, save.y - GAP - (top + 72 + GAP));
      return o;
    }
    case 'chooser': {
      const o = bar(f, { lane: false, ribbon: false });
      o.back = rect(f.l + TILE + GAP, f.t, TILE, TILE);
      return o;
    }
    case 'grownups': {
      const o = bar(f, { lane: false, ribbon: false });
      o.close = rect(f.r - 168, f.b - MAIN, 168, MAIN);
      return o;
    }
    default:
      return bar(f);
  }
}

/** Rectangles that count as controls (not art areas or ribbons). */
export const CONTROL_KEYS = (rects) => Object.keys(rects).filter((k) => !['ribbon', 'sign', 'barBottom', 'area', 'paint', 'strip', 'palette', 'tools', 'tabs'].includes(k));
