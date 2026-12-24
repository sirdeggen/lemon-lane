// The coin cabinet's fan: the ways one coin can be broken, as rows of small coins she can tap.
import { P } from '../art/palette.js';
import * as PR from '../art/props.js';
import { svgEl } from './stage.js';
import { bindPress } from '../../../press.js';

export function cabinetFan(svg, { x, y, art, onPick, onClose, bounds = null }) {
  const g = svgEl('g', { class: 'fan', transform: `translate(${x} ${y})`, visibility: 'hidden' }, svg);
  let open = false;
  const api = {
    open(value, options, caption) {
      g.replaceChildren();
      const rowH = Math.max(86, art.px(70));
      const w = 300;
      const h = options.length * rowH + 70;
      const top = -h - 12;
      g.innerHTML = `<rect x="-10" y="${top}" width="${w}" height="${h}" rx="12" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="5"/><text x="${w / 2 - 10}" y="${top + 38}" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="26" fill="${P.cobaltDeep}">Break the ${value}</text>`;
      options.forEach((into, i) => {
        const row = svgEl('g', { transform: `translate(0 ${top + 58 + i * rowH})`, role: 'button', tabindex: 0, 'aria-label': `${value} equals ${into.join(' and ')}`, 'data-name': `break:${i}` }, g);
        row.innerHTML = `<rect x="0" y="0" width="${w - 20}" height="${rowH - 8}" rx="10" fill="#EEF1F7" stroke="${P.cobaltLight}" stroke-width="3"/>${into.map((c, j) => `<g transform="translate(${34 + j * 48} ${(rowH - 8) / 2}) scale(.55)">${PR.coin(c, { shade: false })}</g>`).join('')}<text x="${w - 36}" y="${(rowH - 8) / 2 + 8}" text-anchor="end" font-family="Andika, sans-serif" font-weight="700" font-size="22" fill="${P.cobalt}">${value} = ${into.join(' ')}</text>`;
        bindPress(row, () => onPick(value, into));
      });
      const closeBtn = svgEl('g', { transform: `translate(${w - 40} ${top - 6})`, role: 'button', tabindex: 0, 'aria-label': 'Close', 'data-name': 'fan:close' }, g);
      closeBtn.innerHTML = `<circle r="${Math.max(30, art.px(32))}" fill="${P.tile}" stroke="${P.cobalt}" stroke-width="4"/><path d="M-10 -10L10 10M10 -10L-10 10" stroke="${P.cobalt}" stroke-width="5" stroke-linecap="round"/>`;
      bindPress(closeBtn, () => {
        api.close();
        onClose?.();
      });
      g.setAttribute('transform', `translate(${x} ${y})`);
      g.setAttribute('visibility', 'visible');
      open = true;
      // the fan is always whole in the window: it slides back inside if the cabinet stands near an edge
      const win = bounds?.() || { x0: 0, y0: 0, x1: window.innerWidth, y1: window.innerHeight };
      const r = g.getBoundingClientRect();
      const dx = Math.max(win.x0 - r.left, 0) - Math.max(r.right - win.x1, 0);
      const dy = Math.max(win.y0 - r.top, 0) - Math.max(r.bottom - win.y1, 0);
      if (dx || dy) g.setAttribute('transform', `translate(${x + dx / art.s} ${y + dy / art.s})`);
    },
    close() {
      g.setAttribute('visibility', 'hidden');
      g.replaceChildren();
      open = false;
    },
    get isOpen() {
      return open;
    },
  };
  return api;
}
