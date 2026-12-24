// The lemonade jug (p04-p07, p12, p13): a glass jug with marks at every cup, a crate of lemons, a bowl of sugar, a
// ewer of water, a tasting cup and a taster whose face tells her what the jug needs. Colour is strength.
import * as mix from '../engines/mix.js';
import { P } from '../art/palette.js';
import * as PR from '../art/props.js';
import { GEOM } from '../art/world.js';
import { placePerson, placeCat } from './figures.js';
import { svgEl } from './stage.js';
import { createDrag } from './drag.js';
import { bindPress } from '../../../press.js';
import { tween, ease } from '../../../kit/motion.js';
import { L } from '../story.js';
import { boxShadow } from './shadows.js';
import { chapterOf } from '../puzzles.js';
import { CAST } from '../../../cast.js';
import { mixLayout } from './mixgeom.js';
import { MIN_PX } from './geom.js';

// Layouts in art units. Jug x is the centre; base y is where the glass stands on the counter.
const LAY = {
  l: {
    one: { jugs: [{ x: 575, base: 618 }], crate: [190, 650], bowl: [290, 655], ewer: [385, 650], tray: [575], cup: [{ x: 800, y: 650 }], card: [330, 168], glasses: [820, 700] },
    two: { jugs: [{ x: 360, base: 614 }, { x: 840, base: 614 }], crate: [600, 662], bowl: [540, 606], ewer: [662, 604], tray: [360, 840], cup: [{ x: 232, y: 604 }, { x: 968, y: 604 }], card: [330, 168], glasses: [520, 700] },
  },
  p: {
    one: { jugs: [{ x: 450, base: 700 }], crate: [120, 800], bowl: [240, 806], ewer: [770, 796], tray: [450], cup: [{ x: 700, y: 706 }], card: [325, 225], glasses: [260, 860] },
    two: { jugs: [{ x: 265, base: 648 }, { x: 635, base: 648 }], crate: [170, 862], bowl: [300, 866], ewer: [720, 856], tray: [265, 635], cup: [{ x: 104, y: 664 }, { x: 796, y: 664 }], card: [325, 225], glasses: [330, 880] },
  },
};
const JUGHALF = 100;
const TASTE_LINE = { sour: 'taste.sour', sweet: 'taste.sweet', weak: 'taste.weak', strong: 'taste.strong', good: 'taste.good' };

