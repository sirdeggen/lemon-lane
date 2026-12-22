import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, SKIN } from '../src/cast.js';
import { personSvg } from '../src/games/lemon-lane/art.js';
import { IPAD_VIEWS, MIN_TAP, controlBox } from '../src/games/lemon-lane/layout.js';
import {
  addToPitcher,
  beginDay,
  buy,
  canLose,
  crowdFor,
  customerAt,
  emptyPitcher,
  finishDay,
  freshProgress,
  gestureAction,
  matches,
  patience,
  payFor,
  recipeFor,
  retargetDay,
  serve,
  setPrice,
  weatherFor,
} from '../src/games/lemon-lane/logic.js';
import { mountGame } from '../src/games/lemon-lane/play.js';
import { games } from '../src/games/registry.js';
import { freshSession, loadSession, parseSave, saveSession } from '../src/games/lemon-lane/save.js';

const rootDir = new URL('../src/games/lemon-lane/', import.meta.url);
const gameSource = readFileSync(new URL('./game.js', rootDir), 'utf8');
const playSource = readFileSync(new URL('./play.js', rootDir), 'utf8');
const metaSource = readFileSync(new URL('./meta.js', rootDir), 'utf8');
const cssSource = readFileSync(new URL('./game.css', rootDir), 'utf8');

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function fill(order) {
  let pitcher = emptyPitcher();
  for (const [kind, count] of Object.entries(recipeFor(order))) {
    for (let i = 0; i < count; i += 1) {
      const out = addToPitcher(pitcher, order, kind);
      assert.equal(out.result, 'ok', kind);
      pitcher = out.pitcher;
    }
  }
  assert.equal(matches(pitcher, order), true);
  return pitcher;
}

