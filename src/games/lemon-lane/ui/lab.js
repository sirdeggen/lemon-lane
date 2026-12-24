// The Stand Lab (free play): weigh anything, mix anything, taste it. No goals. Two tabs: the Scale and the Jug.
import * as coin from '../engines/coin.js';
import * as mix from '../engines/mix.js';
import { P, COIN } from '../art/palette.js';
import * as PR from '../art/props.js';
import { GEOM } from '../art/world.js';
import { createStage, svgEl } from './stage.js';
import { placePerson, placeCat } from './figures.js';
import { createDrag } from './drag.js';
import { tile, el, place, signBoard, nearestIndex } from './kit.js';
import { topBar } from './bar.js';
import { cabinetFan } from './fan.js';
import { workshop } from './workshop.js';
import { jugView } from './jug.js';
import { bindPress } from '../../../press.js';
import { L } from '../story.js';
import { LIMITS } from '../save.js';
import { person } from '../art/people.js';
import { CAST } from '../../../cast.js';
import { purseGeom, MIN_PX } from './geom.js';

const TASTERS = {
  hugh: { ratio: [2, 1], cpl: 2 },
  mia: { ratio: [1, 2], cpl: 3 },
  daddy: { ratio: [2, 1], cpl: 3 },
  olivia: { ratio: [1, 1], cpl: 3 },
  mommy: { ratio: [1, 1], cpl: 3 },
};
const BEAM = 176;

export function labView(app, scene, props) {
  const { w, h } = app;
  const lay = app.layout('lab');
  const save = app.save;
  scene.el.append(el('div', 'sky-fallback'));
  const tabKey = props.tab || 'scale';
  let tab = tabKey;
  let inner = null;
  const holder = el('div', 'labholder');
  holder.style.cssText = 'position:absolute;inset:0';
  scene.el.append(holder);

  const tabs = {
    scale: tile(scene.el, { name: 'tab:scale', icon: 'scale', label: 'Scale', rect: lay.tabScale, wide: true, onPress: () => open('scale') }),
    jug: tile(scene.el, { name: 'tab:jug', icon: 'jug', label: 'Jug', rect: lay.tabJug, wide: true, onPress: () => open('jug') }),
  };
  topBar(app, scene, lay, { lane: false });
  tile(scene.el, { name: 'btn:back', icon: 'back', label: 'Back', rect: lay.back, onPress: () => { if (app.inputReady) { app.sfx.tap(); app.goBack(props.back); } } });
  const hello = el('div', 'label');
  const hx = lay.fewer.x + lay.fewer.w + 12;
  const room = lay.save.x - 12 - hx;
  // beside the buttons if there is room, else on the line above them
  if (room >= 170) hello.style.cssText = `left:${hx}px;top:${lay.save.y + Math.round((lay.save.h - 40) / 2)}px;width:${room}px;text-align:center;font-size:18px;z-index:3;transition:opacity .4s`;
  else hello.style.cssText = `left:${lay.paint.x}px;top:${Math.min(lay.more.y, lay.save.y) - 50}px;width:${lay.paint.w}px;box-sizing:border-box;text-align:center;font-size:18px;z-index:3;transition:opacity .4s`;
  hello.textContent = L('lab.hello').text;
  scene.el.append(hello);
  scene.scope.later(() => { hello.style.opacity = '0'; }, 4500);
  app.say('lab.hello');
  app.setSign({ set() {} });

  function open(which) {
    if (!app.inputReady && inner) return;
    inner?.destroy();
    holder.replaceChildren();
    tab = which;
    tabs.scale.classList.toggle('sel', which === 'scale');
    tabs.jug.classList.toggle('sel', which === 'jug');
    inner = which === 'scale' ? scaleLab(app, scene, holder, lay) : jugLab(app, scene, holder, lay, hello);
    // on a phone on its side the jug tab has no free line for the greeting: it is said, not written, until a message needs it
    if (which === 'jug' && (lay.more.h < 62 || lay.save.x - 12 - (lay.fewer.x + lay.fewer.w + 12) < 170)) {
      hello.style.opacity = '0';
      hello.style.cssText += `;left:${lay.paint.x}px;top:${lay.paint.y + lay.paint.h - 150}px;width:${lay.paint.w}px;box-sizing:border-box;opacity:0`;
    }
    app.sfx.tap();
  }
  open(tab);
  return {
    destroy() {
      inner?.destroy();
    },
  };
}

