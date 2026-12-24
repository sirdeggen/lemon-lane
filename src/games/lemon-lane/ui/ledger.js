// The tape and the till (p18). Six sales on a paper tape; the totals agree. She judges each sale herself (adds up,
// or check it) before the scale answers. Two sales tip it: she mends them with real coins.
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
import { scaleShadow } from './shadows.js';
import { CAST, SKIN } from '../../../cast.js';
import { L } from '../story.js';
import { purseGeom, MIN_PX } from './geom.js';
import { toArt } from './geom.js';

const BEAM = 176;
const ROW = 78;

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
  // a phone (upright, or on its side) or any window the picture is shown small in: the tape is a grid of sales to choose
  // from, and a chosen sale opens as the scale with its stamps and the till; "Sales" goes back to the tape
  const PXL = !!shell.lay.play && art.s < 0.8;
  const K = PXL ? (land ? 0.8 : 0.86) : land ? G.scaleK : 0.7;
  const front = stage.front;
  const back = stage.back;
  const ns = (name, attrs = {}, parent = front) => svgEl(name, attrs, parent);
  const rosa = placePerson(back, 'rosa', 'thinking', { x: G.guestX, y: G.back + 10, k: G.fig * 0.96 });
  const limone = placeCat(front, 'watch', { x: land ? 380 : 30, y: land ? 625 : 810, k: 0.5 });

  // ---- the tape --------------------------------------------------------------------------------------------
  const tx = land ? 26 : 20;
  // the paper hangs below the sign and the buttons at the top, whatever the screen
  const ty = Math.round(art.toArt(0, shell.lay.barBottom + 18)[1]);
  const tw = PXL ? 322 : land ? 322 : 410;
  const rowH = PXL ? ROW : land ? ROW : 76;
  // the sales on a small window: where each stands, in window pixels (two columns, or one on a tall window)
  const wideCells = (two) => two;
  const cellsPx = (() => {
    if (!PXL) return null;
    const P = shell.lay.play;
    const two = P.w / P.h > 1.5;
    const gap = 4;
    const cols = two ? 2 : 1;
    const rows = Math.ceil(6 / cols);
    const rh = Math.max(wideCells(two) ? 58 : 62, Math.min(72, Math.floor((P.h - 40) / rows)));
    // a row is as high as its cell and no wider than the room: so no two rows share a touch
    const kc = Math.min((two ? (P.w - gap) / 2 : P.w) / (tw * art.s), rh / ((ROW - 2) * art.s));
    const cw = Math.round(tw * kc * art.s);
    const x0 = P.x + (P.w - (cols * cw + (cols - 1) * gap)) / 2;
    const y0 = P.y + 2;
    return { kc, cw, rh, cells: Array.from({ length: 6 }, (_, i) => ({ x: Math.round(x0 + (i % cols) * (cw + gap)), y: y0 + Math.floor(i / cols) * rh, w: cw, h: rh })), totals: { x: P.x, y: y0 + rows * rh + 4, w: P.w, h: 30 } };
  })();
  const tape = ns('g', { transform: PXL ? 'translate(0 0)' : `translate(${tx} ${ty})`, class: 'tape' });
  const tapeBack = ns('g', {}, tape);
  if (!PXL) tapeBack.innerHTML = `<circle cx="${tw / 2}" cy="-2" r="7" fill="${P.lemonDeep}"/><circle cx="${tw / 2 - 2}" cy="-4" r="3" fill="${P.lemonLight}"/><rect x="6" y="8" width="${tw}" height="${rowH * 6 + 84}" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/><rect width="${tw}" height="${rowH * 6 + 84}" fill="#F7F1DC"/><path d="M0 0H${tw}" stroke="${P.cobalt}" stroke-width="6"/>`;
  const rowsG = ns('g', {}, tape);
  let selected = -1;
  const drag = createDrag({
    svg: front, art, sfx: app.sfx,
    onDrop: (piece, target) => {
      if (!shell.active() || target.id !== 'dish') return false;
      return mend(piece.data.value, 1);
    },
    onTap: () => shell.active(),
    onTargetTap: (t, e) => {
      if (t.id !== 'dish' || !shell.active() || selected < 0 || drag.selected) return;
      const have = shell.state().coins[selected] || [];
      if (!have.length) return;
      const at = e?.clientX == null ? have.length - 1 : nearestIndex(dishG, e);
      mend(have[Math.max(0, at)] ?? have.at(-1), -1);
    },
  });

  // ---- the scale ----------------------------------------------------------------------------
  // the tape takes the left of the picture, so the scale and the till shift away from it
  const px = PXL ? G.pivot[0] : land ? G.pivot[0] + 50 : 640;
  const py = PXL ? G.pivot[1] : land ? G.pivot[1] : 700;
  const PGL = PXL ? purseGeom(app.w, app.h, { play: shell.lay.play, coins: 10 }) : null;
  const purseAt = PGL ? [PGL.x, PGL.y] : land ? [G.purse[0] - 56, G.purse[1] + 52] : [30, 800];
  // a warm lamp over the counter: a pool of light on the tiles and the scale, and the lamp itself on its cord
  const lampX = px + (land ? 250 : 150);
  const lampY = land ? 188 : 250;
  const lampG = ns('g', { 'pointer-events': 'none', class: 'lamp' });
  lampG.innerHTML = `<defs><radialGradient id="lampPool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFC25A" stop-opacity=".95"/><stop offset=".45" stop-color="#FF9B3E" stop-opacity=".42"/><stop offset="1" stop-color="#FF8A2E" stop-opacity="0"/></radialGradient><radialGradient id="lampHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF0B0" stop-opacity=".95"/><stop offset=".4" stop-color="#FFC25A" stop-opacity=".5"/><stop offset="1" stop-color="#FFB040" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="${px + 20}" cy="${py + 150 * K}" rx="${land ? 470 : 330}" ry="${land ? 250 : 200}" fill="url(#lampPool)" style="mix-blend-mode:screen" opacity=".62"/>
<circle cx="${lampX}" cy="${lampY}" r="120" fill="url(#lampHalo)" style="mix-blend-mode:screen"/>
<path d="M${lampX} ${Math.round(art.toArt(0, shell.lay.barBottom + 6)[1])}V${lampY - 40}" stroke="#2B2468" stroke-width="4"/>
<path d="M${lampX - 24} ${lampY - 28}L${lampX + 24} ${lampY - 28}L${lampX + 34} ${lampY + 8}L${lampX - 34} ${lampY + 8}Z" fill="${P.lemonDeep}"/><path d="M${lampX - 28} ${lampY + 6}H${lampX + 28}V${lampY + 34}Q${lampX} ${lampY + 44} ${lampX - 28} ${lampY + 34}Z" fill="#FFE9A0" stroke="${P.lemonDeep}" stroke-width="4"/><path d="M${lampX - 12} ${lampY + 10}Q${lampX} ${lampY + 30} ${lampX + 12} ${lampY + 10}" stroke="#FF9B3E" stroke-width="5" fill="none"/>`;
  if (!PXL) scaleShadow(front, 5, { px, py, K, beam: BEAM, ground: py + (G.pillar - 4) * K });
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
  const dishH = Math.max(110, (MIN_PX + 2) / (K * art.s));
  const dishHit = ns('rect', { x: -112, y: 107 - dishH / 2, width: 224, height: dishH, fill: 'transparent', 'pointer-events': 'all', rx: 20, 'data-target': 'dish' }, panL);
  dishHit.setAttribute('role', 'button');
  dishHit.setAttribute('tabindex', '0');
  dishHit.setAttribute('aria-label', 'The dish: put a coin in it, or touch it to take a coin back');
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
  // the scale rests empty and level until she has judged a sale; the stamps stand beside it
  // ---- the till -----------------------------------------------------------------------------------------------
  const purseG = ns('g', { transform: `translate(${purseAt[0]} ${purseAt[1]}) scale(${PGL ? PGL.k : 1})` });
  purseG.innerHTML = PR.purse({ till: true, label: 'Till' });
  const coinLayer = ns('g', {});

  // ---- stamps (they stand under the pans) -------------------------------------------------------------------------------
  const [cx, cy] = art.toClient(px, py + 218 * K);
  let okRect = { x: Math.round(cx - 128), y: Math.round(cy - 50), w: 116, h: 100 };
  let noRect = { x: Math.round(cx + 12), y: Math.round(cy - 50), w: 116, h: 100 };
  let backRect = null;
  if (PXL) {
    // a chosen sale: "Sales" goes back to the tape; the two stamps stand at the lower left (or above the till on a tall window)
    const Pl = shell.lay.play;
    const tillTop = art.oy + PGL.y * art.s;
    const wideP = Pl.w / Pl.h > 1.5;
    const sw = 84;
    const sh = wideP ? 56 : 60;
    if (wideP) {
      okRect = { x: Pl.x, y: Pl.y + Pl.h - 2 * sh - 6, w: sw, h: sh };
      noRect = { x: Pl.x, y: Pl.y + Pl.h - sh, w: sw, h: sh };
    } else {
      // upright: Sales and the two stamps in a row along the top, the scale under them, the till at the foot
      okRect = { x: Pl.x + 74, y: Pl.y, w: Math.floor((Pl.w - 74 - 6) / 2), h: sh };
      noRect = { x: okRect.x + okRect.w + 6, y: Pl.y, w: okRect.w, h: sh };
    }
    backRect = { x: Pl.x, y: Pl.y, w: wideP ? sw : 70, h: sh };
  }
  const stampOk = tile(scene.el, { name: 'stamp:ok', icon: 'ok', label: L('ledger.ok').text, rect: okRect, primary: true, onPress: () => stamp('ok') });
  const stampNo = tile(scene.el, { name: 'stamp:no', icon: 'look', label: L('ledger.no').text, rect: noRect, onPress: () => stamp('no') });
  const backTile = backRect ? tile(scene.el, { name: 'btn:sales', icon: 'back', label: 'Sales', rect: backRect, aria: 'Back to the sales on the tape', onPress: () => { if (!shell.active()) return; app.sfx.page(); selected = -1; drawAll(shell.state()); } }) : null;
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
      const cp = cellsPx?.cells[i];
      const [cxA, cyA] = cp ? art.toArt(cp.x, cp.y) : [0, 0];
      const g = ns('g', { transform: cp ? `translate(${cxA} ${cyA}) scale(${cellsPx.kc})` : `translate(0 ${y})`, role: 'button', tabindex: 0, 'aria-label': `Sale ${i + 1}`, 'data-name': `line:${i}`, class: i === selected ? 'sel' : '' }, rowsG);
      const sealed = ledger.sealed(puzzle, st, i);
      const stamped = st.stamps[i];
      const hit = PXL ? rowH - 2 : Math.max(art.px(64), rowH - 4);
      g.innerHTML = `<rect x="4" y="0" width="${tw - 8}" height="${PXL ? rowH - 2 : rowH - 6}" rx="8" fill="${i === selected ? '#FFF6C4' : PXL ? '#F7F1DC' : 'transparent'}" stroke="${i === selected ? P.lemonDeep : '#D9CBA3'}" stroke-width="${i === selected ? 4 : 2}" pointer-events="all"/>
<g transform="translate(34 ${rowH / 2 - 3})">${face(l.who)}</g>
${l.goods.map((gd, k) => `<g transform="translate(${86 + k * 40} ${rowH / 2 + 2}) scale(.7)">${PR.goods(gd)}</g>`).join('')}
<text x="${tw * 0.36 + 28}" y="${rowH / 2 + 8}" font-family="Andika, sans-serif" font-weight="700" font-size="26" fill="${P.cobaltDeep}">${l.price}</text>
<g transform="translate(${tw * 0.36 + 82} ${rowH / 2 - 3}) scale(.42)">${PR.coin(l.paid, { shade: false })}</g>
${st.coins[i].map((c, k) => `<g transform="translate(${tw * 0.36 + 122 + k * 26} ${rowH / 2 - 3}) scale(.3)">${PR.coin(c, { shade: false })}</g>`).join('')}
${sealed ? `<g transform="translate(${tw - 30} ${rowH / 2 - 3})"><circle r="20" fill="${P.lemon}" stroke="${P.cobaltDeep}" stroke-width="3"/><path d="M-9 1L-3 8L10 -8" stroke="${P.cobaltDeep}" stroke-width="4.4" fill="none" stroke-linecap="round"/></g>` : stamped ? `<g transform="translate(${tw - 30} ${rowH / 2 - 3})"><circle r="20" fill="none" stroke="${P.cobalt}" stroke-width="4" stroke-dasharray="6 4"/></g>` : ''}
<rect x="0" y="0" width="${tw}" height="${PXL ? rowH - 2 : Math.max(rowH - 6, hit)}" fill="transparent" pointer-events="all"/>`;
      bindPress(g, () => select(i));
    });
    // the two totals, which agree
    const tot = d.lines.reduce((s, l) => s + l.price, 0);
    const till = d.lines.reduce((s, l) => s + l.paid - l.coins.reduce((a, c) => a + c, 0), 0);
    const ty2 = 12 + 6 * rowH + 6;
    const [tpx, tpy] = cellsPx ? art.toArt(cellsPx.totals.x, cellsPx.totals.y) : [0, ty2];
    const t = ns('g', { transform: cellsPx ? `translate(${tpx} ${tpy}) scale(${cellsPx.kc * 0.9})` : `translate(0 ${ty2})`, 'pointer-events': 'none', display: cellsPx && cellsPx.totals.y + cellsPx.totals.h > shell.lay.play.y + shell.lay.play.h ? 'none' : null }, rowsG);
    t.innerHTML = `${PXL ? `<rect x="4" y="-6" width="${tw - 8}" height="46" rx="8" fill="#F7F1DC"/>` : ''}<path d="M10 0H${tw - 10}" stroke="${P.cobaltDeep}" stroke-width="3"/><text x="22" y="34" font-family="Andika, sans-serif" font-weight="700" font-size="30" fill="${P.cobaltDeep}">sales ${tot}</text><text x="${tw / 2 + 12}" y="34" font-family="Andika, sans-serif" font-weight="700" font-size="30" fill="${P.cobaltDeep}">till ${till}</text>`;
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
      kick(0);
      return;
    }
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
      // the coins in the dish are one thing to touch, the dish: a touch takes back the coin nearest the finger
      const g = ns('g', { transform: `translate(${pos[0]} ${pos[1]}) scale(.62)`, class: 'dishcoin', 'aria-hidden': 'true', 'pointer-events': 'none' }, dishG);
      g.innerHTML = PR.coin(c, { shade: false });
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
      const x = PGL ? purseAt[0] + 44 * PGL.k + (n % 5) * PGL.pitchX : purseAt[0] + 44 + (n % 5) * 76;
      const y = PGL ? purseAt[1] + 44 * PGL.k + Math.floor(n / 5) * PGL.pitchY : purseAt[1] + 44 + Math.floor(n / 5) * 72;
      const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': `${c.v} coin in the till`, class: 'coinpiece' }, coinLayer);
      const hit = PGL ? art.px(MIN_PX + 2) : Math.max(art.px(64), 70);
      g.innerHTML = `<rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><g transform="scale(${PGL ? PGL.k : 1})"><circle class="sel" r="${COIN[c.v].r + 9}" fill="none" stroke="${P.cobalt}" stroke-width="5" stroke-dasharray="9 6"/>${PR.coin(c.v)}</g>`;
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
    if (PXL) {
      // the tape, or the chosen sale with its scale, stamps and till: never both on a small window
      const detail = selected >= 0;
      tape.style.display = detail ? 'none' : '';
      for (const n of [baseG, beamG, panL, panR, purseG, coinLayer]) n.style.display = detail ? '' : 'none';
      backTile.style.display = detail ? 'flex' : 'none';
    }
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
      node = step.delta > 0 ? coinLayer.querySelector(`[data-piece^="coin:${step.coin}:"]`) : dishG.querySelector('.dishcoin');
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
