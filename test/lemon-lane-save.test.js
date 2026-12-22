import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SAVE_KEY, freshSave, parseSave, loadSave, createSaver, hasProgress, resetStory, derived, LIMITS } from '../src/games/lemon-lane/save.js';
import { puzzleById, PUZZLES } from '../src/games/lemon-lane/puzzles.js';
import * as coin from '../src/games/lemon-lane/engines/coin.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};

const JUNK = [null, undefined, '', '{', '[]', '"x"', '123', 'null', '{"v":99,"x":[1,', '{"v":2,"chapter":"zz","done":7,"progress":null}', '{"__proto__":{"solved":{"p03":1}}}',
  '{"v":2,"solved":{"__proto__":1,"constructor":1,"p99":1}}', '{"v":2,"solved":[1,2]}', '{"v":2,"chapter":{"a":1},"puzzle":99}', '{"v":2,"free":{"tiles":"x","ring":7,"recipes":{}}}',
  '{"v":2,"inPuzzle":{"id":"p01","state":{"log":[["p",1e99],["p",1],["z"]]},"rung":1e9}}', '{"v":2,"t":1e400}', JSON.stringify({ v: 2, solved: { p18: 1 }, chapter: 'c1' })];

test('the save key is the existing one and the only sparkle literal under the game', () => {
  assert.equal(SAVE_KEY, 'sparkle-lemon-lane');
  const hits = new Set();
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) walk(path.join(d, f.name));
      else if (f.name.endsWith('.js')) for (const m of fs.readFileSync(path.join(d, f.name), 'utf8').matchAll(/['"](sparkle-[a-z0-9:-]+)['"]/g)) hits.add(m[1]);
    }
  })(path.join(ROOT, 'src/games/lemon-lane'));
  assert.deepEqual([...hits], ['sparkle-lemon-lane']);
});

test('a fresh save round trips unchanged', () => {
  const s = freshSave();
  assert.deepEqual(parseSave(JSON.stringify(s)), s);
});

test('every junk payload becomes a valid save and never throws', () => {
  for (const j of JUNK) {
    let s;
    assert.doesNotThrow(() => { s = parseSave(j); }, String(j));
    assert.equal(s.v, 2);
    assert.ok(['c1', 'c2', 'c3', 'c4', 'c5', 'done'].includes(s.chapter));
    assert.ok(puzzleById(s.puzzle));
    assert.ok(s.free.tiles.length <= LIMITS.tiles && s.free.ring.length <= LIMITS.ring && s.free.recipes.length <= LIMITS.recipes);
    assert.ok(Number.isInteger(s.t) && s.t >= 0);
    assert.doesNotThrow(() => JSON.stringify(s));
  }
  assert.ok(!hasProgress(parseSave('{"v":99,"x":[1,')));
  assert.equal(parseSave('{"v":2,"chapter":"zz","done":7,"progress":null}').chapter, 'c1');
  assert.deepEqual(parseSave('{"__proto__":{"solved":{"p03":1}}}').solved, {});
});

test('solving a puzzle marks every earlier one, and the chapter follows the solved puzzles', () => {
  const s = parseSave(JSON.stringify({ v: 2, solved: { p05: 1 }, chapter: 'c1' }));
  assert.deepEqual(Object.keys(s.solved).sort(), ['p01', 'p02', 'p03', 'p04', 'p05']);
  assert.equal(s.chapter, 'c2');
  assert.equal(s.puzzle, 'p06');
});

test('v1 migration, row by row', () => {
  const old = { v: 1, progress: { coins: 77, price: 'fancy', upgrades: { sign: true }, badges: ['early'], seen: ['early'], days: 12, opened: 3, served: 80, fairDays: 4 }, day: { weather: 'sunny' }, pitcher: { lemon: 2 }, pendingDusk: true };
  const s = parseSave(JSON.stringify(old));
  assert.deepEqual(s.legacy, { days: 12, served: 80, shown: false });
  assert.equal(s.chapter, 'c1');
  assert.equal(s.puzzle, 'p01');
  assert.deepEqual(s.solved, {});
  assert.deepEqual(s.choices, freshSave().choices);
  assert.deepEqual(s.free, freshSave().free);
  assert.deepEqual(s.settings, { sound: true, voice: true });
  for (const dropped of ['coins', 'price', 'upgrades', 'badges', 'seen', 'opened', 'fairDays', 'day', 'pitcher', 'pendingDusk', 'progress']) assert.ok(!(dropped in s), dropped);
  assert.equal(parseSave('{"v":1}').legacy, null);
  assert.equal(parseSave('{"coins":4,"days":0,"served":0}').legacy, null);
  assert.deepEqual(parseSave('{"coins":4,"days":2,"served":9}').legacy, { days: 2, served: 9, shown: false });
  assert.equal(parseSave('{"v":1,"progress":null}').chapter, 'c1');
});

