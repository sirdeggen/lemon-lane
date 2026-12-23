// The cast, drawn in this game's own style: gouache figures in a 200 by 360 box (feet at y = 360), each with their
// own height, shoulders, head, hair mass, clothes and way of standing. Faces are turned a little, arms bend at the
// elbow, hands have fingers and a thumb. person(id, state) returns an SVG group string; the view moves, scales and
// animates the group.
import { CAST, SKIN as CAST_SKIN } from '../../../cast.js';
import { P, mix, tone } from './palette.js';
import { blob } from './brush.js';
import { path, line, circle } from './shapes.js';

const INK = P.ink;
const HEAD = { x: 100, y: 66, rx: 46, ry: 48 };
const SHADE = P.cast;
// this game's skin is the cast's skin warmed with peach and ochre, its shade leaning violet, like gouache in strong sun
const SKIN = mix(CAST_SKIN, '#E8A06A', 0.3);
const SKIN_SHADE = mix(P.skinShade, '#B85F6E', 0.28);

// ---- who is who ---------------------------------------------------------------------------
// hs: height scale (kids 0.95 to 1.06, grown-ups 1.1 to 1.13), headS: head size, sh: half shoulder width,
// wa / hp: half waist and hip, turn: which way the face is turned (-1 left, 1 right), lean: weight shift in degrees.

const PEOPLE = {
  audrey: { hair: CAST.audrey.hair, style: 'ponytail', top: P.lemon, bottom: { kind: 'dress' }, apron: 'stripes', bow: P.cobalt, hs: 1, headS: 1.05, sh: 34, wa: 28, hp: 38, turn: -0.3, lean: -2, shoe: P.cobalt, iris: '#4C7FB8', kid: true, leggings: P.tile, sleeve: 'cap' },
  rosa: { hair: '#D5D5DC', style: 'bun', top: P.terracotta, bottom: { kind: 'skirt', col: '#2B3F86', hem: 326 }, apron: 'tile', flower: '#FF7A6B', glasses: true, hs: 1.04, headS: 0.9, sh: 41, wa: 36, hp: 50, turn: 0.25, lean: 2, shoe: '#5A3A28', iris: '#6A4A2E', lash: true, sleeve: 'long' },
  mia: { hair: CAST.mia.hair, style: 'bob', top: '#12B5C4', bottom: { kind: 'dress' }, hat: 'straw', hs: 1.02, headS: 1, sh: 34, wa: 27, hp: 37, turn: 0.55, lean: 3, shoe: P.terracotta, iris: '#3A2A22', kid: true, leggings: P.tile, sleeve: 'cap' },
  luke: { hair: CAST.luke.hair, style: 'swept', top: '#F8F5EC', shirt: 'navy', bottom: { kind: 'trousers', col: '#C9B27C' }, hs: 1.05, headS: 0.96, sh: 38, wa: 33, hp: 38, turn: -0.5, lean: -3, shoe: '#F8F5EC', iris: '#5A3A28', kid: true, sleeve: 'cap' },
  olivia: { hair: CAST.olivia.hair, style: 'bun', top: '#F2705A', bottom: { kind: 'dress' }, hat: 'sun', hs: 0.95, headS: 1.04, sh: 32, wa: 27, hp: 38, turn: 0.2, lean: 1, shoe: '#F8F5EC', iris: '#3F8F7F', kid: true, leggings: P.tile, sleeve: 'cap' },
  hugh: { hair: CAST.hugh.hair, style: 'short', top: '#F8F5EC', collar: P.cobaltDeep, sailor: true, bottom: { kind: 'trousers', col: '#1F3A6E' }, hat: 'bucket', hs: 0.97, headS: 1, sh: 36, wa: 32, hp: 36, turn: -0.35, lean: 3, shoe: '#6B4A2E', iris: '#5A3A28', kid: true, sleeve: 'cap' },
  bella: { hair: CAST.bella.hair, style: 'pigtails', top: '#F07AAA', bottom: { kind: 'dress' }, basket: true, hs: 1.02, headS: 1.02, sh: 33, wa: 27, hp: 40, turn: 0.4, lean: -2, shoe: '#F8F5EC', iris: '#5A3A28', kid: true, leggings: P.tile, sleeve: 'cap' },
  tristan: { hair: CAST.tristan.hair, style: 'short', top: '#E9B44C', bottom: { kind: 'trousers', col: '#7A6A55' }, hat: 'cap', hs: 1.06, headS: 0.95, sh: 39, wa: 35, hp: 38, turn: -0.2, lean: 2, shoe: '#2F5A8A', iris: '#4C7FB8', sleeve: 'cap' },
  daddy: { hair: CAST.daddy.hair, style: 'short', top: '#F8F5EC', rolled: true, bottom: { kind: 'trousers', col: '#9FB0CF' }, hat: 'straw', hs: 1.13, headS: 0.88, sh: 48, wa: 42, hp: 44, turn: 0.35, lean: -2, shoe: '#6B4A2E', iris: '#4C7FB8', sleeve: 'rolled' },
  mommy: { hair: CAST.mommy.hair, style: 'long', top: P.cobalt, bottom: { kind: 'skirt', col: P.cobalt, hem: 322 }, hat: 'linen', hs: 1.1, headS: 0.9, sh: 38, wa: 29, hp: 42, turn: -0.4, lean: 3, shoe: '#C99A55', iris: '#6A4A2E', lash: true, sleeve: 'cap' },
  tomas: { hair: '#EFEFEA', style: 'short', top: '#6E4A2E', vest: '#2F5A2A', bottom: { kind: 'trousers', col: '#3A3A5C' }, hat: 'flat', moustache: true, fiddle: true, hs: 1.11, headS: 0.9, sh: 46, wa: 40, hp: 42, turn: 0.45, lean: -3, shoe: '#2A2420', iris: '#5A3A28', sleeve: 'long' },
};
export const PERSON_IDS = Object.keys(PEOPLE);

// ---- faces -------------------------------------------------------------------------------
// brows: up (raised), one (one raised), sad (inner ends up: worry, never anger), mid.

