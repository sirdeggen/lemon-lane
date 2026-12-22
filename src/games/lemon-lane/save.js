// Save, sanitize and migrate. One key, one JSON payload (version 2). Storage may throw anywhere:
// every read and write is inside try/catch and the game keeps playing from memory.
import { PUZZLES, CHAPTERS, puzzleById, chapterIndex } from './puzzles.js';
import { ENGINES } from './engines/index.js';
import { int, isObj, own } from './engines/common.js';
import { TILE_NAMES } from './tiles.js';

export const SAVE_KEY = 'sparkle-lemon-lane';
export const SAVE_VERSION = 2;

const CHAPTER_IDS = CHAPTERS.map((c) => c.id);
const PLATE_IDS = [...CHAPTER_IDS, 'c5b', 'end'];
const TASTERS = ['hugh', 'mia', 'daddy', 'olivia', 'mommy'];
export const LIMITS = { tiles: 12, ring: 6, recipes: 8 };

export function freshSave() {
  return {
    v: SAVE_VERSION,
    chapter: 'c1',
    puzzle: 'p01',
    solved: {},
    inPuzzle: null,
    seenPlates: [],
    choices: { fiddler: null, fiddlerPoured: false, coin: null, coinMended: false, price: null },
    settings: { sound: true, voice: true },
    free: { tiles: [], ring: [], draft: null, recipes: [] },
    legacy: null,
    t: 0,
  };
}

const oneOf = (list, x, fallback) => (list.includes(x) ? x : fallback);
const tryClean = (fn, fallback) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

function cleanSolved(raw) {
  const out = {};
  const o = isObj(raw) ? raw : {};
  for (const p of PUZZLES) if (own(o, p.id)) out[p.id] = 1;
  // Solving a puzzle means every earlier one was solved too.
  const last = PUZZLES.reduce((m, p, i) => (out[p.id] ? i : m), -1);
  for (let i = 0; i <= last; i += 1) out[PUZZLES[i].id] = 1;
  return out;
}

export function cleanCells(raw) {
  if (!Array.isArray(raw) || raw.length !== 64) return null;
  const out = [];
  for (const c of raw) {
    if (typeof c !== 'number' || !Number.isInteger(c) || c < 0 || c > 6) return null;
    out.push(c);
  }
  return out;
}

function cleanTile(raw, ids) {
  if (!isObj(raw)) return null;
  const cells = cleanCells(own(raw, 'cells'));
  if (!cells) return null;
  let id = typeof own(raw, 'id') === 'string' ? raw.id.replace(/[^a-z0-9]/gi, '').slice(0, 8) : '';
  if (!id || ids.has(id)) return null;
  ids.add(id);
  return { id, name: oneOf(TILE_NAMES, own(raw, 'name'), 'Sun'), ways: oneOf([1, 2, 4], own(raw, 'ways'), 4), cells };
}

function cleanFree(raw) {
  const f = isObj(raw) ? raw : {};
  const ids = new Set();
  const tiles = [];
  for (const t of Array.isArray(own(f, 'tiles')) ? f.tiles.slice(0, 40) : []) {
    const c = tryClean(() => cleanTile(t, ids), null);
    if (c && tiles.length < LIMITS.tiles) tiles.push(c);
  }
  const ring = [];
  for (const r of Array.isArray(own(f, 'ring')) ? f.ring.slice(0, LIMITS.ring) : []) ring.push(typeof r === 'string' && tiles.some((t) => t.id === r) ? r : null);
  const draftRaw = own(f, 'draft');
  const draftCells = isObj(draftRaw) ? cleanCells(own(draftRaw, 'cells')) : null;
  const draft = draftCells ? { cells: draftCells, ways: oneOf([1, 2, 4], own(draftRaw, 'ways'), 4), name: oneOf(TILE_NAMES, own(draftRaw, 'name'), 'Sun') } : null;
  const recipes = [];
  for (const r of Array.isArray(own(f, 'recipes')) ? f.recipes.slice(0, 20) : []) {
    if (!isObj(r) || !TASTERS.includes(own(r, 'taster')) || recipes.length >= LIMITS.recipes) continue;
    recipes.push({ taster: r.taster, L: int(r.L, 0, 8, 0), S: int(r.S, 0, 12, 0), W: int(r.W, 0, 12, 0) });
  }
  return { tiles, ring, draft, recipes };
}

