// The cast, drawn in this game's own style: two-tone gouache figures, 200 by 360 units, with faces, hands and poses.
// person(id, state) returns an SVG group string; the view moves, scales and animates the group.
import { CAST, SKIN } from '../../../cast.js';
import { P, mix, tone } from './palette.js';
import { blob, dab, poly, slab, stroke, hatch } from './brush.js';
import { path, line, circle } from './shapes.js';

const INK = P.ink;
const HEAD = { x: 100, y: 66, rx: 46, ry: 48 };

// ---- who is who ---------------------------------------------------------------------------

const PEOPLE = {
  audrey: { hair: CAST.audrey.hair, style: 'ponytail', dress: P.lemon, kid: true, collar: P.tile, apron: 'stripes', bow: P.cobalt },
  rosa: { hair: '#CFCFD6', style: 'bun', dress: P.terracotta, kid: false, tall: 1.12, apron: 'tile', flower: '#FF7A6B', glasses: true, collar: P.tile },
  mia: { hair: CAST.mia.hair, style: 'long', dress: '#19B3B1', kid: true, hat: 'straw' },
  luke: { hair: CAST.luke.hair, style: 'swept', dress: '#F8F5EC', kid: true, shirt: 'navy' },
  olivia: { hair: CAST.olivia.hair, style: 'bun', dress: '#F2705A', kid: true, hat: 'sun' },
  hugh: { hair: CAST.hugh.hair, style: 'short', dress: '#F8F5EC', kid: true, collar: P.cobaltDeep, sailor: true, hat: 'bucket' },
  bella: { hair: CAST.bella.hair, style: 'long', dress: '#F07AAA', kid: true, basket: true },
  tristan: { hair: CAST.tristan.hair, style: 'short', dress: '#E9B44C', kid: true, hat: 'cap' },
  daddy: { hair: CAST.daddy.hair, style: 'short', dress: '#F8F5EC', kid: false, tall: 1.1, hat: 'straw', rolled: true },
  mommy: { hair: CAST.mommy.hair, style: 'long', dress: P.cobalt, kid: false, tall: 1.08, hat: 'linen' },
  tomas: { hair: '#EFEFEA', style: 'short', dress: '#6E4A2E', kid: false, tall: 1.1, hat: 'flat', moustache: true, vest: '#2F5A2A', fiddle: true },
};
export const PERSON_IDS = Object.keys(PEOPLE);

// ---- faces -------------------------------------------------------------------------------

const FACES = {
  idle: { eyes: 'open', brows: 'neutral', mouth: 'smile' },
  glad: { eyes: 'open', brows: 'up', mouth: 'open' },
  thinking: { eyes: 'up', brows: 'one', mouth: 'flat' },
  counting: { eyes: 'open', brows: 'neutral', mouth: 'small' },
  handing: { eyes: 'open', brows: 'up', mouth: 'smile' },
  pouring: { eyes: 'down', brows: 'neutral', mouth: 'small' },
  squeeze: { eyes: 'squeeze', brows: 'worried', mouth: 'grit' },
  relief: { eyes: 'happy', brows: 'up', mouth: 'smile' },
  run: { eyes: 'open', brows: 'up', mouth: 'open' },
  sip: { eyes: 'happy', brows: 'neutral', mouth: 'smile' },
  wave: { eyes: 'open', brows: 'up', mouth: 'open' },
  laugh: { eyes: 'happy', brows: 'up', mouth: 'open' },
  'kind-stern': { eyes: 'open', brows: 'one', mouth: 'smile' },
  shrug: { eyes: 'open', brows: 'up', mouth: 'flat' },
  thirsty: { eyes: 'open', brows: 'worried', mouth: 'flat' },
  drinking: { eyes: 'happy', brows: 'up', mouth: 'smile' },
  waiting: { eyes: 'open', brows: 'neutral', mouth: 'smile' },
  playing: { eyes: 'happy', brows: 'up', mouth: 'smile' },
  // taste faces
  sour: { eyes: 'squeeze', brows: 'worried', mouth: 'pucker', cheeks: 'drawn' },
  sweet: { eyes: 'heavy', brows: 'neutral', mouth: 'tongue', syrup: true },
  weak: { eyes: 'half', brows: 'up', mouth: 'flat' },
  strong: { eyes: 'wide', brows: 'up', mouth: 'o', lift: true },
  good: { eyes: 'happy', brows: 'up', mouth: 'grin', glint: true },
};

