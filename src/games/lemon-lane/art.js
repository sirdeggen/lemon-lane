// Wooden pictures for the stand. Grain, a soft shadow, and a highlight.
// People are the shared peg dolls, so Audrey matches the rest of the shelf.

import { PALETTE, portrait, woodDefs } from '../../kit/wood.js';

const P = PALETTE;

function piece(body, { w, h, id }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">${woodDefs(id)}${body}</svg>`;
}

/** Audrey and the neighbors, painted the same way as the rest of the shelf. */
export function personSvg(id) {
  return portrait(id, { id: `ll-doll-${id}` });
}

export function coinSvg(id = 'll-coin') {
  return piece(`
    <ellipse cx="32" cy="56" rx="18" ry="4.5" fill="${P.walnut}" opacity="0.16"/>
    <g filter="url(#${id}-shadow)">
      <circle cx="32" cy="30" r="20" fill="${P.ochre}"/>
      <circle cx="32" cy="30" r="20" fill="url(#${id}-grain)" opacity="0.45"/>
      <circle cx="32" cy="30" r="14.5" fill="none" stroke="${P.walnut}" stroke-opacity="0.45" stroke-width="1.4"/>
      <circle cx="32" cy="30" r="6.5" fill="${P.birch}"/>
      <ellipse cx="25" cy="23" rx="6" ry="3.2" fill="#ffffff" opacity="0.42"/>
    </g>`, { w: 64, h: 64, id });
}

function lemonBody(id) {
  return `
    <ellipse cx="46" cy="80" rx="24" ry="6" fill="${P.walnut}" opacity="0.16"/>
    <g filter="url(#${id}-shadow)">
      <ellipse cx="44" cy="46" rx="24" ry="19" fill="${P.ochre}" transform="rotate(-16 44 46)"/>
      <ellipse cx="44" cy="46" rx="24" ry="19" fill="url(#${id}-grain)" opacity="0.4" transform="rotate(-16 44 46)"/>
      <ellipse cx="44" cy="46" rx="15" ry="11" fill="none" stroke="${P.walnut}" stroke-opacity="0.28" stroke-width="1.3" transform="rotate(-16 44 46)"/>
      <path d="M30 44 Q44 38 56 48" fill="none" stroke="${P.walnut}" stroke-opacity="0.22" stroke-width="1.1" stroke-linecap="round"/>
      <ellipse cx="36" cy="38" rx="7" ry="3.6" fill="#ffffff" opacity="0.4" transform="rotate(-20 36 38)"/>
      <path d="M60 32 C66 20 74 18 76 24" fill="none" stroke="${P.sage}" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="74" cy="20" rx="9" ry="5" fill="${P.sage}" transform="rotate(-28 74 20)"/>
      <ellipse cx="76" cy="18" rx="3.2" ry="1.6" fill="#ffffff" opacity="0.4"/>
    </g>`;
}

function sugarBody(id) {
  return `
    <ellipse cx="46" cy="80" rx="26" ry="6" fill="${P.walnut}" opacity="0.15"/>
    <g filter="url(#${id}-shadow)">
      <rect x="18" y="40" width="28" height="26" rx="6" fill="${P.birch}"/>
      <rect x="18" y="40" width="28" height="26" rx="6" fill="url(#${id}-grain)"/>
      <rect x="22" y="44" width="12" height="5" rx="2.5" fill="#ffffff" opacity="0.4"/>
      <rect x="36" y="24" width="30" height="26" rx="6" fill="${P.paper}"/>
      <rect x="36" y="24" width="30" height="26" rx="6" fill="url(#${id}-grain)" opacity="0.85"/>
      <rect x="40" y="28" width="13" height="5" rx="2.5" fill="#ffffff" opacity="0.55"/>
    </g>`;
}