function cleanChoices(raw) {
  const c = isObj(raw) ? raw : {};
  return {
    fiddler: oneOf(['gave', 'waited'], own(c, 'fiddler'), null),
    fiddlerPoured: own(c, 'fiddlerPoured') === true,
    coin: oneOf(['ran', 'jar'], own(c, 'coin'), null),
    coinMended: own(c, 'coinMended') === true,
    price: oneOf(['low', 'fair', 'high'], own(c, 'price'), null),
  };
}

function cleanInPuzzle(raw, solved) {
  if (!isObj(raw)) return null;
  const puzzle = puzzleById(own(raw, 'id'));
  if (!puzzle) return null;
  const engine = ENGINES[puzzle.kind];
  const state = engine.sanitize(puzzle, own(raw, 'state'));
  if (!state) return null;
  const rung = int(own(raw, 'rung'), 0, 3, 0);
  return { id: puzzle.id, state: engine.serialize(state), rung, scene: int(own(raw, 'scene'), 0, 9, 0) };
}

function migrateV1(data) {
  const progress = isObj(own(data, 'progress')) ? data.progress : isObj(data) ? data : {};
  const days = int(own(progress, 'days'), 0, 9999, 0);
  const served = int(own(progress, 'served'), 0, 9999, 0);
  const save = freshSave();
  if (days > 0 || served > 0) save.legacy = { days, served, shown: false };
  return save;
}

/** Junk, partial and hostile payloads become a valid save. Never throws. */
export function parseSave(raw) {
  try {
    let data = raw;
    if (typeof raw === 'string') {
      try {
        data = JSON.parse(raw);
      } catch {
        return freshSave();
      }
    }
    if (!isObj(data)) return freshSave();
    if (own(data, 'v') === 1) return migrateV1(data);
    // A flat v1 progress object has no version but has the old counters.
    if (own(data, 'v') === undefined && (own(data, 'coins') !== undefined || own(data, 'badges') !== undefined || own(data, 'upgrades') !== undefined)) return migrateV1({ progress: data });
    const save = freshSave();
    save.solved = tryClean(() => cleanSolved(own(data, 'solved')), {});
    const solvedCount = Object.keys(save.solved).length;
    const chapter = oneOf([...CHAPTER_IDS, 'done'], own(data, 'chapter'), 'c1');
    // The furthest chapter reached can never be behind what is already solved.
    const reached = Math.max(0, ...PUZZLES.filter((p) => save.solved[p.id]).map((p) => chapterIndex(p.ch)));
    save.chapter = chapter === 'done' ? 'done' : CHAPTER_IDS[Math.max(reached, CHAPTER_IDS.indexOf(chapter))];
    if (solvedCount === PUZZLES.length && save.chapter === 'c5' && own(data, 'chapter') === 'done') save.chapter = 'done';
    const next = PUZZLES.find((p) => !save.solved[p.id]);
    const wanted = puzzleById(own(data, 'puzzle'));
    const chapterNo = save.chapter === 'done' ? 99 : CHAPTER_IDS.indexOf(save.chapter);
    save.puzzle = wanted && chapterIndex(wanted.ch) <= chapterNo ? wanted.id : (next || PUZZLES[PUZZLES.length - 1]).id;
    save.inPuzzle = tryClean(() => cleanInPuzzle(own(data, 'inPuzzle'), save.solved), null);
    save.seenPlates = Array.isArray(own(data, 'seenPlates')) ? PLATE_IDS.filter((p) => data.seenPlates.includes(p)) : [];
    save.choices = tryClean(() => cleanChoices(own(data, 'choices')), freshSave().choices);
    const s = isObj(own(data, 'settings')) ? data.settings : {};
    save.settings = { sound: own(s, 'sound') !== false, voice: own(s, 'voice') !== false };
    save.free = tryClean(() => cleanFree(own(data, 'free')), freshSave().free);
    const lg = own(data, 'legacy');
    save.legacy = isObj(lg) ? { days: int(own(lg, 'days'), 0, 9999, 0), served: int(own(lg, 'served'), 0, 9999, 0), shown: own(lg, 'shown') === true } : null;
    save.t = int(own(data, 't'), 0, Number.MAX_SAFE_INTEGER, 0);
    return save;
  } catch {
    return freshSave();
  }
}

