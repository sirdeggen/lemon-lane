// Icons for the painted tile buttons: 48 by 48, cobalt line (3.4) and lemon fill, painted slightly off like a glaze.
import { P } from './palette.js';

const C = P.cobalt;
const D = P.cobaltDeep;
const Y = P.lemon;
const S = `fill="none" stroke="${C}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"`;
const SW = (w) => S.replace('stroke-width="3.4"', `stroke-width="${w}"`);
const lemonShape = (cx, cy, r = 7) => `<ellipse cx="${cx}" cy="${cy}" rx="${r * 1.3}" ry="${r}" fill="${Y}" stroke="${D}" stroke-width="2"/><path d="M${cx + r * 1.2} ${cy - 2}l${r * 0.5} -${r * 0.3}" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>`;

const ICONS = {
  home: `<path d="M8 24L24 9L40 24" ${S}/><path d="M13 22V39H35V22" fill="${P.tile}" stroke="${C}" stroke-width="3.4" stroke-linejoin="round"/><path d="M20 39V28H28V39" fill="${Y}" stroke="${C}" stroke-width="3" stroke-linejoin="round"/>`,
  lane: `<path d="M6 25L24 9L42 25" ${S}/><path d="M11 23V40H37V23" fill="${P.tile}" stroke="${C}" stroke-width="3.4" stroke-linejoin="round"/><ellipse cx="24" cy="32" rx="9" ry="6.5" fill="${Y}" stroke="${D}" stroke-width="2"/><path d="M31 29l4 -3" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  sound: `<path d="M8 19H15L24 11V37L15 29H8Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M30 18Q35 24 30 30M34 13Q43 24 34 35" ${S}/>`,
  soundOff: `<path d="M8 19H15L24 11V37L15 29H8Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M31 18L42 30M42 18L31 30" ${S}/>`,
  voice: `<path d="M9 12H39V30H26L17 38V30H9Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M16 19H32M16 24H27" ${S}/>`,
  voiceOff: `<path d="M9 12H39V30H26L17 38V30H9Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M17 17L31 27M31 17L17 27" ${S}/>`,
  hint: `<path d="M24 7Q36 7 36 22V30H12V22Q12 7 24 7Z" fill="${P.lemonDeep}" stroke="${D}" stroke-width="3" stroke-linejoin="round"/><path d="M8 32H40" ${S}/><circle cx="24" cy="38" r="3.4" fill="${D}"/><ellipse cx="24" cy="20" rx="6" ry="4.4" fill="${Y}" stroke="${D}" stroke-width="1.8"/>`,
  undo: `<path d="M14 17H29Q39 17 39 27Q39 37 29 37H17" ${S}/><path d="M20 10L12 17L20 24" ${S}/>`,
  tipout: `<path d="M12 12H30L34 24H16Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M30 26L36 37M25 27L28 38M34 25L40 33" ${SW(2.6)}/>`,
  speaker: `<path d="M8 19H15L24 11V37L15 29H8Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M30 18Q35 24 30 30M34 13Q43 24 34 35" ${S}/>`,
  skip: `<path d="M12 12L28 24L12 36Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M34 12V36" ${S}/>`,
  back: `<path d="M30 11L16 24L30 37" ${S}/><path d="M18 24H40" ${S}/>`,
  next: `<path d="M12 24H35M26 13L37 24L26 35" ${S}/>`,
  stay: `<ellipse cx="24" cy="24" rx="15" ry="10" fill="${P.tile}" stroke="${C}" stroke-width="3.2"/><circle cx="24" cy="24" r="6" fill="${Y}" stroke="${D}" stroke-width="2.4"/><circle cx="24" cy="24" r="2.4" fill="${D}"/>`,
  free: `<path d="M10 38L36 12L40 16L14 42Z" fill="${Y}" stroke="${C}" stroke-width="3" stroke-linejoin="round"/><path d="M36 12L40 8L44 12L40 16" fill="${P.boug}" stroke="${C}" stroke-width="2.6" stroke-linejoin="round"/><path d="M10 38L8 44L14 42" fill="${D}"/>`,
  begin: `<path d="M16 9L38 24L16 39Z" fill="${Y}" stroke="${C}" stroke-width="3.4" stroke-linejoin="round"/>`,
  again: `<path d="M38 22A14 14 0 1 0 34 33" ${S}/><path d="M39 11V23H27" ${S}/>`,
  grownups: `<path d="M8 22L24 9L40 22" ${S}/><path d="M13 20V39H35V20" fill="${P.tile}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M24 35C16 30 17 24 21 24Q24 24 24 27Q24 24 27 24C31 24 32 30 24 35Z" fill="${P.boug}" stroke="${P.bougDeep}" stroke-width="1.6"/>`,
  check: `<path d="M10 25L20 35L38 13" ${SW(4.4)}/>`,
  ok: `<circle cx="24" cy="24" r="15" fill="${Y}" stroke="${C}" stroke-width="3.2"/><path d="M16 25L22 31L33 17" ${S}/>`,
  book: `<path d="M24 13Q15 8 6 10V37Q15 35 24 40Q33 35 42 37V10Q33 8 24 13Z" fill="${P.tile}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M24 13V40" ${S}/><path d="M11 18Q16 17 20 19M11 24Q16 23 20 25" ${SW(2.4)}/><path d="M28 19Q32 17 37 18" ${SW(2.4)}/><circle cx="33" cy="26" r="3" fill="${Y}"/>`,
  look: `<circle cx="22" cy="22" r="12" fill="${P.tile}" stroke="${C}" stroke-width="3.4"/><path d="M31 31L40 40" ${SW(4)}/><path d="M16 22Q22 15 28 22" ${SW(2.6)}/>`,
  brush: `<path d="M34 8L42 16L24 34L16 26Z" fill="${Y}" stroke="${C}" stroke-width="3" stroke-linejoin="round"/><path d="M16 26Q8 28 8 40Q20 40 24 34Z" fill="${P.boug}" stroke="${C}" stroke-width="3" stroke-linejoin="round"/>`,
  fill: `<path d="M10 26L22 10L38 26L26 38Z" fill="${Y}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M40 30Q44 36 40 40Q36 36 40 30Z" fill="${P.sea}" stroke="${C}" stroke-width="2.4"/>`,
  rub: `<path d="M14 36L8 30L26 12L40 26L30 36Z" fill="${P.bougLight}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M14 36H40" ${S}/>`,
  clear: `<path d="M13 14H35L32 40H16Z" fill="${P.tile}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M10 14H38M19 14V9H29V14" ${S}/><path d="M20 21V33M28 21V33" ${SW(2.6)}/>`,
  ways: `<rect x="8" y="8" width="32" height="32" rx="3" fill="${P.tile}" stroke="${C}" stroke-width="3.2"/><path d="M24 8V40M8 24H40" ${SW(2.4)}/><rect x="8" y="8" width="16" height="16" fill="${Y}" stroke="${C}" stroke-width="2.4"/><rect x="24" y="24" width="16" height="16" fill="${Y}" stroke="${C}" stroke-width="2.4" opacity="0.6"/>`,
  save: `<path d="M9 9H35L40 14V40H9Z" fill="${P.tile}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M15 9V19H31V9" fill="${Y}" stroke="${C}" stroke-width="2.6"/><circle cx="24" cy="30" r="5" fill="${Y}" stroke="${C}" stroke-width="2.6"/>`,
  lay: `<path d="M8 32L24 22L40 32L24 42Z" fill="${Y}" stroke="${C}" stroke-width="3" stroke-linejoin="round"/><path d="M24 6V24M17 17L24 24L31 17" ${S}/>`,
  close: `<path d="M12 12L36 36M36 12L12 36" ${SW(4)}/>`,
  time: `<circle cx="24" cy="24" r="15" fill="${P.tile}" stroke="${C}" stroke-width="3.2"/><circle cx="17" cy="24" r="6" fill="${Y}" stroke="${D}" stroke-width="2"/><path d="M33 17A8 8 0 1 0 33 31A6 6 0 1 1 33 17Z" fill="${C}"/>`,
  more: `<path d="M24 10V38M10 24H38" ${SW(4.4)}/>`,
  fewer: `<path d="M10 24H38" ${SW(4.4)}/>`,
  lemon: lemonShape(24, 24, 11),
  scale: `<path d="M24 10V38M14 38H34" ${S}/><path d="M9 16H39" ${S}/><path d="M9 16L5 28H17Z M39 16L31 28H43Z" fill="${Y}" stroke="${C}" stroke-width="2.6" stroke-linejoin="round"/>`,
  jug: `<path d="M14 8H32L35 40H11Z" fill="#BFEFE8" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M13 22H34L35 40H11Z" fill="${Y}"/><path d="M32 14Q42 14 42 24Q42 32 34 32" ${SW(3)}/>`,
  taste: `<path d="M12 12H36L32 38H16Z" fill="${P.tile}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M14 22H34L32 38H16Z" fill="${Y}"/>`,
  star: `<path d="M24 6L29 18L42 19L32 28L35 41L24 34L13 41L16 28L6 19L19 18Z" fill="${Y}" stroke="${C}" stroke-width="3" stroke-linejoin="round"/>`,
  sun: `<circle cx="24" cy="24" r="9" fill="${Y}" stroke="${C}" stroke-width="3"/><path d="M24 6V11M24 37V42M6 24H11M37 24H42M11 11L15 15M33 33L37 37M11 37L15 33M33 15L37 11" ${SW(3)}/>`,
  cloud: `<path d="M13 35Q5 35 6 28Q7 22 14 23Q15 14 25 14Q34 14 35 22Q43 22 42 29Q41 35 34 35Z" fill="${P.tile}" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/>`,
  rain: `<path d="M13 28Q5 28 6 21Q7 15 14 16Q15 8 25 8Q34 8 35 15Q43 15 42 22Q41 28 34 28Z" fill="#BFC8E4" stroke="${C}" stroke-width="3.2" stroke-linejoin="round"/><path d="M15 33L12 41M25 33L22 41M35 33L32 41" ${SW(3)}/>`,
  jugtoken: `<path d="M12 8H30L33 36H9Z" fill="#BFEFE8" stroke="${C}" stroke-width="3" stroke-linejoin="round"/><path d="M11 20H32L33 36H9Z" fill="${Y}"/><path d="M30 14Q40 14 40 23Q40 30 32 30" ${SW(2.6)}/>`,
  cabinet: `<rect x="10" y="8" width="28" height="32" rx="3" fill="${P.tile}" stroke="${C}" stroke-width="3.2"/><path d="M10 16H38" ${SW(2.4)}/><path d="M19 24H29V27H19Z" fill="${D}"/>`,
  menu: `<path d="M10 14H38M10 24H38M10 34H38" ${S}/>`,
};

