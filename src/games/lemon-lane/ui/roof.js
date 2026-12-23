// The roof terrace (p16, p17): read the evening sky (the cloud, the weathervane, Rosa's book), choose tomorrow's
// weather and how many jugs to stock, press Ready. The morning shows what really came, kindly.
import * as sky from '../engines/sky.js';
import { P } from '../art/palette.js';
import * as PR from '../art/props.js';
import { frame } from '../art/frame.js';
import { cloud, lantern as lanternArt, rgrad } from '../art/env.js';
import { warmPool } from './shadows.js';
import { blob, slab } from '../art/brush.js';
import { path, line, circle } from '../art/shapes.js';
import { placePerson, placeCat } from './figures.js';
import { svgEl } from './stage.js';
import { createDrag } from './drag.js';
import { bindPress } from '../../../press.js';
import { icon } from '../art/icons.js';
import { L } from '../story.js';

const LAY = {
  l: { cloud: [520, 250], vane: [880, 290], book: [30, 520], frame: [452, 652], tokens: [452, 520], pantry: [736, 520], shelf: [736, 676], rosa: [1124, 610], step: 76, table: [10, 462, 1040, 316] },
  p: { cloud: [400, 250], vane: [640, 290], book: [24, 556], frame: [470, 690], tokens: [470, 566], pantry: [90, 874], shelf: [490, 874], rosa: [790, 578], step: 82, table: [8, 510, 884, 456] },
};
const NIGHT = '#B8C6F0';

/**
 * The boxes of what stands on Rosa's roof table, in art units, per orientation: the book, the weather tokens with their
 * label, the "Tomorrow" frame with its label, the pantry of jugs and the shelf of the stand. They must not touch one
 * another and must lie on the table (a test holds this).
 */
export function roofBoxes(o) {
  const A = LAY[o];
  const spread = o === 'l' ? 95 : 86;
  const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  return {
    table: box(A.table[0], A.table[1], A.table[0] + A.table[2], A.table[1] + A.table[3]),
    book: box(A.book[0], A.book[1], A.book[0] + (o === 'l' ? 380 : 420), A.book[1] + 244),
    weather: box(A.tokens[0], A.tokens[1] - 30 - 18, A.tokens[0] + 44 + 2 * spread + 46, A.tokens[1] + 36 + 46),
    tomorrow: box(A.frame[0], A.frame[1] - 40, A.frame[0] + 210, A.frame[1] + 118),
    pantry: box(A.pantry[0], A.pantry[1] - 38, A.pantry[0] + 44 + 3 * A.step + 41, A.pantry[1] + 44 + 41),
    shelf: box(A.shelf[0], A.shelf[1] - 38, A.shelf[0] + 44 + 3 * A.step + 41, A.shelf[1] + 48 + 41),
  };
}

function cloudArt(kind) {
  if (kind === 'cumulus') return `<g>${cloud(-130, 0, 260, 90, 7, { tint: '#E8EEFF', belly: '#8CA0D8', alpha: 1 })}${cloud(-70, -40, 170, 70, 9, { tint: '#F4F6FF', belly: '#9BB0E4', alpha: 1 })}</g>`;
  if (kind === 'stratus') return `<g>${[0, 1, 2].map((i) => path(slab(-170 + i * 18, -24 + i * 26, 340 - i * 30, 26, 11 + i, 13), ['#8D98B8', '#A2ACCA', '#7C88AA'][i])).join('')}${path(slab(-150, -34, 280, 14, 17, 7), '#B9C2DC', { opacity: 0.8 })}</g>`;
  return `<g>${path(blob(0, 20, 130, 54, 3), '#44507E')}${path(blob(-30, -34, 70, 66, 4), '#56649A')}${path(blob(26, -56, 60, 56, 5), '#6A79AE')}${path(blob(-6, -96, 40, 34, 6), '#8392C4')}${path(blob(70, -20, 70, 40, 7), '#4C5A8E')}${path(blob(-12, -110, 62, 18, 8), '#A5B2DA', { opacity: 0.85 })}${path('M-8 40L14 40L2 70L22 70L-14 118L-4 80L-20 80Z', P.lemon)}</g>`;
}

