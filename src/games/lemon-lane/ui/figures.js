// Placing people and the cat in a scene's SVG overlay, and changing their state.
import { person } from '../art/people.js';
import { cat } from '../art/cat.js';
import { svgEl } from './stage.js';

/**
 * Put person `id` in `svg` at art position (x, y) where y is the hip line behind a counter (bust) or the feet (full).
 * `k` is the scale. Returns { g, set(state), setFace }.
 */
export function placePerson(svg, id, state, { x, y, k, bust = true, flip = false }) {
  const g = svgEl('g', { class: `fig ${id}` }, svg);
  const anchorY = bust ? 250 : 360;
  g.setAttribute('transform', `translate(${x} ${y}) scale(${flip ? -k : k} ${k}) translate(-100 ${-anchorY})`);
  const api = {
    g, id,
    state,
    set(next) {
      api.state = next;
      g.innerHTML = person(id, next, { bust });
    },
    setPos(nx, ny, nk = k) {
      g.setAttribute('transform', `translate(${nx} ${ny}) scale(${flip ? -nk : nk} ${nk}) translate(-100 ${-anchorY})`);
    },
  };
  g.innerHTML = person(id, state, { bust });
  return api;
}

export function placeCat(svg, state, { x, y, k = 1 }) {
  const g = svgEl('g', { class: 'limone', transform: `translate(${x} ${y}) scale(${k})` }, svg);
  g.innerHTML = cat(state);
  return {
    g,
    set(s) {
      g.innerHTML = cat(s);
    },
  };
}
