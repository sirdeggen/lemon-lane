// Chapter places, in three layers each (far, mid, near), in landscape (1200 x 900) and portrait (900 x 1200).
// Layers hold no text and no moving parts; the view lays characters and pieces between them.
import { P, LIGHTS, mix, tone } from './palette.js';
import { blob, dab, poly, slab, stroke, hatch, band, rand } from './brush.js';
import { path, line, circle, rect, g, blobTone, slabTone, cast, scatter, n1 } from './shapes.js';
import { sky, sun, cloud, streaks, sea, village, boat, gull, lighthouse, cobbles, azulejo, awning, bougainvillea, lemonTree, lantern, star, wall, rgrad, vgrad } from './env.js';
import { svgDoc } from './filters.js';

export const SIZES = { l: { W: 1200, H: 900 }, p: { W: 900, H: 1200 } };

/** The counter geometry shared by every counter scene (coin, jug, ledger). */
export const GEOM = {
  l: { horizon: 360, quay: 470, back: 585, front: 700, faceBottom: 830, audreyX: 175, guestX: 1015, pivot: [560, 282], purse: [772, 566], fig: 1.56, pillar: 300, scaleK: 1 },
  p: { horizon: 330, quay: 412, back: 470, front: 880, faceBottom: 985, audreyX: 195, guestX: 705, pivot: [450, 540], purse: [262, 792], fig: 1.28, pillar: 170, scaleK: 0.86 },
};

const L = (ch) => LIGHTS[Math.max(0, Math.min(4, ch - 1))];

// ---- shared bits -------------------------------------------------------------------------

/** Ground in perspective between y0 and y1 across the width, lit by the chapter's light, with long cast shadows added by the caller. */
function ground(W, y0, y1, seed, Lt, { base = mix(P.stone, Lt.wash, 0.35) } = {}) {
  return cobbles(-20, y0, W + 40, y1 - y0, seed, Lt, { rows: 7, base }) + rect(0, y0, W, 6, mix(P.shadow, '#FFFFFF', 0.1), { opacity: 0.35 });
}

const o4 = (G) => Math.max(4, Math.round((G.front - G.back) / 40));
function counterTop(W, G, Lt) {
  // the slab seen from above: a pale cobalt-and-white edge and a tiled top
  const y0 = G.back;
  const y1 = G.front;
  let s = path(poly([[30, y0 + 4], [W - 30, y0 + 4], [W - 4, y1], [4, y1]], 3, 1.5), mix(P.cobaltDeep, P.shadow, 0.3));
  s += path(poly([[40, y0], [W - 40, y0], [W - 10, y1 - 4], [10, y1 - 4]], 5, 1.5), mix('#F4F1E6', Lt.wash, 0.18));
  // painted checks receding
  const rows = o4(G);
  for (let r = 0; r < rows; r += 1) {
    const ya = y0 + ((y1 - 4 - y0) * r) / rows;
    const yb = y0 + ((y1 - 4 - y0) * (r + 1)) / rows;
    const k = (t) => 40 + (-30) * t;
    const cols = 16;
    for (let c = 0; c < cols; c += 1) {
      if ((r + c) % 2) continue;
      const xa0 = k(r / rows) + (W - 2 * k(r / rows)) * (c / cols);
      const xa1 = k(r / rows) + (W - 2 * k(r / rows)) * ((c + 1) / cols);
      const xb0 = k((r + 1) / rows) + (W - 2 * k((r + 1) / rows)) * (c / cols);
      const xb1 = k((r + 1) / rows) + (W - 2 * k((r + 1) / rows)) * ((c + 1) / cols);
      s += path(`M${xa0} ${ya}L${xa1} ${ya}L${xb1} ${yb}L${xb0} ${yb}Z`, mix('#7FA0E0', Lt.wash, 0.12), { opacity: 0.8 });
    }
  }
  s += path(`M40 ${y0}L${W - 40} ${y0}L${W - 38} ${y0 + 6}L42 ${y0 + 6}Z`, P.cobalt);
  s += path(`M10 ${y1 - 6}L${W - 10} ${y1 - 6}L${W - 8} ${y1 + 4}L12 ${y1 + 4}Z`, P.cobalt) + path(`M12 ${y1 - 6}L${W - 12} ${y1 - 6}L${W - 12} ${y1 - 3}L12 ${y1 - 3}Z`, P.lemon);
  return s;
}