// ---- the scale -------------------------------------------------------------------------------------------------------

function scaleLab(app, scene, holder, lay) {
  const { w, h } = app;
  const G = GEOM[app.o];
  const stage = createStage(holder, { ch: 2, w, h, kind: 'counter' });
  const art = stage.art;
  const front = stage.front;
  const ns = (n, a = {}, p = front) => svgEl(n, a, p);
  const small = art.s < 0.8; // a phone, upright or on its side: finger-sized coins, dish and cabinet
  const K = lay.more.h < 62 ? 0.8 : G.scaleK;
  const px = G.pivot[0];
  const py = G.pivot[1];
  placePerson(stage.back, 'audrey', 'idle', { x: G.audreyX, y: G.back + 10, k: G.fig * 0.96 });
  placePerson(stage.back, 'mia', 'idle', { x: G.guestX, y: G.back + 10, k: G.fig * 0.96 });
  const cat = placeCat(front, 'watch', { x: app.o === 'l' ? 28 : 34, y: app.o === 'l' ? 612 : 800, k: 0.62 });
  void cat;
  const st = { lemons: 3, left: [], right: [] };
  const baseG = ns('g', { transform: `translate(${px} ${py}) scale(${K})` });
  baseG.innerHTML = PR.scaleBase(G.pillar);
  const beamG = ns('g');
  const panL = ns('g');
  const panR = ns('g');
  panL.innerHTML = PR.pan({});
  panR.innerHTML = PR.pan({ glaze: true });
  const lemonG = svgEl('g', {}, panL);
  const coinsL = svgEl('g', {}, panL);
  const coinsR = svgEl('g', {}, panR);
  const panH = Math.max(124, (MIN_PX + 2) / (K * art.s));
  const hitL = svgEl('rect', { x: -112, y: 102 - panH / 2, width: 224, height: panH, fill: 'transparent', 'pointer-events': 'all', rx: 20 }, panL);
  const hitR = svgEl('rect', { x: -112, y: 102 - panH / 2, width: 224, height: panH, fill: 'transparent', 'pointer-events': 'all', rx: 20 }, panR);
  for (const [hh, nm] of [[hitL, 'left'], [hitR, 'right']]) {
    hh.setAttribute('role', 'button');
    hh.setAttribute('tabindex', '0');
    hh.setAttribute('aria-label', `The ${nm} pan: put something in it, or touch it to take a coin back`);
  }
  panL.prepend(hitL);
  panR.prepend(hitR);
  const spring = { a: 0, v: 0, t: 0 };
  const draw = () => {
    beamG.setAttribute('transform', `translate(${px} ${py}) scale(${K}) rotate(${spring.a.toFixed(2)})`);
    const r = (spring.a * Math.PI) / 180;
    panL.setAttribute('transform', `translate(${(px - K * BEAM * Math.cos(r)).toFixed(1)} ${(py - K * BEAM * Math.sin(r)).toFixed(1)}) scale(${K})`);
    panR.setAttribute('transform', `translate(${(px + K * BEAM * Math.cos(r)).toFixed(1)} ${(py + K * BEAM * Math.sin(r)).toFixed(1)}) scale(${K})`);
  };
  let stopLoop = null;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const kick = (target) => {
    spring.t = target;
    if (reduced) {
      spring.a = target;
      draw();
      return;
    }
    if (stopLoop) return;
    const omega = (2 * Math.PI) / 0.7;
    stopLoop = scene.scope.loop((dt) => {
      const s = dt / 1000;
      spring.v += (-omega * omega * (spring.a - spring.t) - 2 * 0.55 * omega * spring.v) * s;
      spring.a += spring.v * s;
      draw();
      if (Math.abs(spring.a - spring.t) < 0.03 && Math.abs(spring.v) < 0.05) {
        spring.a = spring.t;
        draw();
        stopLoop?.();
        stopLoop = null;
      }
    });
  };
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  let lastLevel = false;
  const refresh = () => {
    const left = st.lemons + sum(st.left);
    const right = sum(st.right);
    const diff = right - left;
    const a = Math.max(-14, Math.min(14, diff * 3.5));
    kick(a);
    const level = diff === 0 && left > 0;
    beamG.innerHTML = PR.scaleBeam({ glow: level });
    if (level && !lastLevel) app.sfx.level();
    lastLevel = level;
    const heap = [];
    for (let k = 0; k < st.lemons; k += 1) {
      const row = Math.floor(k / 5);
      const col = k % 5;
      const inRow = Math.min(5, st.lemons - row * 5);
      heap.push(`<g transform="translate(${(col - (inRow - 1) / 2) * 30} ${100 - row * 20}) rotate(${((k * 37) % 21) - 10})">${PR.lemon(0.4, { seed: k })}</g>`);
    }
    lemonG.innerHTML = heap.join('');
    const put = (g, list, who) => {
      g.replaceChildren();
      list.forEach((v, i) => {
        const x = (i % 5 - Math.min(4, list.length - 1) / 2) * 36 + (who === 'left' ? 0 : 0);
        const y = 74 - Math.floor(i / 5) * 18;
        // the coins in a pan are pictures; touching the pan takes back the one nearest the finger
        const c = svgEl('g', { transform: `translate(${x} ${y}) scale(.56)`, class: 'dishcoin', 'aria-hidden': 'true', 'pointer-events': 'none' }, g);
        c.innerHTML = PR.coin(v, { shade: false });
      });
    };
    put(coinsL, st.left, 'left');
    put(coinsR, st.right, 'right');
    more.api.setDim(st.lemons >= 20);
    fewer.api.setDim(st.lemons <= 0);
  };
  const drag = createDrag({
    svg: front, art, sfx: app.sfx,
    onDrop: (piece, target) => {
      const v = piece.data.value;
      if (target.id === 'cabinet') return openFan(v);
      const list = target.id === 'panL' ? st.left : st.right;
      if (list.length >= 10) return false;
      list.push(v);
      app.sfx.coinTink(v);
      refresh();
      return true;
    },
    onTargetTap: (t, e) => {
      if (t.id !== 'panL' && t.id !== 'panR') return;
      const list = t.id === 'panL' ? st.left : st.right;
      if (!list.length) return;
      const at = e?.clientX == null ? -1 : nearestIndex(t.id === 'panL' ? coinsL : coinsR, e);
      list.splice(at < 0 ? list.length - 1 : at, 1);
      app.sfx.coinBack();
      refresh();
    },
  });
  drag.target(hitL, { id: 'panL', accepts: (p) => p.id.startsWith('coin:') });
  drag.target(hitR, { id: 'panR', accepts: (p) => p.id.startsWith('coin:') });
  // the chest: unlimited coins
  const PG = small ? purseGeom(w, h, { play: lay.paint, coins: 4 }) : null;
  const chest = ns('g', { transform: PG ? `translate(${PG.x} ${PG.y}) scale(${PG.k})` : `translate(${G.purse[0]} ${G.purse[1]})` });
  chest.innerHTML = PR.purse({});
  const cl = ns('g');
  [1, 2, 5, 10].forEach((v, i) => {
    const x = PG ? PG.x + 44 * PG.k + i * PG.pitchX : G.purse[0] + 60 + i * 86;
    const y = PG ? PG.y + 44 * PG.k : G.purse[1] + 70;
    const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': `${v} coin from the chest`, 'data-name': `chest:${v}` }, cl);
    const hit = PG ? art.px(MIN_PX + 2) : Math.max(art.px(70), 84);
    g.innerHTML = `<rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><g transform="scale(${PG ? PG.k : 1})"><circle class="sel" r="${COIN[v].r + 10}" fill="none" stroke="${P.cobalt}" stroke-width="5" stroke-dasharray="9 6"/>${PR.coin(v)}</g>`;
    drag.piece(g, { id: `coin:${v}:0`, home: [x, y], clone: true, keep: true, data: { value: v } });
  });
  // the cabinet, always on
  let cx = app.o === 'l' ? 286 : 90;
  let cy = app.o === 'l' ? 560 : 520;
  if (lay.more.h < 62) {
    // a phone on its side: the cabinet stands at the lower left of the free space
    cx = (lay.paint.x + 4 - art.ox) / art.s;
    cy = (lay.paint.y + lay.paint.h - 150 * art.s - art.oy) / art.s;
  }
  const cab = ns('g', { transform: `translate(${cx} ${cy})`, 'data-name': 'cabinet' });
  cab.innerHTML = PR.cabinet();
  svgEl('rect', { x: 0, y: 0, width: Math.max(132, art.px(MIN_PX + 2)), height: Math.max(150, art.px(MIN_PX + 2)), fill: 'transparent', 'pointer-events': 'all' }, cab);
  drag.target(cab, { id: 'cabinet', accepts: (p) => p.id.startsWith('coin:') && p.data.value > 1 });
  cab.setAttribute('data-target', 'cabinet');
  const fan = cabinetFan(front, { x: cx, y: cy, art, bounds: () => ({ x0: 4, y0: 4, x1: app.w - 4, y1: app.h - 4 }), onPick: (v, into) => { fan.close(); into.forEach((c) => st.right.length < 10 && st.right.push(c)); app.sfx.coinTink(1); refresh(); }, onClose: () => {} });
  function openFan(v) {
    fan.open(v, coin.breakOptions(v), `${v}`);
    return false;
  }
  const more = tile(scene.el, { name: 'btn:more', icon: 'more', label: lay.more.h < 62 ? 'More' : 'More lemons', aria: 'More lemons', rect: lay.more, small: true, repeat: true, onPress: () => { if (st.lemons < 20) { st.lemons += 1; app.sfx.squeeze(); refresh(); } } });
  const fewer = tile(scene.el, { name: 'btn:fewer', icon: 'fewer', label: lay.fewer.h < 62 ? 'Fewer' : 'Fewer lemons', aria: 'Fewer lemons', rect: lay.fewer, small: true, repeat: true, onPress: () => { if (st.lemons > 0) { st.lemons -= 1; app.sfx.coinBack(); refresh(); } } });
  const tip = tile(scene.el, { name: 'btn:tipout', icon: 'tipout', label: 'Tip out', rect: lay.save, wide: true, onPress: () => { st.lemons = 0; st.left.length = 0; st.right.length = 0; app.sfx.coinBack(); refresh(); } });
  refresh();
  return {
    destroy() {
      drag.destroy();
      stopLoop?.();
      stage.destroy();
      more.remove();
      fewer.remove();
      tip.remove();
    },
  };
}

