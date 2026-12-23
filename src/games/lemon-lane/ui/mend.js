// The two ways to put a kindness right, reachable wherever the story leaves it: the stray silver coin (give it back to
// Bella) and the thirsty fiddler (pour his glass). Pure story-and-save moves; the screens decide where the buttons are.

/** Give Bella her silver coin back. Calls `done` when the lines have been said. */
export function mendCoin(app, scope, done) {
  if (app.save.choices.coinMended) return;
  app.save.choices.coinMended = true;
  app.commit();
  app.say('c4.m2');
  scope.later(() => {
    app.say('c4.m3');
    app.sfx.coinTink(5);
    done?.();
  }, 2800);
}

/** A dashed ring and a small bobbing arrow over something she can tap, in SVG markup: ring centre (0, cy), radius r. */
export const tapMe = (cy, r) => `<circle cy="${cy}" r="${r}" fill="none" stroke="#E5A91C" stroke-width="6" stroke-dasharray="10 7" opacity=".95"/><g class="tapme" style="animation:bob 1.6s ease-in-out infinite"><path d="M-17 ${cy - r - 34}L17 ${cy - r - 34}L0 ${cy - r - 6}Z" fill="#F6D336" stroke="#1E3F8A" stroke-width="4" stroke-linejoin="round"/></g>`;
