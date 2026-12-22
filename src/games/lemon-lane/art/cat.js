// Limone, the stand's cat: orange and white, curled on the counter. States: sleep, watch, wiggle, nudge, stretch, purr.
import { P, mix, tone } from './palette.js';
import { blob, poly, stroke } from './brush.js';
import { path, line, circle } from './shapes.js';

const ORANGE = '#E8893A';
const WHITE = '#FBF5EA';

/** A cat in a 200 by 130 box, origin top-left. */
export function cat(state = 'sleep') {
  const t = tone(ORANGE, { lit: 0.25, shade: 0.3 });
  const awake = state !== 'sleep';
  let s = `<ellipse cx="104" cy="122" rx="86" ry="9" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/>`;
  // curled tail round the front
  s += path(stroke([[150, 112], [176, 100], [182, 76], [164, 70]], 20, 3), t.shade, { transform: 'translate(2 3)' });
  s += `<g class="tail" style="transform-box:fill-box;transform-origin:10% 80%;animation:${state === 'wiggle' ? 'tail 0.5s ease-in-out 4' : 'tail 3s ease-in-out infinite'}">${path(stroke([[150, 112], [176, 100], [182, 76], [164, 70]], 18, 4), t.base)}${path(stroke([[164, 70], [168, 66]], 14, 5), WHITE)}</g>`;
  // body
  s += path(blob(104, 88, 70, 38, 3, 0.03), t.shade, { transform: 'translate(3 4)' });
  s += `<g class="catbody" style="transform-box:fill-box;transform-origin:50% 100%;animation:breathe 3.2s ease-in-out infinite">`;
  s += path(blob(104, 88, 70, 38, 4, 0.03), t.base);
  s += path(blob(86, 70, 40, 14, 5), t.lit, { opacity: 0.7 });
  for (const [x, w] of [[84, 26], [112, 28], [138, 22]]) s += path(`M${x} 56Q${x + w / 2} 70 ${x + w} 58L${x + w - 6} 76Q${x + w / 2} 82 ${x + 4} 74Z`, mix(ORANGE, P.terracotta, 0.35), { opacity: 0.75 });
  // paws tucked
  s += path(blob(58, 114, 22, 9, 6), WHITE) + path(blob(88, 118, 18, 8, 7), WHITE);
  s += `</g>`;
  // head
  const hx = state === 'nudge' ? 54 : 46;
  s += `<g class="cathead" style="transform-box:fill-box;transform-origin:50% 80%;animation:bob 4s ease-in-out infinite">`;
  s += path(`M${hx - 24} 52L${hx - 20} 22L${hx - 4} 40Z`, t.shade) + path(`M${hx + 24} 52L${hx + 20} 22L${hx + 4} 40Z`, t.shade);
  s += path(`M${hx - 22} 50L${hx - 19} 26L${hx - 6} 40Z`, t.base) + path(`M${hx + 22} 50L${hx + 19} 26L${hx + 6} 40Z`, t.base);
  s += path(`M${hx - 18} 46L${hx - 17} 32L${hx - 10} 40Z`, P.bougLight) + path(`M${hx + 18} 46L${hx + 17} 32L${hx + 10} 40Z`, P.bougLight);
  s += path(blob(hx + 2, 62, 31, 27, 8), t.shade) + path(blob(hx, 60, 31, 27, 9), t.base);
  s += path(blob(hx - 2, 74, 16, 11, 10), WHITE);
  s += path(blob(hx - 8, 48, 14, 8, 11), t.lit, { opacity: 0.7 });
  if (awake) {
    s += path(`M${hx - 17} 57a5 6.4 0 1 0 10 0a5 6.4 0 1 0 -10 0`, '#3A2A22') + path(`M${hx + 7} 57a5 6.4 0 1 0 10 0a5 6.4 0 1 0 -10 0`, '#3A2A22') + circle(hx - 13, 54, 1.8, '#fff') + circle(hx + 11, 54, 1.8, '#fff');
    s += path(`M${hx - 17} 57a5 1.2 0 1 0 10 0a5 1.2 0 1 0 -10 0`, '#8DD33B', { opacity: 0.0 });
  } else {
    s += line(`M${hx - 18} 58Q${hx - 12} 64 ${hx - 6} 58M${hx + 6} 58Q${hx + 12} 64 ${hx + 18} 58`, '#3A2A22', 2.8);
  }
  s += path(`M${hx - 3} 68L${hx + 3} 68L${hx} 72Z`, P.boug) + line(`M${hx} 72Q${hx - 4} 77 ${hx - 8} 74M${hx} 72Q${hx + 4} 77 ${hx + 8} 74`, '#3A2A22', 1.8);
  s += line(`M${hx - 28} 68L${hx - 46} 64M${hx - 28} 72L${hx - 46} 74M${hx + 28} 68L${hx + 46} 64M${hx + 28} 72L${hx + 46} 74`, '#FFFFFF', 1.4, { opacity: 0.9 });
  s += `</g>`;
  return `<g class="cat ${state}">${s}</g>`;
}
