import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PUZZLES, CHAPTERS, DATA_FOR_TEST, puzzleById } from '../src/games/lemon-lane/puzzles.js';
import { STORY, L } from '../src/games/lemon-lane/story.js';
import { ENGINES, engineFor } from '../src/games/lemon-lane/engines/index.js';
import * as coin from '../src/games/lemon-lane/engines/coin.js';
import * as sky from '../src/games/lemon-lane/engines/sky.js';
import * as ledger from '../src/games/lemon-lane/engines/ledger.js';
import { SPEAKERS } from '../src/voice/speakers.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const md = fs.readFileSync(path.join(ROOT, 'docs/DESIGN.md'), 'utf8');
const block = (tag) => JSON.parse(md.match(new RegExp('```json ' + tag + '\\n([\\s\\S]*?)\\n```'))[1]);

const BANNED = /\b(smart|clever|good girl|well done|genius|wrong|incorrect|you failed|game over)\b/i;
const words = (t) => t.trim().split(/\s+/).length;

test('puzzles.js and story.js are word for word the blocks of DESIGN.md', () => {
  assert.deepEqual(JSON.parse(JSON.stringify({ rules: DATA_FOR_TEST.rules, puzzles: PUZZLES })), block('puzzles'));
  assert.deepEqual(JSON.parse(JSON.stringify({ speakers: STORY.speakers, lines: STORY.lines })), { speakers: block('story').speakers, lines: block('story').lines });
  assert.deepEqual(CHAPTERS.map((c) => ({ id: c.id, name: c.name, puzzles: c.puzzles })), block('story').chapters);
});

test('every line is short, spoken by a known speaker and says nothing banned', () => {
  const known = new Set([...SPEAKERS, ...Object.keys(STORY.speakers)]);
  for (const [id, l] of Object.entries(STORY.lines)) {
    assert.ok(known.has(l.who), `${id}: speaker ${l.who}`);
    assert.ok(words(l.text) <= 12, `${id}: ${words(l.text)} words`);
    assert.ok(!BANNED.test(l.text), `${id}: banned word`);
  }
  for (const p of PUZZLES) {
    for (const t of [p.say, p.done, ...(p.rule ? [p.rule] : []), ...(p.ask ? [p.ask] : []), ...p.hints]) {
      assert.ok(words(t) <= 12, `${p.id}: ${t}`);
      assert.ok(!BANNED.test(t), `${p.id}: banned in ${t}`);
    }
    assert.equal(p.hints.length, 3);
    assert.ok(STORY.lines && (SPEAKERS.includes(p.who) || p.who in STORY.speakers), `${p.id} who`);
  }
});

test('Rosa and Tomas speak with the narrator voice through an explicit map', () => {
  assert.equal(STORY.speakers.rosa.voice, 'narrator');
  assert.equal(STORY.speakers.tomas.voice, 'narrator');
});

test('every L("...") id used in src exists', () => {
  const dir = path.join(ROOT, 'src/games/lemon-lane');
  const files = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) walk(path.join(d, f.name));
      else if (f.name.endsWith('.js')) files.push(path.join(d, f.name));
    }
  })(dir);
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\bL\(\s*['"]([a-z0-9.]+)['"]\s*\)/g)) assert.doesNotThrow(() => L(m[1]), `${path.basename(f)}: ${m[1]}`);
  }
});

test('eighteen puzzles in five chapters; every kind and strand is covered; the last two are hard', () => {
  assert.equal(PUZZLES.length, 18);
  assert.equal(CHAPTERS.length, 5);
  assert.deepEqual(new Set(PUZZLES.map((p) => p.kind)), new Set(['coin', 'mix', 'tally', 'sky', 'ledger']));
  const strands = new Set(PUZZLES.flatMap((p) => p.strands));
  for (const s of ['coins', 'change', 'doubling', 'ratio', 'pictograph', 'weather']) assert.ok(strands.has(s), s);
  for (const p of PUZZLES.slice(-2)) assert.ok(p.diff >= 8);
  for (const c of CHAPTERS) for (const id of c.puzzles) assert.equal(puzzleById(id).ch, c.id);
});