test('the hub lists Lemon Lane once, ahead of the next Friday game', () => {
  const hits = games.filter((game) => game.id === 'lemon-lane');
  assert.equal(hits.length, 1);
  const lane = games.findIndex((game) => game.id === 'lemon-lane');
  assert.equal(hits[0].name, 'Stand');
  assert.equal(hits[0].tone, 'clay');
  assert.match(String(hits[0].load), /lemon-lane\/game\.js/);
  assert.match(metaSource, /viewBox="0 0 160 150"/);
  assert.match(metaSource, /#5E4632/);
  assert.match(metaSource, /#D4A857/);
  assert.doesNotMatch(metaSource, /sparkle|glitter|confetti/i);
  assert.match(gameSource, /import\.meta\.env\.DEV/);
  assert.match(gameSource, /stand/);
  assert.match(gameSource, /lemon/);
  assert.match(playSource, /unlockFromGesture/);
  assert.match(playSource, /bindPress/);
  assert.match(playSource, /pointerId/);
  assert.match(playSource, /pointercancel/);
  assert.doesNotMatch(playSource, /streak|perfect|combo|game over/i);
  assert.match(cssSource, /min-width:\s*84px/);
  assert.match(cssSource, /min-height:\s*84px/);
  assert.match(cssSource, /safe-area-inset/);
  assert.match(cssSource, /touch-action:\s*none/);
  assert.doesNotMatch(cssSource, /pink|#ffd4ec|sparkle/i);
});

test('save and load keep coins and upgrades, and junk cannot invent a day', () => {
  assert.equal(parseSave('nope').progress.coins, 0);
  assert.equal(parseSave('nope').day, null);
  assert.equal(parseSave(null).pendingDusk, false);
  const junk = parseSave(JSON.stringify({
    coins: -4,
    price: 'free',
    upgrades: { sign: true, nope: true, pitcher: 'yes' },
    badges: ['early-opener', 'nope', 'early-opener'],
    days: 2.9,
    served: '8',
    day: { weather: 'hail', total: 0 },
  }));
  assert.equal(junk.progress.coins, 0);
  assert.equal(junk.progress.price, 'fair');
  assert.equal(junk.progress.upgrades.sign, true);
  assert.equal(junk.progress.upgrades.pitcher, false);
  assert.equal(junk.progress.upgrades.nope, undefined);
  assert.deepEqual(junk.progress.badges, ['early-opener']);
  assert.equal(junk.progress.days, 2);
  assert.equal(junk.progress.served, 0);
  assert.equal(junk.day, null);

  const store = memory();
  const started = beginDay({ ...freshProgress(), coins: 9 });
  saveSession({
    progress: { ...started.progress, upgrades: { ...started.progress.upgrades, sign: true } },
    day: started.day,
    pitcher: { ...emptyPitcher(), lemon: 1 },
    pendingDusk: false,
  }, store);
  const loaded = loadSession(store);
  assert.equal(loaded.progress.coins, 9);
  assert.equal(loaded.progress.upgrades.sign, true);
  assert.equal(loaded.day.weather, started.day.weather);
  assert.equal(loaded.day.total, started.day.total);
  assert.equal(loaded.pitcher.lemon, 1);
  assert.deepEqual(parseSave('[]'), freshSession());
});

test('upgrades apply once, and a short jar cannot buy them', () => {
  let progress = { ...freshProgress(), coins: 4 };
  const poor = buy(progress, 'pitcher');
  assert.equal(poor.result, 'waiting');
  assert.equal(poor.progress.coins, 4);
  assert.equal(poor.progress.upgrades.pitcher, false);
  const bought = buy(progress, 'sign');
  assert.equal(bought.result, 'bought');
  assert.equal(bought.progress.coins, 0);
  assert.equal(bought.progress.upgrades.sign, true);
  const again = buy(bought.progress, 'sign');
  assert.equal(again.result, 'owned');
  assert.equal(again.progress.coins, 0);
  progress = { ...freshProgress(), coins: 50 };
  for (const id of ['sign', 'pitcher', 'cookies', 'umbrella', 'mia']) {
    const out = buy(progress, id);
    assert.equal(out.result, 'bought', id);
    progress = out.progress;
    assert.equal(progress.upgrades[id], true);
  }
  assert.ok(progress.coins < 40);
  assert.ok(progress.coins >= 0);
});

test('serving always succeeds or waits, and coins never fall', () => {
  assert.equal(canLose(), false);
  assert.equal(patience(), 'waiting');
  const started = beginDay(freshProgress());
  assert.equal(started.progress.price, 'fair');
  assert.equal(started.order.patience, 'waiting');
  const waiting = serve(started.progress, started.day, emptyPitcher(), started.order);
  assert.equal(waiting.result, 'waiting');
  assert.equal(waiting.progress.coins, started.progress.coins);
  assert.equal(waiting.day.served, 0);
  assert.equal(waiting.order.patience, 'waiting');
  const extra = addToPitcher(fill(started.order), started.order, 'lemon');
  assert.equal(extra.result, 'waiting');

  let progress = started.progress;
  let day = started.day;
  let order = started.order;
  let guard = 0;
  while (order) {
    const before = progress.coins;
    const out = serve(progress, day, fill(order), order);
    assert.equal(out.result, 'served');
    assert.equal(out.coins, payFor('fair', order.cookie));
    assert.ok(out.progress.coins > before);
    assert.equal(out.order?.patience ?? 'waiting', 'waiting');
    progress = out.progress;
    day = out.day;
    order = out.order;
    guard += 1;
    assert.ok(guard <= 8);
  }
  assert.equal(day.served, day.total);
  const done = finishDay(progress, day);
  assert.equal(done.progress.days, 1);
  assert.equal(done.progress.fairDays, 1);
  assert.ok(done.progress.badges.includes('fair-trader'));
  assert.equal(done.progress.coins, progress.coins);

  const names = [
    waiting.result,
    'served',
    buy(freshProgress(), 'sign').result,
    buy({ ...freshProgress(), coins: 4 }, 'sign').result,
    buy({ ...freshProgress(), coins: 4, upgrades: { ...freshProgress().upgrades, sign: true } }, 'sign').result,
  ];
  for (const name of names) assert.doesNotMatch(name, /fail|lost|miss|gameover|streak/);
});

test('the bigger pitcher keeps a matching second cup, and Mia is not a customer once hired', () => {
  const plain = beginDay(freshProgress());
  const once = serve(plain.progress, plain.day, fill(plain.order), plain.order);
  assert.equal(once.pitcher.lemon, 0);
  assert.equal(once.pitcher.cookie, 0);

  const progress = {
    ...freshProgress(),
    upgrades: { ...freshProgress().upgrades, pitcher: true },
  };
  const started = beginDay(progress);
  const first = serve(started.progress, started.day, fill(started.order), started.order);
  assert.equal(first.result, 'served');
  assert.equal(matches(first.pitcher, first.order), true);
  const second = serve(first.progress, first.day, first.pitcher, first.order);
  assert.equal(second.result, 'served');
  assert.equal(second.pitcher.lemon, 0);

  let hired = {
    ...freshProgress(),
    upgrades: { ...freshProgress().upgrades, mia: true },
  };
  let state = beginDay(hired);
  const ids = [];
  while (state.order) {
    ids.push(state.order.id);
    const out = serve(state.progress, state.day, fill(state.order), state.order);
    state = { progress: out.progress, day: out.day, order: out.order };
  }
  assert.ok(ids.length >= 2);
  assert.ok(ids.every((id) => id !== 'mia' && id !== 'audrey'));
  assert.equal(customerAt(hired, state.day, 0).id === 'mia', false);
});

test('price and weather change the street, and a new price never sends neighbors away', () => {
  const fair = freshProgress();
  const cheap = { ...fair, price: 'cheap' };
  const fancy = { ...fair, price: 'fancy' };
  assert.ok(crowdFor(cheap, 'sun') > crowdFor(fair, 'sun'));
  assert.ok(crowdFor(fair, 'sun') > crowdFor(fancy, 'sun'));
  assert.ok(crowdFor(fair, 'rain') < crowdFor(fair, 'sun'));
  assert.equal(weatherFor(0), 'sun');
  assert.equal(weatherFor(4), 'rain');
  const shade = { ...fair, upgrades: { ...fair.upgrades, umbrella: true } };
  assert.ok(crowdFor(shade, 'rain') > crowdFor(fair, 'rain'));
  const signed = { ...fair, upgrades: { ...fair.upgrades, sign: true } };
  assert.ok(crowdFor(signed, 'sun') > crowdFor(fair, 'sun'));
  for (const weather of ['sun', 'cloud', 'rain']) {
    for (const price of ['cheap', 'fair', 'fancy']) {
      const count = crowdFor({ ...fair, price }, weather);
      assert.ok(count >= 2 && count <= 8, `${price} ${weather} ${count}`);
    }
  }
  assert.equal(payFor('cheap', false), 1);
  assert.equal(payFor('fair', false), 2);
  assert.equal(payFor('fancy', true), 5);

  const busy = beginDay(cheap);
  const stayed = retargetDay(setPrice(busy.progress, 'fancy'), busy.day);
  assert.ok(stayed.total >= busy.day.total);
  const quiet = beginDay(fancy);
  const grew = retargetDay(setPrice(quiet.progress, 'cheap'), quiet.day);
  assert.ok(grew.total > quiet.day.total);

  let opened = freshProgress();
  for (let i = 0; i < 3; i += 1) opened = beginDay(opened).progress;
  assert.ok(opened.badges.includes('early-opener'));
});

test('a drag onto the pitcher counts, a cancelled finger does not, and taps stay large', () => {
  assert.equal(gestureAction({ cancelled: true, overPitcher: true, moved: 0 }), 'none');
  assert.equal(gestureAction({ moved: 8 }), 'add');
  assert.equal(gestureAction({ moved: 80, overPitcher: true }), 'add');
  assert.equal(gestureAction({ moved: 80, overPitcher: false }), 'none');
  for (const [width, height, insets] of IPAD_VIEWS) {
    const box = controlBox(width, height, insets);
    assert.ok(box.ingredient >= MIN_TAP, `ingredient ${width}x${height} ${box.ingredient}`);
    assert.ok(box.price >= MIN_TAP, `price ${width}x${height} ${box.price}`);
    assert.ok(box.play >= 160, `play ${width}x${height}`);
    assert.ok(box.bar >= MIN_TAP);
  }
});

test('everyone keeps their own hair, and grown-ups stand taller', () => {
  for (const id of Object.keys(CAST)) {
    const svg = personSvg(id);
    assert.match(svg, new RegExp(CAST[id].hair), id);
    assert.match(svg, new RegExp(SKIN), id);
    assert.match(svg, /feGaussianBlur/, id);
    assert.match(svg, /grain/, id);
    assert.doesNotMatch(svg, /#8D5524|#C68642|#FFDBAC|#E0AC69|#F1C27D/i, id);
  }
  const bodyHeight = (id) => {
    const heights = [...personSvg(id).matchAll(/height="(\d+)"/g)].map((item) => Number(item[1]));
    return Math.max(...heights);
  };
  assert.ok(bodyHeight('mommy') > bodyHeight('audrey'));
  assert.ok(bodyHeight('daddy') > bodyHeight('mia'));
});

function createEl(tag = 'div') {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    className: '',
    attrs: {},
    dataset: {},
    style: {},
    text: '',
    hidden: false,
    isConnected: true,
    listeners: {},
  };
  const names = () => el.className.split(/\s+/).filter(Boolean);
  el.classList = {
    contains: (name) => names().includes(name),
    add(...list) {
      const set = new Set(names());
      for (const name of list) set.add(name);
      el.className = [...set].join(' ');
    },
    remove(...list) {
      const drop = new Set(list);
      el.className = names().filter((name) => !drop.has(name)).join(' ');
    },
  };
  el.addEventListener = (type, fn) => {
    (el.listeners[type] ||= []).push(fn);
  };
  el.removeEventListener = (type, fn) => {
    el.listeners[type] = (el.listeners[type] || []).filter((item) => item !== fn);
  };
  el.setPointerCapture = () => {};
  el.releasePointerCapture = () => {};
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 120, right: 120, bottom: 120 });
  el.focus = () => {};
  el.appendChild = (child) => {
    child.parent = el;
    child.isConnected = true;
    el.children.push(child);
    return child;
  };
  el.remove = () => {
    if (el.parent) el.parent.children = el.parent.children.filter((child) => child !== el);
    el.parent = null;
    el.isConnected = false;
  };
  el.replaceChildren = (...nodes) => {
    el.children = [];
    el.text = '';
    for (const node of nodes) el.appendChild(node);
  };
  Object.defineProperty(el, 'textContent', {
    get() {
      return `${el.text}${el.children.map((child) => child.textContent).join('')}`.trim();
    },
    set(value) {
      el.text = String(value);
      el.children = [];
    },
  });
  Object.defineProperty(el, 'innerHTML', {
    set(html) {
      el.children = parseChildren(String(html));
      for (const child of el.children) child.parent = el;
      el.text = '';
    },
  });
  el.querySelector = (selector) => queryAll(el, selector)[0] || null;
  el.querySelectorAll = (selector) => queryAll(el, selector);
  return el;
}

function applyAttrs(el, raw) {
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
  let match;
  while ((match = re.exec(raw))) {
    const key = match[1];
    if (key === '/') continue;
    const value = match[2] ?? '';
    el.attrs[key] = value;
    if (key === 'class') el.className = value;
    else if (key === 'hidden') el.hidden = true;
    else if (key.startsWith('data-')) {
      const name = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      el.dataset[name] = value;
    }
  }
}

function parseChildren(html) {
  const holder = createEl('div');
  const stack = [holder];
  const re = /<\/([a-zA-Z0-9]+)>|<([a-zA-Z0-9]+)([^>]*?)>|([^<]+)/g;
  let match;
  while ((match = re.exec(html))) {
    if (match[1]) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tagName === match[1].toUpperCase()) {
          stack.length = i;
          break;
        }
      }
    } else if (match[2]) {
      const el = createEl(match[2]);
      applyAttrs(el, match[3] || '');
      stack[stack.length - 1].children.push(el);
      el.parent = stack[stack.length - 1];
      if (!/\/\s*$/.test(match[3] || '')) stack.push(el);
    } else if (match[4] && match[4].trim()) {
      stack[stack.length - 1].text += match[4].trim();
    }
  }
  return holder.children;
}

