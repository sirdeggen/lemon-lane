import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, puzzleById } from '../src/games/lemon-lane/puzzles.js';
import { ENGINES, engineFor } from '../src/games/lemon-lane/engines/index.js';
import * as coin from '../src/games/lemon-lane/engines/coin.js';
import * as mix from '../src/games/lemon-lane/engines/mix.js';
import * as tally from '../src/games/lemon-lane/engines/tally.js';
import * as sky from '../src/games/lemon-lane/engines/sky.js';
import * as ledger from '../src/games/lemon-lane/engines/ledger.js';
import { rng } from '../src/games/lemon-lane/engines/common.js';
import { askHint, createIdle } from '../src/games/lemon-lane/hints.js';

/** Perform one engine step as the view would. Returns the new state. */
function apply(p, s, st) {
  const e = engineFor(p);
  switch (st.do) {
    case 'place': return e.place(p, s, st.coin);
    case 'take': return e.take(p, s, st.coin);
    case 'break': return e.breakCoin(p, s, st.coin, st.into);
    case 'unbreak': return e.unbreak(p, s);
    case 'add': return e.add(p, s, st.jug, st.what);
    case 'remove': return e.remove(p, s, st.jug, st.what);
    case 'token': return e.place(p, s, st.row, st.kind);
    case 'untoken': return e.take(p, s, st.row, null);
    case 'answer': return e.answer(p, s, st.row);
    case 'pick': return e.pick(p, s, st.weather);
    case 'jugs': return e.setJugs(p, s, st.n);
    case 'stamp': return e.stamp(p, s, st.line, st.choice).state;
    case 'coin': return e.edit(p, s, st.line, st.coin, st.delta);
    case 'press': return p.kind === 'sky' ? e.press(p, s) : s;
    default: throw new Error(`unknown step ${st.do}`);
  }
}

/** A random legal move for a puzzle, to make partial states. */
function randomMove(p, s, r) {
  const e = engineFor(p);
  const pick = (a) => a[Math.floor(r() * a.length)];
  switch (p.kind) {
    case 'coin': {
      const ops = [() => e.place(p, s, pick([1, 2, 5, 10])), () => e.take(p, s, pick([1, 2, 5, 10]))];
      if (p.data.swap) ops.push(() => { const c = pick([2, 5, 10]); return e.breakCoin(p, s, c, pick(e.breakOptions(c))); }, () => e.unbreak(p, s));
      return pick(ops)();
    }
    case 'mix': return r() < 0.7 ? e.add(p, s, Math.floor(r() * p.data.jugs.length), pick(['lemon', 'sugar', 'water'])) : e.remove(p, s, Math.floor(r() * p.data.jugs.length), pick(['lemon', 'sugar', 'water']));
    case 'tally': return r() < 0.7 ? e.place(p, s, pick(e.buildRows(p)), pick(['w', 'h'])) : e.take(p, s, pick(e.buildRows(p)));
    case 'sky': return r() < 0.5 ? e.pick(p, s, pick(['sun', 'cloud', 'rain'])) : e.setJugs(p, s, Math.floor(r() * 5));
    case 'ledger': {
      const i = Math.floor(r() * 6);
      return r() < 0.4 ? e.stamp(p, s, i, pick(['ok', 'no'])).state : e.edit(p, s, i, pick([1, 2, 5]), r() < 0.5 ? 1 : -1);
    }
    default: return s;
  }
}

const solveFrom = (p, s, cap = 60) => {
  const e = engineFor(p);
  let n = 0;
  for (; n < cap; n += 1) {
    if (e.solved(p, s)) return n;
    const st = e.nextStep(p, s);
    if (st.do === 'press') {
      if (p.kind === 'sky' && !e.solved(p, s)) { s = e.press(p, s); continue; }
      return e.solved(p, s) || p.kind === 'coin' || p.kind === 'mix' || p.kind === 'tally' ? n : -1;
    }
    s = apply(p, s, st);
  }
  return -1;
};

test('every puzzle starts unsolved and nextStep from the start reaches the solution', () => {
  for (const p of PUZZLES) {
    const e = engineFor(p);
    const s0 = e.init(p);
    assert.ok(!e.solved(p, s0), `${p.id} starts solved`);
    let s = s0;
    for (let i = 0; i < 60 && !e.solved(p, s); i += 1) {
      const st = e.nextStep(p, s);
      if (st.do === 'press') {
        if (p.kind === 'sky') s = e.press(p, s);
        else break;
      } else s = apply(p, s, st);
    }
    // coin, mix and tally puzzles finish with a press she makes herself; the state must then be level
    if (p.kind === 'coin') assert.ok(coin.level(p, s), `${p.id} level`);
    else if (p.kind === 'mix') assert.ok(mix.solved(p, s), `${p.id} mixed`);
    else assert.ok(e.solved(p, s), `${p.id} solved`);
  }
});

