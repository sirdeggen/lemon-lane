// The Lane: what she has built, in the light of the furthest chapter she has reached. It is also the resting scene
// at the end of every chapter. Visit it from the title or from any puzzle; tap anything to hear what it is.
import { createStage, svgEl } from './stage.js';
import { placePerson, placeCat } from './figures.js';
import { tile, signBoard, el, place } from './kit.js';
import { topBar } from './bar.js';
import { LANE, sigOf } from '../art/lane.js';
import { derived } from '../save.js';
import { PUZZLES, CHAPTERS, puzzleById } from '../puzzles.js';
import { storyTile } from '../tiles.js';
import { tileGroup } from '../art/tile.js';
import { P, LIGHTS } from '../art/palette.js';
import { L } from '../story.js';
import { CAST } from '../../../cast.js';
import { nextChapter } from '../flow.js';
import { signMarkup } from './title.js';
import { bindPress } from '../../../press.js';
import { mendCoin } from './mend.js';

// who stands in front at the resting scene of each chapter: the ones who built what is new
const REST_FOCUS = { c1: ['luke'], c2: ['mia', 'olivia'], c3: ['daddy'], c4: ['luke', 'tristan'], c5: ['rosa', 'tomas'] };

const NAMES = { rosa: 'Rosa', tomas: 'Tomas', ...Object.fromEntries(Object.entries(CAST).map(([k, v]) => [k, v.name])) };

/** Corner points of pavement tile n (1 to 18) in art units, for the projected 3 by 6 grid. */
export function tileQuad(o, n) {
  const A = LANE[o].tiles;
  const r = Math.floor((n - 1) / 6);
  const c = (n - 1) % 6;
  const ease = (t) => t ** 1.18;
  const at = (rowT, colT) => {
    const t = ease(rowT);
    const y = A.far[0][1] + (A.near[0][1] - A.far[0][1]) * t;
    const xl = A.far[0][0] + (A.near[0][0] - A.far[0][0]) * t;
    const xr = A.far[1][0] + (A.near[1][0] - A.far[1][0]) * t;
    return [xl + (xr - xl) * colT, y];
  };
  return { tl: at(r / 3, c / 6), tr: at(r / 3, (c + 1) / 6), bl: at((r + 1) / 3, c / 6), br: at((r + 1) / 3, (c + 1) / 6) };
}

export const quadMatrix = (q, size = 64) => `matrix(${((q.tr[0] - q.tl[0]) / size).toFixed(4)} ${((q.tr[1] - q.tl[1]) / size).toFixed(4)} ${((q.bl[0] - q.tl[0]) / size).toFixed(4)} ${((q.bl[1] - q.tl[1]) / size).toFixed(4)} ${q.tl[0].toFixed(1)} ${q.tl[1].toFixed(1)})`;

