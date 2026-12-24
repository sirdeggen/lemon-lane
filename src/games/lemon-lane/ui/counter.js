// The coin scale (p01-p03 pay, p08-p11 change): a brass balance on a tiled counter, a purse or a till of coins,
// and a dish with places. The beam tells her when the amounts match. Nothing is ever taken away.
import * as coin from '../engines/coin.js';
import { COIN, P } from '../art/palette.js';
import * as PR from '../art/props.js';
import { GEOM } from '../art/scenes.js';
import { placePerson, placeCat } from './figures.js';
import { svgEl } from './stage.js';
import { createDrag } from './drag.js';
import { bindPress } from '../../../press.js';
import { L } from '../story.js';
import { cabinetFan } from './fan.js';
import { nearestIndex } from './kit.js';
import { scaleShadow } from './shadows.js';
import { chapterOf } from '../puzzles.js';
import { purseGeom, MIN_PX } from './geom.js';

const PURSE_COLS = 5;
const SLOT = 76;
const BEAM_LEN = 176;

export function counterView(shell, props) {
  const { app, scene, stage, run } = shell;
  const { puzzle } = run;
  const d = puzzle.data;
  const land = app.o === 'l';
  const G = GEOM[app.o];
  const art = stage.art;
  const K = shell.lay.play ? 0.8 : G.scaleK; // a phone on its side has a smaller scale, so the dish clears the chapter sign and the purse
  const front = stage.front;
  const back = stage.back;
  const mode = d.mode;
  const slots = d.slots;
  const ns = (name, attrs = {}, parent = front) => svgEl(name, attrs, parent);

  // ---- people ------------------------------------------------------------------------
  const audrey = placePerson(back, 'audrey', 'idle', { x: G.audreyX, y: G.back + 10, k: G.fig * 0.96 });
  const guest = placePerson(back, puzzle.who, 'idle', { x: G.guestX, y: G.back + 10, k: G.fig * 0.96 });
  const catPos = land ? [214, 606, 0.62] : [34, 770, 0.62];
  const limone = placeCat(front, 'watch', { x: catPos[0], y: catPos[1], k: catPos[2] });

  if (!land) {
    const decor = ns('g', { 'pointer-events': 'none' });
    decor.innerHTML = `<g transform="translate(120 650) scale(.9)">${PR.crate(5)}</g><g transform="translate(790 660) scale(.55)">${PR.jugGlass({ cups: 8, color: '#F3D34A', label: false })}</g><g transform="translate(700 690)">${PR.tumbler()}</g><g transform="translate(745 696)">${PR.tumbler()}</g>`;
  }

  // ---- shadows on the counter (violet, multiplied) ---------------------------------------
  const shadows = ns('g', { class: 'shadows', style: 'mix-blend-mode:multiply', 'pointer-events': 'none' });
  shadows.innerHTML = `<path d="M${G.pivot[0] - 90 * K} ${G.pivot[1] + (G.pillar + 72) * K - 10}l${210 * K} ${30 * K}l${-30 * K} ${40 * K}l${-250 * K} ${-10 * K}z" fill="${P.shadow}" opacity="0.30"/>`;

  // ---- the scale ---------------------------------------------------------------------------
  const px = G.pivot[0];
  const py = G.pivot[1];
  scaleShadow(front, chapterOf(puzzle.id)?.n || 2, { px, py, K, beam: BEAM_LEN, ground: py + (G.pillar - 4) * K });
  const baseG = ns('g', { transform: `translate(${px} ${py}) scale(${K})` });
  baseG.innerHTML = PR.scaleBase(G.pillar);
  const beamG = ns('g', { class: 'beam' });
  const panL = ns('g', { class: 'panL' });
  const panR = ns('g', { class: 'panR' });
  const setBeam = (glow) => {
    beamG.innerHTML = PR.scaleBeam({ glow });
  };
  setBeam(false);

  // left pan: goods (pay) or goods plus the dish (change); right pan: the dish (pay) or the paid coin (change)
  panL.innerHTML = PR.pan({ hollows: 0 });
  panR.innerHTML = PR.pan({ glaze: mode === 'pay', hollows: mode === 'pay' && slots ? slots : 0 });
  const goodsG = svgEl('g', {}, panL);
  const dishG = svgEl('g', { class: 'dishcoins' }, mode === 'pay' ? panR : panL);
  // price weights: lemons in a heap
  const price = d.price;
  const lemonK = mode === 'pay' ? 0.62 : 0.46;
  const heap = [];
  const perRow = mode === 'pay' ? 4 : 3;
  for (let i = 0; i < price; i += 1) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const inRow = Math.min(perRow, price - row * perRow);
    const x = (mode === 'pay' ? 0 : -34) + (col - (inRow - 1) / 2) * (mode === 'pay' ? 44 : 34);
    heap.push(`<g transform="translate(${x} ${98 - row * (mode === 'pay' ? 26 : 22)}) rotate(${((i * 37) % 21) - 10})">${PR.lemon(lemonK, { seed: i })}</g>`);
  }
  goodsG.innerHTML = heap.join('');
  // the price tag hangs on the left pan's rim
  const tagG = svgEl('g', { transform: 'translate(-124 108) rotate(-9)' }, panL);
  tagG.innerHTML = PR.tag(price);
  if (mode === 'change') {
    const paidG = svgEl('g', { transform: 'translate(0 96) scale(1.2)' }, panR);
    paidG.innerHTML = PR.coin(d.paid);
    const paidTag = svgEl('g', { transform: 'translate(52 112) rotate(7)' }, panR);
    paidTag.innerHTML = PR.tag(d.paid);
  }
  // hit area of the dish: the pan that takes coins
  const dishH = Math.max(110, (MIN_PX + 2) / (K * art.s)); // a finger-sized dish whatever the scale
  const dishTarget = svgEl('rect', { x: -112, y: 107 - dishH / 2, width: 224, height: dishH, fill: 'transparent', 'data-name': 'dish', 'pointer-events': 'all', rx: 20 }, mode === 'pay' ? panR : panL);
  dishTarget.removeAttribute('data-name');
  (mode === 'pay' ? panR : panL).prepend(dishTarget); // under the coins, so taking one back still works
  const dishRing = svgEl('rect', { x: -108, y: 56, width: 216, height: 102, rx: 22, class: 'want-ring', fill: 'none', stroke: P.lemonDeep, 'stroke-width': 5, 'stroke-dasharray': '10 8', opacity: 0 }, mode === 'pay' ? panR : panL);

  // beam physics: spring with damping ratio 0.55 and period 0.7 s
  const spring = { a: coin.beamAngle(puzzle, run.st), v: 0, target: coin.beamAngle(puzzle, run.st), lastSound: 0 };
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const omega = (2 * Math.PI) / 0.7;
  const zeta = 0.55;
  function drawBeam() {
    const a = spring.a;
    beamG.setAttribute('transform', `translate(${px} ${py}) scale(${K}) rotate(${a.toFixed(2)})`);
    const rad = (a * Math.PI) / 180;
    const lx = px - K * BEAM_LEN * Math.cos(rad);
    const ly = py - K * BEAM_LEN * Math.sin(rad);
    const rx = px + K * BEAM_LEN * Math.cos(rad);
    const ry = py + K * BEAM_LEN * Math.sin(rad);
    panL.setAttribute('transform', `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) scale(${K})`);
    panR.setAttribute('transform', `translate(${rx.toFixed(1)} ${ry.toFixed(1)}) scale(${K})`);
  }
  drawBeam();
  let stopLoop = null;
  function kick(target, impulse = 0) {
    spring.target = target;
    spring.v += impulse;
    if (reduced) {
      spring.a = target;
      spring.v = 0;
      drawBeam();
      return;
    }
    if (stopLoop) return;
    stopLoop = scene.scope.loop((dt) => {
      const t = dt / 1000;
      const acc = -omega * omega * (spring.a - spring.target) - 2 * zeta * omega * spring.v;
      spring.v += acc * t;
      spring.a += spring.v * t;
      drawBeam();
      const nowT = performance.now();
      if (Math.abs(spring.v) > 3 && nowT - spring.lastSound > 250) {
        spring.lastSound = nowT;
        app.sfx.beam();
      }
      if (Math.abs(spring.a - spring.target) < 0.03 && Math.abs(spring.v) < 0.05) {
        spring.a = spring.target;
        spring.v = 0;
        drawBeam();
        stopLoop?.();
        stopLoop = null;
      }
    });
  }

  // ---- count-up strip (change mode) -----------------------------------------------------------
  const strip = ns('g', { class: 'countup', 'pointer-events': 'none' });

  // ---- purse or till -------------------------------------------------------------------------
  // the purse stands where the window leaves room for it, big enough that its coins are a finger apart
  const PG = purseGeom(app.w, app.h, { play: shell.lay.play || null, coins: 10 });
  const purseX = PG.x;
  const purseY = PG.y;
  const purseG = ns('g', { transform: `translate(${purseX} ${purseY}) scale(${PG.k})` });
  purseG.innerHTML = PR.purse({ till: mode === 'change', label: mode === 'change' ? 'Till' : 'Purse' });
  const coinLayer = ns('g', { class: 'purse-coins' });
  const drag = createDrag({
    svg: front, art,
    sfx: app.sfx,
    onDrop: (piece, target) => {
      if (!shell.active()) return false;
      if (target.id === 'dish') return doPlace(piece.data.value);
      if (target.id === 'cabinet') return openFan(piece.data.value);
      return false;
    },
    onTap: (piece) => {
      if (!shell.active()) return false;
      return true;
    },
    onTargetTap: (t, e) => {
      if (t.id === 'dish') takeNearest(e);
    },
  });
  drag.target(dishTarget, { id: 'dish', accepts: (p) => p.id.startsWith('coin:') });
  dishTarget.setAttribute('data-target', 'dish');
  dishTarget.setAttribute('role', 'button');
  dishTarget.setAttribute('tabindex', '0');
  dishTarget.setAttribute('aria-label', 'The dish: put a coin in it, or touch it to take a coin back');
  dishTarget.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      takeNearest(null);
    }
  });

  // ---- cabinet (p11) -----------------------------------------------------------------------------
  let cabinetEl = null;
  let fan = null;
  if (d.swap) {
    let cx = land ? 286 : 90;
    let cy = land ? 560 : 520;
    if (shell.lay.play) {
      // a phone on its side: the cabinet stands at the lower left of the free space, above the sign board
      cx = (shell.lay.play.x + 4 - art.ox) / art.s;
      cy = (shell.lay.play.y + shell.lay.play.h - 150 * art.s - art.oy) / art.s;
    }
    cabinetEl = ns('g', { transform: `translate(${cx} ${cy})`, 'data-name': 'cabinet' });
    cabinetEl.innerHTML = PR.cabinet();
    const hit = svgEl('rect', { x: 0, y: 0, width: Math.max(132, art.px(80)), height: 150, fill: 'transparent', 'pointer-events': 'all' }, cabinetEl);
    drag.target(cabinetEl, { id: 'cabinet', accepts: (p) => p.id.startsWith('coin:') && p.data.value > 1 });
    cabinetEl.setAttribute('role', 'img');
    cabinetEl.setAttribute('aria-label', 'Coin cabinet: break a coin into smaller coins');
    cabinetEl.setAttribute('data-target', 'cabinet');
    fan = cabinetFan(front, { x: cx, y: cy, art, bounds: () => ({ x0: 4, y0: 4, x1: app.w - 4, y1: app.h - 4 }), onPick: (coinValue, into) => { fanOpen = false; doBreak(coinValue, into); }, onClose: () => { fanOpen = false; } });
  }
  let fanOpen = false;
  function openFan(value) {
    fanOpen = true;
    fan.open(value, coin.breakOptions(value), `${value} = ${coin.breakOptions(value)[0]?.join(' ')}`);
    return false; // the coin stays in the purse until she picks a way
  }

  // ---- drawing the pieces from the state --------------------------------------------------------
  function purseSlots(st) {
    const list = [];
    for (const v of [1, 2, 5, 10]) for (let i = 0; i < st.purse[v]; i += 1) list.push({ v, i });
    return list.map((c, n) => ({ ...c, x: purseX + 44 * PG.k + (n % PG.cols) * PG.pitchX, y: purseY + 44 * PG.k + Math.floor(n / PG.cols) * PG.pitchY }));
  }
  const hitW = Math.max(64, 66 / 1);
  function drawPurse(st, { fresh = null } = {}) {
    drag.clear();
    drag.target(dishTarget, { id: 'dish', accepts: (p) => p.id.startsWith('coin:') });
    if (cabinetEl) drag.target(cabinetEl, { id: 'cabinet', accepts: (p) => p.id.startsWith('coin:') && p.data.value > 1 });
    coinLayer.replaceChildren();
    for (const c of purseSlots(st)) {
      const g = svgEl('g', { transform: `translate(${c.x} ${c.y})`, 'aria-label': `${c.v} coin`, class: 'coinpiece' }, coinLayer);
      const hit = Math.max(art.px(MIN_PX + 2), 70);
      g.innerHTML = `<rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><g transform="scale(${PG.k})"><circle class="sel" r="${COIN[c.v].r + 9}" fill="none" stroke="${P.cobalt}" stroke-width="5" stroke-dasharray="9 6"/><circle class="focus-ring" r="${COIN[c.v].r + 11}"/>${PR.coin(c.v)}</g>`;
      drag.piece(g, { id: `coin:${c.v}:${c.i}`, home: [c.x, c.y], data: { value: c.v } });
      if (fresh && fresh.v === c.v && fresh.i === c.i) g.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    }
  }

  function dishPositions(n) {
    if (slots) {
      const span = 128;
      return Array.from({ length: n }, (_, i) => [slots === 1 ? 0 : -span / 2 + (span * i) / (slots - 1), 100]);
    }
    const base = [[-44, 102], [0, 106], [44, 102], [-22, 82], [22, 82], [0, 62], [-60, 80], [60, 80]];
    return base.slice(0, n);
  }
  function drawDish(st, { arrived = -1 } = {}) {
    dishG.replaceChildren();
    const pos = dishPositions(st.dish.length);
    st.dish.forEach((v, i) => {
      const [x, y] = pos[i] || [0, 80];
      // the coins in the dish are one thing to touch, the dish: a touch takes back the coin nearest the finger
      const g = svgEl('g', { transform: `translate(${x} ${y}) scale(${slots ? 0.74 : 0.74})`, class: 'dishcoin', 'aria-hidden': 'true', 'pointer-events': 'none' }, dishG);
      g.innerHTML = PR.coin(v, { shade: false });
      if (i === arrived) g.animate?.([{ transform: `translate(${x}px, ${y - 46}px) scale(.74)`, opacity: 0.2 }, { transform: `translate(${x}px, ${y + 3}px) scale(.74)`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px, ${y}px) scale(.74)` }], { duration: 320, easing: 'ease-in' });
    });
  }

  function takeNearest(e) {
    if (!shell.active() || drag.selected) return;
    const st = shell.state();
    if (!st.dish.length) return;
    const at = e?.clientX == null ? st.dish.length - 1 : nearestIndex(dishG, e);
    const n = coin.take(puzzle, st, st.dish[Math.max(0, at)] ?? st.dish.at(-1));
    if (n !== st) {
      app.sfx.coinBack();
      shell.setState(n);
    }
  }

  function drawStrip(st) {
    strip.replaceChildren();
    if (mode !== 'change') return;
    const totals = coin.countUp(puzzle, st);
    const list = [d.price, ...totals];
    const cx = px - K * BEAM_LEN;
    const cy = py - 54 * K - 20;
    const t = svgEl('g', { transform: `translate(${cx} ${cy})` }, strip);
    list.forEach((n, i) => {
      const x = (i - (list.length - 1) / 2) * 44;
      t.innerHTML += `<g transform="translate(${x} 0)"><rect x="-19" y="-20" width="38" height="36" rx="7" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="3"/><text x="0" y="8" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="24" fill="${P.cobaltDeep}">${n}</text></g>${i < list.length - 1 ? `<path d="M${x + 22} -2l8 0m-4 -4l4 4l-4 4" stroke="${P.cobalt}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : ''}`;
    });
  }

  let wasLevel = coin.level(puzzle, run.st);
  function refresh(info = {}) {
    const st = shell.state();
    const lv = coin.level(puzzle, st);
    const angle = coin.beamAngle(puzzle, st);
    drawPurse(st);
    drawDish(st, { arrived: info.arrived ?? -1 });
    drawStrip(st);
    kick(angle, info.undone ? 0 : 0);
    const pointer = beamG.querySelector('.pointer');
    if (lv !== wasLevel) {
      setBeam(lv);
      if (lv) {
        app.sfx.level();
        audrey.set('counting');
        scene.scope.later(() => app.S.phase === 'play' && audrey.set('idle'), 1500);
      }
    }
    wasLevel = lv;
    shell.setPrimaryDim(!lv);
    dishRing.setAttribute('opacity', '0');
    // "Hand it over" sits dim until the scale is level, but it can always be pressed
    void pointer;
  }

  function doPlace(value) {
    const st = shell.state();
    const can = coin.canPlace(puzzle, st, value);
    if (can === 'full') {
      shakeDish();
      return false;
    }
    if (can !== 'ok') return false;
    const n = coin.place(puzzle, st, value);
    app.sfx.coinTink(value);
    shell.setState(n, { arrived: n.dish.length - 1 });
    if (mode === 'change' && app.save.settings.voice) app.speech.speak(numeral(coin.countUp(puzzle, n).at(-1)), 'narrator');
    return true;
  }
  const NUMERALS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const numeral = (n) => NUMERALS[n] || String(n);

  function shakeDish() {
    const t = mode === 'pay' ? panR : panL;
    try {
      dishRing.setAttribute('opacity', '0.9');
      dishRing.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 200 });
      scene.scope.later(() => dishRing.setAttribute('opacity', '0'), 420);
    } catch {
      // ignore
    }
    void t;
  }

  function doBreak(value, into) {
    fan.close();
    const n = coin.breakCoin(puzzle, shell.state(), value, into);
    if (n === shell.state()) return;
    app.sfx.coinTink(1);
    shell.setState(n);
  }

  // ---- the action -----------------------------------------------------------------------------
  let handing = false;
  function primary() {
    if (handing) return;
    const st = shell.state();
    if (!coin.level(puzzle, st)) {
      // the scale answers; nothing is lost
      kick(coin.beamAngle(puzzle, st), coin.beamAngle(puzzle, st) < 0 ? 30 : -30);
      app.say('early.coin');
      pulse('pan');
      return;
    }
    handing = true;
    shell.app.S.phase = 'handing';
    shell.commitSolved();
    guest.set('handing');
    audrey.set('handing');
    app.sfx.handOver();
    const els = [...dishG.querySelectorAll('.dishcoin')];
    els.forEach((g, i) => scene.scope.later(() => {
      app.sfx.count();
      g.animate?.([{ filter: 'none' }, { filter: 'drop-shadow(0 0 10px #F6D336) brightness(1.2)' }], { duration: 300, fill: 'forwards' });
    }, 300 + i * 300));
    const total = 300 + els.length * 300 + 300;
    scene.scope.later(() => {
      els.forEach((g, i) => {
        const to = mode === 'pay' ? 'till' : 'guest';
        g.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: i * 70, fill: 'forwards' });
        void to;
      });
    }, total);
    scene.scope.later(() => {
      guest.set('glad');
      audrey.set('glad');
      limone.set('watch');
      shell.app.S.phase = 'play';
      handing = false;
      shell.solved();
    }, total + 600);
  }

  // ---- hint helpers ---------------------------------------------------------------------------------
  function pulse(name) {
    const target = name === 'pan' || name === 'pan:left' ? panL : name === 'pan:right' ? panR : name === 'dish' ? (mode === 'pay' ? panR : panL) : null;
    if (!target) return;
    const ring = svgEl('ellipse', { cx: 0, cy: 100, rx: 130, ry: 70, class: 'pulse-ring' }, target);
    scene.scope.later(() => ring.remove(), 4400);
  }
  function glow(step) {
    if (!step) return;
    if (step.do === 'place' || step.do === 'take') {
      const node = step.do === 'place' ? coinLayer.querySelector(`[data-piece^="coin:${step.coin}:"]`) : dishG.querySelector('.dishcoin');
      if (node) {
        const ring = svgEl('circle', { r: COIN[step.coin]?.r + 14 || 44, class: 'pulse-ring' }, node);
        scene.scope.later(() => ring.remove(), 4400);
      }
    } else if (step.do === 'break' || step.do === 'unbreak') {
      const ring = svgEl('rect', { x: -6, y: -6, width: 144, height: 160, rx: 12, class: 'pulse-ring' }, cabinetEl);
      scene.scope.later(() => ring.remove(), 4400);
    }
  }
  async function perform(step) {
    if (!step || step.do === 'press') return;
    if (step.do === 'place') {
      const node = coinLayer.querySelector(`[data-piece^="coin:${step.coin}:"]`);
      if (node) {
        const dst = art.toArt(...centerOf(dishTarget));
        node.parentNode.append(node);
        await drag.fly(node, dst, 600);
      }
      doPlace(step.coin);
    } else if (step.do === 'take') {
      const n = coin.take(puzzle, shell.state(), step.coin);
      app.sfx.coinBack();
      shell.setState(n);
    } else if (step.do === 'break') {
      doBreak(step.coin, step.into);
    } else if (step.do === 'unbreak') {
      shell.setState(coin.unbreak(puzzle, shell.state()));
    }
  }
  const centerOf = (node) => {
    const r = node.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  refresh();
  setBeam(wasLevel);
  return {
    refresh,
    primary,
    tipOut() {
      const n = coin.tipOut(puzzle, shell.state());
      if (n !== shell.state()) {
        app.sfx.coinBack();
        shell.setState(n);
      }
    },
    highlight: pulse,
    glow,
    perform,
    catWiggle: () => {
      limone.set('wiggle');
      scene.scope.later(() => limone.set('watch'), 2600);
    },
    summary() {
      const st = shell.state();
      return { dish: [...st.dish], purse: { ...st.purse }, diff: coin.diff(puzzle, st), level: coin.level(puzzle, st), slots, angle: coin.beamAngle(puzzle, st), mode };
    },
    destroy() {
      drag.destroy();
      stopLoop?.();
    },
  };
}
