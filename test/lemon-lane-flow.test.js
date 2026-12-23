import test from 'node:test';
import assert from 'node:assert/strict';
import { freshSave } from '../src/games/lemon-lane/save.js';
import { plateFor, afterPuzzle, continueTarget, continueLabel, chapterEntry, nextChapter, restOffersPause } from '../src/games/lemon-lane/flow.js';
import { PUZZLES, CHAPTERS } from '../src/games/lemon-lane/puzzles.js';
import { L } from '../src/games/lemon-lane/story.js';

test('every puzzle leads somewhere, and chapters end at a rest scene, never at the next chapter', () => {
  const save = freshSave();
  for (const p of PUZZLES) {
    const t = afterPuzzle(save, p.id);
    assert.ok(['puzzle', 'beat', 'rest', 'ending'].includes(t.to), p.id);
  }
  assert.deepEqual(afterPuzzle(save, 'p03'), { to: 'rest', chapter: 'c1' });
  assert.equal(afterPuzzle(save, 'p07').beat, 'fiddler');
  assert.equal(afterPuzzle(save, 'p11').beat, 'coin');
  assert.equal(afterPuzzle(save, 'p13').beat, 'price');
  assert.deepEqual(afterPuzzle(save, 'p13').then, { to: 'puzzle', id: 'p14' });
  assert.equal(afterPuzzle(save, 'p15').to, 'rest');
  assert.equal(afterPuzzle(save, 'p17').id, 'p18');
  assert.equal(afterPuzzle(save, 'p18').to, 'ending');
  assert.equal(nextChapter('c5'), null);
  assert.equal(nextChapter('c1'), 'c2');
});

test('chapter 4 reads the mend of the stray coin only when the coin went in the jar', () => {
  const save = freshSave();
  assert.ok(!plateFor('c4', save).some((l) => l.mend));
  save.choices.coin = 'jar';
  const lines = plateFor('c4', save);
  assert.equal(lines[1].id, 'c4.m1');
  assert.equal(lines[1].button, 'c4.m.btn');
  save.choices.coinMended = true;
  assert.ok(!plateFor('c4', save).some((l) => l.mend));
  save.choices.coin = 'ran';
  assert.ok(!plateFor('c4', save).some((l) => l.mend));
});

test('the ending offers the fiddler a glass only if none was poured', () => {
  const save = freshSave();
  assert.ok(plateFor('end', save).some((l) => l.mend === 'fiddler'));
  save.choices.fiddlerPoured = true;
  assert.ok(!plateFor('end', save).some((l) => l.mend));
});

test('every plate and beat line exists', () => {
  const save = freshSave();
  for (const ch of ['c1', 'c2', 'c3', 'c4', 'c5', 'c5b', 'end']) for (const l of plateFor(ch, save)) assert.doesNotThrow(() => L(l.id), l.id);
  save.legacy = { days: 3, served: 9, shown: false };
  assert.equal(plateFor('c1', save)[0].id, 'legacy.welcome');
  save.legacy.shown = true;
  assert.equal(plateFor('c1', save)[0].id, 'c1.1');
});

test('Continue goes to the plate not yet seen, then the next puzzle, then the Lane when the story is done', () => {
  const save = freshSave();
  assert.deepEqual(continueTarget(save), chapterEntry('c1', save.solved));
  save.seenPlates = ['c1'];
  assert.deepEqual(continueTarget(save), { to: 'puzzle', id: 'p01' });
  save.solved = { p01: 1, p02: 1, p03: 1 };
  // a finished chapter whose resting scene was never seen rests first; the next plate follows from the rest scene
  assert.deepEqual(continueTarget(save), { to: 'rest', chapter: 'c1' });
  assert.equal(continueLabel(save), 'Chapter 1: First Light');
  save.seenPlates = ['c1', 'c2'];
  assert.deepEqual(continueTarget(save), { to: 'puzzle', id: 'p04' });
  save.seenPlates = ['c1'];
  assert.deepEqual(chapterEntry('c2', save.solved).to, 'plate');
  save.inPuzzle = { id: 'p04', state: { log: [] }, rung: 0, scene: 0 };
  assert.deepEqual(continueTarget(save), { to: 'puzzle', id: 'p04', resume: true });
  save.chapter = 'done';
  assert.deepEqual(continueTarget(save), { to: 'lane' });
  assert.equal(chapterEntry('c5', {}).then.beat, 'price2');
});

test('the soft pause is offered once, after the third chapter in a sitting', () => {
  assert.equal(restOffersPause(2, false), false);
  assert.equal(restOffersPause(3, false), true);
  assert.equal(restOffersPause(4, true), false);
  assert.equal(CHAPTERS.length, 5);
});

test('quitting in front of a choice asks it again; quitting before the ending shows the ending', () => {
  const save = freshSave();
  save.seenPlates = ['c1', 'c2'];
  save.solved = { p01: 1, p02: 1, p03: 1, p04: 1, p05: 1, p06: 1, p07: 1 };
  assert.equal(continueTarget(save).beat, 'fiddler');
  save.choices.fiddler = 'gave';
  assert.deepEqual(continueTarget(save), { to: 'rest', chapter: 'c2' });
  Object.assign(save.solved, { p08: 1, p09: 1, p10: 1, p11: 1 });
  save.seenPlates.push('c3');
  assert.equal(continueTarget(save).beat, 'coin');
  save.choices.coin = 'ran';
  save.seenPlates.push('c4');
  Object.assign(save.solved, { p12: 1, p13: 1 });
  assert.equal(continueTarget(save).beat, 'price');
  save.choices.price = 'fair';
  assert.deepEqual(continueTarget(save), { to: 'puzzle', id: 'p14' });
  for (const p of PUZZLES) save.solved[p.id] = 1;
  assert.equal(continueTarget(save).to, 'ending');
  save.chapter = 'done';
  assert.deepEqual(continueTarget(save), { to: 'lane' });
});

test('the stray coin can always be given back: the ending offers it while the jar is heavy', async () => {
  const save = freshSave();
  save.choices.fiddler = 'gave';
  save.choices.coin = 'jar';
  const lines = plateFor('end', save);
  const mend = lines.find((l) => l.mend === 'coin');
  assert.equal(mend.id, 'end.c1');
  assert.equal(mend.button, 'c4.m.btn');
  save.choices.coinMended = true;
  assert.ok(!plateFor('end', save).some((l) => l.mend === 'coin'));
  // and the shared mend says Audrey's line, then Bella's, once
  const { mendCoin } = await import('../src/games/lemon-lane/ui/mend.js');
  const heard = [];
  const save2 = freshSave();
  save2.choices.coin = 'jar';
  const app = { save: save2, commit() {}, say: (id) => heard.push(id), sfx: { coinTink() {} } };
  const later = [];
  const scope = { later: (fn) => later.push(fn) };
  mendCoin(app, scope, () => heard.push('done'));
  later.forEach((fn) => fn());
  mendCoin(app, scope);
  assert.deepEqual(heard, ['c4.m2', 'c4.m3', 'done']);
  assert.equal(save2.choices.coinMended, true);
});
