// What the story has left on the counter: a glowing glass for the fiddler who was asked to wait (tap it to pour it),
// and a heavy jar of coins until the stray silver coin has been given back (tap it to give the coin back). Nothing
// is locked by them; both are marked with a ring and a small bobbing arrow so she can find them.
import * as PR from '../art/props.js';
import { P } from '../art/palette.js';
import { svgEl } from './stage.js';
import { bindPress } from '../../../press.js';
import { mendCoin, tapMe } from './mend.js';
import { tile } from './kit.js';

export function counterGifts(shell, { x, y }) {
  const { app, scene, stage } = shell;
  const save = app.save;
  const out = [];
  // on a small window each has a tile of its own (in a rail, or in a row above the pieces), with its picture on it
  const slots = shell.lay.giftA ? [shell.lay.giftA, shell.lay.giftB] : shell.lay.giftRow || null;
  if (slots) {
    const pic = (btn, svg) => {
      btn.innerHTML = `<svg viewBox="-60 -128 120 134" width="40" height="44" aria-hidden="true" style="overflow:visible">${svg}</svg>`;
      btn.classList.add('glow');
    };
    if (save.choices.coin === 'jar' && !save.choices.coinMended) {
      const b = tile(scene.el, { name: 'gift:jar', rect: slots[0], aria: 'A heavy jar of coins: give the silver coin back', onPress: () => {
        if (!shell.active()) return;
        b.remove();
        mendCoin(app, scene.scope);
      } });
      pic(b, PR.jar(true));
      out.push(b);
    }
    if (save.choices.fiddler === 'waited' && !save.choices.fiddlerPoured) {
      const b = tile(scene.el, { name: 'gift:glass', rect: slots[1], aria: 'A glass for Tomas: pour it', onPress: () => {
        if (!shell.active()) return;
        save.choices.fiddlerPoured = true;
        app.commit();
        app.sfx.pour(1);
        app.say('c2.f.later.1');
        scene.scope.later(() => {
          app.say('c2.f.later.2');
          app.syncAmbience();
        }, 2600);
        b.remove();
      } });
      pic(b, `<g transform="translate(0 4) scale(1.9)">${PR.tumbler()}</g>`);
      out.push(b);
    }
    return out;
  }
  if (save.choices.coin === 'jar' && !save.choices.coinMended) {
    const g = svgEl('g', { transform: `translate(${x + 120} ${y + 6})`, role: 'button', tabindex: 0, 'aria-label': 'A heavy jar of coins: give the silver coin back', 'data-name': 'gift:jar' }, stage.front);
    const hit = Math.max(stage.art.px(72), 84);
    g.innerHTML = `<rect x="${-hit / 2}" y="${-hit + 14}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><circle cy="-34" r="62" fill="${P.lemonLight}" opacity="0.4" class="glassglow"/><g transform="scale(1.05)">${PR.jar(true)}</g>${tapMe(-34, 66)}`;
    g.querySelector('.glassglow').style.animation = 'pulse 2.6s ease-in-out infinite';
    bindPress(g, () => {
      if (!shell.active()) return;
      g.remove();
      mendCoin(app, scene.scope);
    });
    out.push(g);
  }
  if (save.choices.fiddler === 'waited' && !save.choices.fiddlerPoured) {
    const g = svgEl('g', { transform: `translate(${x} ${y})`, role: 'button', tabindex: 0, 'aria-label': 'A glass for Tomas: pour it', 'data-name': 'gift:glass' }, stage.front);
    const hit = Math.max(stage.art.px(72), 84);
    g.innerHTML = `<circle cy="-40" r="62" fill="${P.lemonLight}" opacity="0.7" class="glassglow"/><rect x="${-hit / 2}" y="${-hit + 14}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><g transform="scale(1.75)">${PR.tumbler()}</g>${tapMe(-40, 66)}`;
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
