import test from 'node:test';
import assert from 'node:assert/strict';
import { IPAD_VIEWS, KINDS, TILE, MAIN, sceneLayout } from '../src/games/lemon-lane/layout.js';

const NOT_CONTROLS = new Set(['ribbon', 'sign', 'barBottom', 'area', 'paint', 'strip', 'palette', 'tools', 'tabs', 'speaker']);
const overlap = (a, b, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

for (const view of IPAD_VIEWS) {
  for (const kind of KINDS) {
    test(`${kind} at ${view.w}x${view.h}: inside the safe area, big enough, nothing touching`, () => {
      const rects = sceneLayout(kind, view.w, view.h, view);
      const names = Object.keys(rects).filter((k) => typeof rects[k] === 'object');
      for (const k of names) {
        const r = rects[k];
        assert.ok(r.x >= view.left && r.y >= view.top && r.x + r.w <= view.w - view.right && r.y + r.h <= view.h - view.bottom, `${k} ${JSON.stringify(r)} leaves the safe area`);
      }
      const controls = names.filter((k) => !NOT_CONTROLS.has(k));
      for (const k of controls) {
        const r = rects[k];
        if (['area', 'paint'].includes(k)) continue;
        const phone = view.w < 600 || view.h < 450;
        assert.ok(r.w >= 64 && r.h >= 64, `${k} is ${r.w}x${r.h}`);
        if (/^b[1-4]$|primary|skip|close|save|laying/.test(k) || (k === 'back' && kind === 'lane')) assert.ok(r.h >= MAIN, `${k} main action ${r.h} high`);
        if (/^(home|lane|sound|voice|hint|undo|tipout|time)$/.test(k) || (k === 'back' && kind !== 'lane')) assert.ok(r.w >= TILE && r.h >= TILE - (phone ? 0 : 0), `${k} tile ${r.w}x${r.h}`);
      }
      const all = names.filter((k) => !['area', 'paint', 'barBottom'].includes(k));
      for (let i = 0; i < all.length; i += 1) {
        for (let j = i + 1; j < all.length; j += 1) {
          const a = rects[all[i]];
          const b = rects[all[j]];
          // the palette, tools and strip sit inside the studio area by design; they must not touch each other
          assert.ok(!overlap(a, b, kind === 'puzzle' || kind === 'rest' ? 4 : 0), `${kind} ${view.w}x${view.h}: ${all[i]} touches ${all[j]}`);
        }
      }
    });
  }
}

test('on the roof (p16, p17) the book, the weather, the frame, the pantry and the shelf stand apart, on the table', async () => {
  const { roofBoxes } = await import('../src/games/lemon-lane/ui/roof.js');
  for (const o of ['l', 'p']) {
    const b = roofBoxes(o);
    const names = Object.keys(b).filter((k) => k !== 'table');
    for (const n of names) {
      const r = b[n];
      assert.ok(r.x0 >= b.table.x0 && r.x1 <= b.table.x1 && r.y0 >= b.table.y0 && r.y1 <= b.table.y1, `${o} ${n} lies on the table`);
    }
    for (let i = 0; i < names.length; i += 1) {
      for (let j = i + 1; j < names.length; j += 1) {
        const a = b[names[i]];
        const c = b[names[j]];
        const apart = a.x1 + 2 <= c.x0 || c.x1 + 2 <= a.x0 || a.y1 + 2 <= c.y0 || c.y1 + 2 <= a.y0;
        assert.ok(apart, `${o}: ${names[i]} and ${names[j]} overlap`);
      }
    }
  }
});

test('the longest resting choice ("Stay and look") has room in its tile on every tablet, in portrait too', () => {
  for (const v of IPAD_VIEWS.filter((x) => x.w >= 700 && x.h > x.w)) {
    const r = sceneLayout('rest', v.w, v.h, v);
    // an icon, a gap and 13 letters at 20 px need about 190 px inside the border
    for (const k of ['b1', 'b2', 'b3']) assert.ok(r[k].w >= 228, `${v.w}x${v.h} ${k} is ${r[k].w} wide`);
  }
});
