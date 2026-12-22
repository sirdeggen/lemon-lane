// The picture stage: three rasterized layers with two inline SVG overlays between and above them, all in one
// cover-scaled box in art units (1200 x 900 landscape, 900 x 1200 portrait).
import { SIZES } from '../art/world.js';
import { getLayer, rasterScale } from '../art/layers.js';
import { el } from './kit.js';

const NS = 'http://www.w3.org/2000/svg';

let grainUrl = null;
/** One 256 px paper-tooth tile, made once with canvas 2D (value noise, two octaves, mean 0.5). */
export function paperGrain() {
  if (grainUrl) return grainUrl;
  try {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const lat = (n) => Array.from({ length: n * n }, () => Math.random());
    const a = lat(16);
    const b = lat(64);
    const sample = (grid, n, x, y) => {
      const gx = (x / 256) * n;
      const gy = (y / 256) * n;
      const x0 = Math.floor(gx) % n;
      const y0 = Math.floor(gy) % n;
      const x1 = (x0 + 1) % n;
      const y1 = (y0 + 1) % n;
      const fx = gx - Math.floor(gx);
      const fy = gy - Math.floor(gy);
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      return (grid[y0 * n + x0] * (1 - sx) + grid[y0 * n + x1] * sx) * (1 - sy) + (grid[y1 * n + x0] * (1 - sx) + grid[y1 * n + x1] * sx) * sy;
    };
    for (let y = 0; y < 256; y += 1) {
      for (let x = 0; x < 256; x += 1) {
        const v = 0.6 * sample(a, 16, x, y) + 0.4 * sample(b, 64, x, y);
        const g = Math.round(255 * (0.5 + (v - 0.5) * 0.9));
        const i = (y * 256 + x) * 4;
        img.data[i] = g;
        img.data[i + 1] = g;
        img.data[i + 2] = Math.min(255, g + 10);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    grainUrl = c.toDataURL('image/png');
  } catch {
    grainUrl = '';
  }
  return grainUrl;
}

/** Where a phone's picture starts: just under the Home / Sound row. */
export const COMPACT_TOP = 120;

export const orientationOf = (w, h) => (h > w ? 'p' : 'l');

/**
 * Build the stage for chapter `ch` in a w by h viewport. `layers` says which to paint ('far', 'mid', 'near').
 * `art` converts between art units and client pixels.
 */
export function createStage(parent, { ch = 1, w, h, layers = ['far', 'mid', 'near'], kind = 'counter' }) {
  const o = orientationOf(w, h);
  const { W, H } = SIZES[o];
  // On a phone the picture is composed whole: it is fitted to the width (never cropped to a centre strip), sits
  // under the top buttons, and its edges are painted out above and below with the colours of its own sky and ground.
  const compact = w < 500 && o === 'p';
  const s = compact ? w / W : Math.max(w / W, h / H);
  const ox = (w - W * s) / 2;
  const oy = compact ? COMPACT_TOP : (h - H * s) / 2;
  const root = el('div', 'stage');
  root.style.width = `${W * s}px`;
  root.style.height = `${H * s}px`;
  root.style.left = `${ox}px`;
  root.style.top = `${oy}px`;
  let fills = [];
  if (compact) {
    fills = [el('div', 'fill fill-top'), el('div', 'fill fill-bot')];
    fills[0].style.height = `${oy + 2}px`;
    fills[1].style.top = `${oy + H * s - 2}px`;
    parent.append(...fills);
  }
  const slots = {};
  const mk = (name) => {
    const holder = el('div', `layer ${name}`);
    holder.style.pointerEvents = 'none';
    slots[name] = holder;
    return holder;
  };
  const svg = (name) => {
    const n = document.createElementNS(NS, 'svg');
    n.setAttribute('class', name);
    n.setAttribute('viewBox', `0 0 ${W} ${H}`);
    n.setAttribute('width', '100%');
    n.setAttribute('height', '100%');
    n.setAttribute('preserveAspectRatio', 'none');
    return n;
  };
  const far = mk('far');
  const mid = mk('mid');
  const back = svg('back');
  const near = mk('near');
  const front = svg('front');
  root.append(far, mid, back, near, front);
  parent.append(root);
  let dead = false;
  const dpr = globalThis.devicePixelRatio || 1;
  const rs = rasterScale(s, dpr);
  const ready = Promise.all(layers.map(async (name) => {
    try {
      const canvas = await getLayer(ch, name, o, rs, kind);
      if (dead) return;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.position = 'absolute';
      canvas.style.left = '0';
      canvas.style.top = '0';
      slots[name].append(canvas);
      requestAnimationFrame(() => canvas.classList.add('in'));
      if (compact) paintFills();
    } catch {
      // The sky fallback stays; the game still plays.
    }
  })).then(() => !dead);
  function paintFills() {
    // the colour of the picture's own top and bottom rows, flattened through its layers
    try {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 32;
      const g = c.getContext('2d');
      for (const name of ['far', 'mid', 'near']) {
        const cv = slots[name].querySelector('canvas');
        if (cv) g.drawImage(cv, 0, 0, 4, 32);
      }
      const px = (y) => `rgb(${[...g.getImageData(1, y, 2, 1).data.slice(0, 3)].join(',')})`;
      fills[0].style.background = `linear-gradient(180deg, ${px(0)}, ${px(0)})`;
      fills[1].style.setProperty('--wash', px(31));
    } catch {
      // the stage keeps its default fill
    }
  }
  const art = {
    o, W, H, s, ox, oy,
    toArt: (cx, cy) => [(cx - ox) / s, (cy - oy) / s],
    toClient: (x, y) => [ox + x * s, oy + y * s],
    /** CSS pixels to art units, for hit boxes. */
    px: (n) => n / s,
  };
  return {
    el: root, back, front, art, ready,
    destroy() {
      dead = true;
      root.remove();
      fills.forEach((f) => f.remove());
    },
  };
}

export function svgEl(name, attrs = {}, parent = null) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.append(n);
  return n;
}

/** Put markup (a string of SVG elements) into a group inside an SVG, returning the group. */
export function putSvg(parent, markup, attrs = {}) {
  const g = svgEl('g', attrs, parent);
  g.innerHTML = markup;
  return g;
}
