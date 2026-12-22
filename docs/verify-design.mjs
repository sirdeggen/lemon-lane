// Reads docs/DESIGN.md, parses the ```json story / puzzles / save blocks and checks them.
// Run: node docs/verify-design.mjs   (move the rules into src/games/lemon-lane/engines and test/ when building)
import { readFileSync } from 'node:fs';
const md = readFileSync(new URL('./DESIGN.md', import.meta.url), 'utf8');
const block = (tag) => { const m = md.match(new RegExp('```json ' + tag + '\\n([\\s\\S]*?)\\n```')); if (!m) throw new Error('missing block ' + tag); return JSON.parse(m[1]); };
const story = block('story'); const P = block('puzzles'); const SAVE = md.includes('```json save') ? block('save') : null;
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
const { SPEAKERS: VOICE_SPEAKERS } = await import(new URL('../src/voice/speakers.js', import.meta.url));
const EXTRA = story.speakers || {}; for (const [k, x] of Object.entries(EXTRA)) if (!VOICE_SPEAKERS.includes(x.voice)) { bad++; console.log('FAIL speaker', k, 'voice', x.voice); }
const SPEAKERS = [...VOICE_SPEAKERS, ...Object.keys(EXTRA)];
const BRIT = /neighbour|harbour|colour|\bgrey\b|favour|honour|centre|mum\b/i;
const BANNED = /\b(smart|clever|good girl|well done|genius|wrong|incorrect|mistake!|you failed|game over)\b/i;
const words = (t) => t.trim().split(/\s+/).length;
const lint = (id, who, text, max = 12) => {
  if (!SPEAKERS.includes(who)) fail(`${id}: speaker ${who}`);
  if (words(text) > max) fail(`${id}: ${words(text)} words: ${text}`);
  if (BANNED.test(text)) fail(`${id}: banned word in: ${text}`);
  if (BRIT.test(text)) fail(`${id}: use American spelling: ${text}`);
};
for (const [id, l] of Object.entries(story.lines)) lint(id, l.who, l.text);

