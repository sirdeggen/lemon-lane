import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ingredientSvg, personSvg, pitcherFace } from '../src/games/lemon-lane/art.js';
import { PAY, beginDay, emptyPitcher, freshProgress } from '../src/games/lemon-lane/logic.js';
import {
  playClink,
  playEmpty,
  playPlace,
  playPlop,
  playPour,
  playServe,
  playSpend,
} from '../src/games/lemon-lane/sound.js';
import { createJar, createPour } from '../src/games/lemon-lane/toys.js';
import { markup } from '../src/games/lemon-lane/view.js';

test('lemonade drops land in the cup and coins settle in the jar', () => {
  const pour = createPour({
    width: 700,
    height: 460,
    spout: { x: 390, y: 150 },
    cup: { x: 230, rim: 250, w: 96, h: 88 },
    count: 8,
  });
  let splashes = 0;
  pour.world.onContact((pair) => {
    const label = `${pair.bodyA.label} ${pair.bodyB.label}`;
    if (label.includes('drop')) splashes += 1;
  });
  for (let i = 0; i < 110; i += 1) pour.world.step(1000 / 60);
  const inside = pour.drops.filter((body) => pour.contains(pour.world.place(body))).length;
  assert.equal(inside, pour.drops.length);
  assert.ok(splashes > 0);
  pour.world.destroy();

  const jar = createJar({ width: 64, height: 100 });
  let clinks = 0;
  jar.world.onContact((pair) => {
    const label = `${pair.bodyA.label} ${pair.bodyB.label}`;
    if (label.includes('coin')) clinks += 1;
  });
  for (let i = 0; i < 4; i += 1) jar.addCoin(i);
  for (let i = 0; i < 140; i += 1) jar.world.step(1000 / 60);
  for (const coin of jar.coins) {
    const place = jar.world.place(coin);
    assert.ok(place.x > -2 && place.x < jar.width + 2, `x ${place.x}`);
    assert.ok(place.y > jar.height * 0.5 && place.y < jar.height + 4, `y ${place.y}`);
  }
  assert.ok(clinks > 0);
  jar.world.destroy();
});

test('the price pictures match what a cup pays, and the shop can be counted', () => {
  const started = beginDay({ ...freshProgress(), coins: 7 }, 'sun');
  const stand = markup({
    view: 'stand',
    progress: started.progress,
    day: started.day,
    order: started.order,
    pitcher: emptyPitcher(),
    line: '',
  });
  for (const price of ['cheap', 'fair', 'fancy']) {
    const chunk = stand.split(`data-price="${price}"`)[1].split('data-price')[0];
    const shown = (chunk.match(/class="ll-coin"/g) || []).length;
    assert.equal(shown, PAY[price], price);
  }
  const shop = markup({
    view: 'shop',
    progress: started.progress,
    day: started.day,
    order: null,
    pitcher: emptyPitcher(),
    line: '',
  });
  const sign = shop.split('data-upgrade="sign"')[1].split('data-upgrade')[0];
  const cookies = shop.split('data-upgrade="cookies"')[1].split('data-upgrade')[0];
  assert.equal((sign.match(/ll-coin-pip is-have/g) || []).length, 4);
  assert.equal((sign.match(/ll-coin-pip/g) || []).length, 4);
  assert.equal((cookies.match(/ll-coin-pip is-have/g) || []).length, 7);
  assert.equal((cookies.match(/ll-coin-pip/g) || []).length, 8);
});

test('stand pictures are wooden, and sounds stay in the shared mixer', () => {
  for (const id of ['lemon', 'sugar', 'water', 'ice', 'cookie']) {
    const svg = ingredientSvg(id);
    assert.match(svg, /feGaussianBlur/, id);
    assert.match(svg, /grain/, id);
  }
  assert.match(pitcherFace(0.6), /feGaussianBlur/);
  assert.match(personSvg('daddy'), /feGaussianBlur/);
  const src = readFileSync(new URL('../src/games/lemon-lane/sound.js', import.meta.url), 'utf8');
  assert.match(src, /withMix/);
  assert.doesNotMatch(src, /new AudioContext|webkitAudioContext|speechSynthesis/);
  assert.doesNotThrow(() => {
    playPlace(null, 'lemon');
    playPlace({}, 'sugar');
    for (let i = 0; i < 8; i += 1) {
      playClink({});
      playPlop({});
    }
    playPour({});
    playServe({});
    playSpend({});
    playEmpty({});
  });
});