function waterBody(id) {
  return `
    <ellipse cx="46" cy="82" rx="16" ry="5" fill="${P.walnut}" opacity="0.14"/>
    <g filter="url(#${id}-shadow)">
      <path d="M46 14 C46 14 22 40 22 56 A24 24 0 0 0 70 56 C70 40 46 14 46 14Z" fill="${P.sky}"/>
      <path d="M46 22 C46 22 30 42 30 54 A16 16 0 0 0 54 50 C50 40 46 28 46 22Z" fill="#ffffff" opacity="0.28"/>
      <ellipse cx="38" cy="46" rx="6" ry="9" fill="#ffffff" opacity="0.35"/>
      <ellipse cx="46" cy="62" rx="14" ry="5" fill="${P.walnut}" opacity="0.12"/>
    </g>`;
}

function iceBody(id) {
  return `
    <ellipse cx="46" cy="80" rx="22" ry="5.5" fill="${P.walnut}" opacity="0.14"/>
    <g filter="url(#${id}-shadow)">
      <rect x="22" y="22" width="48" height="48" rx="12" fill="${P.paper}"/>
      <rect x="22" y="22" width="48" height="48" rx="12" fill="url(#${id}-grain)" opacity="0.35"/>
      <path d="M30 30 H58 L50 58 H26 Z" fill="${P.sky}" opacity="0.35"/>
      <path d="M34 28 H52" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round"/>
      <path d="M26 46 H40" stroke="${P.sky}" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
    </g>`;
}

function cookieBody(id) {
  return `
    <ellipse cx="46" cy="80" rx="24" ry="6" fill="${P.walnut}" opacity="0.16"/>
    <g filter="url(#${id}-shadow)">
      <circle cx="46" cy="44" r="24" fill="${P.oak}"/>
      <circle cx="46" cy="44" r="24" fill="url(#${id}-grain)" opacity="0.55"/>
      <circle cx="36" cy="38" r="3.2" fill="${P.walnut}" opacity="0.55"/>
      <circle cx="52" cy="42" r="2.6" fill="${P.clay}"/>
      <circle cx="44" cy="52" r="2.8" fill="${P.walnut}" opacity="0.4"/>
      <ellipse cx="38" cy="34" rx="7" ry="3.4" fill="#ffffff" opacity="0.28"/>
    </g>`;
}

export function ingredientSvg(id, key = id) {
  const fid = `ll-${String(key).replace(/[^a-zA-Z0-9_-]/g, '') || 'bit'}`;
  const body = id === 'lemon' ? lemonBody(fid)
    : id === 'sugar' ? sugarBody(fid)
      : id === 'water' ? waterBody(fid)
        : id === 'ice' ? iceBody(fid)
          : cookieBody(fid);
  return piece(body, { w: 92, h: 92, id: fid });
}

export function cupSvg(size = 'small', level = 0, id = 'll-cup') {
  const height = size === 'big' ? 70 : size === 'medium' ? 56 : 44;
  const top = 78 - height;
  const fill = Math.max(0, Math.min(1, Number(level) || 0));
  const liquidTop = 74 - Math.round(fill * (height - 14));
  const liquid = fill > 0.02
    ? `<path d="M30 ${liquidTop} H58 L56 74 H32 Z" fill="${P.ochre}"/>
       <ellipse cx="44" cy="${liquidTop}" rx="13" ry="3.2" fill="#ffffff" opacity="0.35"/>`
    : '';
  return piece(`
    <ellipse cx="44" cy="86" rx="22" ry="5" fill="${P.walnut}" opacity="0.16"/>
    <g filter="url(#${id}-shadow)">
      <path d="M28 ${top} H60 L56 76 H32 Z" fill="${P.birch}"/>
      <path d="M28 ${top} H60 L56 76 H32 Z" fill="url(#${id}-grain)" opacity="0.8"/>
      <path d="M32 ${top + 6} H56 L53 74 H35 Z" fill="${P.paper}"/>
      ${liquid}
      <path d="M34 ${top + 8} H42 L40 ${top + 20} H35 Z" fill="#ffffff" opacity="0.35"/>
      <path d="M60 ${top + 10} H70 Q76 ${top + 22} 64 ${top + 28} H58" fill="none" stroke="${P.oak}" stroke-width="4" stroke-linecap="round"/>
    </g>`, { w: 88, h: 96, id });
}

