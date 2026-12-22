// The tape and the till (p18). Six sales on a paper tape; the totals agree. She judges each sale herself (adds up,
// or check it) before the cloth lifts and the scale answers. Two sales tip it: she mends them with real coins.
import * as ledger from '../engines/ledger.js';
import * as coin from '../engines/coin.js';
import { P, COIN } from '../art/palette.js';
import * as PR from '../art/props.js';
import { GEOM } from '../art/world.js';
import { placePerson, placeCat } from './figures.js';
import { svgEl } from './stage.js';
import { createDrag } from './drag.js';
import { tile, nearestIndex } from './kit.js';
import { bindPress } from '../../../press.js';
import { CAST, SKIN } from '../../../cast.js';
import { L } from '../story.js';

const BEAM = 176;
const ROW = 82;

const face = (id) => {
  const c = CAST[id];
  const hair = c?.hair || '#8E5A3A';
  return `<g><circle r="22" fill="${hair}"/><circle cy="3" r="19" fill="${SKIN}"/><path d="M-19 -2Q0 -26 19 -2Q4 -12 -19 -2Z" fill="${hair}"/><circle cx="-7" cy="3" r="2.6" fill="#3A2A22"/><circle cx="7" cy="3" r="2.6" fill="#3A2A22"/><path d="M-6 11Q0 16 6 11" stroke="#3A2A22" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`;
};