const keys = (o) => Object.keys(o).map(Number);
// ---------- coin ----------
const DEN = [1, 2, 5, 10];
function* submultisets(purse, slots) {
  const ds = keys(purse).sort((a, b) => b - a);
  function* rec(i, cur, count) {
    if (i === ds.length) { yield { ...cur }; return; }
    const d = ds[i];
    for (let n = 0; n <= purse[d]; n++) { if (slots != null && count + n > slots) break; cur[d] = n; yield* rec(i + 1, cur, count + n); }
    delete cur[d];
  }
  yield* rec(0, {}, 0);
}
const sum = (m) => Object.entries(m).reduce((s, [d, n]) => s + d * n, 0);
const cnt = (m) => Object.values(m).reduce((s, n) => s + n, 0);
function breakups(d) { // all multisets of smaller denominations (1,2,5) with total d and >= 2 coins
  const smaller = [5, 2, 1].filter((x) => x < d); const out = [];
  (function rec(i, left, cur) { if (left === 0) { if (cur.length >= 2) out.push([...cur]); return; } if (i >= smaller.length) return; const x = smaller[i];
    for (let n = Math.floor(left / x); n >= 0; n--) { rec(i + 1, left - n * x, [...cur, ...Array(n).fill(x)]); } })(0, d, []);
  return out;
}
function reachablePurses(purse, swap) { // BFS over breaks, depth <= 3
  const key = (p) => JSON.stringify(Object.entries(p).filter(([, n]) => n).sort((a, b) => a[0] - b[0]));
  const seen = new Map([[key(purse), { purse, breaks: [] }]]); let frontier = [...seen.values()];
  for (let depth = 0; swap && depth < 3; depth++) { const next = [];
    for (const s of frontier) for (const d of keys(s.purse)) if (s.purse[d] > 0 && d > 1) for (const into of breakups(d)) {
      const p = { ...s.purse }; p[d]--; for (const x of into) p[x] = (p[x] || 0) + 1; const k = key(p);
      if (!seen.has(k)) { const e = { purse: p, breaks: [...s.breaks, { coin: d, into }] }; seen.set(k, e); next.push(e); } }
    frontier = next; }
  return [...seen.values()];
}
function coinSolutions(d) {
  const target = d.mode === 'pay' ? d.price : d.paid - d.price; const found = new Map();
  for (const r of reachablePurses(d.purse, d.swap)) for (const dish of submultisets(r.purse, d.slots)) if (sum(dish) === target) {
    const clean = Object.fromEntries(Object.entries(dish).filter(([, n]) => n)); const k = JSON.stringify(clean) + '|' + r.breaks.length;
    if (!found.has(k)) found.set(k, { dish: clean, breaks: r.breaks, steps: cnt(clean) + r.breaks.length }); }
  return [...found.values()];
}
function coinValid(d, sol) {
  const target = d.mode === 'pay' ? d.price : d.paid - d.price; const purse = { ...d.purse };
  for (const b of sol.breaks || []) { if (!d.swap || !(purse[b.coin] > 0) || sum(Object.fromEntries(b.into.map((x, i) => [i, 0]))) || b.into.reduce((s, x) => s + x, 0) !== b.coin || b.into.length < 2 || b.into.some((x) => x >= b.coin)) return false; purse[b.coin]--; for (const x of b.into) purse[x] = (purse[x] || 0) + 1; }
  for (const [c, n] of Object.entries(sol.dish)) if ((purse[c] || 0) < n) return false;
  if (d.slots != null && cnt(sol.dish) > d.slots) return false;
  return sum(sol.dish) === target;
}
// ---------- mix ----------
const good = (j, x) => x.L >= 1 && x.L * j.ratio[1] === x.S * j.ratio[0] && x.W === j.cpl * x.L && x.W >= j.minCups && x.W <= j.maxCups;
function mixSolutions(d) {
  const { L, S, W } = d.cap; const per = d.jugs.map((j) => { const list = []; for (let l = 0; l <= L; l++) for (let s = 0; s <= S; s++) for (let w = 0; w <= W; w++) if (good(j, { L: l, S: s, W: w })) list.push({ L: l, S: s, W: w }); return list; });
  const out = []; (function rec(i, cur) { if (i === per.length) { const t = cur.reduce((a, x) => ({ L: a.L + x.L, S: a.S + x.S, W: a.W + x.W }), { L: 0, S: 0, W: 0 }); if (t.L <= L && t.S <= S && t.W <= W) out.push([...cur]); return; } for (const x of per[i]) rec(i + 1, [...cur, x]); })(0, []);
  return out;
}
function mixValid(d, sol) { if (sol.length !== d.jugs.length) return false; const t = { L: 0, S: 0, W: 0 }; sol.forEach((x, i) => { if (!good(d.jugs[i], x)) t.L = 1e9; t.L += x.L; t.S += x.S; t.W += x.W; }); return t.L <= d.cap.L && t.S <= d.cap.S && t.W <= d.cap.W; }
const mixSteps = (d, sol) => sol.reduce((s, x, i) => { const st = d.jugs[i].start || { L: 0, S: 0, W: 0 }; return s + Math.abs(x.L - st.L) + Math.abs(x.S - st.S) + Math.abs(x.W - st.W); }, 0);
// ---------- tally ----------
function tallySolutions(d) { if (d.mode === 'build') return [1]; const total = d.sumOf.reduce((s, id) => s + d.rows.find((r) => r.id === id).count, 0); const out = [];
  for (let w = 0; w <= d.capWhole; w++) for (let h = 0; h <= d.capHalf; h++) if (w * d.unit + h * (d.unit / 2) === total) out.push({ whole: w, half: h }); return out; }
// ---------- sky ----------
const weatherOf = (c, v) => c === 'cumulus' ? 'sun' : c === 'stratus' ? 'cloud' : (v === 'sea' ? 'rain' : 'sun');
const jugsFor = (d, w) => d.history[w] / d.jugCups;
// ---------- ledger ----------
const given = (l) => l.coins.reduce((s, c) => s + c, 0);
const bad_lines = (d) => d.lines.map((l, i) => l.price + given(l) === l.paid ? -1 : i).filter((i) => i >= 0);

