// The hint ladder (look here, a partial step, show me) and the quiet idle wiggle. No penalty anywhere.
import { engineFor } from './engines/index.js';
import { beamAngle } from './engines/coin.js';

export const MAX_RUNG = 3;

/** Where the eye should go for rung 1: a named target the view knows how to pulse. */
export function focusOf(puzzle, state) {
  const e = engineFor(puzzle);
  switch (puzzle.kind) {
    case 'coin': {
      const a = beamAngle(puzzle, state);
      return a === 0 ? 'dish' : a > 0 ? 'pan:right' : 'pan:left';
    }
    case 'mix': {
      const i = puzzle.data.jugs.findIndex((_, j) => !e.jugGood(puzzle, state, j));
      return `taste:${Math.max(0, i)}`;
    }
    case 'tally': {
      const row = e.buildRows(puzzle).find((id) => !e.rowExact(puzzle, state, id));
      return row ? `row:${row}` : 'btn:primary';
    }
    case 'sky':
      return 'clue';
    case 'ledger': {
      const i = puzzle.data.lines.findIndex((_, j) => !e.sealed(puzzle, state, j));
      return `line:${Math.max(0, i)}`;
    }
    default:
      return null;
  }
}

/**
 * Press of the Hint tile. `rung` is how many times it has been pressed for this puzzle, counting this one.
 * Returns the line to speak, the target to pulse and (from rung 2) the piece to glow, and from rung 3
 * a step to perform. `final` is true when performing the step would finish the puzzle, so the view
 * leaves that last act to her.
 */
export function askHint(puzzle, state, rung) {
  const r = Math.max(1, Math.min(MAX_RUNG, Math.floor(rung) || 1));
  const e = engineFor(puzzle);
  const step = e.nextStep(puzzle, state);
  const out = { rung: r, line: puzzle.hints[r - 1], highlight: focusOf(puzzle, state), step: null, glow: null, perform: false, final: false };
  if (r >= 2) out.glow = step;
  if (r >= 3) {
    out.perform = true;
    out.step = step;
  }
  return out;
}

/**
 * Idle schedule: the first wiggle after 25 s with no pointer input, then at most every 40 s, three times at most.
 * Call `touch()` on any pointer input and `due()` on a timer tick; `due()` returns true once when it is time.
 */
export function createIdle({ now = () => performance.now() } = {}) {
  let last = now();
  let wiggles = 0;
  let nextAt = 25000;
  return {
    touch() {
      last = now();
      nextAt = 25000;
    },
    due() {
      if (wiggles >= 3) return false;
      if (now() - last < nextAt) return false;
      wiggles += 1;
      last = now();
      nextAt = 40000;
      return true;
    },
    reset() {
      last = now();
      wiggles = 0;
      nextAt = 25000;
    },
    get wiggles() {
      return wiggles;
    },
  };
}
