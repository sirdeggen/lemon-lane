import test from 'node:test';
import assert from 'node:assert/strict';

// Every screen is a module that only touches the page when it is called. Importing them all finds a typo or a
// duplicate name at test time instead of on a child's iPad.
test('the game and every screen module load', async () => {
  for (const f of ['app', 'test-hook', 'ui/title', 'ui/plate', 'ui/puzzle', 'ui/counter', 'ui/jug', 'ui/board', 'ui/roof', 'ui/ledger', 'ui/choice', 'ui/lane', 'ui/confirm', 'ui/chooser', 'ui/grownups', 'ui/studio', 'ui/lab', 'ui/workshop', 'ui/fan', 'ui/figures', 'ui/drag', 'ui/kit', 'ui/stage', 'ui/wipe', 'ui/bar', 'meta']) {
    const m = await import(`../src/games/lemon-lane/${f}.js`);
    assert.ok(Object.keys(m).length > 0, f);
  }
});

test('the hub tile is named and drawn', async () => {
  const { meta } = await import('../src/games/lemon-lane/meta.js');
  assert.equal(meta.id, 'lemon-lane');
  assert.equal(meta.name, 'Lemon Lane');
  assert.match(meta.icon, /viewBox="0 0 160 150"/);
  assert.ok(!/E6D5B8|5E4632/i.test(meta.icon), 'not the old walnut and ochre');
});
