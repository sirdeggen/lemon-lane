# Lemon Lane: design document

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the `lemon-lane` entry of `BRIEFS.md`.
Player: Audrey, a very bright 5-year-old and early reader, on an iPad (Safari, home-screen PWA), often beside a grown-up.
This file is complete: one engineer can build the game from it. Where it says "choose", the choice is already made. Numbers in sections 4, 6 and 8 are exact; art numbers (section 6) were observed in a Chrome and WebKit render spike, and may be tuned by eye, never by more than 25 percent, without editing this file.

`docs/DESIGN.md` is also machine-read: the fenced blocks tagged `json story`, `json puzzles` and `json save` are parsed by `docs/verify-design.mjs` (section 9). Edit the block, run the script, never the other way round.

## 0. The game in one paragraph

Zia Rosa leaves Audrey in charge of the lemon stand at the sea end of Lemon Lane for one long Mediterranean day, from first light to a lantern-lit night. Her rule is painted on the sign: **Count twice. Say true.** Across five chapters (dawn, noon, afternoon, dusk, night) Audrey does real shop work with real materials: she balances a brass scale with coins to make exact prices and honest change, tastes and mixes lemonade until it suits each neighbor, scales a recipe up, builds a picture graph of the week's glasses, reads the sky to stock for tomorrow, and finally checks Rosa's tape line by line and finds two mistakes that were hiding each other. Four small moral choices (a thirsty fiddler with no coin, a stray silver coin, a fair price on a busy night, and her own mistake in the tape) are real, safe and mendable. What she earns is not coins: it is the lane itself, which fills with an awning, bougainvillea, a bench, a fountain, lanterns, and an 18-tile painted pavement, one tile per solved puzzle. Free play (a tile studio and a stand lab) is open from the first screen.

## 1. Audit: what stays, what goes, and why

I played the live build (title, stand, shop, portrait) and read all of `src/games/lemon-lane/`.
What it is today: a beige wooden-toy scene; a title with a peg girl and no game name on screen; a stand where Audrey taps lemon, sugar, water, ice until little number badges reach a tick, taps the customer, collects 2 coins; a price choice (cheap, fair, fancy) that changes crowd size; a shop where jar coins buy five upgrades; three badges; an endless "Next morning" loop. There are no puzzles and no story. Every step is told to the player by the number badges, so nothing can be discovered.

### 1.1 Goes (and why)

| Item | Why it goes (rule) |
|---|---|
| Upgrade shop (`sign 4, pitcher 6, cookies 8, umbrella 10, mia 14`), cost pips, "not yet" state | A currency to grind, with locked-thing teasing (Calm rules). Replaced by a lane which grows from what she solves. |
| Mia as a purchase who auto-serves after 4.5 s (`MIA_WAIT`) | Idle automation removes the child's agency and rewards waiting. Mia is a neighbor in the cast, not a vending upgrade. |
| Cheap / Fair / Fancy price buttons that change crowd size (`crowdFor`) | It is a hidden optimisation of coins, and "fancy earns more" rewards greed in a game about honesty. Replaced by one story choice about a fair price (chapter 4). |
| Badges (`Early Opener`, `Fair Trader`, `Hard Worker`), `seen`, dusk badge pin | Trophies and counters for effort-as-volume (`served >= 8`). Replaced by the pavement tiles, which show what she understood, not how much she tapped. |
| Always-on jar coin counter and per-day coins pour | Score by another name. Coins now appear only inside money puzzles. |
| `weatherFor` day cycle, `days`, `opened`, "Next morning" loop, progress pips | Endless "just one more" loop. Replaced by five chapters, each ending at a resting scene. |
| Ingredient tray with tick badges and "N more" numbers (`stillNeeded`, `ll-need`) | The screen does the thinking. Replaced by a taster, a recipe card and a jug whose level and color show the truth. |
| `toys.js` (Matter.js coin pour and jar, 488 lines), `kit/physics.js`, the `matter-js` dependency | A physics engine for a flourish. Remove with `npm uninstall matter-js`. Pours are tweened art. |
| `art.js`, `view.js`, `game.css`, `layout.js` (old `controlBox`), `lines.js`, `play.js`, `logic.js` (except the ideas kept below) | Wooden-toy view layer and economy rules. Rebuilt as in section 9. |
| `kit/wood.js` and `test/kit-wood.test.js`, `kit/physics.js` and `test/kit-physics.test.js` | Peg people and wooden props are forbidden by the bible. Delete. |
| `test/lemon-lane.test.js`, `test/lemon-lane-controls.test.js`, `test/lemon-lane-stage.test.js` | They test the economy, the wooden art and the old view. Delete; replaced by section 9 tests. |
| `src/style.css` Fredoka face and `--paper/--birch/--oak...` tokens, `public/fonts/fredoka-700.woff2`, `public/fonts/OFL.txt` | Beige wood world. Replaced by section 6 tokens and fonts. |
| Old icon, favicon, `meta.js` tile (walnut and ochre), manifest name `Stand`, theme `#E6D5B8`, background `#F5EFE4` | Old look; rename to Lemon Lane, new colors. |

### 1.2 Stays (and why)

| Item | Why it stays |
|---|---|
| Storage key `sparkle-lemon-lane` and the parse, clean, try/catch approach of `save.js` | Required by the bible. The payload is versioned and widened (section 8). |
| "There is no lose state" (`canLose() === false`) | It is the Montessori rule. It becomes a tested property of every engine: no engine has a failed state. |
| Drag-or-tap placement and `gestureAction` idea; `TAP_SLOP = 24` | Meets "drag AND tap-tap". Re-implemented as `drag.js` (section 3.1). |
| `speech.js` (`createSpeech`: speak, prepare, cancel, destroy; `who` argument) | Works and is the right size. One change: before it calls the voice, `who` is resolved through `STORY.speakers` (`rosa` and `tomas` become the `narrator` voice). `src/voice` treats an unknown `who` as the narrator anyway; the explicit map keeps that deliberate and testable. |
| `sound.js` helpers `hold`, `room`, `ampOf`, `tone` and the `MAX = 5` voice cap | Right pattern for a quiet iPad mixer. The sounds themselves are replaced (section 7). |
| `src/kit/motion.js` (`tween`, `ease`, `loop`, `approach`) and `src/kit/touch.js` (`hits`, `SLOP`, `trackDrag`) and their tests | Generic, used by the new view layer. |
| `src/press.js` `bindPress` and `hushPointers` (do not touch) | Prevents ghost clicks when scenes change. Every button uses it. |
| `src/cast.js` names, hair, `SKIN`; `CAST_VOICES` in `src/voice/speakers.js` | The cast. People are redrawn in this game's own style. |
| `IPAD_VIEWS` list in `layout.js` (eight viewport and inset combinations) | Reused as the layout test matrix; `controlBox` is replaced. |
| Everything quiet: soft sounds, no buzzer, nothing is ever taken away | It is the right character. |

`package.json`: remove `matter-js`. Keep `vite`. Add no dependency. `README.md`: new description of the game, how to run the tests and the gate.

### 1.3 Audit against the Montessori and calm rules, for the design that replaces it

| Rule | How this design meets it |
|---|---|
| Self-chosen work | The title offers Continue, Free play and The Lane; a resting scene always offers stay, next, free play. Within a puzzle she can leave to the lane and come back to the same pieces. |
| One difficulty isolated at a time | Each puzzle has exactly one new idea (section 4 table). Coins arrive 1, 2, then 5, then 10; the scale comes before change; taste before doubling. |
| Concrete before abstract | Prices are lemons on a pan before they are numerals; ratios are pictures of lemons and spoons on a customer's taste card; chart rows are glasses before they are numbers; numerals are always printed on the objects as well. |
| Control of error in the material | The beam tips (coins), the glass changes color and the taster's face changes (mix), tally strokes are circled when covered (graph), the book and the history table show the answer for the sky, and a scale weighs every line of the tape (ledger). No engine ever says "wrong". |
| No buzzer, red cross, lives, lost progress | There is no failure state. An unlevel scale shows itself; pressing "Hand it over" early only makes the scale shake and the line say what to look at. |
| Calm, not addictive | No timers, scores, streaks, daily or random rewards, currency. After a chapter the story stops at a resting scene. One soft pause offer after three chapters in one sitting. |
| Praise effort or effect | Success lines name what happened ("The scale is level", "The jug tastes right"). No line praises Audrey as a person. `verify-design.mjs` rejects `smart`, `clever`, `good girl`, `well done`, `genius`. |

## 2. Story bible

### 2.1 Chapters, places, light

One long day in a village on a Mediterranean coast. The tale runs dawn to night, so each chapter has its own place, time and weather (bible: vary the set). "Strong noon shadows" is the signature of the world: every daytime chapter has hard, cobalt-violet cast shadows; their length and direction change with the hour (section 6.3).

| Ch | Name | Place | Time and light | Weather | New idea (one) | Puzzles |
|---|---|---|---|---|---|---|
| 1 | First Light | The harbor steps at the sea end of the lane; the stand, a stone quay, fishing boats | Sunrise, sun low on the left, long shadows to the right, rose-gold wash, mist on the water | Calm, a little mist | A scale tells you when an amount is exactly right | p01 to p03 |
| 2 | Noon | The middle of the lane under a white wall with an arched blue door | Sun overhead, short black-violet shadows straight below objects, white-hot sky, sea sparkle | Clear and hot, cicadas | Taste tells you what a jug needs (sour needs sugar); people differ | p04 to p07 and the fiddler |
| 3 | Market Afternoon | The harbor square: boats in, striped stalls, flags, a crowd | Late afternoon gold, sun low on the right, long shadows to the left | Breezy, scattered cumulus clouds, flags stream | Change: count up from the price to the coin that was paid | p08 to p11 and the stray coin |
| 4 | Lantern Eve | The upper lane and the little square with a dry fountain basin; paper lanterns on strings | Sunset behind the hills, orange to violet sky, lanterns glowing, long soft violet shadows, first star | Still and clear | A recipe grows by doing the same to every part; a picture graph | p12 to p15 and the fair price |
| 5 | Count Twice | The roof terrace, then the stand under a lamp | Night, moon high on the right, silver sea, warm lamp light on the counter | Thin cloud arriving from the sea, wind rising | Reading signs to predict; checking every line | p16 to p18 |

Chapter plates (the short illustrated openings) are full-screen illustrations of the chapter place with Zia Rosa, Audrey and the visitor of the chapter, 2 to 7 lines each, tap to advance, a skip arrow in the lower right (84 px), and the narrator sign board at the bottom (section 6.6).

### 2.2 Cast

All names, hair colors and pronouns come from `src/cast.js`. Skin is `SKIN` for everyone. Voices are the existing `SPEAKERS`.

| Who | Role | Voice (`who`) | Look in this game |
|---|---|---|---|
| Audrey | The player. Seen behind the counter, hands visible, in every puzzle | `audrey` | Lemon-yellow sundress, cobalt-and-white striped apron, cream leggings, blue shoes, a high ponytail (`#E2BD5F`) with a hair tie and a cobalt bow |
| Zia Rosa | Owner of the stand, away until night (invented; not a cast member) | `narrator` voice, shown as "Rosa" | Tall, silver bun with a coral flower, terracotta dress, white apron with a tile print, big warm hands |
| Mia | Customer, sweet tooth (ch 1, 2, 4) | `mia` | Long black hair, turquoise sundress, straw hat |
| Luke | Customer, buys with big coins (ch 1, 3) | `luke` | Swept dark hair, navy striped boat-neck shirt |
| Olivia | Customer (ch 1, 3) and taster of the too-sour jug p04 (ch 2) | `olivia` | Pale blonde bun, coral dress, white sunhat |
| Hugh | Likes it sharp and strong: taster of p06 (ch 2) | `hugh` | Short auburn hair, sailor collar, bucket hat |
| Bella | Customer who overpays (ch 3, 4) | `bella` | Long chestnut hair, pink dress, a basket |
| Tristan | Teen of the lane, says "charge more" (ch 4) | `tristan` | Sandy short hair, cap, rolled trousers |
| Daddy | Likes it sharp in p07, brings Rosa's note (ch 2, 4) | `daddy` | Blond short hair, straw hat, white shirt, sleeves rolled |
| Mommy | Appears at the supper and in the lane (ch 4, 5) | `mommy` | Light-brown long hair, wide linen hat, cobalt dress |
| Tomas | Old fiddler with no coin (invented; ch 2 on) | `narrator` voice, shown as "Tomas" | Lean, white moustache, flat cap, waistcoat, fiddle |
| Limone | The stand's cat; the helper. Never speaks | none | Orange and white, curled on the counter |

Rosa and Tomas are not in `src/cast.js`; like the other briefs' invented characters they are invented here. They use the narrator voice because `src/voice/**` cannot be edited (only the narrator entry), through an explicit `speakers` map in the story data (`"rosa": { "voice": "narrator" }`), so the choice is data and is linted. Their lines are always shown in a speech cloud with a name plate so that nobody confuses them with the narrator (narrator lines sit on the sign board). Hugh, Luke and Tristan share a voice preset in `CAST_VOICES`; that is accepted.

### 2.3 How the virtue shows in play (honesty and generosity)

The story never states the moral. It is in what her hands do and what the lane looks like afterwards.