/** A painted wooden label plate: tile white inside a cobalt edge, the word in cobalt. `x` is its left edge, `y` its middle. */
const plank = (text, x, y, size = 21) => {
  const w = Math.round(text.length * size * 0.56 + 30);
  return `<g pointer-events="none" transform="translate(${x} ${y})"><rect x="3" y="-14" width="${w}" height="40" rx="7" fill="${P.shadow}" opacity=".3"/><rect y="-18" width="${w}" height="40" rx="7" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="3.5"/><rect x="4" y="-14" width="${w - 8}" height="6" rx="3" fill="${P.lemon}" opacity=".85"/><text x="${w / 2}" y="9" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="${size}" fill="${P.cobaltDeep}">${text}</text></g>`;
};

const weatherIcon = (w) => icon(w === 'sun' ? 'sun' : w === 'cloud' ? 'cloud' : 'rain', 58);

export function roofView(shell, props) {
  const { app, scene, stage, run } = shell;
  const { puzzle } = run;
  const d = puzzle.data;
  const art = stage.art;
  const A = LAY[app.o];
  const land = app.o === 'l';
  const front = stage.front;
  const back = stage.back;
  const ns = (name, attrs = {}, parent = front) => svgEl(name, attrs, parent);
  run.sceneIdx = Math.min(run.st.scene, d.scenes.length - 1);

  const rosa = placePerson(back, 'rosa', 'kind-stern', { x: A.rosa[0], y: A.rosa[1], k: 0.95, bust: true });
  const limone = placeCat(front, 'watch', { x: land ? 300 : 60, y: land ? 462 : 490, k: 0.5 });

  // a paper lantern on the railing lights the book and Rosa with warm light
  {
    const [lx, ly] = land ? [250, 395] : [500, 470];
    warmPool(front, { cx: land ? 280 : 450, cy: land ? 620 : 690, rx: land ? 380 : 400, ry: 200, alpha: 0.9 });
    const lg = ns('g', { 'pointer-events': 'none', class: 'roof-lantern' });
    // an iron bracket on the railing post, the lantern hanging from its arm
    lg.innerHTML = `<path d="M${lx + 62} ${ly + 110}V${ly - 74}H${lx}V${ly - 40}" stroke="#2B2468" stroke-width="6" fill="none" stroke-linejoin="round"/>${lanternArt(lx, ly, 1, '#F28C4B', true)}`;
  }

  // Rosa's roof table: a long plank top under the book, the weather tokens, the frame and the jugs, so that they stand on
  // something and not on the roof tiles; a lamp-warm edge and the soft shadow of everything on it
  {
    const [tx, ty, tw, th] = A.table;
    const wood = '#B98A4C';
    const tg = ns('g', { 'pointer-events': 'none', class: 'roof-table' });
    let t = path(slab(tx + 8, ty + 12, tw, th, 91, 12), P.shadow, { opacity: 0.38, style: 'mix-blend-mode:multiply' }) + path(slab(tx, ty, tw, th, 92, 12), '#7A5428') + path(slab(tx, ty - 4, tw, th - 8, 93, 12), wood);
    for (let i = 1; i < 5; i += 1) t += line(`M${tx + 14} ${ty - 4 + (th * i) / 5}H${tx + tw - 14}`, '#8E6A3A', 2.4, { opacity: 0.5 });
    t += path(slab(tx + 6, ty - 2, tw - 12, 12, 94, 5), '#E8BE78', { opacity: 0.85 }) + path(slab(tx + 6, ty + th - 20, tw - 12, 14, 95, 5), P.cobaltDeep, { opacity: 0.55 });
    t += rgrad(land ? 330 : 400, ty + th * 0.35, land ? 420 : 460, '#FFC866', 0.3);
    tg.innerHTML = t;
    // Limone sits on the table, in front of its top edge
    front.append(limone.g);
  }

  // sky window: cloud, vane and the two shores
  const skyG = ns('g', { class: 'evening' });
  const cloudG = ns('g', { transform: `translate(${A.cloud[0]} ${A.cloud[1]})`, role: 'button', tabindex: 0, 'aria-label': 'The cloud', 'data-name': 'clue:cloud' }, skyG);
  const vaneG = ns('g', { transform: `translate(${A.vane[0]} ${A.vane[1]})`, role: 'button', tabindex: 0, 'aria-label': 'The weathervane', 'data-name': 'clue:vane' }, skyG);
  const chalk = ns('g', { 'pointer-events': 'none' }, skyG);

  let missedScene = -1; // the evening whose morning did not match: its clue stays circled
  function drawSky(st) {
    const sc = d.scenes[Math.min(st.scene, d.scenes.length - 1)];
    const hit = `<rect x="-170" y="-130" width="340" height="270" fill="transparent" pointer-events="all"/>`;
    cloudG.innerHTML = hit + cloudArt(sc.cloud);
    // the vane: a post, a cross, and an arrow that points into the wind; the sea is on the left, the lane on the right
    const toSea = sc.vane === 'sea';
    vaneG.innerHTML = `<rect x="-60" y="-90" width="120" height="${land ? 220 : 240}" fill="transparent" pointer-events="all"/><path d="M-4 30V${land ? 186 : 214}" stroke="#2B2468" stroke-width="10" stroke-linecap="round"/><path d="M-26 40H26M0 14V66" stroke="#2B2468" stroke-width="5" stroke-linecap="round"/><g transform="scale(${toSea ? -1 : 1} 1)"><path d="M-48 -6L44 -6L44 -20L76 0L44 20L44 6L-48 6L-62 -10L-62 10Z" fill="${P.lemon}" stroke="#2B2468" stroke-width="3.4" stroke-linejoin="round" transform="translate(0 0)"/></g><circle r="8" fill="#2B2468"/>`;
    // the shores: a wave on the left, a house on the right, named
    const shore = (x, y, label, art_) => `<g transform="translate(${x} ${y})" pointer-events="none">${art_}${plank(label, -(label.length * 21 * 0.56 + 30) / 2, 52)}</g>`;
    skyG.querySelectorAll('.shore').forEach((n) => n.remove());
    const sea = ns('g', { class: 'shore' }, skyG);
    sea.innerHTML = shore(land ? 110 : 90, land ? 270 : 330, 'sea', `<path d="M-30 0Q-15 -16 0 0Q15 16 30 0" stroke="#E8EEFF" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-30 14Q-15 -2 0 14Q15 30 30 14" stroke="#9BC4F0" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    const home = ns('g', { class: 'shore' }, skyG);
    home.innerHTML = shore(land ? 1100 : 780, land ? 170 : 200, 'lane', `<path d="M-30 6L0 -24L30 6V32H-30Z" fill="#E8EEFF"/><path d="M-6 32V12H6V32Z" fill="${P.lemon}"/>`);
    chalk.replaceChildren();
    // after a morning that did not match, the clue is circled in chalk so she need not remember it
    if (st.tries > 0 && missedScene === st.scene) {
      const cl = ns('ellipse', { cx: A.cloud[0], cy: A.cloud[1] - 10, rx: 190, ry: 130, fill: 'none', stroke: '#7FD6F2', 'stroke-width': 5, 'stroke-dasharray': '2 0', opacity: 0.95 }, chalk);
      void cl;
      if (sky.clue(puzzle, st) === 'both') ns('ellipse', { cx: A.vane[0], cy: A.vane[1], rx: 100, ry: 70, fill: 'none', stroke: '#7FD6F2', 'stroke-width': 5, opacity: 0.95 }, chalk);
    }
  }
  bindPress(cloudG, () => fact(d.scenes[Math.min(shell.state().scene, d.scenes.length - 1)].cloud));
  bindPress(vaneG, () => fact('vane'));
  function fact(k) {
    app.sfx.tink(1760);
    app.say({ who: 'narrator', text: d.facts[k] });
  }

  // Rosa's book: three cloud pages and the history table
  const bookG = ns('g', { transform: `translate(${A.book[0]} ${A.book[1]})`, role: 'img', 'aria-label': "Rosa's weather book: puffy cumulus means a fair day, flat stratus a dull day, tall cumulonimbus rain. Sunny days sell nine glasses, cloudy six, rainy three." });
  const bw = land ? 380 : 420;
  const bh = 244;
  bookG.innerHTML = `<rect x="6" y="8" width="${bw}" height="${bh}" fill="${P.shadow}" opacity="0.34" style="mix-blend-mode:multiply"/><rect width="${bw}" height="${bh}" fill="${P.tile}"/>${frame(0, 0, bw, bh, 14)}<path d="M${bw / 2} 14V${bh - 14}" stroke="${P.cobalt}" stroke-width="4"/>`;
  const pages = ns('g', {}, bookG);
  const pg = [['cumulus', 'Cumulus'], ['stratus', 'Stratus'], ['cumulonimbus', 'Storm']];
  pg.forEach(([k, name], i) => {
    const g = ns('g', { transform: `translate(${bw * 0.25} ${52 + i * 56})`, role: 'button', tabindex: 0, 'aria-label': name, 'data-name': `page:${k}` }, pages);
    g.innerHTML = `<rect x="-100" y="-26" width="200" height="54" fill="transparent" pointer-events="all"/><g transform="translate(-66 6) scale(.19)">${cloudArt(k)}</g><text x="-18" y="10" font-family="Andika, sans-serif" font-weight="700" font-size="22" fill="${P.cobaltDeep}">${name}</text>`;
    bindPress(g, () => fact(k));
  });
  [['sun', 9], ['cloud', 6], ['rain', 3]].forEach(([w, glasses], i) => {
    const jugs = glasses / d.jugCups;
    const g = ns('g', { transform: `translate(${bw * 0.5 + 16} ${40 + i * 58})`, 'pointer-events': 'none' }, bookG);
    // one little jug picture for every jug (a jug is three glasses), the glasses in numerals before them
    g.innerHTML = `${weatherIcon(w).replace('width="58" height="58"', 'width="38" height="38"')}<text x="46" y="27" font-family="Andika, sans-serif" font-weight="700" font-size="21" fill="${P.cobaltDeep}">${glasses}</text>${Array.from({ length: jugs }, (_, j) => `<g transform="translate(${74 + j * 28} 6) scale(.5)">${icon('jugtoken', 48)}</g>`).join('')}`;
  });
  ns('text', { x: bw * 0.75 - 2, y: bh - 24, 'text-anchor': 'middle', 'font-family': 'Andika, sans-serif', 'font-weight': 700, 'font-size': 18, fill: P.cobalt }, bookG).textContent = '1 jug = 3 glasses';

  // "Tomorrow": the frame with a slot for the weather, and the three weather tokens; the pantry and the stand shelf for jugs
  const drag = createDrag({
    svg: front, art, sfx: app.sfx,
    onDrop: (piece, target) => {
      if (!shell.active()) return false;
      if (piece.id.startsWith('wx:') && target.id === 'slot') return chooseWeather(piece.data.w);
      if (piece.id.startsWith('jug:') && target.id === 'shelf') return chooseJugs(shell.state().jugs + 1);
      return false;
    },
    onTap: () => shell.active(),
  });
  const slotG = ns('g', { transform: `translate(${A.frame[0]} ${A.frame[1]})`, 'data-name': 'frame' });
  slotG.innerHTML = `${frame(0, 0, 210, 118, 12)}<rect x="12" y="12" width="186" height="94" fill="#EEF1F7"/><rect x="12" y="12" width="186" height="94" fill="${P.lemon}" opacity=".18"/>${plank('Tomorrow', 40, -22, 24)}`;
  const slot = ns('rect', { x: 12, y: 12, width: 186, height: 94, fill: 'transparent', 'pointer-events': 'all', 'data-target': 'slot' }, slotG);
  drag.target(slot, { id: 'slot', accepts: (p) => p.id.startsWith('wx:') });
  const slotFace = ns('g', { transform: 'translate(105 60)', 'pointer-events': 'none' }, slotG);
  const tokenRow = ns('g', {});
  ns('g', { 'pointer-events': 'none' }).innerHTML = plank('The weather', A.tokens[0] + 6, A.tokens[1] - 30, 20);
  const shelfG = ns('g', { transform: `translate(${A.shelf[0]} ${A.shelf[1]})` });
  const pantryG = ns('g', { transform: `translate(${A.pantry[0]} ${A.pantry[1]})` });
  const shelfLabel = (txt, x, y) => plank(txt, x, y - 26);
  const shelfHit = ns('rect', { x: 0, y: 0, width: 4 * A.step, height: 96, fill: 'transparent', 'pointer-events': 'all', 'data-target': 'shelf' }, shelfG);
  drag.target(shelfHit, { id: 'shelf', accepts: (p) => p.id.startsWith('jug:') });

  const jugToken = () => `<g><circle cx="2" cy="3" r="38" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/><circle r="38" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="4"/><g transform="translate(-22 -26) scale(.9)">${icon('jugtoken', 48)}</g><g transform="translate(-10 22) scale(.34)">${PR.tumbler().replace(/<ellipse[^>]*>/, '')}</g><g transform="translate(2 22) scale(.34)">${PR.tumbler().replace(/<ellipse[^>]*>/, '')}</g><g transform="translate(14 22) scale(.34)">${PR.tumbler().replace(/<ellipse[^>]*>/, '')}</g></g>`;

  function drawControls(st) {
    drag.clear();
    drag.target(slot, { id: 'slot', accepts: (p) => p.id.startsWith('wx:') });
    drag.target(shelfHit, { id: 'shelf', accepts: (p) => p.id.startsWith('jug:') });
    tokenRow.replaceChildren();
    ['sun', 'cloud', 'rain'].forEach((w, i) => {
      const x = A.tokens[0] + 44 + i * (land ? 95 : 86);
      const y = A.tokens[1] + 36;
      const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': `${w} for tomorrow`, 'data-name': `token:${w}` }, tokenRow);
      const hit = Math.max(art.px(72), 82);
      g.innerHTML = `<circle class="sel" r="46" fill="none" stroke="${P.lemon}" stroke-width="5" stroke-dasharray="9 6"/><rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><circle cx="2" cy="3" r="37" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/><circle r="37" fill="${P.tile}" stroke="${w === st.weather ? P.lemonDeep : P.cobalt}" stroke-width="${w === st.weather ? 6 : 4}"/><g transform="translate(-24 -24)">${weatherIcon(w).replace('width="58" height="58"', 'width="48" height="48"')}</g>`;
      drag.piece(g, { id: `wx:${w}`, home: [x, y], clone: true, keep: true, data: { w } });
    });
    // the pantry: jug tokens to take; the shelf: the jugs in the stand
    pantryG.innerHTML = shelfLabel('Pantry', 0, -12);
    for (let i = 0; i < 4; i += 1) {
      const x = A.pantry[0] + 44 + i * A.step;
      const y = A.pantry[1] + 44;
      const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': 'A jug with three glasses', 'data-name': `jug:${i}` }, tokenRow);
      const hit = Math.max(art.px(72), 82);
      g.innerHTML = `<circle class="sel" r="46" fill="none" stroke="${P.lemon}" stroke-width="5" stroke-dasharray="9 6"/><rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${jugToken()}`;
      if (i < 4 - st.jugs) drag.piece(g, { id: `jug:${i}`, home: [x, y], clone: true, keep: false, data: {} });
      else {
        g.setAttribute('opacity', 0.25);
        g.removeAttribute('data-name');
      }
    }
    shelfG.querySelectorAll('.slotjug').forEach((n) => n.remove());
    for (let i = 0; i < 4; i += 1) {
      const x = 44 + i * A.step;
      const g = ns('g', { transform: `translate(${x} 48)`, class: 'slotjug' }, shelfG);
      if (i < st.jugs) {
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', 'Take this jug off the shelf');
        g.setAttribute('data-name', `shelfjug:${i}`);
        const hit = Math.max(art.px(72), 82);
        g.innerHTML = `<rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${jugToken()}`;
        bindPress(g, () => shell.active() && chooseJugs(st.jugs - 1));
      } else g.innerHTML = `<circle r="38" fill="none" stroke="${P.tile}" stroke-width="3" stroke-dasharray="7 7" opacity="0.5"/>`;
    }
    shelfG.querySelectorAll('.shelflabel').forEach((n) => n.remove());
    const lab = ns('g', { class: 'shelflabel', 'pointer-events': 'none' }, shelfG);
    lab.innerHTML = shelfLabel('The stand', 0, -12);
    slotFace.innerHTML = st.weather ? `<g transform="translate(-35 -35)">${weatherIcon(st.weather).replace('width="58" height="58"', 'width="70" height="70"')}</g>` : `<circle r="30" fill="none" stroke="${P.cobalt}" stroke-width="3.5" stroke-dasharray="7 7" opacity=".7"/><path d="M0 -12V12M-10 2L0 12L10 2" fill="none" stroke="${P.cobalt}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
  }

  function chooseWeather(w) {
    const n = sky.pick(puzzle, shell.state(), w);
    if (n === shell.state()) return false;
    app.sfx.tink(1568);
    shell.setState(n);
    return true;
  }
  function chooseJugs(n) {
    const next = sky.setJugs(puzzle, shell.state(), n);
    if (next === shell.state()) return false;
    app.sfx.tink(2000);
    shell.setState(next);
    return true;
  }

  // ---- the night passes -------------------------------------------------------------------------------
  let working = false;
  async function primary() {
    if (working) return;
    const st = shell.state();
    if (!st.weather || (st.jugs === 0 && !st.weather)) {
      app.say('early.sky');
      return;
    }
    working = true;
    const c = sky.consequence(puzzle, st);
    const next = sky.press(puzzle, st);
    app.S.phase = 'handing';
    shell.commitSolved();
    await morning(c, st);
    app.S.phase = 'play';
    working = false;
    run.sceneIdx = Math.min(next.scene, d.scenes.length - 1);
    missedScene = c.fits ? -1 : st.scene;
    if (sky.solved(puzzle, next)) {
      shell.setState(next);
      rosa.set('laugh');
      shell.solved();
      return;
    }
    shell.setState(next);
    app.say(c.fits ? { who: 'narrator', text: d.scenes[next.scene] ? 'The next evening comes. Read the sky again.' : puzzle.done } : c.short ? 'sky.short' : c.extra ? 'sky.extra' : 'sky.other');
  }

  async function morning(c, st) {
    const o = document.createElement('div');
    o.className = 'morning';
    o.style.cssText = 'position:absolute;inset:0;z-index:30;opacity:0;pointer-events:none;background:linear-gradient(180deg,#F6A9A0 0%,#FBD7A8 45%,#BFEFE8 70%,#E9D5AE 100%)';
    const W = app.w;
    const H = app.h;
    const weather = c.weather;
    const jugs = st.jugs;
    const glasses = jugs * d.jugCups;
    const need = c.needed * d.jugCups;
    o.innerHTML = `<svg viewBox="0 0 800 500" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"><circle cx="400" cy="150" r="60" fill="#FFE27A"/><circle cx="400" cy="150" r="110" fill="#FFF1C0" opacity=".35"/>
<g transform="translate(300 90) scale(1.6)">${weatherIcon(weather).replace('width="58" height="58"', 'width="60" height="60"')}</g>
<rect x="80" y="330" width="640" height="26" rx="6" fill="#C9532E"/><rect x="80" y="330" width="640" height="8" rx="4" fill="#E0794B"/>
${Array.from({ length: Math.min(8, glasses) }, (_, i) => `<g transform="translate(${130 + i * 70} 330)">${PR.tumbler()}</g>`).join('')}
${Array.from({ length: Math.min(8, need) }, (_, i) => `<g transform="translate(${120 + i * 78} 460)" opacity="${i < glasses ? 1 : 0.9}"><circle cy="-70" r="22" fill="${P.skin}"/><path d="M-28 0Q-28 -50 0 -50Q28 -50 28 0Z" fill="${['#19B3B1', '#F2705A', '#F07AAA', '#E9B44C'][i % 4]}"/></g>`).join('')}</svg>`;
    scene.el.append(o);
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    app.sfx.page();
    await o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 120 : 900, fill: 'forwards' }).finished.catch(() => {});
    await new Promise((r) => scene.scope.later(r, reduced ? 200 : 2800));
    await o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 120 : 800, fill: 'forwards' }).finished.catch(() => {});
    o.remove();
  }

  function refresh() {
    const st = shell.state();
    drawSky(st);
    drawControls(st);
    shell.setPrimaryDim(!st.weather);
    run.sceneIdx = Math.min(st.scene, d.scenes.length - 1);
  }

  function pulse(name) {
    const mk = (cx, cy, rx, ry) => {
      const r = ns('ellipse', { cx, cy, rx, ry, class: 'pulse-ring' }, skyG);
      scene.scope.later(() => r.remove(), 4400);
    };
    const st = shell.state();
    mk(A.cloud[0], A.cloud[1] - 10, 190, 130);
    if (sky.clue(puzzle, st) === 'both') mk(A.vane[0], A.vane[1], 100, 70);
    void name;
  }
  function glow(step) {
    if (!step) return;
    const node = step.do === 'pick' ? tokenRow.querySelector(`[data-name="token:${step.weather}"]`) : step.do === 'jugs' ? (step.n > shell.state().jugs ? tokenRow.querySelector('[data-name^="jug:"]:not([opacity])') : shelfG.querySelector('.slotjug[data-name]')) : null;
    if (node) {
      const ring = svgEl('circle', { r: 50, class: 'pulse-ring' }, node);
      scene.scope.later(() => ring.remove(), 4400);
    }
  }
  async function perform(step) {
    if (!step || step.do === 'press') return;
    if (step.do === 'pick') {
      const node = tokenRow.querySelector(`[data-name="token:${step.weather}"]`);
      if (node) {
        const ghost = node.cloneNode(true);
        ghost.removeAttribute('data-piece');
        front.append(ghost);
        const r = slot.getBoundingClientRect();
        await drag.fly(ghost, art.toArt(r.left + r.width / 2, r.top + r.height / 2), 500);
        ghost.remove();
      }
      chooseWeather(step.weather);
    } else if (step.do === 'jugs') {
      chooseJugs(step.n);
    }
  }

  refresh();
  return {
    refresh,
    primary,
    highlight: pulse,
    glow,
    perform,
    catWiggle: () => {
      limone.set('wiggle');
      scene.scope.later(() => limone.set('watch'), 2600);
    },
    summary() {
      const st = shell.state();
      const sc = d.scenes[Math.min(st.scene, d.scenes.length - 1)];
      return { scene: st.scene, scenes: d.scenes.length, cloud: sc.cloud, vane: sc.vane, weather: st.weather, jugs: st.jugs, tries: st.tries, ready: sky.ready(puzzle, st), solved: sky.solved(puzzle, st) };
    },
    destroy() {
      drag.destroy();
    },
  };
}
