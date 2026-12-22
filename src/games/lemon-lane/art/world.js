// Which painter builds which layer of which place.
import { ch1Far, ch1Mid, ch1Near, SIZES, GEOM } from './scenes.js';
import { PLACES } from './places.js';
import { LANE_BUILD } from './lane.js';
import { plateLayer } from './plates.js';

export { SIZES, GEOM };

const BUILD = { 1: { far: ch1Far, mid: ch1Mid, near: ch1Near }, ...PLACES };

/** One layer's SVG string. `ch` is 1 to 5, `layer` is far, mid or near, `o` is l or p, `kind` is counter, ground, title, lane:..., roof. */
export function buildLayer(ch, layer, o, kind = 'counter') {
  if (kind.startsWith('lane')) return LANE_BUILD[layer](ch, o, kind);
  if (kind.startsWith('plate:')) return plateLayer(kind.slice(6), layer, o);
  const b = BUILD[ch] || BUILD[1];
  return b[layer](o, kind);
}