function counterFace(W, G, Lt) {
  const y0 = G.front + 4;
  const h = G.faceBottom - y0;
  let s = azulejo(8, y0, W - 16, h, 66, 5);
  s += rect(8, y0, W - 16, 10, P.cobaltDeep, { opacity: 0.3 });
  s += rect(8, y0 + h - 14, W - 16, 14, P.shadow, { opacity: 0.3, style: 'mix-blend-mode:multiply' });
  s += path(slab(0, y0 - 6, W, 12, 3, 3), P.cobalt) + path(slab(0, y0 - 6, W, 4, 4, 2), P.cobaltLight, { opacity: 0.7 });
  return s;
}

// ---- Chapter 1: harbor steps at first light -----------------------------------------------

function ch1Far(o) {
  const { W, H } = SIZES[o];
  const G = GEOM[o];
  const Lt = L(1);
  const hz = G.horizon;
  const sx = o === 'l' ? 400 : 450;
  const sy = o === 'l' ? 218 : 262;
  let s = sky(W, hz + 30, Lt, 'dryA', { bandsNear: { y: hz - 130, h: 70 } });
  s += sun(sx, sy, o === 'l' ? 58 : 52, Lt.sunColor);
  // long thin rose clouds
  s += cloud(o === 'l' ? 380 : 420, o === 'l' ? 120 : 150, 300, 46, 3, { tint: '#FFE3D3', belly: '#E9A6B0', alpha: 0.9 });
  s += cloud(o === 'l' ? 820 : 520, o === 'l' ? 190 : 260, 260, 40, 5, { tint: '#FFEBDD', belly: '#EDB2B6', alpha: 0.85 });
  s += cloud(o === 'l' ? 60 : 70, o === 'l' ? 230 : 130, 180, 30, 8, { tint: '#FFE0CE', belly: '#F2A8A4', alpha: 0.8 });
  s += gull(o === 'l' ? 620 : 600, o === 'l' ? 150 : 250, 1.3) + gull(o === 'l' ? 680 : 650, 175, 1) + gull(o === 'l' ? 940 : 720, o === 'l' ? 120 : 220, 1.1);
  // sea
  s += sea(W, hz, G.quay + 6, Lt, 'dryA', { glintX: sx });
  // distant village hill on the right
  s += village(o === 'l' ? 720 : 480, o === 'l' ? hz - 150 : hz - 160, o === 'l' ? 520 : 440, o === 'l' ? 170 : 175, 3, Lt, { tintFar: 0.2 });
  // breakwater and lighthouse
  const bwX = o === 'l' ? 760 : 380;
  s += path(poly([[bwX, hz + 4], [W, hz + 4], [W, hz + 24], [bwX + 20, hz + 24]], 4, 1.5), '#9AA6C8');
  s += path(poly([[bwX, hz + 4], [W, hz + 4], [W, hz + 10], [bwX, hz + 10]], 5, 1), '#C9D1E8');
  s += lighthouse(o === 'l' ? 1090 : 800, hz + 6, 0.9, Lt);
  // boats
  s += boat(o === 'l' ? 560 : 340, hz + 74, 0.9, P.cobalt, 2, Lt);
  s += boat(o === 'l' ? 905 : 640, hz + 96, 1.15, P.terracotta, 4, Lt);
  // mist band over the water, and the warm wash
  s += rect(0, hz - 40, W, 90, P.foam, { filter: 'url(#dryA)', opacity: 0.62 });
  s += rect(0, hz - 8, W, 40, '#FFFFFF', { filter: 'url(#dragA)', opacity: 0.22 });
  s += rect(0, 0, W, G.quay + 6, Lt.wash, { opacity: Lt.washAlpha, style: 'mix-blend-mode:screen' });
  return svgDoc(W, G.quay + 8 > H ? H : H, s, { seed: 4 });
}

function nets(x, y, w, h, seed) {
  let s = line(`M${x} ${y + h}V${y}M${x + w} ${y + h}V${y + 14}`, '#6B4A2E', 7);
  const r = rand(seed);
  s += path(`M${x} ${y + 6}Q${x + w / 2} ${y + h * 0.55} ${x + w} ${y + 20}L${x + w} ${y + h * 0.7}Q${x + w / 2} ${y + h * 0.95} ${x} ${y + h * 0.55}Z`, '#C9A97A', { opacity: 0.55 });
  for (let i = 1; i < 9; i += 1) s += line(`M${x + (i * w) / 9} ${y + 12}Q${x + (i * w) / 9 + 6} ${y + h * 0.6} ${x + (i * w) / 9} ${y + h * 0.78}`, '#8E6A3A', 1.6, { opacity: 0.8 });
  for (let j = 1; j < 5; j += 1) s += line(`M${x + 2} ${y + 10 + j * (h * 0.14)}Q${x + w / 2} ${y + 30 + j * (h * 0.16)} ${x + w - 2} ${y + 18 + j * (h * 0.14)}`, '#8E6A3A', 1.6, { opacity: 0.8 });
  for (let i = 0; i < 6; i += 1) s += circle(x + 8 + r() * (w - 16), y + h * (0.3 + r() * 0.4), 6, i % 2 ? P.terracotta : P.tile);
  return s;
}

