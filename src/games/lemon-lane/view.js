import { CAST } from '../../cast.js';
import { VOICE_CREDIT } from '../../sound.js';
import {
  HOME,
  PIN,
  SHOP,
  SPEAKER,
  backdrop,
  badgeSvg,
  coinSvg,
  cupSvg,
  gateArt,
  ingredientSvg,
  ownedMark,
  personSvg,
  pitcherFace,
  sunButtonSvg,
  upgradeSvg,
  weatherSvg,
} from './art.js';
import { BADGES, PAY, UPGRADES, matches, recipeSlots, slotFilled, stillNeeded, unseenBadges } from './logic.js';
import { LINES } from './lines.js';

function coinFaces(count) {
  return Array.from({ length: count }, () => `<span class="ll-coin">${coinSvg()}</span>`).join('');
}

function jar(amount) {
  const shown = Math.min(amount, 5);
  const discs = Array.from({ length: shown }, () => '<i class="ll-disc"></i>').join('');
  return `
    <div class="ll-jar" aria-label="${amount} coins">
      <span class="ll-jar-body">
        <span class="ll-jar-lid"></span>
        <span class="ll-jar-glass">
          <span class="ll-jar-coins">${discs}</span>
        </span>
      </span>
      <span class="ll-jar-count">${amount}</span>
    </div>
  `;
}

const CHECK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 L10 17 L19 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function recipeCard(order, pitcher) {
  if (!order) return '';
  const slots = recipeSlots(order).map((slot, index) => {
    const icon = slot.kind === 'cup'
      ? cupSvg(slot.size, 0, `ll-recipe-cup-${slot.size}`)
      : ingredientSvg(slot.kind, `${slot.kind}-${index}`);
    const on = slotFilled(pitcher, slot) ? ' is-in' : '';
    const cup = slot.kind === 'cup' ? ' is-cup' : '';
    return `<span class="ll-slot${on}${cup}">${icon}</span>`;
  });
  return `<div class="ll-recipe" aria-hidden="true">${slots.join('')}</div>`;
}

const ING_NAME = { lemon: 'Lemon', sugar: 'Sugar', water: 'Water', ice: 'Ice', cookie: 'Cookie' };

function ingredients(progress, order, pitcher) {
  const items = ['lemon', 'sugar', 'water', 'ice'];
  if (progress.upgrades.cookies && order?.cookie) items.push('cookie');
  const need = stillNeeded(pitcher, order);
  return items.map((id) => {
    const left = need[id] || 0;
    const done = order && left === 0;
    const badge = !order ? '' : done
      ? `<span class="ll-need is-done">${CHECK}</span>`
      : `<span class="ll-need">${left}</span>`;
    const said = !order ? ING_NAME[id] : done ? `${ING_NAME[id]}, all in` : `${ING_NAME[id]}, ${left} more`;
    return `
      <button class="ll-ing${done ? ' is-done' : ''}" type="button" data-id="${id}" aria-label="${said}">
        <span class="ll-ing-art">${ingredientSvg(id, `tray-${id}`)}</span>
        <span class="ll-ing-name">${ING_NAME[id]}</span>
        ${badge}
      </button>
    `;
  }).join('');
}

function prices(price) {
  const choices = [
    ['cheap', PAY.cheap, 'Cheap', 'Cheap price'],
    ['fair', PAY.fair, 'Fair', 'Fair price'],
    ['fancy', PAY.fancy, 'Fancy', 'Fancy price'],
  ];
  const buttons = choices.map(([id, count, name, label]) => `
    <button class="ll-price${price === id ? ' is-on' : ''}" type="button" data-price="${id}" aria-label="${label}, ${count} coins" aria-pressed="${price === id}">
      <span class="ll-coins">${coinFaces(count)}</span>
      <span class="ll-price-name">${name}</span>
    </button>
  `).join('');
  return `<span class="ll-group-name" aria-hidden="true">Price</span>${buttons}`;
}

function pips(day) {
  if (!day) return '';
  const dots = Array.from({ length: day.total }, (_, index) => (
    `<i class="${index < day.served ? 'is-on' : ''}"></i>`
  ));
  return `<div class="ll-pips" aria-hidden="true">${dots.join('')}</div>`;
}

function fillOf(pitcher, order) {
  if (!order) return 0;
  const slots = recipeSlots(order).filter((slot) => slot.kind !== 'cup');
  if (!slots.length) return 0;
  const have = slots.filter((slot) => slotFilled(pitcher, slot)).length;
  return have / slots.length;
}

function stand(state) {
  const { progress, day, order, pitcher } = state;
  const ready = matches(pitcher, order);
  const started = ['lemon', 'sugar', 'water', 'ice', 'cookie'].some((id) => pitcher?.[id]);
  const tag = ready
    ? '<span class="ll-tag is-serve">Serve</span>'
    : started ? '<span class="ll-tag">Empty</span>' : '';
  const name = CAST[order?.id]?.name || 'Neighbor';
  const along = day && day.total ? day.served / day.total : 0;
  const mia = progress.upgrades.mia
    ? `<span class="ll-mia">${personSvg('mia')}</span>`
    : '';
  const size = order?.size || 'small';
  return `
    <div class="ll-stand">
      <div class="ll-scene">
        ${backdrop({
          weather: day?.weather || 'sun',
          along,
          sign: progress.upgrades.sign,
          umbrella: progress.upgrades.umbrella,
        })}
        ${recipeCard(order, pitcher)}
        <button class="ll-customer${ready ? ' is-ready' : ''}" type="button" data-customer="${order?.id || ''}" aria-label="Serve ${name}">
          ${order ? personSvg(order.id) : ''}
        </button>
        <div class="ll-serve-cup" data-size="${size}" aria-hidden="true">${cupSvg(size, 0, 'll-serve-cup-art')}</div>
        <div class="ll-crew" aria-hidden="true">
          ${mia}
          <span class="ll-audrey">${personSvg('audrey')}</span>
        </div>
        <button class="ll-pitcher${ready ? ' is-ready' : ''}" type="button" aria-label="${ready ? 'Serve the cup' : started ? 'Empty the pitcher' : 'Pitcher'}">
          ${pitcherFace(fillOf(pitcher, order))}
          ${tag}
        </button>
        ${pips(day)}
      </div>
      <div class="ll-tray">${ingredients(progress, order, pitcher)}</div>
      <div class="ll-prices">${prices(progress.price)}</div>
    </div>
  `;
}