const FACES = {
  idle: { eyes: 'open', brows: 'mid', mouth: 'soft' },
  glad: { eyes: 'open', brows: 'up', mouth: 'open', tilt: -3 },
  thinking: { eyes: 'up', brows: 'focus', mouth: 'focus', tilt: -5 },
  counting: { eyes: 'down', brows: 'focus', mouth: 'small' },
  handing: { eyes: 'open', brows: 'up', mouth: 'smile' },
  pouring: { eyes: 'down', brows: 'focus', mouth: 'small', tilt: 2 },
  squeeze: { eyes: 'squeeze', brows: 'sad', mouth: 'grit' },
  relief: { eyes: 'happy', brows: 'up', mouth: 'smile' },
  run: { eyes: 'open', brows: 'up', mouth: 'open' },
  sip: { eyes: 'happy', brows: 'mid', mouth: 'smile' },
  wave: { eyes: 'open', brows: 'up', mouth: 'open', tilt: -3 },
  laugh: { eyes: 'happy', brows: 'up', mouth: 'open', tilt: -4 },
  'kind-stern': { eyes: 'open', brows: 'one', mouth: 'smile' },
  shrug: { eyes: 'open', brows: 'up', mouth: 'wry' },
  thirsty: { eyes: 'droop', brows: 'sad', mouth: 'sigh', tilt: 5 },
  drinking: { eyes: 'happy', brows: 'up', mouth: 'smile' },
  waiting: { eyes: 'open', brows: 'mid', mouth: 'soft' },
  playing: { eyes: 'happy', brows: 'up', mouth: 'smile', tilt: -3 },
  // taste faces
  sour: { eyes: 'squeeze', brows: 'sad', mouth: 'pucker', cheeks: 'drawn' },
  sweet: { eyes: 'heavy', brows: 'mid', mouth: 'tongue', syrup: true },
  weak: { eyes: 'half', brows: 'up', mouth: 'flat' },
  strong: { eyes: 'wide', brows: 'up', mouth: 'o', lift: true },
  good: { eyes: 'happy', brows: 'up', mouth: 'grin', glint: true },
};

// ---- poses: where the hands go (and what they do), in local units ----------------------------

const POSES = {
  rest: { L: [50, 250, 'rest'], R: [150, 250, 'rest'] },
  glad: { L: [48, 244, 'open'], R: [166, 92, 'open'], lift: -2 },
  thinking: { L: [64, 214, 'rest'], R: [116, 114, 'rest', 'in'] },
  counting: { L: [58, 250, 'rest'], R: [154, 198, 'point'] },
  handing: { L: [62, 226, 'open'], R: [140, 214, 'open'], big: true },
  pouring: { L: [84, 226, 'cup'], R: [118, 226, 'cup'] },
  squeeze: { L: [58, 250, 'rest'], R: [128, 172, 'fist'] },
  relief: { L: [52, 252, 'rest'], R: [148, 252, 'rest'], lift: 6 },
  wave: { L: [56, 250, 'rest'], R: [166, 90, 'open'] },
  point: { L: [58, 250, 'rest'], R: [176, 160, 'point'] },
  shrug: { L: [32, 190, 'open'], R: [168, 190, 'open'] },
  thirsty: { L: [54, 240, 'rest'], R: [112, 138, 'rest', 'in'] },
  hold: { L: [82, 236, 'cup'], R: [118, 236, 'cup'] },
  hips: { L: [70, 224, 'fist'], R: [130, 224, 'fist'] },
  playing: { L: [62, 186, 'open'], R: [150, 150, 'open'] },
  run: { L: [44, 214, 'open'], R: [152, 166, 'open'] },
};
const POSE_FOR = { idle: 'rest', glad: 'glad', thinking: 'thinking', counting: 'counting', handing: 'handing', pouring: 'pouring', squeeze: 'squeeze', relief: 'relief', wave: 'wave', laugh: 'glad', 'kind-stern': 'hips', shrug: 'shrug', thirsty: 'thirsty', drinking: 'hold', waiting: 'hold', playing: 'playing', run: 'run', sip: 'hold', sour: 'rest', sweet: 'rest', weak: 'rest', strong: 'rest', good: 'glad' };

// Audrey is glad to be at her stand: her resting face has gently lifted brows and a full smile, and the working faces
// (counting, pouring, thinking) keep the lifted brows and a smile, so she never looks cross, on any screen.
const GLAD = { idle: { eyes: 'open', brows: 'glad', mouth: 'smile' }, waiting: { eyes: 'open', brows: 'glad', mouth: 'smile' }, counting: { eyes: 'down', brows: 'glad', mouth: 'small' }, pouring: { eyes: 'down', brows: 'glad', mouth: 'small', tilt: 2 }, thinking: { eyes: 'up', brows: 'glad', mouth: 'small', tilt: -5 } };
const faceFor = (id, state) => (id === 'audrey' && GLAD[state]) || FACES[state] || FACES.idle;

export const STATES = Object.keys(FACES);

// ---- the face ----------------------------------------------------------------------------

