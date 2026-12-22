import {
  BADGES,
  PRICES,
  WEATHERS,
  emptyPitcher,
  freshProgress,
  freshUpgrades,
} from './logic.js';

export const SAVE_KEY = 'sparkle-lemon-lane';

const MAX_COUNT = 9999;
const BADGE_IDS = new Set(BADGES.map((badge) => badge.id));

function whole(value, fallback = 0, max = MAX_COUNT) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(0, Math.floor(value)));
}

function flag(value) {
  return value === true;
}

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function cleanList(raw) {
  const ids = [];
  if (!Array.isArray(raw)) return ids;
  for (const id of raw) {
    if (BADGE_IDS.has(id) && !ids.includes(id)) ids.push(id);
  }
  return BADGES.map((badge) => badge.id).filter((id) => ids.includes(id));
}

export function freshSession() {
  return {
    progress: freshProgress(),
    day: null,
    pitcher: emptyPitcher(),
    pendingDusk: false,
  };
}

function cleanProgress(raw) {
  const base = freshProgress();
  const data = plain(raw) || {};
  const upgrades = freshUpgrades();
  const stored = plain(data.upgrades) || {};
  for (const id of Object.keys(upgrades)) upgrades[id] = flag(stored[id]);
  return {
    coins: whole(data.coins),
    price: PRICES.includes(data.price) ? data.price : base.price,
    upgrades,
    badges: cleanList(data.badges),
    seen: cleanList(data.seen),
    days: whole(data.days),
    opened: whole(data.opened),
    served: whole(data.served),
    fairDays: whole(data.fairDays),
  };
}

function cleanPitcher(raw) {
  const pitcher = emptyPitcher();
  const data = plain(raw);
  if (!data) return pitcher;
  for (const key of Object.keys(pitcher)) pitcher[key] = whole(data[key], 0, 4);
  return pitcher;
}

function cleanDay(raw) {
  const data = plain(raw);
  if (!data || !WEATHERS.includes(data.weather)) return null;
  const total = whole(data.total, 0, 8);
  const served = whole(data.served, 0, 8);
  if (total < 2 || served > total) return null;
  return {
    weather: data.weather,
    total,
    served,
    index: whole(data.index, served, 99),
    earned: whole(data.earned),
    seed: whole(data.seed, 0, 9999),
    openedPrice: PRICES.includes(data.openedPrice) ? data.openedPrice : 'fair',
    fairServes: whole(data.fairServes, 0, 99),
  };
}

/** Junk, partial, and hostile saves become a calm stand. Known coins and upgrades stay. */
export function parseSave(raw) {
  const fresh = freshSession();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return fresh;
    }
  }
  if (!plain(data)) return fresh;
  const progress = cleanProgress(data.progress && plain(data.progress) ? data.progress : data);
  const day = cleanDay(data.day);
  return {
    progress,
    day,
    pitcher: day ? cleanPitcher(data.pitcher) : emptyPitcher(),
    pendingDusk: data.pendingDusk === true && Boolean(day),
  };
}

export function loadSession(store = globalThis.localStorage) {
  try {
    if (!store) return freshSession();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSession();
  }
}

export function saveSession(session, store = globalThis.localStorage) {
  try {
    if (!store) return;
    const clean = parseSave(session);
    store.setItem(SAVE_KEY, JSON.stringify({ v: 1, ...clean }));
  } catch {
    // Private mode and a full disk still leave the stand playable.
  }
}
