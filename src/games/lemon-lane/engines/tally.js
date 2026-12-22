// Chalk board engine: the picture graph (p14 build, p15 sum). Rows hold tokens 'w' (whole) and 'h' (half).
import { int, isObj, own } from './common.js';

export function init(puzzle) {
  const rows = {};
  for (const r of puzzle.data.rows) rows[r.id] = [];
  if (puzzle.data.mode === 'sum') rows[puzzle.data.target] = [];
  return { rows, answer: null, log: [] };
}

const copy = (st) => ({ rows: Object.fromEntries(Object.entries(st.rows).map(([k, v]) => [k, [...v]])), answer: st.answer, log: [...st.log] });

/** The row that she builds on: the target row in a sum, every row in a build. */
export const buildRows = (puzzle) => (puzzle.data.mode === 'sum' ? [puzzle.data.target] : puzzle.data.rows.map((r) => r.id));

/** Strokes in a row: its count, or the sum of the rows being added. */
export function strokes(puzzle, rowId) {
  const d = puzzle.data;
  if (d.mode === 'sum' && rowId === d.target) return d.sumOf.reduce((s, id) => s + d.rows.find((r) => r.id === id).count, 0);
  return d.rows.find((r) => r.id === rowId)?.count ?? 0;
}

const rowOf = (st, id) => (Object.hasOwn(st.rows, id) ? st.rows[id] : []);
const worth = (d, t) => (t === 'w' ? d.unit : d.unit / 2);

/** How many strokes the tokens of a row cover, in order, without going past the count. */
export function covered(puzzle, st, rowId) {
  const d = puzzle.data;
  const count = strokes(puzzle, rowId);
  const placed = rowOf(st, rowId).reduce((s, t) => s + worth(d, t), 0);
  return Math.min(count, placed);
}

/** Tokens on a row that have no stroke left to cover (drawn dotted). */
export function extra(puzzle, st, rowId) {
  const d = puzzle.data;
  const count = strokes(puzzle, rowId);
  let used = 0;
  const flags = [];
  for (const t of rowOf(st, rowId)) {
    flags.push(used >= count);
    used += worth(d, t);
  }
  return flags;
}

export const rowExact = (puzzle, st, rowId) => {
  const d = puzzle.data;
  return rowOf(st, rowId).reduce((s, t) => s + worth(d, t), 0) === strokes(puzzle, rowId);
};

export const allCovered = (puzzle, st) => buildRows(puzzle).every((id) => rowExact(puzzle, st, id));

const LANE_MAX = 12;

export function place(puzzle, st, rowId, kind) {
  const d = puzzle.data;
  if (!Object.hasOwn(st.rows, rowId) || !buildRows(puzzle).includes(rowId)) return st;
  if (kind !== 'w' && !(kind === 'h' && d.half)) return st;
  if (st.rows[rowId].length >= LANE_MAX) return st;
  if (d.mode === 'sum') {
    const n = st.rows[rowId].filter((t) => t === kind).length;
    if (n >= (kind === 'w' ? d.capWhole : d.capHalf)) return st;
  }
  const s = copy(st);
  s.rows[rowId].push(kind);
  s.log.push(['p', rowId, kind]);
  return s;
}

/** Take back the token at `index` (default: the last one). */
export function take(puzzle, st, rowId, index = null) {
  const row = Object.hasOwn(st.rows, rowId) ? st.rows[rowId] : null;
  if (!row || !row.length) return st;
  const i = index == null ? row.length - 1 : index;
  if (i < 0 || i >= row.length) return st;
  const s = copy(st);
  const [kind] = s.rows[rowId].splice(i, 1);
  s.log.push(['t', rowId, kind, i]);
  return s;
}

export function answer(puzzle, st, rowId) {
  if (puzzle.data.mode !== 'build' || !Object.hasOwn(st.rows, rowId)) return st;
  const s = copy(st);
  s.log.push(['a', rowId, st.answer]);
  s.answer = st.answer === rowId ? null : rowId;
  return s;
}

export function undo(puzzle, st) {
  const last = st.log[st.log.length - 1];
  if (!last) return st;
  const s = copy(st);
  s.log.pop();
  const [op, row, kind, idx] = last;
  if (op === 'p') s.rows[row].pop();
  else if (op === 't') s.rows[row].splice(idx, 0, kind);
  else if (op === 'a') s.answer = kind ?? null;
  return s;
}

export function tipOut(puzzle, st) {
  let s = st;
  for (const id of buildRows(puzzle)) while (s.rows[id].length) s = take(puzzle, s, id);
  return s;
}

/** Her answer is right when the board is exactly covered and she chose the most. */
export function answerRight(puzzle, st) {
  return puzzle.data.mode !== 'build' || st.answer === puzzle.solution.answer;
}

export const solved = (puzzle, st) => allCovered(puzzle, st) && answerRight(puzzle, st);

export function enumerate(puzzle) {
  const d = puzzle.data;
  if (d.mode === 'build') return [{ tokens: puzzle.solution.tokens, answer: puzzle.solution.answer }];
  const t = strokes(puzzle, d.target);
  const out = [];
  for (let w = 0; w <= d.capWhole; w += 1) for (let h = 0; h <= d.capHalf; h += 1) if (w * d.unit + h * (d.unit / 2) === t) out.push({ whole: w, half: h });
  return out;
}

export function nextStep(puzzle, st) {
  const d = puzzle.data;
  if (d.mode === 'build') {
    for (const r of d.rows) {
      const have = st.rows[r.id].length;
      const need = r.count / d.unit;
      if (have > need) return { do: 'untoken', row: r.id };
    }
    for (const r of d.rows) if (st.rows[r.id].length < r.count / d.unit) return { do: 'token', row: r.id, kind: 'w' };
    if (st.answer !== puzzle.solution.answer) return { do: 'answer', row: puzzle.solution.answer };
    return { do: 'press', button: 'primary' };
  }
  const row = d.target;
  const mine = st.rows[row];
  const w = mine.filter((t) => t === 'w').length;
  const h = mine.filter((t) => t === 'h').length;
  if (rowExact(puzzle, st, row)) return { do: 'press', button: 'primary' };
  const sols = enumerate(puzzle);
  const stored = puzzle.solution;
  const dist = (s) => Math.abs(s.whole - w) + Math.abs(s.half - h);
  let best = sols[0];
  for (const s of sols) if (dist(s) < dist(best) || (dist(s) === dist(best) && s.whole === stored.whole && s.half === stored.half)) best = s;
  if (w > best.whole) return { do: 'untoken', row, kind: 'w' };
  if (h > best.half) return { do: 'untoken', row, kind: 'h' };
  if (w < best.whole) return { do: 'token', row, kind: 'w' };
  return { do: 'token', row, kind: 'h' };
}

export function sanitize(puzzle, raw) {
  try {
    const log = isObj(raw) && Array.isArray(own(raw, 'log')) ? raw.log.slice(0, 200) : null;
    if (!log) return null;
    let s = init(puzzle);
    for (const e of log) {
      if (!Array.isArray(e)) break;
      const [op, row, kind, idx] = e;
      const id = typeof row === 'string' ? row : '';
      let n = s;
      if (op === 'p') n = place(puzzle, s, id, kind);
      else if (op === 't') n = take(puzzle, s, id, int(idx, 0, 20, 0));
      else if (op === 'a') n = answer(puzzle, s, id);
      if (n === s) break;
      s = n;
    }
    return s;
  } catch {
    return null;
  }
}

export const serialize = (st) => ({ log: st.log });