export function pitcherFace(fill = 0, id = 'll-pitch') {
  const level = Math.max(0, Math.min(1, Number(fill) || 0));
  const surface = 132 - Math.round(level * 74);
  const body = 'M78 44 C52 44 40 62 38 92 C36 124 46 158 70 164 H108 C132 158 146 124 144 92 C142 62 128 44 104 44 Z';
  const lemonade = level > 0.02 ? `
    <clipPath id="${id}-lip"><path d="${body}"/></clipPath>
    <g clip-path="url(#${id}-lip)">
      <rect x="30" y="${surface}" width="130" height="140" fill="${P.ochre}"/>
      <rect x="40" y="${surface}" width="28" height="140" fill="#ffffff" opacity="0.18"/>
      <ellipse cx="92" cy="${surface + 2}" rx="34" ry="7" fill="#ffffff" opacity="0.32"/>
      <circle cx="74" cy="${Math.min(156, surface + 18)}" r="2.4" fill="#ffffff" opacity="0.5"/>
      <circle cx="104" cy="${Math.min(158, surface + 30)}" r="1.7" fill="#ffffff" opacity="0.4"/>
    </g>` : '';
  return piece(`
    <ellipse cx="96" cy="176" rx="46" ry="8" fill="${P.walnut}" opacity="0.16"/>
    <g filter="url(#${id}-shadow)">
      <path d="M138 74 C176 66 180 148 136 152 C162 136 164 92 134 86 Z" fill="${P.oak}"/>
      <path d="M138 74 C176 66 180 148 136 152 C162 136 164 92 134 86 Z" fill="url(#${id}-grain)" opacity="0.45"/>
      <path d="M150 92 C164 98 164 128 148 134" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
      <path d="${body}" fill="${P.paper}"/>
      <path d="${body}" fill="url(#${id}-grain)" opacity="0.12"/>
      <path d="${body}" fill="none" stroke="${P.walnut}" stroke-width="3.5"/>
      <path d="M52 84 C18 90 10 114 32 126 C16 108 30 92 60 86 Z" fill="${P.birch}" stroke="${P.oak}" stroke-width="3" stroke-linejoin="round"/>
      ${lemonade}
      <path d="M58 78 C54 110 58 140 68 158" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="92" cy="46" rx="30" ry="10" fill="${P.birch}"/>
      <ellipse cx="92" cy="44" rx="22" ry="6" fill="${P.paper}"/>
      <ellipse cx="84" cy="42" rx="8" ry="2.4" fill="#ffffff" opacity="0.55"/>
    </g>`, { w: 188, h: 190, id });
}

export function weatherSvg(weather) {
  if (weather === 'rain') {
    return piece(`
      <ellipse cx="30" cy="28" rx="16" ry="10" fill="${P.paper}"/>
      <ellipse cx="46" cy="24" rx="14" ry="11" fill="${P.birch}"/>
      <ellipse cx="46" cy="24" rx="14" ry="11" fill="url(#ll-rain-grain)" opacity="0.5"/>
      <path d="M22 44 Q24 54 22 58 M34 46 Q36 56 34 60 M48 44 Q50 54 48 58" fill="none" stroke="${P.sky}" stroke-width="2.4" stroke-linecap="round"/>
    `, { w: 64, h: 64, id: 'll-rain' });
  }
  if (weather === 'cloud') {
    return piece(`
      <ellipse cx="26" cy="36" rx="16" ry="11" fill="${P.paper}"/>
      <ellipse cx="44" cy="32" rx="16" ry="13" fill="${P.birch}"/>
      <ellipse cx="44" cy="32" rx="16" ry="13" fill="url(#ll-cloud-grain)" opacity="0.45"/>
      <ellipse cx="36" cy="26" rx="6" ry="3" fill="#ffffff" opacity="0.45"/>
    `, { w: 64, h: 64, id: 'll-cloud' });
  }
  return piece(`
    <circle cx="32" cy="32" r="18" fill="${P.ochre}" opacity="0.28"/>
    <circle cx="32" cy="32" r="12" fill="${P.ochre}"/>
    <circle cx="32" cy="32" r="12" fill="url(#ll-sun-grain)" opacity="0.35"/>
    <ellipse cx="28" cy="28" rx="4" ry="2.4" fill="#ffffff" opacity="0.55"/>
  `, { w: 64, h: 64, id: 'll-sun' });
}

