// Lemonade jug engine (p04-p07, p12, p13, and the Stand Lab). One or two jugs share one supply.
import { at, int, isObj, own } from './common.js';

export const WHAT = ['lemon', 'sugar', 'water'];
const KEY = { lemon: 'L', sugar: 'S', water: 'W' };
export const JUG_MAX = { L: 8, S: 12, W: 12 };
const zero = () => ({ L: 0, S: 0, W: 0 });

export function init(puzzle) {
  const d = puzzle.data;
  return { jugs: d.jugs.map((j) => ({ ...zero(), ...(j.start || {}) })), log: [] };
}

const total = (st) => st.jugs.reduce((t, j) => ({ L: t.L + j.L, S: t.S + j.S, W: t.W + j.W }), zero());

/** What is left in the crate, bowl and ewer. */
export function remaining(puzzle, st) {
  const t = total(st);
  const cap = puzzle.data.cap;
  return { L: Math.max(0, cap.L - t.L), S: Math.max(0, cap.S - t.S), W: Math.max(0, cap.W - t.W) };
}

const copy = (st) => ({ jugs: st.jugs.map((j) => ({ ...j })), log: [...st.log] });

export function add(puzzle, st, jug, what) {
  const k = KEY[what];
  if (!k || !at(st.jugs, jug)) return st;
  if (remaining(puzzle, st)[k] <= 0 || st.jugs[jug][k] >= JUG_MAX[k]) return st;
  const s = copy(st);
  s.jugs[jug][k] += 1;
  s.log.push(['a', jug, what]);
  return s;
}

export function remove(puzzle, st, jug, what) {
  const k = KEY[what];
  if (!k || !at(st.jugs, jug) || st.jugs[jug][k] <= 0) return st;
  const s = copy(st);
  s.jugs[jug][k] -= 1;
  s.log.push(['r', jug, what]);
  return s;
}

export function undo(puzzle, st) {
  const last = st.log[st.log.length - 1];
  if (!last) return st;
  const s = copy(st);
  s.log.pop();
  const [op, jug, what] = last;
  if (op === 'a') s.jugs[jug][KEY[what]] -= 1;
  else if (op === 'r') s.jugs[jug][KEY[what]] += 1;
  else if (op === 'e') s.jugs[jug] = { ...what }; // a tip-out is undone by putting the jug back
  return s;
}

/** Tip out one jug (it goes back to nothing). */
export function tipOut(puzzle, st, jug) {
  if (!at(st.jugs, jug)) return st;
  const j = st.jugs[jug];
  if (!j.L && !j.S && !j.W) return st;
  const s = copy(st);
  s.log.push(['e', jug, { ...j }]);
  s.jugs[jug] = zero();
  return s;
}

/** How a jug tastes to a taster whose card is `{ ratio: [a, b], cpl }`. Balance first, then strength. */
export function tasteOf(card, jug) {
  if (!card || !jug) return 'weak';
  const [a, b] = card.ratio;
  const { L, S, W } = jug;
  if (L === 0 && S === 0) return 'weak'; // nothing but water, or nothing at all
  if (L * b > S * a) return 'sour';
  if (L * b < S * a) return 'sweet';
  if (W > card.cpl * L) return 'weak';
  if (W < card.cpl * L) return 'strong';
  return 'good';
}

export const taste = (puzzle, st, jug) => tasteOf(at(puzzle.data.jugs, jug), at(st.jugs, jug));

/** 'good' tastes right; 'few' and 'many' say the taste is right but the cups are not what is needed. */
export function judge(puzzle, st, jug) {
  const card = at(puzzle.data.jugs, jug);
  const j = at(st.jugs, jug);
  if (!j || !card) return 'weak';
  const t = tasteOf(card, j);
  if (t !== 'good' || j.L < 1) return t === 'good' ? 'weak' : t;
  if (j.W < card.minCups) return 'few';
  if (j.W > card.maxCups) return 'many';
  return 'good';
}

