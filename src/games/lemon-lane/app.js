// The screen state machine: title, plate, puzzle, choice, rest, lane, studio, lab, grown-ups, confirm, chooser.
// It owns the save, the voice, the sound and every timer (all released in destroy()).
import { hushPointers } from '../../press.js';
import { loop } from '../../kit/motion.js';
import { createSpeech } from './speech.js';
import { createSfx, createBed, createTune, createPluck } from './sound.js';
import { createSaver, loadSave, parseSave, hasProgress, resetStory, derived, SAVE_KEY } from './save.js';
import { sceneLayout } from './layout.js';
import { PUZZLES, CHAPTERS, puzzleById, chapterOf, chapterIndex } from './puzzles.js';
import { L, voiceOf, SPEAKER_NAME } from './story.js';
import { CAST } from '../../cast.js';
import { engineFor } from './engines/index.js';
import { afterPuzzle, continueTarget, nextChapter, restOffersPause, plateFor, firstOpen, chapterEntry } from './flow.js';
import { createWipe } from './ui/wipe.js';
import { el } from './ui/kit.js';
import { paperGrain } from './ui/stage.js';
import { installTestHook } from './test-hook.js';
import { titleView } from './ui/title.js';
import { plateView } from './ui/plate.js';
import { puzzleView } from './ui/puzzle.js';
import { choiceView } from './ui/choice.js';
import { laneView } from './ui/lane.js';
import { confirmView } from './ui/confirm.js';
import { chooserView } from './ui/chooser.js';
import { grownupsView } from './ui/grownups.js';
import { studioView } from './ui/studio.js';
import { labView } from './ui/lab.js';

const HUSH_MS = 500;
const WIPE_MS = 620;

function safeStore() {
  try {
    const s = globalThis.localStorage;
    // touching the object can throw in some private modes
    void s;
    return s;
  } catch {
    return null;
  }
}

export function makeScope() {
  const timers = new Set();
  const intervals = new Set();
  const offs = [];
  let dead = false;
  return {
    later(fn, ms) {
      if (dead) return 0;
      const id = setTimeout(() => {
        timers.delete(id);
        if (!dead) fn();
      }, ms);
      timers.add(id);
      return id;
    },
    every(fn, ms) {
      const id = setInterval(() => !dead && fn(), ms);
      intervals.add(id);
      return id;
    },
    clear(id) {
      clearTimeout(id);
      clearInterval(id);
      timers.delete(id);
      intervals.delete(id);
    },
    on(target, type, fn, opt) {
      target.addEventListener(type, fn, opt);
      offs.push(() => target.removeEventListener(type, fn, opt));
    },
    loop(fn) {
      const stop = loop(fn);
      offs.push(stop);
      return stop;
    },
    get dead() {
      return dead;
    },
    destroy() {
      dead = true;
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
      offs.forEach((f) => f());
      timers.clear();
      intervals.clear();
      offs.length = 0;
    },
  };
}

