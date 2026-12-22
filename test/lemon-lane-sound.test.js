import test from 'node:test';
import assert from 'node:assert/strict';
import { createSfx, createBed, createTune, createPluck, activeVoices, resetVoices, MAX, barNotes, TUNE_BARS, EIGHTH } from '../src/games/lemon-lane/sound.js';

function fakeAudio() {
  const log = { osc: 0, noise: 0, peaks: [] };
  const param = (record) => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { if (record) log.peaks.push(v); }, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, frequency: param(false), gain: param(true), Q: param(false), type: '', buffer: null, loop: false });
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    createGain: () => node(),
    createOscillator: () => { log.osc += 1; return node(); },
    createBufferSource: () => { log.noise += 1; return node(); },
    createBiquadFilter: () => node(),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  };
  return { log, ctx, play(fn) { fn(ctx, node(), 0); } };
}

test('every effect runs on the fake mixer without throwing', () => {
  resetVoices();
  const a = fakeAudio();
  const sfx = createSfx(a, () => true);
  for (const name of Object.keys(sfx)) {
    resetVoices();
    assert.doesNotThrow(() => (name === 'coinTink' ? [1, 2, 5, 10].forEach((v) => sfx.coinTink(v)) : name === 'taste' ? ['good', 'sour', 'sweet', 'weak', 'strong'].forEach((v) => sfx.taste(v)) : sfx[name]()), name);
  }
  assert.ok(a.log.osc > 10);
});

test('Sound off plays nothing at all', () => {
  resetVoices();
  const a = fakeAudio();
  const sfx = createSfx(a, () => false);
  for (const name of Object.keys(sfx)) sfx[name]();
  assert.equal(a.log.osc + a.log.noise, 0);
  assert.equal(activeVoices(), 0);
});

test('a flurry of taps stays within five voices and every peak is quiet', () => {
  resetVoices();
  const a = fakeAudio();
  const sfx = createSfx(a, () => true);
  for (let i = 0; i < 40; i += 1) {
    sfx.coinTink(1);
    sfx.sugar();
    sfx.water();
    sfx.tink();
    sfx.page();
    assert.ok(activeVoices() <= MAX, `${activeVoices()} voices`);
  }
  assert.ok(a.log.peaks.every((p) => p <= 0.035 + 1e-9), 'no voice peaks above 0.035');
});

test('beds, music and the title pluck start and stop quietly', () => {
  const a = fakeAudio();
  const bed = createBed(a, () => true);
  bed.setChapter(2);
  bed.run();
  assert.ok(bed.running);
  bed.setChapter(4);
  bed.stop();
  assert.ok(!bed.running);
  const off = createBed(a, () => false);
  off.run();
  assert.ok(!off.running);
  const tune = createTune(a, () => true);
  tune.start();
  assert.ok(tune.playing);
  tune.stop();
  const p = createPluck(a, () => true);
  p.start();
  p.stop();
});

test("Tomas's tune: 16 bars of six eighths in A minor, form A A B A", () => {
  assert.equal(TUNE_BARS.length, 16);
  assert.ok(Math.abs(EIGHTH - 0.192) < 1e-9);
  assert.deepEqual(TUNE_BARS.slice(0, 4), TUNE_BARS.slice(4, 8));
  assert.deepEqual(TUNE_BARS.slice(0, 4), TUNE_BARS.slice(12, 16));
  for (const bar of TUNE_BARS) {
    const notes = barNotes(bar);
    assert.equal(notes.reduce((s, n) => s + n.len, 0), 6, bar);
    for (const n of notes) assert.ok(n.hz > 200 && n.hz < 1500);
  }
});
