// The gouache filters (design 6.3). The spike's observed values: displacement 6, pigment speck 0.5 / -0.2.
// ids are suffixed so two layers in one page never collide.
export const edgeFilter = (id, seed = 4, scale = 6, speck = true) => `
<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed}" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>
  ${speck ? `<feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="${seed + 5}" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 0 0.35  0 0 0 0.36 -0.15" result="speck"/>
  <feComposite in="speck" in2="d" operator="in" result="speck2"/>
  <feMerge><feMergeNode in="d"/><feMergeNode in="speck2"/></feMerge>` : '<feMerge><feMergeNode in="d"/></feMerge>'}
</filter>`;

/** Horizontal dry-brush streaks: paints the source only where bristle noise is high. */
export const dryFilter = (id, seed = 2, freq = '0.004 0.5') => `
<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}" result="t"/>
  <feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -4 2.3" result="m"/>
  <feComposite in="SourceGraphic" in2="m" operator="in"/>
</filter>`;

/** Vertical-ish drag marks, for limewash walls. */
export const dragFilter = (id, seed = 3) => dryFilter(id, seed, '0.5 0.006');

/** The layer wrapper: defs plus the edge filter around the whole body. */
export function svgDoc(W, H, body, { id = 'a', seed = 4, scale = 1, edge = 6, defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" viewBox="0 0 ${W} ${H}">
<defs>${edgeFilter(`edge${id}`, seed, edge)}${dryFilter(`dry${id}`, seed + 1)}${dragFilter(`drag${id}`, seed + 2)}${defs}</defs>
<g filter="url(#edge${id})">${body}</g></svg>`;
}
