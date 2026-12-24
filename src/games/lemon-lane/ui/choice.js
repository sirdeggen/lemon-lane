// The story's choices: a thirsty fiddler with no coin, a stray silver coin, a fair price. Two or three painted
// tiles of equal weight. Tap to choose, tap again to decide, so nothing is chosen by accident. Every choice can be mended.
import { createStage, svgEl } from './stage.js';
import { placeCat } from './figures.js';
import { tileQuad, quadMatrix } from './lane.js';
import { derived } from '../save.js';
import { storyTile } from '../tiles.js';
import { tileGroup } from '../art/tile.js';
import { placePerson } from './figures.js';
import { tile, signBoard, el, place } from './kit.js';
import { topBar } from './bar.js';
import { icon } from '../art/icons.js';
import { person } from '../art/people.js';
import * as PR from '../art/props.js';
import { P } from '../art/palette.js';
import { L } from '../story.js';
import { LIGHTS } from '../art/palette.js';
import { bindPress } from '../../../press.js';

const sign = (n) => `<g><rect x="30" y="14" width="140" height="92" rx="10" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="6"/><rect x="30" y="14" width="140" height="16" rx="8" fill="${P.lemon}"/><text x="100" y="86" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="58" fill="${P.cobaltDeep}">${n}</text><path d="M60 106v34M140 106v34" stroke="#6B4A2E" stroke-width="6"/></g>${Array.from({ length: Math.min(n, 6) }, (_, i) => `<g transform="translate(${34 + i * 26} 150) scale(.42)">${PR.coin(1, { shade: false })}</g>`).join('')}`;

const PICS = {
  give: `<g transform="translate(100 96)"><g transform="translate(-16 -30) rotate(-52)">${PR.ewer(1)}</g><path d="M-34 -2Q-30 22 -26 54" stroke="#8FD3F2" stroke-width="7" fill="none" stroke-linecap="round"/><g transform="translate(-22 76) scale(1.2)">${PR.tumbler()}</g></g>`,
  wait: `<g transform="translate(100 90)"><path d="M-44 36Q-52 -6 -40 -34Q-34 -46 -26 -34V-4M-26 -42Q-24 -62 -14 -52V-8M-14 -56Q-8 -72 2 -60V-6M2 -52Q10 -66 18 -52V-2M18 -30Q26 -42 32 -30L28 16Q22 48 -4 54Q-34 54 -44 36Z" fill="${P.skin}" stroke="${P.skinShade}" stroke-width="3" stroke-linejoin="round"/><path d="M-30 20Q-4 30 24 14" stroke="${P.skinShade}" stroke-width="3" fill="none" opacity="0.7"/></g>`,
  ran: `<g transform="translate(100 82) scale(.5) translate(-100 -180)">${person('audrey', 'run')}</g><path d="M10 164H48M18 150H44" stroke="${P.cobaltLight}" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`,
  jar: `<g transform="translate(100 150)">${PR.jar(true)}</g>`,
  low: sign(1),
  fair: sign(2),
  high: sign(6),
};
const BEATS = {
  fiddler: {
    intro: ['c2.f1', 'c2.f2', 'c2.f3'],
    choices: [{ id: 'give', line: 'c2.f.give', pic: 'give' }, { id: 'wait', line: 'c2.f.wait', pic: 'wait' }],
    cast: [['tomas', 'thirsty']],
  },
  coin: {
    intro: ['c3.s1', 'c3.s2', 'c3.s3'],
    // the kind way sits on the right here and on the left in the fiddler's beat, so no side is the "good" side
    choices: [{ id: 'jar', line: 'c3.s.jar', pic: 'jar' }, { id: 'run', line: 'c3.s.run', pic: 'ran' }],
    cast: [['bella', 'idle']],
  },
  price: {
    intro: ['c4.p1', 'c4.p2', 'c4.p3'],
    choices: [{ id: 'low', text: '1 coin', aria: 'One coin for a glass', pic: 'low' }, { id: 'fair', text: '2 coins', aria: 'Two coins for a glass', pic: 'fair' }, { id: 'high', text: '6 coins', aria: 'Six coins for a glass', pic: 'high' }],
    cast: [['tristan', 'shrug']],
  },
  price2: {
    intro: ['c5.price'],
    choices: [{ id: 'high', text: '6 coins', aria: 'Six coins for a glass', pic: 'high' }, { id: 'low', text: '1 coin', aria: 'One coin for a glass', pic: 'low' }, { id: 'fair', text: '2 coins', aria: 'Two coins for a glass', pic: 'fair' }],
    cast: [['rosa', 'kind-stern']],
  },
};
const AFTER = {
  give: [['c2.f.give.1', 0], ['c2.f.give.2', 2700], ['c2.f.give.3', 5400]],
  wait: [['c2.f.wait.1', 0], ['c2.f.wait.2', 2700], ['c2.f.wait.3', 5400]],
  run: [['c3.s.run.1', 0], ['c3.s.run.2', 2800], ['c3.s.run.3', 5600]],
  jar: [['c3.s.jar.1', 0]],
  fair: [['c4.p.fair.1', 0], ['c4.p.fair.2', 2600]],
  low: [['c4.p.low.1', 0], ['c4.p.low.2', 2600]],
  high: [['c4.p.high.1', 0], ['c4.p.high.2', 2400], ['c4.p.high.3', 4800]],
};