/** One eye at (x, 0) in head coordinates: white, iris looking somewhere, a lid, lashes. side: -1 left eye, 1 right eye. */
function oneEye(x, kind, def, ink, gaze, side) {
  const lash = def.lash ? line(`M${x + side * 9} -1L${x + side * 13} -4M${x + side * 8} -5L${x + side * 11} -9`, ink, 1.8) : '';
  switch (kind) {
    case 'happy': {
      // smiling eyes: open and a little narrowed, the lower lid pushed up by the cheek, never a bare dash
      const ball = `M${x - 9.5} 2a9.5 5.6 0 1 0 19 0a9.5 5.6 0 1 0 -19 0`;
      return path(ball, '#FFFFFF') + circle(x, 2.4, 4.6, def.iris || '#4A3224') + circle(x, 2.4, 2.5, ink) + circle(x - 1.6, 1, 1.3, '#FFFFFF') + path(ball, 'none', { stroke: SKIN_SHADE, 'stroke-width': 1.1 }) + line(`M${x - 11} 1Q${x} -9 ${x + 11} 1`, ink, 3.4) + line(`M${x - 8} 8Q${x} 11 ${x + 8} 8`, SKIN_SHADE, 2) + lash;
    }
    case 'squeeze': return line(`M${x - 8} -3L${x + 7} 2M${x - 8} 7L${x + 7} 2`, ink, 3);
    case 'heavy': return path(`M${x - 9} 0Q${x} 11 ${x + 9} 0L${x + 9} -3Q${x} -4 ${x - 9} -3Z`, ink) + line(`M${x - 10} -3Q${x} -6 ${x + 10} -3`, ink, 3);
    case 'half': return path(`M${x - 8} 2Q${x} 12 ${x + 8} 2Z`, ink) + line(`M${x - 9} 1L${x + 9} 1`, ink, 3);
    case 'wide': return circle(x, 2, 11.5, '#FFFFFF') + circle(x, 2, 11.5, 'none', { stroke: ink, 'stroke-width': 2.4 }) + circle(x, 2, 5.8, def.iris || ink) + circle(x, 2, 3, ink) + circle(x - 2, 0, 1.8, '#fff');
    default: {
      const droop = kind === 'droop' ? 0.26 : 0;
      const gx = kind === 'up' ? -1.5 : gaze;
      const gy = kind === 'up' ? -4 : kind === 'down' ? 4 : kind === 'droop' ? 2.5 : 0;
      const ball = `M${x - 9.5} 1a9.5 8.6 0 1 0 19 0a9.5 8.6 0 1 0 -19 0`;
      let s = path(ball, '#FFFFFF');
      s += circle(x + gx, 1 + gy, 5.8, def.iris || '#4A3224') + circle(x + gx, 1 + gy, 3, ink) + circle(x + gx - 1.8, gy - 1.5, 1.7, '#FFFFFF');
      s += path(ball, 'none', { stroke: SKIN_SHADE, 'stroke-width': 1.2 });
      if (droop) {
        const ly = -7.6 + droop * 15;
        s += path(`M${x - 11} -12H${x + 11}V${ly}Q${x} ${ly + 4} ${x - 11} ${ly}Z`, SKIN) + line(`M${x - 10} ${ly}Q${x} ${ly + 4} ${x + 10} ${ly}`, ink, 2.2);
      } else s += line(`M${x - 10} -1Q${x} -11 ${x + 10} -1`, ink, 3.2);
      return s + (droop ? '' : lash);
    }
  }
}

function eyes(kind, def, ink, tx) {
  const gaze = Math.sign(def.turn || 0) * 1.6;
  return `<g transform="translate(${tx} 66)"><g class="eyes">${oneEye(80, kind, def, ink, gaze, -1)}${oneEye(120, kind, def, ink, gaze, 1)}</g></g>`;
}

function brows(kind, tx, col) {
  const b = (d) => line(d, col, 4);
  switch (kind) {
    case 'up': return b(`M${68 + tx} 46Q${80 + tx} 38 ${92 + tx} 44`) + b(`M${108 + tx} 44Q${120 + tx} 38 ${132 + tx} 46`);
    // gently raised, the outer ends lifted: a face that is glad to be here
    case 'glad': return b(`M${68 + tx} 47Q${80 + tx} 39 ${92 + tx} 43`) + b(`M${108 + tx} 43Q${120 + tx} 39 ${132 + tx} 47`);
    case 'one': return b(`M${68 + tx} 50Q${80 + tx} 46 ${92 + tx} 49`) + b(`M${108 + tx} 40Q${120 + tx} 34 ${132 + tx} 42`);
    // the inner ends lift: worry and thirst, never the scowl
    case 'sad': return b(`M${67 + tx} 55Q${79 + tx} 49 ${92 + tx} 43`) + b(`M${108 + tx} 43Q${121 + tx} 49 ${133 + tx} 55`);
    // a little frown of attention: the inner ends dip, the outer ends stay high
    case 'focus': return b(`M${68 + tx} 48Q${80 + tx} 44 ${92 + tx} 49`) + b(`M${108 + tx} 49Q${120 + tx} 44 ${132 + tx} 48`);
    default: return b(`M${68 + tx} 50Q${80 + tx} 45 ${92 + tx} 48`) + b(`M${108 + tx} 48Q${120 + tx} 45 ${132 + tx} 50`);
  }
}

function mouth(kind, ink, tx) {
  const at = (inner) => `<g transform="translate(${100 + tx} 95)">${inner}</g>`;
  switch (kind) {
    case 'open': return at(path('M-15 -3Q0 24 15 -3Q0 2 -15 -3Z', '#7A2E3A') + path('M-12 -2Q0 3 12 -2L10 2Q0 6 -10 2Z', '#fff') + path('M-7 9Q0 5 7 9Q0 15 -7 9Z', '#E8607A'));
    case 'grin': return at(path('M-19 -5Q0 28 19 -5Q0 2 -19 -5Z', '#7A2E3A') + path('M-15 -4Q0 3 15 -4L13 1Q0 7 -13 1Z', '#fff') + line('M-21 -7Q-24 -2 -20 1', ink, 2.4) + line('M21 -7Q24 -2 20 1', ink, 2.4));
    case 'o': return at('<ellipse cx="0" cy="3" rx="6.5" ry="8.5" fill="#7A2E3A"/>');
    case 'pucker': return at('<ellipse cx="0" cy="2" rx="4.5" ry="5.5" fill="#7A2E3A"/>' + line('M-9 -2Q-5 -6 -2 -2M9 -2Q5 -6 2 -2', ink, 2));
    case 'flat': return at(line('M-10 3Q0 1 10 3', ink, 3.4));
    case 'soft': return at(line('M-10 0Q0 8 10 0', ink, 3.4) + line('M-11.5 -2Q-12.5 -1 -12 1', ink, 2) + line('M11.5 -2Q12.5 -1 12 1', ink, 2));
    case 'focus': return at(line('M-7 2Q0 4 7 1', ink, 3.4));
    case 'small': return at(line('M-8 1Q0 7 8 1', ink, 3.4));
    case 'sigh': return at(line('M-8 4Q0 1 8 4', ink, 3));
    case 'wry': return at(line('M-9 4Q0 6 10 -2', ink, 3.4) + line('M11 -3Q13 -4 14 -6', ink, 2.2));
    case 'grit': return at(path('M-13 -1L13 -1L11 7L-11 7Z', '#fff') + line('M-13 -1L13 -1L11 7L-11 7Z', ink, 2.4) + line('M-4 -1V7M4 -1V7', ink, 1.6));
    case 'tongue': return at(line('M-14 -2Q0 12 14 -2', ink, 3.4) + path('M-6 5Q0 24 6 5Q0 8 -6 5Z', '#E8607A') + line('M0 12V20', '#E8A020', 2.2));
    default: return at(line('M-14 -2Q0 12 14 -2', ink, 3.6));
  }
}