function selectorMatches(el, selector) {
  let rest = selector;
  const tag = /^[a-zA-Z0-9]+/.exec(rest);
  if (tag) {
    if (el.tagName !== tag[0].toUpperCase()) return false;
    rest = rest.slice(tag[0].length);
  }
  const classes = [...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((item) => item[1]);
  for (const name of classes) {
    if (!el.classList.contains(name)) return false;
  }
  const attrs = [...rest.matchAll(/\[([A-Za-z0-9_-]+)="([^"]*)"\]/g)];
  for (const [, key, value] of attrs) {
    const have = key.startsWith('data-')
      ? el.dataset[key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())]
      : el.attrs[key];
    if (String(have ?? '') !== value) return false;
  }
  return Boolean(tag || classes.length || attrs.length);
}

function queryAll(el, selector) {
  const parts = selector.trim().split(/\s+/);
  let layer = [el];
  for (const part of parts) {
    const next = [];
    const visit = (node) => {
      for (const child of node.children || []) {
        if (selectorMatches(child, part)) next.push(child);
        visit(child);
      }
    };
    for (const node of layer) visit(node);
    layer = next;
  }
  return layer;
}

function hostCount(type) {
  return (globalThis.listeners?.get(type) || []).length;
}

function installHost() {
  const listeners = new Map();
  globalThis.listeners = listeners;
  const add = (type, fn) => {
    const list = listeners.get(type) || [];
    list.push(fn);
    listeners.set(type, list);
  };
  const remove = (type, fn) => {
    listeners.set(type, (listeners.get(type) || []).filter((item) => item !== fn));
  };
  globalThis.addEventListener = add;
  globalThis.removeEventListener = remove;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.document = { createElement: (tag) => createEl(tag) };
  globalThis.localStorage = memory();
}

function fire(el, type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    target: el,
    currentTarget: el,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(el.listeners[type] || [])]) fn(event);
}

