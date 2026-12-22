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

## 2. Story bible

### 2.1 Chapters, places, light

One long day in a village on a Mediterranean coast. The tale runs dawn to night, so each chapter has its own place, time and weather (bible: vary the set). "Strong noon shadows" is the signature of the world: every daytime chapter has hard, cobalt-violet cast shadows; their length and direction change with the hour (section 6.3).

| Ch | Name | Place | Time and light | Weather | New idea (one) | Puzzles |
|---|---|---|---|---|---|---|
| 1 | First Light | The harbour steps at the sea end of the lane; the stand, a stone quay, fishing boats | Sunrise, sun low on the left, long shadows to the right, rose-gold wash, mist on the water | Calm, a little mist | A scale tells you when an amount is exactly right | p01 to p03 |
| 2 | Noon | The middle of the lane under a white wall with an arched blue door | Sun overhead, short black-violet shadows straight below objects, white-hot sky, sea sparkle | Clear and hot, cicadas | Taste tells you what a jug needs (sour needs sugar); people differ | p04 to p07 and the fiddler |
| 3 | Market Afternoon | The harbour square: boats in, striped stalls, flags, a crowd | Late afternoon gold, sun low on the right, long shadows to the left | Breezy, scattered cumulus clouds, flags stream | Change: count up from the price to the coin that was paid | p08 to p11 and the stray coin |
| 4 | Lantern Eve | The upper lane and the little square with a dry fountain basin; paper lanterns on strings | Sunset behind the hills, orange to violet sky, lanterns glowing, long soft violet shadows, first star | Still and clear | A recipe grows by doing the same to every part; a picture graph | p12 to p15 and the fair price |
| 5 | Count Twice | The roof terrace, then the stand under a lamp | Night, moon high on the right, silver sea, warm lamp light on the counter | Thin cloud arriving from the sea, wind rising | Reading signs to predict; checking every line | p16 to p18 |

Chapter plates (the short illustrated openings) are full-screen illustrations of the chapter place with Zia Rosa, Audrey and the visitor of the chapter, 2 to 7 lines each, tap to advance, a skip arrow in the lower right (84 px), and the narrator sign board at the bottom (section 6.6).

### 2.2 Cast

All names, hair colours and pronouns come from `src/cast.js`. Skin is `SKIN` for everyone. Voices are the existing `SPEAKERS`.

| Who | Role | Voice (`who`) | Look in this game |
|---|---|---|---|
| Audrey | The player. Seen behind the counter, hands visible, in every puzzle | `audrey` | Lemon-yellow sundress, cobalt-and-white striped apron, high ponytail (`#E2BD5F`) with a cobalt bow, bare feet in sandals |
| Zia Rosa | Owner of the stand, away until night (invented; not a cast member) | `narrator` voice, shown as "Rosa" | Tall, silver bun with a coral flower, terracotta dress, white apron with a tile print, big warm hands |
| Mia | Customer, sweet tooth (ch 1, 2, 4) | `mia` | Long black hair, turquoise sundress, straw hat |
| Luke | Customer, buys with big coins (ch 1, 3) | `luke` | Swept dark hair, navy striped boat-neck shirt |
| Olivia | Customer (ch 1, 3) | `olivia` | Pale blonde bun, coral dress, white sunhat |
| Hugh | Taster of the sour jug (ch 2) | `hugh` | Short auburn hair, sailor collar, bucket hat |
| Bella | Customer who overpays (ch 3, 4) | `bella` | Long chestnut hair, pink dress, a basket |
| Tristan | Teen of the lane, says "charge more" (ch 4) | `tristan` | Sandy short hair, cap, rolled trousers |
| Daddy | Brings the note, likes strong sour (ch 2, 4) | `daddy` | Blond short hair, straw hat, white shirt, sleeves rolled |
| Mommy | Appears at the supper and in the lane (ch 4, 5) | `mommy` | Light-brown long hair, wide linen hat, cobalt dress |
| Tomas | Old fiddler with no coin (invented; ch 2 on) | `narrator` voice, shown as "Tomas" | Lean, white moustache, flat cap, waistcoat, fiddle |
| Limone | The stand's cat; the helper. Never speaks | none | Orange and white, curled on the counter |

Rosa and Tomas use the narrator voice because `src/voice/**` cannot be edited (only the narrator entry); their lines are always shown in a speech cloud with a name plate so that nobody confuses them with the narrator (narrator lines sit on the sign board). Hugh, Luke and Tristan share a voice preset in `CAST_VOICES`; that is accepted.

### 2.3 How the virtue shows in play (honesty and generosity)

The story never states the moral. It is in what her hands do and what the lane looks like afterwards.

