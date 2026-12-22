import * as coin from './coin.js';
import * as mix from './mix.js';
import * as tally from './tally.js';
import * as sky from './sky.js';
import * as ledger from './ledger.js';

export const ENGINES = { coin, mix, tally, sky, ledger };
export const engineFor = (puzzle) => ENGINES[puzzle.kind];

/** Perform one `nextStep` step on a state, the way the view does. A press leaves the state alone. */
export function applyStep(puzzle, st, step) {
  const e = engineFor(puzzle);
  switch (step?.do) {
    case 'place': return e.place(puzzle, st, step.coin);
    case 'take': return e.take(puzzle, st, step.coin);
    case 'break': return e.breakCoin(puzzle, st, step.coin, step.into);
    case 'unbreak': return e.unbreak(puzzle, st);
    case 'add': return e.add(puzzle, st, step.jug, step.what);
    case 'remove': return e.remove(puzzle, st, step.jug, step.what);
    case 'token': return e.place(puzzle, st, step.row, step.kind);
    case 'untoken': return e.take(puzzle, st, step.row, step.index ?? null);
    case 'answer': return e.answer(puzzle, st, step.row);
    case 'pick': return e.pick(puzzle, st, step.weather);
    case 'jugs': return e.setJugs(puzzle, st, step.n);
    case 'stamp': return e.stamp(puzzle, st, step.line, step.choice).state;
    case 'coin': return e.edit(puzzle, st, step.line, step.coin, step.delta);
    default: return st;
  }
}

/** The remaining steps from `st` to a state where only her own final act is left (at most `cap` steps). */
export function planFrom(puzzle, st, cap = 60) {
  const e = engineFor(puzzle);
  const steps = [];
  let s = st;
  for (let i = 0; i < cap; i += 1) {
    const step = e.nextStep(puzzle, s);
    steps.push(step);
    if (step.do === 'press') {
      if (puzzle.kind === 'sky' && !e.solved(puzzle, s)) {
        s = e.press(puzzle, s);
        continue;
      }
      break;
    }
    s = applyStep(puzzle, s, step);
  }
  return steps;
}