function ch1Mid(o, kind = 'counter') {
  const { W, H } = SIZES[o];
  const G = GEOM[o];
  const Lt = L(1);
  let s = '';
  // quay ground
  s += ground(W, G.quay, G.front + 40, 6, Lt);
  // quay edge coping with the wet dark line
  s += path(poly([[-10, G.quay - 2], [W + 10, G.quay - 2], [W + 10, G.quay + 16], [-10, G.quay + 16]], 3, 1.2), '#CDB68C') + rect(-10, G.quay + 10, W + 20, 6, P.shadow, { opacity: 0.35 });
  // house wall at right with a green-shuttered window and an arched door
  const hx = o === 'l' ? 905 : 590;
  const hw = W - hx + 20;
  const hy = o === 'l' ? 150 : G.horizon - 40;
  const hh = G.quay + 24 - hy;
  s += cast(poly([[hx, hy + hh], [hx + hw, hy + hh], [hx + hw, hy], [hx, hy]], 2, 0), G.quay + 18, { ...Lt, scaleY: 0.18 }, { alpha: 0.24 });
  s += wall(hx, hy, hw, hh, 8, Lt, { windows: o === 'l' ? [{ x: hx + 70, y: hy + 70, w: 52, h: 78 }, { x: hx + 190, y: hy + 70, w: 52, h: 78 }] : [{ x: hx + 60, y: hy + 50, w: 46, h: 70 }, { x: hx + 170, y: hy + 50, w: 46, h: 70 }], door: o === 'l' ? { x: hx + 130, y: hy + 250, w: 78, h: hh - 250 } : null });
  // nets drying on poles at the left
  s += cast(poly([[0, 0]], 1), 0, Lt, { alpha: 0 }) + nets(o === 'l' ? 8 : 6, o === 'l' ? 250 : G.horizon + 20, o === 'l' ? 96 : 84, o === 'l' ? 230 : 190, 9);
  // bollard and rope on the quay edge
  const bx = o === 'l' ? 330 : 120;
  const bollard = `M${bx - 15} ${G.quay + 22}L${bx - 10} ${G.quay - 26}Q${bx} ${G.quay - 36} ${bx + 10} ${G.quay - 26}L${bx + 15} ${G.quay + 22}Z`;
  s += cast(bollard, G.quay + 22, Lt) + path(bollard, '#3E4A6A') + path(`M${bx - 15} ${G.quay + 22}L${bx - 10} ${G.quay - 26}L${bx - 4} ${G.quay - 28}L${bx - 8} ${G.quay + 22}Z`, '#6E7CA2') + path(slab(bx - 14, G.quay - 36, 28, 10, 3, 4), '#2F3A5A');
  // the bare stand frame: two posts, a crossbeam, and the rolled-up awning waiting on it
  const postTop = o === 'l' ? 56 : 120;
  const pl = o === 'l' ? 34 : 26;
  const pr = W - pl;
  for (const px of [pl, pr]) {
    s += cast(`M${px - 9} ${postTop}h18V${G.back + 10}h-18z`, G.back + 8, Lt, { alpha: 0.4 }) + path(slab(px - 9, postTop, 18, G.back + 10 - postTop, px, 3), P.cobaltDeep) + path(slab(px - 9, postTop, 6, G.back + 10 - postTop, px + 1, 2), P.cobaltLight, { opacity: 0.8 });
  }
  s += path(slab(pl - 18, postTop - 8, pr - pl + 36, 20, 7, 4), P.cobalt) + path(slab(pl - 18, postTop - 8, pr - pl + 36, 6, 8, 3), P.cobaltLight, { opacity: 0.7 });
  const fy = postTop + 20;
  if (kind === 'title' || kind === 'lane') {
    // the striped awning, hung: cobalt and white with a scalloped valance
    s += cast(`M${pl} ${postTop + 12}H${pr}V${postTop + 150}H${pl}Z`, G.quay + 20, { ...Lt, scaleY: 0.12 }, { alpha: 0.18 });
    s += awning(pl, postTop + 8, pr - pl, o === 'l' ? 84 : 70, 14);
  } else {
    // furled on the beam, waiting for Mia to help hang it
    s += path(slab(pl + 30, fy, pr - pl - 60, 30, 10, 14), P.tile);
    for (let i = 0; i < 14; i += 1) s += path(slab(pl + 38 + i * ((pr - pl - 76) / 14), fy + 1, (pr - pl - 76) / 28, 28, 20 + i, 2), P.cobalt, { opacity: 0.9 });
    s += path(slab(pl + 30, fy + 24, pr - pl - 60, 8, 11, 3), P.cobaltDeep, { opacity: 0.35 });
    s += line(`M${pl + 100} ${fy + 14}v34M${pr - 100} ${fy + 14}v34`, '#6B4A2E', 3);
  }
  if (kind === 'ground') s += groundKind(o, Lt);
  s += rect(0, 0, W, G.back + 10, Lt.wash, { opacity: Lt.washAlpha * 0.6, style: 'mix-blend-mode:screen' });
  return svgDoc(W, H, s, { seed: 7 });
}