// ---------- run ----------
const ids = new Set(); const report = [];
const chapterOf = Object.fromEntries(story.chapters.flatMap((c) => c.puzzles.map((p) => [p, c.id])));
for (const p of P.puzzles) {
  if (ids.has(p.id)) fail(`${p.id} duplicate`); ids.add(p.id);
  if (chapterOf[p.id] !== p.ch) fail(`${p.id}: chapter mismatch`);
  lint(p.id + '.say', p.who, p.say); lint(p.id + '.done', 'narrator', p.done); if (p.rule) lint(p.id + '.rule', 'narrator', p.rule); if (p.ask) lint(p.id + '.ask', 'narrator', p.ask);
  if (p.hints.length !== 3) fail(`${p.id}: needs 3 hints`); p.hints.forEach((h, i) => lint(`${p.id}.h${i + 1}`, 'narrator', h));
  let nsol = 0, steps = 0, note = '';
  if (p.kind === 'coin') { const all = coinSolutions(p.data); nsol = all.length; steps = Math.min(...all.map((s) => s.steps)); if (!coinValid(p.data, p.solution)) fail(`${p.id}: stored coin solution invalid`);
    if (!all.some((s) => JSON.stringify(s.dish) === JSON.stringify(Object.fromEntries(Object.entries(p.solution.dish).sort((a,b)=>a[0]-b[0]))) )) { /* dish key order may differ */ if (!all.some((s) => sum(s.dish) === sum(p.solution.dish) && cnt(s.dish) === cnt(p.solution.dish))) fail(`${p.id}: stored not enumerated`); }
    if (nsol < 1) fail(`${p.id}: unsolvable`);
    if (p.id === 'p11') { // greedy (largest coin first, no breaking) fails
      const t = p.data.paid - p.data.price; let left = t; const purse = { ...p.data.purse }; for (const d of keys(purse).sort((a, b) => b - a)) while (purse[d] > 0 && left >= d) { left -= d; purse[d]--; } note = `greedy without breaking leaves ${left} unpaid`; if (left === 0) fail('p11 greedy should fail');
      const noswap = coinSolutions({ ...p.data, swap: false }); note += `; without the cabinet ${noswap.length} solutions`; if (noswap.length) fail('p11 must need a break'); }
    if (p.id === 'p03') { const ones = coinSolutions({ ...p.data, purse: { 1: 4 } }); note = `ones alone: ${ones.length} solutions (dish too small)`; }
    if (p.id === 'p10') { const free = coinSolutions({ ...p.data, slots: null }); note = `without the 2-place limit: ${free.length} solutions`; }
  } else if (p.kind === 'mix') { const all = mixSolutions(p.data); nsol = all.length; steps = Math.min(...all.map((s) => mixSteps(p.data, s))); if (!mixValid(p.data, p.solution)) fail(`${p.id}: stored mix solution invalid`); if (nsol < 1) fail(`${p.id}: unsolvable`);
    if (!all.some((s) => JSON.stringify(s) === JSON.stringify(p.solution))) fail(`${p.id}: stored not enumerated`);
    for (const j of p.data.jugs) if (j.start && good(j, j.start)) fail(`${p.id}: start state already good`);
  } else if (p.kind === 'tally') { const all = tallySolutions(p.data); nsol = all.length; steps = p.data.mode === 'build' ? p.data.rows.reduce((s, r) => s + r.count / p.data.unit, 0) + 1 : Math.min(...all.map((s) => s.whole + s.half));
    if (p.data.mode === 'build') { for (const r of p.data.rows) if (p.solution.tokens[r.id] * p.data.unit !== r.count) fail(`${p.id}: row ${r.id} not covered`); const most = [...p.data.rows].sort((a, b) => b.count - a.count); if (most[0].id !== p.solution.answer || most[0].count === most[1].count) fail(`${p.id}: answer`); }
    else { if (!all.some((s) => s.whole === p.solution.whole && s.half === p.solution.half)) fail(`${p.id}: stored sum invalid`); } if (nsol < 1) fail(`${p.id}: unsolvable`);
  } else if (p.kind === 'sky') { nsol = 1; steps = p.data.scenes.length * 2; p.data.scenes.forEach((s, i) => { const w = weatherOf(s.cloud, s.vane); const j = jugsFor(p.data, w); if (p.solution[i].weather !== w || p.solution[i].jugs !== j || !Number.isInteger(j)) fail(`${p.id}.${s.id}: stored sky solution`); });
    if (p.id === 'p17') { const truth = p.data.scenes.map((s) => weatherOf(s.cloud, s.vane)); const cloudOnly = p.data.scenes.map((s) => (s.cloud === 'cumulonimbus' ? 'rain' : 'sun')); const vaneOnly = p.data.scenes.map((s) => (s.vane === 'sea' ? 'rain' : 'sun'));
      note = `truth ${truth}; cloud-only rule gives ${cloudOnly}; vane-only rule gives ${vaneOnly}`; if (cloudOnly.join() === truth.join() || vaneOnly.join() === truth.join()) fail('p17: a single clue must not be enough'); } }
    else if (p.kind === 'ledger') { const b = bad_lines(p.data); const tape = p.data.lines.reduce((s, l) => s + l.price, 0); const tillGain = p.data.lines.reduce((s, l) => s + l.paid - given(l), 0); nsol = 1;
    if (b.length !== 2) fail(`${p.id}: need exactly two bad lines, got ${b.length}`); if (tape !== tillGain) fail(`${p.id}: totals must agree (${tape} vs ${tillGain})`);
    p.data.lines.forEach((l, i) => { const c = p.solution.coins[i]; if (c.reduce((s, x) => s + x, 0) !== l.paid - l.price) fail(`${p.id}: stored coins line ${i + 1}`); });
    const dev = b.map((i) => given(p.data.lines[i]) - (p.data.lines[i].paid - p.data.lines[i].price)); if (dev.reduce((s, x) => s + x, 0) !== 0) fail(`${p.id}: errors must cancel`);
    // minimum coin moves per bad line: choose any multiset from (given + till) with the right total, minimise adds + removes
    const till = { ...p.data.till }; let moves = 0; const per = [];
    for (const i of b) { const l = p.data.lines[i]; const truth = l.paid - l.price; const pool = {}; for (const c of l.coins) pool[c] = (pool[c] || 0) + 1; for (const [c, n] of Object.entries(till)) pool[c] = (pool[c] || 0) + n; let best = 1e9;
      for (const cand of submultisets(pool, null)) if (sum(cand) === truth) { const g = {}; for (const c of l.coins) g[c] = (g[c] || 0) + 1; let cost = 0; for (const d of new Set([...Object.keys(cand), ...Object.keys(g)])) cost += Math.abs((cand[d] || 0) - (g[d] || 0)); best = Math.min(best, cost); } per.push(best); moves += best; }
    steps = p.data.lines.length + moves;
    note = `tape ${tape} = till ${tillGain}; bad lines ${b.map((i) => i + 1)} (${dev.map((x) => (x > 0 ? '+' : '') + x)}); min coin moves ${per}; a totals check passes, so only adding each sale finds them`;
    const need = {}; b.forEach((i) => { const l = p.data.lines[i]; const miss = l.paid - l.price - given(l); if (miss > 0) need[miss] = (need[miss] || 0) + 1; else need[1] = (need[1] || 0) + 1; }); }
  if (p.id === 'p07') { const [dj, mj] = p.data.jugs; const alone = (j) => mixSolutions({ jugs: [j], cap: p.data.cap }).map((x) => x[0]); const biggest = alone(dj).sort((a, b) => b.W - a.W)[0]; const left = { L: p.data.cap.L - biggest.L, S: p.data.cap.S - biggest.S, W: p.data.cap.W - biggest.W };
    const mia = mixSolutions({ jugs: [mj], cap: left }); const small = mixSolutions({ jugs: [{ ...dj, minCups: 3 }, { ...mj, minCups: 3 }], cap: p.data.cap });
    note = `biggest Daddy jug (${biggest.L},${biggest.S},${biggest.W}) leaves ${mia.length} jugs for Mia; with a 3-cup minimum there would be ${small.length} solutions, with the real 6-cup rule ${nsol}`; if (mia.length) fail('p07 biggest-first must fail'); if (small.length <= nsol) fail('p07 minimum must bind'); const usedL = p.solution.reduce((s, x) => s + x.L, 0), usedS = p.solution.reduce((s, x) => s + x.S, 0); if (usedL !== p.data.cap.L || usedS !== p.data.cap.S) fail('p07 should use the whole supply'); }
  report.push({ id: p.id, ch: p.ch, title: p.title, kind: p.kind, diff: p.diff, nsol, steps, note });
}
// cross-puzzle consistency
{ const cards = {}; for (const p of P.puzzles) if (p.kind === 'mix') for (const j of p.data.jugs) { const k = j.taster; const c = JSON.stringify([j.ratio, j.cpl]); if (cards[k] && cards[k] !== c) fail(`taster ${k} has two different taste cards`); cards[k] = c; }
  const rows = {}; for (const p of P.puzzles) if (p.kind === 'tally') for (const r of p.data.rows) { if (rows[r.id] !== undefined && rows[r.id] !== r.count) fail(`row ${r.id} has two different counts`); rows[r.id] = r.count; }
  const ledgerWho = P.puzzles.find((p) => p.kind === 'ledger').data.lines.map((l) => l.who); for (const w of ledgerWho) if (!['luke','olivia','daddy','mia','hugh','bella','mommy','tristan'].includes(w)) fail('ledger who ' + w); }
