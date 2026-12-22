// window.__sparkleTest: a small read-only hook so a play script can find what to do next.
// It never changes the game. It returns plain data, never DOM nodes.
import { planFrom } from './engines/index.js';
import { STORY } from './story.js';

export function installTestHook(app, { PUZZLES, engineFor, puzzleById, derived }) {
  const S = app.S;
  const rectOf = (node) => {
    const r = node.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const hook = {
    v: 1,
    state() {
      const save = app.save;
      const run = S.run;
      let engine = null;
      let kind = null;
      let puzzleId = null;
      if (S.screen === 'puzzle' && run) {
        puzzleId = run.puzzle.id;
        kind = run.puzzle.kind;
        try {
          engine = run.summary?.() ?? null;
        } catch {
          engine = null;
        }
      }
      return {
        screen: S.screen,
        phase: S.phase,
        inputReady: app.inputReady,
        chapter: save.chapter,
        puzzleId,
        kind,
        solvedCount: Object.keys(save.solved).length,
        solved: Object.keys(save.solved),
        hasSave: app.hasProgress(),
        choices: { ...save.choices },
        line: { ...S.line },
        voice: save.settings.voice,
        sound: save.settings.sound,
        rung: run ? run.rung : 0,
        engine,
      };
    },
    solution() {
      const run = S.run;
      if (S.screen !== 'puzzle' || !run) return [];
      return planFrom(run.puzzle, run.st);
    },
    targets() {
      const out = {};
      for (const node of app.host.querySelectorAll('[data-name],[data-piece],[data-target]')) {
        const name = node.getAttribute('data-name') || node.getAttribute('data-piece') || node.getAttribute('data-target');
        if (!name || out[name]) continue;
        const style = getComputedStyle(node);
        if (style.visibility === 'hidden' || style.display === 'none') continue;
        const r = rectOf(node);
        if (r) out[name] = r;
      }
      return out;
    },
    lines: () => Object.keys(STORY.lines).length,
  };
  window.__sparkleTest = hook;
  return hook;
}
