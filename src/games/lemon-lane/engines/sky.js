// Roof terrace engine (p16, p17): read the sky, choose tomorrow's weather and jugs.
import { int, isObj, own } from './common.js';

export const WEATHERS = ['sun', 'cloud', 'rain'];
export const MAX_JUGS = 4;

/** The weather the sky promises. A storm cloud travels the way the wind blows: from the sea, it reaches the lane. */
export function weatherOf(cloud, vane) {
  if (cloud === 'cumulus') return 'sun';
  if (cloud === 'stratus') return 'cloud';
  return vane === 'sea' ? 'rain' : 'sun';
}

export const jugsFor = (puzzle, weather) => puzzle.data.history[weather] / puzzle.data.jugCups;

export function init(puzzle) {
  return { scene: 0, weather: null, jugs: 0, done: [], tries: 0, log: [] };
}

const copy = (st) => ({ ...st, done: [...st.done], log: [...st.log] });
const sceneOf = (puzzle, st) => puzzle.data.scenes[Math.min(st.scene, puzzle.data.scenes.length - 1)];
export const truth = (puzzle, st) => {
  const sc = sceneOf(puzzle, st);
  const weather = weatherOf(sc.cloud, sc.vane);
  return { weather, jugs: jugsFor(puzzle, weather) };
};

export function pick(puzzle, st, weather) {
  if (!WEATHERS.includes(weather) || st.scene >= puzzle.data.scenes.length) return st;
  const s = copy(st);
  s.weather = st.weather === weather ? null : weather;
  s.log.push(['w', weather]);
  return s;
}

export function setJugs(puzzle, st, n) {
  const jugs = int(n, 0, MAX_JUGS, -1);
  if (jugs < 0 || jugs === st.jugs || st.scene >= puzzle.data.scenes.length) return st;
  const s = copy(st);
  s.jugs = jugs;
  s.log.push(['j', jugs]);
  return s;
}

export const ready = (puzzle, st) => {
  const t = truth(puzzle, st);
  return st.weather === t.weather && st.jugs === t.jugs;
};

/** What the morning shows for her choice: the real weather, and a kind picture of any shortfall. */
export function consequence(puzzle, st) {
  const t = truth(puzzle, st);
  return {
    weather: t.weather,
    needed: t.jugs,
    guessRight: st.weather === t.weather,
    short: st.jugs < t.jugs,
    extra: st.jugs > t.jugs,
    fits: ready(puzzle, st),
  };
}

/** Press Ready: if it fits, the scene is done and the next evening comes; if not, count a try, keep the scene and clear her choice. */
export function press(puzzle, st) {
  if (st.scene >= puzzle.data.scenes.length) return st;
  const s = copy(st);
  if (ready(puzzle, st)) {
    s.done.push({ weather: st.weather, jugs: st.jugs });
    s.scene += 1;
    s.weather = null;
    s.jugs = 0;
    s.log.push(['ok']);
  } else {
    // the evening returns clean: the morning showed what came, and she chooses again from the sky
    s.tries += 1;
    s.weather = null;
    s.jugs = 0;
    s.log.push(['no']);
  }
  return s;
}

/** The clue that decides this evening, for the chalk circle after a try. */
export function clue(puzzle, st) {
  const sc = sceneOf(puzzle, st);
  return sc.cloud === 'cumulonimbus' ? 'both' : 'cloud';
}

export const solved = (puzzle, st) => st.scene >= puzzle.data.scenes.length;

export function undo(puzzle, st) {
  let last = st.log[st.log.length - 1];
  if (!last) return st;
  const s = copy(st);
  // Replays are simpler than reversing: rebuild from all but the last choice since the last Ready.
  s.log.pop();
  const rebuilt = replay(puzzle, s.log);
  return rebuilt || st;
}

function replay(puzzle, log) {
  let s = init(puzzle);
  for (const e of log) {
    if (e[0] === 'w') s = pick(puzzle, s, e[1]);
    else if (e[0] === 'j') s = setJugs(puzzle, s, e[1]);
    else if (e[0] === 'ok' || e[0] === 'no') s = press(puzzle, s);
  }
  return s;
}

export function nextStep(puzzle, st) {
  if (solved(puzzle, st)) return { do: 'press', button: 'primary' };
  const t = truth(puzzle, st);
  if (st.weather !== t.weather) return { do: 'pick', weather: t.weather };
  if (st.jugs !== t.jugs) return { do: 'jugs', n: t.jugs };
  return { do: 'press', button: 'primary' };
}

export function enumerate(puzzle) {
  return [puzzle.data.scenes.map((sc) => {
    const weather = weatherOf(sc.cloud, sc.vane);
    return { weather, jugs: jugsFor(puzzle, weather) };
  })];
}

export function sanitize(puzzle, raw) {
  try {
    const log = isObj(raw) && Array.isArray(own(raw, 'log')) ? raw.log.slice(0, 200) : null;
    if (!log) return null;
    const clean = [];
    for (const e of log) {
      if (!Array.isArray(e)) break;
      if (e[0] === 'w' && WEATHERS.includes(e[1])) clean.push(['w', e[1]]);
      else if (e[0] === 'j') clean.push(['j', int(e[1], 0, MAX_JUGS, 0)]);
      else if (e[0] === 'ok' || e[0] === 'no') clean.push([e[0]]);
      else break;
    }
    return replay(puzzle, clean);
  } catch {
    return null;
  }
}

export const serialize = (st) => ({ log: st.log });