export function choiceView(app, scene, props) {
  const { w, h } = app;
  const beat = BEATS[props.beat] || BEATS.fiddler;
  const lay = app.layout('choice');
  const chNo = { fiddler: 2, coin: 3, price: 4, price2: 5 }[props.beat] || 2;
  const stage = createStage(scene.el, { ch: chNo, w, h, kind: 'ground' });
  scene.el.prepend(el('div', 'sky-fallback'));
  const land = app.o === 'l';
  // the pavement she has laid so far runs across the foreground, and Limone sleeps in the sun on it
  const laid = svgEl('g', { 'pointer-events': 'none', class: 'pavement' }, stage.back);
  for (const n of derived(app.save).tiles) {
    const g = svgEl('g', { transform: quadMatrix(tileQuad(app.o, n)) }, laid);
    g.innerHTML = tileGroup(storyTile(n), 64, { seed: n });
  }
  placeCat(stage.back, 'sleep', { x: land ? 610 : 430, y: land ? 690 : 800, k: 0.7 });
  const audreyG = placePerson(stage.back, 'audrey', 'idle', { x: land ? 200 : 150, y: land ? 740 : 820, k: land ? 1.32 : 1.25, bust: false, light: LIGHTS[chNo - 1] });
  const guests = beat.cast.map(([id, state]) => placePerson(stage.back, id, state, { x: land ? 1000 : 750, y: land ? 740 : 820, k: land ? 1.32 : 1.25, bust: false, light: LIGHTS[chNo - 1] }));
  const sg = signBoard(scene.el, lay, { onRepeat: () => app.repeat(), w, h });
  app.setSign(sg);
  topBar(app, scene, lay, { lane: false });

  // the lines before the choice, read one after another
  let step = 0;
  const intro = beat.intro;
  let tiles = [];
  let picked = null;
  let done = false;
  const showIntro = () => {
    app.say(intro[step]);
    if (step < intro.length - 1) scene.scope.later(() => { step += 1; showIntro(); }, 3000);
    else scene.scope.later(showChoices, 1200);
  };

  function showChoices() {
    const rects = beat.choices.length === 2 ? [lay.choiceA, lay.choiceB] : [lay.choiceA, lay.choiceB, lay.choiceC];
    // two choices sit centred
    if (beat.choices.length === 2) {
      const gap = lay.choiceB.x - (lay.choiceA.x + lay.choiceA.w);
      const total = 2 * lay.choiceA.w + gap;
      const x0 = lay.choiceA.x + (3 * lay.choiceA.w + 2 * gap - total) / 2;
      rects[0] = { ...lay.choiceA, x: Math.round(x0) };
      rects[1] = { ...lay.choiceA, x: Math.round(x0 + lay.choiceA.w + gap) };
    }
    beat.choices.forEach((c, i) => {
      const text = c.text || L(c.line).text;
      const b = el('button', 'choice', { type: 'button', 'data-name': `choice:${'abc'[i]}`, 'aria-label': c.aria || text });
      place(b, rects[i]);
      b.innerHTML = `<svg viewBox="0 0 200 170" aria-hidden="true">${PICS[c.pic]}</svg><span>${text}</span>`;
      bindPress(b, () => press(i, b));
      scene.el.append(b);
      tiles.push(b);
    });
  }

  function press(i, b) {
    if (!app.inputReady || done) return;
    app.sfx.tap();
    if (picked !== i) {
      picked = i;
      tiles.forEach((t) => t.classList.toggle('picked', t === b));
      const c = beat.choices[i];
      app.say({ who: 'narrator', text: `${c.text ? c.aria : L(c.line).text}. Tap again to choose.` }, { silent: false });
      return;
    }
    decide(beat.choices[i]);
  }

  function decide(c) {
    done = true;
    tiles.forEach((t) => t.remove());
    tiles = [];
    const save = app.save;
    const ch = save.choices;
    if (props.beat === 'fiddler') {
      ch.fiddler = c.id === 'give' ? 'gave' : 'waited';
      ch.fiddlerPoured = c.id === 'give';
      if (c.id === 'give') guests[0].set('drinking');
      else guests[0].set('waiting');
      app.sfx.pour(1);
    } else if (props.beat === 'coin') {
      ch.coin = c.id === 'run' ? 'ran' : 'jar';
      ch.coinMended = c.id === 'run';
      if (c.id === 'run') {
        audreyG.set('run');
        audreyG.g.animate?.([{ transform: audreyG.g.getAttribute('transform') }, { transform: audreyG.g.getAttribute('transform').replace(/translate\(([\d.]+)/, (m, x) => `translate(${Number(x) + (land ? 760 : 520)}`) }], { duration: 2600, easing: 'ease-in-out', fill: 'forwards' });
        guests[0].set('glad');
      } else app.sfx.coinTink(5);
    } else {
      ch.price = c.id;
      guests[0].set(c.id === 'high' ? 'shrug' : 'glad');
      if (props.beat === 'price2' && c.id !== 'fair') app.say('c4.p.repaint', { silent: true });
    }
    app.commit();
    const lines = AFTER[c.id] || [];
    lines.forEach(([id, at]) => scene.scope.later(() => app.say(id), at));
    const last = lines.length ? lines[lines.length - 1][1] : 0;
    scene.scope.later(() => {
      app.syncAmbience();
      const next = tile(scene.el, { name: 'btn:next', icon: 'next', label: 'Next', rect: lay.next || (lay.sign.x + lay.sign.w + 200 < w ? { x: lay.sign.x + lay.sign.w + 12, y: lay.sign.y + 6, w: 168, h: 84 } : { x: w - 180 - app.ins.right, y: lay.sign.y - 94, w: 168, h: 84 }), primary: true, wide: !lay.next, onPress: () => {
        if (!app.inputReady) return;
        app.sfx.tap();
        app.silence();
        app.goTarget(props.then || { to: 'title' });
      } });
      next.api.glow();
    }, last + 3400);
  }

  showIntro();
  return { destroy: () => stage.destroy() };
}