export function laneView(app, scene, props) {
  const { w, h } = app;
  const rest = !!props.chapter;
  const save = app.save;
  const d = derived(save);
  const reachedNo = Math.max(1, Math.min(5, app.chapterNo()));
  const restNo = rest && props.chapter ? Number(props.chapter.slice(1)) : null;
  const lights = Array.from({ length: save.chapter === 'done' ? 5 : Math.max(reachedNo, restNo || 1) }, (_, i) => i + 1);
  let light = props.light || lights[lights.length - 1];
  const lay = app.layout(rest ? 'rest' : 'lane');
  const land = app.o === 'l';
  const A = LANE[app.o];
  // where the neighbors stand: in two calm rows around the pavement at rest, round it on the lane, never on top of it
  const restAt = {};
  {
    const focus = rest ? REST_FOCUS[props.chapter] || [] : [];
    const seated = !rest && d.bench ? ['mia', 'olivia'] : [];
    const everyone = [...d.cast, ...(save.chapter === 'done' ? ['rosa'] : [])];
    const order = [...focus, ...everyone.filter((id) => !focus.includes(id))].filter((id, i, a) => a.indexOf(id) === i && id !== 'audrey' && !seated.includes(id));
    const slots = rest ? A.rest.slots : A.lane;
    order.slice(0, rest ? 5 : slots.length).forEach((id, i) => {
      restAt[id] = slots[i];
    });
  }
  const skyEl = el('div', 'sky-fallback');
  scene.el.prepend(skyEl);
  let pic = null;
  const sign = signBoard(scene.el, lay, { onRepeat: () => app.repeat(), w, h });
  app.setSign(sign);
  app.S.ambientChapter = light;

  // ---- the picture, built per light so it can crossfade --------------------------------------------------
  function paint(chNo, fadeIn = false) {
    const holder = el('div', 'lanepic');
    holder.style.cssText = 'position:absolute;inset:0';
    skyEl.after(holder);
    const stage = createStage(holder, { ch: chNo, w, h, kind: sigOf(d), layers: ['far', 'mid', 'near'] });
    const front = stage.front;
    const ns = (n, a = {}, p = front) => svgEl(n, a, p);
    // pavement tiles she has laid, then her own ring
    const tiles = ns('g', { class: 'pavement' });
    for (const n of d.tiles) {
      const q = tileQuad(app.o, n);
      const g = ns('g', { transform: quadMatrix(q), role: 'button', tabindex: 0, 'aria-label': `Tile ${n}: ${puzzleById(PUZZLES[n - 1].id).title}`, 'data-name': `tile:${n}` }, tiles);
      g.innerHTML = tileGroup(storyTile(n), 64, { seed: n });
      const hit = ns('rect', { x: -8, y: -8, width: 80, height: 80, fill: 'transparent', 'pointer-events': 'all' }, g);
      void hit;
      bindPress(g, () => tapTile(n));
    }
    // her own tiles in a ring around the fountain base
    const ring = save.free.ring;
    ring.forEach((id, i) => {
      const t = save.free.tiles.find((x) => x.id === id);
      if (!t) return;
      const [rx, ry] = A.ring[i];
      const g = ns('g', { transform: `translate(${rx - 22} ${ry - 12}) scale(.62 .36)`, role: 'img', 'aria-label': `Her tile: ${t.name}` }, front);
      g.innerHTML = tileGroup(t.cells, 64, { seed: 50 + i });
    });
    // lantern glow and falling petals are drawn by the picture itself; here are the living things
    const people = ns('g', { class: 'people' });
    const cast = ['audrey', ...d.cast.filter((c) => c !== 'tomas'), ...(save.chapter === 'done' ? ['rosa'] : [])].filter((id) => !rest || id === 'audrey' || restAt[id]);
    const benchSeated = new Set(d.bench && !rest ? ['mia', 'olivia'] : []);
    const figs = {};
    cast.forEach((id) => {
      // resting scene: Audrey large in front of her stand, and the neighbors in two calm rows, the ones who just built something first
      const spec = (rest && id === 'audrey' ? A.rest.audrey : restAt[id] && [...restAt[id], 'full']) || A.people[id];
      if (!spec) return;
      const [x, y, k, mode] = spec;
      const bust = mode === 'bust';
      const POSE = { audrey: 'idle', rosa: 'laugh', luke: 'handing', tristan: 'shrug', bella: 'wave', daddy: 'hold', mommy: 'sip', hugh: 'thinking', mia: 'sip', olivia: 'sip' };
      const state = benchSeated.has(id) ? 'sip' : POSE[id] || 'idle';
      const f = placePerson(people, id, state, { x, y, k, bust, light: LIGHTS[chNo - 1] });
      f.g.setAttribute('role', 'button');
      f.g.setAttribute('tabindex', '0');
      f.g.setAttribute('aria-label', NAMES[id] || id);
      f.g.setAttribute('data-name', `person:${id}`);
      f.g.style.pointerEvents = 'all';
      const hw = Math.max(art(stage).px(70), 96) / 2;
      const hit = ns('rect', { x: -100, y: bust ? 20 : 20, width: 200, height: bust ? 240 : 340, fill: 'transparent', 'pointer-events': 'all' }, f.g);
      void hw;
      void hit;
      bindPress(f.g, () => tapPerson(id, f));
      figs[id] = f;
    });
    if ((d.tomasPlays || d.tomasWaits) && (!rest || restAt.tomas)) {
      const spec = restAt.tomas ? [...restAt.tomas, 'full'] : A.people.tomas;
      const f = placePerson(people, 'tomas', d.tomasPlays ? 'playing' : 'waiting', { x: spec[0], y: spec[1], k: spec[2], bust: false, light: LIGHTS[chNo - 1] });
      f.g.setAttribute('role', 'button');
      f.g.setAttribute('tabindex', '0');
      f.g.setAttribute('aria-label', 'Tomas');
      f.g.setAttribute('data-name', 'person:tomas');
      f.g.style.pointerEvents = 'all';
      ns('rect', { x: -100, y: 20, width: 200, height: 340, fill: 'transparent', 'pointer-events': 'all' }, f.g);
      bindPress(f.g, () => {
        if (d.tomasWaits) {
          save.choices.fiddlerPoured = true;
          app.commit();
          app.say('c2.f.later.1');
          scene.scope.later(() => {
            app.say('c2.f.later.2');
            app.rerender();
          }, 2400);
        } else app.say({ who: 'narrator', text: 'Tomas' });
      });
      figs.tomas = f;
    }
    const cat = placeCat(front, 'sleep', { x: A.cat[0], y: A.cat[1] - 56, k: 0.62 });
    cat.g.setAttribute('role', 'button');
    cat.g.setAttribute('tabindex', '0');
    cat.g.setAttribute('aria-label', 'Limone');
    cat.g.style.pointerEvents = 'all';
    ns('rect', { x: -20, y: -20, width: 220, height: 160, fill: 'transparent', 'pointer-events': 'all' }, cat.g);
    bindPress(cat.g, () => {
      app.say('lane.cat');
      app.sfx.purr();
    });
    // the sign over the stand
    const sx = A.sign[0];
    const sg = ns('g', { transform: `translate(${sx} ${A.sign[1]}) scale(.5)`, role: 'button', tabindex: 0, 'aria-label': 'Lemon Lane sign', 'data-name': 'lane:sign' });
    sg.innerHTML = `<g class="titleswing" style="transform-origin:270px 0;transform-box:view-box;animation:signsway 6s ease-in-out infinite">${signMarkup(540, 170)}</g>${d.sign2 ? `<g transform="translate(70 214)"><rect width="400" height="64" rx="10" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="6"/><text x="200" y="45" text-anchor="middle" font-family="Pacifico, cursive" font-size="40" fill="${P.cobaltDeep}">Rosa and Audrey</text></g>` : ''}`;
    bindPress(sg, () => app.say('lane.sign'));
    // things to tap: awning, tree, vine, bench, fountain, lanterns
    const hot = [];
    if (d.awning) hot.push(['awning', A.stand.x + A.stand.w / 2, (land ? 470 : 600) + 40, 360, 80, 'lane.awning']);
    hot.push(['tree', A.tree[0], A.tree[1] - 90, 130, 190, 'lane.empty']);
    if (d.bougainvillea) hot.push(['vine', land ? 170 : 130, land ? 250 : 340, 300, 240, 'lane.arch']);
    if (d.bench) hot.push(['bench', A.bench[0], A.bench[1] - 20, 230, 90, 'lane.bench']);
    if (d.fountain) hot.push(['fountain', A.fountain[0], A.fountain[1] - 40, 230, 130, 'lane.fountain']);
    if (d.lanterns) hot.push(['lanterns', land ? 600 : 450, land ? 130 : 180, 700, 90, 'lane.lanterns']);
    for (const [name, x, y, ww, hh, line] of hot) {
      const r = ns('rect', { x: x - ww / 2, y: y - hh / 2, width: ww, height: hh, fill: 'transparent', 'pointer-events': 'all', role: 'button', tabindex: 0, 'aria-label': name, 'data-name': `lane:${name}` });
      if (name === 'tree') {
        bindPress(r, () => app.say(d.solvedCount ? { who: 'narrator', text: 'A lemon tree in a blue pot.' } : 'lane.empty'));
      } else bindPress(r, () => {
        app.sfx.tink(1760);
        app.say(line);
      });
    }
    // people are tapped before the awning, the bench or the tiles behind them
    people.parentNode?.append(people);
    // the fountain's water goes up and comes back down
    if (d.fountain) {
      const [fx, fy] = A.fountain;
      const wg = ns('g', { class: 'fountainwater', 'pointer-events': 'none' });
      for (let i = 0; i < 5; i += 1) {
        const ang = -60 + i * 30;
        for (let k = 0; k < 6; k += 1) {
          const dr = ns('circle', { cx: fx, cy: fy - 88, r: 3.4, fill: '#BFEFFB', opacity: 0.9 }, wg);
          dr.style.animation = `fall${i % 3} 2.2s ease-in ${(k * 2.2) / 6}s infinite`;
          dr.style.setProperty('--dx', `${ang * 0.9}px`);
        }
      }
    }
    if (fadeIn) {
      holder.style.opacity = '0';
      holder.style.transition = 'opacity 1.5s ease';
      requestAnimationFrame(() => requestAnimationFrame(() => { holder.style.opacity = '1'; }));
    }
    return { holder, stage, figs };
  }
  const art = (stage) => stage.art;

  function giveBack() {
    giveTile?.remove();
    giveTile = null;
    mendCoin(app, scene.scope);
  }
  function tapPerson(id, f) {
    if (id === 'bella' && derived(save).heavyJar) return giveBack();
    app.sfx.purr();
    app.say({ who: 'narrator', text: NAMES[id] || id });
    const prev = f.state;
    f.set('glad');
    scene.scope.later(() => f.set(prev), 1500);
  }

  let tileLabel = null;
  function tapTile(n) {
    const p = PUZZLES[n - 1];
    app.say({ who: 'narrator', text: p.title });
    tileLabel?.remove();
    tileLabel = tile(scene.el, { name: 'btn:again', icon: 'again', label: 'Play again', rect: { x: Math.round(w / 2 - 110), y: Math.round(h * 0.34), w: 220, h: 84 }, primary: true, wide: true, onPress: () => {
      if (!app.inputReady) return;
      app.sfx.tap();
      app.go('puzzle', { id: p.id, replay: true });
    } });
    scene.scope.later(() => { tileLabel?.remove(); tileLabel = null; }, 9000);
  }

  pic = paint(light);
  // while Bella's silver coin is still in the jar, giving it back is one tap away on every lane and rest screen
  let giveTile = null;
  if (d.heavyJar) giveTile = tile(scene.el, { name: 'btn:giveback', icon: 'ok', label: 'Give it back', rect: { x: lay.voice.x + lay.voice.w - 212, y: lay.voice.y + lay.voice.h + 12, w: 212, h: 72 }, wide: true, aria: 'Give Bella her silver coin back', onPress: () => { if (app.inputReady) { app.sfx.tap(); giveBack(); } } });

  // ---- bar, time, back / rest choices ---------------------------------------------------------------------------
  topBar(app, scene, lay, { lane: false });
  let timeTile = null;
  if (!rest && lights.length > 1) {
    timeTile = tile(scene.el, { name: 'btn:time', icon: 'time', label: 'Time', rect: lay.time, aria: 'Change the time of day', onPress: () => {
      const i = lights.indexOf(light);
      light = lights[(i + 1) % lights.length];
      app.S.ambientChapter = light;
      app.syncAmbience();
      const old = pic;
      pic = paint(light, true);
      scene.scope.later(() => { old.stage.destroy(); old.holder.remove(); }, 1700);
      app.sfx.tap();
    } });
  }
  if (!rest) {
    tile(scene.el, { name: 'btn:back', icon: 'back', label: 'Back', rect: lay.back, primary: true, wide: true, onPress: () => {
      if (!app.inputReady) return;
      app.sfx.tap();
      const b = props.back;
      if (b && typeof b === 'object') app.go(b.screen, b.props);
      else app.go('title');
    } });
    app.say(d.solvedCount ? 'home.hint' : 'lane.empty', { silent: true });
  }

  let restTiles = [];
  let panel = null;
  if (rest) {
    const ch = props.chapter;
    const lastCh = !nextChapter(ch);
    app.sfx.chord();
    app.chapterEnded(ch); // every road to a resting scene (a choice, the ending) counts toward the soft pause
    const mk = (name, icon, label, rect, fn, primary = false) => tile(scene.el, { name, icon, label, rect, primary, wide: true, onPress: () => { if (app.inputReady) { app.sfx.tap(); fn(); } } });
    restTiles.push(mk('btn:stay', 'stay', L('rest.stay').text, lay.b1, () => {
      // stay and look: the buttons and the sign board step aside so the whole lane shows
      const away = [...restTiles, sign.board, sign.speaker];
      away.forEach((t) => { t.style.visibility = 'hidden'; });
      scene.scope.later(() => away.forEach((t) => { t.style.visibility = ''; }), 20000);
    }));
    if (!lastCh && !props.done) restTiles.push(mk('btn:nextchapter', 'next', L('rest.next').text, lay.b2, () => {
      const nx = nextChapter(ch);
      app.silence();
      app.goTarget(app.entry(nx));
    }));
    else restTiles.push(mk('btn:again', 'again', L('rest.again').text, lay.b2, () => openAgain()));
    restTiles.push(mk('btn:freeplay', 'free', L('rest.free').text, lay.b3, () => app.go('chooser', { back: { screen: 'rest', props } })));
    const line1 = `${ch}.rest.1`;
    if (ch !== 'c5' || !props.done) {
      app.say(line1);
      scene.scope.later(() => app.say(`${ch}.rest.2`), 3600);
    } else {
      app.say('end.6', { silent: true });
    }
    if (app.pauseDue()) scene.scope.later(() => app.say('rest.pause'), 8000);
    // on a wide screen the sign board steps away a while after its line is said, so the whole pavement shows; any later
    // line (a name, the pause, a mend) brings it back, and it steps away again after that
    if (w > h && w >= 600) {
      let fadeTimer = 0;
      const arm = (ms) => {
        scene.scope.clear(fadeTimer);
        fadeTimer = scene.scope.later(() => {
          for (const n of [sign.board, sign.speaker]) {
            n.style.transition = 'opacity 1.2s ease';
            n.style.opacity = '0';
            n.style.pointerEvents = 'none';
          }
        }, ms);
      };
      const baseSet = sign.set;
      sign.set = (...a) => {
        baseSet(...a);
        arm(7000);
      };
      arm(ch === 'c5' && props.done ? 5000 : 9500);
    }
  }

  function openAgain() {
    panel?.remove();
    panel = el('div', 'panel', { role: 'dialog', 'aria-label': 'Play a chapter again' });
    place(panel, { x: Math.round(w * 0.12), y: Math.round(h * 0.18), w: Math.round(w * 0.76), h: Math.round(h * 0.5) });
    panel.innerHTML = '<h2>Play a chapter again</h2>';
    const list = el('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:12px';
    panel.append(list);
    scene.el.append(panel);
    CHAPTERS.forEach((c) => {
      if (!c.puzzles.some((id) => save.solved[id])) return;
      const b = el('button', 'tile wide', { type: 'button', 'aria-label': `Chapter ${c.n}: ${c.name}`, 'data-name': `again:${c.id}` }, `<span class="lab">${c.n}. ${c.name}</span>`);
      b.style.cssText = 'position:relative;height:68px;width:100%';
      bindPress(b, () => { app.go('puzzle', { id: c.puzzles[0], replay: true }); });
      list.append(b);
    });
    const close = tile(panel, { name: 'btn:close', icon: 'close', label: 'Close', rect: { x: 0, y: 0, w: 120, h: 68 }, wide: true, onPress: () => { panel.remove(); panel = null; } });
    close.style.cssText += ';position:relative;margin-top:10px';
    list.append(close);
  }

  return {
    destroy() {
      pic?.stage.destroy();
    },
  };
}