1. **Count twice (honesty as method).** Every scale puzzle has two checks: the beam and, when she presses "Hand it over", the customer counts the coins aloud with her. Nothing is hidden; the material cannot be cheated, only completed.
2. **A thirsty man with no coin (generosity), end of ch 2.** Real choice with two equal buttons. Gives: he plays by the wall and the lane fills with music (a looping tarantella, section 7) from then on. Asks him to wait: he sits mute in the shade of the wall, a glowing glass stands on the counter in every later stand scene, and tapping it at any moment pours the glass and starts the music. Mending is a good act with no penalty; Rosa notices at the ending if it was never done and gives Audrey the glass to pour.
3. **A silver coin that is not hers (honesty), end of ch 3.** Real choice. She runs after Bella (a short animated walk, 3 seconds, Bella's glad face) or puts it in the jar (the jar clinks heavy). In the second case Bella comes back in chapter 4 looking at the ground, and the single button "Give it back" mends it.
4. **A fair price on a busy night (honesty and fairness), ch 4.** Three sign tiles: 1 coin, 2 coins, 6 coins. Rosa's slip shows what a jug costs. Fair (2) fills the queue; 6 thins the queue and Mia says it is a lot; 1 is happy but the jar stays light. Whatever she picks she can repaint the sign by tapping it until the end; Rosa asks once at the start of chapter 5 "Is that a fair price, do you think?" and the same three tiles open again.
5. **Her own mistake (honesty), ch 5.** The tape and the till agree, so nothing looks wrong. She counts twice anyway: she adds each sale and stamps it before the scale answers, and finds two small mistakes (one customer short of change, one given a coin too many). She puts both right by going back to the scale. The mending is the final puzzle.
6. **The ending.** The lane supper: everybody has a glass; the sign gets a second name.

The choices are stored in the save (`choices`, section 8) and drive only wording and small scenery (the mute fiddler, the heavy jar, the busy or thin queue). Nothing in them locks or unlocks a puzzle.

### 2.4 Final wording

Every line below is final. Each is at most 12 words and is shown on the sign board or in a cloud and spoken by the voice named in `who`. `verify-design.mjs` checks word counts, speakers, banned words and that each line id used by section 3 and 4 exists. Line ids are the keys; `{n}`-style placeholders appear in no line.

```json story
{
  "chapters": [
    { "id": "c1", "name": "First Light", "puzzles": ["p01","p02","p03"] },
    { "id": "c2", "name": "Noon", "puzzles": ["p04","p05","p06","p07"] },
    { "id": "c3", "name": "Market Afternoon", "puzzles": ["p08","p09","p10","p11"] },
    { "id": "c4", "name": "Lantern Eve", "puzzles": ["p12","p13","p14","p15"] },
    { "id": "c5", "name": "Count Twice", "puzzles": ["p16","p17","p18"] }
  ],
  "speakers": {
    "rosa":  { "name": "Rosa",  "voice": "narrator" },
    "tomas": { "name": "Tomas", "voice": "narrator" }
  },
  "lines": {
    "title.tap":     { "who": "narrator", "text": "Lemon Lane." },
    "newgame.ask":   { "who": "narrator", "text": "Start the story again? The old lane will be put away." },
    "newgame.keep":  { "who": "narrator", "text": "Your own tiles stay." },
    "home.hint":     { "who": "narrator", "text": "Your lane is saved." },
    "legacy.welcome":{ "who": "narrator", "text": "You have kept this stand before. Welcome back." },

    "c1.1": { "who": "narrator", "text": "Lemon Lane runs down to the sea." },
    "c1.2": { "who": "narrator", "text": "At the bottom stands Zia Rosa's lemon stand." },
    "c1.3": { "who": "rosa",     "text": "Audrey, I must fetch lemons from the harbor." },
    "c1.4": { "who": "rosa",     "text": "Mind the stand for me. I will be back by supper." },
    "c1.5": { "who": "rosa",     "text": "Remember my rule. Count twice. Say true." },
    "c1.6": { "who": "audrey",   "text": "I will." },
    "c1.7": { "who": "narrator", "text": "Mia comes down the lane. She is the first." },
    "c1.rest.1": { "who": "narrator", "text": "Luke helps you hang the striped awning." },
    "c1.rest.2": { "who": "narrator", "text": "Now there is shade on Lemon Lane." },

    "c2.1": { "who": "narrator", "text": "By noon the lane is white with sun." },
    "c2.2": { "who": "narrator", "text": "The cicadas sing. Everyone is thirsty." },
    "c2.3": { "who": "audrey",   "text": "Time to make lemonade." },
    "c2.4": { "who": "narrator", "text": "Rosa's card says: one lemon makes three cups." },
    "c2.5": { "who": "narrator", "text": "A lemon likes one spoon of sugar." },
    "c2.f1": { "who": "narrator", "text": "A man comes down the lane with a fiddle." },
    "c2.f2": { "who": "tomas",    "text": "Good day. I have no coins today." },
    "c2.f3": { "who": "tomas",    "text": "But my throat is as dry as the road." },
    "c2.f.give": { "who": "narrator", "text": "Pour him a glass" },
    "c2.f.wait": { "who": "narrator", "text": "Ask him to wait" },
    "c2.f.give.1": { "who": "audrey", "text": "Here. A glass for you." },
    "c2.f.give.2": { "who": "tomas",  "text": "Thank you. Music is my coin." },
    "c2.f.give.3": { "who": "narrator", "text": "He drinks slowly. Then he plays." },
    "c2.f.wait.1": { "who": "audrey", "text": "Please wait in the shade for Rosa." },
    "c2.f.wait.2": { "who": "tomas",  "text": "I will wait. I am good at waiting." },
    "c2.f.wait.3": { "who": "narrator", "text": "He sits in the shade of the wall. His fiddle stays quiet." },
    "c2.f.later.1": { "who": "audrey", "text": "Here. A glass for you." },
    "c2.f.later.2": { "who": "tomas",  "text": "Thank you. Now I can play." },
    "c2.rest.1": { "who": "narrator", "text": "Mia and Olivia plant a bougainvillea by the wall." },
    "c2.rest.2": { "who": "narrator", "text": "Pink flowers climb up the white wall." },

    "c3.1": { "who": "narrator", "text": "In the afternoon the boats come in." },
    "c3.2": { "who": "narrator", "text": "The harbor is busy. Everyone pays with big coins." },
    "c3.3": { "who": "audrey",   "text": "Now I must give change." },
    "c3.4": { "who": "narrator", "text": "Start at the price. Add coins until you reach what they paid." },
    "c3.s1": { "who": "narrator", "text": "Bella leaves with her glass and a smile." },
    "c3.s2": { "who": "narrator", "text": "A silver coin lies on the counter." },
    "c3.s3": { "who": "audrey",   "text": "That is Bella's. She paid me too much." },
    "c3.s.run":  { "who": "narrator", "text": "Run after Bella" },
    "c3.s.jar":  { "who": "narrator", "text": "Put it in the jar" },
    "c3.s.run.1": { "who": "audrey", "text": "Bella! You paid too much!" },
    "c3.s.run.2": { "who": "bella",  "text": "Oh! Thank you for counting twice." },
    "c3.s.run.3": { "who": "narrator", "text": "Bella tucks her coin away and waves." },
    "c3.s.jar.1": { "who": "narrator", "text": "The coin clinks into the jar. It sounds a little heavy." },
    "c3.rest.1": { "who": "narrator", "text": "Daddy carries a blue bench down the lane." },
    "c3.rest.2": { "who": "narrator", "text": "Now tired shoppers can sit in the shade." },

    "c4.1": { "who": "narrator", "text": "The sun goes low. Lanterns hang along the lane." },
    "c4.m1": { "who": "bella",   "text": "Have you seen a silver coin? I think I lost one here." },
    "c4.m.btn": { "who": "narrator", "text": "Give it back" },
    "c4.m2": { "who": "audrey",  "text": "Here. It is yours. I should have called after you." },
    "c4.m3": { "who": "bella",   "text": "You gave it back. Thank you." },
    "c4.2": { "who": "daddy",    "text": "A note from Rosa. The Lantern Supper is tonight!" },
    "c4.3": { "who": "daddy",    "text": "She says: make lemonade for everyone." },
    "c4.4": { "who": "audrey",   "text": "How much will we need?" },
    "c4.p1": { "who": "tristan", "text": "Everyone will pay anything tonight. Charge six coins!" },
    "c4.p2": { "who": "narrator", "text": "Rosa's slip: a jug costs six coins. It makes three glasses." },
    "c4.p3": { "who": "narrator", "text": "Choose the price for a glass." },
    "c4.p.fair.1": { "who": "audrey", "text": "Two coins. Three glasses pay for the jug." },
    "c4.p.fair.2": { "who": "narrator", "text": "The queue grows long and cheerful." },
    "c4.p.low.1":  { "who": "audrey", "text": "One coin for a glass." },
    "c4.p.low.2":  { "who": "narrator", "text": "The queue is happy. Three coins cannot pay for the jug." },
    "c4.p.high.1": { "who": "audrey", "text": "Six coins for a glass." },
    "c4.p.high.2": { "who": "mia",    "text": "That is a lot for lemonade." },
    "c4.p.high.3": { "who": "narrator", "text": "The queue gets shorter. People look at their feet." },
    "c4.p.repaint": { "who": "narrator", "text": "The queue grows again." },
    "c4.rest.1": { "who": "narrator", "text": "Luke and Tristan fit the last stone of the fountain." },
    "c4.rest.2": { "who": "narrator", "text": "The water sings in the little square." },

    "c5.1": { "who": "narrator", "text": "Night comes. The lanterns glow on the lane." },
    "c5.2": { "who": "narrator", "text": "Zia Rosa comes home with a cart of lemons." },
    "c5.3": { "who": "rosa",     "text": "A whole lane of lemonade! Thank you, Audrey." },
    "c5.price": { "who": "rosa",  "text": "Is that a fair price, do you think?" },
    "c5.4": { "who": "rosa",     "text": "Tomorrow we will need lemonade again." },
    "c5.5": { "who": "rosa",     "text": "Come up to the roof. We will read the sky." },
    "c5.6": { "who": "rosa",     "text": "Now the till. We will count twice." },

    "end.1": { "who": "narrator", "text": "The Lantern Supper begins on the lane." },
    "end.2": { "who": "narrator", "text": "Every neighbor has a glass." },
    "end.t1": { "who": "rosa",    "text": "Someone here is still thirsty, Audrey." },
    "end.t.btn": { "who": "narrator", "text": "Pour a glass" },
    "end.t2": { "who": "tomas",   "text": "Thank you. Now I can play." },
    "end.c1": { "who": "rosa",     "text": "Bella's silver coin is still in our jar." },
    "end.3": { "who": "rosa",     "text": "This stand needs two names now." },
    "end.4": { "who": "narrator", "text": "Rosa paints: Rosa and Audrey." },
    "end.5": { "who": "rosa",     "text": "Count twice. Say true. You did both." },
    "end.6": { "who": "narrator", "text": "Lemon Lane is a little brighter tonight." },

    "rest.stay":  { "who": "narrator", "text": "Stay and look" },
    "rest.next":  { "who": "narrator", "text": "Next chapter" },
    "rest.free":  { "who": "narrator", "text": "Free play" },
    "rest.again": { "who": "narrator", "text": "Play again" },
    "rest.pause": { "who": "narrator", "text": "Limone is yawning. This is a good time to rest your eyes." },

    "early.coin":   { "who": "narrator", "text": "The scale is not level yet. Look at the beam." },
    "early.mix":    { "who": "narrator", "text": "Taste it first. Tap the little glass." },
    "early.tally":  { "who": "narrator", "text": "Some chalk strokes are still uncovered." },
    "early.sky":    { "who": "narrator", "text": "Choose the sky and the jugs first." },
    "early.ledger": { "who": "narrator", "text": "Some sales still tip the scale. Stamp and weigh each one." },
    "mix.more":     { "who": "narrator", "text": "Tastes right, but there are not enough cups yet." },
    "mix.less":     { "who": "narrator", "text": "Tastes right, but that is more cups than needed." },
    "tally.look":   { "who": "narrator", "text": "Look again. Which row is the longest?" },
    "sky.short":    { "who": "narrator", "text": "The jugs ran out. Some neighbors had to wait." },
    "sky.extra":    { "who": "narrator", "text": "Extra jugs! The neighbors shared them for free." },
    "sky.other":    { "who": "narrator", "text": "The weather was different. Look at the clue again." },
    "ledger.cover": { "who": "narrator", "text": "Tell me first. Does this sale add up?" },
    "ledger.ok":    { "who": "narrator", "text": "Adds up" },
    "ledger.no":    { "who": "narrator", "text": "Check it" },
    "ledger.lift":  { "who": "narrator", "text": "The scale says otherwise. Look again." },

    "taste.sour":   { "who": "narrator", "text": "Sour! It needs more sugar." },
    "taste.sweet":  { "who": "narrator", "text": "Too sweet. It needs more lemon." },
    "taste.weak":   { "who": "narrator", "text": "Thin, like water. It needs lemon." },
    "taste.strong": { "who": "narrator", "text": "Very strong. It needs more water." },
    "taste.good":   { "who": "narrator", "text": "Mmm. Just right." },

    "lane.awning":  { "who": "narrator", "text": "The striped awning keeps the sun off." },
    "lane.arch":    { "who": "narrator", "text": "Bougainvillea. The pink parts are really leaves." },
    "lane.bench":   { "who": "narrator", "text": "A blue bench for tired shoppers." },
    "lane.fountain":{ "who": "narrator", "text": "The fountain. Water goes up and comes back down." },
    "lane.lanterns":{ "who": "narrator", "text": "Paper lanterns for the Lantern Supper." },
    "lane.sign":    { "who": "narrator", "text": "Lemon Lane. Count twice. Say true." },
    "lane.cat":     { "who": "narrator", "text": "Limone, asleep in the sun." },
    "lane.empty":   { "who": "narrator", "text": "Your lane starts here." },

    "studio.hello": { "who": "narrator", "text": "Paint a tile. It copies itself four ways." },
    "studio.saved": { "who": "narrator", "text": "Your tile is saved." },
    "studio.laid":  { "who": "narrator", "text": "Your tile is on the lane." },
    "lab.hello":    { "who": "narrator", "text": "Weigh anything. Mix anything. Taste it." }
  }
}
```

### 2.5 Branch table

| Beat | Where | Choice A | Choice B | Mend | Visible in the world |
|---|---|---|---|---|---|
| Thirsty fiddler | End of ch 2 (after p07) | `c2.f.give` then `c2.f.give.1-3` | `c2.f.wait` then `c2.f.wait.1-3` | A glowing glass on the counter in every stand scene until poured (`c2.f.later.1-2`); Rosa's `end.t1` and the button `end.t.btn` if still not poured at the ending | Music in the lane (A, or after the mend); a mute fiddler in the wall's shade (B) |
| Stray coin | End of ch 3 (after p11), lines `c3.s1-3` | `c3.s.run` then `c3.s.run.1-3` | `c3.s.jar` then `c3.s.jar.1` | Start of ch 4: `c4.m1`, button `c4.m.btn`, `c4.m2`, `c4.m3` (only if B) | A heavy jar on the counter until Bella's visit; Bella waves on the lane afterwards |
| Fair price | Mid ch 4 (after p13) | tile 2 coins `c4.p.fair.1-2` | tile 6 coins `c4.p.high.1-3`; tile 1 coin `c4.p.low.1-2` | Tap the sign tile at any time later in the stand scenes; `c4.p.repaint` and `c5.price` | Queue length behind the counter: long and cheerful (2), thin (6), long (1) |
| Her mistake | Ch 5 (p18) | There is no wrong branch: the puzzle is the mend | | | The pavement tile 18 |

Chapter 4 order: `c4.1`, then (if the coin was kept) `c4.m1`, mend button, `c4.m2`, `c4.m3`; then `c4.2`, `c4.3`, `c4.4`; p12, p13; the price beat (`c4.p1` to `c4.p3`, three sign tiles, then the matching lines); p14, p15; rest scene.

### 2.6 Ending and rest scenes

After p18, `c5.6` (already said before the till), the puzzle's done line, then the ending plate: the lane at night, lanterns, every cast member holding a glass, fountain running, Tomas playing (if the glass was poured; otherwise `end.t1`, the button `end.t.btn`, `end.t2`, then the music starts), the sign being painted by Rosa while Audrey holds the pot (`end.3`, `end.4`), `end.5`, `end.6`. Then the resting scene with `rest.stay`, `rest.again` and `rest.free` (no "next chapter" after the last one).

Every chapter ends at a resting scene: the lane at that chapter's light, with the new thing present, Audrey and Limone sitting, quiet music at half level, no text except the two rest lines; three equal buttons: `rest.stay` (hides the buttons for 20 seconds, lane is tappable, see section 5), `rest.next` and `rest.free`. The next chapter never starts by itself. After the third chapter in one sitting (an in-memory counter, not saved) the rest scene also says `rest.pause` once; a second time in the same sitting it says nothing. After a long pause (page hidden for more than 5 minutes) nothing needs resetting: the save is already complete.

## 3. Core interactions, feedback, control of error, hints

Every puzzle is a hands-on material on a shop counter. There are five kinds; each has one pure-logic engine (`src/games/lemon-lane/engines/<kind>.js`, section 9) which has no DOM and never returns a failed state, so the view only draws and forwards input.

### 3.1 Shared input and feedback rules

- **Placement.** Every movable thing (coin, lemon, spoon, cup, glass token, sky token, jug token) supports both:
  - *Drag*: pointer down lifts it (scale 1.12, shadow grows, 90 ms), it follows the finger with a 12 px offset above the fingertip so the finger never hides it; release over the target (target hit box grown by 18 px, `hits()` from `kit/touch.js`) places it; release elsewhere returns it with a 220 ms ease-out to where it came from (no sound).
  - *Tap, tap*: first tap selects (lifts, cobalt ring, targets pulse softly at 0.6 Hz); second tap on a target places it; tap on the selected piece, or on empty counter, deselects.
  For a source that never runs out (crate, bowl, ewer, glass basket) the selection stays after placing, so "tap lemon, tap jug, tap jug, tap jug" adds three; any tap elsewhere ends it.
  Movement under 24 px between down and up is a tap (`TAP_SLOP`). One piece is carried at a time: a second finger put down while the first holds a piece is ignored (nothing breaks, the second piece stays where it is). Holding a finger on a target while a kept source is selected keeps adding one a beat (after 0.5 s, 0.26 s apart, 30 at most), so a jug of eighteen units or a row of ten glasses is a long press, not eighteen taps.
- **Taking back.** Tapping a piece that is already in a dish or jug (or dragging it out) returns it. There is also an **Undo** tile (arrow icon and the word "Undo", 72 px, bottom left, one step per press, unlimited) in every building puzzle, and "Tip out" (empties the dish or jug, 72 px) in coin and mix.
- **Targets.** Every tappable object has a hit box of at least 64 px; main actions ("Hand it over", "Pour", "Ready", "Next") are 84 px high. Coins have a 64 px hit box at least even though the 1-coin is drawn at 56 px. Safe-area insets are respected; the Home tile is 72 px, always top-left, and never moves.
- **Never a buzzer.** Soft sounds only. An invalid drop returns the piece. A full slot dish shakes its edge (4 px, 200 ms) and the piece returns.
- **Praise.** The done line names the effect. A short light (a lemon-yellow halo expanding to 1.4x and fading, 600 ms), a soft bell, the character's glad state, then the tile.
- **Tile laid.** After each solved puzzle a painted tile flies (700 ms, arc) from the counter into its slot on the lane pavement (shown as a small tile row at the lower edge of the resting scene; section 5) and the next-puzzle button appears: "Next" (84 px, lemon tile). The next puzzle never starts by itself.
- **Reload.** After every meaningful action the puzzle state is saved (section 8). On reload the same puzzle, with the same pieces in the same places, is shown, and the intro line is not repeated.

### 3.2 Coin scale (p01 to p03 pay, p08 to p11 change, p18 weigh and mend)

Material: a brass balance scale in the middle of the counter, two pans on short chains, a lemon-shaped pointer on the pillar, a painted tile base. A customer stands behind the counter on the right, Audrey on the left, hands visible on the counter edge.

- **Pay mode.** Left pan: the goods and their price, shown as `price` yellow lemon-shaped brass weights (groups of five joined by a ribbon above 5) and a paper tag with the numeral. Right pan: the dish (a shallow glazed bowl). On the counter to the right, the customer's open purse (linen pouch), with its coins laid in rows by value. She moves coins from purse to dish. The beam angle is `clamp((dishTotal - price) * 3.5, -14, 14)` degrees, springing with damping ratio 0.55, period 0.7 s, and the pans stay level by counter-rotation. Heavier side down.
- **Change mode.** Left pan: the goods (`price` lemons) plus the dish (it sits on the same pan). Right pan: the customer's coin, large, with its numeral. Till (Audrey's coin tray) on the right of the counter. Beam angle = `clamp((price + dishTotal - paid) * 3.5, -14, 14)`. A small count-up strip above the left pan counts aloud with each coin placed: starting at the price, adding each coin ("three... four... five"), spoken through the narrator voice as numerals only (non-blocking, interruptible).
- **Level.** At exactly zero the beam settles flat, the pointer glows lemon-yellow, a two-note bell plays (E6 then G6, 160 ms each, quiet) and the "Hand it over" tile lights up (full color; before this it is drawn at 60 percent opacity but still pressable).
- **Dish with places.** Some puzzles limit the dish to `slots` coins. The dish is drawn with that many round hollows; a coin snaps into the next free hollow. More than that is refused by the shake above.
- **Cabinet (p11 only).** A small tile-fronted coin cabinet at the left of the counter with the picture "one coin into small coins". Dragging a coin onto it (or tap, tap) opens a fan of the ways to break it (every multiset of smaller denominations of the same total, at most 4 choices drawn, each as a row of small coins); tapping a choice swaps the coin for those coins in the purse or till. A coin once broken can only be swapped back by Undo. Value is always the same, which is the lesson ("a five is two, two and one"); the cabinet shows "5 = 2 2 1" with the numerals.
- **Hand it over.** If level, the customer counts the coins aloud with her (the dish coins glow one by one, 300 ms apart, a ping each), coins slide to the till (pay) or to the customer's hand (change), the customer gets the goods and the glad state, then done line, tile. If not level, the beam wobbles twice, the scale pointer pulses, and `early.coin` is spoken; nothing is lost.
- **p18 weighing.** See 3.6.

### 3.3 Lemonade jug (p04 to p07, p12, p13)

Material: a tall glass jug with a painted water scale (marks at every cup, 1 to 12), a crate of lemons, a bowl of sugar with a spoon, a ewer of water with a measuring cup, a squeezer. A taster (customer) stands at the right and a tiny tasting cup stands by the jug. The taste card (a tile-framed card on the wall, p05 onwards) shows the customer's taste as pictures: `ratio [a, b]` as `a` lemons beside `b` spoons, and `cpl` (cups per lemon) as one lemon beside `cpl` small cups. Rosa's card (p04, p12, p13) shows one jug of the recipe in pictures: 1 lemon, 1 sugar spoon (or 2), 3 cups.

