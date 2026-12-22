import { hits } from '../../kit/touch.js';
import { bindPress, hushPointers } from '../../press.js';
import { ingredientSvg } from './art.js';
import { LINES } from './lines.js';
import {
  BADGES,
  addToPitcher,
  beginDay,
  buy,
  customerAt,
  emptyPitcher,
  finishDay,
  gestureAction,
  matches,
  retargetDay,
  serve,
  setPrice,
  unseenBadges,
} from './logic.js';
import { loadSession, saveSession } from './save.js';
import { playEmpty, playPlace, playSpend } from './sound.js';
import { createSpeech } from './speech.js';
import { createStandMotion } from './toys.js';
import { markup } from './view.js';

const MIA_WAIT = 4500;

/**
 * The stand itself. `dev` is a shortcut name from the dev server
 * (`play`, `shop`, `dusk`, `badges`, `rich`, `sun`, `cloud`, `rain`).
 * Production always passes null.
 */
export function mountGame(root, { audio, onHome, dev = null, speech = null } = {}) {
  const voice = speech || createSpeech(audio);
  const host = globalThis.window || globalThis;
  const reduced = host.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const session = loadSession();
  let progress = session.progress;
  let day = session.day;
  let pitcher = session.pitcher;
  let pendingDusk = session.pendingDusk;
  let order = day && day.served < day.total ? customerAt(progress, day, day.index) : null;
  let view = 'gate';
  let returnView = 'stand';
  let line = LINES.gate;
  let ending = false;
  let acting = false;
  let alive = true;
  let miaTimer = 0;
  let lastPointerAt = -Infinity;
  const ghosts = new Map();
  const timers = new Set();
  const pointers = new Map();
  const motion = createStandMotion({ root, audio, reduced });

  voice.prepare([
    LINES.gate,
    LINES.sun,
    LINES.cloud,
    LINES.rain,
    LINES.serve,
    LINES.dusk,
    LINES.bought,
    LINES.cheap,
    LINES.fair,
    LINES.fancy,
    { text: LINES.mia, who: 'mia' },
    ...BADGES.map((badge) => badge.say),
  ]);

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!alive) return;
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearLater(id) {
    if (!id) return;
    clearTimeout(id);
    timers.delete(id);
  }

  function persist() {
    const keep = day && (pendingDusk || day.served < day.total);
    saveSession({
      progress,
      day: keep ? day : null,
      pitcher: keep ? pitcher : emptyPitcher(),
      pendingDusk: Boolean(pendingDusk && keep),
    });
  }

  function duskLine() {
    const fresh = unseenBadges(progress);
    if (fresh.length === 1) {
      const badge = BADGES.find((item) => item.id === fresh[0]);
      if (badge) return badge.say;
    }
    return LINES.dusk;
  }

  function hideGhost(pointerId) {
    const ghost = ghosts.get(pointerId);
    if (!ghost) return;
    ghost.remove();
    ghosts.delete(pointerId);
  }

  function hideGhosts() {
    for (const id of [...ghosts.keys()]) hideGhost(id);
  }

  function showGhost(pointerId, event, id) {
    hideGhost(pointerId);
    if (!globalThis.document?.createElement) return;
    const ghost = document.createElement('div');
    ghost.className = 'll-ghost';
    ghost.innerHTML = ingredientSvg(id, `ghost-${id}`);
    ghost.style.left = `${event.clientX || 0}px`;
    ghost.style.top = `${event.clientY || 0}px`;
    root.appendChild(ghost);
    ghosts.set(pointerId, ghost);
  }

  function overPitcher(x, y) {
    for (const selector of ['.ll-pitcher', '.ll-serve-cup']) {
      const el = root.querySelector?.(selector);
      const box = el?.getBoundingClientRect?.();
      if (box && hits(box, x, y)) return true;
    }
    return false;
  }

  function setJar(amount) {
    for (const el of root.querySelectorAll?.('.ll-jar-count') || []) el.textContent = String(amount);
  }

  function clearMia() {
    clearLater(miaTimer);
    miaTimer = 0;
  }

  function syncMia() {
    const ready = view === 'stand' && !ending && !acting && order && matches(pitcher, order) && progress.upgrades.mia;
    if (!ready) {
      clearMia();
      return;
    }
    if (miaTimer) return;
    miaTimer = later(() => {
      miaTimer = 0;
      if (view !== 'stand' || ending || acting || !order || !matches(pitcher, order)) return;
      doServe();
    }, MIA_WAIT);
  }

  function draw() {
    if (!alive) return;
    hideGhosts();
    root.innerHTML = markup({ view, progress, day, order, pitcher, line });
    bind();
    syncMia();
  }

  function addIngredient(id) {
    if (!alive || ending || acting || view !== 'stand' || !order || !id) return;
    const out = addToPitcher(pitcher, order, id);
    if (out.result !== 'ok') {
      const button = root.querySelector(`[data-id="${id}"]`);
      button?.classList.add('is-soft');
      later(() => button?.isConnected && button.classList.remove('is-soft'), 360);
      return;
    }
    pitcher = out.pitcher;
    playPlace(audio, id);
    line = matches(pitcher, order) ? LINES.serve : line;
    persist();
    draw();
  }

  function showResult() {
    acting = false;
    ending = false;
    if (!alive) return;
    if (pendingDusk) view = 'dusk';
    draw();
  }

  function doServe() {
    if (!alive || acting || ending || view !== 'stand' || !order) return;
    clearMia();
    const out = serve(progress, day, pitcher, order);
    if (out.result !== 'served') {
      line = LINES.waiting;
      const button = root.querySelector('.ll-customer');
      button?.classList.add('is-patient');
      later(() => button?.isConnected && button.classList.remove('is-patient'), 420);
      return;
    }
    acting = true;
    const before = progress.coins;
    progress = out.progress;
    day = out.day;
    pitcher = out.pitcher;
    if (out.done) {
      const finished = finishDay(progress, day);
      progress = finished.progress;
      pendingDusk = true;
      order = null;
      ending = true;
      line = duskLine();
    } else {
      order = out.order;
      line = LINES.serve;
    }
    persist();
    const safety = later(() => {
      if (!acting) return;
      motion.destroy();
      showResult();
    }, 3600);
    motion.pour({
      coins: out.coins,
      onCoin: (landed) => setJar(before + landed),
      onDone: () => {
        clearLater(safety);
        showResult();
      },
    });
  }

  function openFromGate() {
    if (pendingDusk && day) {
      view = 'dusk';
      line = duskLine();
      voice.speak(line);
      draw();
      return;
    }
    if (!(day && order && day.served < day.total)) {
      const started = beginDay(progress);
      progress = started.progress;
      day = started.day;
      order = started.order;
      pitcher = started.pitcher;
      pendingDusk = false;
      ending = false;
    }
    view = 'stand';
    returnView = 'stand';
    line = LINES[day.weather] || LINES.sun;
    voice.speak(line);
    audio.ready?.();
    persist();
    draw();
  }

  function nextMorning() {
    progress = { ...progress, seen: [...progress.badges] };
    day = null;
    order = null;
    pitcher = emptyPitcher();
    pendingDusk = false;
    ending = false;
    acting = false;
    const started = beginDay(progress);
    progress = started.progress;
    day = started.day;
    order = started.order;
    pitcher = started.pitcher;
    view = 'stand';
    returnView = 'stand';
    line = LINES[day.weather] || LINES.sun;
    voice.speak(line);
    audio.ready?.();
    persist();
    draw();
  }

  function openPanel(next) {
    if (ending || acting) return;
    if (view === next) {
      view = returnView === 'shop' || returnView === 'badges' ? 'stand' : returnView;
      if (view === 'stand' && pendingDusk) view = 'dusk';
      if (view === 'stand' && !day) view = 'gate';
    } else {
      if (view !== 'shop' && view !== 'badges') returnView = view;
      view = next;
    }
    hushPointers(500);
    draw();
  }

  function onPrice(price) {
    if (ending || acting) return;
    progress = setPrice(progress, price);
    if (day && day.served < day.total) day = retargetDay(progress, day);
    line = LINES[progress.price] || LINES.fair;
    voice.cancel();
    voice.speak(line);
    persist();
    draw();
  }

  function onBuy(id) {
    if (ending || acting) return;
    const out = buy(progress, id);
    if (out.result !== 'bought') {
      progress = out.progress;
      if (out.result === 'waiting') line = LINES.later;
      persist();
      draw();
      if (out.result === 'waiting') {
        const button = root.querySelector(`[data-upgrade="${id}"]`);
        button?.classList.add('is-soft');
      }
      return;
    }
    const before = progress.coins;
    const cost = before - out.progress.coins;
    acting = true;
    progress = out.progress;
    if (day && day.served < day.total) day = retargetDay(progress, day);
    line = id === 'mia' ? LINES.mia : LINES.bought;
    voice.speak(line, id === 'mia' ? 'mia' : 'narrator');
    playSpend(audio);
    persist();
    const button = root.querySelector(`[data-upgrade="${id}"]`);
    const safety = later(() => {
      if (!acting) return;
      motion.destroy();
      acting = false;
      if (alive) draw();
    }, 4000);
    motion.spend({
      count: cost,
      target: button,
      onCoin: (spent) => setJar(before - spent),
      onDone: () => {
        clearLater(safety);
        acting = false;
        if (!alive) return;
        draw();
      },
    });
  }

  function onIngDown(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    audio.unlockFromGesture();
    lastPointerAt = performance.now();
    const id = event.currentTarget?.dataset?.id;
    if (!id || event.pointerId == null || acting) return;
    pointers.set(event.pointerId, {
      id,
      x: event.clientX || 0,
      y: event.clientY || 0,
    });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    showGhost(event.pointerId, event, id);
  }

  function onIngClick(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    if (performance.now() - lastPointerAt < 700) return;
    addIngredient(event.currentTarget?.dataset?.id);
  }

  function onMove(event) {
    const start = pointers.get(event.pointerId);
    const ghost = ghosts.get(event.pointerId);
    if (!start || !ghost) return;
    ghost.style.left = `${event.clientX || 0}px`;
    ghost.style.top = `${event.clientY || 0}px`;
  }

  function onUp(event) {
    const start = pointers.get(event.pointerId);
    if (!start) return;
    pointers.delete(event.pointerId);
    hideGhost(event.pointerId);
    const moved = Math.hypot((event.clientX || 0) - start.x, (event.clientY || 0) - start.y);
    const action = gestureAction({
      moved,
      overPitcher: overPitcher(event.clientX || 0, event.clientY || 0),
      cancelled: false,
    });
    if (action === 'add') addIngredient(start.id);
  }

  function onCancel(event) {
    const start = pointers.get(event.pointerId);
    if (!start) return;
    pointers.delete(event.pointerId);
    hideGhost(event.pointerId);
    gestureAction({ cancelled: true });
  }

  function bind() {
    const press = (selector, fn) => {
      const button = root.querySelector(selector);
      if (button) {
        bindPress(button, (event) => {
          audio.unlockFromGesture();
          fn(event);
        });
      }
    };
    press('.home-btn', () => {
      voice.cancel();
      onHome();
    });
    press('.ll-play', () => openFromGate());
    press('.ll-speak', () => {
      voice.cancel();
      voice.speak(line);
    });
    press('.ll-shop', () => openPanel('shop'));
    press('.ll-badges', () => openPanel('badges'));
    press('.ll-next', () => nextMorning());
    press('.ll-customer', () => doServe());
    press('.ll-pitcher', () => {
      if (ending || acting) return;
      if (order && matches(pitcher, order)) doServe();
      else if (pitcher.lemon || pitcher.sugar || pitcher.water || pitcher.ice || pitcher.cookie) {
        pitcher = emptyPitcher();
        playEmpty(audio);
        persist();
        draw();
      }
    });
    for (const button of root.querySelectorAll('.ll-price')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        onPrice(button.dataset.price);
      });
    }
    for (const button of root.querySelectorAll('.ll-buy')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        onBuy(button.dataset.upgrade);
      });
    }
    for (const button of root.querySelectorAll('.ll-ing')) {
      button.addEventListener('pointerdown', onIngDown);
      button.addEventListener('click', onIngClick);
    }
  }

  function applyDev(name) {
    if (!name) return;
    if (name === 'rich') {
      progress = { ...progress, coins: Math.max(progress.coins, 40) };
      view = 'shop';
      return;
    }
    if (name === 'shop') {
      view = 'shop';
      returnView = day ? 'stand' : 'gate';
      return;
    }
    if (name === 'badges') {
      view = 'badges';
      returnView = day ? 'stand' : 'gate';
      return;
    }
    if (name === 'dusk') {
      if (!day || day.served >= day.total) {
        const started = beginDay(progress, 'sun');
        progress = started.progress;
        day = { ...started.day, served: started.day.total, earned: 6, fairServes: started.day.total };
      }
      const finished = finishDay(progress, day);
      progress = finished.progress;
      pendingDusk = true;
      order = null;
      view = 'dusk';
      line = duskLine();
      return;
    }
    const weather = name === 'sun' || name === 'cloud' || name === 'rain' ? name : null;
    if (name === 'play' || weather) {
      if (weather || !day || pendingDusk || day.served >= day.total) {
        const started = beginDay(progress, weather || undefined);
        progress = started.progress;
        day = started.day;
        order = started.order;
        pitcher = started.pitcher;
        pendingDusk = false;
        ending = false;
      } else {
        order = customerAt(progress, day, day.index);
      }
      view = 'stand';
      returnView = 'stand';
      line = LINES[day.weather] || LINES.sun;
    }
  }

  host.addEventListener?.('pointermove', onMove);
  host.addEventListener?.('pointerup', onUp);
  host.addEventListener?.('pointercancel', onCancel);
  applyDev(dev);
  if (dev) persist();
  draw();

  return {
    destroy() {
      if (!alive) return;
      alive = false;
      voice.destroy();
      motion.destroy();
      clearMia();
      for (const id of timers) clearTimeout(id);
      timers.clear();
      pointers.clear();
      hideGhosts();
      host.removeEventListener?.('pointermove', onMove);
      host.removeEventListener?.('pointerup', onUp);
      host.removeEventListener?.('pointercancel', onCancel);
      if (typeof root.replaceChildren === 'function') root.replaceChildren();
      else root.innerHTML = '';
    },
  };
}