// ---- the jug -------------------------------------------------------------------------------------------------------------

function jugLab(app, scene, holder, lay, hello) {
  const { w, h } = app;
  const save = app.save;
  const stage = createStage(holder, { ch: 2, w, h, kind: 'counter' });
  let who = 'mia';
  let view = null;
  let puzzle = null;
  const run = { puzzle: null, st: null };
  const nodes = [];
  // a phone (upright, or on its side): the five tasters, the recipe box and the jug share the space, each in its own band
  const small = stage.art.s < 0.62;
  const compactLab = lay.more.h < 62;
  const tSize = compactLab ? 58 : Math.min(72, Math.floor((lay.paint.w - 16) / 5));
  const tPitch = compactLab ? 60 : Math.min(80, Math.floor((lay.paint.w - 8 - tSize) / 4));
  const boxRows = app.w < 800 ? 2 : 1;
  const boxH = compactLab ? 58 : boxRows * 80;
  const play = small ? { x: lay.paint.x, y: lay.paint.y, w: lay.paint.w, h: lay.paint.h - (compactLab ? 62 : tSize + 8 + boxH + 8) } : null;
  const shell = {
    app, scene, stage, run, lay: play ? { ...lay, play } : lay,
    state: () => run.st,
    active: () => app.inputReady,
    setState(n, info = {}) {
      run.st = n;
      view?.refresh?.(info);
    },
    say: (x, o) => app.say(x, o),
    solved() {},
    setPrimaryDim() {},
    primary: null,
    hintTile: { api: { glow() {} } },
  };
  function load(id, jug = null) {
    who = id;
    view?.destroy?.();
    stage.back.replaceChildren();
    stage.front.replaceChildren();
    puzzle = { id: 'lab', kind: 'mix', who: id, hints: ['', '', ''], data: { jugs: [{ taster: id, ratio: TASTERS[id].ratio, cpl: TASTERS[id].cpl, minCups: 3, maxCups: 12 }], cap: { L: 8, S: 12, W: 12 }, card: 'taster' } };
    run.puzzle = puzzle;
    run.st = mix.init(puzzle);
    if (jug) run.st = { jugs: [{ L: jug.L, S: jug.S, W: jug.W }], log: [] };
    view = jugView(shell, { cardDy: app.o === 'l' ? 38 : 0 });
    paintBox();
    nodes.forEach((n) => n.classList?.remove('sel'));
    const i = Object.keys(TASTERS).indexOf(id);
    nodes[i]?.classList.add('sel');
  }
  // the five tasters, as portraits to tap
  Object.keys(TASTERS).forEach((id, i) => {
    const r = compactLab ? { x: lay.more.x + i * tPitch, y: lay.more.y, w: tSize, h: lay.more.h } : { x: lay.paint.x + 8 + i * tPitch, y: lay.paint.y + lay.paint.h - tSize, w: tSize, h: tSize };
    const b = tile(scene.el, { name: `taster:${id}`, rect: r, aria: `${CAST[id].name} will taste`, small: true, onPress: () => { app.sfx.tap(); load(id); } });
    b.innerHTML = `<svg viewBox="40 14 120 120" width="${compactLab ? 38 : Math.min(52, tSize - 16)}" height="${compactLab ? 38 : Math.min(52, tSize - 16)}" aria-hidden="true">${person(id, 'idle', { bust: true })}</svg>`;
    nodes.push(b);
  });
  const saveBtn = tile(scene.el, { name: 'btn:saverecipe', icon: 'save', label: 'Save this recipe', rect: lay.save, primary: true, wide: true, onPress: () => {
    if (!app.inputReady) return;
    const j = run.st.jugs[0];
    if (!j.L && !j.S && !j.W) return;
    const list = save.free.recipes;
    const rec = { taster: who, L: j.L, S: j.S, W: j.W };
    if (list.length >= LIMITS.recipes) {
      // the box is full: nothing is thrown away behind her back; she chooses what to put away (tap a recipe), as in the studio
      hello.textContent = 'The box is full. Tap a recipe to put it away.';
      hello.style.opacity = '1';
      replacing = rec;
      return;
    }
    list.push(rec);
    app.commit();
    app.sfx.page();
    paintBox();
  } });
  saveBtn.querySelector('.lab') && !compactLab && (saveBtn.querySelector('.lab').style.fontSize = '20px');
  let replacing = null;
  const box = el('div', 'recipebox', { role: 'list', 'aria-label': 'Recipe box' });
  box.style.cssText = `position:absolute;left:${lay.paint.x}px;top:${compactLab ? lay.paint.y + lay.paint.h - boxH : lay.paint.y + lay.paint.h - tSize - 8 - boxH}px;width:${lay.paint.w}px;height:${boxH}px;display:flex;flex-wrap:wrap;align-content:flex-end;gap:8px;overflow:hidden;pointer-events:none`;
  scene.el.append(box);
  function paintBox() {
    box.replaceChildren();
    save.free.recipes.forEach((r, i) => {
      const b = el('button', 'thumb', { type: 'button', 'aria-label': `Recipe: ${r.L} lemons, ${r.S} sugar, ${r.W} cups, for ${CAST[r.taster].name}`, 'data-name': `recipe:${i}`, role: 'listitem' });
      b.style.cssText = `flex:none;width:${compactLab ? 56 : 72}px;height:${compactLab ? 56 : 72}px;position:relative;background:${P.tile};box-shadow:3px 4px 0 rgba(58,58,140,.42);border:3px solid ${P.cobalt};border-radius:6px;padding:0`;
      // a picture of the recipe: a lemon, a spoon and a cup, each with its number
      const num = (x, n) => `<text x="${x}" y="62" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="19" fill="${P.cobaltDeep}">${n}</text>`;
      b.innerHTML = `<svg viewBox="0 0 66 66" width="${compactLab ? 46 : 60}" height="${compactLab ? 46 : 60}" aria-hidden="true"><g transform="translate(12 24) scale(.36)">${PR.lemon(0.9, { leaf: false })}</g><g transform="translate(33 26) scale(.36)">${PR.spoon()}</g><g transform="translate(54 20) scale(.3)">${PR.waterCup()}</g>${num(12, r.L)}${num(33, r.S)}${num(54, r.W)}</svg>`;
      bindPress(b, () => {
        app.sfx.page();
        if (replacing) {
          save.free.recipes[i] = replacing;
          replacing = null;
          hello.style.opacity = '0';
          app.commit();
          paintBox();
          return;
        }
        load(r.taster, r);
      });
      b.style.pointerEvents = 'auto';
      box.append(b);
    });
  }
  load('mia');
  return {
    destroy() {
      view?.destroy?.();
      stage.destroy();
      nodes.forEach((n) => n.remove());
      saveBtn.remove();
      box.remove();
    },
  };
}