// ---- poses: where the hands go, in local units -------------------------------------------

const POSES = {
  rest: { L: [56, 250], R: [144, 250] },
  glad: { L: [66, 128], R: [134, 128], lift: -2 },
  thinking: { L: [60, 250], R: [114, 106] },
  counting: { L: [58, 250], R: [152, 196], finger: true },
  handing: { L: [74, 224], R: [126, 224], big: true },
  pouring: { L: [84, 226], R: [118, 226] },
  squeeze: { L: [58, 250], R: [128, 172], fist: true },
  relief: { L: [58, 252], R: [142, 252], lift: 6 },
  wave: { L: [58, 250], R: [162, 98] },
  point: { L: [58, 250], R: [172, 162], finger: true },
  shrug: { L: [36, 178], R: [164, 178] },
  thirsty: { L: [58, 250], R: [92, 134] },
  hold: { L: [80, 236], R: [120, 236] },
  hips: { L: [70, 236], R: [130, 236] },
  playing: { L: [60, 190], R: [150, 150] },
  run: { L: [46, 214], R: [150, 168] },
};
const POSE_FOR = { idle: 'rest', glad: 'glad', thinking: 'thinking', counting: 'counting', handing: 'handing', pouring: 'pouring', squeeze: 'squeeze', relief: 'relief', wave: 'wave', laugh: 'glad', 'kind-stern': 'hips', shrug: 'shrug', thirsty: 'thirsty', drinking: 'hold', waiting: 'hold', playing: 'playing', run: 'run', sip: 'hold', sour: 'rest', sweet: 'rest', weak: 'rest', strong: 'rest', good: 'glad' };

export const STATES = Object.keys(FACES);

// ---- parts -------------------------------------------------------------------------------

function eyes(kind, ink) {
  const eye = (x) => {
    switch (kind) {
      case 'happy': return line(`M${x - 9} 2Q${x} -10 ${x + 9} 2`, ink, 3.6);
      case 'squeeze': return line(`M${x - 8} -3L${x + 7} 2M${x - 8} 6L${x + 7} 2`, ink, 3);
      case 'heavy': return path(`M${x - 9} 0Q${x} 11 ${x + 9} 0L${x + 9} -3Q${x} -4 ${x - 9} -3Z`, ink) + line(`M${x - 10} -3Q${x} -6 ${x + 10} -3`, ink, 3);
      case 'half': return path(`M${x - 8} 2Q${x} 12 ${x + 8} 2Z`, ink) + line(`M${x - 9} 1L${x + 9} 1`, ink, 3);
      case 'wide': return circle(x, 2, 11, '#FFFFFF') + circle(x, 2, 11, 'none', { stroke: ink, 'stroke-width': 2.4 }) + circle(x, 2, 5.5, ink) + circle(x - 2, 0, 1.8, '#fff');
      case 'up': return path(`M${x - 6} 0a6 8 0 1 0 12 0a6 8 0 1 0 -12 0`, ink, { transform: 'translate(-2 -3)' }) + circle(x - 4, -5, 2.2, '#fff');
      case 'down': return path(`M${x - 6} 4a6 7 0 1 0 12 0a6 7 0 1 0 -12 0`, ink, { transform: 'translate(0 2)' });
      default: return path(`M${x - 6} 2a6 8 0 1 0 12 0a6 8 0 1 0 -12 0`, ink) + circle(x - 2, -1, 2.3, '#fff');
    }
  };
  return `<g transform="translate(0 66)"><g class="eyes">${eye(80)}${eye(120)}</g></g>`;
}

