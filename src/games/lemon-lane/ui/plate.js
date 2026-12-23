// A story plate: one illustration per chapter with its cast, and the lines told on the sign board, one at a time.
import { createStage } from './stage.js';
import { placePerson } from './figures.js';
import { tile, signBoard, el } from './kit.js';
import { topBar } from './bar.js';
import { plateFor } from '../flow.js';
import { L, voiceOf } from '../story.js';
import * as PR from '../art/props.js';
import { LIGHTS } from '../art/palette.js';
import { PLATE_GROUND } from '../art/plates.js';
import { warmPool } from './shadows.js';

// Who stands where, as [id, state, xLandscape, xPortrait, from-line-index]. Feet are on the ground line.
const CAST_AT = {
  c1: [['rosa', 'wave', 880, 650, 0], ['audrey', 'idle', 330, 250, 0], ['mia', 'wave', 1080, 780, 6]],
  c2: [['audrey', 'counting', 360, 250, 0], ['mia', 'sip', 760, 520, 0], ['olivia', 'wave', 1000, 720, 0]],
  c3: [['audrey', 'idle', 420, 280, 0], ['luke', 'handing', 820, 560, 0], ['bella', 'wave', 1040, 740, 0]],
  c4: [['audrey', 'idle', 260, 220, 0], ['bella', 'wave', 520, 400, 1], ['daddy', 'hold', 860, 600, 0], ['tristan', 'shrug', 1070, 770, 0]],
  c5: [['rosa', 'kind-stern', 820, 600, 1], ['audrey', 'idle', 380, 270, 0], ['mommy', 'sip', 1060, 760, 3]],
  c5b: [['rosa', 'kind-stern', 820, 600, 0], ['audrey', 'thinking', 380, 270, 0]],
  end: [['rosa', 'laugh', 840, 600, 0], ['audrey', 'glad', 420, 300, 0], ['mia', 'glad', 190, 130, 0], ['tomas', 'playing', 1050, 770, 0]],
};

export function plateView(app, scene, props) {
  const { w, h } = app;
  const chapter = props.chapter;
  const lines = plateFor(chapter, app.save);
  const chNo = chapter === 'end' ? 5 : Number(chapter.slice(1, 2));
  const lay = app.layout('plate');
  const stage = createStage(scene.el, { ch: chNo, w, h, kind: `plate:${chapter}` });
  scene.el.prepend(el('div', 'sky-fallback'));
  const land = app.o === 'l';
  const k = land ? 1.42 : 1.3;
  const figs = (CAST_AT[chapter] || []).map(([id, state, xl, xp, from]) => ({ id, from, api: placePerson(stage.back, id, state, { x: land ? xl : xp, y: PLATE_GROUND[chapter][app.o], k, bust: false, light: LIGHTS[chNo - 1] }), base: state }));
  // the night plates are lit from a lamp: a warm pool on the faces and the cobbles
  if (chNo === 5) warmPool(stage.front, { cx: land ? 640 : 450, cy: land ? 470 : 760, rx: land ? 560 : 520, ry: land ? 300 : 360, alpha: 0.95 });
  // at the Lantern Supper everybody holds a glass
  const withGlass = (f) => {
    if (chapter !== 'end' || f.id === 'tomas') return;
    f.api.g.insertAdjacentHTML('beforeend', `<g transform="translate(150 176) scale(1.15)">${PR.tumbler()}</g>`);
  };
  figs.forEach(withGlass);
  const sign = signBoard(scene.el, lay, { onRepeat: () => app.repeat(), w, h });
  app.setSign(sign);
  let i = props.startAt || 0;
  let mendBtn = null;
  let notNow = null;
  let locked = false;
  let skipTile = null;

  const show = (idx) => {
    const item = lines[idx];
    if (!item) return;
    const line = L(item.id);
    figs.forEach((f) => {
      f.api.g.style.display = idx >= f.from ? '' : 'none';
      const speaking = line.who === f.id;
      const next = speaking ? (f.base === 'idle' ? 'glad' : f.base) : f.base;
      if (f.api.state !== next) {
        f.api.set(next);
        withGlass(f);
      }
    });
    app.say(line);
    // a plate which waits for a mend has no Skip: the two buttons are its way on
    if (skipTile) skipTile.style.visibility = item.button ? 'hidden' : '';
    if (item.button) {
      mendBtn?.remove();
      // above the sign, never over its words; "Not now" has the same weight and keeps the choice open
      const bx = Math.min(lay.sign.x + lay.sign.w - 210, w - 222);
      const by = lay.sign.y - 96;
      mendBtn = tile(scene.el, { name: 'btn:mend', icon: item.mend === 'fiddler' ? 'jug' : 'ok', label: L(item.button).text, rect: { x: bx, y: by, w: 210, h: lay.skip.h }, wide: true, onPress: () => mend(item, idx) });
      notNow?.remove();
      notNow = tile(scene.el, { name: 'btn:notnow', icon: 'next', label: 'Not now', rect: { x: bx - 222, y: by, w: 210, h: lay.skip.h }, wide: true, onPress: () => {
        if (!app.inputReady || locked) return;
        app.sfx.tap();
        mendBtn?.remove();
        notNow?.remove();
        mendBtn = null;
        notNow = null;
        item.mend = null; // left for later: the mend is offered again where the story offers it, not here
        item.button = null;
        advance();
      } });
    }
  };

  const mend = (item, idx) => {
    if (locked) return;
    locked = true;
    mendBtn?.remove();
    notNow?.remove();
    mendBtn = null;
    notNow = null;
    const save = app.save;
    const kind = item.mend;
    item.mend = null; // done: Skip no longer stops here
    item.button = null;
    if (kind === 'coin') {
      save.choices.coinMended = true;
      app.commit();
      app.say('c4.m2');
      scene.scope.later(() => {
        app.say('c4.m3');
        app.sfx.coinTink(5);
        locked = false;
        i = idx;
      }, 2800);
    } else {
      save.choices.fiddlerPoured = true;
      app.commit();
      app.sfx.pour(1);
      app.say('end.t2');
      scene.scope.later(() => {
        app.syncAmbience();
        locked = false;
        i = idx;
      }, 2600);
    }
  };

  const advance = () => {
    if (!app.inputReady || locked || mendBtn) return;
    app.sfx.tap();
    i += 1;
    if (i >= lines.length) return finish();
    show(i);
  };
  const finish = () => {
    app.seePlate(chapter);
    app.chapterStarted?.(chapter);
    const then = props.then;
    if (chapter === 'end') app.markEnding?.();
    app.goTarget(then || { to: 'title' });
  };

  topBar(app, scene, lay, { lane: false });
  const zone = el('div', 'tapzone', { 'data-name': 'plate:next', 'aria-label': 'Tap to go on' });
  zone.style.cssText = 'position:absolute;inset:0;z-index:0';
  scene.el.prepend(zone);
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    advance();
  });
  skipTile = tile(scene.el, { name: 'plate:skip', icon: 'skip', label: 'Skip', rect: lay.skip, aria: 'Skip the story', onPress: () => {
    if (!app.inputReady || locked) return;
    app.sfx.tap();
    app.silence();
    // skipping never skips a mend: the stray coin and the thirsty fiddler are still hers to put right
    const pending = lines.findIndex((l, k) => k >= i && l.mend);
    if (pending >= 0 && !mendBtn) {
      i = pending;
      show(i);
      return;
    }
    if (pending >= 0) return;
    finish();
  } });
  show(0);
  return {
    destroy() {
      stage.destroy();
    },
    next: advance,
  };
}
