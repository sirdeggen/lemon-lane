# Lemon Lane

A calm story game for a five-year-old, played on an iPad (a home-screen web app) and best beside a grown-up.
Zia Rosa leaves Audrey in charge of the lemon stand at the sea end of Lemon Lane for one long Mediterranean day.
Her rule is painted on the sign: **Count twice. Say true.**

Across five chapters (dawn, noon, afternoon, dusk, night) Audrey does real shop work: she balances a brass scale to make
exact prices and honest change, tastes and mixes lemonade, scales a recipe up, builds a picture graph, reads the sky, and
finally checks Rosa's tape line by line and finds two mistakes that were hiding each other. Eighteen puzzles, each with one
new idea, from "a four-year-old can" to "a bright seven-year-old must think". Four small choices (a thirsty fiddler with no
coin, a stray silver coin, a fair price, her own mistake) are real, safe, and can always be mended. What she earns is the
lane itself: an awning, bougainvillea, a bench, a fountain, lanterns and an 18-tile painted pavement, one tile per puzzle.
Free play (a tile studio and a stand lab) is open from the first screen.

The look is sun-drenched seaside gouache: cobalt-and-white tiles, lemon, bougainvillea pink, turquoise sea and hard noon
shadows. Everything is drawn in code (SVG, rasterized once per layer); the words are spoken by the shared computer voice.
Fonts: Pacifico (the name only) and Andika, both under the SIL Open Font License (see `public/fonts`).

## Develop

```bash
npm install
npm run dev          # ?lemon=c3, p11, rest, rest-c1 to rest-c5, lane, studio, lab, end, grownups, fiddler, coin, price, confirm jump to a scene (dev only)
npm test             # node:test: puzzles and solvability, engines, save and migration, layout, art, sound, flow
npm run build        # vite build, then stamps the service worker
npm run icons        # regenerates the app icons from scripts/make-icons.mjs
```

`docs/DESIGN.md` is the design document; its `json story`, `json puzzles` and `json save` blocks are machine-read.
Run `node docs/verify-design.mjs` to prove every puzzle is solvable and every line short, kind and spoken by a known voice,
and `node docs/sync-data.mjs` after editing a block to refresh `src/games/lemon-lane/puzzles.js` and `story.js`.

## Acceptance

`scripts/play.mjs` plays the first puzzles with real pointer input for the shared gate
(`node qa/gate.mjs lemon-lane` after `npm run build`). `window.__sparkleTest` is a read-only hook for it.