function brows(kind, ink) {
  const b = (x, dir, dy = 0, tilt = 0) => line(`M${x - 10} ${46 + dy + tilt * dir}Q${x} ${42 + dy} ${x + 10} ${46 + dy - tilt * dir}`, ink, 3.2);
  switch (kind) {
    case 'up': return b(80, -1, -5) + b(120, 1, -5);
    case 'one': return b(80, -1, 0) + b(120, 1, -9);
    case 'worried': return b(80, -1, 2, 4) + b(120, 1, 2, 4);
    default: return b(80, -1, 0) + b(120, 1, 0);
  }
}

function mouth(kind, ink) {
  const at = (inner) => `<g transform="translate(100 94)">${inner}</g>`;
  switch (kind) {
    case 'open': return at(path('M-15 -3Q0 24 15 -3Q0 2 -15 -3Z', '#7A2E3A') + path('M-12 -2Q0 3 12 -2L10 2Q0 6 -10 2Z', '#fff') + path('M-7 9Q0 5 7 9Q0 15 -7 9Z', '#E8607A'));
    case 'grin': return at(path('M-19 -5Q0 28 19 -5Q0 2 -19 -5Z', '#7A2E3A') + path('M-15 -4Q0 3 15 -4L13 1Q0 7 -13 1Z', '#fff') + line('M-21 -7Q-24 -2 -20 1', ink, 2.4) + line('M21 -7Q24 -2 20 1', ink, 2.4));
    case 'o': return at(`<ellipse cx="0" cy="3" rx="6.5" ry="8.5" fill="#7A2E3A"/>`);
    case 'pucker': return at(`<ellipse cx="0" cy="2" rx="4.5" ry="5.5" fill="#7A2E3A"/>` + line('M-9 -2Q-5 -6 -2 -2M9 -2Q5 -6 2 -2', ink, 2));
    case 'flat': return at(line('M-11 3L11 1', ink, 3.4));
    case 'small': return at(line('M-8 1Q0 7 8 1', ink, 3.4));
    case 'grit': return at(path('M-13 -1L13 -1L11 7L-11 7Z', '#fff') + line('M-13 -1L13 -1L11 7L-11 7Z', ink, 2.4) + line('M-4 -1V7M4 -1V7', ink, 1.6));
    case 'tongue': return at(line('M-14 -2Q0 12 14 -2', ink, 3.4) + path('M-6 5Q0 24 6 5Q0 8 -6 5Z', '#E8607A') + line('M0 12V20', '#E8A020', 2.2));
    default: return at(line('M-14 -2Q0 12 14 -2', ink, 3.6));
  }
}

function hair(style, color, back) {
  const t = tone(color, { lit: 0.25, shade: 0.3 });
  if (back) {
    switch (style) {
      case 'long': return path(blob(102, 84, 56, 52, 11), t.shade) + path(blob(100, 80, 54, 50, 12), t.base);
      case 'ponytail': return path(blob(100, 50, 52, 44, 13), t.base);
      case 'bun': return path(blob(100, 54, 50, 46, 14), t.base) + path(blob(100, 21, 20, 17, 15), t.shade) + path(blob(98, 19, 18, 15, 16), t.base) + path(blob(94, 15, 8, 6, 17), t.lit, { opacity: 0.8 });
      default: return path(blob(100, 48, 51, 42, 18), t.base);
    }
  }
  // front hair: a fringe across the forehead
  const fringe = {
    long: 'M52 66Q52 14 100 14Q148 14 148 66Q134 40 112 36Q92 52 52 66Z',
    ponytail: 'M54 62Q56 16 100 16Q144 16 146 62Q130 40 108 34Q90 50 54 62Z',
    bun: 'M54 62Q58 18 100 18Q142 18 146 62Q128 42 106 36Q90 50 54 62Z',
    short: 'M52 62Q52 18 100 18Q148 18 148 62Q138 50 126 44Q100 36 74 46Q60 52 52 62Z',
    swept: 'M52 62Q50 16 104 16Q150 18 148 62Q142 44 118 36Q92 30 70 46Q60 52 52 62Z',
  }[style] || '';
  let s = path(fringe, t.base);
  s += path(fringe, t.lit, { opacity: 0.35, transform: 'translate(-2 -3) scale(.98)' });
  if (style === 'ponytail') s += path(blob(152, 34, 14, 30, 19), t.shade, { transform: 'rotate(22 152 34)' }) + path(blob(150, 32, 13, 28, 20), t.base, { transform: 'rotate(22 150 32)' });
  return s;
}

