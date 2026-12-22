// Placing people and the cat in a scene's SVG overlay, and changing their state.
import { person } from '../art/people.js';
import { cat } from '../art/cat.js';
import { svgEl } from './stage.js';
import { cast } from '../art/shapes.js';

// a standing silhouette in figure units, for the cast shadow on the ground
const BODY = 'M62 128Q100 112 138 128L148 262L136 348H64L52 262Z M54 24Q100 -16 146 24Q152 84 100 116Q48 84 54 24Z';

/**
 * Put person `id` in `svg` at art position (x, y) where y is the hip line behind a counter (bust) or the feet (full).
 * `k` is the scale. Returns { g, set(state), setFace }.
 */
export function placePerson(svg, id, state, { x, y, k, bust = true, flip = false, light = null }) {
  const anchorY = bust ? 250 : 360;
  if (light && !bust) {
    // a hard cobalt-violet shadow on the ground, leaning the way this hour's light says
    const sh = svgEl('g', { class: 'fig-shadow', 'pointer-events': 'none', transform: `translate(${x} ${y}) scale(${flip ? -k : k} ${k}) translate(-100 ${-anchorY})` }, svg);
    sh.innerHTML = cast(BODY, 360, light, { alpha: light.shadowAlpha * 0.9 });
  }
  const g = svgEl('g', { class: `fig ${id}` }, svg);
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
