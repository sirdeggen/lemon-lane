/**
 * Lemon Lane rules. Audrey runs the stand. A neighbor waits if the cup is not
 * ready, coins shrink only for an upgrade she can afford, and a day always ends.
 */

export const PRICES = ['cheap', 'fair', 'fancy'];
export const PAY = { cheap: 1, fair: 2, fancy: 4 };
export const SIZES = ['small', 'medium', 'big'];
export const WEATHERS = ['sun', 'cloud', 'rain'];
export const INGREDIENTS = ['lemon', 'sugar', 'water', 'ice', 'cookie'];

/** Picture recipes. Big is more of the same pictures, never a written list. */
export const RECIPE = {
  small: { lemon: 1, sugar: 1, water: 1, ice: 1 },
  medium: { lemon: 2, sugar: 1, water: 1, ice: 2 },
  big: { lemon: 2, sugar: 2, water: 2, ice: 2 },
};

export const UPGRADES = [
  { id: 'sign', cost: 4 },
  { id: 'pitcher', cost: 6 },
  { id: 'cookies', cost: 8 },
  { id: 'umbrella', cost: 10 },
  { id: 'mia', cost: 14 },
];

/** Neighbors. Audrey stays behind the stand, so she is not in this line. */
export const VISITORS = ['mommy', 'daddy', 'olivia', 'bella', 'hugh', 'luke', 'tristan', 'mia'];

export const BADGES = [
  {
    id: 'early-opener',
    name: 'Early Opener',
    say: 'Early Opener. She opened the stand three mornings.',
    earned: (progress) => progress.opened >= 3,
  },
  {
    id: 'fair-trader',
    name: 'Fair Trader',
    say: 'Fair Trader. She sold a cup at a fair price.',
    earned: (progress) => progress.fairDays >= 1,
  },
  {
    id: 'hard-worker',
    name: 'Hard Worker',
    say: 'Hard Worker. She served many cups.',
    earned: (progress) => progress.served >= 8,
  },
];

export const TAP_SLOP = 24;

const CROWD_MIN = 2;
const CROWD_MAX = 8;

export function freshUpgrades() {
  return { sign: false, pitcher: false, cookies: false, umbrella: false, mia: false };
}

export function freshProgress() {
  return {
    coins: 0,
    price: 'fair',
    upgrades: freshUpgrades(),
    badges: [],
    seen: [],
    days: 0,
    opened: 0,
    served: 0,
    fairDays: 0,
  };
}

export function emptyPitcher() {
  return { lemon: 0, sugar: 0, water: 0, ice: 0, cookie: 0 };
}

/** There is no lose state. A missed moment is just a neighbor still waiting. */
export function canLose() {
  return false;
}

export function patience() {
  return 'waiting';
}

export function weatherFor(dayIndex) {
  const cycle = ['sun', 'sun', 'cloud', 'sun', 'rain'];
  const n = Number.isInteger(dayIndex) && dayIndex > 0 ? dayIndex : 0;
  return cycle[n % cycle.length];
}

/**
 * How many neighbors stop by. Cheap brings more, fancy brings fewer,
 * rain is a quieter street, and the umbrella makes a rainy day cozy.
 * The line never shrinks to nobody.
 */
export function crowdFor(progress, weather) {
  let count = 4;
  if (progress.price === 'cheap') count += 2;
  else if (progress.price === 'fancy') count -= 2;
  if (weather === 'sun') count += 1;
  if (weather === 'rain') count -= 1;
  if (progress.upgrades?.sign && weather === 'sun') count += 1;
  if (progress.upgrades?.umbrella && weather === 'rain') count += 2;
  return Math.max(CROWD_MIN, Math.min(CROWD_MAX, count));
}

export function visitorPool(progress) {
  return VISITORS.filter((id) => id !== 'mia' || !progress.upgrades?.mia);
}

/**
 * Orders come in pairs that share a recipe, so a bigger pitcher can pour
 * the second cup without mixing again. The person still changes every time.
 */
export function customerAt(progress, day, index) {
  const pool = visitorPool(progress);
  const group = Math.floor(index / 2);
  const seed = day.seed + group;
  const id = pool[(day.seed + index) % pool.length];
  const size = SIZES[seed % SIZES.length];
  const cookie = Boolean(progress.upgrades?.cookies) && seed % 3 === 0;
  return { id, size, cookie, patience: patience() };
}

export function recipeFor(order) {
  const base = RECIPE[order?.size] || RECIPE.small;
  return { ...base, cookie: order?.cookie ? 1 : 0 };
}

export function recipeSlots(order) {
  const recipe = recipeFor(order);
  const slots = [{ kind: 'cup', size: order.size }];
  for (const kind of INGREDIENTS) {
    for (let i = 0; i < (recipe[kind] || 0); i += 1) slots.push({ kind, n: i });
  }
  return slots;
}

/** How many more of each picture this cup still needs. Zero shows as a check mark. */
export function stillNeeded(pitcher, order) {
  if (!order) return {};
  const recipe = recipeFor(order);
  const out = {};
  for (const id of INGREDIENTS) out[id] = Math.max(0, (recipe[id] || 0) - (pitcher?.[id] || 0));
  return out;
}