export function upgradeSvg(id) {
  if (id === 'sign') {
    return piece(`
      <ellipse cx="46" cy="84" rx="16" ry="4" fill="${P.walnut}" opacity="0.16"/>
      <g filter="url(#ll-up-sign-shadow)">
        <rect x="42" y="48" width="8" height="30" rx="3" fill="${P.oak}"/>
        <rect x="16" y="16" width="60" height="36" rx="8" fill="${P.ochre}"/>
        <rect x="16" y="16" width="60" height="36" rx="8" fill="url(#ll-up-sign-grain)"/>
        <circle cx="46" cy="34" r="10" fill="${P.paper}"/>
        <ellipse cx="42" cy="30" rx="3" ry="2" fill="#ffffff" opacity="0.6"/>
      </g>`, { w: 92, h: 92, id: 'll-up-sign' });
  }
  if (id === 'pitcher') return pitcherFace(0.7, 'll-up-pitch');
  if (id === 'cookies') {
    return piece(`
      <ellipse cx="46" cy="80" rx="30" ry="6" fill="${P.walnut}" opacity="0.15"/>
      <g filter="url(#ll-up-cookie-shadow)">
        <ellipse cx="46" cy="62" rx="28" ry="8" fill="${P.oak}"/>
        <circle cx="34" cy="48" r="16" fill="${P.ochre}"/>
        <circle cx="56" cy="42" r="16" fill="${P.clay}"/>
        <circle cx="28" cy="46" r="2.2" fill="${P.walnut}" opacity="0.45"/>
        <circle cx="40" cy="52" r="2" fill="${P.walnut}" opacity="0.4"/>
        <circle cx="52" cy="40" r="2.2" fill="${P.walnut}" opacity="0.45"/>
        <circle cx="62" cy="48" r="1.8" fill="${P.walnut}" opacity="0.4"/>
      </g>`, { w: 92, h: 92, id: 'll-up-cookie' });
  }
  if (id === 'umbrella') {
    return piece(`
      <ellipse cx="46" cy="84" rx="22" ry="5" fill="${P.walnut}" opacity="0.15"/>
      <g filter="url(#ll-up-brelly-shadow)">
        <path d="M12 48 Q46 8 80 48 Z" fill="${P.sage}"/>
        <path d="M12 48 Q46 16 46 48 Q46 16 80 48" fill="${P.birch}" opacity="0.35"/>
        <path d="M28 48 Q36 28 46 48 Q56 28 64 48" fill="${P.paper}" opacity="0.25"/>
        <rect x="43" y="48" width="6" height="28" rx="3" fill="${P.oak}"/>
        <circle cx="46" cy="18" r="4" fill="${P.ochre}"/>
      </g>`, { w: 92, h: 92, id: 'll-up-brelly' });
  }
  return personSvg('mia');
}