export function createApp(root, api) {
  const audio = api.audio || null;
  const store = safeStore();
  let save = loadSave(store);
  const saver = createSaver(store);
  const speech = createSpeech(audio);
  const on = () => save.settings.sound;
  const sfx = createSfx(audio, on);
  const bed = createBed(audio, on);
  const tune = createTune(audio, on, () => (talking ? 0.4 : 1));
  const pluck = createPluck(audio, on);
  let talking = false;

  const host = el('div', 'll');
  const sceneHost = el('div', 'scene-host');
  sceneHost.style.cssText = 'position:absolute;inset:0';
  host.append(sceneHost);
  const grain = el('div', 'grain');
  const gu = paperGrain();
  if (gu) grain.style.backgroundImage = `url(${gu})`;
  host.append(grain);
  const wipe = createWipe(host);
  root.replaceChildren(host);

  // ---- measurement --------------------------------------------------------------------
  const probe = el('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  host.append(probe);
  const measure = () => {
    const r = host.getBoundingClientRect();
    const w = Math.round(r.width || window.innerWidth);
    const h = Math.round(r.height || window.innerHeight);
    const cs = getComputedStyle(probe);
    const ins = { top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0 };
    return { w, h, ins };
  };
  let vp = measure();

  // ---- state --------------------------------------------------------------------------
  const S = {
    screen: 'none',
    phase: 'play',
    props: null,
    view: null,
    scene: null,
    readyAt: 0,
    busy: false,
    line: { id: null, who: 'narrator', text: '' },
    sitting: { chapters: new Set(), pauseOffered: false },
    run: null,
    dead: false,
  };

  const now = () => performance.now();
  const app = {
    host, sfx, speech, bed, tune, pluck, S, api,
    get save() { return save; },
    set save(v) { save = v; },
    get w() { return vp.w; },
    get h() { return vp.h; },
    get ins() { return vp.ins; },
    get o() { return vp.h > vp.w ? 'p' : 'l'; },
    layout: (kind) => sceneLayout(kind, vp.w, vp.h, vp.ins),
    get inputReady() { return !S.busy && now() >= S.readyAt; },
    saver,
    chapterNo() {
      const c = save.chapter === 'done' ? 'c5' : save.chapter;
      return CHAPTERS.findIndex((x) => x.id === c) + 1 || 1;
    },
  };

  /** Write the save at once. Called after every meaningful action. */
  app.commit = () => saver.now(save);
  app.commitLater = () => saver.later(save);

  // ---- lines, sign and voice -----------------------------------------------------------
  let signTarget = null;
  app.setSign = (sign) => {
    signTarget = sign;
    if (sign && S.line.text) sign.set(S.line.text, plateName(S.line.who));
  };
  const plateName = (who) => (who && who !== 'narrator' ? SPEAKER_NAME[who] || CAST[who]?.name || null : null);

  /**
   * Show a line on the sign and speak it. `what` is a story line id, or { who, text }.
   * The line is spoken only in a tap-triggered flow; speak() never rejects and never blocks the game.
   */
  app.say = (what, { silent = false } = {}) => {
    const line = typeof what === 'string' ? L(what) : { id: what.id || null, who: what.who || 'narrator', text: what.text };
    S.line = line;
    signTarget?.set(line.text, plateName(line.who));
    if (!silent && save.settings.voice) {
      talking = true;
      speech.speak(line.text, voiceOf(line.who));
      setTimeout(() => { talking = false; }, Math.min(6000, 700 + line.text.length * 70));
    }
    return line;
  };
  app.repeat = () => {
    if (S.line.text && save.settings.voice) speech.speak(S.line.text, voiceOf(S.line.who));
  };
  app.silence = () => speech.cancel();

  // ---- settings -----------------------------------------------------------------------
  app.setSetting = (key, value) => {
    save.settings[key] = !!value;
    if (key === 'voice' && !value) speech.cancel();
    if (key === 'sound') {
      if (value) syncAmbience();
      else {
        bed.stop();
        tune.stop();
        pluck.stop();
      }
    }
    app.commit();
  };

  function syncAmbience() {
    if (!save.settings.sound || document.hidden) return;
    const n = app.chapterNo();
    bed.setChapter(S.screen === 'title' ? 1 : S.ambientChapter || n);
    bed.run();
    if (S.screen === 'title') pluck.start();
    else pluck.stop();
    const tomas = derived(save).tomasPlays;
    const ending = S.screen === 'plate' && S.props?.chapter === 'end';
    if (tomas && (S.screen === 'lane' || S.screen === 'rest' || ending)) tune.start();
    else tune.stop();
  }
  app.syncAmbience = syncAmbience;

  // ---- navigation ---------------------------------------------------------------------
  const VIEWS = {
    title: titleView, plate: plateView, puzzle: puzzleView, choice: choiceView, rest: laneView, lane: laneView,
    confirm: confirmView, chooser: chooserView, grownups: grownupsView, studio: studioView, lab: labView,
  };

  function build(screen, props) {
    S.view?.destroy?.();
    S.scene?.scope.destroy();
    sceneHost.replaceChildren();
    const scene = el('div', 'scene', { 'data-screen': screen });
    sceneHost.append(scene);
    const scope = makeScope();
    S.scene = { el: scene, scope };
    S.screen = screen;
    S.props = props;
    S.phase = 'play';
    signTarget = null;
    S.line = { id: null, who: 'narrator', text: '' };
    const factory = VIEWS[screen];
    S.view = factory(app, { el: scene, scope }, props || {});
    hushPointers(HUSH_MS);
    syncAmbience();
  }

  /** Go to a screen. `wipe: false` swaps at once (first screen, resizing). */
  app.go = async (screen, props = {}, { wipe: doWipe = true } = {}) => {
    if (S.dead) return;
    S.busy = true;
    S.readyAt = Infinity;
    host.classList.add('blocked');
    try {
      if (doWipe) await wipe.cover(app.o === 'p');
      if (S.dead) return;
      vp = measure();
      try {
        build(screen, props);
      } catch (e) {
        // a screen that cannot be built must never leave a child stuck: fall back to the title
        console.error(e);
        if (screen !== 'title') build('title', {});
      } finally {
        // whatever happens while a screen is built, the wipe goes away and the child is never left under it
        if (doWipe) await wipe.reveal(app.o === 'p');
      }
    } finally {
      S.busy = false;
      S.readyAt = now() + HUSH_MS + 250;
      host.classList.remove('blocked');
    }
  };

  /** Go back to where a screen was opened from: the title, or a { screen, props } pair. */
  app.goBack = (back) => (back && typeof back === 'object' ? app.go(back.screen, back.props) : app.go('title'));

  app.rerender = () => {
    if (S.busy || S.screen === 'none') return;
    vp = measure();
    const keep = S.props;
    build(S.screen, { ...keep, resume: true });
    S.readyAt = now() + 300;
  };

  // ---- the story's moves -------------------------------------------------------------
  app.start = (continued) => {
    if (continued) return app.goTarget(continueTarget(save));
    return app.goTarget(app.entry('c1'));
  };

  app.goTarget = (t) => {
    switch (t.to) {
      case 'plate': return app.go('plate', { chapter: t.chapter, then: t.then });
      case 'puzzle': return app.go('puzzle', { id: t.id, resume: !!t.resume, intro: t.line || null });
      case 'beat': return app.go('choice', { beat: t.beat, then: t.then });
      case 'rest': return app.go('rest', { chapter: t.chapter, done: !!t.done });
      case 'lane': return app.go('lane', { back: 'title' });
      case 'ending': return app.go('plate', { chapter: 'end', then: { to: 'rest', chapter: 'c5', done: true } });
      default: return app.go('title');
    }
  };

  /** A plate has been seen. */
  app.seePlate = (id) => {
    if (!save.seenPlates.includes(id)) save.seenPlates.push(id);
    if (id === 'c1' && save.legacy && !save.legacy.shown) save.legacy.shown = true;
    app.commit();
  };

  /** Puzzle solved: mark it, move the chapter marker, write at once (before any animation). */
  app.markSolved = (id) => {
    const wasDone = !!save.solved[id];
    save.solved[id] = 1;
    const ch = chapterOf(id);
    const idx = chapterIndex(ch.id);
    const cur = save.chapter === 'done' ? 4 : CHAPTERS.findIndex((c) => c.id === save.chapter);
    if (idx > cur) save.chapter = ch.id;
    save.inPuzzle = null;
    const nxt = PUZZLES.find((p) => !save.solved[p.id]);
    if (nxt) save.puzzle = nxt.id;
    app.commit();
    return !wasDone;
  };

  app.entry = (chapterId) => chapterEntry(chapterId, save.solved);
  app.afterSolve = (id) => afterPuzzle(save, id);
  app.markEnding = () => {
    save.chapter = 'done';
    app.commit();
  };

  app.chapterEnded = (chId) => {
    S.sitting.chapters.add(chId);
  };
  app.pauseDue = () => {
    if (restOffersPause(S.sitting.chapters.size, S.sitting.pauseOffered)) {
      S.sitting.pauseOffered = true;
      return true;
    }
    return false;
  };

  app.newGame = () => {
    save = resetStory(save);
    S.run = null;
    S.sitting = { chapters: new Set(), pauseOffered: false };
    app.commit();
  };

  app.inPuzzleSave = (id, state, rung, scene = 0) => {
    const p = puzzleById(id);
    save.inPuzzle = { id, state: engineFor(p).serialize(state), rung, scene };
    app.commit();
  };

  // ---- page visibility ------------------------------------------------------------------
  const onVisibility = () => {
    if (document.hidden) {
      saver.flush();
      app.commit();
      bed.stop();
      tune.stop();
      pluck.stop();
      host.classList.add('paused');
    } else {
      host.classList.remove('paused');
      syncAmbience();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  const onHide = () => {
    saver.flush();
    app.commit();
  };
  window.addEventListener('pagehide', onHide);
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const m = measure();
      if (m.w !== vp.w || m.h !== vp.h) app.rerender();
    }, 150);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  const unlock = () => {
    api.audio?.unlockFromGesture?.();
    syncAmbience();
  };
  host.addEventListener('pointerdown', unlock, { capture: true, passive: true });

  app.hasProgress = () => hasProgress(save);

  app.destroy = () => {
    S.dead = true;
    S.view?.destroy?.();
    S.scene?.scope.destroy();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onHide);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    clearTimeout(resizeTimer);
    bed.stop();
    tune.stop();
    pluck.stop();
    speech.destroy();
    saver.flush();
    host.remove();
    delete window.__sparkleTest;
  };

  installTestHook(app, { PUZZLES, engineFor, puzzleById, derived });
  const dev = import.meta.env.DEV ? api.dev : null;
  if (dev) devJump(app, dev);
  else app.go('title', {}, { wipe: false });
  return app;
}

