// Props of the counter, as SVG strings. Coins, lemons, the brass scale, pans, purse and cabinet.
import { P, COIN, mix, tone } from './palette.js';
import { blob, dab, poly, slab, stroke, rand } from './brush.js';
import { path, line, circle, blobTone, slabTone, g } from './shapes.js';

/** A coin of value v, drawn at radius COIN[v].r around (0, 0). Numeral is live text so the font applies. */
export function coin(v, { shade = true } = {}) {
  const c = COIN[v];
  const r = c.r;
  const scallop = v === 10;
  let rim;
  if (scallop) {
    const pts = [];
    for (let i = 0; i < 24; i += 1) pts.push([Math.cos((i / 24) * Math.PI * 2) * (r + (i % 2 ? -2 : 1.5)), Math.sin((i / 24) * Math.PI * 2) * (r + (i % 2 ? -2 : 1.5))]);
    rim = `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;
  } else rim = blob(0, 0, r, r, v * 5, 0.02);
  const lit = mix(c.fill, '#FFF6D8', 0.45);
  const deep = mix(c.fill, P.shadow, 0.25);
  return `<g class="coin c${v}">
${shade ? `<ellipse cx="3" cy="${r + 3}" rx="${r * 0.9}" ry="${r * 0.28}" fill="${P.shadow}" opacity="0.38" style="mix-blend-mode:multiply"/>` : ''}
${path(rim, c.edge)}
${path(blob(0, -1.5, r - 2.5, r - 3.2, v * 5 + 1, 0.02), deep)}
${path(blob(-1, -3, r - 5, r - 5.4, v * 5 + 2, 0.02), c.fill)}
${path(blob(-r * 0.3, -r * 0.35, r * 0.42, r * 0.28, v * 5 + 3, 0.04), lit, { opacity: 0.85 })}
<circle cx="-1" cy="-2.4" r="${r - 8.5}" fill="none" stroke="${c.edge}" stroke-width="1.6" opacity="0.55"/>
<text x="-0.5" y="${v === 10 ? 9 : 8}" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="${v === 10 ? 24 : v === 5 ? 22 : 20}" fill="${c.edge}">${v}</text>
</g>`;
}

/** A lemon, long axis horizontal, radius k units, with a tiny leaf. */
export function lemon(k = 1, { leaf = true, seed = 1 } = {}) {
  const rx = 30 * k;
  const ry = 22 * k;
  const body = `M${-rx} 2Q${-rx * 0.85} ${-ry * 1.0} 0 ${-ry}Q${rx * 0.85} ${-ry * 1.0} ${rx} 2Q${rx * 0.9} ${ry * 0.9} 0 ${ry}Q${-rx * 0.9} ${ry * 0.9} ${-rx} 2Z`;
  const tip = (sx) => path(`M${sx * rx} 2L${sx * (rx + 6 * k)} -2L${sx * (rx - 2)} 8Z`, tone(P.lemon).base);
  return `<g class="lemon">${path(body, P.lemonDeep, { transform: `translate(${2 * k} ${3 * k})` })}${path(body, P.lemon)}${tip(1)}${tip(-1)}${path(blob(-rx * 0.3, -ry * 0.36, rx * 0.42, ry * 0.3, 7 + seed), P.lemonLight, { opacity: 0.9 })}${leaf ? path(`M${4 * k} ${-ry}q${10 * k} ${-12 * k} ${22 * k} ${-6 * k}q${-8 * k} ${12 * k} ${-22 * k} ${6 * k}z`, P.leaf) : ''}</g>`;
}

/** The scale's static base: a cobalt-and-white tiled foot, a brass pillar, a lemon pointer plate. Origin at the pivot. */
export function scaleBase(pillar = 300) {
  const brass = tone(P.brass);
  const dy = pillar - 300;
  return `<g class="scale-base">
${path(`M-9 0L9 0L13 ${pillar}L-13 ${pillar}Z`, brass.shade, { transform: 'translate(3 2)' })}
${path(`M-9 0L9 0L13 ${pillar}L-13 ${pillar}Z`, P.brass)}
${path(`M-9 0L-3 0L-5 ${pillar}L-13 ${pillar}Z`, P.lemonLight, { opacity: 0.8 })}
${path(blob(0, 4, 17, 17, 3), brass.shade, { transform: 'translate(2 2)' })}${path(blob(0, 2, 17, 17, 4), P.brass)}${circle(-4, -3, 5, P.lemonLight, { opacity: 0.8 })}
<g transform="translate(0 ${dy})">${path('M-62 296Q0 270 62 296L74 330L-74 330Z', brass.shade)}
${path('M-60 292Q0 266 60 292L70 326L-70 326Z', P.brass)}
${path('M-82 326L82 326L96 372L-96 372Z', P.cobaltDeep)}
${path('M-82 326L82 326L92 366L-92 366Z', P.tile)}
${[-3, -2, -1, 0, 1, 2].map((i) => path(`M${i * 30 + 10} 332l11 11l-11 11l-11 -11z`, P.cobalt)).join('')}
${path('M-82 326L82 326L82 332L-82 332Z', P.cobalt)}</g>
</g>`;
}

/** The beam, centred on the pivot, 340 long. A lemon-shaped pointer hangs from the middle. `glow` lights it. */
export function scaleBeam({ glow = false } = {}) {
  const brass = tone(P.brass);
  return `<g class="scale-beam">
${path('M-176 -6Q0 -22 176 -6L176 8Q0 -6 -176 8Z', brass.shade, { transform: 'translate(2 3)' })}
${path('M-176 -8Q0 -24 176 -8L176 6Q0 -8 -176 6Z', P.brass)}
${path('M-170 -8Q0 -22 170 -8L170 -4Q0 -17 -170 -4Z', P.lemonLight, { opacity: 0.8 })}
${circle(-176, 0, 11, P.brass)}${circle(176, 0, 11, P.brass)}${circle(-179, -3, 4, P.lemonLight)}${circle(173, -3, 4, P.lemonLight)}
${g(path('M0 8L7 36Q0 52 -7 36Z', glow ? P.lemon : P.lemonDeep) + (glow ? circle(0, 30, 24, P.lemonLight, { opacity: 0.5 }) : '') + path('M-2 14Q-4 28 -3 36L-6 34Z', P.lemonLight, { opacity: 0.8 }), { class: 'pointer' })}
</g>`;
}

/** A pan hanging from its attach point at (0, 0): chains to the rim at (+-86, 84), brass dish. Dish is a bowl. */
export function pan({ glaze = false, hollows = 0 } = {}) {
  const brass = tone(P.brass);
  let s = line('M0 0L-84 82M0 0L84 82M0 0L0 86', P.brassEdge, 2.6, { opacity: 0.9 });
  s += circle(0, 0, 6, P.brass);
  const rim = 'M-100 86Q0 74 100 86Q92 134 0 140Q-92 134 -100 86Z';
  s += path(rim, glaze ? P.cobaltDeep : brass.shade, { transform: 'translate(3 4)' });
  s += path(rim, glaze ? P.tile : P.brass);
  if (glaze) {
    s += path('M-100 86Q0 74 100 86L98 96Q0 84 -98 96Z', P.cobalt);
    s += path('M-70 104Q0 96 70 104Q56 130 0 134Q-56 130 -70 104Z', '#E8E3D2');
    for (let i = 0; i < 5; i += 1) s += path(`M${-72 + i * 36} 91l8 -6l8 6l-8 6z`, P.lemon);
  } else {
    s += path('M-96 88Q0 76 96 88L94 96Q0 84 -94 96Z', P.lemonLight, { opacity: 0.9 });
    s += path('M-70 106Q0 98 70 106Q56 130 0 134Q-56 130 -70 106Z', brass.base, { opacity: 0.55 });
  }
  if (hollows) {
    const n = hollows;
    const span = 128;
    for (let i = 0; i < n; i += 1) {
      const x = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1);
      s += `<ellipse cx="${x.toFixed(1)}" cy="108" rx="17" ry="8" fill="${P.shadow}" opacity="0.35"/>`;
    }
  }
  return `<g class="pan">${s}</g>`;
}

/** The customer's linen purse (or Audrey's till tray): a soft pouch lying on the counter, 380 by 150. */
export function purse({ till = false } = {}) {
  const linen = till ? P.cobaltLight : '#E8D9B8';
  const t = tone(linen, { lit: 0.3, shade: 0.28 });
  let s = path(poly([[0, 6], [380, 6], [374, 150], [6, 150]], 7, 3), P.shadow, { opacity: 0.3, transform: 'translate(4 6)', style: 'mix-blend-mode:multiply' });
  s += path(poly([[0, 0], [380, 0], [374, 146], [6, 146]], 3, 3), t.shade);
  s += path(slab(0, 0, 376, 142, 4, 18), t.base);
  s += path(slab(6, 6, 170, 60, 5, 12), t.lit, { opacity: 0.45 });
  const r = rand(3);
  for (let i = 0; i < 26; i += 1) s += line(`M${8 + r() * 360} ${8 + r() * 126}l${6 + r() * 8} 0`, t.shade, 1.2, { opacity: 0.35 });
  // stitched edge
  s += `<path d="M10 10H366V134H10Z" fill="none" stroke="${P.cobalt}" stroke-width="2.4" stroke-dasharray="9 7" opacity="0.7"/>`;
  return `<g class="purse">${s}</g>`;
}

/** The little coin cabinet: tiled front, a slot, and the picture of one coin turning into small ones. 132 by 150. */
export function cabinet({ open = false } = {}) {
  let s = path(slab(4, 8, 128, 142, 2, 8), P.shadow, { opacity: 0.35, style: 'mix-blend-mode:multiply' });
  s += slabTone(0, 0, 128, 142, P.tile, 8, { rad: 8 });
  s += path(slab(8, 8, 112, 126, 9, 6), 'none', { stroke: P.cobalt, 'stroke-width': 3 });
  s += path('M0 0L128 0L128 20L0 20Z', P.cobalt, { opacity: 0.9 });
  s += path('M40 54h48v10h-48z', P.cobaltDeep);
  s += g(coin(5, { shade: false }), { transform: 'translate(40 100) scale(.68)' });
  s += line('M58 100l12 0m-6 -5l6 5l-6 5', P.cobalt, 2.6);
  s += g(coin(2, { shade: false }), { transform: 'translate(88 90) scale(.48)' }) + g(coin(2, { shade: false }), { transform: 'translate(104 108) scale(.48)' }) + g(coin(1, { shade: false }), { transform: 'translate(82 112) scale(.42)' });
  return `<g class="cabinet">${s}</g>`;
}

/** A paper price tag with a numeral. */
export function tag(n) {
  return `<g class="tag">${path(poly([[0, 0], [58, 0], [58, 38], [0, 38]], 11, 1), P.shadow, { opacity: 0.3, transform: 'translate(3 4)', style: 'mix-blend-mode:multiply' })}${path(slab(0, 0, 58, 38, 12, 5), P.tile)}${path(slab(3, 3, 52, 32, 13, 3), 'none', { stroke: P.cobalt, 'stroke-width': 2 })}${circle(8, 8, 3, P.cobaltDeep)}<text x="33" y="29" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="26" fill="${P.cobaltDeep}">${n}</text></g>`;
}

/** A small sprite for goods on a price pan: ice (a cone of white and pink), glass, jug, jam jar, a drop. */
export function goods(kind) {
  switch (kind) {
    case 'ice': return `<g>${path('M-10 -4L10 -4L0 34Z', '#D9A86C')}${path(blob(0, -12, 15, 13, 21), P.bougLight)}${path(blob(-3, -26, 12, 10, 22), P.tile)}${circle(-5, -30, 3, P.lemonLight)}</g>`;
    case 'glass': return `<g>${path('M-14 -28L14 -28L10 20Q0 26 -10 20Z', '#BFEFE8', { opacity: 0.95 })}${path('M-12 -8L12 -8L10 20Q0 26 -10 20Z', P.lemon)}${path('M-9 -24L-6 14', '#fff', { opacity: 0.6, stroke: '#fff', 'stroke-width': 3, fill: 'none' })}${path('M2 -30L12 -44', 'none', { stroke: P.boug, 'stroke-width': 3 })}</g>`;
    case 'jug': return `<g>${path('M-16 -30L16 -30L20 18Q0 26 -20 18Z', '#BFEFE8')}${path('M-18 -8L18 -8L20 18Q0 26 -20 18Z', P.lemon)}${path('M16 -24Q38 -22 36 -4Q34 8 18 6', 'none', { stroke: '#BFEFE8', 'stroke-width': 5 })}</g>`;
    case 'jam': return `<g>${path(slab(-15, -22, 30, 40, 23, 6), P.terracotta)}${path(slab(-17, -30, 34, 10, 24, 3), P.tile)}${path('M-8 -12L8 -12L8 8L-8 8Z', P.lemonLight)}</g>`;
    case 'drop': return `<g>${path('M0 -24Q16 0 16 6Q16 20 0 20Q-16 20 -16 6Q-16 0 0 -24Z', P.lemonLight)}${path('M-6 -4Q-9 4 -7 10', 'none', { stroke: '#fff', 'stroke-width': 3 })}</g>`;
    default: return '';
  }
}
export const GOODS_COLORS = { ice: P.bougLight, glass: P.lemon, jug: P.lemon, jam: P.terracotta, drop: P.lemonLight };
