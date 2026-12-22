// Hand-cut shapes. Seeded, so a scene always paints the same; flat fills only. Every function returns path data
// (or a short run of path data), never DOM. Edges wobble a little, like a loaded brush on paper.

/** mulberry32: a small seeded random generator returning numbers in [0, 1). */
export function rand(seed) {
  let a = (seed | 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;

/** A closed smooth path through points (Catmull-Rom turned into cubic curves). */
export function smooth(pts, closed = true) {
  const n = pts.length;
  if (n < 3) return '';
  const at = (i) => pts[(i + n) % n];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const p0 = closed ? at(i - 1) : pts[Math.max(0, i - 1)];
    const p1 = at(i);
    const p2 = closed ? at(i + 1) : pts[i + 1];
    const p3 = closed ? at(i + 2) : pts[Math.min(n - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** An egg-ish blob: twelve points on an ellipse with a jittered radius. */
export function blob(cx, cy, rx, ry, seed = 1, wobble = 0.04) {
  const r = rand(seed * 7919 + 13);
  const pts = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + (r() - 0.5) * 0.1;
    const k = 1 + (r() - 0.5) * 2 * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}

/** A small round dab. */
export const dab = (x, y, rad, seed = 1) => blob(x, y, rad, rad * (0.85 + rand(seed)() * 0.25), seed, 0.1);

/** A rounded slab with the corners nudged by up to 1.5 px. */
export function slab(x, y, w, h, seed = 1, rad = 4) {
  const r = rand(seed * 104729 + 7);
  const j = () => (r() - 0.5) * 3;
  const c = [[x + j(), y + j()], [x + w + j(), y + j()], [x + w + j(), y + h + j()], [x + j(), y + h + j()]];
  const rr = Math.min(rad, w / 2, h / 2);
  const side = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  let d = '';
  for (let i = 0; i < 4; i += 1) {
    const a = c[i];
    const b = c[(i + 1) % 4];
    const nx = c[(i + 2) % 4];
    const p1 = side(a, b, rr / len(a, b));
    const p2 = side(b, nx, rr / len(b, nx));
    const q = side(a, b, 1 - rr / len(a, b));
    d += `${i === 0 ? 'M' : 'L'}${f(p1[0])} ${f(p1[1])}L${f(q[0])} ${f(q[1])}Q${f(b[0])} ${f(b[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

/** A polygon whose corners and edge midpoints wobble. `j` is the wobble in px. */
export function poly(pts, seed = 1, j = 1.5, closed = true) {
  const r = rand(seed * 31337 + 5);
  const out = [];
  pts.forEach((p, i) => {
    out.push([p[0] + (r() - 0.5) * 2 * j, p[1] + (r() - 0.5) * 2 * j]);
    const q = pts[(i + 1) % pts.length];
    if (i < pts.length - 1 || closed) {
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      if (Math.hypot(dx, dy) > 24) out.push([p[0] + dx / 2 + (r() - 0.5) * j * 1.6, p[1] + dy / 2 + (r() - 0.5) * j * 1.6]);
    }
  });
  let d = `M${f(out[0][0])} ${f(out[0][1])}`;
  for (let i = 1; i < out.length; i += 1) d += `L${f(out[i][0])} ${f(out[i][1])}`;
  return closed ? `${d}Z` : d;
}

/** A brush stroke along points with a tapered, slightly rough outline. Fill it, do not stroke it. */
export function stroke(points, width, seed = 1) {
  const r = rand(seed * 2749 + 3);
  const n = points.length;
  if (n < 2) return '';
  const left = [];
  const right = [];
  for (let i = 0; i < n; i += 1) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    const t = i / (n - 1);
    const w = (width / 2) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.05))) * (0.9 + r() * 0.2);
    left.push([points[i][0] - dy * w, points[i][1] + dx * w]);
    right.push([points[i][0] + dy * w, points[i][1] - dx * w]);
  }
  return smooth([...left, ...right.reverse()]);
}

/** Short parallel dashes inside a box, for fabric, shade and dry grass. Stroke them, do not fill. */
export function hatch(x, y, w, h, angle = -35, gap = 9, seed = 1) {
  const r = rand(seed * 977 + 1);
  const a = (angle * Math.PI) / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.hypot(w, h) / 2;
  let d = '';
  for (let o = -reach; o <= reach; o += gap) {
    const len = reach * (0.5 + r() * 0.5);
    const mx = cx + Math.cos(a + Math.PI / 2) * o;
    const my = cy + Math.sin(a + Math.PI / 2) * o;
    const x1 = mx - Math.cos(a) * len * 0.5;
    const y1 = my - Math.sin(a) * len * 0.5;
    const x2 = mx + Math.cos(a) * len * 0.5;
    const y2 = my + Math.sin(a) * len * 0.5;
    const inside = (px, py) => px >= x && px <= x + w && py >= y && py <= y + h;
    if (inside(x1, y1) && inside(x2, y2)) d += `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
  }
  return d;
}

/** A wavy horizontal band edge from x0 to x1 at y with amplitude amp, closed down to `bottom`. */
export function band(x0, x1, y, amp, bottom, seed = 1, step = 60) {
  const r = rand(seed * 613 + 9);
  const pts = [];
  for (let x = x0; x <= x1 + step; x += step) pts.push([Math.min(x, x1), y + (r() - 0.5) * 2 * amp]);
  let d = `M${f(x0)} ${f(bottom)}L${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i += 1) {
    const mx = (pts[i - 1][0] + pts[i][0]) / 2;
    d += `Q${f(pts[i - 1][0])} ${f(pts[i - 1][1])} ${f(mx)} ${f((pts[i - 1][1] + pts[i][1]) / 2)}`;
  }
  return `${d}L${f(x1)} ${f(pts[pts.length - 1][1])}L${f(x1)} ${f(bottom)}Z`;
}
