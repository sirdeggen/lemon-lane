// The puzzle screen: the shared chrome (bar, sign, hint, undo, the action tile, the laid tile) around one of five materials.
import { puzzleById, chapterOf, CHAPTERS, PUZZLES } from '../puzzles.js';
import { engineFor, planFrom } from '../engines/index.js';
import { askHint, createIdle, MAX_RUNG } from '../hints.js';
import { L } from '../story.js';
import { storyTile } from '../tiles.js';
import { tileSvg } from '../art/tile.js';
import { tile, signBoard, el, place } from './kit.js';
import { topBar } from './bar.js';
import { createStage } from './stage.js';
import { counterView } from './counter.js';
import { jugView } from './jug.js';
import { boardView } from './board.js';
import { roofView } from './roof.js';
import { ledgerView } from './ledger.js';
import { counterGifts } from './gifts.js';

const KINDS = { coin: counterView, mix: jugView, tally: boardView, sky: roofView, ledger: ledgerView };
const PRIMARY = {
  coin: { label: 'Hand it over', icon: 'ok' },
  mix: { label: 'Pour', icon: 'jug' },
  tally: { label: 'Ready', icon: 'ok' },
  sky: { label: 'Ready', icon: 'ok' },
  ledger: null,
};
const NEEDS = { coin: { undo: true, tipout: true }, mix: { undo: true, tipout: true }, tally: { undo: true, tipout: true }, sky: { undo: true, tipout: false }, ledger: { undo: true, tipout: false } };

