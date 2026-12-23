// What comes next in the story. Pure rules: no DOM, so the order of chapters, beats and rests is testable.
import { CHAPTERS, PUZZLES, puzzleById, chapterOf } from './puzzles.js';

/** The plate lines for a chapter, in order. Some lines carry a button (the mend of the stray coin). */
export function plateFor(chapterId, save) {
  const c = save.choices;
  switch (chapterId) {
    case 'c1': return [...(save.legacy && !save.legacy.shown ? ['legacy.welcome'] : []), 'c1.1', 'c1.2', 'c1.3', 'c1.4', 'c1.5', 'c1.6', 'c1.7'].map((id) => ({ id }));
    case 'c2': return ['c2.1', 'c2.2', 'c2.3', 'c2.4', 'c2.5'].map((id) => ({ id }));
    case 'c3': return ['c3.1', 'c3.2', 'c3.3', 'c3.4'].map((id) => ({ id }));
    case 'c4': {
      const lines = [{ id: 'c4.1' }];
      if (c.coin === 'jar' && !c.coinMended) lines.push({ id: 'c4.m1', button: 'c4.m.btn', mend: 'coin' });
      lines.push({ id: 'c4.2' }, { id: 'c4.3' }, { id: 'c4.4' });
      return lines;
    }
    case 'c5': return ['c5.1', 'c5.2', 'c5.3'].map((id) => ({ id }));
    case 'c5b': return ['c5.4', 'c5.5'].map((id) => ({ id }));
    case 'end': {
      const lines = [{ id: 'end.1' }, { id: 'end.2' }];
      if (!c.fiddlerPoured) lines.push({ id: 'end.t1', button: 'end.t.btn', mend: 'fiddler' });
      if (c.coin === 'jar' && !c.coinMended) lines.push({ id: 'end.c1', button: 'c4.m.btn', mend: 'coin' });
      lines.push({ id: 'end.3' }, { id: 'end.4' }, { id: 'end.5' }, { id: 'end.6' });
      return lines;
    }
    default: return [];
  }
}

/** After solving a puzzle, where the story goes. */
export function afterPuzzle(save, puzzleId) {
  const p = puzzleById(puzzleId);
  const ch = chapterOf(puzzleId);
  const i = ch.puzzles.indexOf(puzzleId);
  if (puzzleId === 'p07') return { to: 'beat', beat: 'fiddler', then: { to: 'rest', chapter: 'c2' } };
  if (puzzleId === 'p11') return { to: 'beat', beat: 'coin', then: { to: 'rest', chapter: 'c3' } };
  if (puzzleId === 'p13') return { to: 'beat', beat: 'price', then: { to: 'puzzle', id: 'p14' } };
  if (puzzleId === 'p17') return { to: 'puzzle', id: 'p18', line: 'c5.6' };
  if (puzzleId === 'p18') return { to: 'ending' };
  if (i < ch.puzzles.length - 1) return { to: 'puzzle', id: ch.puzzles[i + 1] };
  return { to: 'rest', chapter: ch.id };
}

/** Where a chapter begins: its plate, and what follows the plate. Chapter 5 asks about the fair price once, then reads the sky. */
export function chapterEntry(chapterId, solved) {
  const first = { to: 'puzzle', id: firstOpen(chapterId, solved) };
  if (chapterId === 'c5') return { to: 'plate', chapter: 'c5', then: { to: 'beat', beat: 'price2', then: { to: 'plate', chapter: 'c5b', then: first } } };
  return { to: 'plate', chapter: chapterId, then: first };
}

/** The chapter whose plate comes after the resting scene of `chapterId`, or null after the last. */
export function nextChapter(chapterId) {
  const i = CHAPTERS.findIndex((c) => c.id === chapterId);
  return CHAPTERS[i + 1]?.id || null;
}

/** The first puzzle of a chapter that is not solved yet, else the chapter's first. */
export function firstOpen(chapterId, solved) {
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  return ch.puzzles.find((id) => !solved[id]) || ch.puzzles[0];
}

/** Where Continue leads. */
export function continueTarget(save) {
  if (save.chapter === 'c5' && save.seenPlates.includes('c5') && !save.seenPlates.includes('c5b') && !save.inPuzzle && !save.solved.p16) return { to: 'beat', beat: 'price2', then: { to: 'plate', chapter: 'c5b', then: { to: 'puzzle', id: 'p16' } } };
  if (save.chapter === 'done') return { to: 'lane' };
  if (save.inPuzzle) return { to: 'puzzle', id: save.inPuzzle.id, resume: true };
  // a choice the child quit in front of is asked again, never skipped; the ending is never skipped either
  const c = save.choices;
  if (save.solved.p07 && c.fiddler == null && !save.solved.p08) return { to: 'beat', beat: 'fiddler', then: { to: 'rest', chapter: 'c2' } };
  if (save.solved.p11 && c.coin == null && !save.solved.p12) return { to: 'beat', beat: 'coin', then: { to: 'rest', chapter: 'c3' } };
  if (save.solved.p13 && c.price == null && !save.solved.p14) return { to: 'beat', beat: 'price', then: { to: 'puzzle', id: 'p14' } };
  if (save.solved.p18) return { to: 'ending' };
  const ch = save.chapter;
  const chIdx = CHAPTERS.findIndex((c) => c.id === ch);
  const reachedIdx = Math.max(chIdx, 0);
  const next = PUZZLES.find((p) => !save.solved[p.id]);
  if (!next) return { to: 'lane' };
  const nextCh = chapterOf(next.id);
  if (!save.seenPlates.includes(nextCh.id)) {
    // a chapter just finished and the next has not begun: she rests in the lane first, as the story always does
    const prev = CHAPTERS[CHAPTERS.findIndex((c) => c.id === nextCh.id) - 1];
    if (prev && prev.puzzles.every((id) => save.solved[id])) return { to: 'rest', chapter: prev.id };
    return chapterEntry(nextCh.id, save.solved);
  }
  return { to: 'puzzle', id: next.id };
}

/** The title's small label under Continue: "Chapter 2: Noon". */
export function continueLabel(save) {
  const t = continueTarget(save);
  const id = t.id ? chapterOf(t.id).id : t.chapter || (save.chapter === 'done' ? 'c5' : save.chapter);
  const c = CHAPTERS.find((x) => x.id === id) || CHAPTERS[0];
  return `Chapter ${c.n}: ${c.name}`;
}

/** After the resting scene of chapter `c`: how many chapters were played in this sitting decides the soft pause. */
export function restOffersPause(playedThisSitting, alreadyOffered) {
  return playedThisSitting >= 3 && !alreadyOffered;
}