export function slotFilled(pitcher, slot) {
  if (!slot || slot.kind === 'cup') return false;
  return (pitcher?.[slot.kind] || 0) > slot.n;
}

export function matches(pitcher, order) {
  if (!order) return false;
  const recipe = recipeFor(order);
  return INGREDIENTS.every((kind) => (pitcher?.[kind] || 0) === (recipe[kind] || 0));
}

/** A drag onto the pitcher, or a small tap, adds one picture. A cancelled finger adds nothing. */
export function gestureAction({ moved = 0, overPitcher = false, cancelled = false } = {}) {
  if (cancelled) return 'none';
  if (overPitcher || moved < TAP_SLOP) return 'add';
  return 'none';
}

/**
 * Drop one picture in. An extra, or a cookie nobody asked for, rolls back.
 * The neighbor stays. That is not a miss.
 */
export function addToPitcher(pitcher, order, ingredient) {
  const current = { ...emptyPitcher(), ...pitcher };
  if (!INGREDIENTS.includes(ingredient) || !order) {
    return { pitcher: current, result: 'waiting' };
  }
  const recipe = recipeFor(order);
  const need = recipe[ingredient] || 0;
  if ((current[ingredient] || 0) >= need) {
    return { pitcher: current, result: 'waiting' };
  }
  current[ingredient] += 1;
  return { pitcher: current, result: 'ok' };
}

export function payFor(price, cookie) {
  const base = PAY[price] ?? PAY.fair;
  return base + (cookie ? 1 : 0);
}

export function mergeBadges(progress) {
  const have = new Set(Array.isArray(progress.badges) ? progress.badges : []);
  for (const badge of BADGES) {
    if (badge.earned(progress)) have.add(badge.id);
  }
  return {
    ...progress,
    badges: BADGES.map((badge) => badge.id).filter((id) => have.has(id)),
  };
}

export function beginDay(progress, weather) {
  const sky = WEATHERS.includes(weather) ? weather : weatherFor(progress.days);
  const day = {
    weather: sky,
    total: crowdFor(progress, sky),
    served: 0,
    index: 0,
    earned: 0,
    seed: (progress.days * 11 + 3) % 97,
    openedPrice: progress.price,
    fairServes: 0,
  };
  const next = mergeBadges({ ...progress, opened: progress.opened + 1 });
  return {
    progress: next,
    day,
    order: customerAt(next, day, 0),
    pitcher: emptyPitcher(),
  };
}

/**
 * Changing the price never sends away a neighbor who is already coming.
 * A cheaper price can invite a few more. Tomorrow uses the new price from the start.
 */
export function retargetDay(progress, day) {
  if (!day) return day;
  const want = crowdFor(progress, day.weather);
  return { ...day, total: Math.max(day.total, want) };
}

export function setPrice(progress, price) {
  if (!PRICES.includes(price)) return progress;
  return { ...progress, price };
}

/**
 * Hand over a cup. Ready pitcher: the neighbor is happy and coins grow.
 * Anything else: they wait, the cup stays, and nothing is taken away.
 */
export function serve(progress, day, pitcher, order) {
  const waiting = {
    progress,
    day,
    pitcher: { ...emptyPitcher(), ...pitcher },
    order: order ? { ...order, patience: patience() } : order,
    result: 'waiting',
    coins: 0,
    done: false,
  };
  if (!order || !day || !matches(pitcher, order)) return waiting;

  const coins = payFor(progress.price, order.cookie);
  let next = {
    ...progress,
    coins: progress.coins + coins,
    served: progress.served + 1,
  };
  const dayNext = {
    ...day,
    served: day.served + 1,
    index: day.index + 1,
    earned: day.earned + coins,
    fairServes: day.fairServes + (progress.price === 'fair' ? 1 : 0),
  };
  const done = dayNext.served >= day.total;
  let orderNext = null;
  let pitcherNext = emptyPitcher();
  if (!done) {
    orderNext = customerAt(next, dayNext, dayNext.index);
    if (next.upgrades.pitcher && matches(pitcher, orderNext)) pitcherNext = { ...pitcher };
  }
  next = mergeBadges(next);
  return {
    progress: next,
    day: dayNext,
    pitcher: pitcherNext,
    order: orderNext,
    result: 'served',
    coins,
    done,
  };
}

export function buy(progress, id) {
  const item = UPGRADES.find((upgrade) => upgrade.id === id);
  if (!item || !progress.upgrades) return { progress, result: 'waiting' };
  if (progress.upgrades[id]) return { progress, result: 'owned' };
  if (progress.coins < item.cost) return { progress, result: 'waiting' };
  const next = mergeBadges({
    ...progress,
    coins: progress.coins - item.cost,
    upgrades: { ...progress.upgrades, [id]: true },
  });
  return { progress: next, result: 'bought' };
}

export function finishDay(progress, day) {
  const fair = day && day.fairServes > 0 ? 1 : 0;
  const next = mergeBadges({
    ...progress,
    days: progress.days + 1,
    fairDays: progress.fairDays + fair,
  });
  return { progress: next, earned: day ? day.earned : 0 };
}

export function unseenBadges(progress) {
  const seen = new Set(progress.seen || []);
  return (progress.badges || []).filter((id) => !seen.has(id));
}
