// The title: a living illustration of the stand at first light with the name lettered on the hanging sign.
import { createStage, svgEl, putSvg } from './stage.js';
import { placePerson, placeCat } from './figures.js';
import { tile, el, place, textWidth } from './kit.js';
import { topBar } from './bar.js';
import { GEOM } from '../art/scenes.js';
import { P } from '../art/palette.js';
import { continueLabel } from '../flow.js';
import { L } from '../story.js';
import { bindPress } from '../../../press.js';
import * as PR from '../art/props.js';
import { isCompactLandscape } from './fit.js';

export function signMarkup(w, h, text = 'Lemon Lane') {
  const r = 14;
  return `<g class="titlesign">
<path d="M${w * 0.22} 0V30M${w * 0.78} 0V30" stroke="#6B4A2E" stroke-width="6" stroke-linecap="round"/>
<g transform="translate(5 8)"><rect x="0" y="30" width="${w}" height="${h}" rx="${r}" fill="${P.shadow}" opacity="0.35" style="mix-blend-mode:multiply"/></g>
<rect x="0" y="30" width="${w}" height="${h}" rx="${r}" fill="${P.tile}"/>
<rect x="0" y="30" width="${w}" height="18" rx="${r}" fill="${P.lemon}"/>
<rect x="9" y="39" width="${w - 18}" height="${h - 18}" rx="9" fill="none" stroke="${P.cobalt}" stroke-width="6"/>
<rect x="11" y="40.5" width="${w - 18}" height="${h - 18}" rx="9" fill="none" stroke="${P.cobaltLight}" stroke-width="3" opacity="0.4"/>
<text class="pacifico" x="${w / 2}" y="${30 + h * 0.7}" text-anchor="middle" font-size="${Math.round(h * 0.5)}" fill="${P.cobaltDeep}" font-family="Pacifico, 'Brush Script MT', cursive">${text}</text>
<circle cx="${w * 0.22}" cy="34" r="6" fill="${P.cobaltDeep}"/><circle cx="${w * 0.78}" cy="34" r="6" fill="${P.cobaltDeep}"/>
</g>`;
}