/** True when there is story progress to continue (free play and settings alone do not count). */
export function hasProgress(save) {
  return Object.keys(save.solved).length > 0 || !!save.inPuzzle || save.seenPlates.length > 0 || save.chapter !== 'c1';
}

/** Start the story again. Her own tiles, recipes and settings stay. */
export function resetStory(save) {
  const fresh = freshSave();
  return { ...fresh, settings: save.settings, free: save.free };
}

export function loadSave(store = globalThis.localStorage) {
  try {
    if (!store) return freshSave();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSave();
  }
}

/**
 * Writes the save. `now(save)` writes at once (piece placed, solve, choice: a reload must never lose them).
 * `later(save)` marks it dirty for slow things (studio strokes); `flush()` writes whatever is dirty.
 * Storage that throws is ignored. `writes` counts successful writes (for tests).
 */
export function createSaver(store = globalThis.localStorage, { setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (h) => clearTimeout(h), clock = () => Date.now() } = {}) {
  let dirty = null;
  let timer = null;
  const saver = {
    writes: 0,
    pending: false,
    now(save) {
      dirty = null;
      saver.pending = false;
      if (timer) clearTimer(timer);
      timer = null;
      write(save);
    },
    later(save, ms = 300) {
      dirty = save;
      saver.pending = true;
      if (timer) clearTimer(timer);
      timer = setTimer(() => saver.flush(), ms);
    },
    flush() {
      if (timer) clearTimer(timer);
      timer = null;
      if (dirty) saver.now(dirty);
    },
  };
  function write(save) {
    try {
      if (!store) return;
      save.t = clock();
      store.setItem(SAVE_KEY, JSON.stringify(save));
      saver.writes += 1;
    } catch {
      // Private mode and a full disk still leave the lane playable.
    }
  }
  return saver;
}

/** What the story has put in the lane so far. Derived, never stored. */
export function derived(save) {
  const done = (id) => !!save.solved[id];
  const chapterDone = (c) => CHAPTERS[c].puzzles.every(done);
  const n = Object.keys(save.solved).length;
  const reached = save.chapter === 'done' ? 4 : Math.max(0, CHAPTER_IDS.indexOf(save.chapter));
  return {
    tiles: PUZZLES.filter((p) => done(p.id)).map((p) => PUZZLES.indexOf(p) + 1),
    awning: chapterDone(0),
    bougainvillea: chapterDone(1),
    bench: chapterDone(2),
    fountain: chapterDone(3),
    lanterns: save.chapter === 'done' || done('p18') || reached >= 4,
    sign2: done('p18'),
    tomasPlays: save.choices.fiddler === 'gave' || save.choices.fiddlerPoured,
    tomasWaits: save.choices.fiddler === 'waited' && !save.choices.fiddlerPoured,
    heavyJar: save.choices.coin === 'jar' && !save.choices.coinMended,
    lights: Array.from({ length: Math.min(5, reached + (n ? 1 : 1)) }, (_, i) => i),
    reached,
    solvedCount: n,
    cast: castSoFar(save),
  };
}

const APPEARS = { mia: 0, luke: 0, olivia: 0, hugh: 1, daddy: 1, bella: 2, tristan: 2, mommy: 3, tomas: 1 };
function castSoFar(save) {
  const reached = save.chapter === 'done' ? 4 : Math.max(0, CHAPTER_IDS.indexOf(save.chapter));
  const started = Object.keys(save.solved).length > 0 || save.seenPlates.length > 0;
  return Object.entries(APPEARS).filter(([id, ch]) => (id === 'tomas' ? !!save.choices.fiddler || save.solved.p07 : started && ch <= reached)).map(([id]) => id);
}