/** For story plates: the counter stands in the background, and cobbles run to the bottom of the picture. */
function groundKind(o, Lt) {
  const { W, H } = SIZES[o];
  const G = GEOM[o];
  const back = o === 'l' ? 470 : 480;
  let s = cobbles(-20, G.front + 30, W + 40, H - G.front, 12, Lt, { rows: 6, base: mix(P.stone, Lt.wash, 0.3) });
  const bg = { ...G, back: back + 60, front: back + 150, faceBottom: back + 230 };
  s += counterFace(W, bg, Lt) + counterTop(W, bg, Lt);
  s += path(poly([[40, bg.faceBottom], [W + 60, bg.faceBottom], [W + 200, bg.faceBottom + 70], [160, bg.faceBottom + 70]], 4, 3), P.shadow, { opacity: 0.34, style: 'mix-blend-mode:multiply' });
  return s;
}

function ch1Near(o, kind = 'counter') {
  const { W, H } = SIZES[o];
  const G = GEOM[o];
  const Lt = L(1);
  let s = '';
  if (kind === 'ground') {
    s += path(blob(W - 130, H - 54, 70, 26, 3), '#B79A62') + path(blob(W - 130, H - 62, 50, 16, 4), '#D1B87C') + line(`M${W - 170} ${H - 62}q40 -16 80 0`, '#8E6F3E', 3);
    s += path(slab(70, H - 90, 110, 70, 9, 6), '#C99A55') + path(slab(70, H - 90, 110, 14, 10, 4), '#E0B26B') + scatter(76, H - 118, 96, 40, 6, 12, 18, [P.lemon, P.lemonDeep], 4);
    return svgDoc(W, H, s, { seed: 13 });
  }
  // foreground wet steps and cobbles under the counter
  s += cobbles(-20, G.faceBottom - 6, W + 40, H - G.faceBottom + 20, 12, Lt, { rows: 4, base: mix(P.stone, P.shadow, 0.08) });
  // the counter's long shadow to the right on the cobbles
  s += path(poly([[40, G.faceBottom], [W + 60, G.faceBottom], [W + 200, G.faceBottom + 60], [160, G.faceBottom + 60]], 4, 3), P.shadow, { opacity: 0.38, style: 'mix-blend-mode:multiply' });
  s += counterFace(W, G, Lt);
  s += counterTop(W, G, Lt);
  // a coil of rope and a lemon crate in the lower corners (under the controls, seen at the edges)
  s += path(blob(W - 110, H - 40, 56, 22, 3), '#B79A62') + path(blob(W - 110, H - 46, 40, 14, 4), '#D1B87C') + line(`M${W - 140} ${H - 46}q30 -14 60 0`, '#8E6F3E', 3);
  s += rect(0, 0, W, H, Lt.wash, { opacity: Lt.washAlpha * 0.5, style: 'mix-blend-mode:screen' });
  return svgDoc(W, H, s, { seed: 13 });
}

const BUILD = { 1: { far: ch1Far, mid: ch1Mid, near: ch1Near } };

/** Build one layer's SVG string. `ch` is 1 to 5, `layer` is far, mid or near, `o` is l or p. */
export function buildLayer(ch, layer, o, kind = 'counter') {
  const b = BUILD[ch] || BUILD[1];
  return b[layer](o, kind);
}
