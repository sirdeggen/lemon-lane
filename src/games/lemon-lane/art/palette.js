// Colours of the lane (design section 6.1). Everything the art paints comes from here.
export const P = {
  cobalt: '#1E4FA8', cobaltDeep: '#14327A', cobaltLight: '#5C86D6',
  tile: '#F8F5EC', lime: '#F4EFE3',
  lemon: '#F6D336', lemonLight: '#FBE98A', lemonDeep: '#E5A91C',
  leaf: '#4E7D2B', leafLight: '#86AE45', leafDeep: '#2F5A2A',
  boug: '#D93E8C', bougLight: '#F08DB8', bougDeep: '#A21F63',
  sea: '#12B5C4', seaDeep: '#0A7690', seaLight: '#7FE0D2', foam: '#CFF3EE',
  terracotta: '#C9532E', terracottaLight: '#E0794B', terracottaDeep: '#8E3A22',
  stone: '#E9D5AE', shadow: '#3A3A8C', cast: '#4B3F9E',
  copper: '#C9784E', copperEdge: '#8E4A2A', brass: '#E3B23C', brassEdge: '#9A7418',
  silver: '#C4D0DC', silverEdge: '#6B7C8E', gold: '#F6D336', goldEdge: '#B8860B',
  skin: '#F2D0B1', skinShade: '#D9A987', blush: '#F08DB8',
  ink: '#3A2A22',
};

/** Sky ramps: top, middle, horizon. */
export const SKY = {
  dawn: ['#F6A9A0', '#FBD7A8', '#BFEFE8'],
  noon: ['#2679DA', '#6CC4F0', '#D5F3F1'],
  afternoon: ['#6AB7EA', '#BFE6F0', '#FCE3A6'],
  dusk: ['#3B2F7A', '#B8479A', '#F28C4B'],
  night: ['#0E1E4A', '#1B2F7A', '#3F5FA8'],
};

export const COIN = {
  1: { fill: P.copper, edge: P.copperEdge, r: 28 },
  2: { fill: P.brass, edge: P.brassEdge, r: 32 },
  5: { fill: P.silver, edge: P.silverEdge, r: 36 },
  10: { fill: P.gold, edge: P.goldEdge, r: 40 },
};

/** One light per chapter: where the sun is, how long and dark the shadows lie, the wash over everything. */
export const LIGHTS = [
  { id: 'dawn', sky: SKY.dawn, dx: 0.9, scaleY: 0.8, shadowAlpha: 0.52, wash: '#FFB8A0', washAlpha: 0.07, sun: { x: 0.14, y: 0.42 }, sunColor: '#FFF3B0' },
  { id: 'noon', sky: SKY.noon, dx: 0.05, scaleY: 0.18, shadowAlpha: 0.64, wash: '#FFF3B0', washAlpha: 0.05, sun: { x: 0.74, y: 0.1 }, sunColor: '#FFFBE0' },
  { id: 'afternoon', sky: SKY.afternoon, dx: -0.85, scaleY: 0.7, shadowAlpha: 0.58, wash: '#FFD27A', washAlpha: 0.07, sun: { x: 0.86, y: 0.3 }, sunColor: '#FFF0B0' },
  { id: 'dusk', sky: SKY.dusk, dx: -0.6, scaleY: 0.6, shadowAlpha: 0.5, wash: '#F28C4B', washAlpha: 0.09, sun: { x: 0.3, y: 0.52 }, sunColor: '#FFC27A' },
  { id: 'night', sky: SKY.night, dx: -0.35, scaleY: 0.5, shadowAlpha: 0.44, wash: '#1E4FA8', washAlpha: 0.14, sun: { x: 0.78, y: 0.14 }, sunColor: '#FFF3B0' },
];

// ---- colour arithmetic -------------------------------------------------------------------

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => `#${a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

/** Blend `a` toward `b` by t (0 to 1). */
export function mix(a, b, t) {
  const [x, y] = [hex(a), hex(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

/** Two-tone gouache: the sunlit, base and shade colours of one pigment. */
export function tone(base, { lit = 0.22, shade = 0.28 } = {}) {
  return { lit: mix(base, '#FFF6D8', lit), base, shade: mix(base, P.shadow, shade) };
}

export const isHex = (s) => typeof s === 'string' && /^#[0-9A-Fa-f]{6}$/.test(s);
