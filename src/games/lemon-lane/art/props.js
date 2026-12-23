// Props of the counter, as SVG strings. Coins, lemons, the brass scale, pans, purse and cabinet.
import { P, COIN, mix, tone } from './palette.js';
import { blob, dab, poly, slab, stroke, rand } from './brush.js';
import { path, line, circle, blobTone, slabTone, g } from './shapes.js';
import { tileGroup } from './tile.js';
import { storyTile } from '../tiles.js';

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

/**
 * The customer's leather purse, or Audrey's till tray (cobalt-painted wood with brass corners), lying open on the
 * counter, 380 by 150. A little brass plate on the rim names it, so no word floats on the counter.
 */
export function purse({ till = false, label = '' } = {}) {
  const rim = till ? tone(P.cobalt, { lit: 0.28, shade: 0.34 }) : tone('#9B5B32', { lit: 0.3, shade: 0.34 });
  const floor = till ? tone('#DCE6F6', { lit: 0.2, shade: 0.2 }) : tone('#C99560', { lit: 0.22, shade: 0.26 });
  let s = path(poly([[0, 8], [380, 8], [376, 152], [6, 152]], 7, 3), P.shadow, { opacity: 0.34, transform: 'translate(5 7)', style: 'mix-blend-mode:multiply' });
  s += path(poly([[0, 0], [380, 0], [374, 148], [6, 148]], 3, 3), rim.shade);
  s += path(slab(0, 0, 376, 140, 4, 18), rim.base);
  s += path(slab(4, 2, 368, 22, 6, 10), rim.lit, { opacity: 0.55 });
  // the floor of the tray sits lower than its rim: a dark lip under the far edge, light on the near one
  s += path(slab(14, 16, 348, 112, 5, 12), rim.shade, { opacity: 0.85 });
  s += path(slab(14, 24, 348, 104, 8, 10), floor.base);
  s += path(slab(18, 28, 190, 46, 9, 9), floor.lit, { opacity: 0.4 });
  const r = rand(3);
  for (let i = 0; i < 30; i += 1) s += line(`M${22 + r() * 330} ${30 + r() * 92}l${6 + r() * 9} ${r() * 3 - 1.5}`, floor.shade, 1.3, { opacity: 0.32 });
  // stitches (or painted dashes) round the rim
  s += `<path d="M9 9H367V131H9Z" fill="none" stroke="${till ? P.tile : '#F3E3BC'}" stroke-width="2.6" stroke-dasharray="10 7" stroke-linecap="round" opacity="0.85"/>`;
  if (till) for (const [cx, cy] of [[10, 10], [366, 10], [10, 130], [366, 130]]) s += circle(cx, cy, 9, P.lemonDeep) + circle(cx - 2, cy - 2, 4, P.lemonLight);
  if (label) {
    const pw = Math.round(label.length * 12 + 40);
    s += `<g transform="translate(${190 - pw / 2} -13)"><rect x="2" y="3" width="${pw}" height="28" rx="6" fill="${P.shadow}" opacity=".35"/><rect width="${pw}" height="28" rx="6" fill="${P.lemonDeep}"/><rect x="2" y="2" width="${pw - 4}" height="24" rx="5" fill="${P.lemon}"/><rect x="5" y="4" width="${pw - 10}" height="6" rx="3" fill="${P.lemonLight}" opacity=".8"/><text x="${pw / 2}" y="21" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="18" fill="${P.cobaltDeep}">${label}</text><circle cx="9" cy="14" r="2.4" fill="${P.lemonDeep}"/><circle cx="${pw - 9}" cy="14" r="2.4" fill="${P.lemonDeep}"/></g>`;
  }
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

// ---- the jug table -------------------------------------------------------------------------------------

export const JUG = { w: 150, h: 252, cup: 19, inner: 228 };

/** The glass jug: origin at the base centre. `cups` of liquid in `color`; marks at every cup. */
export function jugGlass({ cups = 0, color = '#F3D34A', sugar = 0, label = true } = {}) {
  const { w, h, cup } = JUG;
  const hw = w / 2;
  const body = `M${-hw + 8} ${-h}L${hw - 8} ${-h}L${hw} -10Q${hw} 0 ${hw - 14} 0H${-hw + 14}Q${-hw} 0 ${-hw} -10Z`;
  const inner = Math.min(12, cups) * cup;
  const lvl = -inner - 6;
  let s = `<ellipse cx="6" cy="2" rx="${hw + 12}" ry="10" fill="${P.shadow}" opacity="0.34" style="mix-blend-mode:multiply"/>`;
  s += path(body, '#CFEFF0', { opacity: 0.55 });
  if (inner > 0) {
    s += `<clipPath id="jc${Math.round(inner)}"><path d="${body}"/></clipPath>`;
    s += `<g clip-path="url(#jc${Math.round(inner)})">${path(`M${-hw} ${lvl}H${hw}V4H${-hw}Z`, color)}${path(`M${-hw} ${lvl}H${hw}V${lvl + 8}H${-hw}Z`, mix(color, '#FFFFFF', 0.45), { opacity: 0.7 })}${sugar > 0 ? path(blob(0, lvl + 40, 38, 26, 9), '#FFFFFF', { opacity: Math.min(0.5, 0.25 * sugar) }) : ''}</g>`;
  }
  s += path(body, 'none', { stroke: '#7FA8C8', 'stroke-width': 4 });
  s += path(`M${-hw + 14} ${-h + 12}L${-hw + 20} -24`, 'none', { stroke: '#FFFFFF', 'stroke-width': 7, opacity: 0.6, 'stroke-linecap': 'round' });
  for (let i = 1; i <= 12; i += 1) {
    const y = -i * cup - 6;
    s += line(`M${hw - (i % 3 === 0 ? 30 : 18)} ${y}H${hw - 4}`, P.cobalt, i % 3 === 0 ? 3 : 2, { opacity: 0.75 });
    if (i % 3 === 0 && label) s += `<text x="${hw - 36}" y="${y + 6}" text-anchor="end" font-family="Andika, sans-serif" font-weight="700" font-size="17" fill="${P.cobalt}" opacity="0.8">${i}</text>`;
  }
  // handle and spout
  s += path(`M${hw} ${-h + 40}Q${hw + 54} ${-h + 40} ${hw + 50} ${-h + 110}Q${hw + 46} ${-h + 160} ${hw - 2} ${-60}`, 'none', { stroke: '#7FA8C8', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.85 });
  s += path(`M${-hw + 8} ${-h}L${-hw - 14} ${-h - 10}L${-hw + 10} ${-h + 10}Z`, '#CFEFF0');
  return `<g class="jugart">${s}</g>`;
}

/** A crate with `n` lemons showing. Origin at the crate's bottom centre; 130 wide. */
export function crate(n = 4) {
  let s = `<ellipse cx="4" cy="4" rx="76" ry="9" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/>`;
  s += path(slab(-66, -62, 132, 64, 21, 4), '#8E6A3A') + path(slab(-66, -62, 132, 64, 22, 4), '#B8884A');
  for (let i = 0; i < 3; i += 1) s += path(slab(-62, -58 + i * 20, 124, 14, 30 + i, 2), '#D9A862') + line(`M${-60} ${-44 + i * 20}H60`, '#8E6A3A', 1.5, { opacity: 0.7 });
  s += path(slab(-66, -66, 132, 10, 25, 3), '#E8BE78');
  const slots = [[-40, -70], [0, -72], [40, -70], [-20, -90], [20, -90], [-52, -84], [52, -84], [0, -108]];
  for (let i = 0; i < Math.min(8, n); i += 1) s += `<g transform="translate(${slots[i][0]} ${slots[i][1]}) rotate(${(i * 23) % 40 - 20})">${lemon(0.78, { seed: i + 3 })}</g>`;
  return `<g class="crate">${s}</g>`;
}

/** A sugar bowl: cobalt and white, with a white heap whose height follows `frac` (0 to 1). */
export function bowl(frac = 1) {
  const f = Math.max(0, Math.min(1, frac));
  let s = `<ellipse cx="4" cy="3" rx="56" ry="8" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/>`;
  s += path('M-52 -50Q-50 0 0 0Q50 0 52 -50Z', P.cobaltDeep) + path('M-50 -52Q-48 -2 0 -2Q48 -2 50 -52Z', P.tile);
  s += path('M-50 -52Q0 -64 50 -52Q0 -44 -50 -52Z', '#E9E6DA');
  s += path(`M-44 -54Q0 ${-58 - 32 * f} 44 -54Q0 -46 -44 -54Z`, '#FFFFFF');
  s += path(`M-30 -56Q0 ${-62 - 26 * f} 30 -56`, 'none', { stroke: '#E6EAF4', 'stroke-width': 3 });
  s += path('M-50 -38Q0 -28 50 -38L48 -30Q0 -20 -48 -30Z', P.cobalt) + `<circle cx="-20" cy="-22" r="4" fill="${P.lemon}"/><circle cx="0" cy="-18" r="4" fill="${P.lemon}"/><circle cx="20" cy="-22" r="4" fill="${P.lemon}"/>`;
  return `<g class="bowl">${s}</g>`;
}

/** A spoon of sugar (a white heap on a brass spoon), centred. The sprite that is dragged to the jug. */
export function spoon() {
  return `<g class="spoon"><ellipse cx="3" cy="22" rx="26" ry="6" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/>${path('M-34 14L22 -6L26 4L-30 22Z', P.brass)}${path(blob(26, 0, 17, 11, 4), P.brassEdge)}${path(blob(26, -2, 16, 10, 5), P.brass)}${path(blob(26, -9, 12, 9, 6), '#FFFFFF')}${path(blob(22, -12, 5, 3, 7), '#E6EAF4')}</g>`;
}

/** A white ewer with a cobalt band; fill level `frac`. Origin at the bottom centre. */
export function ewer(frac = 1) {
  let s = `<ellipse cx="5" cy="3" rx="52" ry="8" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/>`;
  s += path('M-36 -4Q-46 -60 -30 -96L30 -96Q46 -60 36 -4Q0 6 -36 -4Z', P.tile) + path('M-36 -4Q-46 -60 -30 -96L-18 -96Q-34 -60 -26 -2Z', '#FFFFFF', { opacity: 0.8 });
  s += path('M-40 -52Q0 -42 40 -52L39 -40Q0 -30 -39 -40Z', P.cobalt) + `<circle cx="-18" cy="-45" r="3.5" fill="${P.lemon}"/><circle cx="0" cy="-41" r="3.5" fill="${P.lemon}"/><circle cx="18" cy="-45" r="3.5" fill="${P.lemon}"/>`;
  s += path('M-30 -96Q-48 -104 -52 -122L-34 -112Q-26 -104 -22 -98Z', P.tile) + path('M36 -88Q70 -90 62 -50Q58 -26 38 -22', 'none', { stroke: P.tile, 'stroke-width': 10, 'stroke-linecap': 'round' }) + path('M36 -88Q70 -90 62 -50Q58 -26 38 -22', 'none', { stroke: P.cobalt, 'stroke-width': 3, 'stroke-linecap': 'round' });
  if (frac > 0) s += path(`M-24 -${96 - 8}Q0 ${-96 + 8 + (1 - frac) * 6} 24 -88`, 'none', { stroke: '#8FD3F2', 'stroke-width': 0 });
  return `<g class="ewer">${s}</g>`;
}

/** A measuring cup of water: the sprite dragged to the jug. */
export function waterCup() {
  return `<g class="watercup"><ellipse cx="3" cy="24" rx="26" ry="6" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/>${path('M-22 -26H22L18 24Q0 30 -18 24Z', '#DFF4F6')}${path('M-20 -8H20L18 24Q0 30 -18 24Z', '#8FD3F2')}${path('M-20 -8H20', 'none', { stroke: '#FFFFFF', 'stroke-width': 3 })}${path('M22 -18Q40 -16 38 0Q36 10 20 8', 'none', { stroke: '#DFF4F6', 'stroke-width': 6, 'stroke-linecap': 'round' })}${path('M-22 -26H22L18 24Q0 30 -18 24Z', 'none', { stroke: '#7FA8C8', 'stroke-width': 3 })}</g>`;
}

/** A small tasting glass, optionally full. Origin at its base centre. */
export function tastingCup(full = false) {
  return `<g class="tastecup"><ellipse cx="3" cy="3" rx="30" ry="6" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/>${path('M-24 -52H24L19 0H-19Z', '#DFF4F6', { opacity: 0.9 })}${full ? path('M-22 -36H22L19 0H-19Z', P.lemon) : ''}${path('M-24 -52H24L19 0H-19Z', 'none', { stroke: '#7FA8C8', 'stroke-width': 3 })}${path('M-17 -46L-13 -8', 'none', { stroke: '#fff', 'stroke-width': 4, opacity: 0.7, 'stroke-linecap': 'round' })}</g>`;
}

/** A tumbler on the serving tray; liquid colour as given. Origin at base centre. */
export function tumbler(color = '#F3D34A') {
  return `<g class="tumbler"><ellipse cx="2" cy="2" rx="22" ry="5" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/>${path('M-18 -44H18L14 0H-14Z', '#DFF4F6', { opacity: 0.9 })}${path('M-17 -34H17L14 0H-14Z', color)}${path('M-18 -44H18L14 0H-14Z', 'none', { stroke: '#7FA8C8', 'stroke-width': 2.4 })}</g>`;
}

/** The recipe chip under the jug: an icon, a big numeral. Tapping it takes one back out. 112 wide, 76 tall. */
export function chip(kind, n) {
  const icon = kind === 'lemon' ? `<g transform="translate(26 38) scale(.8)">${lemon(0.7, { leaf: false })}</g>` : kind === 'sugar' ? `<g transform="translate(26 40) scale(.85)">${path(blob(0, 4, 20, 12, 5), '#FFFFFF')}${path(blob(-3, -6, 12, 9, 6), '#FFFFFF')}${path('M-18 8Q0 16 18 8', 'none', { stroke: '#C4CCE0', 'stroke-width': 2 })}</g>` : `<g transform="translate(26 38) scale(.6)">${waterCup()}</g>`;
  return `${path(slab(0, 0, 96, 76, 7, 8), P.shadow, { opacity: 0.32, transform: 'translate(3 4)', style: 'mix-blend-mode:multiply' })}${path(slab(0, 0, 96, 76, 8, 8), P.tile)}${path(slab(5, 5, 86, 66, 9, 5), 'none', { stroke: P.cobalt, 'stroke-width': 3 })}${icon}<text x="68" y="52" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="34" fill="${P.cobaltDeep}">${n}</text>`;
}

/** A taste card: a tile-framed card on the wall. `parts` are rows of pictures. 250 by 180. */
export function card(title, rows) {
  let s = path(slab(5, 6, 250, 180, 31, 8), P.shadow, { opacity: 0.32, style: 'mix-blend-mode:multiply' });
  s += path(slab(0, 0, 250, 180, 32, 8), P.tile) + path(slab(7, 7, 236, 166, 33, 5), 'none', { stroke: P.cobalt, 'stroke-width': 5 }) + path(slab(9, 8.4, 236, 166, 33, 5), 'none', { stroke: P.cobaltLight, 'stroke-width': 3, opacity: 0.4 });
  for (const [x, y] of [[14, 14], [236, 14], [14, 166], [236, 166]]) s += circle(x, y, 7, P.cobalt) + circle(x, y, 3, P.lemon);
  s += `<text x="125" y="42" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="22" fill="${P.cobaltDeep}">${title}</text>`;
  rows.forEach((row, i) => {
    const y = 78 + i * 52;
    s += row;
    void y;
  });
  return `<g class="card">${s}</g>`;
}

/** A glass jar with a lid and coins in it; `heavy` shows it full. Origin at the base centre, about 100 wide. */
export function jar(heavy = true) {
  const spots = heavy ? [[-24, -22, 2], [10, -16, 1], [28, -34, 5], [-6, -40, 2], [-30, -58, 1], [14, -56, 2], [-16, -74, 5], [20, -78, 1]] : [[-24, -22, 2], [10, -16, 1]];
  return `<g class="jar"><ellipse cx="4" cy="4" rx="58" ry="9" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/>${path('M-46 -108H46V-6Q46 0 40 0H-40Q-46 0 -46 -6Z', '#DFF4F6', { opacity: 0.85 })}${path('M-46 -108H46V-6Q46 0 40 0H-40Q-46 0 -46 -6Z', 'none', { stroke: '#7FA8C8', 'stroke-width': 4 })}${path(slab(-52, -124, 104, 18, 41, 6), '#B8884A')}${spots.map(([x, y, v]) => `<g transform="translate(${x} ${y}) scale(.5)">${coin(v, { shade: false })}</g>`).join('')}${path('M-36 -100L-32 -20', 'none', { stroke: '#FFFFFF', 'stroke-width': 5, opacity: 0.6, 'stroke-linecap': 'round' })}</g>`;
}

/**
 * The old lane put away: a wooden box with a stack of painted tiles standing in it and the striped awning folded on top,
 * and its lid leaning on the side. Origin at the bottom centre; 230 wide. Nothing is crossed out; it is kept safe.
 */
export function packedCrate() {
  let s = `<ellipse cx="6" cy="5" rx="140" ry="13" fill="${P.shadow}" opacity="0.34" style="mix-blend-mode:multiply"/>`;
  // the tiles, standing in the box like plates in a rack, each a little different
  const tiles = [[-62, -146, -9, 7], [-22, -154, -2, 12], [20, -152, 5, 15], [58, -142, 11, 20]];
  tiles.forEach(([x, y, rot, n], i) => {
    s += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-37" y="-33" width="78" height="78" rx="3" fill="${P.shadow}" opacity="0.28"/><g transform="translate(-39 -39)">${tileGroup(storyTile(n), 78, { seed: 9 + i })}</g></g>`;
  });
  // the box
  s += path(slab(-104, -94, 208, 94, 51, 5), '#8E6A3A') + path(slab(-104, -96, 208, 94, 52, 5), '#B8884A');
  for (let i = 0; i < 3; i += 1) s += path(slab(-98, -88 + i * 28, 196, 22, 60 + i, 3), '#D9A862') + line('M-96 ' + (-66 + i * 28) + 'H96', '#8E6A3A', 2, { opacity: 0.7 });
  s += path(slab(-108, -100, 216, 14, 55, 3), '#E8BE78') + path('M-90 -100V0M90 -100V0', 'none') + line('M-84 -96V-2M84 -96V-2', '#8E6A3A', 4, { opacity: 0.55 });
  // the awning folded on the top edge: cobalt and white bands, a rope round it
  s += path(slab(-92, -128, 184, 34, 70, 6), P.cobaltDeep, { transform: 'translate(2 3)' }) + path(slab(-92, -128, 184, 34, 71, 6), P.tile);
  for (let i = 0; i < 6; i += 1) s += path(`M${-92 + i * 31 + 8} -127h16v32h-16z`, P.cobalt);
  s += line('M-46 -131V-92M48 -131V-92', '#C99A55', 5) + line('M-48 -112H52', '#C99A55', 3, { opacity: 0.7 });
  // the lid leaning on the right side
  s += `<g transform="translate(128 -6) rotate(8)">${path(slab(-12, -128, 24, 128, 80, 4), '#8E6A3A', { transform: 'translate(2 2)' })}${path(slab(-12, -128, 24, 128, 81, 4), '#C99A55')}${line('M-4 -120V-8', '#8E6A3A', 2, { opacity: 0.6 })}</g>`;
  return `<g class="packed-crate">${s}</g>`;
}