test('inPuzzle with a bad id or a bad state is dropped; a good one is kept and rebuilt', () => {
  const p = puzzleById('p01');
  let st = coin.place(p, coin.init(p), 1);
  const good = { v: 2, inPuzzle: { id: 'p01', state: coin.serialize(st), rung: 2, scene: 0 } };
  assert.equal(parseSave(JSON.stringify(good)).inPuzzle.rung, 2);
  assert.deepEqual(coin.sanitize(p, parseSave(JSON.stringify(good)).inPuzzle.state).dish, [1]);
  assert.equal(parseSave(JSON.stringify({ v: 2, inPuzzle: { id: 'p77', state: {} } })).inPuzzle, null);
  assert.equal(parseSave(JSON.stringify({ v: 2, inPuzzle: { id: 'p01', state: 'junk' } })).inPuzzle, null);
  const lies = parseSave(JSON.stringify({ v: 2, inPuzzle: { id: 'p01', state: { log: [['p', 1], ['p', 1], ['p', 1], ['p', 1], ['p', 1], ['p', 1], ['p', 1]] } } })).inPuzzle;
  assert.ok(coin.sanitize(p, lies.state).dish.length <= 5, 'cannot place more coins than the purse holds');
});

test('free play: bad tiles are dropped; limits hold', () => {
  const cells = Array(64).fill(1);
  const tiles = Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, name: 'Moon', ways: 4, cells }));
  tiles.push({ id: 'bad', name: 'Sun', ways: 4, cells: [1, 2] }, { id: 'bad2', name: 'Sun', ways: 4, cells: Array(64).fill(9) }, { id: 't0', name: 'Sun', ways: 4, cells });
  const s = parseSave(JSON.stringify({ v: 2, free: { tiles, ring: ['t0', 't1', 'nope', 't2', 't3', 't4', 't5', 't6'], draft: { cells, ways: 3, name: 'Nonsense' }, recipes: Array.from({ length: 12 }, () => ({ taster: 'mia', L: 99, S: -3, W: 5 })) } }));
  assert.equal(s.free.tiles.length, LIMITS.tiles);
  assert.equal(s.free.ring.length, LIMITS.ring);
  assert.equal(s.free.ring[2], null);
  assert.deepEqual(s.free.draft, { cells, ways: 4, name: 'Sun' });
  assert.equal(s.free.recipes.length, LIMITS.recipes);
  assert.deepEqual(s.free.recipes[0], { taster: 'mia', L: 8, S: 0, W: 5 });
});

test('storage that throws still gives a playable fresh save and never throws on write', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadSave(bad), freshSave());
  const saver = createSaver(bad);
  assert.doesNotThrow(() => saver.now(freshSave()));
  assert.doesNotThrow(() => saver.flush());
});

test('the saver writes at once for now(), and later() coalesces into one write per flush', () => {
  const store = memory();
  let timers = [];
  const saver = createSaver(store, { setTimer: (fn) => timers.push(fn) || timers.length, clearTimer: () => {}, clock: () => 123 });
  const s = freshSave();
  saver.now(s);
  assert.equal(saver.writes, 1);
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).t, 123);
  s.free.draft = null;
  saver.later(s);
  saver.later(s);
  saver.later(s);
  assert.equal(saver.writes, 1);
  assert.ok(saver.pending);
  saver.flush();
  assert.equal(saver.writes, 2);
  saver.flush();
  assert.equal(saver.writes, 2);
});

test('New game clears the story but keeps her tiles, recipes and settings', () => {
  const s = freshSave();
  s.solved = { p01: 1 };
  s.settings.voice = false;
  s.free.recipes = [{ taster: 'mia', L: 1, S: 2, W: 3 }];
  const r = resetStory(s);
  assert.deepEqual(r.solved, {});
  assert.equal(r.settings.voice, false);
  assert.equal(r.free.recipes.length, 1);
  assert.ok(!hasProgress(r));
});

test('the lane is derived from what is solved', () => {
  const s = freshSave();
  assert.equal(derived(s).awning, false);
  for (const p of PUZZLES.slice(0, 3)) s.solved[p.id] = 1;
  s.chapter = 'c1';
  assert.equal(derived(s).awning, true);
  assert.deepEqual(derived(s).tiles, [1, 2, 3]);
  assert.equal(derived(s).bougainvillea, false);
  s.choices.fiddler = 'waited';
  assert.equal(derived(s).tomasWaits, true);
  s.choices.fiddlerPoured = true;
  assert.equal(derived(s).tomasPlays, true);
  s.choices.coin = 'jar';
  assert.equal(derived(s).heavyJar, true);
});

test('the chapter 5 second plate is remembered across a reload', () => {
  const s = freshSave();
  s.seenPlates = ['c1', 'c2', 'c3', 'c4', 'c5', 'c5b'];
  const back = parseSave(JSON.stringify(s));
  assert.ok(back.seenPlates.includes('c5b'));
});
