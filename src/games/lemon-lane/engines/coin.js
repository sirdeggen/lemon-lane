// Coin scale engine (p01-p03 pay, p08-p11 change). Pure logic; there is no failed state.
// State is rebuilt from a short log, so a saved state can never be inconsistent.
import { bfs, int, isObj, own, sumOf } from './common.js';

export const DEN = [1, 2, 5, 10];
const SMALL = [5, 2, 1];
export const BEAM_PER_COIN = 3.5;
export const BEAM_MAX = 14;

const data = (p) => p.data;
export const target = (p) => (data(p).mode === 'pay' ? data(p).price : data(p).paid - data(p).price);
const total = (dish) => sumOf(dish);

/** Every way to break `coin` into two or more smaller coins (1, 2, 5), biggest pieces first. */
export function breakups(coin) {
  const out = [];
  const rec = (i, left, cur) => {
    if (left === 0) {
      if (cur.length >= 2) out.push([...cur]);
      return;
    }
    if (i >= SMALL.length) return;
    const x = SMALL[i];
    if (x >= coin) return rec(i + 1, left, cur);
    for (let n = Math.floor(left / x); n >= 0; n -= 1) rec(i + 1, left - n * x, [...cur, ...Array(n).fill(x)]);
  };
  rec(0, coin, []);
  return out;
}

/** The choices the cabinet fans out for a coin (at most 4). */
export const breakOptions = (coin) => breakups(coin).slice(0, 4);

const fullPurse = (raw = {}) => Object.fromEntries(DEN.map((d) => [d, raw[d] || 0]));

export function init(puzzle) {
  return { purse: fullPurse(data(puzzle).purse), dish: [], breaks: [], log: [] };
}

const copy = (st) => ({ purse: { ...st.purse }, dish: [...st.dish], breaks: st.breaks.map((b) => ({ coin: b.coin, into: [...b.into] })), log: [...st.log] });

/** 'ok', 'none' (no such coin in the purse) or 'full' (the dish has no free place). */
export function canPlace(puzzle, st, coin) {
  if (!DEN.includes(coin) || !(st.purse[coin] > 0)) return 'none';
  const slots = data(puzzle).slots;
  if (slots != null && st.dish.length >= slots) return 'full';
  return 'ok';
}

export function place(puzzle, st, coin) {
  if (canPlace(puzzle, st, coin) !== 'ok') return st;
  const s = copy(st);
  s.purse[coin] -= 1;
  s.dish.push(coin);
  s.log.push(['p', coin]);
  return s;
}

/** Put a coin from the dish back in the purse (the last one of that value). */
export function take(puzzle, st, coin) {
  const i = st.dish.lastIndexOf(coin);
  if (i < 0) return st;
  const s = copy(st);
  s.dish.splice(i, 1);
  s.purse[coin] += 1;
  s.log.push(['t', coin]);
  return s;
}

const validInto = (coin, into) => Array.isArray(into) && into.length >= 2 && into.every((x) => SMALL.includes(x) && x < coin) && sumOf(into) === coin;

export function breakCoin(puzzle, st, coin, into) {
  if (!data(puzzle).swap || !validInto(coin, into) || !(st.purse[coin] > 0)) return st;
  const s = copy(st);
  s.purse[coin] -= 1;
  for (const x of into) s.purse[x] += 1;
  s.breaks.push({ coin, into: [...into] });
  s.log.push(['b', coin, [...into]]);
  return s;
}

/** Put the most recent break back together, if its pieces are all still in the purse. */
export function unbreak(puzzle, st) {
  const last = st.breaks[st.breaks.length - 1];
  if (!last) return st;
  const need = {};
  for (const x of last.into) need[x] = (need[x] || 0) + 1;
  if (Object.entries(need).some(([d, n]) => st.purse[d] < n)) return st;
  const s = copy(st);
  for (const x of last.into) s.purse[x] -= 1;
  s.purse[last.coin] += 1;
  s.breaks.pop();
  s.log.push(['u', last.coin, [...last.into]]);
  return s;
}