const HATS = {
  straw: (c) => { const t = tone('#E6C176'); return path(blob(100, 38, 84, 17, 21), t.shade) + path(blob(98, 35, 82, 16, 22), t.base) + path(blob(100, 22, 43, 28, 23), t.shade, { transform: 'translate(2 2)' }) + path(blob(98, 20, 42, 27, 24), t.base) + path('M60 30Q100 40 140 30L140 36Q100 46 60 36Z', c || P.cobalt) + path(blob(86, 12, 18, 9, 25), t.lit, { opacity: 0.8 }); },
  sun: () => { const t = tone('#FFFFFF', { lit: 0, shade: 0.18 }); return path(blob(100, 38, 86, 18, 26), t.shade) + path(blob(98, 35, 84, 17, 27), t.base) + path(blob(98, 20, 42, 26, 28), t.base) + path('M58 30Q100 42 142 30L142 37Q100 49 58 37Z', P.coral || '#F2705A'); },
  bucket: () => { const t = tone('#F4F1E6'); return path('M58 28Q100 -4 142 28L156 44Q100 54 44 44Z', t.shade) + path('M58 26Q100 -6 142 26L152 40Q100 50 48 40Z', t.base) + path('M54 36Q100 46 150 36L152 41Q100 52 48 41Z', P.cobaltDeep); },
  cap: () => { const t = tone(P.cobalt); return path('M52 40Q52 4 100 4Q148 4 148 40Q100 30 52 40Z', t.shade) + path('M52 38Q52 2 100 2Q148 2 148 38Q100 28 52 38Z', t.base) + path('M120 36Q170 30 168 42Q150 46 118 42Z', t.shade) + circle(100, 4, 4, P.lemon); },
  flat: () => { const t = tone('#7A6A55'); return path('M48 40Q50 10 100 10Q150 10 152 40Q100 30 48 40Z', t.shade) + path('M48 38Q50 8 100 8Q150 8 152 38Q100 28 48 38Z', t.base) + path('M110 36Q158 32 156 42Q140 46 108 42Z', t.shade); },
  linen: () => { const t = tone('#EEE3C9'); return path(blob(100, 38, 92, 20, 29), t.shade) + path(blob(98, 35, 90, 19, 30), t.base) + path(blob(98, 20, 44, 26, 31), t.base) + path('M56 32Q100 44 144 32L144 39Q100 51 56 39Z', P.cobalt); },
};

