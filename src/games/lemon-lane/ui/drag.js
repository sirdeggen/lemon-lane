// One input layer for every puzzle: drag a piece to a target, or tap it and tap the target.
// A piece is an SVG group with data-piece; a target is any element. Movement under TAP_SLOP is a tap.
// The finger never hides the piece: it rides 12 px above the fingertip. Generous snapping: targets grow by 18 px.
import { hits, SLOP } from '../../../kit/touch.js';
import { tween, ease } from '../../../kit/motion.js';

export const TAP_SLOP = 24;
export const LIFT_PX = 12;

const NS = 'http://www.w3.org/2000/svg';

export function createDrag({ svg, art, onDrop, onTap, onTargetTap, onSelect, sfx }) {
  const pieces = new Map(); // element -> piece
  const targets = new Map(); // element -> target
  let selected = null;
  let keptId = null; // a source that stays selected across a re-render (tap lemon, tap jug, tap jug...)
  let active = null; // { piece, pointerId, startX, startY, dragging, node, tw }
  let dead = false;

  const posOf = (node) => {
    const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(node.getAttribute('transform') || '');
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0, 0];
  };
  const setPos = (node, x, y, scale = 1) => node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${scale !== 1 ? ` scale(${scale})` : ''}`);

  function select(p) {
    if (selected === p) return;
    if (!p) keptId = null;
    if (selected) selected.el.classList.remove('selected');
    selected = p;
    if (p) p.el.classList.add('selected');
    for (const t of targets.values()) t.el.classList.toggle('want', !!p && (t.accepts ? t.accepts(p) : true));
    onSelect?.(p);
  }

  function findTarget(cx, cy, piece) {
    let best = null;
    let bd = Infinity;
    for (const t of targets.values()) {
      if (t.accepts && !t.accepts(piece)) continue;
      const r = t.el.getBoundingClientRect();
      if (!r.width) continue;
      if (!hits(r, cx, cy, SLOP)) continue;
      const d = Math.hypot(cx - (r.left + r.right) / 2, cy - (r.top + r.bottom) / 2);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }

  function finishReturn(piece, node, clone) {
    const [x, y] = posOf(node);
    const [hx, hy] = piece.home;
    node.classList.remove('held');
    tween({ from: 0, to: 1, duration: 220, ease: ease.outCubic, onUpdate: (t) => setPos(node, x + (hx - x) * t, y + (hy - y) * t) }).done.then(() => {
      if (clone) node.remove();
      else setPos(node, hx, hy);
    });
  }

  function down(e) {
    if (dead || active || e.button > 0) return;
    const node = e.currentTarget;
    const piece = pieces.get(node);
    if (!piece || piece.locked) return;
    e.preventDefault();
    e.stopPropagation();
    let drag = node;
    if (piece.clone) {
      drag = node.cloneNode(true);
      drag.removeAttribute('data-piece');
      drag.removeAttribute('tabindex');
      svg.append(drag);
    }
    active = { piece, id: e.pointerId, sx: e.clientX, sy: e.clientY, dragging: false, node: drag };
    sfx?.coinUp?.();
    try {
      window.addEventListener('pointermove', move, true);
      window.addEventListener('pointerup', up, true);
      window.addEventListener('pointercancel', up, true);
    } catch {
      // ignore
    }
  }

  function move(e) {
    if (!active || e.pointerId !== active.id) return;
    const dist = Math.hypot(e.clientX - active.sx, e.clientY - active.sy);
    if (!active.dragging && dist < TAP_SLOP) return;
    if (!active.dragging) {
      active.dragging = true;
      active.node.classList.add('held');
      active.node.parentNode.append(active.node); // on top
      select(null);
      for (const t of targets.values()) t.el.classList.toggle('want', !t.accepts || t.accepts(active.piece));
    }
    const [ax, ay] = art.toArt(e.clientX, e.clientY - LIFT_PX);
    setPos(active.node, ax, ay, 1.12);
  }

  function up(e) {
    if (!active || e.pointerId !== active.id) return;
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    const a = active;
    active = null;
    for (const t of targets.values()) t.el.classList.remove('want');
    const { piece, node } = a;
    if (!a.dragging) {
      if (piece.clone) node.remove();
      tap(piece);
      return;
    }
    const t = e.type === 'pointercancel' ? null : findTarget(e.clientX, e.clientY, piece);
    let accepted = false;
    if (t) accepted = onDrop?.(piece, t, 'drag') !== false;
    if (accepted) {
      node.classList.remove('held');
      if (piece.clone) node.remove();
      else if (piece.el.isConnected && posOf(piece.el)[0] === posOf(node)[0]) setPos(piece.el, ...piece.home);
    } else finishReturn(piece, node, piece.clone);
  }

  function tap(piece) {
    if (selected && selected !== piece) {
      // a second tap on another piece: treat it as a tap on that piece (maybe a target itself), and re-select
      select(null);
    }
    if (selected === piece) {
      select(null);
      return;
    }
    if (onTap?.(piece) === false) return;
    select(piece);
  }

  function targetDown(e) {
    const t = targets.get(e.currentTarget);
    if (!t) return;
    if (selected && (!t.accepts || t.accepts(selected))) {
      e.preventDefault();
      e.stopPropagation();
      const p = selected;
      const ok = onDrop?.(p, t, 'tap') !== false;
      if (ok && !p.keep) select(null);
      else if (ok) holdRepeat(t, e.pointerId);
      return;
    }
    onTargetTap?.(t, e);
  }

  // Holding a finger on a target while a source is selected keeps adding, one a beat, up to 30 (a jug of 18 units, a row
  // of 10 glasses): the same move as tapping again, done by waiting. Undo still takes any of it back.
  function holdRepeat(t, id) {
    let n = 0;
    let timer = 0;
    let beat = 0;
    const stop = () => {
      clearTimeout(timer);
      clearInterval(beat);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
    };
    const end = (ev) => {
      if (ev.pointerId === id) stop();
    };
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
    timer = setTimeout(() => {
      beat = setInterval(() => {
        const p = selected;
        if (dead || !p || !p.keep || n >= 30 || onDrop?.(p, t, 'tap') === false) return stop();
        n += 1;
      }, 260);
    }, 520);
    return stop;
  }

  function bgDown(e) {
    if (selected && !e.target.closest?.('[data-piece],[data-target]')) select(null);
  }
  svg.addEventListener('pointerdown', bgDown);

  return {
    /** Register a piece: `el` is a <g> with data-piece. `home` is its resting [x, y] in art units. */
    piece(el, spec) {
      const p = { el, home: spec.home || posOf(el), id: spec.id, data: spec.data, clone: !!spec.clone, keep: !!spec.keep, locked: false };
      el.setAttribute('data-piece', spec.id);
      if (keptId && keptId === spec.id) {
        keptId = null;
        selected = p;
        el.classList.add('selected');
        for (const t of targets.values()) t.el.classList.toggle('want', !t.accepts || t.accepts(p));
      }
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      pieces.set(el, p);
      el.addEventListener('pointerdown', down);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          tap(p);
        }
      });
      return p;
    },
    target(el, spec = {}) {
      const t = { el, id: spec.id, accepts: spec.accepts, data: spec.data };
      el.setAttribute('data-target', spec.id || '');
      targets.set(el, t);
      el.addEventListener('pointerdown', targetDown);
      if (selected && (!t.accepts || t.accepts(selected))) el.classList.add('want');
      return t;
    },
    unpiece(el) {
      const p = pieces.get(el);
      pieces.delete(el);
      if (selected && selected.el === el) {
        // a kept source (lemon, sugar, glass basket) is re-selected when its replacement is registered
        if (p?.keep) {
          keptId = p.id;
          selected = null;
        } else select(null);
      }
    },
    untarget(el) {
      targets.delete(el);
    },
    setPos,
    posOf,
    get selected() {
      return selected;
    },
    select,
    /** Fly a piece to (x, y) in art units over ms, resolving when it lands. */
    fly(node, to, ms = 320, { arc = 36 } = {}) {
      const [x, y] = posOf(node);
      return tween({
        from: 0, to: 1, duration: ms, ease: ease.smooth,
        onUpdate: (t) => setPos(node, x + (to[0] - x) * t, y + (to[1] - y) * t - Math.sin(Math.PI * t) * arc),
      }).done;
    },
    clear() {
      // a render wipes every piece; a kept source (lemon, sugar, glass basket) is picked up again when it is drawn anew
      const keepId = selected?.keep ? selected.id : keptId;
      if (selected) selected.el.classList.remove('selected');
      selected = null;
      keptId = keepId;
      pieces.clear();
      targets.clear();
    },
    destroy() {
      dead = true;
      svg.removeEventListener('pointerdown', bgDown);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
    },
    get busy() {
      return !!active;
    },
  };
}

export { NS };