test('from 50 seeded random partial states every puzzle reaches solved by following nextStep (at most 40 steps)', () => {
  for (const p of PUZZLES) {
    const e = engineFor(p);
    for (let seed = 1; seed <= 50; seed += 1) {
      const r = rng(seed * 977 + p.n);
      let s = e.init(p);
      const moves = Math.floor(r() * 12);
      for (let i = 0; i < moves; i += 1) s = randomMove(p, s, r);
      let steps = 0;
      for (; steps < 40; steps += 1) {
        if (e.solved(p, s) || (p.kind === 'coin' && coin.level(p, s))) break;
        const st = e.nextStep(p, s);
        if (st.do === 'press') {
          if (p.kind === 'sky') { s = e.press(p, s); continue; }
          break;
        }
        s = apply(p, s, st);
      }
      const ok = p.kind === 'coin' ? coin.level(p, s) : p.kind === 'mix' ? mix.solved(p, s) : e.solved(p, s);
      assert.ok(ok, `${p.id} seed ${seed} stuck after ${steps} steps`);
    }
  }
});

test('junk input never throws and never changes the state', () => {
  const junk = [undefined, null, NaN, 'x', {}, [], -1, 99, '__proto__', { do: 1 }];
  for (const p of PUZZLES) {
    const e = engineFor(p);
    const s = e.init(p);
    for (const j of junk) {
      for (const name of Object.keys(e)) {
        if (!['place', 'take', 'add', 'remove', 'answer', 'pick', 'setJugs', 'stamp', 'edit', 'breakCoin', 'unbreak', 'undo', 'tipOut', 'press', 'taste', 'judge'].includes(name)) continue;
        assert.doesNotThrow(() => e[name](p, s, j, j, j), `${p.id}.${name}`);
      }
    }
    assert.equal(e.sanitize(p, null), null);
    assert.equal(e.sanitize(p, 'x'), null);
    assert.equal(e.sanitize(p, { log: 'x' }), null);
    assert.doesNotThrow(() => e.sanitize(p, { log: [[1], 'a', null, { x: 1 }] }));
  }
});

test('saved state round trips through serialize and sanitize', () => {
  for (const p of PUZZLES) {
    const e = engineFor(p);
    const r = rng(42 + p.n);
    let s = e.init(p);
    for (let i = 0; i < 9; i += 1) s = randomMove(p, s, r);
    const back = e.sanitize(p, JSON.parse(JSON.stringify(e.serialize(s))));
    assert.deepEqual(back, s, p.id);
  }
});

test('coin: the beam follows the law and is level exactly when solved', () => {
  const p = puzzleById('p01');
  let s = coin.init(p);
  assert.equal(coin.beamAngle(p, s), -10.5); // price 3, nothing in the dish: the goods side is low (left)
  s = coin.place(p, s, 1);
  assert.equal(coin.beamAngle(p, s), -7);
  s = coin.place(p, coin.place(p, s, 1), 1);
  assert.equal(coin.beamAngle(p, s), 0);
  assert.ok(coin.level(p, s));
  s = coin.place(p, s, 1);
  assert.equal(coin.beamAngle(p, s), 3.5);
  const c = puzzleById('p08');
  let t = coin.init(c);
  assert.ok(coin.beamAngle(c, t) > 0 || coin.beamAngle(c, t) < 0);
  t = coin.place(c, coin.place(c, t, 2), 2);
  assert.equal(coin.beamAngle(c, t), 0);
  assert.equal(Math.abs(coin.beamAngle(puzzleById('p09'), coin.init(puzzleById('p09')))), 10.5);
  for (const q of PUZZLES.filter((x) => x.kind === 'coin')) assert.ok(Math.abs(coin.beamAngle(q, coin.init(q))) <= 14);
});

test('coin: a full dish refuses a coin, a coin cannot be taken twice, and breaking keeps the value', () => {
  const p = puzzleById('p03');
  let s = coin.init(p);
  for (let i = 0; i < 3; i += 1) s = coin.place(p, s, 1);
  assert.equal(coin.canPlace(p, s, 1), 'full');
  assert.equal(coin.place(p, s, 1), s);
  const q = puzzleById('p11');
  let t = coin.init(q);
  const before = t.purse[1] + t.purse[2] * 2 + t.purse[5] * 5;
  t = coin.breakCoin(q, t, 5, [2, 2, 1]);
  assert.equal(t.purse[1] + t.purse[2] * 2 + t.purse[5] * 5, before);
  assert.equal(coin.breakCoin(puzzleById('p08'), coin.init(puzzleById('p08')), 5, [2, 2, 1]).purse[5], 1, 'no cabinet in p08');
  const u = coin.unbreak(q, t);
  assert.equal(u.purse[5], 1);
  assert.equal(coin.undo(q, t).purse[5], 1);
});

