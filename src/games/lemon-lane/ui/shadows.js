// Hard cast shadows for what stands on the counter, in this hour's light (the same projection as the painted scenes):
// a cobalt-violet shape that leans away from the sun and lies on the counter top.
import { cast } from '../art/shapes.js';
import { L } from '../art/scenes.js';
import { svgEl } from './stage.js';

/** A warm pool of lamplight (an orange glow that lightens what it falls on), centred at (cx, cy) in art units. */
export function warmPool(parent, { cx, cy, rx, ry, alpha = 0.5 }) {
  const gid = `wp${Math.round(cx)}${Math.round(cy)}`;
  const g = svgEl('g', { 'pointer-events': 'none', class: 'warmpool' }, parent);
  g.innerHTML = `<defs><radialGradient id="${gid}"><stop offset="0" stop-color="#FFC25A" stop-opacity=".95"/><stop offset=".5" stop-color="#FF9B3E" stop-opacity=".4"/><stop offset="1" stop-color="#FF8A2E" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${gid})" style="mix-blend-mode:screen" opacity="${alpha}"/>`;
  return g;
}

/** The brass scale: its pillar and its beam. `ground` is the y of the counter under the base. */
export function scaleShadow(parent, ch, { px, py, K, beam, ground }) {
  const Lt = L(ch);
  const d = `M${px - 12 * K} ${py - 6 * K}H${px - beam * K}V${py + 8 * K}H${px + beam * K}V${py - 6 * K}H${px + 12 * K}V${ground}H${px - 12 * K}Z`;
  const g = svgEl('g', { 'pointer-events': 'none', class: 'castshadow' }, parent);
  g.innerHTML = cast(d, ground, Lt, { alpha: Math.min(0.8, Lt.shadowAlpha * 1.15) });
  return g;
}

/** A jug, a crate or a jar: a box `w` wide and `h` high standing on the counter at x with its base at y. */
export function boxShadow(parent, ch, { x, base, w, h }) {
  const Lt = L(ch);
  const g = svgEl('g', { 'pointer-events': 'none', class: 'castshadow' }, parent);
  g.innerHTML = cast(`M${x - w / 2} ${base - h}H${x + w / 2}V${base}H${x - w / 2}Z`, base, Lt, { alpha: Math.min(0.7, Lt.shadowAlpha * 0.95) });
  return g;
}
