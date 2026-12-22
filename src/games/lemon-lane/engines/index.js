import * as coin from './coin.js';
import * as mix from './mix.js';
import * as tally from './tally.js';
import * as sky from './sky.js';
import * as ledger from './ledger.js';

export const ENGINES = { coin, mix, tally, sky, ledger };
export const engineFor = (puzzle) => ENGINES[puzzle.kind];
