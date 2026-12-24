import test from 'node:test';
import assert from 'node:assert/strict';
import { stageFit, COMPACT_TOP } from '../src/games/lemon-lane/ui/fit.js';

export const SHAPES = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];

for (const [w, h] of SHAPES) {
  test(`the whole picture stands inside the window at ${w}x${h}, or the window is covered at the picture's own shape`, () => {
    const f = stageFit(w, h);
    const pw = f.W * f.s;
    const ph = f.H * f.s;
    if (f.compact) {
      // a phone on its side shows the picture at 0.56: all its width (or the wall beside it) and a band of its height
      assert.ok(f.oy <= 0 && f.oy + ph >= h - 0.5, 'the picture covers the window from top to bottom');
      assert.ok(f.ox <= 0.5 || f.fill === 'x');
      assert.ok(f.ox + pw >= w - 3 || f.fill === 'x');
    } else if (f.fill) {
      assert.ok(f.ox >= -0.5 && f.oy >= -0.5 && f.ox + pw <= w + 0.5 && f.oy + ph <= h + 0.5, `the picture ${Math.round(pw)}x${Math.round(ph)} at ${f.ox},${f.oy} leaves the window`);
      if (f.fill === 'x') assert.ok(f.ox > 0 && Math.abs(f.oy) < 1);
    } else {
      // covered: at most three percent of the picture is cut
      assert.ok(pw >= w - 1 && ph >= h - 1, 'the window is covered');
      assert.ok(Math.max(w / pw, h / ph) <= 1.0001 && Math.max(pw / w, ph / h) <= 1.031);
    }
  });
}

test('the two tablet shapes keep exactly the look they had', () => {
  for (const [w, h] of [[1024, 768], [768, 1024]]) {
    const f = stageFit(w, h);
    assert.equal(f.fill, null);
    assert.ok(Math.abs(f.s - (w > h ? 1024 / 1200 : 768 / 900)) < 1e-9);
    assert.ok(Math.abs(f.ox) < 1e-6 && Math.abs(f.oy) < 1e-6);
  }
});

test('a tall window hangs the picture under the top buttons', () => {
  const f = stageFit(600, 1400);
  assert.equal(f.oy, COMPACT_TOP);
  assert.equal(f.fill, 'y');
  const p = stageFit(390, 844);
  assert.equal(p.oy, COMPACT_TOP);
});