/** Outfit torso, drawn before the arms. */
function torso(def, y0 = 0) {
  const w = def.kid ? 40 : 46;
  const top = 130;
  const base = def.dress;
  const t = tone(base, { lit: 0.2, shade: 0.3 });
  const body = `M${100 - w - 4} ${top + 10}Q${100 - w} ${top - 4} 100 ${top - 6}Q${100 + w} ${top - 4} ${100 + w + 4} ${top + 10}L${100 + w + 10} 262Q100 276 ${100 - w - 10} 262Z`;
  let s = path(body, t.shade, { transform: 'translate(3 3)' }) + path(body, t.base);
  s += path(`M${100 - w + 2} ${top + 2}Q${100 - w + 6} ${top + 70} ${100 - w - 2} 258Q${100 - w + 16} 250 ${100 - w + 20} ${top + 4}Z`, t.lit, { opacity: 0.55 });
  if (def.apron === 'stripes') {
    // cobalt and white striped apron
    let st = '';
    const x0 = 100 - w + 10;
    const wd = 2 * w - 20;
    for (let i = 0; i < 7; i += 1) st += path(`M${x0 + (i * wd) / 7} 178L${x0 + ((i + 1) * wd) / 7} 178L${x0 + ((i + 1) * wd) / 7 + 2} 264L${x0 + (i * wd) / 7 - 2} 264Z`, i % 2 ? P.tile : P.cobalt);
    s += path(`M${x0 - 2} 176L${x0 + wd + 2} 176L${x0 + wd + 8} 268L${x0 - 8} 268Z`, P.shadow, { opacity: 0.0 }) + st + path(`M${x0 - 2} 172L${x0 + wd + 2} 172L${x0 + wd + 2} 182L${x0 - 2} 182Z`, P.cobaltDeep) + line(`M${x0 + 4} 128L${x0 + 12} 176M${x0 + wd - 4} 128L${x0 + wd - 12} 176`, P.cobaltDeep, 4);
  } else if (def.apron === 'tile') {
    const x0 = 100 - w + 8;
    const wd = 2 * w - 16;
    s += path(`M${x0} 168L${x0 + wd} 168L${x0 + wd + 6} 268L${x0 - 6} 268Z`, P.tile) + path(`M${x0} 168L${x0 + wd} 168L${x0 + wd + 6} 268L${x0 - 6} 268Z`, 'none', { stroke: P.cobalt, 'stroke-width': 2.4 });
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) s += path(`M${x0 + 10 + c * 26} ${186 + r * 26}l9 -9l9 9l-9 9z`, P.cobalt, { opacity: 0.9 }) + circle(x0 + 19 + c * 26, 186 + r * 26, 2.2, P.lemon);
  }
  if (def.shirt === 'navy') {
    for (let i = 0; i < 6; i += 1) s += path(`M${100 - w - 6} ${146 + i * 20}L${100 + w + 6} ${146 + i * 20}L${100 + w + 6} ${156 + i * 20}L${100 - w - 6} ${156 + i * 20}Z`, '#1F3A6E', { opacity: 0.95 });
  }
  if (def.sailor) s += path(`M${100 - w + 2} ${top}L100 ${top + 56}L${100 + w - 2} ${top}L${100 + w + 8} ${top + 20}L100 ${top + 80}L${100 - w - 8} ${top + 20}Z`, def.collar) + path(`M${100 - 10} ${top + 56}L100 ${top + 44}L110 ${top + 56}L100 ${top + 80}Z`, P.terracotta);
  if (def.vest) s += path(`M${100 - w + 6} ${top + 4}L100 ${top + 22}L${100 + w - 6} ${top + 4}L${100 + w + 2} 260L${100 - w - 2} 260Z`, def.vest) + circle(100, 190, 3, P.lemon) + circle(100, 218, 3, P.lemon);
  if (def.collar && !def.sailor) s += path(`M${100 - 22} ${top - 4}Q100 ${top + 24} ${100 + 22} ${top - 4}L${100 + 30} ${top + 4}Q100 ${top + 36} ${100 - 30} ${top + 4}Z`, def.collar === P.tile ? P.tile : def.collar);
  if (!def.collar && !def.sailor && !def.vest && !def.shirt) s += path(`M${100 - 20} ${top - 3}Q100 ${top + 22} ${100 + 20} ${top - 3}`, P.skin, { opacity: 0 });
  return s;
}

