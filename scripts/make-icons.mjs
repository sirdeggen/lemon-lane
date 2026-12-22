import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');

function create(w, h) {
  return { w, h, data: new Uint8ClampedArray(w * h * 4) };
}

function blend(img, x, y, r, g, b, a) {
  if (a <= 0 || x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  const sa = a / 255;
  const da = img.data[i + 3] / 255;
  const out = sa + da * (1 - sa);
  if (out <= 0) return;
  img.data[i] = (r * sa + img.data[i] * da * (1 - sa)) / out;
  img.data[i + 1] = (g * sa + img.data[i + 1] * da * (1 - sa)) / out;
  img.data[i + 2] = (b * sa + img.data[i + 2] * da * (1 - sa)) / out;
  img.data[i + 3] = out * 255;
}

const COBALT = [30, 79, 168, 255];
const COBALT_DEEP = [20, 50, 122, 255];
const TILE = [248, 245, 236, 255];
const LEMON = [246, 211, 54, 255];
const LEMON_LIGHT = [251, 233, 138, 255];
const LEMON_DEEP = [229, 169, 28, 255];
const LEAF = [78, 125, 43, 255];
const LEAF_LIGHT = [134, 174, 69, 255];

function fillSolid(img, color) {
  const [r, g, b, a] = color;
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r;
    img.data[i + 1] = g;
    img.data[i + 2] = b;
    img.data[i + 3] = a;
  }
}

function fillCircle(img, cx, cy, rad, color) {
  const [r, g, b, a] = color;
  const y0 = Math.max(0, Math.floor(cy - rad - 1));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + rad + 1));
  const x0 = Math.max(0, Math.floor(cx - rad - 1));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + rad + 1));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const cov = Math.max(0, Math.min(1, rad + 0.75 - d));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov);
    }
  }
}

function fillEllipse(img, cx, cy, rx, ry, color, rot = 0) {
  const [r, g, b, a] = color;
  const pad = Math.max(rx, ry) + 2;
  const y0 = Math.max(0, Math.floor(cy - pad));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + pad));
  const x0 = Math.max(0, Math.floor(cx - pad));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + pad));
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const d = Math.hypot(lx / rx, ly / ry);
      const cov = Math.max(0, Math.min(1, (1 - d) * Math.min(rx, ry) + 0.5));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov);
    }
  }
}

function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function fillPoly(img, pts, color) {
  const [r, g, b, a] = color;
  let minX = img.w;
  let minY = img.h;
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const x0 = Math.max(0, Math.floor(minX));
  const y0 = Math.max(0, Math.floor(minY));
  const x1 = Math.min(img.w - 1, Math.ceil(maxX));
  const y1 = Math.min(img.h - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      let hits = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        if (pointInPoly(x + ox, y + oy, pts)) hits += 1;
      }
      if (hits) blend(img, x, y, r, g, b, a * (hits / 4));
    }
  }
}

/** The Lemon Lane icon: a cobalt ground, a tile pinwheel border, a striped awning with scallops, a lemon with a leaf. */
function drawScene(img, pad) {
  const span = img.w - pad * 2;
  const u = (n) => pad + (n / 512) * span;
  const k = span / 512;
  // pinwheel tile border, 28 units wide
  const t = 28;
  const tiles = 512 / t;
  const pin = (x, y, dark) => {
    const a = dark ? COBALT_DEEP : TILE;
    const b = dark ? TILE : COBALT;
    fillPoly(img, [[u(x), u(y)], [u(x + t), u(y)], [u(x + t), u(y + t)], [u(x), u(y + t)]], a);
    fillPoly(img, [[u(x), u(y)], [u(x + t), u(y)], [u(x + t / 2), u(y + t / 2)]], b);
    fillPoly(img, [[u(x + t), u(y + t)], [u(x), u(y + t)], [u(x + t / 2), u(y + t / 2)]], b);
    fillCircle(img, u(x + t / 2), u(y + t / 2), 3 * k, LEMON);
  };
  for (let i = 0; i < Math.ceil(tiles); i += 1) {
    pin(i * t, 0, i % 2 === 0);
    pin(i * t, 512 - t, i % 2 === 1);
    if (i > 0 && i < Math.ceil(tiles) - 1) {
      pin(0, i * t, i % 2 === 0);
      pin(512 - t, i * t, i % 2 === 1);
    }
  }
  // inner ground
  fillPoly(img, [[u(t), u(t)], [u(512 - t), u(t)], [u(512 - t), u(512 - t)], [u(t), u(512 - t)]], COBALT);
  // striped awning across the top 22 percent, scalloped
  const top = t;
  const aw = 96;
  const stripes = 8;
  const sw = (512 - 2 * t) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    const x0 = t + i * sw;
    fillPoly(img, [[u(x0), u(top)], [u(x0 + sw), u(top)], [u(x0 + sw), u(top + aw)], [u(x0), u(top + aw)]], i % 2 ? TILE : COBALT_DEEP);
    fillEllipse(img, u(x0 + sw / 2), u(top + aw), (sw / 2) * k, 26 * k, i % 2 ? TILE : COBALT_DEEP);
  }
  // the lemon
  const cx = u(256);
  const cy = u(300);
  fillEllipse(img, cx + 9 * k, cy + 11 * k, 178 * k, 128 * k, LEMON_DEEP, -0.32);
  fillPoly(img, [[u(88), u(344)], [u(62), u(362)], [u(118), u(366)]], LEMON_DEEP);
  fillPoly(img, [[u(424), u(256)], [u(452), u(240)], [u(420), u(290)]], LEMON_DEEP);
  fillEllipse(img, cx, cy, 175 * k, 125 * k, LEMON, -0.32);
  fillPoly(img, [[u(86), u(340)], [u(58), u(356)], [u(116), u(360)]], LEMON);
  fillPoly(img, [[u(426), u(252)], [u(454), u(236)], [u(420), u(284)]], LEMON);
  fillEllipse(img, u(206), u(252), 66 * k, 34 * k, LEMON_LIGHT, -0.5);
  // a leaf
  fillPoly(img, [[u(300), u(190)], [u(352), u(140)], [u(402), u(150)], [u(380), u(204)], [u(330), u(212)]], LEAF);
  fillPoly(img, [[u(306), u(190)], [u(352), u(146)], [u(366), u(176)]], LEAF_LIGHT);
  // a small four-petal tile motif in each lower corner
  for (const [px, py] of [[84, 450], [428, 450]]) {
    for (let a2 = 0; a2 < 4; a2 += 1) {
      const ang = (a2 * Math.PI) / 2;
      fillEllipse(img, u(px + Math.cos(ang) * 14), u(py + Math.sin(ang) * 14), 10 * k, 16 * k, TILE, ang + Math.PI / 2);
    }
    fillCircle(img, u(px), u(py), 6 * k, LEMON);
  }
}

function render(size, maskable) {
  const img = create(size, size);
  fillSolid(img, COBALT);
  drawScene(img, maskable ? size * 0.1 : 0);
  return img;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePNG(img) {
  const stride = img.w * 4 + 1;
  const raw = Buffer.alloc(stride * img.h);
  for (let y = 0; y < img.h; y += 1) {
    raw[y * stride] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = [
  ['public/apple-touch-icon.png', 180, false],
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
];

for (const [file, size, maskable] of outputs) {
  const png = encodePNG(render(size, maskable));
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log(file, png.length);
}