function hair(def, back) {
  const style = def.style;
  const t = tone(def.hair, { lit: 0.25, shade: 0.3 });
  if (back) {
    switch (style) {
      case 'long': return path('M56 52Q38 112 54 156Q78 166 84 148L80 70Z', t.shade) + path('M144 52Q162 112 146 156Q122 166 116 148L120 70Z', t.shade) + path('M58 54Q42 112 56 152Q74 158 82 146L78 72Z', t.base) + path('M142 54Q158 112 144 152Q126 158 118 146L122 72Z', t.base) + path(blob(100, 50, 53, 44, 11), t.base);
      case 'bob': return path('M52 48Q36 80 42 112Q66 122 82 110L80 60Z', t.shade) + path('M148 48Q164 80 158 112Q134 122 118 110L120 60Z', t.shade) + path(blob(100, 50, 53, 44, 12), t.base) + path('M54 56Q40 84 46 108Q64 114 78 106L76 62Z', t.base) + path('M146 56Q160 84 154 108Q136 114 122 106L124 62Z', t.base);
      case 'pigtails': return path(blob(100, 50, 52, 44, 13), t.base) + `<g transform="rotate(14 40 90)">${path(blob(38, 98, 14, 30, 33), t.shade)}${path(blob(36, 96, 13, 28, 34), t.base)}</g><g transform="rotate(-14 160 90)">${path(blob(162, 98, 14, 30, 35), t.shade)}${path(blob(164, 96, 13, 28, 36), t.base)}</g>`;
      // a high ponytail gathered at the back of the head: a full, rounded tail which swings out and hangs to the shoulder
      case 'ponytail': return `<g class="tail">${path('M136 26C158 2 196 18 196 66C196 100 186 122 168 138C168 112 164 92 152 80L138 46Z', t.shade, { transform: 'translate(3 3)' })}${path('M136 26C158 2 196 18 196 66C196 100 186 122 168 138C168 112 164 92 152 80L138 46Z', t.base)}${path('M150 22C172 10 190 30 188 64C186 88 180 104 174 116C178 86 176 46 150 22Z', t.lit, { opacity: 0.55 })}${line('M158 40C176 52 182 82 174 118', t.shade, 2, { opacity: 0.5 })}${line('M150 56C164 70 168 92 164 112', t.shade, 2, { opacity: 0.4 })}</g>` + path(blob(100, 50, 52, 44, 13), t.base);
      case 'bun': return path(blob(100, 54, 50, 46, 14), t.base) + path(blob(100, 21, 20, 17, 15), t.shade) + path(blob(98, 19, 18, 15, 16), t.base) + path(blob(94, 15, 8, 6, 17), t.lit, { opacity: 0.8 });
      // a cap of hair only: it ends at the temples and never wraps the chin
      default: return path('M52 66Q44 22 100 12Q156 22 148 66Q138 50 126 44Q100 36 74 44Q62 50 52 66Z', t.shade, { transform: 'translate(1 2)' }) + path('M51 66Q44 20 100 11Q156 20 149 66Q140 48 126 42Q100 34 74 42Q60 48 51 66Z', t.base);
    }
  }
  const fringe = {
    long: 'M52 70Q50 12 100 14Q150 12 148 70Q136 38 112 34Q92 50 52 70Z',
    bob: 'M50 62Q50 14 100 14Q150 14 150 62L146 50Q100 40 54 50Z',
    pigtails: 'M52 62Q54 16 100 16Q146 16 148 62Q132 36 110 34Q90 52 52 62Z',
    ponytail: 'M54 62Q56 16 100 16Q144 16 146 62Q130 40 108 34Q90 50 54 62Z',
    bun: 'M54 62Q58 18 100 18Q142 18 146 62Q128 42 106 36Q90 50 54 62Z',
    short: 'M52 62Q52 18 100 18Q148 18 148 62Q138 50 126 44Q100 36 74 46Q60 52 52 62Z',
    swept: 'M52 62Q50 16 104 16Q150 18 148 62Q142 44 118 36Q92 30 70 46Q60 52 52 62Z',
  }[style] || '';
  let s = path(fringe, t.base) + path(fringe, t.lit, { opacity: 0.35, transform: 'translate(-2 -3) scale(.98)' });
  if (style === 'ponytail') {
    const bow = def.bow || P.cobalt;
    // the hair tie: a band round the gathered hair and a cobalt bow, so the tail is plainly a tail
    s += path(blob(136, 28, 13, 11, 19), t.base) + `<g transform="rotate(-24 139 29)">${path('M139 29C128 14 114 20 118 31C121 40 132 39 139 29Z', bow)}${path('M139 29C150 14 164 20 160 31C157 40 146 39 139 29Z', bow)}${path('M139 29C130 21 123 24 124 30', 'none', { stroke: mix(bow, '#FFFFFF', 0.3), 'stroke-width': 2 })}${path('M139 29C148 21 155 24 154 30', 'none', { stroke: mix(bow, '#FFFFFF', 0.3), 'stroke-width': 2 })}${circle(139, 29, 5.5, mix(bow, '#000000', 0.18))}</g>`;
  }
  if (style === 'pigtails') s += path('M36 74l12 -4l2 10l-12 4z', P.lemon) + path('M164 74l-12 -4l-2 10l12 4z', P.lemon);
  return s;
}