function arm(def, side, hand, pose, ink) {
  const sx = side === 'L' ? 62 : 138;
  const sy = 142;
  const [hx, hy] = hand;
  const out = side === 'L' ? -1 : 1;
  const mx = (sx + hx) / 2 + out * 16;
  const my = (sy + hy) / 2 + 14;
  const sleeve = def.rolled ? 'half' : def.shirt || def.sailor ? 'full' : def.kid && !def.hat && def.dress !== P.lemon ? 'cap' : 'cap';
  const skin = SKIN;
  const skinShade = P.skinShade;
  const sleeveCol = def.dress;
  const tSleeve = tone(sleeveCol);
  let s = '';
  const upper = stroke([[sx, sy], [mx, my], [mx + (hx - mx) * 0.1, my + (hy - my) * 0.1]], 22, 5 + (side === 'L' ? 0 : 3));
  const fore = stroke([[mx, my], [(mx + hx) / 2, (my + hy) / 2], [hx, hy]], 18, 8 + (side === 'L' ? 0 : 2));
  s += path(fore, skinShade, { transform: 'translate(2 3)' }) + path(fore, skin);
  if (sleeve === 'full') s += path(upper, tSleeve.shade, { transform: 'translate(2 3)' }) + path(upper, sleeveCol);
  else if (sleeve === 'half') s += path(upper, skinShade, { transform: 'translate(2 3)' }) + path(upper, '#FFFFFF');
  else s += path(upper, skinShade, { transform: 'translate(2 3)' }) + path(upper, skin) + path(stroke([[sx - out * 2, sy - 4], [sx + out * 6, sy + 8]], 26, 3), sleeveCol);
  const r = pose.big ? 13 : 11.5;
  s += path(blob(hx + 2, hy + 3, r, r * 0.95, 40 + hx), skinShade) + path(blob(hx, hy, r, r * 0.95, 41 + hy), skin);
  if (pose.finger && side === 'R') s += path(stroke([[hx, hy - 4], [hx + 2, hy - 20]], 8, 3), skin);
  else if (pose.fist) s += path(blob(hx - out * 4, hy - 6, 6, 5, 50), skin);
  else s += path(blob(hx - out * (r * 0.8), hy - r * 0.5, 5.5, 4.5, 44 + hy), skin);
  return s;
}

function face(def, spec, ink) {
  const t = tone(SKIN, { lit: 0.15, shade: 0.3 });
  let s = path(blob(HEAD.x + 3, HEAD.y + 4, HEAD.rx, HEAD.ry, 61), P.skinShade) + path(blob(HEAD.x, HEAD.y, HEAD.rx, HEAD.ry, 62), SKIN);
  s += path(blob(HEAD.x - 16, HEAD.y - 14, 18, 14, 63), '#FFF2E0', { opacity: 0.5 });
  // ears
  s += path(blob(54, 70, 8, 11, 64), P.skinShade) + path(blob(146, 70, 8, 11, 65), P.skinShade);
  // cheeks
  s += path(blob(70, 88, 10, 7, 66), P.blush, { opacity: 0.4 }) + path(blob(130, 88, 10, 7, 67), P.blush, { opacity: 0.4 });
  if (spec.cheeks === 'drawn') s += path(blob(60, 86, 7, 11, 68), P.skinShade, { opacity: 0.8 }) + path(blob(140, 86, 7, 11, 69), P.skinShade, { opacity: 0.8 });
  s += eyes(spec.eyes, ink) + brows(spec.brows, ink);
  s += path(blob(100, 80, 4.4, 3.4, 70), P.skinShade);
  if (def.glasses) s += circle(80, 68, 14, 'none', { stroke: '#8E5A3A', 'stroke-width': 2.6 }) + circle(120, 68, 14, 'none', { stroke: '#8E5A3A', 'stroke-width': 2.6 }) + line('M94 66Q100 62 106 66', '#8E5A3A', 2.6);
  s += mouth(spec.mouth, ink);
  if (def.moustache) s += path('M76 86Q88 80 100 86Q112 80 124 86Q114 96 100 90Q86 96 76 86Z', '#F2F2EC') + path('M80 86Q88 82 100 87', '#CFCFC4', { opacity: 0.8 });
  if (spec.glint) s += path('M142 44l3 6l6 3l-6 3l-3 6l-3 -6l-6 -3l6 -3z', P.lemonLight);
  return s;
}