function fireHost(type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(globalThis.listeners?.get(type) || [])]) fn(event);
}

test('mount opens the stand from one tap and destroy drops its listeners', () => {
  installHost();
  const audio = {
    calls: [],
    unlockFromGesture() { this.calls.push('unlock'); },
    tone() {},
    chime() { this.calls.push('chime'); },
    golden() {},
    ready() { this.calls.push('ready'); },
    celebrate() {},
    pop() {},
  };
  const speech = {
    said: [],
    dead: false,
    speak(text, who = 'narrator') {
      this.said.push({ text, who });
      return Promise.resolve({ how: 'none', done: true });
    },
    prepare() {},
    cancel() {},
    destroy() { this.dead = true; },
  };
  let homes = 0;
  const moveBefore = hostCount('pointermove');
  const cancelBefore = hostCount('pointercancel');
  const root = createEl('div');
  const game = mountGame(root, {
    audio,
    onHome() { homes += 1; },
    speech,
  });
  assert.equal(root.querySelector('.ll').dataset.view, 'gate');
  assert.ok(root.querySelector('.ll-play'));
  assert.equal(hostCount('pointermove'), moveBefore + 1);
  assert.ok(hostCount('pointercancel') > cancelBefore);

  fire(root.querySelector('.ll-play'), 'pointerdown');
  assert.ok(audio.calls.includes('unlock'));
  assert.ok(audio.calls.includes('ready'));
  assert.equal(root.querySelector('.ll').dataset.view, 'stand');
  assert.ok(root.querySelector('.ll-customer'));
  assert.equal(speech.said.at(-1).text.includes('morning') || speech.said.at(-1).text.includes('rain'), true);
  assert.equal(root.querySelector('.ll-jar-count').textContent, '0');

  const lemon = root.querySelector('[data-id="lemon"]');
  fire(lemon, 'pointerdown', { pointerId: 4, clientX: 8, clientY: 8 });
  fireHost('pointercancel', { pointerId: 4, clientX: 8, clientY: 8 });
  assert.equal(root.querySelectorAll('.ll-slot.is-in').length, 0);

  const lemonAgain = root.querySelector('[data-id="lemon"]');
  fire(lemonAgain, 'pointerdown', { pointerId: 5, clientX: 8, clientY: 8 });
  fireHost('pointerup', { pointerId: 5, clientX: 12, clientY: 10 });
  assert.equal(root.querySelectorAll('.ll-slot.is-in').length, 1);

  fire(root.querySelector('.ll-customer'), 'pointerdown');
  assert.equal(root.querySelector('.ll-jar-count').textContent, '0');
  assert.ok(root.querySelector('.ll-customer'));

  fire(root.querySelector('.home-btn'), 'pointerdown');
  assert.equal(homes, 1);

  game.destroy();
  assert.equal(speech.dead, true);
  assert.equal(root.querySelector('.ll'), null);
  assert.equal(hostCount('pointermove'), moveBefore);
  assert.doesNotThrow(() => game.destroy());
});

