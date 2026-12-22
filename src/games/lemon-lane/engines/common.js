// Small helpers shared by the five puzzle engines. No DOM here, ever.

export const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** An integer from `x`, clamped to [lo, hi]; `fallback` when x is not a finite number. */
export function int(x, lo, hi, fallback = lo) {
  const n = typeof x === 'number' && Number.isFinite(x) ? Math.floor(x) : NaN;
  if (Number.isNaN(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
}

export const sumOf = (list) => list.reduce((s, x) => s + x, 0);

/** Own property read that ignores the prototype chain (__proto__, constructor). */
export const own = (o, k) => (isObj(o) && Object.hasOwn(o, k) ? o[k] : undefined);

/**
 * Breadth first search over small state spaces. `moves(state)` returns [[label, next]...].
 * Returns the shortest list of labels to a state where `goal(state)` is true, or null.
 * Among equally short goals, one that `prefer(state)` likes comes first.
 */
export function bfs(start, { moves, key, goal, prefer = () => false, limit = 60000, depth = 30 }) {
  if (goal(start)) return [];
  const seen = new Map([[key(start), null]]);
  let frontier = [{ s: start, k: key(start) }];
  for (let d = 0; d < depth && frontier.length; d += 1) {
    const next = [];
    const goals = [];
    for (const { s, k } of frontier) {
      for (const [label, ns] of moves(s)) {
        const nk = key(ns);
        if (seen.has(nk)) continue;
        seen.set(nk, { from: k, label });
        const node = { s: ns, k: nk };
        if (goal(ns)) goals.push(node);
        else next.push(node);
      }
      if (seen.size > limit) return null;
    }
    if (goals.length) {
      const pick = goals.find((g) => prefer(g.s)) || goals[0];
      const path = [];
      for (let k = pick.k; seen.get(k); k = seen.get(k).from) path.push(seen.get(k).label);
      return path.reverse();
    }
    frontier = next;
  }
  return null;
}

/** A tiny seeded random generator (mulberry32) for tests and for art. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** arr[i] only for a real integer index (never a prototype key such as "__proto__"). */
export const at = (arr, i) => (Number.isInteger(i) && i >= 0 ? arr[i] : undefined);