const HATS = {
  straw: (c) => { const t = tone('#E6C176'); return path(blob(100, 38, 84, 17, 21), t.shade) + path(blob(98, 35, 82, 16, 22), t.base) + path(blob(100, 22, 43, 28, 23), t.shade, { transform: 'translate(2 2)' }) + path(blob(98, 20, 42, 27, 24), t.base) + path('M60 30Q100 40 140 30L140 36Q100 46 60 36Z', c || P.cobalt) + path(blob(86, 12, 18, 9, 25), t.lit, { opacity: 0.8 }); },
  sun: () => { const t = tone('#FFFFFF', { lit: 0, shade: 0.18 }); return path(blob(100, 38, 86, 18, 26), t.shade) + path(blob(98, 35, 84, 17, 27), t.base) + path(blob(98, 20, 42, 26, 28), t.base) + path('M58 30Q100 42 142 30L142 37Q100 49 58 37Z', '#F2705A'); },
  bucket: () => { const t = tone('#F4F1E6'); return path('M58 28Q100 -4 142 28L156 44Q100 54 44 44Z', t.shade) + path('M58 26Q100 -6 142 26L152 40Q100 50 48 40Z', t.base) + path('M54 36Q100 46 150 36L152 41Q100 52 48 41Z', P.cobaltDeep); },
  cap: () => { const t = tone(P.cobalt); return path('M52 40Q52 4 100 4Q148 4 148 40Q100 30 52 40Z', t.shade) + path('M52 38Q52 2 100 2Q148 2 148 38Q100 28 52 38Z', t.base) + path('M120 36Q170 30 168 42Q150 46 118 42Z', t.shade) + circle(100, 4, 4, P.lemon); },
  flat: () => { const t = tone('#7A6A55'); return path('M48 40Q50 10 100 10Q150 10 152 40Q100 30 48 40Z', t.shade) + path('M48 38Q50 8 100 8Q150 8 152 38Q100 28 48 38Z', t.base) + path('M110 36Q158 32 156 42Q140 46 108 42Z', t.shade); },
  linen: () => { const t = tone('#EEE3C9'); return path(blob(100, 38, 92, 20, 29), t.shade) + path(blob(98, 35, 90, 19, 30), t.base) + path(blob(98, 20, 44, 26, 31), t.base) + path('M56 32Q100 44 144 32L144 39Q100 51 56 39Z', P.cobalt); },
};

// ---- the body ----------------------------------------------------------------------------

/** A hand at (0, 0) pointing along +x (the forearm's direction). side: +1 right arm, -1 left arm (thumb on the inner side). */
function hand(kind, side, big) {
  const k = big ? 1.12 : 1;
  const tint = (d, w) => line(d, SKIN_SHADE, w, { transform: 'translate(1.4 2)' }) + line(d, SKIN, w);
  const fan = (a, len) => `M12 ${(a * 3.2).toFixed(1)}l${(len * Math.cos(a * 0.16)).toFixed(1)} ${(len * Math.sin(a * 0.16) + a * 0.4).toFixed(1)}`;
  const thumb = (len, ang) => `M6 ${side * 5}l${(len * Math.cos(ang)).toFixed(1)} ${(side * len * Math.sin(ang)).toFixed(1)}`;
  const four = [-1.5, -0.5, 0.5, 1.5];
  let s = '';
  switch (kind) {
    case 'open':
      // an open hand: fingers together with a little fan, the thumb out to the side
      s += four.map((a, i) => tint(fan(a * 1.0, 12 - Math.abs(a) * 1.4 + (i === 1 || i === 2 ? 2 : 0)), 5.6)).join('') + tint(thumb(10, 0.9), 5.6);
      break;
    case 'point':
      s += tint('M12 -2l20 -1', 5.2) + [0.4, 1.2, 2].map((a) => tint(`M11 ${(a * 3).toFixed(1)}l7 ${(a * 1.3).toFixed(1)}`, 4.8)).join('') + tint(thumb(8, 0.5), 5);
      break;
    case 'fist':
      s += four.map((a) => `<circle cx="14" cy="${(a * 3.6).toFixed(1)}" r="3.9" fill="${SKIN_SHADE}"/><circle cx="13" cy="${(a * 3.6 - 0.5).toFixed(1)}" r="3.7" fill="${SKIN}"/>`).join('') + tint(`M6 ${side * 6}q8 ${side * 5} 12 ${side}`, 5);
      break;
    case 'cup':
      s += four.map((a) => tint(`M12 ${(a * 3.4).toFixed(1)}q9 ${(a * 0.6).toFixed(1)} 11 ${(a * 2 + 2).toFixed(1)}`, 4.8)).join('') + tint(thumb(9, 0.7), 5);
      break;
    default: // relaxed: four fingers hanging a little apart, the thumb alongside
      s += four.map((a, i) => tint(`M12 ${(a * 3.4).toFixed(1)}l${i === 1 || i === 2 ? 14 : 12} ${(a * 1.1).toFixed(1)}`, 4.8)).join('') + tint(thumb(9, 0.45), 5);
  }
  // the palm goes on top of the finger roots
  const palm = blob(6, 0, 9, 8.4, 40);
  return `<g transform="scale(${k})">${s}${path(palm, SKIN_SHADE, { transform: 'translate(1.2 1.8)' })}${path(palm, SKIN)}</g>`;
}