- **Adding.** Drag or tap, tap: a lemon from the crate onto the jug (it is cut, squeezed, a drop falls, the half skins sit on the saucer, 700 ms); a spoon of sugar (a white pile spins in); a cup of water (the water level rises exactly one mark, 600 ms). Each unit is one step. The jug mirrors its contents in three picture rows under it (lemon pictures, spoon pictures, cup pictures); tapping a picture takes that unit out again (level or color falls). Supplies in crate, bowl and ewer are limited by `cap` (a crate holds as many lemons as `cap.L` minus what is in the jug); an empty crate wobbles when tapped and stays empty; this is the "limited supply" of p07.
- **Color is strength.** Liquid color is linear in `L / W` from `#F7F0B8` (0) to `#F3D34A` (1 lemon per 3 cups) to `#E8B820` (1 per 1.5 cups), clamped. Sugar adds clear cloudy swirl `#FFFFFF` at 25 percent that settles to nothing in 1.2 s. So strength can be seen without tasting.
- **Taste (control of error).** A tap on the tasting cup fills it and the taster sips; this is free and unlimited. The result of `taste(jug, card)`:
  - `L * b > S * a` (more lemon than the card's ratio): **sour**: eyes squeezed, lips pursed, cheeks drawn in, `taste.sour`.
  - `L * b < S * a`: **sweet**: heavy lids, tongue out, a string of syrup, `taste.sweet`.
  - else if `W > cpl * L`: **weak**: flat mouth, raised brows, `taste.weak`.
  - else if `W < cpl * L`: **strong**: wide eyes, hair lifts, `taste.strong`.
  - else **good**: eyes closed, a broad smile, a golden glint, `taste.good`.
  The first applicable line wins (balance first, then strength) so a jug is never described two ways at once. The face and the spoken line always agree.
- **Pour.** The "Pour" tile (84 px) is pressable always; if the jug is `good` and the cups fit the puzzle (`minCups <= W <= maxCups`), the jug pours into glasses lined up on a tray (one per cup, 120 ms apart, up to 12), the taster drinks, done line, tile. If not, `early.mix` is spoken and the taster waits.
- **Two jugs (p07).** Two jugs stand side by side with two tasters (Daddy sour on the left, Mia sweet on the right). Each is a complete jug; the shared supply crate shows the remaining counts.

### 3.4 Chalk board graph (p14, p15)

Material: a slate in a tile frame with rows. Each row has a label, chalk tally strokes on the left (groups of five with a diagonal) and an empty lane of dotted circles on the right. A basket of glass tokens at the bottom: whole glass tokens, and in p15 half-glass tokens. The key at the top shows "one picture = N glasses" with the picture.

- **Build (p14).** Drag or tap, tap a glass onto a row (up to the right edge). Tap a placed glass to take it back. As glasses go on, the chalk strokes they cover (in order, `unit` strokes per glass) are circled in cobalt chalk; strokes not yet covered stay white. A glass with no stroke left to cover is drawn as a dotted outline ("nothing to count here") but remains placed so she can lift it. When all four rows are fully circled and have no extra glass, the answer stage opens: the question is spoken and shown ("Which day was the thirstiest?" `p14.ask`), and she taps a row label or its last glass; a tap fixes the choice, "That's my answer" (84 px) confirms. A wrong row is not marked: the rows' lengths are the control, and the hint says "Lay the rows side by side" (the rows can be dragged by their label to stand next to each other for comparison; they ease back when released).
- **Sum (p15).** Two finished rows (Tuesday, the same 5 as in p14: two whole glasses and one half; Wednesday, the same 2: one whole glass) sit above a third row "Tonight" with an empty lane. Tuesday and Wednesday's strokes are joined in one long tally under "Tonight" (5 and 2 strokes with a plus sign between them, circled as she covers them). Tokens: whole glass (two strokes) and half glass (one stroke). Any combination of whole and half glasses covering all seven strokes exactly solves it; two half glasses placed next to each other glow once and a soft "ting" notes that they make a whole (no auto-merge).

### 3.5 Sky and stand (p16, p17)

Material: the roof terrace (ch 5): a rooftop weathervane on the right, the sea and sky window in the middle, Rosa's weather book open on a stool at the left with three pictured pages (puffy cumulus, gray stratus, tall cumulonimbus with the wind note) and a history table of past days (pictograph: one jug = 3 glasses; sunny day 9 glasses, cloudy day 6, rainy day 3, drawn as rows of glasses grouped into jugs). Each scene shows one evening sky with a cloud kind and the vane (pointing to the sea or to the land).

- **Reading.** Tapping a cloud, the vane or a book page shows its name tag with one fact sentence in the sign board ("Cumulus: a puffy heap of cloud. It brings a fair day." and so on, section 4 data field `facts`).
- **Choosing.** She drags a weather token (sun, cloud or rain, tile-framed) onto the "Tomorrow" frame and then drags jug tokens (a jug carrying three glasses) from the pantry shelf onto the stand shelf; 0 to 4 jugs fit. Both are tap, tap compatible. Undo works.
- **Ready (84 px).** If the token and jug count match the stored solution for that scene, the night passes (a 2 second painted dusk-to-morning wipe) and the next morning shows that weather and glasses poured; done line. If not, the same wipe plays, the morning shows the real weather, and the consequence is shown kindly: with too few jugs a line of thirsty neighbors waits while the counter's single jug runs out; with too many, the extra jugs go round the neighbors free. Then the evening returns, with the clue that decides the answer circled in chalk (the cloud, or the vane, or both). Nothing is counted against her; she may repeat until it fits.
- **Several evenings.** p16 has two scenes (a cumulus evening, then a stratus one) and p17 has three (a storm cloud with the wind from the sea, the same cloud with the wind from the land, and a puffy cloud with the wind from the sea). They are solved in order; the scene index is saved. The three of p17 are chosen so that two simple rules both fail: "a storm cloud means rain" fails the second evening and "wind from the sea means rain" fails the third.

### 3.6 Ledger (p18)

Material: the paper tape of the day hanging from a spike, six sales as rows (customer face, goods picture, `price` tag, the customer's coin, and the change coins that were given, drawn as the actual coins) and two totals at the bottom ("sales" and "till") which agree. The scale stands to the right, bare and level while no sale has been judged, the till tray below it.

- **Judge first (commit).** Tapping a row asks `ledger.cover` and leaves the scale empty and level. Two stamp tiles appear beside the row: **Adds up** (a lemon seal) and **Check it** (a pencil ring). She must stamp the row from her own adding of price and change before the scale will show anything; there is no way to open the scale without a stamp.
- **Weigh.** After the stamp the sale is put on the scale in change mode (3.2) with the change already in the dish, and the beam answers. If her stamp agrees with the beam the stamp stays; if not, the stamp lifts off, `ledger.lift` is spoken and she may stamp again (no count is kept, nothing is lost). A sale that balances keeps its seal; a sale that tips shows how much and which side.
- **Mend.** On a tipped sale she edits the dish with real coins: too little change, she adds coins from the till; too much, she taps a coin and the customer gives it back (the coin flies to the till), then she adds whatever is then missing. Sale 5 was given 2+2+2 (6) and should have had 5: she returns a 2 and adds a 1, or returns all three and gives the 5 coin, or the 2+2+1 in any order. Sale 2 was given 2+1 (3) and should have had 4: she adds a 1 or swaps in a 2. When level the row is sealed. All six rows sealed solves the puzzle. The totals at the bottom never change color, because they were agreeing all along.
- **Why it is hard.** The totals look right; one sale is one coin short, another one coin over. Only adding each sale (price plus change against what was paid) finds them, and the stamp makes her do that on purpose. Minimum play: 6 stamps and 3 coin moves.

### 3.7 Hint ladder

One Hint tile (a small brass bell with a lemon painted on it, 72 px, labelled "Hint", bottom right in every puzzle). Limone the cat sits next to it. The ladder is per puzzle and resets when the puzzle is solved or restarted; it is saved with the puzzle.

1. **Look here** (first press): the region that matters pulses (the low pan, the jug's taster, the uncovered tally, the clue in the sky, the tipping row) and the puzzle's first hint line is spoken.
2. **A partial step** (second press): the second hint line, and the single next piece to move glows (the coin value, the ingredient, the token) without moving.
3. **Show me** (third and later presses): the third hint line is spoken once, and the engine performs the next correct step itself, visibly (the piece flies, 600 ms). Each further press performs the next step. The final step is left for her to press ("Hand it over" and the other action tiles) so completion is always her act.

Quiet help: after 25 seconds without any pointer input in a puzzle, the Hint tile wiggles gently (rotate 6 degrees, 1.2 s, twice) and Limone flicks her tail; this repeats at most every 40 seconds while she is idle, and stops after 3 wiggles per puzzle. Nothing is spoken and no counter is shown. Pressing Hint is never recorded as a failure.

`nextStep(puzzle, state)` in each engine returns the step with the smallest edit distance from the current pieces to the nearest stored or enumerated solution (ties: the stored solution). It is also what `window.__sparkleTest.solution()` returns.

## 4. Puzzles

### 4.1 Rules of the materials (shared by data and engines)

- **Coins.** The currency is the lane's own coin, no unit name; coins are called by their number ("the five"). Denominations are exactly 1, 2, 5 and 10, so that every amount from 1 to 10 can be made in more than one way and real change can be counted up. Chapter 1 uses 1 and 2; chapter 3 adds 5 (p08) and 10 (p09). Drawn sizes: 1 is 56 px, 2 is 64 px, 5 is 72 px, 10 is 80 px (at 1024 wide), numeral engraved on every coin.
- **Pay mode.** Solved when `sum(dish) == price`, `count(dish) <= slots` if slots is set. **Change mode.** Solved when `price + sum(dish) == paid` and the slot rule holds. A puzzle with `swap: true` allows breaking a coin in the purse or till into any smaller coins of the same total (denominations 1, 2, 5), unlimited supply of the small coins, one coin at a time.
- **Jug.** `L` lemons, `S` sugar spoons, `W` cups of water, each at most `cap`. A jug is **good** for a taster when `L*b == S*a` (the card's ratio `[a, b]` is lemons to spoons) and `W == cpl * L` and `minCups <= W <= maxCups` and `L >= 1`. Rosa's rule on the card: one lemon makes three cups (`cpl = 3`) and a lemon likes one spoon (ratio `[1, 1]`).
- **Graph.** One picture is `unit` glasses; a half picture is `unit / 2`. A row is covered when `whole * unit + half * unit / 2 == count`.
- **Sky.** `weather(cloud, vane)`: cumulus gives sun, stratus gives cloud, cumulonimbus gives rain if the vane points to the sea and sun if the vane points to the land (a weathervane points into the wind, toward where it blows from; storms travel with the wind). `jugs(weather) = history[weather] / jugCups` (9, 6, 3 glasses give 3, 2, 1 jugs).
- **Ledger.** A sale `{price, paid, coins}` (the change given as real coins) is true when `price + sum(coins) == paid`. The player's stamp (adds up, check it) is stored but never scored.
- **Facts checked.** Cumulus: puffy heaps, usually fair weather. Stratus: a flat gray layer, dull and mostly dry. Cumulonimbus: tall storm cloud with rain and thunder. A weathervane points into the wind. Weather is carried by the wind. Bougainvillea's pink parts are leaves (bracts). A pictograph key says what one picture stands for. Cicadas sing loudest in hot sun. None of the numbers imply real prices.

### 4.2 The puzzle list

| # | Ch | Title | The one new idea | Diff | Kind | Strand | Solutions | Min steps |
|---|---|---|---|---|---|---|---|---|
| p01 | 1 | Three Coins | A scale tells you when the coins match the price. | 1 | coin | coins | 1 | 3 |
| p02 | 1 | A Glass and an Ice | The two coin weighs the same as two ones. | 2 | coin | coins | 2 | 3 |
| p03 | 1 | The Little Dish | When places are few, use the bigger coins. | 3 | coin | coins | 1 | 3 |
| p04 | 2 | Too Sour | Taste tells you what the jug needs: sour needs sugar. | 2 | mix | ratio | 3 | 2 |
| p05 | 2 | Mia's Sweet Tooth | Different people like different tastes; a card shows how. | 3 | mix | ratio | 2 | 6 |
| p06 | 2 | Strong and Sharp | Strength: how many cups one lemon is spread over. | 4 | mix | ratio | 2 | 7 |
| p07 | 2 | Two Jugs | One small supply must be shared: the biggest jug for one leaves nothing for the other. | 5 | mix | ratio | 1 | 21 |
| p08 | 3 | Change for a Ten | Change: the price plus the change makes the coin they paid. | 3 | coin | change | 2 | 1 |
| p09 | 3 | Jam for Ten | The ten coin: big payments need bigger change. | 4 | coin | change | 2 | 1 |
| p10 | 3 | Two Coins Only | Make change with the fewest coins. | 5 | coin | change | 1 | 2 |
| p11 | 3 | No Small Coins | A coin can be broken into smaller coins of the same value. | 6 | coin | change | 2 | 3 |
| p12 | 4 | Double the Card | To make more, do the same to every part. | 4 | mix | doubling | 1 | 10 |
| p13 | 4 | Nine Sweet Cups | Scaling keeps every part in step, even an odd recipe. | 5 | mix | doubling, ratio | 1 | 18 |
| p14 | 4 | The Thirsty Week | A picture graph: one picture for each thing counted. | 5 | tally | pictograph | 1 | 18 |
| p15 | 4 | Tonight's Glasses | One picture can stand for two, and a half picture for one. | 6 | tally | pictograph, doubling | 4 | 4 |
| p16 | 5 | Puffy or Gray | Cloud kinds tell the weather; the weather tells how many jugs. | 6 | sky | weather | 1 | 4 |
| p17 | 5 | Which Way Is the Wind? | Neither the cloud nor the wind decides alone: a storm travels the way the wind blows. | 8 | sky | weather | 1 | 6 |
| p18 | 5 | Two Mistakes That Hide | Totals can agree while two mistakes cancel; judge every sale yourself, then check it. | 10 | ledger | change, honesty | 1 | 9 |

### 4.3 Exact data

`solution` is the stored solution used for "Show me" and for the solvability test. The verifier also enumerates every solution of the puzzle by brute force and checks that the stored one is among them. Hints are the three rungs of the ladder in 3.7. `say` is spoken by `who` on entry; `rule` (if present) is spoken by the narrator after it and also printed on the material; `done` is spoken by the narrator when she has handed over, poured or sealed.

```json puzzles
{
  "rules": { "coins": [1,2,5,10], "jugCups": 3 },
  "puzzles": [
    { "id": "p01", "ch": "c1", "n": 1, "title": "Three Coins", "kind": "coin", "diff": 1,
      "idea": "A scale tells you when the coins match the price.", "strands": ["coins"],
      "who": "mia", "say": "Three coins for an ice, please. Take them from my purse.",
      "done": "Three coins. The scale is level.",
      "hints": ["Look at the scale. The ice side is low.", "Put copper coins in the dish, one at a time.", "Watch. I will show you."],
      "data": { "mode": "pay", "goods": ["ice"], "price": 3, "purse": {"1": 5}, "slots": null, "swap": false },
      "solution": { "dish": {"1": 3} } },

    { "id": "p02", "ch": "c1", "n": 2, "title": "A Glass and an Ice", "kind": "coin", "diff": 2,
      "idea": "The two coin weighs the same as two ones.", "strands": ["coins"],
      "who": "luke", "say": "I would like a glass and an ice. Five coins.",
      "done": "Five coins, and the scale is level.",
      "hints": ["Look at the dish. Is it low or high?", "A two coin counts as two ones.", "Watch. This is one way to make five."],
      "data": { "mode": "pay", "goods": ["glass","ice"], "price": 5, "purse": {"1": 3, "2": 3}, "slots": null, "swap": false },
      "solution": { "dish": {"2": 2, "1": 1} } },

    { "id": "p03", "ch": "c1", "n": 3, "title": "The Little Dish", "kind": "coin", "diff": 3,
      "idea": "When places are few, use the bigger coins.", "strands": ["coins"],
      "who": "olivia", "say": "A jug for my family. Six coins, please.",
      "rule": "This dish holds only three coins.",
      "done": "Six coins in three places. Big coins carry more.",
      "hints": ["Look at the dish. It has three places.", "Try the biggest coins you have.", "Watch. Three twos make six."],
      "data": { "mode": "pay", "goods": ["jug"], "price": 6, "purse": {"1": 4, "2": 3}, "slots": 3, "swap": false },
      "solution": { "dish": {"2": 3} } },

    { "id": "p04", "ch": "c2", "n": 4, "title": "Too Sour", "kind": "mix", "diff": 2,
      "idea": "Taste tells you what the jug needs: sour needs sugar.", "strands": ["ratio"],
      "who": "olivia", "say": "This jug is too sour. Can you sweeten it?",
      "done": "Now it tastes just right.",
      "hints": ["Tap the little glass. Taste what the jug needs.", "Sour needs sugar. Add one spoon.", "Watch. I will add a sugar."],
      "data": { "jugs": [ { "taster": "olivia", "ratio": [1,1], "cpl": 3, "minCups": 3, "maxCups": 9, "start": {"L":3,"S":1,"W":9} } ],
                "cap": {"L":3,"S":5,"W":9}, "card": "rosa" },
      "solution": [ {"L":3,"S":3,"W":9} ] },

    { "id": "p05", "ch": "c2", "n": 5, "title": "Mia's Sweet Tooth", "kind": "mix", "diff": 3,
      "idea": "Different people like different tastes; a card shows how.", "strands": ["ratio"],
      "who": "mia", "say": "I like it very sweet. My card shows how.",
      "done": "Sweet, just as Mia likes it.",
      "hints": ["Look at Mia's card. Match each picture.", "Every lemon has its spoons beside it.", "Watch. One lemon, two sugars, three cups."],
      "data": { "jugs": [ { "taster": "mia", "ratio": [1,2], "cpl": 3, "minCups": 3, "maxCups": 6 } ],
                "cap": {"L":3,"S":6,"W":6}, "card": "taster" },
      "solution": [ {"L":1,"S":2,"W":3} ] },

    { "id": "p06", "ch": "c2", "n": 6, "title": "Strong and Sharp", "kind": "mix", "diff": 4,
      "idea": "Strength: how many cups one lemon is spread over.", "strands": ["ratio"],
      "who": "hugh", "say": "Strong and sour for me. Make it bite!",
      "done": "Strong and sharp, just right for Hugh.",
      "hints": ["Look at the card. One lemon makes two cups here.", "Two lemons for each sugar.", "Watch. Two lemons, one sugar, four cups."],
      "data": { "jugs": [ { "taster": "hugh", "ratio": [2,1], "cpl": 2, "minCups": 4, "maxCups": 8 } ],
                "cap": {"L":5,"S":3,"W":9}, "card": "taster" },
      "solution": [ {"L":2,"S":1,"W":4} ] },

    { "id": "p07", "ch": "c2", "n": 7, "title": "Two Jugs", "kind": "mix", "diff": 5,
      "idea": "One small supply must be shared: the biggest jug for one leaves nothing for the other.", "strands": ["ratio"],
      "who": "mia", "say": "Daddy likes it sharp. I like it sweet.",
      "rule": "Four lemons and five sugars are left. Each needs six cups.",
      "done": "Two jugs, two happy friends.",
      "hints": ["Make Daddy's jug first. Then see what is left.", "Daddy's jug needs two lemons and one sugar.", "Watch. This is Daddy's jug."],
      "data": { "jugs": [ { "taster": "daddy", "ratio": [2,1], "cpl": 3, "minCups": 6, "maxCups": 12 },
                          { "taster": "mia",   "ratio": [1,2], "cpl": 3, "minCups": 6, "maxCups": 12 } ],
                "cap": {"L":4,"S":5,"W":12}, "card": "taster" },
      "solution": [ {"L":2,"S":1,"W":6}, {"L":2,"S":4,"W":6} ] },

    { "id": "p08", "ch": "c3", "n": 8, "title": "Change for a Ten", "kind": "coin", "diff": 3,
      "idea": "Change: the price plus the change makes the coin they paid. Two places need the right coins.", "strands": ["change"],
      "who": "luke", "say": "Two ices are six. Here is a ten coin.",
      "done": "Six and four make ten. The scale is level.",
      "hints": ["Put coins in the dish. Count up from six.", "Six and what makes ten? Four. The dish holds two coins.", "Watch. Six, then eight, then ten."],
      "data": { "mode": "change", "goods": ["ice","ice"], "price": 6, "paid": 10, "purse": {"1": 3, "2": 2, "5": 1}, "slots": 2, "swap": false },
      "solution": { "dish": {"2": 2} } },
    { "id": "p09", "ch": "c3", "n": 9, "title": "Jam for Ten", "kind": "coin", "diff": 4,
      "idea": "The ten coin: big payments need bigger change.", "strands": ["change"],
      "who": "olivia", "say": "A jar of lemon jam is seven. Here is ten.",
      "done": "Seven and three make ten.",
      "hints": ["Ten is a big coin. Count up from seven.", "How many more to reach ten? Three.", "Watch. Seven, eight, nine, ten."],
      "data": { "mode": "change", "goods": ["jam"], "price": 7, "paid": 10, "purse": {"1": 3, "2": 1, "5": 1}, "slots": null, "swap": false },
      "solution": { "dish": {"2": 1, "1": 1} } },

    { "id": "p10", "ch": "c3", "n": 10, "title": "Two Coins Only", "kind": "coin", "diff": 5,
      "idea": "Make change with the fewest coins.", "strands": ["change"],
      "who": "bella", "say": "Two glasses, four coins. Here is ten.",
      "rule": "The dish holds only two coins.",
      "done": "Six in two coins: a five and a one.",
      "hints": ["Look at the dish. It holds two coins.", "Six is made of a five and a one.", "Watch. A five and a one."],
      "data": { "mode": "change", "goods": ["glass","glass"], "price": 4, "paid": 10, "purse": {"1": 2, "2": 2, "5": 2}, "slots": 2, "swap": false },
      "solution": { "dish": {"5": 1, "1": 1} } },

    { "id": "p11", "ch": "c3", "n": 11, "title": "No Small Coins", "kind": "coin", "diff": 6,
      "idea": "A coin can be broken into smaller coins of the same value.", "strands": ["change"],
      "who": "tristan", "say": "An ice and a drop, four coins. Here is ten.",
      "rule": "Your till has no ones. Break a coin to make some.",
      "done": "Six coins, made by breaking a coin.",
      "hints": ["Tap the cabinet. A coin can break into smaller ones.", "Break the two into two ones.", "Watch. A five, and a one."],
      "data": { "mode": "change", "goods": ["ice","drop"], "price": 4, "paid": 10, "purse": {"5": 1, "2": 1}, "slots": 3, "swap": true },
      "solution": { "breaks": [ {"coin": 2, "into": [1,1]} ], "dish": {"5": 1, "1": 1} } },

    { "id": "p12", "ch": "c4", "n": 12, "title": "Double the Card", "kind": "mix", "diff": 4,
      "idea": "To make more, do the same to every part.", "strands": ["doubling"],
      "who": "mommy", "say": "Six thirsty neighbors. Rosa's card makes three cups.",
      "done": "Six cups, and the taste is still right.",
      "hints": ["Look at Rosa's card. It makes three cups.", "Six is two threes. Do everything twice.", "Watch. Two lemons, two sugars, six cups."],
      "data": { "jugs": [ { "taster": "mommy", "ratio": [1,1], "cpl": 3, "minCups": 6, "maxCups": 6 } ],
                "cap": {"L":4,"S":4,"W":9}, "card": "rosa" },
      "solution": [ {"L":2,"S":2,"W":6} ] },

    { "id": "p13", "ch": "c4", "n": 13, "title": "Nine Sweet Cups", "kind": "mix", "diff": 5,
      "idea": "Scaling keeps every part in step, even an odd recipe.", "strands": ["doubling","ratio"],
      "who": "mia", "say": "Nine friends want my sweet jug.",
      "done": "Nine sweet cups. Every part grew three times.",
      "hints": ["Mia's jug makes three cups. You need nine.", "Nine is three threes. Make three of everything.", "Watch. Three lemons, six sugars, nine cups."],
      "data": { "jugs": [ { "taster": "mia", "ratio": [1,2], "cpl": 3, "minCups": 9, "maxCups": 9 } ],
                "cap": {"L":4,"S":7,"W":9}, "card": "taster" },
      "solution": [ {"L":3,"S":6,"W":9} ] },

    { "id": "p14", "ch": "c4", "n": 14, "title": "The Thirsty Week", "kind": "tally", "diff": 5,
      "idea": "A picture graph: one picture for each thing counted.", "strands": ["pictograph"],
      "who": "narrator", "say": "Make the picture. One glass for each chalk stroke.",
      "ask": "Which day was the thirstiest?",
      "done": "Thursday was the thirstiest day.",
      "hints": ["Look at the chalk. Match each stroke with a glass.", "Wednesday has two strokes. Give it two glasses.", "Watch. One glass for each stroke."],
      "data": { "mode": "build", "unit": 1, "half": false,
                "rows": [ {"id":"tue","label":"Tue","count":5}, {"id":"wed","label":"Wed","count":2}, {"id":"thu","label":"Thu","count":6}, {"id":"fri","label":"Fri","count":4} ],
                "askType": "most" },
      "solution": { "tokens": {"tue":5,"wed":2,"thu":6,"fri":4}, "answer": "thu" } },

    { "id": "p15", "ch": "c4", "n": 15, "title": "Tonight's Glasses", "kind": "tally", "diff": 6,
      "idea": "One picture can stand for two, and a half picture for one.", "strands": ["pictograph","doubling"],
      "who": "bella", "say": "Tonight is as busy as Tuesday and Wednesday together.",
      "rule": "A whole glass means two. A half glass means one.",
      "done": "Seven glasses for tonight.",
      "hints": ["Count the chalk strokes on both days together.", "Seven is three twos and one more.", "Watch. Three whole glasses and a half."],
      "data": { "mode": "sum", "unit": 2, "half": true,
                "rows": [ {"id":"tue","label":"Tue","count":5}, {"id":"wed","label":"Wed","count":2} ],
                "sumOf": ["tue","wed"], "target": "Tonight", "capWhole": 8, "capHalf": 8 },
      "solution": { "whole": 3, "half": 1 } },

    { "id": "p16", "ch": "c5", "n": 16, "title": "Puffy or Gray", "kind": "sky", "diff": 6,
      "idea": "Cloud kinds tell the weather; the weather tells how many jugs.", "strands": ["weather"],
      "who": "rosa", "say": "Read the sky. Then stock the stand for tomorrow.",
      "done": "Puffy clouds and gray ones tell different days.",
      "hints": ["Tap the clouds. Rosa's book names each kind.", "Puffy clouds, called cumulus, mean a fair day.", "Watch. Fair days need three jugs."],
      "data": { "history": {"sun": 9, "cloud": 6, "rain": 3}, "jugCups": 3,
                "facts": { "cumulus": "Cumulus: a puffy heap of cloud. It means a fair day.",
                           "stratus": "Stratus: a flat gray blanket of cloud. A dull, dry day.",
                           "cumulonimbus": "Cumulonimbus: a tall storm cloud. It brings rain and thunder.",
                           "vane": "A weathervane points toward where the wind comes from." },
                "scenes": [ { "id": "a", "cloud": "cumulus", "vane": "land" }, { "id": "b", "cloud": "stratus", "vane": "sea" } ] },
      "solution": [ {"weather": "sun", "jugs": 3}, {"weather": "cloud", "jugs": 2} ] },

    { "id": "p17", "ch": "c5", "n": 17, "title": "Which Way Is the Wind?", "kind": "sky", "diff": 8,
      "idea": "Neither the cloud nor the wind decides alone: a storm travels the way the wind blows.", "strands": ["weather"],
      "who": "rosa", "say": "A storm cloud sits over the sea. Which way is it going?",
      "done": "The wind decides where a storm travels.",
      "hints": ["A weathervane points toward where the wind comes from.", "Wind from the sea pushes the storm to the lane.", "Watch. This vane says the storm is coming."],
      "data": { "history": {"sun": 9, "cloud": 6, "rain": 3}, "jugCups": 3,
                "facts": { "cumulus": "Cumulus: a puffy heap of cloud. It means a fair day.",
                           "stratus": "Stratus: a flat gray blanket of cloud. A dull, dry day.",
                           "cumulonimbus": "Cumulonimbus: a tall storm cloud. It brings rain and thunder.",
                           "vane": "A weathervane points toward where the wind comes from." },
                "scenes": [ { "id": "a", "cloud": "cumulonimbus", "vane": "sea" }, { "id": "b", "cloud": "cumulonimbus", "vane": "land" }, { "id": "c", "cloud": "cumulus", "vane": "sea" } ] },
      "solution": [ {"weather": "rain", "jugs": 1}, {"weather": "sun", "jugs": 3}, {"weather": "sun", "jugs": 3} ] },

    { "id": "p18", "ch": "c5", "n": 18, "title": "Two Mistakes That Hide", "kind": "ledger", "diff": 10,
      "idea": "Totals can agree while two mistakes cancel; judge every sale yourself, then check it.", "strands": ["change","honesty"],
      "who": "rosa", "say": "The till and the tape agree. Check each sale anyway.",
      "done": "Both mistakes are mended. Every sale is true now.",
      "hints": ["Add the price and the change. Is it what they paid?", "Two sales do not add up. One has too little change.", "Watch. Olivia was given one coin too few."],
      "data": { "lines": [
          {"who":"luke",   "goods":["ice"],          "price":3, "paid":5,  "coins":[2]},
          {"who":"olivia", "goods":["jug"],          "price":6, "paid":10, "coins":[2,1]},
          {"who":"daddy",  "goods":["glass","glass"],"price":4, "paid":5,  "coins":[1]},
          {"who":"mia",    "goods":["jam"],          "price":7, "paid":10, "coins":[2,1]},
          {"who":"hugh",   "goods":["glass","ice"],  "price":5, "paid":10, "coins":[2,2,2]},
          {"who":"bella",  "goods":["jam","drop"],   "price":8, "paid":10, "coins":[2]} ],
        "till": {"1": 4, "2": 3, "5": 1} },
      "solution": { "coins": [[2],[2,1,1],[1],[2,1],[2,2,1],[2]] } }
  ]
}
```

### 4.4 Solvability, evidence and coverage

`node docs/verify-design.mjs` parses this very file and prints, for each puzzle, the number of distinct solutions found by brute force (coins: every sub-multiset of the purse, with every sequence of breaks up to depth 3; jugs: every `L, S, W` within the caps; graph: every whole and half combination; sky and ledger: by rule), that the stored solution is valid and among them, and the minimum number of steps. It also checks every line: at most 12 words, a known speaker, no banned word, 3 hints per puzzle, chapter membership, difficulty order, the six learning strands, the five kinds. The build repeats it as a unit test (section 9). Result at the time of writing: **18 puzzles, no problems** (the script prints the current counts of puzzles and story lines).

Evidence that the hard ones need thought:

- **p03** In the three-place dish, ones alone have 0 solutions (six ones cannot fit); only three twos work. Greedy "smallest first" fails.
- **p10** With no limit there are 2 ways to make six (five and one; two, two, one and one); the two-place dish leaves exactly one.
- **p11** Greedy "largest coin first, no breaking" leaves 1 unpaid (5 then nothing), and with the cabinet disabled there are 0 solutions; with it, 2 (break the two into two ones; or break the five into 2 2 1).
- **p07** The smallest jugs (three cups each) fail the six-cup need; making Daddy's biggest jug first (four lemons, two sugars, twelve cups) leaves no lemon for Mia. The only way is two six-cup jugs, which use every lemon and every sugar and all twelve cups of water.
- **p17** Over the three evenings "a storm cloud means rain" gives rain, rain, sun but the truth is rain, sun, sun; "wind from the sea means rain" gives rain, sun, rain. Both clues are needed.
- **p18** Tape total 33 equals till total 33, so the check an adult would do first passes; the bad lines are sale 2 (change one short) and sale 5 (change one over: 2+2+2 for a change of 5). Only adding each sale finds them, and the cloth and stamp make her do that before the scale answers.

Multiple solutions (discovery): p02 (2), p04 (3), p05 (2), p06 (2), p08 (2), p09 (2), p11 (2), p15 (4); p18 has several ways to mend each sale. Unique but not obvious: p03, p07, p10, p12, p13, p14, p16, p17.

Coverage matrix. Learning strands (BRIEFS `LEARN`) by puzzle:

| Strand | Puzzles |
|---|---|
| Counting coins, making amounts | p01, p02, p03 (pay), p10, p11 (fewest coins, breaking) |
| Change | p08, p09, p10, p11, p18 |
| Doubling a recipe | p12, p13, p15 (two per picture) |
| Ratio by taste (too sour, too sweet, too strong, too weak) | p04, p05, p06, p07, p13 |
| Pictographs | p14, p15, and the history table in p16 and p17 |
| Prediction from weather | p16, p17 |

Story beats (BRIEFS `STORY/VIRTUE`) by place:

| Beat | Where | What she does |
|---|---|---|
| Honest change | p08 to p11 | Weighs the change on the scale; the material will not accept a coin too few or too many |
| A fair price | Chapter 4 price beat (after p13) | Chooses 1, 2 or 6 coins knowing the jug's cost |
| A thirsty person without money | Chapter 2 end | Pours a glass, or asks him to wait and can pour it later |
| A mistake which must be put right | Chapter 3 end (the stray coin) and p18 (her own change) | Returns the coin; mends two sales |

## 5. What she builds, how it is kept and visited, free play

### 5.1 The Lane (the persistent build)

The Lane is one illustrated scene (section 6.5) looking down the lane toward the sea, with the stand at the lower left. It is built from what she has done, and it is the resting scene after every chapter. Nothing in it is bought.

| Appears | After | What it is | Tap it and |
|---|---|---|---|
| Pavement tile *n* | Puzzle *n* solved | A painted tile (section 6.7) laid in the pavement square in front of the stand: 3 rows of 6, laid in order p01 first, row by row from the stand outward. Every tile has its own motif | A label with the puzzle title and a "Play again" tile (84 px) opens that puzzle fresh without changing progress |
| Striped awning and the potted lemon tree | Chapter 1 | Cobalt and white awning over the stand; a lemon tree in a blue pot with real fruit on it | `lane.awning` |
| Bougainvillea over the wall and the blue door | Chapter 2 | A flowering vine, petals drifting | `lane.arch` |
| Tomas under the vine | Fiddler glass poured | The fiddler plays; a small loop of music | His name on the board |
| Blue bench, Mia and Olivia sitting | Chapter 3 | A cobalt-painted bench | `lane.bench` |
| Fountain in the square with Luke and Tristan | Chapter 4 | A tiled basin with a lemon-shaped spout | `lane.fountain` |
| Lanterns and the two-name sign | Chapter 5 | Paper lanterns on strings, glowing; the sign reads "Lemon Lane", with "Rosa and Audrey" under it | `lane.lanterns`, `lane.sign` |
| Her own tiles | When she lays one in the studio | Up to 6 tiles in a ring around the fountain base (or a lone ring on the bare ground if the fountain is not yet there) | A label with her tile name |
| Limone | Always | Asleep on the counter | `lane.cat` |

Before anything is solved the Lane is the lane at first light with the bare stand, Audrey and Limone, and `lane.empty` when tapped. There are no empty dotted slots: unlaid tile places are plain stone, so there is nothing to long for.

**Time of day.** The Lane takes the light of the furthest chapter she has reached. A "Time" tile (a small sun and moon on a dial, 72 px) cycles through only the lights she has reached (dawn, noon, afternoon, dusk, night), crossfading in 1.5 s; nothing is shown for lights she has not reached.

**People.** Every cast member who has appeared stays in the Lane at the place they last were. They breathe, shift weight, and sometimes wave; tapping one makes them glad (and the board shows their name). They never walk off the lane screen.

**Visiting.** From the title: "The Lane" tile. From any puzzle: the Home tile returns to the hub (the hub URL, `onHome`); a "Lane" tile (the little house icon with a lemon, 72 px, top bar) opens the Lane and a "Back" tile (84 px, same corner) returns to the puzzle exactly as it was.

### 5.2 How it is kept

Progress is the save object of section 8: `solved` (per puzzle) is the only source for which tiles and which items exist; `choices` decides the fiddler, the jar, the queue and the sign; `free.tiles` are her own tiles. Items are derived from `solved` when the Lane is drawn, never stored, so a repaired save always draws a consistent lane.

### 5.3 Free play (open from the first screen)

The title's "Free play" tile opens a chooser with two big picture tiles: **Tile Studio** and **Stand Lab**. Both are reachable at any time, also from the resting scene, and neither affects story progress.

**Tile Studio.** A square painted tile board and, left, a palette of seven glazes. Glazes: white `#F8F5EC`, cobalt `#1E4FA8`, lemon `#F6D336`, pink `#D93E8C`, turquoise `#19B3B1`, leaf `#4E7D2B`, terracotta `#C9532E`. The board is an 8 by 8 grid of cells. She paints in the upper-left 4 by 4 quarter (each cell at least 80 px at 1024 wide) and the rest mirrors it live, softly (the mirrored cells fade in over 150 ms). Tools (each a 72 px tile with icon and word): **Brush** (tap or drag to paint; a drag paints each cell it crosses), **Fill** (floods the connected cells of one glaze), **Rub out** (paints white), **Undo** (unlimited), **Clear** (asks once with a picture), and **Ways**: Four ways (default), Two ways (left to right mirror), One way (the whole 8 by 8 is hers; cells are 64 px). The saved tile is drawn exactly like the story tiles (6.7), each cell a gouache blob with the glaze color and the cobalt grout line. A draft autosaves on every stroke.
  - **Save tile** (84 px) adds it to the tile box: up to 12 tiles in a strip along the bottom (each thumbnail 72 px). When the box holds 12, "Save" replaces the open tile if she opened one to edit, otherwise it asks once, with a picture, which tile to put away.
  - **Lay on the lane** (84 px): puts it in her next free ring spot (6 spots). If all six are used, she taps one of the six to replace it (a gentle swap with picture and voice).
  - The tile name is a fixed painted word chosen from a short list by tapping (Sun, Wave, Lemon, Flower, Star, Fish, Moon, Boat; icon plus word); default "Sun".

**Stand Lab.** Two tabs along the top ("Scale", "Jug").
  - *Scale:* the brass scale with the lemon weights on the left pan: "More lemons" and "Fewer lemons" tiles (72 px) add or remove one at a time, 0 to 20. A chest of unlimited coins (1, 2, 5, 10) sits at the right; she may load either pan with coins; the cabinet is always on (it breaks any coin into smaller coins, unlimited). The beam follows the same law as the puzzle. It has no goal and says nothing except at balance: the bell and `early.coin` is never spoken.
  - *Jug:* the jug with unlimited ingredients up to 12 cups, 8 lemons, 12 spoons. A row of five tasters (Hugh, Mia, Daddy, Olivia, Mommy) with their taste cards (the same cards as the story: Hugh 2:1 with two cups per lemon, Mia 1:2, Daddy 2:1, Olivia 1:1, Mommy 1:1, all three cups per lemon except Hugh). She picks one, mixes, tastes; the taster's face and the glass tell her. "Save this recipe" (84 px) puts a recipe card (the three pictures and the taster's face) into the recipe box (max 8 cards; replace-with-picture when full); tapping a card loads it into the jug.

### 5.4 Grown-ups note

A small tile in the lower left of the title (icon: a tiny house with a heart, label "Grown-ups", 64 px by 64 px) and also a 1.2 s long press on the title sign opens a full-screen note on a painted board. Not spoken; plain text only. Final wording:

> **What this teaches.** Making exact amounts with coins and giving change by counting up; ratio and scaling (a recipe made twice or three times as big keeps its taste); reading and building a picture graph; reading cloud and wind signs to predict tomorrow; and checking work twice, because two mistakes can hide each other.
> **Something to talk about.** Rosa says: "Count twice. Say true." When is it hard to say true? Who can help you put a mistake right?
> **Something to do away from the screen.** Make real lemonade together. Measure with one cup. Taste it, then change the sugar a little at a time. Ask: what happens if we make twice as much?
> **Credits.** Lemon Lane is a Sparkle Games story. The words, pictures and music are made in code. Fonts: Pacifico and Andika, SIL Open Font License. The voices are made by a computer (Supertonic 3).
> **Saves.** Your progress is kept on this device only.

The voice line is `VOICE_CREDIT` from `src/sound.js`, printed verbatim in the credits paragraph. A "Close" tile (84 px, icon and word) returns to the title.

## 6. Art specification

Style (binding brief): sun-drenched Mediterranean seaside **gouache**: opaque matte flat color with visible brush edges and pigment grain, cobalt-and-white painted tiles, bougainvillea pink, lemon yellow, turquoise sea, strong shadows, striped awnings. Nothing is beige: walls are limewash white with cobalt-violet shadows, the sky and sea carry the color. No outlines: shapes are separated by color and by cast shadow, like gouache.
Distinct from the other games by construction: opaque flat gouache (not woodblock, not blueprint, not glass, not felt), hard cobalt-violet cast shadows, and azulejo-tile buttons.

### 6.1 Palette (exact hex)

| Token | Hex | Use |
|---|---|---|
| `cobalt` | `#1E4FA8` | Tile lines, awning stripes, doors, buttons, text accents |
| `cobaltDeep` | `#14327A` | All text ink, deep tile lines, night sky base |
| `cobaltLight` | `#5C86D6` | Glaze highlights, water glints |
| `tile` | `#F8F5EC` | Tile white, button faces, sign boards |
| `lime` | `#F4EFE3` | Limewash walls (never as a large flat background) |
| `lemon` | `#F6D336` | Lemons, primary button, sunlight, coins (10) |
| `lemonLight` | `#FBE98A` | Highlights, sun halo |
| `lemonDeep` | `#E5A91C` | Shaded lemon, brass |
| `leaf` | `#4E7D2B` | Leaves |
| `leafLight` | `#86AE45` | Sunlit leaves |
| `leafDeep` | `#2F5A2A` | Leaf shadow |
| `bougainvillea` | `#D93E8C` | Flowers |
| `bougLight` | `#F08DB8` | Sunlit flowers |
| `bougDeep` | `#A21F63` | Flower shadow |
| `sea` | `#19B3B1` | Turquoise sea |
| `seaDeep` | `#0B7E95` | Deep water, horizon line |
| `seaLight` | `#7FE0D2` | Shallows |
| `foam` | `#CFF3EE` | Foam, mist |
| `terracotta` | `#C9532E` | Roofs, pots, Rosa's dress |
| `terracottaLight` | `#E0794B` | Sunlit roof |
| `terracottaDeep` | `#8E3A22` | Shaded roof |
| `stone` | `#E9D5AE` | Lane stone (always under cobalt shadow or tiles) |
| `shadow` | `#3A3A8C` | All cast shadows, `mix-blend-mode: multiply` at 38 to 44 percent |
| `copper` | `#C9784E` (edge `#8E4A2A`) | Coin 1 |
| `brass` | `#E3B23C` (edge `#9A7418`) | Coin 2 |
| `silver` | `#C4D0DC` (edge `#6B7C8E`) | Coin 5 |
| `gold` | `#F6D336` (edge `#B8860B`, scalloped) | Coin 10 |
| `skin` | `#F2D0B1` | `SKIN` from `src/cast.js`; shaded `#D9A987`, blush `#F08DB8` at 45 percent |

Sky ramps (top, middle, horizon): dawn `#F6A9A0, #FBD7A8, #BFEFE8`; noon `#3F96E0, #8FD3F2, #E3F6F3`; afternoon `#6AB7EA, #BFE6F0, #FCE3A6`; dusk `#3B2F7A, #B8479A, #F28C4B`; night `#0E1E4A, #1B2F7A, #3F5FA8`. Stars and moon `#FFF3B0`. Ink on tile white: `#14327A` (contrast 11 to 1); ink on lemon: `#14327A` (8 to 1); light text on cobalt: `#F8F5EC`.

### 6.2 Fonts

Two families, Latin subset, both OFL, bundled (no requests):

- **Pacifico**, only for the words "Lemon Lane" (title sign, Lane sign, icon). Package `@fontsource/pacifico@5.3.1`, file `files/pacifico-latin-400-normal.woff2`, copied to `public/fonts/pacifico-latin-400.woff2`, licence `public/fonts/OFL-pacifico.txt` (from the package's `LICENSE`).
- **Andika**, all other text, made for early readers. Package `@fontsource/andika@5.3.1`, files `files/andika-latin-400-normal.woff2` and `files/andika-latin-700-normal.woff2`, copied to `public/fonts/andika-latin-400.woff2` and `public/fonts/andika-latin-700.woff2`, licence `public/fonts/OFL-andika.txt`.

Get them with `npm pack @fontsource/pacifico @fontsource/andika` in a temp folder (not in the repo; no dependency added). Delete `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt`, remove the Fredoka `@font-face` and `font-family` from `src/style.css`. In `public/sw.js` REQUIRED replace `'/fonts/fredoka-700.woff2'` by the three new font paths; every one must exist in `dist` (the gate fails the service worker otherwise). `@font-face` uses `font-display: swap`; fallback stack `Andika, "Trebuchet MS", system-ui, sans-serif` and `Pacifico, "Brush Script MT", cursive`.
Sizes: speech and sign board 26 px bold (700) on 1024, scaling with `min(vw, vh) / 768` between 0.9 and 1.4; button labels 20 px bold; numerals on coins 22 to 28 px bold; chart labels 22 px; line height 1.25. No text below 18 px.

### 6.3 Rendering technique (recipes, tuned in a Chrome and WebKit spike)

The spike was one 1200 by 900 scene (sky, sea, village, awning, tiled counter, bougainvillea, cast shadow) rendered both as inline SVG and as a Blob-URL `<img>`, in desktop Chrome (Metal) and WebKit. The filters work in both, and in image form too (no fonts are needed). Differences seen: WebKit's image render is slightly paler and shows the pigment speck a little stronger than Chrome's, so tune the speck alpha with WebKit as the reference (the iPad is WebKit).

Everything is code-drawn SVG, rasterized once per scene and layer, then moved with CSS transforms. No filter runs per frame.

**Layers.** Rasterized layers contain no text and no external reference: an SVG loaded as an image cannot use the page's fonts, so the sign lettering, labels, numerals and any speech are live DOM or inline SVG above the layers. (The title's "Lemon Lane" sign board is an inline SVG group with real Pacifico text; only the stand and wall behind it are in the layers.) A scene is three stacked layers: `far` (sky, sea, hills, village), `mid` (stand, walls, trees, props that do not move), `near` (counter, floor tiles, foreground plants and the cast shadows' last pass). Each layer is built as an SVG string, turned into an `<img>` through a Blob URL, and cached by key `scene|orientation|light` (LRU, at most 2 scenes). Raster scale is `min(devicePixelRatio, 1.5)`; the `far` layer at 1. Moving things (characters, coins, jug, scale, tokens, lantern sway) are inline SVG groups moved with `transform` and `opacity` only.

**Gouache edge (observed values).** On the layer group:
```
<filter id="edge" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="9" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 0 0.35  0 0 0 0.5 -0.2" result="speck"/>
  <feComposite in="speck" in2="d" operator="in" result="speck2"/>
  <feMerge><feMergeNode in="d"/><feMergeNode in="speck2"/></feMerge>
</filter>
```
Displacement 6 in a 1200 wide canvas gives the loaded-brush wobble; the speck is the pigment grain in cobalt-violet at under 30 percent (the first spike had `0.9 -0.38` and looked like static; `0.5 -0.2` is the keeper). Use a second seed per layer so layers do not match. Edges of small dynamic shapes (coins, glass, lemons) get no filter: they are built from jittered paths (`brush.blob`, `brush.slab`, below) so they look hand-cut yet cost nothing.

**Dry brush.** Streaks of a lighter color across a fill (sea shimmer, limewash drag, sky banding):
```
<filter id="dry" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.004 0.5" numOctaves="2" seed="2" result="t"/>
  <feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -4 2.3" result="m"/>
  <feComposite in="SourceGraphic" in2="m" operator="in"/>
</filter>
```
Apply to a `foam`-colored band over the sea at 80 percent, to a `lime` band over walls at 35 percent, and to `lemonLight` bands across the sky near the sun. Direction: horizontal bristles (`baseFrequency` x small, y large).

**Brush module (`art/brush.js`).** Seeded (mulberry32), pure functions returning SVG path data: `blob(cx, cy, rx, ry, seed, wobble = 0.04)` (12 points, jittered radius, Catmull-Rom to cubic), `slab(x, y, w, h, seed, r = 4)` (corners jittered by up to 1.5 px), `stroke(points, width, seed)` (variable width outline, tapered ends), `hatch(x, y, w, h, angle, gap, seed)` (short dashes, for fabric and shade), `dab(x, y, r, seed)` (a small blob). All shapes are filled flat; a second lighter flat shape offset by (-2, -3) px gives the sunlit side; a third darker shape offset by (2, 3) gives the shade side (two-tone gouache, no gradients on objects, except sky and sea).

**Light and shadow.** Each scene has `light = { sun: {x, y}, color, dx, scaleY, shadowAlpha, wash, washAlpha, ambient }`. Cast shadows are the prop's silhouette (a `<use>` of a `symbol` filled `shadow`) with `transform: translate(base) skewX(atan(dx)) scaleY(scaleY)`, `mix-blend-mode: multiply`, alpha `shadowAlpha`, edge-filtered. A sun wash is a full-layer rect of `wash` color at `washAlpha` in `screen` mode plus a radial glow around the sun (r 300, `lemonLight`, 0.7 to 0). Light per chapter:

| Ch | `dx` (shadow lean, right is +) | `scaleY` | `shadowAlpha` | Wash | Notes |
|---|---|---|---|---|---|
| 1 First Light | +0.9 | 0.8 | 0.34 | `#FFB8A0` at 0.14 | Sun low left, mist band `foam` 0.55 over the water, long shadows across the quay |
| 2 Noon | +0.05 | 0.18 | 0.44 | `#FFF3B0` at 0.12 | Sun top center-right, shadows tucked directly under things, heat shimmer (a slow 3 px wave on the far layer, off in reduced motion) |
| 3 Afternoon | -0.85 | 0.7 | 0.38 | `#FFD27A` at 0.14 | Sun low right, flags stream left to right, cumulus drift |
| 4 Lantern Eve | -0.6 | 0.6 | 0.30 | `#F28C4B` at 0.16 | Sun gone behind the hills; shadows soft violet; each lantern is a `lemonLight` radial glow (r 90, 0.55) and casts a faint warm second shadow (`#F28C4B`, 0.18) |
| 5 Count Twice | -0.35 (moon), +0.5 (lamp) | 0.5 | 0.30 moon, 0.20 lamp | `#1E4FA8` at 0.22 multiply for the night ambient | Moon right, silver sea, lamp light a warm radial `#FFD27A` (r 260, 0.5) on the counter |

**Texture on top.** One full-screen overlay at the end of the stack: a 256 px seamless paper-tooth tile generated at start by canvas 2D (value noise, two octaves, mean 0.5) used as a CSS background, `mix-blend-mode: multiply`, opacity 0.10, `pointer-events: none`. This is the single runtime texture (one image decode, no per-frame cost). It sits under the text and controls.

**Misregistration.** Cobalt tile lines on tiles are drawn once in `cobalt` and once, offset (1.2, 0.8) px, in `cobaltLight` at 40 percent: the painted-glaze double line.

### 6.4 Characters

Built by `art/people.js`: `person(id, state, opts)` returns an inline SVG group, 200 by 360 units, cached per `id|state`, re-posed by swapping the state group (not re-filtered). Proportions: 4.2 heads tall, head radius 46, hands large (mitten with thumb, 20 units), feet in sandals. Construction order: back hair, neck, torso with outfit (two-tone: lit shape, shade shape offset), legs, arms (two-segment tapered strokes, round caps, width 20 to 16), hands, head (blob), cheeks, eyes, brows, nose dab, mouth, front hair, hat, props. Eyes: dark `#3A2A22` ovals 11 by 14 with a 4 unit white glint; brows 2.5 wide strokes. Hair color from `CAST[id].hair`, hair shape from `CAST[id].style` (`ponytail`, `long`, `bun`, `short`, `swept`; each a distinct silhouette on top of the head and behind the neck). Skin `SKIN`.

States for every person (face and arms): `idle` (small smile, arms relaxed, 4 s breathing: torso scaleY 1 to 1.012, head 1.5 px bob; blink every 3.5 to 6 s, 120 ms), `glad` (open smile, brows up, both hands up near the chin or one raised; a small hop of 6 px), `thinking` (eyes up and left, one brow raised, hand to chin, head tilt 6 degrees), plus the role states below. Faces are drawn from three mouths (`smile`, `open`, `o`), three eye sets (`open`, `closed-happy` arcs, `up`), two brow sets; taste faces are special mouths and eyes (below).

| Who | Outfit and look | Extra states |
|---|---|---|
| **Audrey** | Lemon-yellow sundress `#F6D336` with white collar, cobalt-and-white striped apron, high ponytail `#E2BD5F` gathered at the back of the head with a tie and a cobalt bow, cap sleeves, cream leggings, blue shoes | `counting` (lips move, right forefinger taps the air 3 times), `handing` (both hands out with a coin or glass), `pouring` (both hands on the jug), `squeeze` (lemon in fist), `relief` (shoulders drop, long breath), `run` (3-frame cycle for the stray coin run, 3 s total) |
| **Zia Rosa** | Tall, silver bun with a coral flower, terracotta dress `#C9532E`, white apron with a tile print, big warm hands, round glasses on a chain | `wave` (goodbye), `laugh`, `kind-stern` (one brow raised, small smile) |
| **Mia** | Long black hair, turquoise sundress, straw hat | `sip` |
| **Luke** | Swept dark-brown hair, navy-and-white striped shirt | `sip` |
| **Olivia** | Pale blonde bun, coral dress, white sunhat | `sip` |
| **Hugh** | Short auburn hair, sailor collar, bucket hat | taste faces |
| **Bella** | Long chestnut hair, pink dress, basket on her arm | `wave` |
| **Tristan** | Sandy short hair, cap, rolled trousers | `shrug` |
| **Daddy** | Blond short hair, straw hat, white shirt with sleeves rolled | taste faces |
| **Mommy** | Light-brown long hair, wide linen hat, cobalt dress | `sip` |
| **Tomas** | Lean, white moustache, flat cap, waistcoat, a fiddle | `thirsty` (hand at throat), `playing` (bow arm sweeps 1.1 s period, head sways), `drinking`, `waiting` (sitting, fiddle across knees) |
| **Limone** | Orange-and-white cat, curled | `sleep` (breath), `watch` (eyes open, tail slow), `nudge` (paw slides toward the target), `wiggle` (tail flick for hints), `stretch`, `purr` (glad) |

Taster faces (Hugh, Mia, Daddy, Olivia, Mommy, in the jug scenes) swap only the face group: `sour` (eyes squeezed, lips pursed in a tiny `o`, cheeks drawn in with two shade dabs), `sweet` (heavy lids, tongue out, a string of syrup from the mouth), `weak` (flat mouth, brows lifted, eyes half), `strong` (eyes wide, hair lifts 4 px, mouth `o`), `good` (eyes `closed-happy`, wide smile, a small lemon-light glint). Reaction transition: 160 ms scale-in; hold until the next tasting or 3 s, then back to `idle`.

Size: in every counter and jug scene the cast stands behind the counter, bust to hip, head height about 17 percent of the scene height (never below 140 px on 768) and in plates the full figure fills 55 to 70 percent of the height. Nothing may cover a face, and the sun or moon, which are focal points, is never covered by UI or text.

### 6.5 Scenes: composition (landscape 1200 by 900 art, portrait 900 by 1200)

Rules for all scenes: art is cropped by `slice`; keep every focal element in the safe band (landscape: y 110 to 790; portrait: x 190 to 710, y 90 to 1110 for the 390 by 844 phone). The bar controls are laid by CSS on the viewport edges, not drawn in the art. Foreground, middle ground, background, light source and atmosphere are always present.

**Chapter backdrops (the places).** Each chapter's place is built once in three layers and is the backdrop of its plate, its puzzle scenes and its rest scene. Landscape (1200 by 900) and portrait (900 by 1200) are separate compositions of the same objects.

| Ch | Far | Mid | Near | Focal point | Portrait differences |
|---|---|---|---|---|---|
| 1 Harbor steps, dawn | Peach and rose sky, low sun at left with a mist band `foam` over a calm sea, two fishing boats at anchor, a stone breakwater with a lighthouse stub | Stone quay with a bollard, nets drying on poles, the bare stand frame and counter, Rosa's cart, a white house wall with a green shutter | Wet stone steps, a coil of rope, stone cobbles with long violet shadows, a lemon crate in the lower right | The sun and its reflection on the water (never covered) | Sea and sun in the top 40 percent, quay and stand in the middle, steps and cobbles below; boats stack at the right edge |
| 2 Noon wall | White-hot sky with a high sun at upper right, the sea a turquoise strip, white cubic houses stepping down the hill with terracotta roofs | The limewash wall with the arched blue door, the stand with its tiled counter, two pots with bare stems (the bougainvillea waits), a stool | Tiled pavement under short black-violet shadows, a cat's-width of shade under the counter, dry brush on the paving | The tiled counter and the door's blue (the darkest value) | Wall and door fill the right two thirds, the sea a thin band at the very top, pavement and counter at the bottom |
| 3 Market square | Late gold sky with cumulus, a harbor full of masts and boats, flags | Striped stalls in lemon, coral and blue (other sellers), baskets of fish and fruit, bunting, the stand at lower left | Cobbles with long shadows leaning left, a crate, a dropped paper bag, two seagulls | The stand's counter in the lit foreground, other stalls softer | Masts and sky at the top, stalls on both sides leading down to the stand, crowd silhouettes in the middle |
| 4 Lantern lane | Sunset sky orange to violet, first star, a hill silhouette with a bell tower, the sea going dark | The lane's two white walls with arches, strings of paper lanterns, the dry fountain basin being tiled, the stand lit from within | Lamp-lit paving, a ladder, a bucket of grout, shadows soft violet, small warm pools under lanterns | The strings of lanterns converging to the vanishing point | Lane runs up the picture; lanterns arc across the top; the stand at lower left |
| 5 Roof and counter | Night sky `#0E1E4A` to `#3F5FA8`, large moon at upper right with a halo, 40 stars, thin cloud banks over a silver sea, the far village with lit windows | Terrace parapet, roof tiles, chimney, the weathervane on its post; at the counter scene the lamp, the tape and the shelf | Terracotta pots and roof tiles with cool moon shadows and warm lamp pools | The moon (roof) and the lamp pool (counter) | Sky fills the top 55 percent; terrace below; counter scene stacks tape above scale |

**S1 Title (landscape).**
```
+----------------------------------------------------------------+
| [Home 72]                              sun, halo, mist, gulls  |
|   sea ~~~~~~~~~~~~~ far boats ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~     |
|   village hill, terracotta roofs, white walls, blue door       |
|        [striped awning, SIGN "Lemon Lane" in Pacifico]         |
|   bougainvillea over wall   | Audrey behind counter, lemon     |
|   lemon pots                | Limone on counter                |
|  ============ tiled pavement, long cobalt shadows ===========  |
|   [Begin / Continue]  [New game]  [Free play]  [The Lane]      |
| [Grown-ups 64] (lower left, over the paving)                   |
+----------------------------------------------------------------+
```
The name is painted on a hanging sign board over the stand (Pacifico, `cobaltDeep` on a `tile` board with a `lemon` rim, 7 degrees swing, 1.3 s period, damped); Audrey is on the left third at 55 percent height, glad; Limone sleeps on the counter. The buttons sit on the pavement strip (below the counter), over no face, each 84 px high. In the morning light of chapter 1; after the story is complete the title shows the night lane with lanterns. **Portrait:** sky and sign in the top 35 percent, stand and Audrey in the middle band, buttons stacked two by two on the tiled foreground (84 px each, 24 px gaps), bougainvillea fills the right edge.

**S2 Plate (story opening).** One illustration per chapter, composed as a painting: Rosa leaving with her cart and basket (c1), noon wall and cicadas with Mia, Olivia carrying a vine (c2), the busy harbor square with boats and stalls (c3), the lane with lanterns being hung by Daddy and Tristan (c4), night lane with Rosa arriving with the lemon cart under a big moon (c5). The sign board at the bottom (6.6) holds the line; the speaker's name plate (their color) sits at its left; the cast in the plate stand in the upper two thirds. Portrait recomposes: ground figures stack vertically, sky takes the top third.

**S3 Coin counter (pay and change).**
```
+----------------------------------------------------------------+
| [Home 72]  [Lane]   Chapter name                   [Sound][Voice]|
|                 (sky, sea strip, awning edge, sun/moon)          |
|    Audrey (L)          [price lemons] \_beam_/ [dish]  customer(R)|
|    hands on counter           pans, pillar, pointer              |
|  ========= tiled counter front =================================  |
|  [Undo] [Tip out]   [cabinet*]        [purse / till: coin rows]   |
|  [          sign board with the line + speaker 64 ]  [Hint][Hand it over 84]|
+----------------------------------------------------------------+
```
Scale at the visual center, 360 px wide on 1024; customer behind the right half of the counter, their purse on the counter in front of them; Audrey behind the left half. The purse or till is a linen pouch with coin rows (each row on a small tile ledge). **Portrait:** characters across the top half (Audrey left, customer right, 38 percent height), scale in the middle, purse and controls in the lower third, the sign board above the controls.

**S4 Jug table.**
```
|  Rosa's card / taste card (tile frame, upper left)    taster (R) |
|  crate of lemons | sugar bowl | ewer   ====  JUG  ====  tasting cup|
|  picture rows under the jug: [lemons][spoons][cups]   [Taste]    |
|  [Undo][Tip out]    sign board        [Hint]            [Pour 84]|
```
The jug is at the center of the counter, 280 px tall; ingredients in a row at the left; the taster stands right with the taste card hanging on the wall above the ingredients. Two-jug puzzle: jugs at one third and two thirds, tasters at each end, supply crate in the center. **Portrait:** card top, taster top right, jug center, ingredients in a row beneath, controls at the bottom.

**S5 Chalk board.** A slate in a tile frame fills 70 percent of the width (landscape) with Audrey standing at its right holding a piece of chalk, the basket of glass tokens on a stool in front; rows are 80 px tall. Portrait: the slate fills the width, the basket sits under it, Audrey peeks from the lower left.

**S6 Roof terrace (sky).** Landscape: sky and sea fill the upper 62 percent (the sky window is the scene), roof tiles and a chimney low at left with the weathervane at the right, Rosa's book on a stool lower left, "Tomorrow" frame lower center with three weather tokens, pantry shelf lower right with jug tokens, the stand's shelf lower center-right; moon high right. Portrait: sky top 45 percent, book and frame below, shelves at the bottom.

**S7 Ledger counter (p18).** Warm lamp pool: the paper tape hangs on the left third (six rows, 90 px tall each), the scale in the center, the till tray right; Rosa leans in from the top right (thinking); a night window with the moon top left. Portrait: tape across the top, scale below it, till and controls at the bottom.

**S8 The Lane (rest and visit).**
```
|          sky and sun/moon, hills, far village, sea               |
|    bougainvillea wall + blue door      lanterns on strings       |
|  stand with awning (lower left)   fountain square (center-right) |
|  pavement tiles 3 x 6 in perspective (lower center), bench       |
|  cast standing and sitting, Limone on the counter               |
|  [Stay and look] [Next chapter] [Free play]  (84 px, on the paving) |
```
Seen from a low viewpoint down the lane with the sea in the vanishing area. Portrait: lane runs up the picture, sea at the top, stand lower left, tiles in the foreground, buttons on the lowest paving.

**S9 Choice scene.** The two choices (fiddler, coin, price) are painted tiles 220 by 240 px each, set on the counter, with equal weight, a picture each (a glass being poured, a hand open; a running figure, a jar; three sign boards with 1, 2 and 6 coins). Tapping a tile highlights it and a second tap on the same tile confirms (tap to choose, tap again to decide), so no choice is made by accident.

**S10 Studio and S11 Lab** are workshop tables: a large board centerd, palette and tools left, gallery strip below, Rosa's shelf of lemons in the background; the same tile and counter language.

**S12 Chooser, grown-ups and New-game confirm.** Chooser: two large painted panels (Tile Studio, Stand Lab) 360 by 420 px with an illustration each. New-game confirm: a picture of the stand with the sign being turned face down and a fresh sign beside it, the question on the sign board, two equal tiles "Start again" and "Keep my lane".

### 6.6 Buttons, frames, text

- **Tile button.** A square or wide painted tile: face `tile`, corner radius 6 px, a 3 px `cobalt` inner line inset 7 px with quarter-circle corner motifs (r 12), the icon painted in `cobalt` and `lemon` (1.8x line weight), label in Andika 700 20 px `cobaltDeep` under the icon (icon above word, word never below 18 px). Hard shadow, no blur: offset `(4, 5)`, color `shadow` at 0.42, matching the world's light. Size: 72 square (top bar), 84 high main tiles (wide ones 168 to 220). Press: sinks 3 px, shadow shrinks to `(1, 2)`, face goes `#EFE9D9`. Primary action ("Hand it over", "Pour", "Next", "Begin", "Continue"): face `lemon`, rim `cobaltDeep`. Pressed toggle (sound or voice on): face `cobalt`, icon `tile`. Disabled-looking ("Hand it over" before the scale is level): 60 percent opacity, still pressable. Focus ring: 4 px `lemonDeep` outline, offset 3.
- **Frames.** Puzzle plates and the slate use a painted tile border 28 px wide: alternating `tile` and `cobalt` pinwheel tiles (a 28 px square with four triangles) with a `lemon` hairline on the inner edge and large four-petal corner tiles (56 px). Built as an SVG pattern in `art/frame.js` (`frame(w, h)`), drawn once per size. Cards (taste card, Rosa's card, weather book) use the same frame at 14 px.
- **Sign board (text line).** A hanging board of `tile` with a 4 px `cobalt` border and a `lemon` top rim, hung by two ropes from nothing visible (it sits at the bottom of the scene with a 6 px hard shadow), 26 px Andika 700 `cobaltDeep`, max width 70 percent of the view, centerd, never over a face. At its left a 64 px speaker tile (icon of a bell and sound lines, word "Hear" shown as the accessible name and as a small label). Tapping the board or the speaker repeats the line. The speaker name plate (Rosa, Tomas, or the cast name) is a small `lemon` flag on the board's upper left. Speech clouds for characters: gouache `tile` clouds with a 3 px `cobalt` edge, drawn near the speaker's head but never over a face.
- **Top bar.** Home tile (72, top-left, always, with the house icon and "Home"); Lane tile beside it (72); chapter name (Andika 700 18 px, small caps look by letter-spacing 0.08em) centerd on a `tile` ribbon with scalloped ends; Sound and Voice tiles (72) at top-right. Safe-area insets are added to every edge.
- **Hint tile.** A brass bell (`lemonDeep`) with a lemon painted on it, 72 px, bottom right above the primary action; the word "Hint" under it.
- **Coins.** Round, 2-tone gouache, numeral engraved in the edge color, the 10 scalloped. Coins in rows overlap by 30 percent so the row is readable but still 64 px hit boxes (hit boxes do not overlap: each coin gets a 64 px square slot, and overlapping coins stack top-to-bottom in tap order).

### 6.7 The pavement and the 18 story tiles

A tile is a 64 by 64 cell mosaic rendered as 8 by 8 gouache blobs (the same renderer as the studio) so the story tiles and hers look alike. Each tile is built from a 4 by 4 quarter mirrored four ways, in `cobalt`, `tile`, `lemon` and one accent. Data lives in `tiles.js` as 16 characters per tile (`.` tile white, `c` cobalt, `l` lemon, `p` pink, `t` turquoise, `g` leaf, `r` terracotta), row by row, so the engineer has a deterministic source:

| Tile | Puzzle | Quarter (rows top to bottom) | Motif |
|---|---|---|---|
| t01 | p01 | `.l..` `l.c.` `.c..` `....` | three small lemons |
| t02 | p02 | `c.c.` `.l..` `c.c.` `....` | two and two and one |
| t03 | p03 | `.cc.` `cll.` `cl..` `....` | dish with three places |
| t04 | p04 | `.l.l` `l.l.` `.l.l` `l.l.` | lemon lattice |
| t05 | p05 | `p.p.` `.pp.` `p.p.` `.p..` | sweet flower |
| t06 | p06 | `c.l.` `.cl.` `ll..` `.l..` | bite |
| t07 | p07 | `cpcp` `pcpc` `cpcp` `pcpc` | two jugs, checks |
| t08 | p08 | `.t..` `ttl.` `.t..` `..c.` | scale beam |
| t09 | p09 | `tl.t` `.l..` `.lt.` `t..l` | ten coin |
| t10 | p10 | `cc..` `.cc.` `..cc` `...c` | two coins diagonal |
| t11 | p11 | `rl.r` `lr.l` `.rl.` `r.lr` | broken coin |
| t12 | p12 | `ll..` `ll.c` `..cc` `.ccc` | double |
| t13 | p13 | `pl.p` `lpl.` `.lpl` `pl.p` | nine sweet |
| t14 | p14 | `c...` `cc..` `ccc.` `cccc` | bar graph stairs |
| t15 | p15 | `cc..` `c.l.` `.l.l` `..ll` | whole and half |
| t16 | p16 | `t.t.` `.ll.` `t.t.` `.t.t` | sun and cloud |
| t17 | p17 | `c.t.` `.c.t` `t.c.` `.t.c` | wind |
| t18 | p18 | `.l..` `lcl.` `.cl.` `..l.` | seal |

(The quarter is the top-left 4 by 4, mirrored left-right and top-bottom. The engineer may adjust cell colors for beauty; each tile must stay distinct and use only these six glazes, and `tiles.test.js` checks that all 18 differ.) Pavement perspective in the Lane: a 3 by 6 grid, each tile a projected quad; tiles laid appear with a 700 ms arc from the counter and a soft settle (scale 1.08 to 1).

### 6.8 Motion list

All motion is slow and physical, at 60 fps, transform and opacity only. `prefers-reduced-motion`: sways and shimmer stop, tweens become 120 ms fades, no hops, the beam does not overshoot, the wipe becomes a crossfade. All loops pause on `visibilitychange` hidden and resume when visible.

1. Awning valance sways 1.2 degrees, 6 s period. 2. Sign board swings 7 degrees at entry and damps in 2 s; ropes taut. 3. Sea: three `dry` bands slide 40 px over 40 s, alternating directions. 4. Clouds drift 15 px per 30 s. 5. Bougainvillea petals fall every 4 to 7 s (3 petals, 6 s fall, spin). 6. Characters breathe, blink, shift weight. 7. Limone tail 3 s period, ear flick 9 s, wiggle on hint. 8. Lantern sway 2 degrees, 3.5 s, phases offset. 9. Coin lift 90 ms, settle 160 ms with a 3 px bounce, flight to dish 320 ms arc. 10. Beam spring (period 0.7 s, damping 0.55). 11. Lemon squeeze 700 ms; drop falls 350 ms. 12. Water pour: level rises over 600 ms, 6 bubbles. 13. Taster face swap 160 ms. 14. Tile flight 700 ms to its pavement slot. 15. Done light: lemon halo 600 ms. 16. Hint wiggle 1.2 s. 17. Fountain: five arcs of 8 droplets looping, 2.2 s. 18. Heat shimmer (ch 2) 3 px, 5 s. 19. Fiddler bow 1.1 s period when music plays. 20. Stars twinkle 4 to 8 s each (ch 4, 5), 12 stars.

### 6.9 Transitions

Between scenes: the **painted wipe**: a band of the cobalt-and-white pinwheel tile pattern (the frame pattern, 120 px wide) sweeps left to right (landscape) or bottom to top (portrait) over 600 ms, covering and then revealing, with the scene swapped when covered; reduced motion: a 200 ms crossfade. Within a scene: pieces fly, nothing cuts. Chapter plate to puzzle: the same wipe. The painted wipe is a single `div` with a pre-rendered SVG background and `transform: translateX`.

### 6.10 Icons

- **App icon** (`scripts/make-icons.mjs`, rewritten; it currently draws the old paper and walnut style; the script keeps its PNG encoder and pixel helpers and replaces the drawing): a 512 by 512 canvas, `cobalt` ground with a `tile` pinwheel border 28 px, a large `lemon` lemon with a `leaf` leaf and a `lemonLight` highlight in the center (radius 150), a cobalt-and-white striped awning across the top 22 percent with scallops, and a small white 4-petal tile motif in each lower corner. Maskable: the same art inside the central 80 percent on a full-bleed `cobalt` ground. Sizes: 180 (apple-touch-icon), 192, 512, 512 maskable, `favicon.svg` (the same art as an SVG with the gouache filter removed).
- **Hub tile icon** (`meta.js`, `viewBox="0 0 160 150"`): the striped awning over a tiled counter with two lemons on top, a leaf, and the blue door and bougainvillea behind; palette from 6.1 only; `name: 'Lemon Lane'`, `tone: 'sea'`.
- `public/manifest.webmanifest`: `name` "Lemon Lane", `short_name` "Lemon Lane", `description` "Run a lemon stand by the sea: coins, change, taste, graphs and weather.", `background_color` `#1E4FA8`, `theme_color` `#1E4FA8`. `index.html`: `<meta name="theme-color" content="#1E4FA8">`, inline `html, body { background: #1E4FA8; }` (the cobalt shows briefly before first paint, which is intentional), description as the manifest.

## 7. Sound specification

Everything goes through `withMix(audio, (ctx, dest, time) => ...)` from `src/sound.js` (the shared mixer; nothing else touches the audio context). Rules: peak gain per voice 0.035 at most, the whole effects mix well below the speech voice, ambient beds at 0.004 to 0.014, at most `MAX = 5` simultaneous effect voices (the `hold` and `room` pattern from the old `sound.js` is kept), every effect rate-limited so a flurry of taps stays quiet. The game works silent. `audio.unlockFromGesture()` is called inside the first tap of every session and every button press, as before.

**Two switches** (top-right tiles, saved in `settings`): **Sound** (effects, ambient bed and Tomas's music) and **Voice** (speech). Sound off: our effect functions return at once and the beds are faded out in 400 ms. Voice off: `speech.cancel()` and `speak` does nothing, lines are still shown. Both default on. The ambient bed starts only after the first gesture, fades in over 2 s, fades out when the page is hidden and returns when it is visible.

**Character of the world:** glass, ceramic and brass, warm and close (tiles, coins, bells), over the sea. Triangle and sine partials, short envelopes, a little bandpassed noise for water and hands. No sawtooth except the fiddle. Pentatonic and major-seventh colors on a C and A center.

| Sound | Recipe | Peak |
|---|---|---|
| Coin placed in dish, `coinTink(value)` | Two sines: fundamental `1760, 1568, 1318, 1047` Hz for coins `1, 2, 5, 10`, partial at x2.76 (40 percent), attack 8 ms, decay `90, 110, 140, 180` ms; a low "tok" (sine 220 Hz, 40 ms, 40 percent) 12 ms later for the ceramic dish | 0.035 |
| Coin picked up | Triangle 900 Hz, 30 ms | 0.012 |
| Coin back in purse | Triangle 700 Hz, 40 ms | 0.012 |
| Beam moves | Bandpassed noise 600 to 400 Hz, Q 3, 80 ms, once per beam movement above 3 degrees per second, at most every 250 ms | 0.010 |
| Level bell | Triangle plus sine, E6 `1318.5` Hz then G6 `1568` Hz, 160 ms each, 110 ms apart | 0.030 |
| Count-up ping (hand over) | Sine 1568 Hz, 120 ms, one per coin, 300 ms apart | 0.020 |
| Hand it over | Bandpassed noise 3 kHz, 120 ms (coins sliding), then C5 and G5 sines 160 ms (a quiet fifth) | 0.025 |
| Lemon squeeze | Bandpassed noise 900 Hz, Q 2 sweeping to 500 Hz in 0.5 s, then a drop: sine glide 700 to 350 Hz, 90 ms | 0.030 |
| Sugar | Highpassed noise 5 kHz, 250 ms, soft attack | 0.018 |
| Water pour | Lowpassed noise sweeping 800 to 420 Hz over 0.5 s plus three sine blips 500 to 900 Hz, 30 ms (bubbles) | 0.030 |
| Taste sip | Bandpassed noise sweeping 400 to 1400 Hz, 80 ms; then the verdict: **good** C5 then E5 triangles 120 ms; **sour** G4 sliding to F#4 with 6 Hz vibrato, 250 ms; **sweet** a lazy slide A4 to C5, 300 ms; **weak** E3 sine, 200 ms; **strong** E5 with a quick 20 ms attack and 5 percent beating | 0.030 |
| Pour into glasses | The water pour, then a ceramic "tink" per glass (triangle 2200 Hz, 40 ms, 120 ms apart) | 0.025 |
| Tile laid | Clack (noise 2.5 kHz 40 ms plus sine 600 Hz 60 ms), then C5 E5 G5 sines 100 ms each | 0.025 |
| Hint bell | Sines 1760 and 2637 Hz, 0.8 s decay | 0.020 |
| Cat purr (hint wiggle, glad) | Lowpassed (200 Hz) noise, amplitude modulated at 25 Hz, 1.2 s | 0.010 |
| UI tap | Triangle 660 Hz, 30 ms | 0.012 |
| Chapter rest chord | Cmaj7 pad (C4 E4 G4 B4 sines), attack and release 1.6 s | 0.012 each |
| Fountain (Lane, after ch 4) | Bandpassed noise 2 to 6 kHz with random amplitude flicker at 8 Hz | 0.008 |

**Ambient beds** (one at a time, crossfaded 1.5 s on chapter change): *sea* always (brown noise through a 400 Hz lowpass with a 0.08 Hz amplitude swell, 0.012), plus per chapter: c1 a gull cry every 9 to 15 s (sine glide 1800 to 1200 Hz with 40 Hz vibrato, 350 ms, 0.010) and quiet mist silence; c2 cicadas (noise bandpassed at 4.2 kHz, amplitude modulated by a 28 Hz pulse train gated by a 0.4 Hz envelope, 0.006); c3 gulls and a halyard clink (triangle 1500 Hz, 30 ms, random every 3 to 7 s, 0.008); c4 crickets (4.8 kHz sine pulses at 6 Hz, 0.004) and a soft lantern chime now and then; c5 the sea alone, gentler (0.009) and crickets at 0.003. Title uses the c1 bed. The title also plays a slow pentatonic pluck (C D E G A triangles, one note every 1.8 s, random walk, 0.012) which stops as soon as the story begins.

**Tomas's tune** (original, a tarantella-style loop; no existing tune, so no licence question), 6/8, dotted quarter equals 104 (an eighth is 0.192 s), A minor, form A A B A, 8 bars each (about 37 s per loop). Fiddle: sawtooth plus triangle (0.6 to 0.4) through a 2.4 kHz lowpass, 18 ms attack, 5.5 Hz vibrato at 0.4 percent depth. Guitar chords on eighth 0 and eighth 3 of each bar (triangle pluck, 140 ms), peak 0.012. Fiddle peak 0.020. Notes (eighths, six per bar; `-` holds the previous note):

```
A  bars 1-4   Am | Am | E7 | Am
 1: A4 C5 E5 A5 E5 C5
 2: A4 C5 E5 C6 B5 A5
 3: G#4 B4 D5 B5 D5 B4
 4: A4 E5 A5 A5 - -
B  bars 5-8   Dm | Am | E7 | Am
 5: F5 A5 D6 A5 F5 D5
 6: E5 A4 C5 E5 A5 E5
 7: D5 B4 G#4 B4 D5 F5
 8: E5 C5 A4 A4 - -
```
It plays only while the lane is on screen with Tomas playing, or in the ending, and ducks to 40 percent while a line is spoken.

## 8. Save schema and migration

**One key**, the existing `sparkle-lemon-lane`. No other `sparkle-...` string literal may appear anywhere under `src/games/lemon-lane` (the gate writes junk to every such literal; free play lives inside the same payload). The payload is plain JSON, versioned `v: 2`. Storage may throw anywhere: every read and write is inside try/catch and the game keeps its state in memory.

```json save
{
  "v": 2,
  "chapter": "c1",
  "puzzle": "p01",
  "solved": {},
  "inPuzzle": null,
  "seenPlates": [],
  "choices": { "fiddler": null, "fiddlerPoured": false, "coin": null, "coinMended": false, "price": null },
  "settings": { "sound": true, "voice": true },
  "free": { "tiles": [], "ring": [], "draft": null, "recipes": [] },
  "legacy": null,
  "t": 0
}
```

| Field | Type and rule | Default |
|---|---|---|
| `v` | Written as 2. On read it only selects the migration (1 means the old stand); any other number or type is treated as a version 2 object and its fields are validated | 2 |
| `chapter` | The furthest chapter reached: `c1` to `c5`, or `done` after the ending. Anything else becomes `c1` | `c1` |
| `puzzle` | The puzzle to play next (first unsolved, or the one last open). Must be a puzzle id of `chapter` or earlier; else the first unsolved | `p01` |
| `solved` | Object `{ pNN: 1 }`; unknown ids dropped; if `pNN` is solved every earlier puzzle is also marked solved | `{}` |
| `inPuzzle` | `null` or `{ id, state, rung, scene }`: `id` a puzzle id that is not yet solved or is being replayed; `state` is that engine's own state, which is passed to `engine.sanitize(puzzle, state)` and dropped if it returns null; `rung` 0 to 3; `scene` the sky scene index | `null` |
| `seenPlates` | Subset of `c1..c5` and `end` | `[]` |
| `choices.fiddler` | `null`, `gave` or `waited` | `null` |
| `choices.fiddlerPoured` | boolean; true after any glass was poured | `false` |
| `choices.coin` | `null`, `ran` or `jar` | `null` |
| `choices.coinMended` | boolean; `jar` with `coinMended` false means Bella comes back at the start of chapter 4 | `false` |
| `choices.price` | `null`, `low`, `fair` or `high` | `null` |
| `settings.sound`, `settings.voice` | booleans | `true` |
| `free.tiles` | At most 12 of `{ id, name, ways, cells }`; `cells` 64 integers 0 to 6 (anything else drops the tile); `name` one of `Sun, Wave, Lemon, Flower, Star, Fish, Moon, Boat`; `ways` 1, 2 or 4; `id` unique string up to 8 characters | `[]` |
| `free.ring` | At most 6 entries, each a tile id from `free.tiles` or `null` | `[]` |
| `free.draft` | `null` or `{ cells, ways, name }` (same rules) | `null` |
| `free.recipes` | At most 8 of `{ taster, L, S, W }`, `taster` one of `hugh, mia, daddy, olivia, mommy`, `L` 0 to 8, `S` 0 to 12, `W` 0 to 12 | `[]` |
| `legacy` | `null` or `{ days, served, shown }` (integers 0 to 9999, boolean) | `null` |
| `t` | Integer milliseconds since epoch of the last write, 0 if unknown | `0` |

Sanitizing never throws and never returns more than the table allows. Prototype keys (`__proto__`, `constructor`) are ignored by reading only the listed fields with `Object.hasOwn`. Numbers are floored and clamped; strings are matched against allowed lists; arrays are cut to their limits; any exception while sanitizing a sub-object drops only that sub-object.

**Autosave.** After every piece placed or taken back, every hint rung, a plate seen, a choice, a solve (before the tile flight), a settings change, a recipe saved, and each studio stroke (debounced 300 ms). Writes are coalesced to at most one per animation frame, flushed on `pagehide` and `visibilitychange: hidden`. A solve is saved before the animation, so a reload never loses a solved puzzle. Reload in a puzzle: the title shows "Continue: <puzzle title>" and restores `inPuzzle` exactly (pieces, hint rung, scene); the intro line is not repeated.

**Title with a save.** "Continue" (primary) shows a small painted label "Chapter 2: Noon" under it (chapter name, plus the puzzle number in the chapter) and goes to the plate not yet seen or to `inPuzzle` or to the next puzzle or to the Lane when `chapter` is `done`. "New game" asks once: the confirm scene of 6.5, voice `newgame.ask`, then `newgame.keep` (the free tiles and recipes and settings stay, `solved`, `choices`, `inPuzzle`, `seenPlates` and `legacy` are cleared, and the old story-save is overwritten, not archived). "Keep my lane" returns to the title. The title without a save (or with only free play data and settings) shows "Begin".

**Migration from v1** (the current stand, `{ v: 1, progress, day, pitcher, pendingDusk }`, or a flat progress object):

| v1 field | Becomes | Why |
|---|---|---|
| `progress.coins` | dropped | There is no currency any more |
| `progress.price` | dropped | The price choice is now the story's fair price beat |
| `progress.upgrades.*` | dropped | The shop is gone |
| `progress.badges`, `progress.seen` | dropped | Badges are gone; the pavement replaces them |
| `progress.days` | `legacy.days` | Kept only to greet a returning player once |
| `progress.served` | `legacy.served` | Same |
| `progress.opened`, `progress.fairDays` | dropped | Counters of volume |
| `day`, `pitcher`, `pendingDusk` | dropped | The day loop is gone |
| (none) | `chapter: c1`, `puzzle: p01`, `solved: {}`, `choices` null, `free` empty, `settings` defaults | A returning player starts the story at its first chapter |

If `legacy.days > 0` or `legacy.served > 0`, the c1 plate starts with `legacy.welcome` once, then `shown` becomes true. The migrated object is written back as version 2 at the first save. A v1 payload that fails to parse, is the wrong type or has no usable numbers yields a normal fresh save. Gate payloads `{"v":99,"x":[1,` (unparseable) and `{"v":2,"chapter":"zz","done":7,"progress":null}` (field validation: `chapter` becomes `c1`, the rest is ignored) must both mount to the title with "Begin".

## 9. Module plan, hook, scripts and tests

### 9.1 Files (all under `src/games/lemon-lane/` unless stated)

Pure logic (no DOM, node-testable):

| File | Responsibility |
|---|---|
| `puzzles.js` | `PUZZLES` (the `puzzles` block of section 4.3, verbatim, frozen), `CHAPTERS`, `puzzleById`, `chapterOf`, `nextUnsolved(solved)` |
| `story.js` | `STORY` lines (the `story` block, verbatim) and `L(id)` returning `{ who, text }`; throws in tests if an id is missing |
| `engines/coin.js` | `init(puzzle)`, `place(state, coin)`, `take(state, coin)`, `breakCoin(state, coin, into)`, `diff(puzzle, state)`, `level(puzzle, state)`, `solved(puzzle, state)`, `beamAngle(puzzle, state)`, `nextStep(puzzle, state)`, `enumerate(puzzle)`, `sanitize(puzzle, raw)` |
| `engines/mix.js` | `init`, `add(state, jug, ingredient)`, `remove`, `taste(puzzle, jug)` returning `sour`, `sweet`, `weak`, `strong` or `good`, `color(jug)`, `solved`, `nextStep`, `enumerate`, `sanitize` |
| `engines/tally.js` | `init`, `place(state, row, kind)`, `take`, `covered(puzzle, state, row)`, `answer(state, rowId)`, `solved`, `nextStep`, `enumerate`, `sanitize` |
| `engines/sky.js` | `weatherOf(cloud, vane)`, `jugsFor(puzzle, weather)`, `init`, `pick(state, weather)`, `setJugs(state, n)`, `ready(puzzle, state)`, `consequence(puzzle, state)` (what the morning shows), `solved`, `nextStep`, `sanitize` |
| `engines/ledger.js` | `init`, `weigh(puzzle, state, line)`, `edit(state, line, coin, delta)`, `lineDiff`, `sealed`, `solved`, `nextStep`, `sanitize` |
| `hints.js` | The ladder: `askHint(puzzle, state, rung)` returning `{ rung, line, highlight, step }`; idle wiggle schedule `createIdle({ now })` (25 s, then every 40 s, at most 3) |
| `save.js` | `SAVE_KEY`, `freshSave`, `parseSave(raw)` (sanitize, migrate v1), `loadSave(store)`, `createSaver(store)` (coalesce, flush), `derived(save)` (chapter items, lane contents, puzzle titles) |
| `tiles.js` | `STORY_TILES` (the 18 quarters), `expand(quarter, ways)`, `mirror(cells, ways)`, `GLAZES` |
| `layout.js` | `IPAD_VIEWS` (kept), `sceneLayout(kind, w, h, insets)` returning named rects (bar tiles, sign board, art anchors, controls, coin slots) in CSS px; every rect at least 64 (main 84), none clipped, none overlapping |

View layer (DOM, SVG):

| File | Responsibility |
|---|---|
| `game.js` | `mount(root, api)` (keeps the DEV shortcut `?lemon=` or `?stand=`), creates the app |
| `app.js` | The screen state machine (below), owns the save, the voice, the audio, the timers (all through `later()` with cleanup), `destroy()` |
| `ui/title.js`, `plate.js`, `counter.js` (coin scale), `jug.js`, `board.js` (tally), `roof.js` (sky), `ledger.js`, `lane.js` (rest and visit), `choice.js`, `studio.js`, `lab.js`, `grownups.js`, `confirm.js`, `chooser.js` | One scene each: `render(root, props)` returning `{ update, destroy, targets }` |
| `ui/bar.js`, `ui/board-sign.js`, `ui/buttons.js`, `ui/wipe.js` | Top bar, the sign board (text and speaker), tile buttons built on `bindPress`, the painted wipe |
| `ui/drag.js` | One input layer: pointer events, drag and tap-tap, slop, hit boxes, ghost, return tween, `onPlace(piece, target)`; used by every puzzle view |
| `art/palette.js`, `brush.js`, `filters.js`, `layers.js` (raster cache), `frame.js`, `people.js`, `props.js` (coin, scale, jug, lemon, glass, purse, bell, cabinet), `scenes.js` (per scene far, mid, near builders and `LIGHTS`), `tile.js` (tile renderer), `icons.js` | Section 6 |
| `sound.js` | Rewritten effects and beds, music (section 7), same helpers |
| `speech.js` | Unchanged |
| `meta.js` | New hub tile (6.10) |
| `game.css` | All game CSS: tokens, buttons, frame, sign board, layout of bars, `@media (orientation: portrait)`, reduced motion |
| `test-hook.js` | `installTestHook(app)` for `window.__sparkleTest` |

Other repo files: `src/style.css` (new `@font-face` for Pacifico and Andika, reset only; delete the wood tokens), `public/sw.js` (REQUIRED fonts), `public/fonts/*`, `public/favicon.svg`, `public/manifest.webmanifest`, `index.html`, `scripts/make-icons.mjs`, `README.md`, `package.json` (remove `matter-js`, run `npm uninstall matter-js`), `scripts/play.mjs`, `docs/verify-design.mjs` (kept, still passing, its checks reused by tests). Delete: `toys.js`, `play.js`, `view.js`, `art.js`, `logic.js`, `lines.js`, `src/kit/wood.js`, `src/kit/physics.js` and their tests. Do not touch: `public/voice/**`, `src/voice/**` (only the narrator line `'lemon-lane'` in `NARRATORS` may be re-tuned), `src/audio.js`, `src/gesture.js`, `src/guards.js`, `src/pwa.js`, `src/sound.js`, `vercel.json`.

### 9.2 Screens and flow

`screen` is one of: `title`, `confirm`, `chooser`, `grownups`, `plate`, `puzzle` (with `phase`: `play`, `solved`), `choice`, `rest`, `lane`, `studio`, `lab`. Flow: title, Begin or Continue, plate (first time per chapter), puzzle p(n), solved (tile laid, "Next"), puzzle p(n+1) ... the last puzzle of a chapter, then the chapter's closing story beat (fiddler, stray coin, price), then `rest`. `rest` offers stay (go to `lane`), next (the plate of the next chapter) and free (`chooser`). Home always calls `onHome`. Pressing Back (the "Lane" tile's return) goes to the previous screen with its state.

Transitions use the painted wipe. Every timer, tween and listener is registered with the app and released in `destroy()`. When the page is hidden, loops pause. `hushPointers(500)` is called after each scene change (the existing ghost-tap guard).

### 9.3 `window.__sparkleTest`

Installed in every build (also production). It never changes the game; it only reads. It returns plain data, never DOM nodes:

```
window.__sparkleTest = {
  v: 1,
  state(): { screen, phase, inputReady, chapter, puzzleId, kind, solvedCount, solved: ['p01', ...], hasSave, choices,
             line: { id, who, text }, voice: bool, sound: bool, rung, engine }   // engine: kind-specific, e.g. coin {dish: [2,2], purse: {1:3,2:1}, diff: 1, level: false, slots: null}
  solution(): [ { do: 'place', coin: 2 } | { do: 'break', coin: 2 } | { do: 'add', jug: 0, what: 'lemon' } | { do: 'token', row: 'tue' } | { do: 'pick', weather: 'sun' } | { do: 'jugs', n: 3 } | { do: 'weigh', line: 1 } | { do: 'press', button: 'primary' } ... ]   // the nearest steps from the current pieces, from engine.nextStep
  targets(): { [name]: { x, y, w, h } }   // viewport pixels, center-based x and y; only for things on screen now
  lines(): number    // count of story lines (for tests)
}
```
`inputReady` is false while a scene is changing (the painted wipe, the 500 ms `hushPointers` guard, the tile flight) and true when a tap will be accepted; scripts wait on it after every scene change. Target names (stable): `btn:begin`, `btn:continue`, `btn:new`, `btn:free`, `btn:lane`, `btn:grownups`, `btn:home`, `btn:confirm-yes`, `btn:confirm-no`, `plate:next`, `plate:skip`, `btn:primary` (the 84 px action: Hand it over, Pour, Ready, That's my answer), `stamp:ok`, `stamp:no` (ledger), `btn:next`, `btn:hint`, `btn:undo`, `btn:tipout`, `btn:sound`, `btn:voice`, `btn:stay`, `btn:nextchapter`, `btn:freeplay`, `choice:a`, `choice:b`, `choice:c`, `dish`, `pan:left`, `pan:right`, `cabinet`, `coin:<value>:<index>` (index within its row, left to right), `ing:lemon`, `ing:sugar`, `ing:water`, `jug:<i>`, `taste:<i>`, `basket:whole`, `basket:half`, `row:<id>`, `token:<weather>`, `shelf:stand`, `shelf:pantry`, `line:<i>` (ledger rows), `tile:<n>`.
Test hook dev-only shortcut for the engineer: `?lemon=c3` etc. (section 9.5).

### 9.4 `scripts/play.mjs`

The gate imports `play({ page, shot, reload, assert, tap, drag, viewport, browser })` and needs `{ solved >= 2, continued: true, reset: true }`. It must be fast (about one minute a cell, four cells in six minutes), use only `page.mouse` (via `tap` and `drag`), never tap Home (`onHome` leaves the origin and the gate fails on off-origin requests), never wait for speech (`.onnx` and `.wasm` are blocked in the gate, so the voice falls back or stays silent) and never rely on time beyond short waits. Plan:

0. After every `tap` that changes the scene (and after every `reload`), wait: `await page.waitForFunction(() => window.__sparkleTest?.state().inputReady)`. The 500 ms hush guard and the 600 ms wipe would swallow a tap sent at the moment `screen` flips.
1. `await page.waitForFunction(() => window.__sparkleTest?.state().screen === 'title' && window.__sparkleTest.state().inputReady)`; `shot('title')`. Assert `hasSave` false and a `btn:begin` target exists. `tap` it.
2. In `plate`: `tap` `plate:skip`. Wait for `screen === 'puzzle'`, `puzzleId === 'p01'`; `shot('p01-start')`.
3. p01 by **drag**: for each `place` step in `solution()`, read `targets()` and `drag` from the first free coin to `dish`; once, use **tap-tap** (`tap` the coin, `tap` the dish) to prove both paths. Assert `engine.level` true; `shot('p01-level')`; `tap` `btn:primary`; wait for `phase === 'solved'`; `shot('p01-solved')`; `tap` `btn:next`.
4. p02: place one coin by drag; `await reload()`; wait for title; `tap` `btn:continue`; assert `puzzleId === 'p02'` and `engine.dish.length === 1` (the pieces were restored; this also proves **continued**); finish p02 the same way; `solved` is now 2.
5. `await reload()`; assert the title offers `btn:continue` (and `btn:new`); `tap` `btn:new`; assert `screen === 'confirm'`; `shot('confirm')`; `tap` `btn:confirm-yes`; assert `state().solvedCount === 0` and `chapter === 'c1'` (**reset**).
6. Return `{ solved: 2, continued: true, reset: true }`.
Screens captured with `shot(label)` give the gate's screenshot set; the engineer also extends it with `shot` calls at each puzzle kind's first screen for the look-and-improve rounds (not required by the gate).

### 9.5 Tests (`npm test`, node:test)

- `test/lemon-lane-design.test.js`: imports `puzzles.js`, `story.js`; for every puzzle the stored solution is valid and among `engine.enumerate(puzzle)`; solution counts equal the table in 4.2; three hints; every line at most 12 words, a known speaker; every `L('...')` id used in `src` exists (grep); the six strands and five kinds are covered; the last two puzzles have `diff >= 8`; p11 has no solution without `swap`; p17's naive rule differs from the truth; p18's totals agree while two lines tip.
- `test/lemon-lane-engines.test.js`: per engine: init is not solved; every operation on junk input returns the state unchanged and never throws; `nextStep` applied repeatedly from the start and from 50 seeded random partial states reaches `solved` (at most 40 steps); no state is a failure (nothing returns an error or a lost life); coin `beamAngle` matches 3.2 and is zero exactly at level; mix `taste` returns balance verdicts before strength verdicts (a table of 20 jugs); tally `covered` and the half rule; sky `weatherOf` table; ledger weighing finds exactly the two bad lines.
- `test/lemon-lane-save.test.js`: round trip; every junk payload (`null`, empty, `{`, `[]`, `"x"`, `{"v":99,"x":[1,`, `{"v":2,"chapter":"zz","done":7,"progress":null}`, huge numbers, wrong types, `__proto__`) yields a valid save and never throws; v1 migration table row by row; `inPuzzle` with a bad id or bad state is dropped; tiles with bad cells are dropped; limits (12 tiles, 6 ring, 8 recipes); a store whose `getItem` and `setItem` throw still returns a playable fresh save; coalesced saver writes once per flush.
- `test/lemon-lane-layout.test.js`: for every entry of `IPAD_VIEWS` plus `[390, 844, ...]` and each scene kind, `sceneLayout` rects are inside the safe area, at least 64 px (main 84), 72 for bar tiles, do not overlap, and label boxes do not touch.
- `test/lemon-lane-art.test.js`: `brush` functions are deterministic and valid; `STORY_TILES` are 18 distinct 4 by 4 quarters over the six glazes; `mirror` is symmetric; `people.person` returns markup for every cast id and state without an external URL; no `http` in any art string; palette tokens are valid hex; `src` has no `matter-js` import and no `Fredoka`.
- `test/lemon-lane-sound.test.js`: every effect runs on the fake audio of `test/voice-fakes.js` without throwing; the cap of 5 voices holds; `Sound off` plays nothing.
- Kept unchanged: `kit-motion`, `kit-touch`, `press`, `audio-session`, all `voice-*`.
- The gate (`node /Users/personal/git/sparkle-studio/qa/gate.mjs lemon-lane`) after `npm run build`: four cells (Chrome 1024 by 768 and 768 by 1024; WebKit the same), broken and throwing storage, service worker offline, COEP header.

Dev shortcuts (only in `import.meta.env.DEV`, name `lemon` or `stand` in the query): `c1` to `c5` (chapter with all earlier puzzles solved), `p01` to `p18`, `rest`, `lane`, `studio`, `lab`, `end`, `grownups`, `fiddler`, `coin`, `price`, `confirm`. Production ignores them.

### 9.6 Build order (commit plan; one real step per commit)

1. Fonts, `style.css`, `sw.js`, delete Fredoka; manifest, index.html, theme colors. 2. `npm uninstall matter-js`; delete toys, kit/wood, kit/physics and old tests. 3. `puzzles.js` and `story.js` from the doc blocks, with the design test. 4. `engines/coin.js` and its tests; 5. `mix.js`; 6. `tally.js`; 7. `sky.js`; 8. `ledger.js`; 9. `hints.js`. 10. `save.js` with migration and tests. 11. `tiles.js`. 12. `layout.js` and test. 13. `art/palette.js`, `brush.js`, `filters.js`, `layers.js` and tests. 14. One commit each for people (Audrey, then each cast member, then Rosa, Tomas, Limone), and each state group. 15. `props.js`: coin, scale, jug, lemon, glass, purse, cabinet, bell. 16. `frame.js`, buttons, sign board, top bar, wipe, `game.css` (landscape then portrait). 17. `drag.js`. 18. Scenes in order: title, plate c1, coin counter, then screenshot round 1; jug; board; roof; ledger; lane; choice; studio; lab; grown-ups; confirm; chooser; each followed by a screenshot look and a tuning commit (at least four full rounds). 19. `app.js` wiring: flow, save, choices. 20. `sound.js` sounds, beds, music. 21. `test-hook.js` and `scripts/play.mjs`. 22. Icons, favicon, hub tile, README. 23. Gate, fix, and final tidy (dead code, tests). Chapter by chapter the plates and beats are one commit each.

### 9.7 Budgets and checks

JS about 120 kB gzipped (no dependencies besides the code), far under the 900 kB limit. First paint: the title shows a CSS gradient sky and the sign immediately; layer rasterization runs after, and the title never waits on fonts (`swap`). Raster cache at most 2 scenes. All SVG ids are scoped per scene to avoid collisions. The gate's layout check warns about any `button` under 60 px: every control is a `button` of at least 64 px with an accessible name; coins are buttons (hit 64) and the dish, scale and jug are `role="img"` regions with `aria-label` that change with state ("Scale: the dish side is lower by 2"). The line is in an `aria-live="polite"` element. Color is never the only cue: coins carry numerals, taste has face plus words, rows have strokes plus glasses.

## 10. Notes on the gate and on risks

- The gate (`qa/gate.mjs`) needs no change for this design. It runs the four cells at once against one preview server, so the title must be fully painted within about a second even under that load: the title's CSS gradient sky and the sign appear at once, the rasterized layers fade in as they finish (never a blank frame), and all heavy art for later scenes is built on first use, not at load.
- The gate writes junk to every `sparkle-...` literal under `src/games/lemon-lane`; the design has exactly one (`sparkle-lemon-lane`), and `test/lemon-lane-save.test.js` asserts that by grepping.
- The gate flags any `button` or `a[href]` under 60 px and any off-screen one, per screen it passes through (title and the final screen); the plan keeps every control at least 64 px, including the Grown-ups tile (64) and the coins (64 hit box).
- `play.mjs` never taps Home: `onHome` navigates to the hub URL, which is an external request and fails the cell.
- The voice model download (`.onnx`, `.wasm`) is aborted by the gate; `createSpeech` already falls back to the system voice or silence and never rejects. The game must never wait for speech to finish before it enables a button.
- Known trade-offs chosen deliberately: Rosa and Tomas share the narrator's voice because `src/voice/**` is closed; Hugh, Luke and Tristan share a preset; a puzzle can have only one solution when the idea needs it (p03, p07, p10, p12, p13, p14, p16 to p18), and eight puzzles have several.

## 11. Build notes: where the build differs from the design above

These are the places where building the game showed a flaw or a better way. Everything else was built as written.

- **p11 had dead ends.** Breaking the five into smaller coins, or breaking both coins, could leave no way to pay six in three places, and "Show me" would have had no step to offer. Fix: the cabinet's break is reversible (`unbreak`, and the Undo tile reverses every move). `nextStep` for coins searches the small state space and may return `unbreak`; the test "from 50 seeded random partial states every puzzle reaches solved" proves no state is stuck.
- **A jug that tastes right but holds too few or too many cups** (p13 needs exactly nine) first answered "Taste it first", which would have confused her. Three new lines say what is true: `mix.more`, `mix.less`, `tally.look`.
- **Picture rows under the jug** became three chips (a picture and a numeral each; tapping one takes a unit out). Rows of loose pictures would not fit the counter at 64 px a target.
- **Rows on the slate** are already side by side, so the "drag a row beside another" idea was dropped; the hint still says "Lay the rows side by side" only as a reading hint. In p14 a tap on a row label or on a glass chooses the answer once every row is covered; Undo takes glasses back.
- **The scale is bare** (a first build hid it under a cloth, which read as an unexplained blob): it simply stays empty and level until she has judged the sale. The stamps stand under the pans, not beside the tape row, where they would have covered the left pan.
- **The weather mornings** have three new lines (`sky.short`, `sky.extra`, `sky.other`) so a wrong choice is described kindly and exactly.
- **Sound and Voice tiles** show their state with a crossed icon and a dimmed tile, plus `aria-pressed`, rather than a cobalt face (the icons are drawn in cobalt).
- **The Tile Studio** paints on cells of at least 88 px in four ways and two ways at 1024 wide, and about 56 px when the whole 8 by 8 is hers (the board is one painting surface, not 64 buttons). The Grown-ups tile is 132 by 64 so that its word fits at 18 px.
- **Chapter 5 asks about the fair price at its start** through the plate sequence (`c5`, the price choice, `c5b`) instead of a tap on the stand's sign later.
- **Plates** use a farther, smaller counter so that people stand on the cobbles in front of it.
- **Commit trailer.** The task text asked for "Claude Opus 5.6", while the session's attribution reminder, which the earlier design commits also follow, names "Claude Sonnet 5.5". The commits of round 3 up to "p14: tapping a bundle of five strokes" carry the task's line; every commit after them, and the first two rounds, carry the reminder's. History was not rewritten.

## Round 2 changes (what the build now does)

- **New game** asks on a picture: "Keep my lane" sits where New game was and is the primary tile; "Start again" is on the far side and needs a 0.7 s held press, 2 s after the scene appears. Taps never erase a save.
- **Phones (width under 500)**: the picture is fitted to the width, never cropped; the sky and a tiled wall are painted out above and below it from the picture's own edge colours.
- **Plates** are one picture per chapter (`art/plates.js`): quay steps and boat, arched door, market stalls, lantern lane, night lane, and the supper table, each with a foreground layer in front of the figures.
- **People** are drawn with their own height, shoulders, head, hair, clothes and stance; arms bend, hands have fingers, faces turn. The thirsty face is a sad (inner brows up), never an angry one.
- **Light**: hard cobalt-violet shadows (`P.cast`), a solid lemon sun with a hard halo, a thinner wash.
- Continue asks again a choice that was quit in front of, and shows the ending if it was not seen; "c5b" is saved; the soft pause counts every resting scene; the lane starts bare; Hand it over is written before the animation.
- p08 is now "Change for a Ten" (price 6, paid 10, a two-place dish: two 2-coins). The fair price slip says a jug costs six coins, so two coins a glass exactly pays for it.

## Round 3 changes (what the build now does)

- **Resting scene.** In landscape the three choices stand in a column at the right and the sign board sits at the bottom left; the board fades about nine seconds after its lines are said, so the whole pavement shows. Audrey stands whole and large in front of her stand (about a third of the screen height); the neighbors stand in two calm rows, at most five, the ones who built the new thing first (`REST_FOCUS` in `ui/lane.js`); the pavement is about twice as big. The ch 1 line names Luke, who wears the striped shirt. The label is "Play again". Continue after a finished chapter whose next plate is unseen goes to that chapter's resting scene first.
- **Chapter sign.** The banner and the 18-slot strip are one painted sign on two cords: the chapter's name and its own tiles (pale slots, the story tile once solved).
- **Mending.** The heavy jar on the counter is tappable (ring and bobbing arrow) and gives the silver coin back; so is Bella on the lane, and a "Give it back" tile on every lane and rest screen while the coin is still in the jar; the ending plate adds `end.c1` with the same button. The fiddler's glass has the same ring. A plate waiting on a mend hides Skip.
- **Picture graph** is a wooden chalkboard with a ledge, chalk and eraser; each row has a gutter for its name, and the number its strokes make in chalk beside them.
- **Title.** The "Chapter N: Name" chip is measured; the four tiles are wider; in portrait Audrey, the sign and a close cluster of crate, jug, glasses and cat share the counter; Grown-ups sits beside Home on a tall tablet.
- **Free play.** The tile box is positioned (it was not), Clear and a "New tile" thumb start a new tile, the Lab draws recipes as a lemon, a spoon and a cup with numerals, and a full recipe box asks which to put away. The two doors hang as shop signs on cords. Back from the Studio or the Lab returns to the chooser.
- **Counting by fives (p14).** Tapping a bundle of five chalk strokes fills that row's glasses up to the end of the bundle; the strokes the glasses cover are still circled in cobalt chalk, so the board shows what was taken.
- **Hints and help.** The hint ring is cobalt with a white glow and Limone looks; after six still seconds on the first of each new kind of material a quiet ring marks the first piece to move. The sky clue stays circled in chalk after a morning that did not match.
- **Light.** A hot yellow sun inside a thin orange ring, deliberate clouds in the sky, hard cast shadows under the scale and the jugs, a warm lamp over the night counter, a warm pool on the night plates and a lit lantern on the roof.
- **Missed evening.** The evening returns clean (no weather, no jugs) with its clue circled in chalk, so she reads the sky again rather than mending one part by luck.
- **Portrait counters.** The people behind the counter are about a fifth bigger in portrait (`fig` 1.5), so faces, not a wide empty counter, carry the picture.
- **Lane and rest.** On the lane and at rest the neighbors stand round the pavement, never on it (`LANE.*.lane` and `LANE.*.rest.slots`); the sign board of a rest scene returns for every later line.

## Round 4 changes (what the build now does)

- **Children look like children.** `PEOPLE[id].kid` (Audrey, Mia, Olivia, Bella, Luke, Hugh) draws a wider, rounder head (`HEAD.rx + 5`, `ry - 2`) which sits 9 units lower on the shoulders (a short neck), with the face features 4 units lower, eyes 14 percent bigger, brows lowered and warm brown, fuller cheeks, and no eyelash wings (`lash` is for grown-ups only). Audrey's ponytail is a full tail gathered high at the back with a hair tie and a cobalt bow (`class="tail"` in the back-hair layer), the same on every screen because every screen draws her through `person('audrey')`. The girls in dresses wear cream leggings (`leggings`), the boys long trousers; nobody has bare thighs. Tests: `lemon-lane-art.test.js`.
- **New game** is a picture: Audrey whole in front of the stand, the old lane packed into a wooden box (`PR.packedCrate`: story tiles standing in it, the awning folded on top, Limone asleep on it), a new sign in the stand, the awning's striped shadow across the cobbles. Nothing is crossed out.
- **Free play chooser**: the Tile Studio (an easel with four tiles) and the Stand Lab (a bench with the brass scale) are things on the lane, each a whole button with its name on a small sign; Audrey and Limone stand between them. `play.mjs` checks both are whole on the screen, apart, and at least 120 px.
- **Tall lane and resting scene**: a pot of bougainvillea and Rosa's lemon barrow stand beside the pavement (`laneForeground`); the portrait pavement is narrower (x 130 to 690 at the near edge) to leave them their corners, and a test keeps the tiles clear.
- **Lantern Supper on a tall screen**: four swags of lanterns down the sky, each with a small halo (`lantern(..., halo)`), where one smear of light was.
- **Reading the sky (p16, p17)**: the book, the weather tokens, the Tomorrow frame, the pantry and the shelf stand on one lamp-lit roof table (`LAY.*.table`); `roofBoxes(o)` names their boxes and a layout test keeps them apart and on the table. The vane's post stops at the table.

## Round 5 changes: every window shape (what the build now does)

Controls and words belong to the window; only scenery belongs to the picture. At 1024x768, 768x1024, 1180x820, 1440x900, 1920x1080, 2560x1080, 600x1400, 390x844, 844x390 and 667x375 every touch is whole, at least 60 px (56 on a phone on its side), apart from the others and clear of the words. `test/lemon-lane-fit.test.js` and `test/lemon-lane-geom.test.js` hold this for all ten shapes; the geometry is pure.

- **The picture is never cropped** (`ui/fit.js`, `stageFit`). A window within three percent of the picture's own shape is covered as before; any other window shows the whole picture, fitted, and carries on beside it (or above and below it) in a tiled wall. A tall window hangs the picture just under the buttons (`COMPACT_TOP`).
- **A phone on its side** (height under 480, wider than tall) has its own arrangement: a rail of tiles (64 wide, 56 high) down each side, the chapter sign at the top between them, the line on a slimmer sign board at the bottom (the speaker's name stands inside it), and the picture at 0.56 of its size. The lane and the resting scenes hang their line at the top so the whole pavement shows. `layout.js` (`compactLayout`) names every rectangle; `play` is the free space for the pieces of a puzzle.
- **Pieces in window pixels.** Where the picture is shown smaller than 0.8 (0.62 for the jug) a puzzle's pieces are not laid out in the picture's units but in pixels, inside `play`, and handed to the views in the picture's units: the purse and till (`ui/geom.js`, `purseGeom`), the jug puzzles (`ui/mixgeom.js`), the roof (`ui/roofgeom.js`), the chalk board (`ui/tallygeom.js`). Pieces keep their drawn look; their touch areas are at least 62 px.
- **What changed in the way things are touched.** The coins in a dish or a pan are pictures: the dish (or pan, or row of the chalk board) is the one thing to touch, and a touch with nothing in the hand takes back the coin or glass nearest the finger. On a small window Rosa's book is a button that opens a page over the roof table; the tape of sales is a grid to choose from and a chosen sale opens as the scale with its stamps and the till ("Sales" goes back). The Tile Studio, the Stand Lab, the title and the free-play doors have their own rails on a phone on its side.
- **Audrey** has a glad resting face on every screen: gently raised brows and a full smile (`GLAD` in `art/people.js`); her counting, pouring and thinking faces keep them.
- **What is not changed.** The lane's hot spots (people, awning, tree, vine, bench, fountain, lanterns, the pavement tiles) are scenery you can tap to hear what it is: they overlap each other as the picture does and are not held to the touch rules; the pavement tiles of the lane are under 56 px high on a phone on its side.