export const jugGood = (puzzle, st, jug) => judge(puzzle, st, jug) === 'good';
export const solved = (puzzle, st) => puzzle.data.jugs.every((_, i) => jugGood(puzzle, st, i));

/** Liquid colour: pale with no lemon, lemon at one lemon to three cups, richer when stronger. */
export function color(jug) {
  if (!jug.W && !jug.L) return '#F7F0B8';
  const ratio = jug.W > 0 ? jug.L / jug.W : 1;
  const t = Math.min(1, ratio / (1 / 3));
  const stops = ['#F7F0B8', '#F3D34A'];
  if (ratio <= 1 / 3) return mixHex(stops[0], stops[1], t);
  return mixHex('#F3D34A', '#E8B820', Math.min(1, (ratio - 1 / 3) / (1 / 1.5 - 1 / 3)));
}

function mixHex(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

// ---- brute force ----------------------------------------------------------------------

const goodJug = (c, x) => x.L >= 1 && x.L * c.ratio[1] === x.S * c.ratio[0] && x.W === c.cpl * x.L && x.W >= c.minCups && x.W <= c.maxCups;

export function enumerate(puzzle) {
  const { L, S, W } = puzzle.data.cap;
  const per = puzzle.data.jugs.map((c) => {
    const list = [];
    for (let l = 0; l <= L; l += 1) for (let s = 0; s <= S; s += 1) for (let w = 0; w <= W; w += 1) if (goodJug(c, { L: l, S: s, W: w })) list.push({ L: l, S: s, W: w });
    return list;
  });
  const out = [];
  (function rec(i, cur) {
    if (i === per.length) {
      const t = cur.reduce((a, x) => ({ L: a.L + x.L, S: a.S + x.S, W: a.W + x.W }), zero());
      if (t.L <= L && t.S <= S && t.W <= W) out.push([...cur]);
      return;
    }
    for (const x of per[i]) rec(i + 1, [...cur, x]);
  })(0, []);
  return out;
}

const dist = (st, sol) => sol.reduce((n, g, i) => n + Math.abs(g.L - st.jugs[i].L) + Math.abs(g.S - st.jugs[i].S) + Math.abs(g.W - st.jugs[i].W), 0);

/** The next step toward the nearest solution (fewest changes; a tie goes to the stored one). */
export function nextStep(puzzle, st) {
  if (solved(puzzle, st)) return { do: 'press', button: 'primary' };
  const all = enumerate(puzzle);
  if (!all.length) return { do: 'press', button: 'primary' };
  const stored = JSON.stringify(puzzle.solution);
  let best = all[0];
  for (const sol of all) {
    const d = dist(st, sol);
    const bd = dist(st, best);
    if (d < bd || (d === bd && JSON.stringify(sol) === stored)) best = sol;
  }
  for (const what of WHAT) {
    const k = KEY[what];
    for (let i = 0; i < best.length; i += 1) if (st.jugs[i][k] > best[i][k]) return { do: 'remove', jug: i, what };
  }
  for (const what of WHAT) {
    const k = KEY[what];
    for (let i = 0; i < best.length; i += 1) if (st.jugs[i][k] < best[i][k]) return { do: 'add', jug: i, what };
  }
  return { do: 'press', button: 'primary' };
}

/** Rebuild from a saved log; junk is dropped, never throws. */
export function sanitize(puzzle, raw) {
  try {
    const log = isObj(raw) && Array.isArray(own(raw, 'log')) ? raw.log.slice(0, 200) : null;
    if (!log) return null;
    let s = init(puzzle);
    for (const e of log) {
      if (!Array.isArray(e)) break;
      const [op, jug, what] = e;
      const j = int(jug, 0, 5, -1);
      let n = s;
      if (op === 'a') n = add(puzzle, s, j, what);
      else if (op === 'r') n = remove(puzzle, s, j, what);
      else if (op === 'e') n = tipOut(puzzle, s, j);
      if (n === s) break;
      s = n;
    }
    return s;
  } catch {
    return null;
  }
}

export const serialize = (st) => ({ log: st.log });