export function badgeSvg(id, earned) {
  const face = earned ? P.ochre : P.birch;
  const mark = id === 'fair-trader'
    ? `<circle cx="46" cy="40" r="8" fill="none" stroke="${P.walnut}" stroke-width="2"/>`
    : id === 'hard-worker'
      ? `<path d="M34 48 H58 L54 32 H38 Z" fill="${P.paper}"/>`
      : `<circle cx="46" cy="38" r="7" fill="${P.paper}"/>`;
  return piece(`
    <path d="M28 58 H40 L36 78 H32 Z" fill="${P.sage}"/>
    <path d="M52 58 H64 L60 78 H56 Z" fill="${P.clay}"/>
    <g filter="url(#ll-badge-${id}-shadow)">
      <circle cx="46" cy="40" r="24" fill="${P.oak}"/>
      <circle cx="46" cy="40" r="18" fill="${face}"/>
      <circle cx="46" cy="40" r="18" fill="url(#ll-badge-${id}-grain)" opacity="0.55"/>
      ${mark}
      <ellipse cx="38" cy="32" rx="6" ry="3" fill="#ffffff" opacity="0.35"/>
    </g>`, { w: 92, h: 92, id: `ll-badge-${id}` });
}

export function sunButtonSvg() {
  return piece(`
    <circle cx="46" cy="46" r="16" fill="${P.ochre}"/>
    <circle cx="46" cy="46" r="16" fill="url(#ll-morn-grain)" opacity="0.4"/>
    <ellipse cx="40" cy="40" rx="5" ry="3" fill="#ffffff" opacity="0.5"/>
    <path d="M46 18 V24 M46 68 V74 M18 46 H24 M68 46 H74 M26 26 L30 30 M62 62 L66 66 M26 66 L30 62 M62 30 L66 26" stroke="${P.walnut}" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round"/>
  `, { w: 92, h: 92, id: 'll-morn' });
}

export function ownedMark() {
  return piece(`
    <path d="M18 34 L30 46 L52 20" fill="none" stroke="${P.walnut}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  `, { w: 70, h: 64, id: 'll-owned' });
}

function skyStops(weather) {
  if (weather === 'rain') return [P.paper, P.sky, P.sage];
  if (weather === 'cloud') return [P.paper, P.birch, P.sage];
  return [P.paper, P.birch, P.sage];
}

