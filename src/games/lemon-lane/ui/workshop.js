// The workshop table behind the studio and the lab: a tiled bench, Rosa's shelf of lemons and jars on the wall.
import { P } from '../art/palette.js';
import * as PR from '../art/props.js';
import { frame } from '../art/frame.js';
import { azulejo } from '../art/env.js';
import { svgEl } from './stage.js';

export function workshop(stage, o) {
  const W = stage.art.W;
  const H = stage.art.H;
  const g = svgEl('g', { 'pointer-events': 'none' }, stage.back);
  const land = o === 'l';
  const shelfY = land ? 260 : 300;
  let s = `<rect x="0" y="${shelfY}" width="${W}" height="16" fill="#8E6A3A"/><rect x="0" y="${shelfY}" width="${W}" height="6" fill="#B8884A"/>`;
  const items = [60, 260, 470, 700, 930, 1110].filter((x) => x < W - 50);
  items.forEach((x, i) => {
    s += `<g transform="translate(${x} ${shelfY})">${i % 3 === 0 ? PR.crate(5) : i % 3 === 1 ? `<g transform="translate(0 0)">${PR.bowl(0.8)}</g>` : PR.ewer(1)}</g>`;
  });
  g.innerHTML = s;
  const bench = svgEl('g', { 'pointer-events': 'none' }, stage.front);
  const top = land ? 360 : 420;
  bench.innerHTML = `<path d="M-20 ${top}H${W + 20}V${H + 20}H-20Z" fill="${P.tile}"/><path d="M-20 ${top}H${W + 20}V${top + 22}H-20Z" fill="${P.cobalt}"/>${azulejo(-10, top + 22, W + 20, H - top, 80, 3).replace(/<rect[^>]*fill="#F8F5EC"[^>]*\/>/, '')}<rect x="-20" y="${top}" width="${W + 40}" height="${H - top + 20}" fill="#1E4FA8" opacity="0.18"/>`;
}
