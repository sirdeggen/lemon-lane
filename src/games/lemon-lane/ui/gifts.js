// What the story has left on the counter: a glowing glass for the fiddler who was asked to wait (tap it to pour it),
// and a heavy jar of coins until the stray silver coin has been given back. Pictures only; nothing is locked by them.
import * as PR from '../art/props.js';
import { P } from '../art/palette.js';
import { svgEl } from './stage.js';
import { bindPress } from '../../../press.js';

export function counterGifts(shell, { x, y }) {
  const { app, scene, stage } = shell;
  const save = app.save;
  const out = [];
  if (save.choices.coin === 'jar' && !save.choices.coinMended) {
    const g = svgEl('g', { transform: `translate(${x + 96} ${y + 4}) scale(.72)`, role: 'img', 'aria-label': 'A heavy jar of coins', 'pointer-events': 'none' }, stage.front);
    g.innerHTML = PR.jar(true);
    out.push(g);
  }
  if (save.choices.fiddler === 'waited' && !save.choices.fiddlerPoured) {
    const g = svgEl('g', { transform: `translate(${x} ${y})`, role: 'button', tabindex: 0, 'aria-label': 'A glass for Tomas: pour it', 'data-name': 'gift:glass' }, stage.front);
    const hit = Math.max(stage.art.px(72), 84);
    g.innerHTML = `<circle cy="-26" r="44" fill="${P.lemonLight}" opacity="0.55" class="glassglow"/><rect x="${-hit / 2}" y="${-hit + 14}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><g transform="scale(1.3)">${PR.tumbler()}</g>`;
    const glow = g.querySelector('.glassglow');
    glow.style.animation = 'pulse 2.6s ease-in-out infinite';
    bindPress(g, () => {
      if (!shell.active()) return;
      save.choices.fiddlerPoured = true;
      app.commit();
      app.sfx.pour(1);
      app.say('c2.f.later.1');
      scene.scope.later(() => {
        app.say('c2.f.later.2');
        app.syncAmbience();
      }, 2600);
      g.remove();
    });
    out.push(g);
  }
  return out;
}
