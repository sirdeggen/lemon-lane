/** Tap sizes for an iPad, portrait and landscape, including the home-indicator inset. */

export const MIN_TAP = 80;
export const BAR = 84;
export const PAD_X = 28;
export const PAD_Y = 20;
export const GAP = 10;
/** The small "Price" heading over (landscape) or beside (portrait) the price buttons. */
export const GROUP = 40;

export const IPAD_VIEWS = [
  [1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }],
  [768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }],
  [1024, 768, { top: 24, right: 0, bottom: 21, left: 0 }],
  [768, 1024, { top: 47, right: 0, bottom: 34, left: 0 }],
  [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1133, 744, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1024, 1366, { top: 24, right: 0, bottom: 20, left: 0 }],
];

/**
 * The ingredient row and the three price buttons are the small controls.
 * Landscape stacks them beside the stand, so the short side of the iPad
 * has to hold five pictures. The open-stand tap is the large one.
 */
export function controlBox(width, height, insets = {}) {
  const landscape = width > height;
  const innerW = width - (insets.left || 0) - (insets.right || 0) - PAD_X;
  const innerH = height - (insets.top || 0) - (insets.bottom || 0) - PAD_Y - BAR - 8;
  const along = landscape ? innerH : innerW;
  const ingredient = (along - GAP * 4) / 5;
  const price = (along - GROUP - GAP * 3) / 3;
  const play = Math.min(innerW, innerH) * 0.46;
  return { ingredient, price, play, bar: BAR, landscape };
}