export function puzzleView(app, scene, props) {
  const puzzle = puzzleById(props.id);
  const e = engineFor(puzzle);
  const ch = chapterOf(puzzle.id);
  const chNo = ch.n;
  const { w, h } = app;
  const lay = app.layout('puzzle');
  const save = app.save;
  app.S.ambientChapter = chNo;

  // ---- run state, restored when she comes back to the same puzzle ------------------------
  const saved = !props.replay && save.inPuzzle && save.inPuzzle.id === puzzle.id ? save.inPuzzle : null;
  let st = saved ? e.sanitize(puzzle, saved.state) : null;
  const resumed = !!st && (props.resume || saved);
  if (!st) st = e.init(puzzle);
  const run = {
    puzzle, e, st, rung: resumed && saved ? saved.rung : 0, sceneIdx: 0, replay: !!save.solved[puzzle.id],
    summary: () => view?.summary?.() ?? null,
  };
  app.S.run = run;
  if (!props.replay) save.puzzle = puzzle.id;

  const stage = createStage(scene.el, { ch: chNo, w, h, kind: { tally: 'ground', sky: 'roof' }[puzzle.kind] || 'counter', layers: ['far', 'mid', 'near'] });
  scene.el.prepend(el('div', 'sky-fallback'));
  const bar = topBar(app, scene, lay, {
    lane: true,
    onLane: () => app.go('lane', { back: { screen: 'puzzle', props: { id: puzzle.id, resume: true } } }),
    ribbon: { title: CHAPTERS[chNo - 1].name, ids: CHAPTERS[chNo - 1].puzzles },
  });
  const sign = signBoard(scene.el, lay, { onRepeat: () => app.repeat(), w, h });
  app.setSign(sign);

  // the chapter sign at the top holds this chapter's tiles: pale slots, and the painted tile where she has solved one
  const paintStrip = () => bar.paintRibbon?.();
  const strip = bar.ribbon;

  const needs = NEEDS[puzzle.kind];
  const undo = tile(scene.el, { name: 'btn:undo', icon: 'undo', label: 'Undo', rect: lay.undo, repeat: true, onPress: () => {
    if (!active()) return;
    const n = e.undo(puzzle, run.st);
    if (n !== run.st) {
      app.sfx.coinBack();
      setState(n, { undone: true });
    }
  } });
  const tip = tile(scene.el, { name: 'btn:tipout', icon: 'tipout', label: 'Tip out', rect: lay.tipout, onPress: () => {
    if (!active()) return;
    view.tipOut?.();
  } });
  if (!needs.undo) undo.style.display = 'none';
  if (!needs.tipout) tip.style.display = 'none';
  const hintTile = tile(scene.el, { name: 'btn:hint', icon: 'hint', label: 'Hint', rect: lay.hint, onPress: () => hint() });
  const prim = PRIMARY[puzzle.kind];
  let primary = null;
  const rail = lay.primary.w < 100; // a phone on its side: a narrow tile in the rail, a short word
  if (prim) primary = tile(scene.el, { name: 'btn:primary', icon: prim.icon, label: rail && prim.label === 'Hand it over' ? 'Give' : lay.primary.w < 190 && prim.label === 'Hand it over' ? 'Hand over' : prim.label, aria: prim.label, rect: lay.primary, primary: true, wide: !rail, onPress: () => active() && view.primary?.() });
  const next = tile(scene.el, { name: 'btn:next', icon: 'next', label: 'Next', rect: lay.primary, primary: true, wide: !rail, onPress: () => goNext() });
  next.style.display = 'none';

  const active = () => app.S.phase === 'play' && !app.S.busy && app.inputReady;
  const idle = createIdle();
  let touched = false;
  scene.scope.on(scene.el, 'pointerdown', () => { idle.touch(); touched = true; }, { capture: true, passive: true });
  // the first time a new kind of material is on the table, a quiet cue after six still seconds: a ring on the piece to
  // move first. It changes nothing; she can ignore it.
  const firstOfKind = puzzle.kind !== 'ledger' && !props.replay && !resumed && !PUZZLES.some((p) => p.kind === puzzle.kind && save.solved[p.id]);
  if (firstOfKind) {
    scene.scope.later(() => {
      if (touched || app.S.phase !== 'play' || document.hidden) return;
      const step = planFrom(puzzle, run.st)[0];
      if (step) view.glow?.(step);
      view.catWiggle?.();
    }, 6000);
  }
  scene.scope.every(() => {
    if (app.S.phase === 'play' && !document.hidden && idle.due()) {
      hintTile.api.wiggle();
      view.catWiggle?.();
      app.sfx.purr();
    }
  }, 1000);

  // ---- the shell's api to the kind view -----------------------------------------------------
  const shell = {
    app, scene, stage, lay, run, sign, primary, hintTile, undoTile: undo, tipTile: tip, bar,
    state: () => run.st,
    active,
    setState,
    say: (x, o) => app.say(x, o),
    solved,
    /** Written the moment she presses Hand it over, before any animation, so a reload cannot lose it. */
    commitSolved: () => app.markSolved(puzzle.id),
    setPrimaryDim(dim) {
      primary?.api.setDim(dim);
    },
    scrollSky: null,
  };

  function setState(n, info = {}) {
    run.st = n;
    // playing a puzzle again from the Lane never touches the story's own place
    if (!props.replay) app.inPuzzleSave(puzzle.id, n, run.rung, run.sceneIdx);
    view.refresh?.(info);
  }

  /** Hint ladder: look here, a partial step, show me. No penalty, never recorded as a failure. */
  function hint() {
    if (!active()) return;
    app.sfx.hint();
    run.rung = Math.min(MAX_RUNG, run.rung + 1);
    const h1 = askHint(puzzle, run.st, run.rung);
    app.say({ who: 'narrator', text: h1.line });
    view.highlight?.(h1.highlight);
    // Limone looks (or hops) toward what the ring marks
    if (run.rung === 1) view.catWiggle?.();
    if (h1.glow) view.glow?.(h1.glow);
    if (h1.perform) {
      const plan = planFrom(puzzle, run.st);
      const leave = puzzle.kind === 'ledger' && plan.length <= 2;
      if (leave) view.glow?.(h1.step);
      else view.perform?.(h1.step);
    }
    if (!props.replay) app.inPuzzleSave(puzzle.id, run.st, run.rung, run.sceneIdx);
  }

  // ---- finishing --------------------------------------------------------------------------
  function solved() {
    if (app.S.phase === 'solved') return;
    app.S.phase = 'solved';
    app.markSolved(puzzle.id);
    paintStrip();
    app.say({ who: 'narrator', text: puzzle.done });
    primary && (primary.style.display = 'none');
    undo.style.display = 'none';
    tip.style.display = 'none';
    layTile();
  }

  function layTile() {
    const n = PUZZLES.findIndex((p) => p.id === puzzle.id) + 1;
    const size = Math.min(180, Math.round(Math.min(w, h) * 0.2));
    const t = el('div', 'laidtile');
    t.style.cssText = `position:absolute;left:${Math.round(w / 2 - size / 2)}px;top:${Math.round(h * 0.4 - size / 2)}px;width:${size}px;height:${size}px;z-index:20;pointer-events:none;box-shadow:5px 7px 0 rgba(58,58,140,.4);transform:scale(.4);opacity:0`;
    t.innerHTML = `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${tileSvg(storyTile(n), 64).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    const halo = el('div', 'halotile');
    halo.style.cssText = `position:absolute;left:${Math.round(w / 2 - size)}px;top:${Math.round(h * 0.4 - size)}px;width:${size * 2}px;height:${size * 2}px;border-radius:50%;background:radial-gradient(circle,rgba(251,233,138,.9),rgba(251,233,138,0) 68%);z-index:19;pointer-events:none;opacity:0`;
    scene.el.append(halo, t);
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const slot = strip?.querySelector(`[data-tile="${n}"]`)?.getBoundingClientRect();
    app.sfx.tileLaid();
    try {
      halo.animate([{ opacity: 0.9, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(1.4)' }], { duration: 700, easing: 'ease-out', fill: 'forwards' });
      t.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.5 }, { transform: 'scale(1)', opacity: 1 }], { duration: reduced ? 120 : 600, easing: 'ease-out', fill: 'forwards' });
    } catch {
      t.style.opacity = '1';
      t.style.transform = 'scale(1)';
    }
    scene.scope.later(() => {
      const target = slot || { left: w / 2, top: lay.barBottom, width: 20 };
      const dx = target.left + target.width / 2 - w / 2;
      const dy = target.top + target.width / 2 - h * 0.4;
      const sc = target.width / size;
      try {
        const a = t.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + sc) / 2})`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(${sc})` }], { duration: reduced ? 120 : 700, easing: 'ease-in-out', fill: 'forwards' });
        a.onfinish = () => {
          t.remove();
          halo.remove();
          strip?.querySelector(`[data-tile="${n}"]`)?.classList.add('settle');
        };
      } catch {
        t.remove();
        halo.remove();
      }
    }, 900);
    scene.scope.later(() => {
      next.style.display = '';
      next.api.glow();
    }, 1500);
  }

  function goNext() {
    if (!active() && app.S.phase !== 'solved') return;
    if (!app.inputReady) return;
    app.sfx.tap();
    if (props.replay) {
      app.silence();
      return app.go('lane', { back: 'title' });
    }
    const t = app.afterSolve(puzzle.id);
    app.silence();
    app.goTarget(t);
  }

  // a tall phone: the things the story left on the counter stand in a row above the pieces (a phone on its side has a place in each rail)
  if (lay.play && !lay.giftA && stage.art.s < 0.8 && ['coin', 'mix', 'ledger'].includes(puzzle.kind)) {
    const ch = save.choices;
    if ((ch.coin === 'jar' && !ch.coinMended) || (ch.fiddler === 'waited' && !ch.fiddlerPoured)) {
      const gy = lay.play.y;
      if (puzzle.kind === 'ledger') {
        // the tape needs every pixel of height, so the two stand in a column at its right
        const gx = lay.play.x + lay.play.w - 62;
        lay.giftRow = [{ x: gx, y: gy, w: 62, h: 62 }, { x: gx, y: gy + 66, w: 62, h: 62 }];
        lay.play = { ...lay.play, w: lay.play.w - 66 };
      } else {
        lay.giftRow = [{ x: lay.play.x, y: gy, w: 62, h: 62 }, { x: lay.play.x + 66, y: gy, w: 62, h: 62 }];
        lay.play = { ...lay.play, y: gy + 66, h: lay.play.h - 66 };
      }
    }
  }
  const view = KINDS[puzzle.kind](shell, props);
  if (['coin', 'mix', 'ledger'].includes(puzzle.kind)) {
    // where the glass and the jar stand so that they cover nothing: each material has a free corner of the counter
    const at = { coin: { l: [124, 694], p: [120, 862] }, mix: { l: [905, 690], p: [790, 700] }, ledger: { l: [405, 692], p: [470, 862] } }[puzzle.kind][app.o];
    counterGifts(shell, { x: at[0], y: at[1] });
  }

  // ---- entry lines ----------------------------------------------------------------------------
  if (props.intro) {
    app.say(props.intro);
  } else if (!resumed) {
    const spoken = { who: puzzle.who, text: puzzle.say };
    app.say(spoken);
    if (puzzle.rule) scene.scope.later(() => app.S.phase === 'play' && app.say({ who: 'narrator', text: puzzle.rule }), 3400);
  } else {
    app.say({ who: puzzle.who, text: puzzle.say }, { silent: true });
  }
  if (run.sceneIdx) view.refresh?.({});

  return {
    destroy() {
      view.destroy?.();
      stage.destroy();
    },
  };
}