// ---- assemble ----------------------------------------------------------------------------

const cache = new Map();

/**
 * One person in one state as an SVG group string in a 200 by 360 box (feet at y = 360).
 * opts: `bust` omits the legs (for figures behind a counter).
 */
export function person(id, state = 'idle', opts = {}) {
  const key = `${id}|${state}|${opts.bust ? 'b' : 'f'}`;
  if (cache.has(key)) return cache.get(key);
  const def = PEOPLE[id];
  if (!def) return '';
  const spec = FACES[state] || FACES.idle;
  const pose = POSES[POSE_FOR[state] || 'rest'];
  const lift = pose.lift || 0;
  const hairBack = hair(def.style, def.hair, true);
  const hairFront = hair(def.style, def.hair, false);
  const hat = def.hat ? HATS[def.hat](def.hat === 'straw' && id === 'daddy' ? P.cobaltDeep : P.cobalt) : '';
  const legs = opts.bust
    ? ''
    : path('M70 264L130 264L128 340L104 340L100 290L96 340L72 340Z', def.id === 'tristan' ? '#C9B27C' : '#3A3A8C', { opacity: 0.0 })
      + path('M74 264h24l-2 74h-22z', P.skin) + path('M102 264h24l0 74h-22z', P.skin) + path('M66 336q16 -8 34 0l0 14h-34z', P.terracottaDeep) + path('M100 336q16 -8 34 0l0 14h-34z', P.terracottaDeep);
  const lifted = (g) => `<g transform="translate(0 ${lift})">${g}</g>`;
  const hairLift = spec.lift ? 'translate(0 -4)' : '';
  const prop = def.fiddle && (state === 'playing' || state === 'waiting' || state === 'idle') ? fiddle(state) : '';
  const basket = def.basket ? `<g transform="translate(150 224)">${path('M-22 -4Q0 -34 22 -4L18 28L-18 28Z', '#C99A55')}${line('M-20 6H20M-18 16H18', '#8E6A32', 3)}${line('M-22 -4Q0 -40 22 -4', '#8E6A32', 4)}${path(blob(-6, -10, 8, 6, 71), P.lemon)}${path(blob(8, -12, 7, 6, 72), P.lemon)}</g>` : '';
  const out = `<g class="person ${id} ${state}" data-id="${id}">
<g class="body">${legs}
<g transform="translate(0 ${lift})"><g class="breath">${torso({ ...def, id }, 0)}
<rect x="88" y="104" width="24" height="34" fill="${SKIN}" rx="8"/>
${arm(def, 'L', pose.L, pose, INK)}${arm(def, 'R', pose.R, pose, INK)}
<g class="head" transform="${hairLift}">
${hairBack}${face(def, spec, INK)}${hairFront}${hat}${def.flower ? path(blob(142, 24, 11, 10, 80), def.flower) + circle(142, 24, 4, P.lemon) : ''}
</g>${basket}${prop}</g></g></g></g>`;
  cache.set(key, out);
  return out;
}

function fiddle(state) {
  const t = tone('#B0622C');
  if (state === 'playing') return `<g transform="translate(62 128) rotate(-26)">${path(blob(0, 0, 34, 20, 90), t.shade)}${path(blob(-2, -2, 33, 19, 91), t.base)}${path('M30 -4H72', '#5A3A1C', 6)}${line('M-12 -2H60', '#F6EAC8', 1.6)}<g transform="translate(-24 28) rotate(40)">${path('M0 0H80', 'none')}${line('M0 0L84 -8', '#7A5A32', 3.4)}</g></g>`;
  return `<g transform="translate(100 246) rotate(-6)">${path(blob(0, 0, 38, 17, 92), t.shade)}${path(blob(-2, -2, 37, 16, 93), t.base)}${path('M34 -3H80', '#5A3A1C', 6)}</g>`;
}

export { PEOPLE, FACES, POSES, HEAD };