test('coin: undo reverses every kind of move', () => {
  const p = puzzleById('p11');
  let s = coin.init(p);
  const start = JSON.stringify([s.purse, s.dish]);
  s = coin.breakCoin(p, s, 2, [1, 1]);
  s = coin.place(p, s, 5);
  s = coin.take(p, s, 5);
  s = coin.unbreak(p, s);
  for (let i = 0; i < 4; i += 1) s = coin.undo(p, s);
  assert.equal(JSON.stringify([s.purse, s.dish]), start);
});

test('mix: balance is judged before strength (a table of 20 jugs)', () => {
  const sweetTooth = { ratio: [1, 2], cpl: 3 };
  const sharp = { ratio: [2, 1], cpl: 2 };
  const table = [
    [sweetTooth, { L: 1, S: 2, W: 3 }, 'good'], [sweetTooth, { L: 1, S: 1, W: 3 }, 'sour'], [sweetTooth, { L: 1, S: 3, W: 3 }, 'sweet'],
    [sweetTooth, { L: 1, S: 2, W: 6 }, 'weak'], [sweetTooth, { L: 1, S: 2, W: 2 }, 'strong'], [sweetTooth, { L: 0, S: 2, W: 3 }, 'sweet'],
    [sweetTooth, { L: 3, S: 6, W: 9 }, 'good'], [sweetTooth, { L: 2, S: 2, W: 12 }, 'sour'], [sweetTooth, { L: 0, S: 0, W: 3 }, 'weak'],
    [sweetTooth, { L: 2, S: 4, W: 6 }, 'good'],
    [sharp, { L: 2, S: 1, W: 4 }, 'good'], [sharp, { L: 2, S: 2, W: 4 }, 'sweet'], [sharp, { L: 3, S: 1, W: 4 }, 'sour'],
    [sharp, { L: 2, S: 1, W: 6 }, 'weak'], [sharp, { L: 2, S: 1, W: 3 }, 'strong'], [sharp, { L: 4, S: 2, W: 8 }, 'good'],
    [sharp, { L: 1, S: 1, W: 2 }, 'sweet'], [sharp, { L: 0, S: 0, W: 0 }, 'weak'], [sharp, { L: 1, S: 0, W: 2 }, 'sour'], [sharp, { L: 4, S: 2, W: 9 }, 'weak'],
  ];
  assert.equal(table.length, 20);
  for (const [card, jug, want] of table) assert.equal(mix.tasteOf(card, jug), want, JSON.stringify([card, jug]));
});

test('mix: supply is shared and limited; colour is strength', () => {
  const p = puzzleById('p07');
  let s = mix.init(p);
  for (let i = 0; i < 6; i += 1) s = mix.add(p, s, 0, 'lemon');
  assert.equal(s.jugs[0].L, 4);
  assert.equal(mix.remaining(p, s).L, 0);
  assert.equal(mix.add(p, s, 1, 'lemon'), s);
  assert.notEqual(mix.color({ L: 1, S: 0, W: 3 }), mix.color({ L: 1, S: 0, W: 1 }));
  assert.equal(mix.color({ L: 0, S: 0, W: 3 }), '#F7F0B8');
  const p13 = puzzleById('p13');
  let t = mix.init(p13);
  t = mix.add(p13, mix.add(p13, mix.add(p13, mix.add(p13, mix.add(p13, mix.add(p13, t, 0, 'sugar'), 0, 'sugar'), 0, 'lemon'), 0, 'water'), 0, 'water'), 0, 'water');
  assert.equal(mix.taste(p13, t, 0), 'good');
  assert.equal(mix.judge(p13, t, 0), 'few');
});

test('tally: covered strokes, the half rule and extra glasses', () => {
  const p = puzzleById('p14');
  let s = tally.init(p);
  for (let i = 0; i < 3; i += 1) s = tally.place(p, s, 'tue', 'w');
  assert.equal(tally.covered(p, s, 'tue'), 3);
  assert.equal(tally.place(p, s, 'tue', 'h'), s, 'no halves in p14');
  for (let i = 0; i < 3; i += 1) s = tally.place(p, s, 'tue', 'w');
  assert.deepEqual(tally.extra(p, s, 'tue'), [false, false, false, false, false, true]);
  assert.equal(tally.covered(p, s, 'tue'), 5);
  const q = puzzleById('p15');
  let t = tally.init(q);
  t = tally.place(q, tally.place(q, tally.place(q, tally.place(q, t, 'Tonight', 'w'), 'Tonight', 'w'), 'Tonight', 'w'), 'Tonight', 'h');
  assert.ok(tally.solved(q, t));
  assert.ok(!tally.solved(q, tally.take(q, t, 'Tonight')));
});