export function titleView(app, scene, props) {
  const { w, h } = app;
  const lay = app.layout('title');
  const G = GEOM[app.o];
  const stage = createStage(scene.el, { ch: 1, w, h, kind: 'title' });
  const sky = el('div', 'sky-fallback');
  scene.el.prepend(sky);
  const land = app.o === 'l';
  // Audrey behind the counter, glad; Limone asleep on it
  const audrey = placePerson(stage.back, 'audrey', 'glad', { x: land ? 165 : 630, y: G.back + 10, k: land ? 1.7 : 1.5 });
  const limone = placeCat(stage.front, 'sleep', { x: land ? 900 : 690, y: land ? G.back - 20 : G.back + 250, k: land ? 1.0 : 1.35 });
  // what is on the counter: a crate of lemons, a jug, two glasses
  const onCounter = svgEl('g', { 'pointer-events': 'none' }, stage.front);
  // in portrait the long counter holds a close cluster: crate, jug, glasses and the cat, all large
  const at = land ? { crate: [470, 660], jug: [640, 640], g1: [720, 668], g2: [764, 674], k: 1 } : { crate: [150, 720], jug: [420, 730], g1: [560, 800], g2: [630, 812], k: 1.55 };
  const kk = at.k;
  onCounter.innerHTML = `<g transform="translate(${at.crate[0]} ${at.crate[1]}) scale(${kk})">${PR.crate(6)}</g><g transform="translate(${at.jug[0]} ${at.jug[1]}) scale(${0.62 * kk})">${PR.jugGlass({ cups: 8, color: '#F3D34A', label: false })}</g><g transform="translate(${at.g1[0]} ${at.g1[1]}) scale(${1.1 * kk})">${PR.tumbler()}</g><g transform="translate(${at.g2[0]} ${at.g2[1]}) scale(${1.1 * kk})">${PR.tumbler()}</g>`;
  // The name is lettered on the hanging sign
  const sw = land ? 540 : 440;
  const sh = land ? 170 : 150;
  // on a phone on its side the name hangs beside Audrey, left of the Sound and Voice rail
  const compact = isCompactLandscape(w, h);
  const sx = compact ? 285 : land ? 600 : 24;
  const sy = compact ? 250 : land ? 205 : 210;
  const signG = svgEl('g', { transform: `translate(${sx} ${sy})` }, stage.front);
  const swing = svgEl('g', { class: 'titleswing', 'aria-label': 'Lemon Lane', role: 'img' }, signG);
  swing.style.transformOrigin = `${sw / 2}px 0px`;
  swing.style.transformBox = 'view-box';
  swing.innerHTML = signMarkup(sw, sh);
  swing.style.animation = 'signswing 2.2s ease-out 1, signsway 6s ease-in-out 2.2s infinite';
  // long press on the sign opens the grown-ups note
  let pressTimer = 0;
  swing.addEventListener('pointerdown', () => {
    pressTimer = scene.scope.later(() => app.go('grownups', { back: 'title' }), 1200);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) swing.addEventListener(t, () => scene.scope.clear(pressTimer));

  const fresh = !app.hasProgress();
  const tiles = [];
  if (fresh) {
    tiles.push(tile(scene.el, { name: 'btn:begin', icon: 'begin', label: 'Begin', rect: lay.b1, primary: true, wide: true, onPress: () => begin(false) }));
    tiles.push(tile(scene.el, { name: 'btn:free', icon: 'free', label: 'Free play', rect: lay.b2, wide: true, onPress: () => app.go('chooser', { back: 'title' }) }));
    tiles.push(tile(scene.el, { name: 'btn:lane', icon: 'lane', label: 'The Lane', rect: lay.b3, wide: true, onPress: () => app.go('lane', { back: 'title' }) }));
  } else {
    tiles.push(tile(scene.el, { name: 'btn:continue', icon: 'begin', label: 'Continue', rect: lay.b1, primary: true, wide: true, onPress: () => begin(true) }));
    tiles.push(tile(scene.el, { name: 'btn:new', icon: 'again', label: 'New game', rect: lay.b2, wide: true, onPress: () => app.go('confirm', { kind: 'newgame' }) }));
    tiles.push(tile(scene.el, { name: 'btn:free', icon: 'free', label: 'Free play', rect: lay.b3, wide: true, onPress: () => app.go('chooser', { back: 'title' }) }));
    tiles.push(tile(scene.el, { name: 'btn:lane', icon: 'lane', label: 'The Lane', rect: lay.b4, wide: true, onPress: () => app.go('lane', { back: 'title' }) }));
    const where = continueLabel(app.save);
    const lab = el('div', 'label', null, where);
    // the chip is measured against its words, never guessed, and stays over the Continue tile
    const lw = Math.min(Math.ceil(textWidth(where, 19)) + 36, lay.b1.w + 80);
    lab.style.left = `${Math.max(6, Math.min(w - lw - 6, lay.b1.x + (lay.b1.w - lw) / 2))}px`;
    lab.style.width = `${lw}px`;
    lab.style.boxSizing = 'border-box';
    lab.style.whiteSpace = 'nowrap';
    lab.style.top = `${lay.b1.y - 44}px`;
    lab.style.textAlign = 'center';
    lab.style.fontSize = '19px';
    lab.style.padding = '6px 8px';
    scene.el.append(lab);
  }
  topBar(app, scene, lay, { lane: false });
  tile(scene.el, { name: 'btn:grownups', icon: 'grownups', label: 'Grown-ups', rect: lay.grownups, small: true, wide: true, sizeIcon: 26, onPress: () => app.go('grownups', { back: 'title' }) });

  const sr = el('div', 'sr', { 'aria-live': 'polite' }, 'Lemon Lane');
  scene.el.append(sr);
  app.S.line = { id: 'title.tap', who: 'narrator', text: L('title.tap').text };

  function begin(continued) {
    app.sfx.tap();
    app.pluck.stop();
    app.start(continued);
  }
  return {
    destroy() {
      stage.destroy();
    },
  };
}