/** The Undo tile: reverse the last thing she did. */
export function undo(puzzle, st) {
  const last = st.log[st.log.length - 1];
  if (!last) return st;
  const base = copy(st);
  base.log.pop();
  const [op, a, b] = last;
  if (op === 'p') {
    const i = base.dish.lastIndexOf(a);
    base.dish.splice(i, 1);
    base.purse[a] += 1;
  } else if (op === 't') {
    base.purse[a] -= 1;
    base.dish.push(a);
  } else if (op === 'b') {
    for (const x of b) base.purse[x] -= 1;
    base.purse[a] += 1;
    base.breaks.pop();
  } else if (op === 'u') {
    base.purse[a] -= 1;
    for (const x of b) base.purse[x] += 1;
    base.breaks.push({ coin: a, into: [...b] });
  }
  return base;
}

/** Tip out: everything in the dish goes back to the purse, in one step each (undoable). */
export function tipOut(puzzle, st) {
  let s = st;
  for (const c of [...st.dish].reverse()) s = take(puzzle, s, c);
  return s;
}

/** Dish total minus the amount the puzzle wants. Zero means level. */
export const diff = (puzzle, st) => total(st.dish) - target(puzzle);

export function level(puzzle, st) {
  const slots = data(puzzle).slots;
  return diff(puzzle, st) === 0 && (slots == null || st.dish.length <= slots);
}
export const solved = level;

/** Beam in degrees. Positive means the right pan is lower. Zero exactly when level. */
export function beamAngle(puzzle, st) {
  const d = diff(puzzle, st);
  const a = Math.min(BEAM_MAX, Math.abs(d) * BEAM_PER_COIN);
  if (d === 0) return 0;
  const rightHeavier = data(puzzle).mode === 'pay' ? d > 0 : d < 0;
  return rightHeavier ? a : -a;
}

/** The count-up for the change strip: price, then price plus each coin in turn. */
export function countUp(puzzle, st) {
  const out = [];
  let n = data(puzzle).price || 0;
  for (const c of st.dish) {
    n += c;
    out.push(n);
  }
  return out;
}

const key = (s) => `${DEN.map((d) => s.purse[d]).join('.')}|${[...s.dish].sort((a, b) => a - b).join('.')}|${s.breaks.map((b) => `${b.coin}>${b.into.join('')}`).join(',')}`;

function moves(puzzle, s) {
  const out = [];
  for (const d of DEN) if (canPlace(puzzle, s, d) === 'ok') out.push([{ do: 'place', coin: d }, place(puzzle, s, d)]);
  for (const d of new Set(s.dish)) out.push([{ do: 'take', coin: d }, take(puzzle, s, d)]);
  if (data(puzzle).swap) {
    for (const d of DEN) {
      if (!(s.purse[d] > 0)) continue;
      for (const into of breakOptions(d)) out.push([{ do: 'break', coin: d, into }, breakCoin(puzzle, s, d, into)]);
    }
    const u = unbreak(puzzle, s);
    if (u !== s) out.push([{ do: 'unbreak' }, u]);
  }
  return out;
}

const dishKey = (dish) => [...dish].sort((a, b) => a - b).join('.');

/** The next single step toward the nearest solution, or `{ do: 'press', button: 'primary' }` when level. */
export function nextStep(puzzle, st) {
  if (level(puzzle, st)) return { do: 'press', button: 'primary' };
  const stored = puzzle.solution?.dish ? dishKey(Object.entries(puzzle.solution.dish).flatMap(([c, n]) => Array(n).fill(Number(c)))) : null;
  const path = bfs(st, {
    moves: (s) => moves(puzzle, s),
    key,
    goal: (s) => level(puzzle, s),
    prefer: (s) => dishKey(s.dish) === stored,
    depth: 16,
  });
  return path && path.length ? path[0] : { do: 'press', button: 'primary' };
}

