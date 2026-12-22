// Rasterizing the scene layers once. A layer is an SVG string; it is drawn into a canvas a single time and
// cached (at most two scenes, six canvases). Nothing here runs per frame.
import { buildLayer, SIZES } from './scenes.js';

const cache = new Map(); // key -> { canvas, scene }
const order = []; // scene keys, oldest first
const MAX_SCENES = 2;

/** Raster density: no more than 1.5 pixels per art unit, never below 0.5. */
export function rasterScale(cssScale, dpr = 1) {
  return Math.max(0.5, Math.min(1.5, cssScale * Math.min(dpr, 1.5)));
}

function remember(sceneKey) {
  const i = order.indexOf(sceneKey);
  if (i >= 0) order.splice(i, 1);
  order.push(sceneKey);
  while (order.length > MAX_SCENES) {
    const old = order.shift();
    for (const [k, v] of cache) if (v.scene === old) cache.delete(k);
  }
}

function rasterize(svg, w, h) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('layer failed to load'));
    };
    img.src = url;
  });
}

/** A fresh canvas (a copy) holding the rasterized layer `layer` of chapter `ch` in orientation `o`. */
export async function getLayer(ch, layer, o, scale, kind = 'counter') {
  const { W, H } = SIZES[o];
  const px = Math.round(scale * 20) / 20;
  const sceneKey = `${ch}|${kind}|${o}|${px}`;
  const key = `${sceneKey}|${layer}`;
  remember(sceneKey);
  let hit = cache.get(key);
  if (!hit) {
    const w = Math.round(W * px);
    const h = Math.round(H * px);
    const svg = buildLayer(ch, layer, o, kind).replace(/width="\d+" height="\d+" viewBox/, `width="${w}" height="${h}" viewBox`);
    const canvas = await rasterize(svg, w, h);
    hit = { canvas, scene: sceneKey };
    cache.set(key, hit);
  }
  const copy = document.createElement('canvas');
  copy.width = hit.canvas.width;
  copy.height = hit.canvas.height;
  copy.getContext('2d').drawImage(hit.canvas, 0, 0);
  return copy;
}

export const layerCacheSize = () => cache.size;
