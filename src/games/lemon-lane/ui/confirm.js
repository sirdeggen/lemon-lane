// New game: asked once, with a picture and the voice. "Keep my lane" goes back to the title.
import { createStage } from './stage.js';
import { tile, signBoard, el } from './kit.js';
import { topBar } from './bar.js';
import { L } from '../story.js';
import { P, LIGHTS } from '../art/palette.js';
import { placePerson, placeCat } from './figures.js';

export function confirmView(app, scene) {
  const { w, h } = app;
  const lay = app.layout('confirm');
  const stage = createStage(scene.el, { ch: 1, w, h, kind: 'ground' });
  scene.el.prepend(el('div', 'sky-fallback'));
  const land = app.o === 'l';
  // Audrey stands in front of her stand, thinking it over, and Limone sits by the old sign; the old sign is put away
  placePerson(stage.back, 'audrey', 'thinking', { x: land ? 150 : 150, y: land ? 722 : 880, k: land ? 1.12 : 1.2, bust: false, light: LIGHTS[0] });
  placeCat(stage.front, 'watch', { x: land ? 400 : 330, y: land ? 560 : 650, k: 0.62 });
  // the old sign turned face down, and a fresh one beside it
  const cx = land ? 600 : 450;
  const cy = land ? 300 : 250;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = `<g transform="translate(${cx - 330} ${cy}) rotate(-5)"><rect width="300" height="170" rx="12" fill="#B8935A"/><rect x="10" y="10" width="280" height="150" rx="8" fill="none" stroke="#8E6A3A" stroke-width="5"/><path d="M40 40L260 130M260 40L40 130" stroke="#8E6A3A" stroke-width="4" opacity=".6"/></g>
<g transform="translate(${cx + 30} ${cy - 10}) rotate(4)"><rect x="5" y="8" width="300" height="170" rx="12" fill="${P.shadow}" opacity=".35"/><rect width="300" height="170" rx="12" fill="${P.tile}"/><rect width="300" height="22" rx="12" fill="${P.lemon}"/><rect x="12" y="30" width="276" height="130" rx="8" fill="none" stroke="${P.cobalt}" stroke-width="6"/><text x="150" y="112" text-anchor="middle" font-family="Pacifico, cursive" font-size="50" fill="${P.cobaltDeep}">Lemon Lane</text></g>`;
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
