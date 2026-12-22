# Lemon Lane: design document

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the `lemon-lane` entry of `BRIEFS.md`.
Player: Audrey, a very bright 5-year-old and early reader, on an iPad (Safari, home-screen PWA), often beside a grown-up.
This file is complete: one engineer can build the game from it. Where it says "choose", the choice is already made. Numbers in sections 4, 6 and 8 are exact; art numbers (section 6) were observed in a Chrome and WebKit render spike, and may be tuned by eye, never by more than 25 percent, without editing this file.

`docs/DESIGN.md` is also machine-read: the fenced blocks tagged `json story`, `json puzzles` and `json save` are parsed by `docs/verify-design.mjs` (section 9). Edit the block, run the script, never the other way round.

## 0. The game in one paragraph

Zia Rosa leaves Audrey in charge of the lemon stand at the sea end of Lemon Lane for one long Mediterranean day, from first light to a lantern-lit night. Her rule is painted on the sign: **Count twice. Say true.** Across five chapters (dawn, noon, afternoon, dusk, night) Audrey does real shop work with real materials: she balances a brass scale with coins to make exact prices and honest change, tastes and mixes lemonade until it suits each neighbour, scales a recipe up, builds a picture graph of the week's glasses, reads the sky to stock for tomorrow, and finally checks Rosa's tape line by line and finds two mistakes that were hiding each other. Four small moral choices (a thirsty fiddler with no coin, a stray silver coin, a fair price on a busy night, and her own mistake in the tape) are real, safe and mendable. What she earns is not coins: it is the lane itself, which fills with an awning, bougainvillea, a bench, a fountain, lanterns, and an 18-tile painted pavement, one tile per solved puzzle. Free play (a tile studio and a stand lab) is open from the first screen.

## 1. Audit: what stays, what goes, and why

I played the live build (title, stand, shop, portrait) and read all of `src/games/lemon-lane/`.
What it is today: a beige wooden-toy scene; a title with a peg girl and no game name on screen; a stand where Audrey taps lemon, sugar, water, ice until little number badges reach a tick, taps the customer, collects 2 coins; a price choice (cheap, fair, fancy) that changes crowd size; a shop where jar coins buy five upgrades; three badges; an endless "Next morning" loop. There are no puzzles and no story. Every step is told to the player by the number badges, so nothing can be discovered.

### 1.1 Goes (and why)

| Item | Why it goes (rule) |
|---|---|
| Upgrade shop (`sign 4, pitcher 6, cookies 8, umbrella 10, mia 14`), cost pips, "not yet" state | A currency to grind, with locked-thing teasing (Calm rules). Replaced by a lane which grows from what she solves. |
| Mia as a purchase who auto-serves after 4.5 s (`MIA_WAIT`) | Idle automation removes the child's agency and rewards waiting. Mia is a neighbour in the cast, not a vending upgrade. |
| Cheap / Fair / Fancy price buttons that change crowd size (`crowdFor`) | It is a hidden optimisation of coins, and "fancy earns more" rewards greed in a game about honesty. Replaced by one story choice about a fair price (chapter 4). |
| Badges (`Early Opener`, `Fair Trader`, `Hard Worker`), `seen`, dusk badge pin | Trophies and counters for effort-as-volume (`served >= 8`). Replaced by the pavement tiles, which show what she understood, not how much she tapped. |
| Always-on jar coin counter and per-day coins pour | Score by another name. Coins now appear only inside money puzzles. |
| `weatherFor` day cycle, `days`, `opened`, "Next morning" loop, progress pips | Endless "just one more" loop. Replaced by five chapters, each ending at a resting scene. |
| Ingredient tray with tick badges and "N more" numbers (`stillNeeded`, `ll-need`) | The screen does the thinking. Replaced by a taster, a recipe card and a jug whose level and colour show the truth. |
| `toys.js` (Matter.js coin pour and jar, 488 lines), `kit/physics.js`, the `matter-js` dependency | A physics engine for a flourish. Remove with `npm uninstall matter-js`. Pours are tweened art. |
| `art.js`, `view.js`, `game.css`, `layout.js` (old `controlBox`), `lines.js`, `play.js`, `logic.js` (except the ideas kept below) | Wooden-toy view layer and economy rules. Rebuilt as in section 9. |
| `kit/wood.js` and `test/kit-wood.test.js`, `kit/physics.js` and `test/kit-physics.test.js` | Peg people and wooden props are forbidden by the bible. Delete. |
| `test/lemon-lane.test.js`, `test/lemon-lane-controls.test.js`, `test/lemon-lane-stage.test.js` | They test the economy, the wooden art and the old view. Delete; replaced by section 9 tests. |
| `src/style.css` Fredoka face and `--paper/--birch/--oak...` tokens, `public/fonts/fredoka-700.woff2`, `public/fonts/OFL.txt` | Beige wood world. Replaced by section 6 tokens and fonts. |
| Old icon, favicon, `meta.js` tile (walnut and ochre), manifest name `Stand`, theme `#E6D5B8`, background `#F5EFE4` | Old look; rename to Lemon Lane, new colours. |

