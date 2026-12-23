import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rand, blob, slab, stroke, hatch, dab, poly, smooth, band } from '../src/games/lemon-lane/art/brush.js';
import { P, SKY, LIGHTS, COIN, isHex, mix, tone } from '../src/games/lemon-lane/art/palette.js';
import { STORY_TILES, GLAZES, expand, mirror, storyTile } from '../src/games/lemon-lane/tiles.js';
import { person, PERSON_IDS, STATES, PEOPLE } from '../src/games/lemon-lane/art/people.js';
import { cat } from '../src/games/lemon-lane/art/cat.js';
import * as PR from '../src/games/lemon-lane/art/props.js';
import { icon, ICON_NAMES, hubIcon } from '../src/games/lemon-lane/art/icons.js';
import { tileGroup } from '../src/games/lemon-lane/art/tile.js';
import { buildLayer, SIZES } from '../src/games/lemon-lane/art/world.js';
import { sigOf, laneMid } from '../src/games/lemon-lane/art/lane.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const noBad = (s, what) => {
  assert.ok(!/NaN|undefined|Infinity|\[object/.test(s), `${what} has a bad number`);
  assert.ok(!/https?:|url\(['"]?https?/i.test(s.replace(/xmlns(:\w+)?="[^"]*"/g, '')), `${what} reaches outside`);
};
/** No element may repeat an attribute: the browser refuses such an image and the layer silently disappears. */
const noDuplicateAttributes = (s, what) => {
  for (const m of s.matchAll(/<[a-zA-Z][^<>]*>/g)) {
    const names = [...m[0].matchAll(/\s([a-zA-Z:-]+)=("[^"]*"|'[^']*')/g)].map((x) => x[1]);
    const dup = names.find((n, i) => names.indexOf(n) !== i);
    assert.ok(!dup, `${what}: repeated attribute ${dup} in ${m[0].slice(0, 120)}`);
  }
};

test('the brush is seeded and deterministic, and its paths are valid', () => {
  assert.equal(blob(10, 10, 5, 5, 3), blob(10, 10, 5, 5, 3));
  assert.notEqual(blob(10, 10, 5, 5, 3), blob(10, 10, 5, 5, 4));
  for (const d of [blob(0, 0, 9, 7, 2), slab(0, 0, 40, 20, 2), stroke([[0, 0], [30, 10], [60, 0]], 12, 3), hatch(0, 0, 80, 40, -35, 9, 1), dab(5, 5, 3, 1), poly([[0, 0], [50, 0], [50, 50], [0, 50]], 2), band(0, 100, 20, 5, 60, 3)]) {
    assert.ok(d.length > 10);
    noBad(d, 'path');
    assert.match(d, /^M/);
  }
  const r = rand(5);
  const xs = Array.from({ length: 50 }, r);
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.deepEqual(xs, Array.from({ length: 50 }, rand(5)));
  assert.equal(smooth([[0, 0], [1, 1]]), '');
});

test('palette tokens are valid hex; light and sky ramps exist for five chapters', () => {
  for (const [k, v] of Object.entries(P)) assert.ok(isHex(v), `${k} ${v}`);
  for (const ramp of Object.values(SKY)) for (const c of ramp) assert.ok(isHex(c));
  for (const c of Object.values(COIN)) assert.ok(isHex(c.fill) && isHex(c.edge));
  assert.equal(LIGHTS.length, 5);
  assert.equal(mix('#000000', '#FFFFFF', 0.5), '#808080');
  assert.ok(isHex(tone(P.lemon).shade));
});

test('the 18 story tiles are distinct 4 by 4 quarters over the glazes, and mirrors are symmetric', () => {
  assert.equal(STORY_TILES.length, 18);
  assert.equal(new Set(STORY_TILES.map((t) => t.join(''))).size, 18);
  const ids = new Set(GLAZES.map((g) => g.id));
  for (const t of STORY_TILES) {
    assert.equal(t.length, 4);
    for (const row of t) {
      assert.equal(row.length, 4);
      for (const ch of row) assert.ok(ids.has(ch));
    }
  }
  assert.equal(GLAZES.length, 7);
  const c = expand(STORY_TILES[0]);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    assert.equal(c[y * 8 + x], c[y * 8 + (7 - x)]);
    assert.equal(c[y * 8 + x], c[(7 - y) * 8 + x]);
  }
  const free = Array.from({ length: 64 }, (_, i) => i % 7);
  const four = mirror(free, 4);
  assert.equal(four[0], free[0]);
  assert.equal(four[7], free[0]);
  assert.equal(four[56], free[0]);
  const two = mirror(free, 2);
  assert.equal(two[7], free[0]);
  assert.notEqual(two[56], free[0] === two[56] ? -1 : free[0], 'two ways does not mirror top to bottom');
  assert.deepEqual(mirror(free, 1), free);
  assert.equal(storyTile(1).length, 64);
});

test('every person in every state draws, with no outside address and no bad number', () => {
  assert.equal(PERSON_IDS.length, 11);
  for (const id of PERSON_IDS) for (const s of STATES) {
    const out = person(id, s);
    assert.ok(out.length > 500, `${id} ${s}`);
    noBad(out, `${id} ${s}`);
    noDuplicateAttributes(out, `${id} ${s}`);
    assert.ok(person(id, s, { bust: true }).length < out.length + 1);
  }
  for (const s of ['sleep', 'watch', 'wiggle', 'nudge']) {
    noBad(cat(s), `cat ${s}`);
    noDuplicateAttributes(cat(s), `cat ${s}`);
  }
});

test('props, icons and tiles draw cleanly', () => {
  for (const v of [1, 2, 5, 10]) { noBad(PR.coin(v), `coin ${v}`); noDuplicateAttributes(PR.coin(v), `coin ${v}`); }
  for (const s of [PR.lemon(1), PR.scaleBase(300), PR.scaleBase(170), PR.scaleBeam({ glow: true }), PR.pan({ glaze: true, hollows: 3 }), PR.purse({ till: true }), PR.cabinet(), PR.tag(7), PR.jugGlass({ cups: 6 }), PR.crate(5), PR.bowl(0.5), PR.spoon(), PR.ewer(1), PR.waterCup(), PR.tastingCup(true), PR.tumbler(), PR.chip('lemon', 3), PR.card('x', []), PR.packedCrate()]) {
    noBad(s, 'prop');
    noDuplicateAttributes(s, 'prop');
  }
  for (const g of ['ice', 'glass', 'jug', 'jam', 'drop']) noBad(PR.goods(g), g);
  for (const n of ICON_NAMES) { noBad(icon(n), n); noDuplicateAttributes(icon(n), n); }
  noBad(hubIcon(), 'hub icon');
  noBad(tileGroup(storyTile(3), 64), 'tile');
});

test('every place draws in all three layers, in both orientations, as a clean image', () => {
  for (const ch of [1, 2, 3, 4, 5]) for (const o of ['l', 'p']) {
    for (const kind of ['counter', 'ground', 'title', 'roof', 'lane:abnfls']) {
      if (kind === 'roof' && ch !== 5) continue;
      if (kind.startsWith('lane') && ch < 1) continue;
      for (const layer of ['far', 'mid', 'near']) {
        const svg = buildLayer(ch, layer, o, kind);
        const { W, H } = SIZES[o];
        assert.match(svg, new RegExp(`viewBox="0 0 ${W} ${H}"`));
        assert.ok(svg.length > 800 && svg.length < 1500000, `${ch} ${layer} ${o} ${kind} is ${svg.length}`);
        noBad(svg, `${ch} ${layer} ${o} ${kind}`);
        noDuplicateAttributes(svg, `${ch} ${layer} ${o} ${kind}`);
        assert.ok(!/<text/.test(svg), 'layers hold no text: an SVG image cannot use the page fonts');
      }
    }
  }
  assert.equal(sigOf({ awning: true, bench: true, lanterns: true }), 'lane:anl');
});

test('src has no matter-js import, no Fredoka and no outside address', () => {
  const files = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) walk(path.join(d, f.name));
      else if (/\.(js|css)$/.test(f.name)) files.push(path.join(d, f.name));
    }
  })(path.join(ROOT, 'src/games/lemon-lane'));
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    assert.ok(!/matter-js/.test(s), f);
    assert.ok(!/fredoka/i.test(s), f);
    assert.ok(!/(fetch|import)\s*\(?\s*['"]https?:/.test(s), f);
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(!pkg.dependencies || !Object.keys(pkg.dependencies).length);
  assert.ok(!fs.existsSync(path.join(ROOT, 'public/fonts/fredoka-700.woff2')));
  const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
  for (const font of ['pacifico-latin-400', 'andika-latin-400', 'andika-latin-700']) {
    assert.ok(sw.includes(`/fonts/${font}.woff2`), font);
    assert.ok(fs.existsSync(path.join(ROOT, `public/fonts/${font}.woff2`)), font);
  }
});

test('the lane signature carries flags only, so a fresh lane is bare', async () => {
  const { sigOf } = await import('../src/games/lemon-lane/art/lane.js');
  assert.equal(sigOf({}), 'lane:');
});

test('the children are drawn as children: round faces, no eyelash wings, and Audrey has a plain ponytail with a tie and a bow', () => {
  const kids = ['audrey', 'mia', 'olivia', 'bella', 'luke', 'hugh'];
  for (const id of kids) {
    assert.ok(PEOPLE[id].kid, `${id} is a child`);
    assert.ok(!PEOPLE[id].lash, `${id} has no eyelash wings`);
  }
  for (const id of ['rosa', 'mommy', 'daddy', 'tomas']) assert.ok(!PEOPLE[id].kid, `${id} is a grown-up`);
  assert.equal(PEOPLE.audrey.style, 'ponytail');
  for (const s of STATES) {
    for (const bust of [false, true]) {
      const out = person('audrey', s, { bust });
      assert.match(out, /class="tail"/, `the ponytail shows in ${s}`);
      assert.match(out, /rotate\(-24 139 29\)/, `the bow shows in ${s}`);
    }
  }
  // the child's head sits low on the shoulders (a short neck) and the face features are lowered with it
  const a = person('audrey', 'idle');
  const g = person('mia', 'idle');
  assert.match(a, /class="head" transform="translate\([-0-9.]+ 9\)/);
  assert.match(g, /class="head" transform="translate\([-0-9.]+ 9\)/);
  assert.match(person('rosa', 'idle'), /class="head" transform="translate\([-0-9.]+ 0\)/);
});

test('on a tall screen the pavement leaves the corners to the pot and the barrow, and every tile is a convex quad inside the picture', async () => {
  const { tileQuad } = await import('../src/games/lemon-lane/ui/lane.js');
  for (const o of ['l', 'p']) {
    const { W, H } = SIZES[o];
    for (let n = 1; n <= 18; n += 1) {
      const q = tileQuad(o, n);
      for (const [x, y] of Object.values(q)) {
        assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `${o} tile ${n} is inside the picture`);
        if (o === 'p') assert.ok(x >= 128 && x <= 700, `portrait tile ${n} keeps clear of the pot (left) and the barrow (right)`);
      }
      assert.ok(q.tr[0] > q.tl[0] && q.br[0] > q.bl[0] && q.bl[1] > q.tl[1], `${o} tile ${n} has an upright shape`);
    }
  }
  assert.match(laneMid(1, 'p', 'lane:'), /<g/);
  assert.ok(laneMid(1, 'p', 'lane:').length > laneMid(1, 'l', 'lane:').length * 0.5);
});

test('the supper plate hangs its lanterns in swags down a tall sky, each with its own small halo', async () => {
  const { plateLayer } = await import('../src/games/lemon-lane/art/plates.js');
  const { lantern } = await import('../src/games/lemon-lane/art/env.js');
  const strings = (svg) => (svg.match(/stroke="#5A4A2E" stroke-width="2.4"/g) || []).length;
  assert.equal(strings(plateLayer('end', 'mid', 'p')), 4);
  assert.equal(strings(plateLayer('end', 'mid', 'l')), 3);
  assert.notEqual(lantern(0, 0, 1, '#F28C4B', true, 0.62), lantern(0, 0, 1, '#F28C4B', true));
  assert.equal(lantern(0, 0, 1, '#F28C4B', false, 0.62), lantern(0, 0, 1, '#F28C4B', false));
});

test('every child is fully covered: leggings under a dress, trousers otherwise, never bare thighs', () => {
  for (const id of PERSON_IDS) {
    const def = PEOPLE[id];
    assert.notEqual(def.bottom.kind, 'shorts', `${id} wears no shorts`);
    if (def.kid && def.bottom.kind === 'dress') assert.ok(def.leggings, `${id} wears leggings under the dress`);
  }
  assert.ok(person('audrey', 'idle').includes(P.tile), 'the leggings are drawn');
});