// difficulty monotone per chapter start, ch ordering
const chapterIds = story.chapters.map((c) => c.id); let lastCh = -1; for (const p of P.puzzles) { const i = chapterIds.indexOf(p.ch); if (i < lastCh) fail('chapter order'); lastCh = i; }
if (P.puzzles.length < 12) fail('fewer than 12 puzzles');
const strands = new Set(P.puzzles.flatMap((p) => p.strands)); for (const s of ['coins', 'change', 'doubling', 'ratio', 'pictograph', 'weather']) if (!strands.has(s)) fail('strand missing ' + s);
for (const p of P.puzzles.slice(-2)) if (p.diff < 8) fail('last two must be hard');
const kinds = ['coin','mix','tally','sky','ledger']; for (const k of kinds) if (!P.puzzles.some((p) => p.kind === k)) fail('kind missing ' + k);
// line ids used by the design text exist
for (const id of ['c1.1','c1.7','c2.5','c2.f3','c3.s3','c4.m1','c4.p3','c5.price','end.6','rest.pause','early.coin','taste.good','lane.sign']) if (!story.lines[id]) fail('missing line ' + id);

const note = md.match(/> \*\*What this teaches[\s\S]*?Your progress is kept on this device only\./); if (!note) fail('grown-ups note missing'); else if (BRIT.test(note[0])) fail('grown-ups note spelling');
// ---------- save block ----------
if (SAVE) {
  const okChapter = [...chapterIds, 'done'];
  if (SAVE.v !== 2) fail('save v');
  if (!okChapter.includes(SAVE.chapter)) fail('save chapter');
  if (!ids.has(SAVE.puzzle)) fail('save puzzle');
  for (const k of ['solved', 'inPuzzle', 'seenPlates', 'choices', 'settings', 'free', 'legacy', 't']) if (!(k in SAVE)) fail('save field ' + k);
  for (const k of ['tiles', 'ring', 'draft', 'recipes']) if (!(k in SAVE.free)) fail('save.free.' + k);
}
// ---------- tile table ----------
{
  const rows = [...md.matchAll(/^\| (t\d\d) \| (p\d\d) \| (`[^|]+`) \|/gm)]; const seen = new Set();
  if (rows.length !== 18) fail('tile rows ' + rows.length);
  for (const [, id, pid, q] of rows) { const parts = [...q.matchAll(/`([^`]+)`/g)].map((m) => m[1]); if (parts.length !== 4 || parts.some((r) => !/^[.cltgpr]{4}$/.test(r))) fail('tile quarter ' + id); const k = parts.join(''); if (seen.has(k)) fail('tile duplicate ' + id); seen.add(k); if (!ids.has(pid)) fail('tile puzzle ' + pid); }
}
// ---------- line ids mentioned in the prose exist ----------
{
  const re = /`((?:c\d|end|rest|early|taste|lane|studio|title|newgame|home|legacy|lab)\.[\w.]+?)(?:-(\d))?`/g; let m; const missing = new Set();
  const prose = md.replace(/```[\s\S]*?```/g, '');
  while ((m = re.exec(prose))) { const [, base, to] = m; if (/\.js$|^c1\.\.c5$|^legacy\.(days|served|shown)$/.test(base)) continue; if (to) { const mm = base.match(/^(.*?)(\d+)$/); for (let i = Number(mm[2]); i <= Number(to); i++) if (!story.lines[`${mm[1]}${i}`]) missing.add(`${mm[1]}${i}`); } else if (!story.lines[base] && !chapterIds.includes(base)) missing.add(base); }
  for (const id of missing) fail('prose mentions missing line ' + id);
}
// ---------- hex colours ----------
for (const h of md.match(/`#[0-9A-Fa-f]{3,8}`/g) || []) if (![4, 7, 9].includes(h.length - 2)) fail('hex ' + h);

console.log('\nid   ch kind    diff solutions steps  title / note');
for (const r of report) console.log(`${r.id}  ${r.ch} ${r.kind.padEnd(7)} ${String(r.diff).padStart(3)} ${String(r.nsol).padStart(8)} ${String(r.steps).padStart(5)}  ${r.title}${r.note ? '  [' + r.note + ']' : ''}`);
console.log(bad ? `\n${bad} PROBLEM(S)` : `\nOK: ${P.puzzles.length} puzzles, ${Object.keys(story.lines).length} story lines`);
if (process.argv.includes('--table')) { const s = P.puzzles.map((p) => { const r = report.find((x) => x.id === p.id); return `| ${p.id} | ${p.ch.slice(1)} | ${p.title} | ${p.idea} | ${p.diff} | ${p.kind} | ${p.strands.join(', ')} | ${r.nsol} | ${r.steps} |`; }).join('\n'); console.log('\n' + s); }
process.exit(bad ? 1 : 0);