### 1.2 Stays (and why)

| Item | Why it stays |
|---|---|
| Storage key `sparkle-lemon-lane` and the parse, clean, try/catch approach of `save.js` | Required by the bible. The payload is versioned and widened (section 8). |
| "There is no lose state" (`canLose() === false`) | It is the Montessori rule. It becomes a tested property of every engine: no engine has a failed state. |
| Drag-or-tap placement and `gestureAction` idea; `TAP_SLOP = 24` | Meets "drag AND tap-tap". Re-implemented as `drag.js` (section 3.1). |
| `speech.js` (`createSpeech`: speak, prepare, cancel, destroy; `who` argument) | Works and is the right size. Unchanged. |
| `sound.js` helpers `hold`, `room`, `ampOf`, `tone` and the `MAX = 5` voice cap | Right pattern for a quiet iPad mixer. The sounds themselves are replaced (section 7). |
| `src/kit/motion.js` (`tween`, `ease`, `loop`, `approach`) and `src/kit/touch.js` (`hits`, `SLOP`, `trackDrag`) and their tests | Generic, used by the new view layer. |
| `src/press.js` `bindPress` and `hushPointers` (do not touch) | Prevents ghost clicks when scenes change. Every button uses it. |
| `src/cast.js` names, hair, `SKIN`; `CAST_VOICES` in `src/voice/speakers.js` | The cast. People are redrawn in this game's own style. |
| `IPAD_VIEWS` list in `layout.js` (eight viewport and inset combinations) | Reused as the layout test matrix; `controlBox` is replaced. |
| Everything quiet: soft sounds, no buzzer, nothing is ever taken away | It is the right character. |

`package.json`: remove `matter-js`. Keep `vite`. Add no dependency. `README.md`: new description, how to run the gate, the Pane rules are not mentioned.

### 1.3 Audit against the Montessori and calm rules, for the design that replaces it

| Rule | How this design meets it |
|---|---|
| Self-chosen work | The title offers Continue, Free play and The Lane; a resting scene always offers stay, next, free play. Within a puzzle she can leave to the lane and come back to the same pieces. |
| One difficulty isolated at a time | Each puzzle has exactly one new idea (section 4 table). Coins arrive 1, 2, then 5, then 10; the scale comes before change; taste before doubling. |
| Concrete before abstract | Prices are lemons on a pan before they are numerals; ratios are pictures of lemons and spoons on a customer's taste card; chart rows are glasses before they are numbers; numerals are always printed on the objects as well. |
| Control of error in the material | The beam tips (coins), the glass changes colour and the taster's face changes (mix), tally strokes are circled when covered (graph), the book and the history table show the answer for the sky, and a scale weighs every line of the tape (ledger). No engine ever says "wrong". |
| No buzzer, red cross, lives, lost progress | There is no failure state. An unlevel scale shows itself; pressing "Hand it over" early only makes the scale shake and the line say what to look at. |
| Calm, not addictive | No timers, scores, streaks, daily or random rewards, currency. After a chapter the story stops at a resting scene. One soft pause offer after three chapters in one sitting. |
| Praise effort or effect | Success lines name what happened ("The scale is level", "The jug tastes right"). No line praises Audrey as a person. `verify-design.mjs` rejects `smart`, `clever`, `good girl`, `well done`, `genius`. |