// ---- brute force, for the solvability proof and the tests -----------------------------

function* submultisets(purse, slots) {
  const ds = DEN.filter((d) => purse[d] > 0).sort((a, b) => b - a);
  function* rec(i, cur, count) {
    if (i === ds.length) {
      yield { ...cur };
      return;
    }
    const d = ds[i];
    for (let n = 0; n <= purse[d]; n += 1) {
      if (slots != null && count + n > slots) break;
      cur[d] = n;
      yield* rec(i + 1, cur, count + n);
    }
    delete cur[d];
  }
  yield* rec(0, {}, 0);
}

function reachablePurses(purse, swap) {
  const k = (p) => JSON.stringify(Object.entries(p).filter(([, n]) => n).sort((a, b) => a[0] - b[0]));
  const seen = new Map([[k(purse), { purse, breaks: [] }]]);
  let frontier = [...seen.values()];
  for (let depth = 0; swap && depth < 3; depth += 1) {
    const next = [];
    for (const s of frontier) {
      for (const d of DEN) {
        if (!(s.purse[d] > 0) || d === 1) continue;
        for (const into of breakups(d)) {
          const p = { ...s.purse };
          p[d] -= 1;
          for (const x of into) p[x] = (p[x] || 0) + 1;
          const pk = k(p);
          if (!seen.has(pk)) {
            const e = { purse: p, breaks: [...s.breaks, { coin: d, into }] };
            seen.set(pk, e);
            next.push(e);
          }
        }
      }
    }
    frontier = next;
  }
  return [...seen.values()];
}

/** Every distinct way to solve a coin puzzle: `{ dish: {value: n}, breaks: [...] }`. */
export function enumerate(puzzle) {
  const d = data(puzzle);
  const t = target(puzzle);
  const found = new Map();
  for (const r of reachablePurses(fullPurse(d.purse), d.swap)) {
    for (const dish of submultisets(r.purse, d.slots)) {
      if (sumOf(Object.entries(dish).map(([c, n]) => c * n)) !== t) continue;
      const clean = Object.fromEntries(Object.entries(dish).filter(([, n]) => n));
      const k = `${JSON.stringify(clean)}|${r.breaks.length}`;
      if (!found.has(k)) found.set(k, { dish: clean, breaks: r.breaks });
    }
  }
  return [...found.values()];
}

/** Is the stored solution (breaks then dish) playable from the start? */
export function replaySolution(puzzle, sol = puzzle.solution) {
  let s = init(puzzle);
  for (const b of sol.breaks || []) s = breakCoin(puzzle, s, b.coin, b.into);
  for (const [c, n] of Object.entries(sol.dish)) for (let i = 0; i < n; i += 1) s = place(puzzle, s, Number(c));
  return s;
}

/** Rebuild a state from saved data by replaying its log. Junk is dropped; never throws. */
export function sanitize(puzzle, raw) {
  try {
    const log = isObj(raw) && Array.isArray(own(raw, 'log')) ? raw.log.slice(0, 80) : null;
    if (!log) return null;
    let s = init(puzzle);
    for (const e of log) {
      if (!Array.isArray(e)) break;
      const [op, a, b] = e;
      const c = int(a, 0, 10, 0);
      let n = s;
      if (op === 'p') n = place(puzzle, s, c);
      else if (op === 't') n = take(puzzle, s, c);
      else if (op === 'b') n = breakCoin(puzzle, s, c, Array.isArray(b) ? b.slice(0, 6).map((x) => int(x, 0, 10, 0)) : null);
      else if (op === 'u') n = unbreak(puzzle, s);
      if (n === s) break;
      s = n;
    }
    return s;
  } catch {
    return null;
  }
}

/** What the saved copy needs: just the log. */
export const serialize = (st) => ({ log: st.log });