test('every stored solution is valid and is among the brute-force solutions', () => {
  const expected = { p01: 1, p02: 2, p03: 1, p04: 3, p05: 2, p06: 2, p07: 1, p08: 2, p09: 2, p10: 1, p11: 2, p12: 1, p13: 1, p14: 1, p15: 4, p16: 1, p17: 1, p18: 1 };
  for (const p of PUZZLES) {
    const e = engineFor(p);
    const all = e.enumerate(p);
    assert.equal(all.length, expected[p.id], `${p.id} solution count`);
    if (p.kind === 'coin') {
      assert.ok(coin.solved(p, coin.replaySolution(p)), `${p.id} stored solution plays`);
      const dish = JSON.stringify(Object.entries(p.solution.dish).sort((a, b) => a[0] - b[0]));
      assert.ok(all.some((s) => JSON.stringify(Object.entries(s.dish).sort((a, b) => a[0] - b[0])) === dish), `${p.id} stored among enumerated`);
    } else if (p.kind === 'mix') {
      assert.ok(all.some((s) => JSON.stringify(s) === JSON.stringify(p.solution)), `${p.id} stored among enumerated`);
    }
  }
});

test('p11 has no solution without the cabinet; p03 needs big coins; p10 is unique only with two places', () => {
  const p11 = puzzleById('p11');
  assert.equal(coin.enumerate({ ...p11, data: { ...p11.data, swap: false } }).length, 0);
  const p03 = puzzleById('p03');
  assert.equal(coin.enumerate({ ...p03, data: { ...p03.data, purse: { 1: 4 } } }).length, 0);
  const p10 = puzzleById('p10');
  assert.equal(coin.enumerate({ ...p10, data: { ...p10.data, slots: null } }).length, 2);
});

test('p17: neither the cloud nor the wind alone predicts the weather', () => {
  const p = puzzleById('p17');
  const truth = p.data.scenes.map((s) => sky.weatherOf(s.cloud, s.vane));
  const cloudOnly = p.data.scenes.map((s) => (s.cloud === 'cumulonimbus' ? 'rain' : 'sun'));
  const vaneOnly = p.data.scenes.map((s) => (s.vane === 'sea' ? 'rain' : 'sun'));
  assert.notDeepEqual(cloudOnly, truth);
  assert.notDeepEqual(vaneOnly, truth);
});

test('p18: the totals agree while exactly two sales tip the scale, and they cancel', () => {
  const p = puzzleById('p18');
  const st = ledger.init(p);
  const tape = p.data.lines.reduce((s, l) => s + l.price, 0);
  const tillGain = p.data.lines.reduce((s, l) => s + l.paid - l.coins.reduce((a, c) => a + c, 0), 0);
  assert.equal(tape, tillGain);
  const bad = ledger.badLines(p, st);
  assert.equal(bad.length, 2);
  assert.equal(bad.reduce((s, i) => s + ledger.lineDiff(p, st, i), 0), 0);
});

test('the three story beats and the supper wording exist', () => {
  for (const id of ['c1.1', 'c2.f3', 'c3.s3', 'c4.m1', 'c4.p3', 'c5.price', 'end.6', 'rest.pause', 'early.coin', 'taste.good', 'lane.sign']) assert.ok(STORY.lines[id], id);
});

test('docs/verify-design.mjs still passes', async () => {
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync(process.execPath, [path.join(ROOT, 'docs/verify-design.mjs')], { encoding: 'utf8' });
  assert.match(out, /OK: 18 puzzles/);
});

test('no engine has a failed state: every engine module exposes only moves and tests of progress', () => {
  for (const [kind, e] of Object.entries(ENGINES)) {
    for (const name of Object.keys(e)) assert.ok(!/^(fail|lose|lost|lives|gameOver|penalty|score)/i.test(name), `${kind}.${name}`);
  }
});