export function icon(name, size = 40) {
  const body = ICONS[name] || '';
  return `<svg class="ico" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const ICON_NAMES = Object.keys(ICONS);

/** The picture used for the hub tile and the favicon: awning over a tiled counter, two lemons, a leaf, a blue door and bougainvillea. */
export function hubIcon() {
  return `<svg viewBox="0 0 160 150" aria-hidden="true">
<rect x="0" y="0" width="160" height="150" rx="14" fill="${P.sea}"/>
<rect x="0" y="0" width="160" height="70" fill="#8FD3F2"/>
<circle cx="132" cy="22" r="12" fill="${P.lemonLight}"/>
<rect x="14" y="52" width="58" height="76" fill="${P.lime}"/>
<path d="M30 128V88Q30 74 43 74Q56 74 56 88V128Z" fill="${P.cobalt}"/>
<circle cx="64" cy="64" r="9" fill="${P.boug}"/><circle cx="52" cy="58" r="8" fill="${P.bougLight}"/><circle cx="22" cy="62" r="8" fill="${P.boug}"/><circle cx="30" cy="54" r="7" fill="${P.leaf}"/>
<path d="M52 36H148L154 56H46Z" fill="${P.tile}"/>
<path d="M52 36H68L64 56H46Z M84 36H100L98 56H80Z M116 36H132L132 56H114Z" fill="${P.cobalt}"/>
<path d="M46 56q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0q6 10 12 0Z" fill="${P.cobalt}"/>
<rect x="38" y="92" width="116" height="48" fill="${P.tile}"/>
<rect x="38" y="92" width="116" height="9" fill="${P.cobalt}"/>
<path d="M50 112l8 -8l8 8l-8 8z M82 112l8 -8l8 8l-8 8z M114 112l8 -8l8 8l-8 8z" fill="${P.cobalt}"/>
<ellipse cx="82" cy="86" rx="13" ry="9" fill="${P.lemon}"/><ellipse cx="108" cy="87" rx="12" ry="8.5" fill="${P.lemon}"/>
<path d="M94 78q10 -10 18 -2q-8 8 -18 2z" fill="${P.leaf}"/>
</svg>`;
}