/** The street. One picture, built once, not redrawn every frame. */
export function backdrop({ weather = 'sun', along = 0, sign = false, umbrella = false } = {}) {
  const [top, mid, ground] = skyStops(weather);
  const t = Math.max(0, Math.min(1, along));
  const sunX = Math.round(78 + t * 160);
  const sunY = Math.round(168 + t * 16);
  const sun = weather === 'sun' ? `
    <circle cx="${sunX}" cy="${sunY}" r="54" fill="${P.ochre}" opacity="0.22"/>
    <circle cx="${sunX}" cy="${sunY}" r="30" fill="${P.ochre}"/>
    <ellipse cx="${sunX - 10}" cy="${sunY - 10}" rx="10" ry="6" fill="#ffffff" opacity="0.4"/>
  ` : '';
  const clouds = weather === 'sun' ? '' : `
    <ellipse cx="180" cy="96" rx="70" ry="18" fill="${P.walnut}" opacity="0.08"/>
    <ellipse cx="150" cy="78" rx="54" ry="24" fill="${P.paper}"/>
    <ellipse cx="214" cy="70" rx="40" ry="22" fill="${P.birch}"/>
    <ellipse cx="190" cy="62" rx="16" ry="8" fill="#ffffff" opacity="0.4"/>
  `;
  const rain = weather === 'rain' ? `
    <g stroke="${P.paper}" stroke-width="3" stroke-linecap="round" opacity="0.85">
      <path d="M120 120 Q122 136 120 146 M156 128 Q158 144 156 154 M196 118 Q198 134 196 144"/>
      <path d="M250 124 Q252 140 250 150 M300 112 Q302 128 300 138"/>
    </g>
  ` : '';
  const board = sign ? P.ochre : P.birch;
  const shade = umbrella ? `
    <path d="M250 168 Q400 78 560 168 Z" fill="${P.sage}"/>
    <path d="M300 168 Q400 110 400 168 Q400 110 510 168" fill="${P.birch}" opacity="0.28"/>
    <rect x="394" y="168" width="12" height="86" rx="5" fill="${P.oak}"/>
    <circle cx="400" cy="92" r="7" fill="${P.ochre}"/>
  ` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    ${woodDefs('ll-yard')}
    <defs>
      <linearGradient id="ll-yard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${top}"/>
        <stop offset="0.55" stop-color="${mid}"/>
        <stop offset="1" stop-color="${ground}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="720" fill="url(#ll-yard-sky)"/>
    ${sun}
    ${clouds}
    ${rain}
    ${weather === 'sun' ? `
      <ellipse cx="640" cy="150" rx="46" ry="14" fill="${P.birch}" opacity="0.8"/>
      <ellipse cx="678" cy="142" rx="26" ry="12" fill="${P.paper}"/>
    ` : ''}
    <g transform="translate(24 72)">
    <ellipse cx="180" cy="318" rx="150" ry="36" fill="${P.sage}" opacity="0.55"/>
    <ellipse cx="620" cy="330" rx="170" ry="40" fill="${P.sage}" opacity="0.4"/>
    <g>
      <rect x="36" y="268" width="22" height="96" rx="8" fill="${P.oak}"/>
      <rect x="36" y="268" width="22" height="96" rx="8" fill="url(#ll-yard-grain)" opacity="0.7"/>
      <circle cx="48" cy="250" r="46" fill="${P.sage}"/>
      <circle cx="24" cy="262" r="28" fill="${P.sage}"/>
      <circle cx="74" cy="258" r="30" fill="${P.sage}"/>
      <circle cx="70" cy="268" r="18" fill="${P.walnut}" opacity="0.14"/>
      <circle cx="48" cy="228" r="26" fill="${P.sage}"/>
      <ellipse cx="36" cy="236" rx="14" ry="8" fill="#ffffff" opacity="0.18"/>
      <circle cx="30" cy="248" r="7" fill="${P.ochre}"/>
      <circle cx="62" cy="242" r="6" fill="${P.ochre}"/>
      <circle cx="48" cy="268" r="5.5" fill="${P.ochre}"/>
      <ellipse cx="28" cy="244" rx="2.4" ry="1.4" fill="#ffffff" opacity="0.5"/>
    </g>
    <g>
      <ellipse cx="700" cy="392" rx="70" ry="10" fill="${P.walnut}" opacity="0.12"/>
      <path d="M612 250 H760 L748 292 H624 Z" fill="${P.oak}"/>
      <path d="M628 258 H744 L736 286 H636 Z" fill="${P.birch}" opacity="0.35"/>
      <rect x="630" y="290" width="116" height="86" rx="4" fill="${P.birch}"/>
      <rect x="630" y="290" width="116" height="86" fill="url(#ll-yard-grain)" opacity="0.55"/>
      <rect x="652" y="308" width="28" height="24" rx="3" fill="${P.sky}"/>
      <path d="M666 308 V332 M652 320 H680" stroke="${P.walnut}" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="700" y="328" width="26" height="48" rx="3" fill="${P.clay}"/>
      <circle cx="718" cy="354" r="2.4" fill="${P.ochre}"/>
    </g>
    ${shade}
    <rect x="-40" y="352" width="880" height="360" fill="${P.sage}"/>
    <path d="M-40 430 C160 400 280 448 420 424 C560 400 680 450 840 418 V680 H-40 Z" fill="${P.oak}" opacity="0.9"/>
    <path d="M-40 456 C180 436 300 478 460 454 C600 434 700 476 840 452 V680 H-40 Z" fill="${P.birch}" opacity="0.28"/>
    <g>
      <ellipse cx="430" cy="392" rx="120" ry="10" fill="${P.walnut}" opacity="0.13"/>
      <rect x="300" y="300" width="16" height="78" rx="4" fill="${P.oak}"/>
      <rect x="548" y="300" width="16" height="78" rx="4" fill="${P.oak}"/>
      <rect x="286" y="286" width="292" height="26" rx="8" fill="${P.oak}"/>
      <rect x="286" y="286" width="292" height="26" rx="8" fill="url(#ll-yard-grain)"/>
      <rect x="300" y="290" width="90" height="6" rx="3" fill="#ffffff" opacity="0.28"/>
      <path d="M318 312 H548 V336 Q500 358 430 348 Q360 358 318 336 Z" fill="${P.sage}"/>
      <circle cx="340" cy="292" r="9" fill="${P.ochre}"/>
      <circle cx="508" cy="290" r="8" fill="${P.ochre}"/>
      <ellipse cx="336" cy="288" rx="3" ry="1.6" fill="#ffffff" opacity="0.45"/>
    </g>
    <g>
      <rect x="236" y="214" width="10" height="86" rx="4" fill="${P.oak}"/>
      <rect x="196" y="168" width="110" height="52" rx="10" fill="${board}"/>
      <rect x="196" y="168" width="110" height="52" rx="10" fill="url(#ll-yard-grain)" opacity="0.65"/>
      <circle cx="250" cy="194" r="14" fill="${P.ochre}"/>
      <ellipse cx="244" cy="188" rx="5" ry="3" fill="#ffffff" opacity="0.4"/>
    </g>
    <g stroke="${P.birch}" stroke-width="5" stroke-linecap="round" opacity="0.95">
      <path d="M118 368 V412 M146 368 V412 M174 368 V412 M202 368 V412 M106 388 H214"/>
      <path d="M118 368 V412 M146 368 V412 M174 368 V412 M202 368 V412 M106 404 H214" stroke="${P.oak}" stroke-width="3"/>
    </g>
    </g>
  </svg>`;
}

export function gateArt() {
  return backdrop({ weather: 'sun', along: 0.18, sign: true });
}

export const HOME = piece(`
  <path d="M14 30 L32 14 L50 30 V50 H18 V32" fill="${P.birch}"/>
  <path d="M14 30 L32 14 L50 30" fill="none" stroke="${P.walnut}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M22 32 V48 H42 V32" fill="${P.paper}"/>
  <rect x="29" y="36" width="8" height="12" rx="1.5" fill="${P.clay}"/>
`, { w: 64, h: 64, id: 'll-home' });

export const SPEAKER = piece(`
  <path d="M10 26 H20 L36 14 V50 L20 38 H10 Z" fill="${P.oak}"/>
  <path d="M16 28 H22 L32 20 V44 L22 36 H16 Z" fill="${P.birch}"/>
  <path d="M42 22 Q52 32 42 42" fill="none" stroke="${P.walnut}" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M48 16 Q64 32 48 48" fill="none" stroke="${P.oak}" stroke-width="3" stroke-linecap="round"/>
`, { w: 64, h: 64, id: 'll-spk' });

export const SHOP = piece(`
  <path d="M8 28 H56 L50 16 H14 Z" fill="${P.oak}"/>
  <path d="M8 28 H56 L50 16 H14 Z" fill="url(#ll-shop-grain)" opacity="0.7"/>
  <rect x="14" y="28" width="36" height="24" rx="3" fill="${P.birch}"/>
  <rect x="26" y="34" width="12" height="18" rx="2" fill="${P.clay}"/>
  <circle cx="32" cy="22" r="3.5" fill="${P.ochre}"/>
`, { w: 64, h: 64, id: 'll-shop' });

export const PIN = piece(`
  <path d="M22 16 L32 28 L42 16" fill="${P.clay}"/>
  <circle cx="32" cy="34" r="14" fill="${P.ochre}"/>
  <circle cx="32" cy="34" r="14" fill="url(#ll-pin-grain)" opacity="0.45"/>
  <circle cx="32" cy="34" r="6" fill="${P.paper}"/>
  <ellipse cx="28" cy="30" rx="3" ry="1.6" fill="#ffffff" opacity="0.55"/>
`, { w: 64, h: 64, id: 'll-pin' });
