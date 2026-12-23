// The gate's play script: plays the first puzzles with real pointer input (drag and tap-tap), reloads in the
// middle of one, and starts a new game. Exports play({ page, shot, reload, assert, tap, drag, viewport, browser }).
// It never taps Home and never waits for speech.

const ready = (page) => page.waitForFunction(() => window.__sparkleTest?.state().inputReady, null, { timeout: 20000 });
const state = (page) => page.evaluate(() => window.__sparkleTest.state());
const targets = (page) => page.evaluate(() => window.__sparkleTest.targets());
const waitScreen = (page, screen) => page.waitForFunction((s) => window.__sparkleTest?.state().screen === s && window.__sparkleTest.state().inputReady, screen, { timeout: 20000 });
const settle = (page, ms = 120) => page.waitForTimeout(ms);

export async function play({ page, shot, reload, assert, tap, drag }) {
  const press = async (name) => {
    await ready(page);
    const t = await targets(page);
    assert(t[name], `no target ${name}`);
    await tap(t[name].x, t[name].y);
  };

  // ---- title -> story ---------------------------------------------------------------------
  await waitScreen(page, 'title');
  let s = await state(page);
  assert(!s.hasSave, 'a fresh game must have no save');
  assert((await targets(page))['btn:begin'], 'Begin must be on the title');
  await press('btn:begin');
  await waitScreen(page, 'plate');
  await press('plate:skip');
  await page.waitForFunction(() => window.__sparkleTest.state().screen === 'puzzle' && window.__sparkleTest.state().inputReady, null, { timeout: 20000 });
  s = await state(page);
  assert(s.puzzleId === 'p01', `expected p01, got ${s.puzzleId}`);
  await shot('p01-start');

  // ---- play one coin puzzle: drag, then tap-tap, then hand it over -----------------------------
  const nextCoin = async (preferValue) => {
    const sol = await page.evaluate(() => window.__sparkleTest.solution());
    const step = sol.find((x) => x.do === 'place');
    return step ? step.coin : preferValue;
  };
  const place = async (via) => {
    await ready(page);
    const coinValue = await nextCoin(1);
    const t = await targets(page);
    const name = Object.keys(t).find((k) => k.startsWith(`coin:${coinValue}:`));
    assert(name, `no coin ${coinValue} to place`);
    const dish = t.dish;
    assert(dish, 'no dish');
    if (via === 'drag') await drag(t[name].x, t[name].y, dish.x, dish.y);
    else {
      await tap(t[name].x, t[name].y);
      await settle(page, 80);
      await tap(dish.x, dish.y);
    }
    await settle(page, 380);
  };
  const solvePuzzle = async (viaFirst = 'drag') => {
    let first = true;
    for (let i = 0; i < 12; i += 1) {
      const st = await state(page);
      if (st.engine.level) break;
      await place(first ? viaFirst : i % 2 ? 'tap' : 'drag');
      first = false;
    }
    const st = await state(page);
    assert(st.engine.level, 'the scale should be level');
  };

  await solvePuzzle('drag');
  await shot('p01-level');
  await press('btn:primary');
  await page.waitForFunction(() => window.__sparkleTest.state().phase === 'solved', null, { timeout: 15000 });
  await page.waitForFunction(() => window.__sparkleTest.targets()['btn:next'], null, { timeout: 15000 });
  await shot('p01-solved');
  await settle(page, 300);
  await press('btn:next');
  await page.waitForFunction(() => window.__sparkleTest.state().puzzleId === 'p02' && window.__sparkleTest.state().inputReady, null, { timeout: 20000 });

  // ---- p02: one coin by drag, reload, Continue restores the pieces ------------------------------
  await place('drag');
  s = await state(page);
  assert(s.engine.dish.length === 1, `one coin in the dish, got ${s.engine.dish.length}`);
  await reload();
  await waitScreen(page, 'title');
  s = await state(page);
  assert(s.hasSave, 'a save must exist after play');
  await press('btn:continue');
  await page.waitForFunction(() => window.__sparkleTest.state().screen === 'puzzle' && window.__sparkleTest.state().inputReady, null, { timeout: 20000 });
  s = await state(page);
  assert(s.puzzleId === 'p02', `Continue should return to p02, got ${s.puzzleId}`);
  assert(s.engine.dish.length === 1, `the coin must still be in the dish after Continue, got ${s.engine.dish.length}`);
  await shot('p02-continued');
  await solvePuzzle('tap');
  await press('btn:primary');
  await page.waitForFunction(() => window.__sparkleTest.targets()['btn:next'], null, { timeout: 15000 });
  s = await state(page);
  assert(s.solvedCount === 2, `two solved, got ${s.solvedCount}`);
  const solved = s.solvedCount;

  // ---- reload, New game asks once and clears the story -------------------------------------------
  await reload();
  await waitScreen(page, 'title');
  const t = await targets(page);
  assert(t['btn:continue'] && t['btn:new'], 'Continue and New game on the title');

  // ---- free play: the chooser, the Stand Lab (both tabs) and the Tile Studio all open with their pieces, and Back returns ---
  const piece = (name) => page.waitForFunction((n) => !!window.__sparkleTest.targets()[n], name, { timeout: 15000 });
  await press('btn:free');
  await waitScreen(page, 'chooser');
  {
    // the two doors of free play are pictures standing on the lane: both whole on the screen, apart, and big enough to tap
    await piece('btn:studio');
    const c = await targets(page);
    const { innerWidth: vw, innerHeight: vh } = await page.evaluate(() => ({ innerWidth, innerHeight }));
    for (const n of ['btn:studio', 'btn:lab']) {
      const r = c[n];
      assert(r.w >= 120 && r.h >= 120, `${n} is too small: ${r.w}x${r.h}`);
      assert(r.x - r.w / 2 >= -1 && r.x + r.w / 2 <= vw + 1 && r.y - r.h / 2 >= -1 && r.y + r.h / 2 <= vh + 1, `${n} leaves the screen`);
    }
    const apart = Math.abs(c['btn:studio'].x - c['btn:lab'].x) >= (c['btn:studio'].w + c['btn:lab'].w) / 2 || Math.abs(c['btn:studio'].y - c['btn:lab'].y) >= (c['btn:studio'].h + c['btn:lab'].h) / 2;
    assert(apart, 'the two doors of free play overlap');
    await shot('chooser');
  }
  await press('btn:lab');
  await waitScreen(page, 'lab');
  await piece('tab:jug');
  await press('tab:jug');
  await piece('ing:lemon');
  await press('tab:scale');
  await piece('cabinet');
  await shot('lab');
  await press('btn:back');
  await waitScreen(page, 'chooser');
  await press('btn:studio');
  await waitScreen(page, 'studio');
  await piece('board');
  await shot('studio');
  await press('btn:back');
  await waitScreen(page, 'chooser');
  await press('btn:back');
  await waitScreen(page, 'title');
  await press('btn:new');
  await waitScreen(page, 'confirm');
  await shot('confirm');
  // impatient taps cannot erase the lane: Start again needs a moment's wait and a held press, and Keep my lane is the primary
  const tc = await targets(page);
  assert(tc['btn:confirm-no'] && tc['btn:confirm-yes'], 'both confirm tiles');
  await tap(tc['btn:confirm-yes'].x, tc['btn:confirm-yes'].y);
  await settle(page, 400);
  assert((await state(page)).solvedCount === solved, 'a tap on Start again must not erase the story');
  await page.waitForTimeout(2200);
  await ready(page);
  await page.mouse.move(tc['btn:confirm-yes'].x, tc['btn:confirm-yes'].y);
  await page.mouse.down();
  await page.waitForTimeout(950);
  await page.mouse.up();
  await waitScreen(page, 'title');
  s = await state(page);
  assert(s.solvedCount === 0 && s.chapter === 'c1', 'New game clears the story');
  return { solved, continued: true, reset: true };
}