export function ledgerView(shell, props) {
  const { app, scene, stage, run } = shell;
  const { puzzle } = run;
  const d = puzzle.data;
  const land = app.o === 'l';
  const G = GEOM[app.o];
  const art = stage.art;
  const K = land ? G.scaleK : 0.7;
  const front = stage.front;
  const back = stage.back;
  const ns = (name, attrs = {}, parent = front) => svgEl(name, attrs, parent);
  const rosa = placePerson(back, 'rosa', 'thinking', { x: G.guestX, y: G.back + 10, k: G.fig * 0.96 });
  const limone = placeCat(front, 'watch', { x: land ? 380 : 30, y: land ? 625 : 810, k: 0.5 });

  // ---- the tape --------------------------------------------------------------------------------------------
  const tx = land ? 26 : 20;
  const ty = land ? 100 : 150;
  const tw = land ? 322 : 410;
  const rowH = land ? ROW : 76;
  const tape = ns('g', { transform: `translate(${tx} ${ty})`, class: 'tape' });
  const tapeBack = ns('g', {}, tape);
  tapeBack.innerHTML = `<path d="M${tw / 2} -34V-4" stroke="#6B4A2E" stroke-width="5"/><path d="M${tw / 2 - 12} -34L${tw / 2} -52L${tw / 2 + 12} -34Z" fill="#8E9AB8"/><rect x="6" y="8" width="${tw}" height="${rowH * 6 + 84}" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/><rect width="${tw}" height="${rowH * 6 + 84}" fill="#F7F1DC"/><path d="M0 0H${tw}" stroke="${P.cobalt}" stroke-width="6"/>`;
  const rowsG = ns('g', {}, tape);
  let selected = -1;
  const drag = createDrag({
    svg: front, art, sfx: app.sfx,
    onDrop: (piece, target) => {
      if (!shell.active() || target.id !== 'dish') return false;
      return mend(piece.data.value, 1);
    },
    onTap: () => shell.active(),
  });

  // ---- the scale, under a cloth ----------------------------------------------------------------------------
  // the tape takes the left of the picture, so the scale and the till shift away from it
  const px = land ? G.pivot[0] + 50 : 640;
  const py = land ? G.pivot[1] : 700;
  const purseAt = land ? G.purse : [30, 800];
  const baseG = ns('g', { transform: `translate(${px} ${py}) scale(${K})` });
  baseG.innerHTML = PR.scaleBase(G.pillar);
  const beamG = ns('g', {});
  beamG.innerHTML = PR.scaleBeam();
  const panL = ns('g', {});
  const panR = ns('g', {});
  panL.innerHTML = PR.pan({});
  panR.innerHTML = PR.pan({});
  const goodsG = ns('g', {}, panL);
  const dishG = ns('g', {}, panL);
  const paidG = ns('g', { transform: 'translate(0 96) scale(1.2)' }, panR);
  const dishHit = ns('rect', { x: -112, y: 52, width: 224, height: 110, fill: 'transparent', 'pointer-events': 'all', rx: 20, 'data-target': 'dish' }, panL);
  drag.target(dishHit, { id: 'dish', accepts: (p) => p.id.startsWith('coin:') });
  panL.prepend(dishHit); // under the coins, so giving one back still works
  const spring = { a: 0, v: 0, target: 0 };
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  function drawBeam() {
    beamG.setAttribute('transform', `translate(${px} ${py}) scale(${K}) rotate(${spring.a.toFixed(2)})`);
    const r = (spring.a * Math.PI) / 180;
    panL.setAttribute('transform', `translate(${(px - K * BEAM * Math.cos(r)).toFixed(1)} ${(py - K * BEAM * Math.sin(r)).toFixed(1)}) scale(${K})`);
    panR.setAttribute('transform', `translate(${(px + K * BEAM * Math.cos(r)).toFixed(1)} ${(py + K * BEAM * Math.sin(r)).toFixed(1)}) scale(${K})`);
  }
  let stopLoop = null;
  function kick(target, impulse = 0) {
    spring.target = target;
    spring.v += impulse;
    if (reduced) {
      spring.a = target;
      drawBeam();
      return;
    }
    if (stopLoop) return;
    const omega = (2 * Math.PI) / 0.7;
    stopLoop = scene.scope.loop((dt) => {
      const t = dt / 1000;
      spring.v += (-omega * omega * (spring.a - spring.target) - 2 * 0.55 * omega * spring.v) * t;
      spring.a += spring.v * t;
      drawBeam();
      if (Math.abs(spring.a - spring.target) < 0.03 && Math.abs(spring.v) < 0.05) {
        spring.a = spring.target;
        drawBeam();
        stopLoop?.();
        stopLoop = null;
      }
    });
  }
  drawBeam();
  // the cloth over the scale
  const cloth = ns('g', { class: 'cloth', 'pointer-events': 'none' });
  const clothY = py - 80 * K;
  // a linen cloth thrown over the scale: pillar, beam and pans all hide under it
  const cw = 84 * K; // a small linen cloth over the beam's middle: the pans and the coins stay in sight
  const ctop = py - 34 * K;
  const cbot = py + 150 * K;
  cloth.innerHTML = `<path d="M${px - cw} ${cbot}Q${px - cw - 14 * K} ${py + 60 * K} ${px - cw * 0.55} ${ctop + 30 * K}Q${px - 60 * K} ${ctop - 30 * K} ${px} ${ctop - 34 * K}Q${px + 60 * K} ${ctop - 30 * K} ${px + cw * 0.55} ${ctop + 30 * K}Q${px + cw + 14 * K} ${py + 60 * K} ${px + cw} ${cbot}Q${px} ${cbot + 26 * K} ${px - cw} ${cbot}Z" fill="#F1E8CF"/><path d="M${px - cw} ${cbot}Q${px - cw - 14 * K} ${py + 60 * K} ${px - cw * 0.55} ${ctop + 30 * K}Q${px - 60 * K} ${ctop - 30 * K} ${px} ${ctop - 34 * K}Q${px + 60 * K} ${ctop - 30 * K} ${px + cw * 0.55} ${ctop + 30 * K}" fill="none" stroke="#D9CBA3" stroke-width="5"/>${[-0.7, -0.3, 0.1, 0.5, 0.85].map((f) => `<path d="M${px + f * cw} ${cbot - 6 * K}Q${px + (f + 0.06) * cw} ${py + 80 * K} ${px + f * 0.7 * cw} ${ctop + 20 * K}" stroke="#D9CBA3" stroke-width="4" fill="none"/>`).join('')}<path d="M${px - cw * 0.9} ${cbot - 18 * K}Q${px} ${cbot + 10 * K} ${px + cw * 0.9} ${cbot - 18 * K}" stroke="${P.cobaltLight}" stroke-width="6" fill="none" stroke-dasharray="14 10" opacity="0.7"/>`;
  const veil = ns('g', {});
  let clothOn = true;
  function setCloth(on, instant = false) {
    clothOn = on;
    const to = on ? 1 : 0;
    cloth.style.transition = instant || reduced ? 'none' : 'opacity 0.5s ease, transform 0.6s ease';
    cloth.style.opacity = String(to);
    cloth.style.transform = on ? 'none' : `translateY(${-100 * K}px)`;
    cloth.style.transformBox = 'view-box';
  }
  setCloth(true, true);

  // ---- the till -----------------------------------------------------------------------------------------------
  const purseG = ns('g', { transform: `translate(${purseAt[0]} ${purseAt[1]})` });
  purseG.innerHTML = PR.purse({ till: true });
  const label = ns('text', { x: purseAt[0] + 190, y: purseAt[1] + 160, 'text-anchor': 'middle', 'font-family': 'Andika, sans-serif', 'font-weight': 700, 'font-size': 20, fill: P.cobaltDeep, opacity: 0.85, 'pointer-events': 'none' });
  label.textContent = 'Till';
  const coinLayer = ns('g', {});

  // ---- stamps (they sit on the cloth) -------------------------------------------------------------------------------
  const [cx, cy] = art.toClient(px, py + 90 * K);
  const stampOk = tile(scene.el, { name: 'stamp:ok', icon: 'ok', label: L('ledger.ok').text, rect: { x: Math.round(cx - 128), y: Math.round(cy - 42), w: 116, h: 100 }, primary: true, onPress: () => stamp('ok') });
  const stampNo = tile(scene.el, { name: 'stamp:no', icon: 'look', label: L('ledger.no').text, rect: { x: Math.round(cx + 12), y: Math.round(cy - 42), w: 116, h: 100 }, onPress: () => stamp('no') });
  stampOk.style.display = 'none';
  stampNo.style.display = 'none';

  function stamp(choice) {
    if (!shell.active() || selected < 0) return;
    const r = ledger.stamp(puzzle, shell.state(), selected, choice);
    app.sfx.stamp();
    if (!r.kept) {
      app.say('ledger.lift');
      shell.setState(r.state);
      return;
    }
    shell.setState(r.state, { stamped: selected });
  }

  function drawRows(st) {
    rowsG.replaceChildren();
    d.lines.forEach((l, i) => {
      const y = 12 + i * rowH;
      const g = ns('g', { transform: `translate(0 ${y})`, role: 'button', tabindex: 0, 'aria-label': `Sale ${i + 1}`, 'data-name': `line:${i}`, class: i === selected ? 'sel' : '' }, rowsG);
      const sealed = ledger.sealed(puzzle, st, i);
      const stamped = st.stamps[i];
      const hit = Math.max(art.px(64), rowH - 4);
      g.innerHTML = `<rect x="4" y="0" width="${tw - 8}" height="${rowH - 6}" rx="8" fill="${i === selected ? '#FFF6C4' : 'transparent'}" stroke="${i === selected ? P.lemonDeep : '#D9CBA3'}" stroke-width="${i === selected ? 4 : 2}" pointer-events="all"/>
<g transform="translate(34 ${rowH / 2 - 3})">${face(l.who)}</g>
${l.goods.map((gd, k) => `<g transform="translate(${86 + k * 40} ${rowH / 2 + 2}) scale(.7)">${PR.goods(gd)}</g>`).join('')}
<text x="${tw * 0.36 + 28}" y="${rowH / 2 + 8}" font-family="Andika, sans-serif" font-weight="700" font-size="26" fill="${P.cobaltDeep}">${l.price}</text>
<g transform="translate(${tw * 0.36 + 82} ${rowH / 2 - 3}) scale(.42)">${PR.coin(l.paid, { shade: false })}</g>
${st.coins[i].map((c, k) => `<g transform="translate(${tw * 0.36 + 122 + k * 26} ${rowH / 2 - 3}) scale(.3)">${PR.coin(c, { shade: false })}</g>`).join('')}
${sealed ? `<g transform="translate(${tw - 30} ${rowH / 2 - 3})"><circle r="20" fill="${P.lemon}" stroke="${P.cobaltDeep}" stroke-width="3"/><path d="M-9 1L-3 8L10 -8" stroke="${P.cobaltDeep}" stroke-width="4.4" fill="none" stroke-linecap="round"/></g>` : stamped ? `<g transform="translate(${tw - 30} ${rowH / 2 - 3})"><circle r="20" fill="none" stroke="${P.cobalt}" stroke-width="4" stroke-dasharray="6 4"/></g>` : ''}
<rect x="0" y="0" width="${tw}" height="${Math.max(rowH - 6, hit)}" fill="transparent" pointer-events="all"/>`;
      bindPress(g, () => select(i));
    });
    // the two totals, which agree
    const tot = d.lines.reduce((s, l) => s + l.price, 0);
    const till = d.lines.reduce((s, l) => s + l.paid - l.coins.reduce((a, c) => a + c, 0), 0);
    const ty2 = 12 + 6 * rowH + 6;
    const t = ns('g', { transform: `translate(0 ${ty2})`, 'pointer-events': 'none' }, rowsG);
    t.innerHTML = `<path d="M10 0H${tw - 10}" stroke="${P.cobaltDeep}" stroke-width="3"/><text x="22" y="34" font-family="Andika, sans-serif" font-weight="700" font-size="30" fill="${P.cobaltDeep}">sales ${tot}</text><text x="${tw / 2 + 12}" y="34" font-family="Andika, sans-serif" font-weight="700" font-size="30" fill="${P.cobaltDeep}">till ${till}</text>`;
  }

  function select(i) {
    if (!shell.active()) return;
    app.sfx.page();
    selected = i;
    const st = shell.state();
    app.say(st.stamps[i] == null ? 'ledger.cover' : { who: 'narrator', text: `Sale ${i + 1}: ${d.lines[i].price} and the change make what they paid.` }, { silent: false });
    drawAll(st);
  }

  // ---- drawing the scale for the selected sale ---------------------------------------------------------------------
  function drawScale(st) {
    const showing = selected >= 0 && st.stamps[selected] != null;
    goodsG.replaceChildren();
    dishG.replaceChildren();
    paidG.innerHTML = '';
    stampOk.style.display = selected >= 0 && st.stamps[selected] == null ? 'flex' : 'none';
    stampNo.style.display = stampOk.style.display;
    if (selected < 0 || !showing) {
      setCloth(true);
      kick(0);
      return;
    }
    if (clothOn) setCloth(false);
    const l = d.lines[selected];
    const heap = [];
    for (let k = 0; k < l.price; k += 1) {
      const row = Math.floor(k / 3);
      const col = k % 3;
      const inRow = Math.min(3, l.price - row * 3);
      heap.push(`<g transform="translate(${-34 + (col - (inRow - 1) / 2) * 34} ${98 - row * 22}) rotate(${((k * 37) % 21) - 10})">${PR.lemon(0.46, { seed: k })}</g>`);
    }
    goodsG.innerHTML = heap.join('');
    paidG.innerHTML = PR.coin(l.paid);
    st.coins[selected].forEach((c, k) => {
      const pos = [[44, 104], [70, 100], [44, 80], [70, 78], [58, 60], [32, 62]][k] || [56, 70];
      const g = ns('g', { transform: `translate(${pos[0]} ${pos[1]}) scale(.62)`, role: 'button', tabindex: 0, 'aria-label': `Give the ${c} coin back`, 'data-name': `dishcoin:${k}`, class: 'dishcoin' }, dishG);
      const hit = Math.max(art.px(64) / (0.62 * K), 100);
      g.innerHTML = `<rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${PR.coin(c, { shade: false })}`;
      bindPress(g, (e) => {
        if (!shell.active()) return;
        if (drag.selected) {
          const sel = drag.selected;
          if (mend(sel.data.value, 1)) drag.select(null);
          return;
        }
        const at = nearestIndex(dishG, e);
        mend(shell.state().coins[selected][at] ?? c, -1);
      });
    });
    const diff = ledger.lineDiff(puzzle, st, selected);
    const target = diff === 0 ? 0 : -Math.max(-14, Math.min(14, diff * 3.5));
    kick(target);
  }

  function drawTill(st) {
    drag.clear();
    drag.target(dishHit, { id: 'dish', accepts: (p) => p.id.startsWith('coin:') });
    coinLayer.replaceChildren();
    const list = [];
    for (const v of [1, 2, 5, 10]) for (let i = 0; i < st.till[v]; i += 1) list.push({ v, i });
    list.forEach((c, n) => {
      const x = purseAt[0] + 44 + (n % 5) * 76;
      const y = purseAt[1] + 44 + Math.floor(n / 5) * 72;
      const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': `${c.v} coin in the till`, class: 'coinpiece' }, coinLayer);
      const hit = Math.max(art.px(64), 70);
      g.innerHTML = `<circle class="sel" r="${COIN[c.v].r + 9}" fill="none" stroke="${P.cobalt}" stroke-width="5" stroke-dasharray="9 6"/><rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${PR.coin(c.v)}`;
      drag.piece(g, { id: `coin:${c.v}:${c.i}`, home: [x, y], data: { value: c.v } });
    });
  }

  function mend(value, delta) {
    if (selected < 0) return false;
    const st = shell.state();
    const n = ledger.edit(puzzle, st, selected, value, delta);
    if (n === st) return false;
    if (delta > 0) app.sfx.coinTink(value);
    else app.sfx.coinBack();
    shell.setState(n, { mended: selected });
    return true;
  }

  function drawAll(st) {
    drawRows(st);
    drawScale(st);
    drawTill(st);
  }

  let wasSolved = false;
  function refresh(info = {}) {
    const st = shell.state();
    drawAll(st);
    if (selected >= 0 && st.stamps[selected] != null && ledger.lineTrue(puzzle, st, selected)) {
      if (info.mended != null || info.stamped != null) {
        app.sfx.level();
        rosa.set('glad');
        scene.scope.later(() => rosa.set('thinking'), 1400);
      }
    }
    if (info.stamped != null && !ledger.lineTrue(puzzle, st, info.stamped)) {
      // the scale tips: say which way, kindly
      const diff = ledger.lineDiff(puzzle, st, info.stamped);
      app.say({ who: 'narrator', text: diff < 0 ? 'The scale tips. This sale has too little change.' : 'The scale tips. This sale has too much change.' });
    }
    if (ledger.solved(puzzle, st) && !wasSolved) {
      wasSolved = true;
      rosa.set('laugh');
      shell.commitSolved();
      scene.scope.later(() => shell.solved(), 900);
    }
  }

  function glow(step) {
    if (!step) return;
    let node = null;
    if (step.do === 'stamp') {
      if (selected !== step.line) select(step.line);
      node = step.choice === 'ok' ? stampOk : stampNo;
      node.api?.glow?.();
      return;
    }
    if (step.do === 'coin') {
      node = step.delta > 0 ? coinLayer.querySelector(`[data-piece^="coin:${step.coin}:"]`) : dishG.querySelector('[data-name^="dishcoin"]');
      if (step.line !== selected) select(step.line);
    }
    if (node) {
      const ring = svgEl('circle', { r: 52, class: 'pulse-ring' }, node);
      scene.scope.later(() => ring.remove(), 4400);
    }
  }
  async function perform(step) {
    if (!step || step.do === 'press') return;
    if (step.do === 'stamp') {
      if (selected !== step.line) select(step.line);
      stamp(step.choice);
    } else if (step.do === 'coin') {
      if (selected !== step.line) select(step.line);
      mend(step.coin, step.delta);
    }
  }
  function pulse(name) {
    const i = Number(String(name).split(':')[1]);
    const node = rowsG.querySelector(`[data-name="line:${i}"]`);
    if (!node) return;
    const ring = svgEl('rect', { x: 0, y: 0, width: tw, height: rowH - 6, rx: 10, class: 'pulse-ring' }, node);
    scene.scope.later(() => ring.remove(), 4400);
  }

  refresh();
  return {
    refresh,
    highlight: pulse,
    glow,
    perform,
    catWiggle: () => {
      limone.set('wiggle');
      scene.scope.later(() => limone.set('watch'), 2600);
    },
    summary() {
      const st = shell.state();
      return { selected, stamps: [...st.stamps], diffs: d.lines.map((_, i) => ledger.lineDiff(puzzle, st, i)), sealed: d.lines.map((_, i) => ledger.sealed(puzzle, st, i)), till: { ...st.till }, solved: ledger.solved(puzzle, st) };
    },
    destroy() {
      drag.destroy();
      stopLoop?.();
    },
  };
}
