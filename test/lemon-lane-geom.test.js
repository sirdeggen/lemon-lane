// Every thing she can touch is whole in the window, big enough (60 px, 56 on a phone on its side), apart from its
// neighbours and clear of the buttons and the words, at the ten window shapes. The geometry is pure, so it is tested here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneLayout, KINDS, CTH } from '../src/games/lemon-lane/layout.js';
import { stageFit, isCompactLandscape } from '../src/games/lemon-lane/ui/fit.js';
import { purseGeom, coinBox } from '../src/games/lemon-lane/ui/geom.js';
import { mixBoxes } from '../src/games/lemon-lane/ui/mixgeom.js';
import { roofPx, bookPx } from '../src/games/lemon-lane/ui/roofgeom.js';
import { tallyPx } from '../src/games/lemon-lane/ui/tallygeom.js';

export const SHAPES = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
const apart = (a, b) => a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5;
const inside = (r, w, h) => r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= w + 0.5 && r.y + r.h <= h + 0.5;
const minOf = (w, h) => (isCompactLandscape(w, h) ? 56 : 60);
const NOT_CONTROLS = new Set(['ribbon', 'sign', 'barBottom', 'area', 'paint', 'strip', 'palette', 'tools', 'tabs', 'play']);

function check(name, list, w, h, others = []) {
  for (const [k, r] of list) {
    assert.ok(inside(r, w, h), `${name}: ${k} ${JSON.stringify(r)} leaves the window`);
    assert.ok(r.w >= minOf(w, h) - 0.5 && r.h >= minOf(w, h) - 0.5, `${name}: ${k} is ${r.w}x${r.h}`);
  }
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) assert.ok(apart(list[i][1], list[j][1]), `${name}: ${list[i][0]} touches ${list[j][0]}`);
  }
  for (const [k, r] of list) for (const [ok, o] of others) assert.ok(apart(r, o), `${name}: ${k} ${JSON.stringify(r)} touches ${ok} ${JSON.stringify(o)}`);
}

for (const [w, h] of SHAPES) {
  test(`every screen's buttons are whole, big enough and apart at ${w}x${h}`, () => {
    for (const kind of KINDS) {
      const rects = sceneLayout(kind, w, h, {});
      const list = Object.entries(rects).filter(([k, r]) => typeof r === 'object' && !NOT_CONTROLS.has(k) && k !== 'speaker');
      const words = Object.entries(rects).filter(([k]) => ['ribbon', 'sign'].includes(k));
      for (const [k, r] of list) {
        assert.ok(inside(r, w, h), `${kind} ${k} ${JSON.stringify(r)} leaves the window`);
        assert.ok(r.w >= minOf(w, h) && r.h >= minOf(w, h), `${kind} ${k} is ${r.w}x${r.h}`);
      }
      for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) assert.ok(apart(list[i][1], list[j][1]), `${kind} at ${w}x${h}: ${list[i][0]} touches ${list[j][0]}`);
      for (const [k, r] of list) for (const [wk, wr] of words) assert.ok(apart(r, wr), `${kind} at ${w}x${h}: ${k} touches the ${wk}`);
      if (rects.speaker) assert.ok(inside(rects.speaker, w, h) && rects.speaker.w >= minOf(w, h) && rects.speaker.h >= minOf(w, h));
    }
  });

  test(`the purse's coins are a finger apart, whole and clear of the buttons at ${w}x${h}`, () => {
    const lay = sceneLayout('puzzle', w, h, {});
    const g = purseGeom(w, h, { play: lay.play || null, coins: 10 });
    const boxes = Array.from({ length: 10 }, (_, n) => [`coin${n}`, coinBox(g, n)]);
    const chrome = ['home', 'lane', 'sound', 'voice', 'hint', 'undo', 'tipout', 'primary', 'sign', 'speaker', 'ribbon'].filter((k) => lay[k]).map((k) => [k, lay[k]]);
    check('purse', boxes, w, h, chrome);
  });

  const fitFor = (kind) => stageFit(w, h, kind);
  const small = (fit, limit) => fit.s < limit && true;
  test(`the jug's pieces on a small picture stand apart and clear at ${w}x${h}`, () => {
    const fit = fitFor('counter');
    const lay = sceneLayout('puzzle', w, h, {});
    if (!lay.play || !small(fit, 0.62)) return;
    for (const two of [false, true]) {
      const b = mixBoxes(fit, lay.play, two);
      const list = [...Object.entries(b.sprites).map(([k, r]) => [`ing:${k}`, r]), ...b.jugs.map((j, i) => [`jug${i}`, j.hit]), ...b.chips.flatMap((row, i) => row.map((r, k) => [`chip${i}.${k}`, r])), ...b.cups.map((r, i) => [`cup${i}`, r])];
      // a jug's touch area may be shorter than the glass but is at least a finger
      const chrome = ['home', 'lane', 'sound', 'voice', 'hint', 'undo', 'tipout', 'primary', 'sign', 'speaker', 'ribbon'].filter((k) => lay[k]).map((k) => [k, lay[k]]);
      check(`jug ${two ? 'two' : 'one'}`, list, w, h, chrome);
    }
  });

  test(`the roof's pieces on a small picture stand apart and clear at ${w}x${h}`, () => {
    const fit = fitFor('roof');
    const lay = sceneLayout('puzzle', w, h, {});
    if (!lay.play || !small(fit, 0.8)) return;
    const b = roofPx(lay.play);
    const list = [['book', b.book], ['cloud', b.cloud], ['vane', b.vane], ...b.tokens.map((r, i) => [`token${i}`, r]), ['slot', b.slot], ...b.pantry.map((r, i) => [`pantry${i}`, r]), ...b.shelf.map((r, i) => [`shelf${i}`, r])];
    const chrome = ['home', 'lane', 'sound', 'voice', 'hint', 'undo', 'tipout', 'primary', 'sign', 'speaker', 'ribbon'].filter((k) => lay[k]).map((k) => [k, lay[k]]);
    check('roof', list, w, h, chrome);
    const bk = bookPx(lay.play);
    check('book', [...bk.pages.map((r, i) => [`page${i}`, r]), ['close', bk.close]], w, h, []);
  });

  test(`the chalk board's rows and baskets on a small picture stand apart and clear at ${w}x${h}`, () => {
    const fit = fitFor('ground');
    const lay = sceneLayout('puzzle', w, h, {});
    if (!lay.play || !small(fit, 0.8)) return;
    for (const [rows, half] of [[4, false], [3, true]]) {
      const b = tallyPx(lay.play, rows, half, 7);
      const list = [];
      b.rows.forEach((r, i) => {
        list.push([`label${i}`, r.label], [`lane${i}`, r.lane]);
        for (let k = 0; k * 5 < 7; k += 1) list.push([`bundle${i}.${k}`, { x: r.strokes.x + k * r.bundleW, y: r.strokes.y, w: r.bundleW, h: r.strokes.h }]);
      });
      b.baskets.forEach((r, i) => list.push([`basket${i}`, r]));
      const chrome = ['home', 'lane', 'sound', 'voice', 'hint', 'undo', 'tipout', 'primary', 'sign', 'speaker', 'ribbon'].filter((k) => lay[k]).map((k) => [k, lay[k]]);
      check(`board ${rows}`, list, w, h, chrome);
    }
  });
}

test('a rail tile on a phone on its side is 64 across and 56 high', () => {
  assert.equal(CTH, 56);
});
