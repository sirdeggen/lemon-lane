// The tape and the till (p18). Judge every sale yourself first, then let the scale answer.
import { at, bfs, int, isObj, own, sumOf } from './common.js';

const DEN = [1, 2, 5, 10];

export function init(puzzle) {
  const d = puzzle.data;
  return {
    coins: d.lines.map((l) => [...l.coins]),
    till: Object.fromEntries(DEN.map((c) => [c, d.till[c] || 0])),
    stamps: d.lines.map(() => null),
    log: [],
  };
}

const copy = (st) => ({ coins: st.coins.map((c) => [...c]), till: { ...st.till }, stamps: [...st.stamps], log: [...st.log] });

/** price + change - paid for a sale as it stands. Zero means the sale is true. */
export const lineDiff = (puzzle, st, i) => {
  const l = puzzle.data.lines[i];
  return l.price + sumOf(st.coins[i]) - l.paid;
};

export const lineTrue = (puzzle, st, i) => lineDiff(puzzle, st, i) === 0;

/** Stamp a sale 'ok' (adds up) or 'no' (check it). The stamp stays only if it agrees with what the scale says. */
export function stamp(puzzle, st, i, choice) {
  if (!at(st.coins, i) || (choice !== 'ok' && choice !== 'no')) return { state: st, kept: false };
  const s = copy(st);
  const agrees = (choice === 'ok') === lineTrue(puzzle, st, i);
  s.stamps[i] = agrees ? choice : null;
  s.log.push(['s', i, choice]);
  return { state: s, kept: agrees };
}

/** A sale is sealed when its stamp agrees and the scale is level. */
export const sealed = (puzzle, st, i) => st.stamps[i] != null && lineTrue(puzzle, st, i);

/** Add (+1) a coin from the till, or give one back (-1) to it. */
export function edit(puzzle, st, i, coin, delta) {
  if (!at(st.coins, i) || !DEN.includes(coin)) return st;
  if (st.stamps[i] == null) return st; // the scale stays covered until she has judged the sale
  const s = copy(st);
  if (delta > 0) {
    if (!(s.till[coin] > 0) || s.coins[i].length >= 8) return st;
    s.till[coin] -= 1;
    s.coins[i].push(coin);
  } else {
    const k = s.coins[i].lastIndexOf(coin);
    if (k < 0) return st;
    s.coins[i].splice(k, 1);
    s.till[coin] += 1;
  }
  s.log.push(['e', i, coin, delta > 0 ? 1 : -1]);
  return s;
}

export const solved = (puzzle, st) => puzzle.data.lines.every((_, i) => sealed(puzzle, st, i));
export const badLines = (puzzle, st) => puzzle.data.lines.map((_, i) => i).filter((i) => !lineTrue(puzzle, st, i));

export function undo(puzzle, st) {
  if (!st.log.length) return st;
  return replay(puzzle, st.log.slice(0, -1)) || st;
}

function replay(puzzle, log) {
  let s = init(puzzle);
  for (const e of log) {
    if (e[0] === 's') s = stamp(puzzle, s, e[1], e[2]).state;
    else if (e[0] === 'e') s = edit(puzzle, s, e[1], e[2], e[3]);
  }
  return s;
}

/** The truth for a sale: the true change from the coins at hand, with the fewest coin moves. */
function bestMend(puzzle, st, i) {
  const l = puzzle.data.lines[i];
  const need = l.paid - l.price;
  const start = { coins: [...st.coins[i]], till: { ...st.till } };
  const path = bfs(start, {
    moves: (s) => {
      const out = [];
      for (const c of DEN) {
        if (s.till[c] > 0 && s.coins.length < 8) out.push([{ do: 'coin', line: i, coin: c, delta: 1 }, { coins: [...s.coins, c], till: { ...s.till, [c]: s.till[c] - 1 } }]);
        const k = s.coins.lastIndexOf(c);
        if (k >= 0) out.push([{ do: 'coin', line: i, coin: c, delta: -1 }, { coins: s.coins.filter((_, j) => j !== k), till: { ...s.till, [c]: s.till[c] + 1 } }]);
      }
      return out;
    },
    key: (s) => `${[...s.coins].sort().join('.')}|${DEN.map((c) => s.till[c]).join('.')}`,
    goal: (s) => sumOf(s.coins) === need,
    prefer: (s) => JSON.stringify([...s.coins].sort()) === JSON.stringify([...puzzle.solution.coins[i]].sort()),
    depth: 6,
  });
  return path && path.length ? path[0] : null;
}

export function nextStep(puzzle, st) {
  const n = puzzle.data.lines.length;
  for (let i = 0; i < n; i += 1) {
    if (st.stamps[i] == null) return { do: 'stamp', line: i, choice: lineTrue(puzzle, st, i) ? 'ok' : 'no' };
  }
  for (let i = 0; i < n; i += 1) {
    if (!lineTrue(puzzle, st, i)) {
      const m = bestMend(puzzle, st, i);
      if (m) return m;
    }
  }
  return { do: 'press', button: 'primary' };
}

export function enumerate(puzzle) {
  return [{ coins: puzzle.solution.coins }];
}

export function sanitize(puzzle, raw) {
  try {
    const log = isObj(raw) && Array.isArray(own(raw, 'log')) ? raw.log.slice(0, 300) : null;
    if (!log) return null;
    let s = init(puzzle);
    const kept = [];
    for (const e of log) {
      if (!Array.isArray(e)) break;
      if (e[0] === 's') {
        const i = int(e[1], 0, 5, -1);
        const r = stamp(puzzle, s, i, e[2]);
        if (!r.state.coins[i]) break;
        s = r.state;
        kept.push(['s', i, e[2]]);
      } else if (e[0] === 'e') {
        const n = edit(puzzle, s, int(e[1], 0, 5, -1), int(e[2], 0, 10, 0), e[3] > 0 ? 1 : -1);
        if (n === s) break;
        s = n;
        kept.push(['e', e[1], e[2], e[3] > 0 ? 1 : -1]);
      } else break;
    }
    return s;
  } catch {
    return null;
  }
}

export const serialize = (st) => ({ log: st.log });
