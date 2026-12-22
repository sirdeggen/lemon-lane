import { meta } from './lemon-lane/meta.js';

export const games = [
  { ...meta, load: () => import('./lemon-lane/game.js') },
];
