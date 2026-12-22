import assert from 'node:assert/strict';
import test from 'node:test';
import { addToPitcher, beginDay, emptyPitcher, freshProgress, stillNeeded } from '../src/games/lemon-lane/logic.js';
import { markup } from '../src/games/lemon-lane/view.js';

function standState(pitcher = emptyPitcher()) {
  const started = beginDay(freshProgress(), 'sun');
  return { view: 'stand', progress: started.progress, day: started.day, order: started.order, pitcher, line: '' };
}

test('each picture counts down to a check as it goes in', () => {
  const state = standState();
  const before = stillNeeded(state.pitcher, state.order);
  assert.ok(before.lemon >= 1);
  const added = addToPitcher(state.pitcher, state.order, 'lemon').pitcher;
  assert.equal(stillNeeded(added, state.order).lemon, before.lemon - 1);
  assert.deepEqual(stillNeeded(emptyPitcher(), null), {});
  let full = emptyPitcher();
  for (let i = 0; i < 4; i += 1) full = addToPitcher(full, state.order, 'lemon').pitcher;
  assert.equal(stillNeeded(full, state.order).lemon, 0);
});

test('the controls name themselves and say what the pitcher will do', () => {
  const state = standState();
  const html = markup(state);
  for (const name of ['Lemon', 'Sugar', 'Water', 'Ice', 'Cheap', 'Fair', 'Fancy', 'Price']) {
    assert.match(html, new RegExp(`>${name}<`), name);
  }
  assert.match(html, /class="ll-need">\d</);
  assert.doesNotMatch(html, /ll-tag/, 'an empty pitcher has nothing to say yet');
  const some = addToPitcher(state.pitcher, state.order, 'lemon').pitcher;
  assert.match(markup({ ...state, pitcher: some }), />Empty</);
  let ready = emptyPitcher();
  for (const id of ['lemon', 'sugar', 'water', 'ice']) {
    for (let i = 0; i < 3; i += 1) ready = addToPitcher(ready, state.order, id).pitcher;
  }
  const served = markup({ ...state, pitcher: ready });
  assert.match(served, />Serve</);
  assert.match(served, /ll-need is-done/);
});

test('the shop names each upgrade and says which ones the jar can buy', () => {
  const started = beginDay({ ...freshProgress(), coins: 7 }, 'sun');
  const html = markup({ view: 'shop', progress: started.progress, day: started.day, order: started.order, pitcher: emptyPitcher(), line: '' });
  for (const name of ['Sign', 'Pitcher', 'Cookies', 'Umbrella', 'Mia']) {
    assert.match(html, new RegExp(`class="ll-buy-name">${name}<`), name);
  }
  assert.match(html, /data-upgrade="sign"/);
  assert.match(html, /ll-buy is-can" type="button" data-upgrade="sign"/, 'four coins: the sign is in reach');
  assert.match(html, /ll-buy is-can" type="button" data-upgrade="pitcher"/);
  assert.match(html, /ll-buy is-wait" type="button" data-upgrade="cookies"/, 'eight coins is more than seven');
  const owned = { ...started.progress, upgrades: { ...started.progress.upgrades, sign: true } };
  assert.match(markup({ view: 'shop', progress: owned, day: null, order: null, pitcher: emptyPitcher(), line: '' }), /ll-buy is-owned"[^>]*data-upgrade="sign"[\s\S]*?<b>Yours<\/b>/);
});
