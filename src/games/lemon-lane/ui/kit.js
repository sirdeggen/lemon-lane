// DOM helpers for the painted controls. Every control is a real <button> with an accessible name.
import { bindPress } from '../../../press.js';
import { icon } from '../art/icons.js';

export function el(tag, cls = '', attrs = {}, html = null) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const [k, v] of Object.entries(attrs || {})) if (v != null) node.setAttribute(k, v);
  if (html != null) node.innerHTML = html;
  return node;
}

export function place(node, r) {
  node.style.left = `${r.x}px`;
  node.style.top = `${r.y}px`;
  node.style.width = `${r.w}px`;
  node.style.height = `${r.h}px`;
  return node;
}

/**
 * A painted tile button. `rect` comes from layout.js. `label` is the word under the icon (and the accessible name).
 * Returns the button; call `setIcon`, `setLabel`, `setOn` on it through its dataset-free helper object `b.api`.
 */
let measureCtx = null;
/** The largest label size, from `start` down to 15 px, that fits `avail` px of the button's face. Measured, never guessed. */
export function fitLabel(text, avail, start, least = 15) {
  try {
    measureCtx ||= document.createElement('canvas').getContext('2d');
    let size = start;
    for (; size > least; size -= 1) {
      measureCtx.font = `700 ${size}px Andika, "Trebuchet MS", sans-serif`;
      if (measureCtx.measureText(text).width * 1.05 <= avail) break;
    }
    return size;
  } catch {
    return start;
  }
}

/** The width in px of `text` set in the label face at `size` px. */
export function textWidth(text, size) {
  try {
    measureCtx ||= document.createElement('canvas').getContext('2d');
    measureCtx.font = `700 ${size}px Andika, "Trebuchet MS", sans-serif`;
    return measureCtx.measureText(text).width;
  } catch {
    return text.length * size * 0.6;
  }
}

export function tile(parent, { name, icon: ic, label, rect, primary = false, wide = false, onPress, aria, repeat = false, small = false, sizeIcon }) {
  const b = el('button', `tile${primary ? ' primary' : ''}${wide ? ' wide' : ''}${small ? ' small' : ''}`, { type: 'button', 'aria-label': aria || label, 'data-name': name });
  // a rail tile on a phone on its side is 56 high: a smaller icon and word, so both stay inside the frame
  const short = rect.h < 62;
  const isz = sizeIcon ? (short ? Math.min(sizeIcon, 20) : sizeIcon) : short ? 20 : rect.h >= 80 ? (wide ? 40 : 34) : wide ? 30 : 26;
  const paint = () => {
    b.innerHTML = `${ic ? icon(ic, isz) : ''}${label ? `<span class="lab">${label}</span>` : ''}`;
    const lab = b.querySelector('.lab');
    if (lab && rect) lab.style.fontSize = `${fitLabel(label, rect.w - 20 - (wide && ic ? isz + 10 : 0), short ? 15 : wide ? (primary ? 24 : 22) : 16, short ? 12 : 15)}px`;
  };
  paint();
  if (rect) place(b, rect);
  bindPress(b, (e) => onPress?.(e, b), { repeat });
  parent.append(b);
  b.api = {
    setIcon(n) {
      ic = n;
      paint();
    },
    setLabel(t, a) {
      label = t;
      b.setAttribute('aria-label', a || t);
      paint();
    },
    setOn(on) {
      b.classList.toggle('on', !!on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    },
    setDim(d) {
      b.classList.toggle('dim', !!d);
    },
    wiggle() {
      b.classList.remove('wiggle');
      void b.offsetWidth;
      b.classList.add('wiggle');
    },
    glow() {
      b.classList.remove('glow');
      void b.offsetWidth;
      b.classList.add('glow');
    },
  };
  return b;
}

/** Font scaling: 26 px on a 768 short side, between 0.9x and 1.4x. */
export const fontScale = (w, h) => Math.max(0.9, Math.min(1.4, Math.min(w, h) / 768));

/** The sign board: a hanging board with the line, a speaker tile and a name plate. */
export function signBoard(parent, rects, { onRepeat, w, h }) {
  const board = el('div', 'sign', { role: 'status', 'aria-live': 'polite', 'data-name': 'sign' });
  place(board, rects.sign);
  const txt = el('span', 'txt');
  board.append(txt);
  const plate = el('span', 'plate');
  plate.hidden = true;
  board.append(plate);
  // a board only a little over 60 high (a phone on its side) has smaller type and a slimmer frame
  const slim = rects.sign.h < 80;
  const base = slim ? 20 : Math.round(26 * fontScale(w, h));
  if (slim) board.style.padding = '4px 14px';
  board.style.fontSize = `${base}px`;
  bindPress(board, () => onRepeat?.());
  parent.append(board);
  const speaker = tile(parent, { name: 'speaker', icon: 'speaker', label: 'Hear', rect: rects.speaker, aria: 'Hear it again', small: true, onPress: () => onRepeat?.(), sizeIcon: 22 });
  speaker.style.display = 'flex';
  return {
    board,
    speaker,
    set(text, who = null) {
      // a later line brings back a board that stepped away
      for (const n of [board, speaker]) {
        n.style.opacity = '';
        n.style.pointerEvents = '';
      }
      txt.textContent = text || '';
      // a long line shrinks to fit the board (never below 18 px) instead of being cut
      let size = base;
      board.style.fontSize = `${size}px`;
      while (text && txt.scrollHeight > board.clientHeight - (slim ? 14 : 22) && size > (slim ? 15 : 18)) {
        size -= 2;
        board.style.fontSize = `${size}px`;
      }
      board.classList.toggle('hidden', !text);
      speaker.style.visibility = text ? 'visible' : 'hidden';
      plate.hidden = !who;
      plate.textContent = who || '';
    },
  };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Of the groups with class `cls` inside `root`, the index of the one whose centre is nearest to where the finger landed. */
export function nearestIndex(root, e, cls = 'dishcoin') {
  let best = -1;
  let bd = Infinity;
  [...root.querySelectorAll(`.${cls}`)].forEach((n, i) => {
    const r = n.getBoundingClientRect();
    const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