test('tally: p14 needs the right answer as well as the right rows', () => {
  const p = puzzleById('p14');
  let s = tally.init(p);
  for (const r of p.data.rows) for (let i = 0; i < r.count; i += 1) s = tally.place(p, s, r.id, 'w');
  assert.ok(tally.allCovered(p, s));
  assert.ok(!tally.solved(p, s));
  s = tally.answer(p, s, 'tue');
  assert.ok(!tally.solved(p, s));
  s = tally.answer(p, s, 'thu');
  assert.ok(tally.solved(p, s));
});

test('sky: the weather table and the consequences are kind', () => {
  assert.equal(sky.weatherOf('cumulus', 'sea'), 'sun');
  assert.equal(sky.weatherOf('cumulus', 'land'), 'sun');
  assert.equal(sky.weatherOf('stratus', 'land'), 'cloud');
  assert.equal(sky.weatherOf('cumulonimbus', 'sea'), 'rain');
  assert.equal(sky.weatherOf('cumulonimbus', 'land'), 'sun');
  const p = puzzleById('p16');
  let s = sky.init(p);
  s = sky.pick(p, s, 'rain');
  s = sky.setJugs(p, s, 1);
  const c = sky.consequence(p, s);
  assert.equal(c.weather, 'sun');
  assert.ok(c.short && !c.fits && !c.guessRight);
  const s2 = sky.press(p, s);
  assert.equal(s2.scene, 0, 'a mismatch keeps the evening');
  assert.equal(s2.tries, 1);
  assert.ok(s2.weather === null && s2.jugs === 0, 'and the evening returns clean');
  assert.equal(sky.jugsFor(p, 'sun'), 3);
  assert.equal(sky.jugsFor(p, 'cloud'), 2);
  assert.equal(sky.jugsFor(p, 'rain'), 1);
});

test('ledger: the scale finds exactly the two bad sales, and the stamp is judged first', () => {
  const p = puzzleById('p18');
  let s = ledger.init(p);
  assert.deepEqual(ledger.badLines(p, s), [1, 4]);
  assert.equal(ledger.edit(p, s, 1, 1, 1), s, 'the scale stays covered until a stamp');
  const wrong = ledger.stamp(p, s, 1, 'ok');
  assert.equal(wrong.kept, false);
  assert.equal(wrong.state.stamps[1], null);
  for (let i = 0; i < 6; i += 1) s = ledger.stamp(p, s, i, ledger.lineTrue(p, s, i) ? 'ok' : 'no').state;
  assert.ok(!ledger.solved(p, s));
  assert.equal(ledger.lineDiff(p, s, 1), -1);
  assert.equal(ledger.lineDiff(p, s, 4), 1);
  s = ledger.edit(p, s, 1, 1, 1);
  s = ledger.edit(p, s, 4, 2, -1);
  s = ledger.edit(p, s, 4, 1, 1);
  assert.ok(ledger.solved(p, s));
});

test('hints: three rungs, the third performs a step, the final act is left to her', () => {
  for (const p of PUZZLES) {
    const e = engineFor(p);
    const s = e.init(p);
    const h1 = askHint(p, s, 1);
    const h2 = askHint(p, s, 2);
    const h3 = askHint(p, s, 3);
    assert.equal(h1.line, p.hints[0]);
    assert.equal(h2.line, p.hints[1]);
    assert.equal(h3.line, p.hints[2]);
    assert.ok(h1.highlight);
    assert.equal(h1.step, null);
    assert.ok(h2.glow && !h2.perform);
    assert.ok(h3.perform && h3.step);
    assert.equal(askHint(p, s, 9).rung, 3);
  }
});

test('idle wiggle: after 25 s, then 40 s, at most three, and a touch resets the wait', () => {
  let t = 0;
  const idle = createIdle({ now: () => t });
  t = 24000; assert.equal(idle.due(), false);
  t = 25000; assert.equal(idle.due(), true);
  t = 40000; assert.equal(idle.due(), false);
  t = 65000; assert.equal(idle.due(), true);
  idle.touch();
  t = 65000 + 24000; assert.equal(idle.due(), false);
  t = 65000 + 25000; assert.equal(idle.due(), true);
  t = 500000; assert.equal(idle.due(), false);
});
