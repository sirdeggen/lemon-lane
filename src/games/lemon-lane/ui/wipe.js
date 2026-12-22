// The painted wipe: a band of cobalt-and-white pinwheel tile sweeps across and back. One div, one pre-rendered
// background, transform only. Reduced motion: a short crossfade.
import { P } from '../art/palette.js';

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

function pattern() {
  const t = 60;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${t * 2}" height="${t * 2}" viewBox="0 0 ${t * 2} ${t * 2}">
<rect width="${t * 2}" height="${t * 2}" fill="${P.tile}"/>
${[0, 1].flatMap((y) => [0, 1].map((x) => {
    const ox = x * t;
    const oy = y * t;
    const c = (x + y) % 2 ? P.tile : P.cobalt;
    const d = (x + y) % 2 ? P.cobalt : P.tile;
    return `<g transform="translate(${ox} ${oy})"><path d="M0 0H${t}V${t}H0Z" fill="${d}"/><path d="M0 0L${t} 0L${t / 2} ${t / 2}Z M${t} 0L${t} ${t}L${t / 2} ${t / 2}Z" fill="${c}"/><circle cx="${t / 2}" cy="${t / 2}" r="5" fill="${P.lemon}"/></g>`;
  })).join('')}
</svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export function createWipe(parent) {
  const band = document.createElement('div');
  band.className = 'wipe';
  band.style.backgroundImage = pattern();
  band.style.backgroundSize = '120px 120px';
  parent.append(band);
  const run = (keyframes, ms) => new Promise((resolve) => {
    band.classList.add('live');
    let anim;
    try {
      anim = band.animate(keyframes, { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    } catch {
      resolve();
      return;
    }
    anim.onfinish = () => resolve();
    anim.oncancel = () => resolve();
  });
  return {
    el: band,
    /** Cover the screen: the band arrives from the left (landscape) or from the bottom (portrait). */
    async cover(portrait) {
      if (reduced()) return run([{ opacity: 0 }, { opacity: 1 }], 120);
      return run(portrait ? [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }] : [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], 300);
    },
    async reveal(portrait) {
      if (reduced()) {
        await run([{ opacity: 1 }, { opacity: 0 }], 120);
      } else {
        await run(portrait ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }] : [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], 300);
      }
      band.classList.remove('live');
      band.getAnimations?.().forEach((a) => a.cancel());
    },
  };
}