const along = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
const seg = (p, q) => `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;

/** Two-bone arm from the shoulder to the hand target; the elbow bends outward and down. */
function arm(def, side, target, pose) {
  const out = side === 'L' ? -1 : 1;
  const S = [100 + out * (def.sh - 6), 144];
  const [hx0, hy0, kind, bend] = target;
  const Lu = 56;
  const Lf = 54;
  let dx = hx0 - S[0];
  let dy = hy0 - S[1];
  let d = Math.hypot(dx, dy);
  const maxD = Lu + Lf - 2;
  if (d > maxD) {
    dx = (dx / d) * maxD;
    dy = (dy / d) * maxD;
    d = maxD;
  }
  const H = [S[0] + dx, S[1] + dy];
  const a = (d * d + Lu * Lu - Lf * Lf) / (2 * d);
  const hh = Math.sqrt(Math.max(0, Lu * Lu - a * a));
  const ux = dx / d;
  const uy = dy / d;
  // the normal that points away from the body and down
  let nx = -uy;
  let ny = ux;
  // a hand brought to the chin keeps its elbow down and in; every other reach bends out and down
  const score = bend === 'in' ? -nx * out * 0.2 + ny : ny + nx * out * 0.6;
  if (score < 0) {
    nx = -nx;
    ny = -ny;
  }
  const E = [S[0] + ux * a + nx * hh, S[1] + uy * a + ny * hh];
  const col = def.top;
  const sl = def.sleeve || 'cap';
  const T = tone(col, { lit: 0.2, shade: 0.3 });
  const off = { transform: 'translate(1.6 2.4)' };
  // the forearm is slimmer than the upper arm and narrows to the wrist
  const W1 = along(E, H, 0.55);
  let s = line(seg(E, H), SKIN_SHADE, 13, off) + line(seg(S, E), SKIN_SHADE, 20, off) + line(seg(E, W1), SKIN_SHADE, 16, off) + line(seg(E, H), SKIN, 12) + line(seg(E, W1), SKIN, 15) + line(seg(S, E), SKIN, 19);
  if (sl === 'long') {
    const to = along(E, H, 0.78);
    s += line(seg(S, to), T.shade, 22, off) + line(seg(S, to), col, 21) + line(seg(S, to), T.lit, 6, { opacity: 0.5, transform: 'translate(-4 -1)' });
  } else if (sl === 'rolled') {
    const to = along(S, E, 0.92);
    s += line(seg(S, to), '#FFFFFF', 22) + line(seg(S, to), T.lit, 6, { opacity: 0.5, transform: 'translate(-4 -1)' }) + line(seg(along(S, E, 0.9), along(S, E, 1)), '#E6E0D0', 23);
  } else {
    const to = along(S, E, 0.46);
    s += line(seg(S, to), T.shade, 23, off) + line(seg(S, to), col, 22);
  }
  const ang = (Math.atan2(H[1] - E[1], H[0] - E[0]) * 180) / Math.PI;
  s += `<g transform="translate(${H[0].toFixed(1)} ${H[1].toFixed(1)}) rotate(${ang.toFixed(1)}) translate(-4 0)">${hand(kind || 'rest', out, pose.big)}</g>`;
  return { svg: s, hand: H };
}

/** Soft cobalt-violet fold shapes under the cloth. */
function folds(hp, top, hem) {
  const c = (d, o) => path(d, SHADE, { opacity: o, style: 'mix-blend-mode:multiply' });
  const mid = (top + hem) / 2;
  return c(`M${100 + hp * 0.2} ${top + 60}Q${100 + hp * 0.5} ${mid} ${100 + hp * 0.7} ${hem - 6}L${100 + hp * 0.2} ${hem - 4}Z`, 0.2) + c(`M${100 - hp * 0.4} ${top + 70}Q${100 - hp * 0.5} ${mid} ${100 - hp * 0.65} ${hem - 8}L${100 - hp * 0.25} ${hem - 4}Z`, 0.14) + c(`M${100 + hp * 0.95} ${top + 10}Q${100 + hp * 1.05} ${top + 100} ${100 + hp * 1.15} ${hem - 4}L${100 + hp * 0.7} ${hem - 4}Q${100 + hp * 0.9} ${top + 90} ${100 + hp * 0.8} ${top + 10}Z`, 0.28);
}

/** The torso and what is on it, drawn before the arms. */
function torso(def, full) {
  const { sh, wa, hp } = def;
  const top = 132;
  const dress = def.bottom.kind === 'dress';
  const hem = 296;
  const t = tone(def.top, { lit: 0.2, shade: 0.3 });
  const shoulders = `M${100 - sh} ${top + 8}Q${100 - sh + 2} ${top - 4} 100 ${top - 6}Q${100 + sh - 2} ${top - 4} ${100 + sh} ${top + 8}`;
  const body = dress && full
    ? `${shoulders}L${100 + wa + 2} 196L${100 + hp + 22} ${hem}Q100 ${hem + 12} ${100 - hp - 22} ${hem}L${100 - wa - 2} 196Z`
    : `${shoulders}L${100 + wa + 2} 200L${100 + hp + 6} 266Q100 278 ${100 - hp - 6} 266L${100 - wa - 2} 200Z`;
  let s = path(body, t.shade, { transform: 'translate(3 3)' }) + path(body, t.base);
  s += path(`M${100 - sh + 4} ${top + 4}Q${100 - sh + 8} 200 ${100 - wa} 230Q${100 - wa + 14} 190 ${100 - sh + 24} ${top + 2}Z`, t.lit, { opacity: 0.5 });
  s += folds(hp, top, dress && full ? hem : 266);
  const lower = dress && full ? 292 : 268;
  if (def.apron === 'stripes') {
    const x0 = 100 - wa + 4;
    const wd = 2 * wa - 8;
    const sp = full ? 3 : 2;
    for (let i = 0; i < 7; i += 1) s += path(`M${x0 + (i * wd) / 7} 182L${x0 + ((i + 1) * wd) / 7} 182L${x0 + ((i + 1) * wd) / 7 + sp} ${lower}L${x0 + (i * wd) / 7 - sp} ${lower}Z`, i % 2 ? P.tile : P.cobalt);
    s += path(`M${x0 - 2} 176L${x0 + wd + 2} 176L${x0 + wd + 2} 187L${x0 - 2} 187Z`, P.cobaltDeep) + line(`M${x0 + 4} 130L${x0 + 12} 178M${x0 + wd - 4} 130L${x0 + wd - 12} 178`, P.cobaltDeep, 4);
  } else if (def.apron === 'tile') {
    const x0 = 100 - wa + 4;
    const wd = 2 * wa - 8;
    s += path(`M${x0} 172L${x0 + wd} 172L${x0 + wd + 8} 272L${x0 - 8} 272Z`, P.tile) + path(`M${x0} 172L${x0 + wd} 172L${x0 + wd + 8} 272L${x0 - 8} 272Z`, 'none', { stroke: P.cobalt, 'stroke-width': 2.6 });
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) s += path(`M${x0 + 12 + c * 26} ${190 + r * 26}l9 -9l9 9l-9 9z`, P.cobalt, { opacity: 0.9 }) + circle(x0 + 21 + c * 26, 190 + r * 26, 2.2, P.lemon);
  }
  if (def.shirt === 'navy') for (let i = 0; i < 6; i += 1) s += path(`M${100 - sh - 2} ${146 + i * 19}L${100 + sh + 2} ${146 + i * 19}L${100 + wa + 4} ${156 + i * 19}L${100 - wa - 4} ${156 + i * 19}Z`, '#1F3A6E', { opacity: 0.95 });
  if (def.sailor) s += path(`M${100 - sh + 2} ${top}L100 ${top + 56}L${100 + sh - 2} ${top}L${100 + sh + 4} ${top + 18}L100 ${top + 78}L${100 - sh - 4} ${top + 18}Z`, def.collar) + path(`M${100 - 10} ${top + 56}L100 ${top + 44}L110 ${top + 56}L100 ${top + 80}Z`, P.terracotta);
  if (def.vest) s += path(`M${100 - sh + 8} ${top + 4}L100 ${top + 24}L${100 + sh - 8} ${top + 4}L${100 + wa + 4} 262L${100 - wa - 4} 262Z`, def.vest) + circle(100, 190, 3, P.lemon) + circle(100, 218, 3, P.lemon);
  if (def.rolled) s += line('M100 136V262', '#CFC6B4', 2) + path(`M${100 - 14} ${top - 4}L100 ${top + 16}L${100 + 14} ${top - 4}L${100 + 20} ${top + 4}L100 ${top + 30}L${100 - 20} ${top + 4}Z`, '#EFEAD8');
  if (!def.sailor && !def.vest && !def.rolled) s += path(`M${100 - 18} ${top - 4}Q100 ${top + 20} ${100 + 18} ${top - 4}L${100 + 24} ${top + 2}Q100 ${top + 30} ${100 - 24} ${top + 2}Z`, def.collar || P.tile, { opacity: 0.95 });
  return s;
}

function legs(def, lean) {
  const b = def.bottom;
  const T = tone(b.col || SKIN);
  const shoe = def.shoe || P.terracottaDeep;
  const sock = (x, y) => path(`M${x - 14} ${y}q14 -8 30 0l2 16h-34z`, shoe) + path(`M${x - 14} ${y + 10}h34v6h-34z`, mix(shoe, '#000000', 0.2), { opacity: 0.5 });
  // the standing leg is straight, the other one rests a little out
  const lx = 84;
  const rx = 118 + (lean > 0 ? 4 : 0);
  const leg = (x, free) => `M${x - 12} 262h24l${free ? 3 : 0} 80h-22z`;
  const freeR = lean >= 0;
  let s = '';
  if (b.kind === 'trousers') {
    s += path(leg(lx, !freeR), T.base) + path(leg(rx, freeR), T.shade) + path(`M${lx - 12} 262h8v80h-4z`, T.lit, { opacity: 0.4 });
  } else if (def.leggings) {
    // a child in a dress wears leggings under it: covered legs, the near one lit and the far one in shade
    const lg = tone(def.leggings, { lit: 0.1, shade: 0.22 });
    s += path(leg(lx, !freeR), lg.base) + path(leg(rx, freeR), lg.shade) + path(`M${lx - 12} 262h6v80h-3z`, lg.lit, { opacity: 0.5 });
  } else {
    s += path(leg(lx, !freeR), SKIN) + path(leg(rx, freeR), SKIN_SHADE);
    if (b.kind === 'shorts') s += path(`M${lx - 14} 246h${rx - lx + 28}v34h-${rx - lx + 28}z`, T.base) + path(`M${lx - 14} 270h${rx - lx + 28}v10h-${rx - lx + 28}z`, T.shade) + path(`M${lx - 14} 246h${rx - lx + 28}v6h-${rx - lx + 28}z`, T.lit, { opacity: 0.4 });
  }
  s += sock(lx, 340) + sock(rx + (freeR ? 3 : 0), 340);
  if (b.kind === 'skirt') {
    const hem = b.hem || 322;
    const sk = tone(b.col);
    const d = `M${100 - def.wa - 2} 220L${100 + def.wa + 2} 220L${100 + def.hp + 24} ${hem}Q100 ${hem + 12} ${100 - def.hp - 24} ${hem}Z`;
    s += path(d, sk.shade, { transform: 'translate(3 3)' }) + path(d, sk.base) + path(`M${100 + def.hp * 0.3} 230Q${100 + def.hp * 0.7} 280 ${100 + def.hp + 16} ${hem - 4}L${100 + def.hp * 0.2} ${hem + 4}Z`, SHADE, { opacity: 0.22, style: 'mix-blend-mode:multiply' });
  }
  return s;
}

function face(def, spec, ink, tx) {
  // a child's head is rounder and wider, with the features lower and the eyes a little bigger
  const K = !!def.kid;
  const hrx = K ? HEAD.rx + 5 : HEAD.rx;
  const hry = K ? HEAD.ry - 2 : HEAD.ry;
  const drop = K ? 4 : 0;
  let s = path(blob(HEAD.x + 3, HEAD.y + 4, hrx, hry, 61), SKIN_SHADE) + path(blob(HEAD.x, HEAD.y, hrx, hry, 62), SKIN);
  // the far side of the face is in shade: one soft violet crescent; the near cheek catches the light
  const far = def.turn >= 0 ? -1 : 1;
  s += path(`M${100 + far * 46} 60Q${100 + far * 50} 100 ${100 + far * 20} 110Q${100 + far * 40} 96 ${100 + far * 38} 60Z`, SHADE, { opacity: 0.16, style: 'mix-blend-mode:multiply' });
  s += path(blob(HEAD.x - 16 + tx, HEAD.y - 14, 16, 12, 63), '#FFF2E0', { opacity: 0.4 });
  // ears (the far one hides when the head turns)
  const eL = path(blob(54, 70, 8, 11, 64), SKIN_SHADE) + path(blob(55, 70, 4, 6, 74), P.blush, { opacity: 0.3 });
  const eR = path(blob(146, 70, 8, 11, 65), SKIN_SHADE) + path(blob(145, 70, 4, 6, 75), P.blush, { opacity: 0.3 });
  s += (def.turn > 0.45 ? '' : eL) + (def.turn < -0.45 ? '' : eR);
  s += `<g transform="translate(0 ${drop})">`;
  s += path(blob(70 + tx, 90, K ? 12 : 10, K ? 8.5 : 7, 66), P.blush, { opacity: K ? 0.5 : 0.42 }) + path(blob(130 + tx, 90, K ? 12 : 10, K ? 8.5 : 7, 67), P.blush, { opacity: K ? 0.5 : 0.42 });
  if (spec.cheeks === 'drawn') s += path(blob(62 + tx, 88, 7, 11, 68), SKIN_SHADE, { opacity: 0.8 }) + path(blob(138 + tx, 88, 7, 11, 69), SKIN_SHADE, { opacity: 0.8 });
  s += K ? `<g transform="translate(100 66) scale(1.14) translate(-100 -66)">${eyes(spec.eyes, def, ink, tx)}</g>` : eyes(spec.eyes, def, ink, tx);
  // the nose: a bridge shadow and a round tip that points where the face is turned
  const nx = 100 + tx * 1.3;
  s += path(`M${nx - 3} 72Q${nx - 5 + tx * 0.2} 84 ${nx - 4} 87Q${nx + 1} 91 ${nx + 6} 87Q${nx + 5} 84 ${nx + 3} 72Z`, SKIN_SHADE, { opacity: 0.55 }) + path(blob(nx + tx * 0.2, 85, 5, 3.6, 70), SKIN_SHADE) + path(blob(nx - 1 + tx * 0.2, 83.6, 2.4, 1.6, 71), '#FFF2E0', { opacity: 0.6 });
  if (def.glasses) s += circle(80 + tx, 68, 14, 'none', { stroke: '#8E5A3A', 'stroke-width': 2.8 }) + circle(120 + tx, 68, 14, 'none', { stroke: '#8E5A3A', 'stroke-width': 2.8 }) + line(`M${94 + tx} 66Q${100 + tx} 62 ${106 + tx} 66`, '#8E5A3A', 2.8);
  s += mouth(spec.mouth, ink, tx);
  if (def.moustache) s += path(`M${76 + tx} 88Q${88 + tx} 82 ${100 + tx} 88Q${112 + tx} 82 ${124 + tx} 88Q${114 + tx} 99 ${100 + tx} 92Q${86 + tx} 99 ${76 + tx} 88Z`, '#F2F2EC') + path(`M${80 + tx} 88Q${88 + tx} 84 ${100 + tx} 89`, '#CFCFC4', { opacity: 0.8 });
  s += '</g>';
  if (spec.glint) s += path('M142 44l3 6l6 3l-6 3l-3 6l-3 -6l-6 -3l6 -3z', P.lemonLight);
  return s;
}

/** The fiddle: held down by the neck in his left hand, or tucked under the chin to play. */
function fiddle(state, h) {
  const t = tone('#B0622C');
  const body = (k) => `${path(blob(0, 0, 30 * k, 18 * k, 90), t.shade, { transform: 'translate(2 3)' })}${path(blob(0, 0, 30 * k, 18 * k, 91), t.base)}${path(blob(-6 * k, -4 * k, 14 * k, 6 * k, 94), t.lit, { opacity: 0.55 })}${line(`M${-6 * k} ${-2 * k}Q0 ${4 * k} ${6 * k} ${-2 * k}`, '#5A3A1C', 2)}`;
  if (state === 'playing') return `<g transform="translate(68 126) rotate(-28)">${body(1)}${line('M28 -3H76', '#5A3A1C', 5)}${line('M-12 -2H72', '#F6EAC8', 1.4)}</g><g transform="translate(26 186) rotate(-62)">${line('M0 0L78 -4', '#7A5A32', 3.6)}${line('M2 -1L76 -5', '#F6EAC8', 1.2)}</g>`;
  return `<g transform="translate(${h[0].toFixed(1)} ${(h[1] + 30).toFixed(1)}) rotate(-4)">${line('M0 -34V-2', '#5A3A1C', 6)}<g transform="translate(0 16) rotate(90)">${body(0.9)}</g></g>`;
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
  const spec = faceFor(id, state);
  const pose = POSES[POSE_FOR[state] || 'rest'];
  const lift = pose.lift || 0;
  const tx = Math.round((def.turn || 0) * 9);
  const full = !opts.bust;
  const A = full ? 360 : 250;
  const armL = arm(def, 'L', pose.L, pose);
  const armR = arm(def, 'R', pose.R, pose);
  const hat = def.hat ? HATS[def.hat](def.hat === 'straw' && id === 'daddy' ? P.cobaltDeep : P.cobalt) : '';
  const basket = def.basket ? `<g transform="translate(150 232)">${path('M-22 -4Q0 -34 22 -4L18 28L-18 28Z', '#C99A55')}${line('M-20 6H20M-18 16H18', '#8E6A32', 3)}${line('M-22 -4Q0 -40 22 -4', '#8E6A32', 4)}${path(blob(-6, -10, 8, 6, 71), P.lemon)}${path(blob(8, -12, 7, 6, 72), P.lemon)}</g>` : '';
  const prop = def.fiddle ? fiddle(state, armL.hand) : '';
  const tilt = spec.tilt || 0;
  const hairLift = spec.lift ? 'translate(0 -4)' : '';
  const lean = def.lean || 0;
  const neck = `<path d="M88 106h24l2 30q-14 8 -28 0z" fill="${SKIN}"/><path d="M86 118Q100 134 114 118L114 136Q100 144 86 136Z" fill="${SHADE}" opacity="0.2" style="mix-blend-mode:multiply"/>`;
  const out = `<g class="person ${id} ${state}" data-id="${id}">
<g transform="translate(100 ${A}) scale(${def.hs}) translate(-100 ${-A})"><g class="body" transform="rotate(${lean * 0.5} 100 ${full ? 340 : 262})">${full ? legs(def, lean) : ''}
<g transform="translate(0 ${lift})"><g class="breath">${torso(def, full)}
${neck}
${armL.svg}${armR.svg}${basket}${prop}
<g class="head" transform="translate(${lean * -0.8} ${def.kid ? 9 : 0}) rotate(${tilt} 100 112) translate(100 112) scale(${def.headS}) translate(-100 -112)"><g transform="${hairLift}">
${hair(def, true)}${face(def, spec, INK, tx)}${hair(def, false)}<g transform="translate(0 ${def.kid ? 10 : 0})">${brows(spec.brows, tx, def.kid ? mix(def.hair, '#6A4528', 0.55) : tone(def.hair, { lit: 0.1, shade: 0.55 }).shade)}</g>${hat}${def.flower ? path(blob(142, 24, 11, 10, 80), def.flower) + circle(142, 24, 4, P.lemon) : ''}
</g></g></g></g></g></g></g>`;
  cache.set(key, out);
  return out;
}

export { PEOPLE, FACES, POSES, HEAD };