1. **Count twice (honesty as method).** Every scale puzzle has two checks: the beam and, when she presses "Hand it over", the customer counts the coins aloud with her. Nothing is hidden; the material cannot be cheated, only completed.
2. **A thirsty man with no coin (generosity), end of ch 2.** Real choice with two equal buttons. Gives: he plays under the flowers and the lane fills with music (a looping tarantella, section 7) from then on. Asks him to wait: he sits mute under the flowers, a glowing glass stands on the counter in every later stand scene, and tapping it at any moment pours the glass and starts the music. Mending is a good act with no penalty; Rosa notices at the ending if it was never done and gives Audrey the glass to pour.
3. **A silver coin that is not hers (honesty), end of ch 3.** Real choice. She runs after Bella (a short animated walk, 3 seconds, Bella's glad face) or puts it in the jar (the jar clinks heavy). In the second case Bella comes back in chapter 4 looking at the ground, and the single button "Give it back" mends it.
4. **A fair price on a busy night (honesty and fairness), ch 4.** Three sign tiles: 1 coin, 2 coins, 6 coins. Rosa's slip shows what a jug costs. Fair (2) fills the queue; 6 thins the queue and Mia says it is a lot; 1 is happy but the jar stays light. Whatever she picks she can repaint the sign by tapping it until the end; Rosa asks once at the start of chapter 5 "Is that a fair price, do you think?" and the same three tiles open again.
5. **Her own mistake (honesty), ch 5.** The tape and the till agree, so nothing looks wrong. She counts twice anyway, weighs each sale and finds two small mistakes (one customer short of change, one given a coin too many). She puts both right by going back to the scale. The mending is the final puzzle.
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
  "lines": {
    "title.tap":     { "who": "narrator", "text": "Lemon Lane." },
    "newgame.ask":   { "who": "narrator", "text": "Start the story again? The old lane will be put away." },
    "newgame.keep":  { "who": "narrator", "text": "Your own tiles stay." },
    "home.hint":     { "who": "narrator", "text": "Your lane is saved." },

    "c1.1": { "who": "narrator", "text": "Lemon Lane runs down to the sea." },
    "c1.2": { "who": "narrator", "text": "At the bottom stands Zia Rosa's lemon stand." },
    "c1.3": { "who": "rosa",     "text": "Audrey, I must fetch lemons from the harbour." },
    "c1.4": { "who": "rosa",     "text": "Mind the stand for me. I will be back by supper." },
    "c1.5": { "who": "rosa",     "text": "Remember my rule. Count twice. Say true." },
    "c1.6": { "who": "audrey",   "text": "I will." },
    "c1.7": { "who": "narrator", "text": "Mia comes down the lane. She is the first." },
    "c1.rest.1": { "who": "narrator", "text": "Mia helps you hang the striped awning." },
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
    "c2.f.wait.3": { "who": "narrator", "text": "He sits under the flowers. His fiddle stays quiet." },
    "c2.f.later.1": { "who": "audrey", "text": "Here. A glass for you." },
    "c2.f.later.2": { "who": "tomas",  "text": "Thank you. Now I can play." },
    "c2.rest.1": { "who": "narrator", "text": "Mia and Olivia plant a bougainvillea by the wall." },
    "c2.rest.2": { "who": "narrator", "text": "Pink flowers climb up the white wall." },

    "c3.1": { "who": "narrator", "text": "In the afternoon the boats come in." },
    "c3.2": { "who": "narrator", "text": "The harbour is busy. Everyone pays with big coins." },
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
    "c4.p2": { "who": "narrator", "text": "Rosa's slip says: a jug costs two coins. It makes three glasses." },
    "c4.p3": { "who": "narrator", "text": "Choose the price for a glass." },
    "c4.p.fair.1": { "who": "audrey", "text": "Two coins. That pays for the lemons." },
    "c4.p.fair.2": { "who": "narrator", "text": "The queue grows long and cheerful." },
    "c4.p.low.1":  { "who": "audrey", "text": "One coin for a glass." },
    "c4.p.low.2":  { "who": "narrator", "text": "The queue is happy. The jar stays light." },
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
    "end.2": { "who": "narrator", "text": "Every neighbour has a glass." },
    "end.t1": { "who": "rosa",    "text": "Someone here is still thirsty, Audrey." },
    "end.t.btn": { "who": "narrator", "text": "Pour a glass" },
    "end.t2": { "who": "tomas",   "text": "Thank you. Now I can play." },
    "end.3": { "who": "rosa",     "text": "This stand needs two names now." },
    "end.4": { "who": "narrator", "text": "Rosa paints: Rosa and Audrey." },
    "end.5": { "who": "rosa",     "text": "Count twice. Say true. You did both." },
    "end.6": { "who": "narrator", "text": "Lemon Lane is a little brighter tonight." },

    "rest.stay":  { "who": "narrator", "text": "Stay and look" },
    "rest.next":  { "who": "narrator", "text": "Next chapter" },
    "rest.free":  { "who": "narrator", "text": "Free play" },
    "rest.again": { "who": "narrator", "text": "Play a chapter again" },
    "rest.pause": { "who": "narrator", "text": "Limone is yawning. This is a good time to rest your eyes." },

    "early.coin":   { "who": "narrator", "text": "The scale is not level yet. Look at the beam." },
    "early.mix":    { "who": "narrator", "text": "Taste it first. Tap the spoon." },
    "early.tally":  { "who": "narrator", "text": "Some chalk strokes are still uncovered." },
    "early.sky":    { "who": "narrator", "text": "Choose the sky and the jugs first." },
    "early.ledger": { "who": "narrator", "text": "Some sales still tip the scale. Weigh each one." },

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
| Thirsty fiddler | End of ch 2 (after p07) | `c2.f.give` then `c2.f.give.1-3` | `c2.f.wait` then `c2.f.wait.1-3` | A glowing glass on the counter in every stand scene until poured (`c2.f.later.1-2`); Rosa's `end.t1` and the button `end.t.btn` if still not poured at the ending | Music in the lane (A, or after the mend); a mute fiddler under the flowers (B) |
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
  Movement under 24 px between down and up is a tap (`TAP_SLOP`). Multi-touch: each pointer id carries one piece.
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
- **Level.** At exactly zero the beam settles flat, the pointer glows lemon-yellow, a two-note bell plays (E6 then G6, 160 ms each, quiet) and the "Hand it over" tile lights up (full colour; before this it is drawn at 60 percent opacity but still pressable).
- **Dish with places.** Some puzzles limit the dish to `slots` coins. The dish is drawn with that many round hollows; a coin snaps into the next free hollow. More than that is refused by the shake above.
- **Cabinet (p11 only).** A small tile-fronted coin cabinet at the left of the counter with the picture "one coin into small coins". Dragging a coin onto it (or tap, tap) opens a fan of the ways to break it (every multiset of smaller denominations of the same total, at most 4 choices drawn, each as a row of small coins); tapping a choice swaps the coin for those coins in the purse or till. A coin once broken can only be swapped back by Undo. Value is always the same, which is the lesson ("a five is two, two and one"); the cabinet shows "5 = 2 2 1" with the numerals.
- **Hand it over.** If level, the customer counts the coins aloud with her (the dish coins glow one by one, 300 ms apart, a ping each), coins slide to the till (pay) or to the customer's hand (change), the customer gets the goods and the glad state, then done line, tile. If not level, the beam wobbles twice, the scale pointer pulses, and `early.coin` is spoken; nothing is lost.
- **p18 weighing.** See 3.6.

### 3.3 Lemonade jug (p04 to p07, p12, p13)

Material: a tall glass jug with a painted water scale (marks at every cup, 1 to 12), a crate of lemons, a bowl of sugar with a spoon, a ewer of water with a measuring cup, a squeezer. A taster (customer) stands at the right and a tiny tasting cup stands by the jug. The taste card (a tile-framed card on the wall, p05 onwards) shows the customer's taste as pictures: `ratio [a, b]` as `a` lemons beside `b` spoons, and `cpl` (cups per lemon) as one lemon beside `cpl` small cups. Rosa's card (p04, p12, p13) shows one jug of the recipe in pictures: 1 lemon, 1 sugar spoon (or 2), 3 cups.

- **Adding.** Drag or tap, tap: a lemon from the crate onto the jug (it is cut, squeezed, a drop falls, the half skins sit on the saucer, 700 ms); a spoon of sugar (a white pile spins in); a cup of water (the water level rises exactly one mark, 600 ms). Each unit is one step. The jug mirrors its contents in three picture rows under it (lemon pictures, spoon pictures, cup pictures); tapping a picture takes that unit out again (level or colour falls). Supplies in crate, bowl and ewer are limited by `cap` (a crate holds as many lemons as `cap.L` minus what is in the jug); an empty crate wobbles when tapped and stays empty; this is the "limited supply" of p07.
- **Colour is strength.** Liquid colour is linear in `L / W` from `#F7F0B8` (0) to `#F3D34A` (1 lemon per 3 cups) to `#E8B820` (1 per 1.5 cups), clamped. Sugar adds clear cloudy swirl `#FFFFFF` at 25 percent that settles to nothing in 1.2 s. So strength can be seen without tasting.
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
- **Sum (p15).** Two finished rows (Tuesday: three whole glasses and one half; Wednesday: two whole) sit above a third row "Tonight" with an empty lane. Tuesday and Wednesday's strokes are joined in one long tally under "Tonight" (7 and 4 strokes with a plus sign between them, circled as she covers them). Tokens: whole glass (two strokes) and half glass (one stroke). Any combination of whole and half glasses covering all eleven strokes exactly solves it; two half glasses placed next to each other glow once and a soft "ting" notes that they make a whole (no auto-merge).

### 3.5 Sky and stand (p16, p17)

Material: the roof terrace (ch 5): a rooftop weathervane on the right, the sea and sky window in the middle, Rosa's weather book open on a stool at the left with three pictured pages (puffy cumulus, grey stratus, tall cumulonimbus with the wind note) and a history table of past days (pictograph: one jug = 3 glasses; sunny day 9 glasses, cloudy day 6, rainy day 3, drawn as rows of glasses grouped into jugs). Each scene shows one evening sky with a cloud kind and the vane (pointing to the sea or to the land).

- **Reading.** Tapping a cloud, the vane or a book page shows its name tag with one fact sentence in the sign board ("Cumulus: a puffy heap of cloud. It brings a fair day." and so on, section 4 data field `facts`).
- **Choosing.** She drags a weather token (sun, cloud or rain, tile-framed) onto the "Tomorrow" frame and then drags jug tokens (a jug carrying three glasses) from the pantry shelf onto the stand shelf; 0 to 4 jugs fit. Both are tap, tap compatible. Undo works.
- **Ready (84 px).** If the token and jug count match the stored solution for that scene, the night passes (a 2 second painted dusk-to-morning wipe) and the next morning shows that weather and glasses poured; done line. If not, the same wipe plays, the morning shows the real weather, and the consequence is shown kindly: with too few jugs a line of thirsty neighbours waits while the counter's single jug runs out; with too many, the extra jugs go round the neighbours free. Then the evening returns, with the one clue that decides the answer circled in chalk. Nothing is counted against her; she may repeat until it fits.
- **p17 has two scenes** (two evenings, A then B). Both must be solved in order; the scene index is saved.

### 3.6 Ledger (p18)

Material: the paper tape of the day hanging from a spike, six sales as rows (customer face, goods picture, `price` tag, the customer's coin, the change coins that were given) and two totals at the bottom ("sales" and "till") which agree. The scale stands to the right, the till tray below it.

- **Weigh.** Tapping a row (or dragging it to the scale) puts that sale on the scale in change mode (3.2) with the change already in the dish. If it balances it stays level and the row gets a cobalt tick-less mark (a small lemon seal); if it tips, the beam shows how much and which side.
- **Mend.** On a tipped sale she edits the dish: too little change, she adds a coin from the till; too much change, she taps a coin and the customer gives it back (it flies from the dish to the till). When level, the row is sealed. All six rows sealed solves the puzzle. The totals at the bottom do not change colour, because they were agreeing all along.
- **Why it is hard.** The totals look right; one sale is one coin short, another one coin over. The only way to see this is to weigh each sale.

### 3.7 Hint ladder

One Hint tile (a small brass bell with a lemon painted on it, 72 px, labelled "Hint", bottom right in every puzzle). Limone the cat sits next to it. The ladder is per puzzle and resets when the puzzle is solved or restarted; it is saved with the puzzle.

1. **Look here** (first press): the region that matters pulses (the low pan, the jug's taster, the uncovered tally, the clue in the sky, the tipping row) and the puzzle's first hint line is spoken.
2. **A partial step** (second press): the second hint line, and the single next piece to move glows (the coin value, the ingredient, the token) without moving.
3. **Show me** (third and later presses): the third hint line is spoken once, and the engine performs the next correct step itself, visibly (the piece flies, 600 ms). Each further press performs the next step. The final step is left for her to press ("Hand it over" and the other action tiles) so completion is always her act.

Quiet help: after 25 seconds without any pointer input in a puzzle, the Hint tile wiggles gently (rotate 6 degrees, 1.2 s, twice) and Limone flicks her tail; this repeats at most every 40 seconds while she is idle, and stops after 3 wiggles per puzzle. Nothing is spoken and no counter is shown. Pressing Hint is never recorded as a failure.

`nextStep(puzzle, state)` in each engine returns the step with the smallest edit distance from the current pieces to the nearest stored or enumerated solution (ties: the stored solution). It is also what `window.__sparkleTest.solution()` returns.

