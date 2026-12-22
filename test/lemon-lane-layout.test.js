import test from 'node:test';
import assert from 'node:assert/strict';
import { IPAD_VIEWS, KINDS, TILE, MAIN, sceneLayout } from '../src/games/lemon-lane/layout.js';

const NOT_CONTROLS = new Set(['ribbon', 'sign', 'barBottom', 'area', 'paint', 'strip', 'palette', 'tools', 'tabs', 'speaker']);
const overlap = (a, b, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

const PENDING = new Set(['studio', 'lab']); // laid out with their views
for (const view of IPAD_VIEWS) {
  for (const kind of KINDS.filter((k) => !PENDING.has(k))) {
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
        if (/^b[1-4]$|primary|back|skip|close|save|laying/.test(k)) assert.ok(r.h >= MAIN, `${k} main action ${r.h} high`);
        if (/^(home|lane|sound|voice|hint|undo|tipout|time)$/.test(k)) assert.ok(r.w >= TILE && r.h >= TILE - (phone ? 0 : 0), `${k} tile ${r.w}x${r.h}`);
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