test('dev shortcuts open the shop, a rainy stand, and dusk without a lose screen', () => {
  installHost();
  const audio = {
    unlockFromGesture() {},
    tone() {},
    chime() {},
    golden() {},
    ready() {},
    celebrate() {},
    pop() {},
  };
  const speech = {
    speak() { return Promise.resolve({ how: 'none', done: true }); },
    prepare() {},
    cancel() {},
    destroy() {},
  };
  const shop = createEl('div');
  const shopGame = mountGame(shop, { audio, onHome() {}, dev: 'shop', speech });
  assert.equal(shop.querySelector('.ll').dataset.view, 'shop');
  assert.ok(shop.querySelectorAll('.ll-buy').length >= 5);
  shopGame.destroy();

  const rainy = createEl('div');
  const rainGame = mountGame(rainy, { audio, onHome() {}, dev: 'rain', speech });
  assert.equal(rainy.querySelector('.ll').dataset.view, 'stand');
  assert.equal(rainy.querySelector('.ll').dataset.weather, 'rain');
  rainGame.destroy();

  const evening = createEl('div');
  const duskGame = mountGame(evening, { audio, onHome() {}, dev: 'dusk', speech });
  assert.equal(evening.querySelector('.ll').dataset.view, 'dusk');
  assert.ok(evening.querySelector('.ll-next'));
  assert.equal(evening.querySelector('.ll-play'), null);
  duskGame.destroy();
});