export function jugView(shell, props) {
  const { app, scene, stage, run } = shell;
  const { puzzle } = run;
  const d = puzzle.data;
  const G = GEOM[app.o];
  const art = stage.art;
  const two = d.jugs.length === 2;
  const baseLay = LAY[app.o][two ? 'two' : 'one'];
  // a phone (upright, or on its side): the picture is too small for its own layout, so the pieces are placed in window
  // pixels inside the free space and handed over in the picture's units
  const PX = shell.lay.play && art.s < 0.62 ? mixLayout(art, shell.lay.play, two) : null;
  const lay = PX ? { ...baseLay, jugs: PX.jugs.map((j) => ({ x: j.x, base: j.base })), glasses: PX.glasses } : baseLay;
  const hitPx = PX ? PX.T : MIN_PX + 2;
  const back = stage.back;
  const front = stage.front;
  const ns = (name, attrs = {}, parent = front) => svgEl(name, attrs, parent);

  // people: the tasters stand where Audrey and the guest stood; in p07 Daddy and Mia flank the table
  const left = two ? placePerson(back, d.jugs[0].taster, 'idle', { x: G.audreyX, y: G.back + 10, k: G.fig * 0.96 }) : placePerson(back, 'audrey', 'idle', { x: G.audreyX, y: G.back + 10, k: G.fig * 0.96 });
  const right = placePerson(back, d.jugs[two ? 1 : 0].taster, 'idle', { x: G.guestX, y: G.back + 10, k: G.fig * 0.96 });
  const tasters = two ? [left, right] : [right];
  const limone = placeCat(front, 'watch', { x: app.o === 'l' ? 28 : 34, y: app.o === 'l' ? 612 : 810, k: 0.6 });

  // the card on the wall
  const cardG = ns('g', { transform: `translate(${lay.card[0]} ${lay.card[1]})`, role: 'img', 'aria-label': d.card === 'rosa' ? 'Rosa\'s card: one lemon, one sugar, three cups' : 'Taste card', 'data-name': 'card' });
  const pics = (j, scale = 1) => {
    const [a, b] = j.ratio;
    const lem = (n, x, y) => Array.from({ length: Math.min(n, 4) }, (_, i) => `<g transform="translate(${x + i * 34} ${y}) scale(.62)">${PR.lemon(0.9, { leaf: false })}</g>`).join('');
    const sp = (n, x, y) => Array.from({ length: Math.min(n, 4) }, (_, i) => `<g transform="translate(${x + i * 34} ${y}) scale(.62)">${PR.spoon()}</g>`).join('');
    const cups = (n, x, y) => Array.from({ length: Math.min(n, 4) }, (_, i) => `<g transform="translate(${x + i * 30} ${y}) scale(.46)">${PR.waterCup()}</g>`).join('');
    return `<g transform="translate(26 70)">${lem(a, 12, 8)}<text x="${16 + Math.min(a, 4) * 34}" y="14" font-family="Andika, sans-serif" font-weight="700" font-size="24" fill="${P.cobaltDeep}">:</text>${sp(b, 20 + Math.min(a, 4) * 34, 4)}</g><g transform="translate(26 124)">${lem(1, 12, 4)}<text x="40" y="12" font-family="Andika, sans-serif" font-weight="700" font-size="22" fill="${P.cobaltDeep}">=</text>${cups(j.cpl, 62, 2)}</g>`;
  };
  if (d.card === 'rosa') {
    const j = { ratio: [1, 1], cpl: 3 };
    cardG.innerHTML = PR.card("Rosa's card", []) + pics(j);
    if (!two) cardG.setAttribute('transform', `translate(${lay.card[0] - 20} ${lay.card[1]}) scale(1.12)`);
  } else {
    const j = d.jugs[0];
    cardG.innerHTML = PR.card(`${CAST[j.taster]?.name || ''}'s taste`, []) + pics(j);
    if (!two) cardG.setAttribute('transform', `translate(${lay.card[0] - 20} ${lay.card[1]}) scale(1.12)`);
  }
  // in the Stand Lab the Scale and Jug tabs hang over the top of the picture, so the card steps down out of their way
  if (props.cardDy && !two) {
    const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/.exec(cardG.getAttribute('transform'));
    if (m) cardG.setAttribute('transform', `translate(${m[1]} ${Number(m[2]) + props.cardDy}) scale(${m[3]})`);
  }
  if (two) cardG.setAttribute('aria-label', 'Taste cards: Daddy likes it sharp, Mia likes it sweet');
  const cardG2 = two ? ns('g', { transform: `translate(${app.o === 'l' ? 640 : 330} ${app.o === 'l' ? 168 : 40 + 225 + 190})`, role: 'img', 'aria-label': 'Mia taste card' }) : null;
  if (two) {
    cardG.innerHTML = PR.card("Daddy's taste", []) + pics(d.jugs[0]);
    cardG2.innerHTML = PR.card("Mia's taste", []) + pics(d.jugs[1]);
    if (app.o === 'p') {
      cardG.setAttribute('transform', 'translate(300 225) scale(.62)');
      cardG2.setAttribute('transform', 'translate(300 335) scale(.62)');
    } else {
      cardG.setAttribute('transform', `translate(${lay.card[0] - 70} ${lay.card[1]}) scale(.9)`);
      cardG2.setAttribute('transform', `translate(${lay.card[0] + 190} ${lay.card[1]}) scale(.9)`);
    }
  }

  if (PX) {
    const put = (node, r) => node.setAttribute('transform', `translate(${r.x} ${r.y}) scale(${r.w / 250})`);
    put(cardG, PX.cards[0]);
    if (two && cardG2) put(cardG2, PX.cards[1]);
  }

  // the supply: sprites that are dragged, standing on their things
  const sp = PX?.sprites;
  const cx = PX ? [sp.lemon[0], sp.lemon[1] + 70 * 0.55 - 12] : lay.crate;
  const bx = PX ? [sp.sugar[0] - 4, sp.sugar[1] + 74 * 0.55 - 12] : lay.bowl;
  const ex = PX ? [sp.water[0] - 4, sp.water[1] + 62 * 0.55 - 12] : lay.ewer;
  const ks = PX ? 0.55 : 1;
  const crateG = ns('g', { transform: `translate(${cx[0]} ${cx[1]}) scale(${ks})` });
  const bowlG = ns('g', { transform: `translate(${bx[0]} ${bx[1]}) scale(${ks})` });
  const ewerG = ns('g', { transform: `translate(${ex[0]} ${ex[1]}) scale(${ks})` });
  const supplyLayer = ns('g', { class: 'supply' });
  const drag = createDrag({
    svg: front, art, sfx: app.sfx,
    onDrop: (piece, target) => {
      if (!shell.active()) return false;
      const jug = Number(target.id.split(':')[1]);
      return addTo(jug, piece.data.what);
    },
    onTap: () => shell.active(),
  });

  // jugs, targets, trays and tasting cups
  lay.jugs.forEach((jp) => boxShadow(front, chapterOf(puzzle.id)?.n || 2, { x: jp.x, base: jp.base, w: 150, h: 250 }));
  const jugs = lay.jugs.map((jp, i) => {
    const g = ns('g', { transform: `translate(${jp.x} ${jp.base})`, role: 'img', 'aria-label': 'Jug' });
    const hr = PX ? { x: PX.jugs[i].hit.x - jp.x, y: PX.jugs[i].hit.y - jp.base, w: PX.jugs[i].hit.w, h: PX.jugs[i].hit.h } : { x: -JUGHALF, y: -270, w: JUGHALF * 2, h: 280 };
    const hit = ns('rect', { x: hr.x, y: hr.y, width: hr.w, height: hr.h, fill: 'transparent', 'pointer-events': 'all', 'data-name': `jug:${i}` }, g);
    hit.removeAttribute('data-name');
    const art_ = ns('g', {}, g);
    drag.target(hit, { id: `jug:${i}`, accepts: (p) => p.id.startsWith('ing:') });
    hit.setAttribute('data-target', `jug:${i}`);
    return { g, art: art_, hit, shown: { cups: 0 }, base: jp.base, x: jp.x };
  });
  const trays = lay.jugs.map((jp, i) => {
    const tp = baseLay.tray[i] ?? jp.x;
    const g = ns('g', { transform: PX ? 'translate(0 0)' : `translate(${tp - 152} ${lay.jugs[i].base + 8})` });
    return { g };
  });
  const cupAt = PX ? PX.cups.map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h - 14 - 0 + 0 })) : lay.cup;
  const cups = cupAt.map((cp, i) => {
    const g = ns('g', { transform: `translate(${cp.x} ${cp.y})`, 'data-name': `taste:${i}`, role: 'button', tabindex: 0, 'aria-label': two ? `Taste ${CAST[d.jugs[i].taster].name}'s jug` : 'Taste the jug' });
    const hit = PX ? PX.cups[i].w : Math.max(art.px(70), 92);
    g.innerHTML = `<rect x="${-hit / 2}" y="${-hit + 14}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${PR.tastingCup(true)}<text x="0" y="-66" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="22" fill="${P.cobaltDeep}">Taste</text>`;
    bindPress(g, () => taste(i));
    front.append(g);
    return g;
  });

  const spriteAt = (what, x, y, home) => {
    const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': `${what}`, class: 'ingpiece' }, supplyLayer);
    const hit = PX ? art.px(hitPx) : Math.max(art.px(72), 88);
    const inner = what === 'lemon' ? `<g transform="scale(1.1)">${PR.lemon(1.05, { seed: 2 })}</g>` : what === 'sugar' ? PR.spoon() : PR.waterCup();
    g.innerHTML = `<circle class="sel" r="${hit * 0.55}" fill="none" stroke="${P.cobalt}" stroke-width="5" stroke-dasharray="9 6"/><rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${inner}`;
    drag.piece(g, { id: `ing:${what}`, home: home || [x, y], clone: true, keep: true, data: { what } });
    return g;
  };

  function drawSupply(st) {
    const rem = mix.remaining(puzzle, st);
    const capL = d.cap.L;
    crateG.innerHTML = PR.crate(rem.L);
    bowlG.innerHTML = PR.bowl(d.cap.S ? rem.S / d.cap.S : 0);
    ewerG.innerHTML = PR.ewer(d.cap.W ? rem.W / d.cap.W : 0);
    supplyLayer.replaceChildren();
    drag.clear();
    jugs.forEach((j, i) => drag.target(j.hit, { id: `jug:${i}`, accepts: (p) => p.id.startsWith('ing:') }));
    // the sprites ride above their things; an empty one is drawn faint but stays tappable (it wobbles)
    const lemonSprite = PX ? spriteAt('lemon', sp.lemon[0], sp.lemon[1]) : spriteAt('lemon', cx[0], cx[1] - 70);
    const sugarSprite = PX ? spriteAt('sugar', sp.sugar[0], sp.sugar[1]) : spriteAt('sugar', bx[0] + 4, bx[1] - 74);
    const waterSprite = PX ? spriteAt('water', sp.water[0], sp.water[1]) : spriteAt('water', ex[0] + 4, ex[1] - 62);
    lemonSprite.style.opacity = rem.L > 0 ? 1 : 0.35;
    sugarSprite.style.opacity = rem.S > 0 ? 1 : 0.35;
    waterSprite.style.opacity = rem.W > 0 ? 1 : 0.35;
    void capL;
  }

  function drawJug(i, st, animate = false) {
    const j = jugs[i];
    const jug = st.jugs[i];
    const toCups = Math.min(12, jug.W);
    const colour = mix.color(jug);
    const sugar = jug.S;
    const paint = (cups) => {
      j.art.innerHTML = PR.jugGlass({ cups, color: colour, sugar, label: true });
    };
    if (animate && j.shown.cups !== toCups && !reduced) {
      const from = j.shown.cups;
      tween({ from, to: toCups, duration: 600, ease: ease.smooth, onUpdate: (v) => paint(v) });
    } else paint(toCups);
    j.shown.cups = toCups;
    j.g.setAttribute('aria-label', `Jug: ${jug.L} lemons, ${jug.S} sugar, ${jug.W} cups of water`);
    // the recipe tray under the jug: three chips; tapping one takes a unit back out
    const t = trays[i].g;
    t.replaceChildren();
    ['lemon', 'sugar', 'water'].forEach((what, k) => {
      const n = what === 'lemon' ? jug.L : what === 'sugar' ? jug.S : jug.W;
      const cr = PX?.chips[i][k];
      const ck = cr ? Math.min(cr.w / 96, cr.h / 76) : 1;
      const chipG = ns('g', { transform: cr ? `translate(${cr.x} ${cr.y}) scale(${ck})` : `translate(${k * 104} 0)`, role: 'button', tabindex: 0, 'aria-label': `Take one ${what === 'water' ? 'cup of water' : what} out of the jug. Now ${n}.`, 'data-name': `chip:${i}:${what}` }, t);
      chipG.innerHTML = PR.chip(what, n);
      const hit = ns('rect', { x: 0, y: 0, width: cr ? cr.w / ck : 96, height: cr ? cr.h / ck : Math.max(76, art.px(64)), fill: 'transparent', 'pointer-events': 'all' }, chipG);
      void hit;
      bindPress(chipG, () => {
        if (!shell.active()) return;
        const nx = mix.remove(puzzle, shell.state(), i, what);
        if (nx !== shell.state()) {
          app.sfx.coinBack();
          shell.setState(nx);
        }
      });
    });
  }

  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let tasteTimers = [];

  function addTo(jug, what) {
    const st = shell.state();
    const n = mix.add(puzzle, st, jug, what);
    if (n === st) {
      // an empty crate wobbles and stays empty
      const g = supplyLayer.querySelector(`[data-piece="ing:${what}"]`);
      g?.animate?.([{ transform: g.getAttribute('transform') }, { transform: `${g.getAttribute('transform')} rotate(6)` }, { transform: `${g.getAttribute('transform')} rotate(-6)` }, { transform: g.getAttribute('transform') }], { duration: 280 });
      return false;
    }
    if (what === 'lemon') app.sfx.squeeze();
    else if (what === 'sugar') app.sfx.sugar();
    else app.sfx.water();
    (tasters[jug] || tasters[0]).set(two ? 'thinking' : 'idle');
    shell.setState(n, { added: { jug, what } });
    return true;
  }

  function taste(i) {
    if (!shell.active()) return;
    const st = shell.state();
    const t = mix.taste(puzzle, st, i);
    const who = tasters[i];
    app.sfx.sip();
    who.set(t);
    scene.scope.later(() => app.sfx.taste(t), 120);
    app.say(TASTE_LINE[t]);
    tasteTimers.forEach((x) => scene.scope.clear(x));
    tasteTimers.push(scene.scope.later(() => who.set('idle'), 3000));
  }

  function refresh(info = {}) {
    const st = shell.state();
    drawSupply(st);
    jugs.forEach((_, i) => drawJug(i, st, !!info.added || !!info.undone));
    shell.setPrimaryDim(!mix.solved(puzzle, st));
    if (info.added) {
      // a quick drop falls into the jug
      const j = jugs[info.added.jug];
      const drop = ns('circle', { cx: j.x, cy: j.base - 250, r: 9, fill: info.added.what === 'sugar' ? '#FFFFFF' : info.added.what === 'lemon' ? P.lemon : '#8FD3F2', 'pointer-events': 'none' });
      drop.animate?.([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(200px)', opacity: 0.2 }], { duration: 350, easing: 'ease-in' }).finished?.then(() => drop.remove()).catch(() => drop.remove());
      scene.scope.later(() => drop.remove(), 500);
    }
  }

  // ---- the action: pour into glasses -----------------------------------------------------------------------
  let pouring = false;
  function primary() {
    if (pouring) return;
    const st = shell.state();
    const verdicts = d.jugs.map((_, i) => mix.judge(puzzle, st, i));
    if (verdicts.every((v) => v === 'good')) return pour(st);
    const bad = verdicts.findIndex((v) => v !== 'good');
    const v = verdicts[bad];
    if (v === 'few') app.say('mix.more');
    else if (v === 'many') app.say('mix.less');
    else app.say('early.mix');
    pulse(`taste:${Math.max(0, bad)}`);
  }

  function pour(st) {
    pouring = true;
    app.S.phase = 'handing';
    shell.commitSolved();
    const total = d.jugs.reduce((s, _, i) => s + st.jugs[i].W, 0);
    const glasses = ns('g', { class: 'glasses' });
    const n = Math.min(12, total);
    const [gx, gy] = lay.glasses;
    app.sfx.pour(n);
    for (let i = 0; i < n; i += 1) {
      const x = gx + (i % 6) * 40 + (app.o === 'p' ? 0 : 0);
      const y = gy - Math.floor(i / 6) * 20;
      const t = ns('g', { transform: `translate(${x} ${y})`, opacity: 0 }, glasses);
      t.innerHTML = PR.tumbler(mix.color(st.jugs[Math.min(i, st.jugs.length - 1)]));
      scene.scope.later(() => { t.setAttribute('opacity', 1); t.animate?.([{ transform: `translate(${x}px, ${y - 20}px)`, opacity: 0 }, { transform: `translate(${x}px, ${y}px)`, opacity: 1 }], { duration: 160 }); }, 500 + i * 120);
    }
    jugs.forEach((j, i) => {
      const from = j.shown.cups;
      tween({ from, to: 0, duration: 700 + n * 80, ease: ease.smooth, onUpdate: (v) => { j.art.innerHTML = PR.jugGlass({ cups: v, color: mix.color(st.jugs[i]), sugar: 0, label: true }); } });
    });
    tasters.forEach((t) => t.set('sip'));
    scene.scope.later(() => {
      tasters.forEach((t) => t.set('good'));
      app.S.phase = 'play';
      pouring = false;
      shell.solved();
    }, 900 + n * 130);
  }

  // ---- hints --------------------------------------------------------------------------------------------------
  function pulse(name) {
    if (!name) return;
    let node = null;
    let attrs = { r: 60 };
    if (name.startsWith('taste:')) {
      node = cups[Number(name.split(':')[1])] || cups[0];
      attrs = { cx: 0, cy: -24, r: 56 };
    }
    if (!node) return;
    const ring = svgEl('circle', { ...attrs, class: 'pulse-ring' }, node);
    scene.scope.later(() => ring.remove(), 4400);
    const t = Number(name.split(':')[1]) || 0;
    tasters[t]?.set('thinking');
    scene.scope.later(() => tasters[t]?.set('idle'), 2400);
  }
  function glow(step) {
    if (!step) return;
    let node = null;
    if (step.do === 'add') node = supplyLayer.querySelector(`[data-piece="ing:${step.what}"]`);
    else if (step.do === 'remove') node = trays[step.jug]?.g.querySelector(`[data-name="chip:${step.jug}:${step.what}"]`);
    if (!node) return;
    const ring = svgEl('circle', { r: 62, class: 'pulse-ring' }, node);
    if (step.do === 'remove') ring.setAttribute('transform', 'translate(56 38)');
    scene.scope.later(() => ring.remove(), 4400);
  }
  async function perform(step) {
    if (!step || step.do === 'press') return;
    if (step.do === 'add') {
      const node = supplyLayer.querySelector(`[data-piece="ing:${step.what}"]`);
      if (node) {
        const ghost = node.cloneNode(true);
        ghost.removeAttribute('data-piece');
        front.append(ghost);
        const j = jugs[step.jug];
        await drag.fly(ghost, [j.x, j.base - 200], 600);
        ghost.remove();
      }
      addTo(step.jug, step.what);
    } else if (step.do === 'remove') {
      const nx = mix.remove(puzzle, shell.state(), step.jug, step.what);
      app.sfx.coinBack();
      shell.setState(nx);
    }
  }

  refresh();
  return {
    refresh,
    primary,
    tipOut() {
      let st = shell.state();
      for (let i = 0; i < st.jugs.length; i += 1) st = mix.tipOut(puzzle, st, i);
      if (st !== shell.state()) {
        app.sfx.water();
        shell.setState(st);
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
      return { jugs: st.jugs.map((j, i) => ({ ...j, taste: mix.taste(puzzle, st, i), judge: mix.judge(puzzle, st, i) })), remaining: mix.remaining(puzzle, st), solved: mix.solved(puzzle, st) };
    },
    destroy() {
      drag.destroy();
    },
  };
}