/** Dev shortcuts (?lemon=c3, p11, rest, lane, studio, lab, end, grownups, fiddler, coin, price, confirm). Production ignores them. */
function devJump(app, name) {
  const save = app.save;
  const solveBefore = (id) => {
    for (const p of PUZZLES) {
      if (p.id === id) break;
      save.solved[p.id] = 1;
    }
  };
  const chOf = (id) => chapterOf(id).id;
  if (/^c[1-5]$/.test(name)) {
    solveBefore(CHAPTERS.find((c) => c.id === name).puzzles[0]);
    save.chapter = name;
    app.go('plate', { chapter: name, then: { to: 'puzzle', id: CHAPTERS.find((c) => c.id === name).puzzles[0] } }, { wipe: false });
  } else if (/^p\d\d$/.test(name)) {
    solveBefore(name);
    save.chapter = chOf(name);
    for (const c of CHAPTERS) if (CHAPTERS.indexOf(c) <= CHAPTERS.findIndex((x) => x.id === save.chapter)) save.seenPlates.push(c.id);
    app.go('puzzle', { id: name }, { wipe: false });
  } else if (name === 'rest' || /^rest-c[1-5]$/.test(name)) {
    const ch = name === 'rest' ? 'c1' : name.slice(5);
    const idx = CHAPTERS.findIndex((c) => c.id === ch);
    for (const c of CHAPTERS.slice(0, idx + 1)) for (const id of c.puzzles) save.solved[id] = 1;
    save.chapter = ch;
    save.choices.fiddler = save.choices.fiddler || 'gave';
    app.go('rest', { chapter: ch, done: ch === 'c5' }, { wipe: false });
  } else if (name === 'lane') {
    for (const p of PUZZLES.slice(0, 11)) save.solved[p.id] = 1;
    save.chapter = 'c3';
    save.choices.fiddler = 'gave';
    app.go('lane', { back: 'title' }, { wipe: false });
  } else if (['studio', 'lab', 'grownups', 'confirm', 'chooser'].includes(name)) {
    app.go(name, name === 'confirm' ? { kind: 'newgame' } : { back: 'title' }, { wipe: false });
  } else if (name === 'end') {
    for (const p of PUZZLES) save.solved[p.id] = 1;
    save.chapter = 'c5';
    app.go('plate', { chapter: 'end', then: { to: 'rest', chapter: 'c5', done: true } }, { wipe: false });
  } else if (['fiddler', 'coin', 'price'].includes(name)) {
    app.go('choice', { beat: name, then: { to: 'title' } }, { wipe: false });
  } else app.go('title', {}, { wipe: false });
}
