// New game: asked once, with a picture and the voice. "Keep my lane" goes back to the title.
import { createStage } from './stage.js';
import { tile, signBoard, el } from './kit.js';
import { topBar } from './bar.js';
import { L } from '../story.js';
import { P, LIGHTS } from '../art/palette.js';
import { placePerson, placeCat } from './figures.js';
import { packedCrate } from '../art/props.js';
import { lemonTree } from '../art/env.js';

export function confirmView(app, scene) {
  const { w, h } = app;
  const lay = app.layout('confirm');
  const stage = createStage(scene.el, { ch: 1, w, h, kind: 'ground' });
  scene.el.prepend(el('div', 'sky-fallback'));
  const land = app.o === 'l';
  // The picture: Audrey stands whole in front of her stand, thinking it over. The old lane is not crossed out; it is
  // packed into a wooden box with its tiles and its awning, kept safe at the side, and Limone sits on the lid. A new
  // sign hangs in the stand. The awning throws its striped cobalt shadow across the cobbles.
  const A = land
    ? { audrey: [175, 722, 1.14], box: [1078, 792, 0.74], cat: [1075, 690, 0.46], tree: [1120, 650, 0.72], sign: [585, 300, 1.0], shade: [560, 900] }
    : { audrey: [235, 935, 1.42], box: [640, 880, 1.2], cat: [655, 690, 0.8], tree: [810, 650, 0.95], sign: [450, 262, 1.2], shade: [570, 1000] };
  const bands = [];
  for (let i = 0; i < (land ? 7 : 6); i += 1) {
    const x0 = (land ? 40 : 20) + i * (land ? 170 : 150);
    const top = A.shade[0];
    const bot = A.shade[1];
    const lean = (bot - top) * 0.5;
    bands.push(`<path d="M${x0} ${top}h${land ? 96 : 84}l${lean} ${bot - top}h-${land ? 96 : 84}z" fill="${P.cast}" opacity="0.15" style="mix-blend-mode:multiply"/>`);
  }
  const ground = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  ground.setAttribute('pointer-events', 'none');
  ground.innerHTML = bands.join('');
  stage.back.append(ground);
  const tree = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  tree.innerHTML = lemonTree(A.tree[0], A.tree[1], A.tree[2], 7, LIGHTS[0]);
  stage.back.append(tree);
  placePerson(stage.back, 'audrey', 'thinking', { x: A.audrey[0], y: A.audrey[1], k: A.audrey[2], bust: false, light: LIGHTS[0] });
  const box = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  box.setAttribute('transform', `translate(${A.box[0]} ${A.box[1]}) scale(${A.box[2]})`);
  box.innerHTML = packedCrate();
  stage.front.append(box);
  placeCat(stage.front, 'sleep', { x: A.cat[0], y: A.cat[1], k: A.cat[2] });
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = `<g transform="translate(${A.sign[0]} ${A.sign[1]}) scale(${A.sign[2]}) rotate(-3)"><rect x="-145" y="-75" width="300" height="170" rx="12" fill="${P.shadow}" opacity=".35" transform="translate(6 9)"/><rect x="-150" y="-85" width="300" height="170" rx="12" fill="${P.tile}"/><rect x="-150" y="-85" width="300" height="22" rx="12" fill="${P.lemon}"/><rect x="-138" y="-55" width="276" height="130" rx="8" fill="none" stroke="${P.cobalt}" stroke-width="6"/><text x="0" y="12" text-anchor="middle" font-family="Pacifico, cursive" font-size="50" fill="${P.cobaltDeep}">Lemon Lane</text><path d="M-90 52Q0 64 90 52" fill="none" stroke="${P.lemon}" stroke-width="5" stroke-linecap="round"/></g>`;
  stage.front.append(g);
  const sign = signBoard(scene.el, { ...lay, sign: lay.sign, speaker: lay.speaker }, { onRepeat: () => app.repeat(), w, h });
  app.setSign(sign);
  topBar(app, scene, lay, { lane: false });
  // "Keep my lane" is where New game was, and is the calm primary. "Start again" is on the far side and needs a held press,
  // after the scene has been up a moment: a child who taps New game over and over cannot erase the lane.
  const armedAt = performance.now() + 2000;
  const HOLD = 700;
  tile(scene.el, { name: 'btn:confirm-no', icon: 'back', label: 'Keep my lane', rect: lay.b1, primary: true, wide: true, onPress: () => {
    if (!app.inputReady) return;
    app.sfx.tap();
    app.go('title');
  } });
  const yes = tile(scene.el, { name: 'btn:confirm-yes', icon: 'again', label: 'Start again', rect: lay.b2, wide: true, onPress: () => {} });
  yes.classList.add('hold');
  yes.style.setProperty('--hold', `${HOLD}ms`);
  const go = () => {
    if (!app.inputReady || performance.now() < armedAt) return;
    app.sfx.tap();
    app.newGame();
    app.go('title');
  };
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    yes.classList.remove('holding');
  };
  yes.addEventListener('pointerdown', () => {
    if (!app.inputReady || performance.now() < armedAt) return;
    yes.classList.add('holding');
    timer = setTimeout(() => {
      stop();
      go();
    }, HOLD);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) yes.addEventListener(t, stop);
  // a keyboard or switch press has no finger to hold with
  yes.addEventListener('click', (e) => {
    if (e.detail === 0) go();
  });
  app.say({ who: 'narrator', text: `${L('newgame.ask').text} ${L('newgame.keep').text}`.slice(0, 200) });
  return { destroy: () => stage.destroy() };
}