const UPGRADE_NAME = {
  sign: 'Sign',
  pitcher: 'Pitcher',
  cookies: 'Cookies',
  umbrella: 'Umbrella',
  mia: 'Mia',
};

function costPips(cost, have) {
  return Array.from({ length: cost }, (_, index) => (
    `<i class="ll-coin-pip${index < have ? ' is-have' : ''}"></i>`
  )).join('');
}

function shop(progress) {
  const cards = UPGRADES.map((item) => {
    const owned = progress.upgrades[item.id];
    const can = !owned && progress.coins >= item.cost;
    const name = UPGRADE_NAME[item.id];
    const said = owned ? `${name}, yours` : `${name}, ${item.cost} coins${can ? '' : ', not yet'}`;
    const state = owned ? ' is-owned' : can ? ' is-can' : ' is-wait';
    const pips = owned ? '' : `<span class="ll-cost-pips">${costPips(item.cost, progress.coins)}</span>`;
    return `
      <button class="ll-buy${state}" type="button" data-upgrade="${item.id}" aria-label="${said}" aria-pressed="${owned}">
        <span class="ll-buy-art">${upgradeSvg(item.id)}</span>
        <span class="ll-buy-name">${name}</span>
        ${pips}
        <span class="ll-cost">${owned ? `${ownedMark()}<b>Yours</b>` : `${coinSvg()}<b>${item.cost}</b>`}</span>
      </button>
    `;
  });
  return `<div class="ll-market">${cards.join('')}</div>`;
}

function shelf(progress) {
  const pins = BADGES.map((badge) => {
    const earned = progress.badges.includes(badge.id);
    return `
      <div class="ll-pin${earned ? ' is-on' : ''}" aria-label="${badge.name}">
        ${badgeSvg(badge.id, earned)}
        <span>${badge.name}</span>
      </div>
    `;
  });
  return `
    <div class="ll-shelf-wrap">
      <div class="ll-shelf">${pins.join('')}</div>
      <p class="ll-credit">${VOICE_CREDIT}</p>
    </div>
  `;
}

function dusk(state) {
  const pins = unseenBadges(state.progress);
  const fresh = pins.map((id) => {
    const badge = BADGES.find((item) => item.id === id);
    return `<div class="ll-pin is-on" aria-label="${badge.name}">${badgeSvg(id, true)}<span>${badge.name}</span></div>`;
  }).join('');
  const earned = state.day?.earned || 0;
  return `
    <div class="ll-dusk">
      <div class="ll-dusk-card">
        ${jar(state.progress.coins)}
        <p class="ll-earned" aria-label="${earned} coins today"><b class="ll-earned-count">${earned}</b>${coinFaces(Math.min(16, earned))}</p>
        <div class="ll-new">${fresh}</div>
        <button class="ll-next" type="button" aria-label="Next morning">${sunButtonSvg()}<span>Next morning</span></button>
      </div>
    </div>
  `;
}

function gate() {
  return `
    <div class="ll-gate">
      <button class="ll-play" type="button" aria-label="Tap to play">
        ${gateArt()}
        <span class="ll-gate-audrey">${personSvg('audrey')}</span>
      </button>
    </div>
  `;
}

function body(state) {
  if (state.view === 'shop') return shop(state.progress);
  if (state.view === 'badges') return shelf(state.progress);
  if (state.view === 'dusk') return dusk(state);
  if (state.view === 'stand') return stand(state);
  return gate();
}

export function markup(state) {
  const playing = state.view !== 'gate';
  const weather = state.day?.weather;
  return `
    <section class="screen ll" data-game="lemon-lane" data-view="${state.view}" data-weather="${state.day?.weather || ''}" aria-label="Lemon Lane">
      <header class="ll-bar">
        <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
        ${jar(state.progress.coins)}
        ${playing && weather ? `<div class="ll-weather" aria-hidden="true">${weatherSvg(weather)}</div>` : ''}
        ${playing ? `<button class="ll-icon ll-shop" type="button" aria-label="Upgrades" aria-pressed="${state.view === 'shop'}">${SHOP}</button>` : ''}
        ${playing ? `<button class="ll-icon ll-badges" type="button" aria-label="Badges" aria-pressed="${state.view === 'badges'}">${PIN}</button>` : ''}
        <button class="ll-icon ll-speak" type="button" aria-label="Read aloud">${SPEAKER}</button>
      </header>
      <div class="ll-body">
        ${body(state)}
      </div>
      <p class="ll-line">${state.line || LINES.gate}</p>
    </section>
  `;
}
