// The Tile Studio (free play): paint a quarter of a tile and it copies itself four ways, live. Brush, fill, rub out,
// undo, clear, ways, a name. Save it to the tile box, or lay it on the lane. Her tiles use the same renderer as the story's.
import { tile, el, place, signBoard } from './kit.js';
import { createStage, svgEl } from './stage.js';
import { workshop } from './workshop.js';
import { topBar } from './bar.js';
import { GLAZES, mirror, blankCells, TILE_NAMES } from '../tiles.js';
import { tileGroup, tileSvg } from '../art/tile.js';
import { P } from '../art/palette.js';
import { L } from '../story.js';
import { LIMITS } from '../save.js';
import { bindPress } from '../../../press.js';
import { icon } from '../art/icons.js';

const HISTORY = 200;

/** The cells she paints, by ways: the upper-left quarter (4), the left half (2) or the whole board (1). */
export const zoneOf = (ways) => (ways === 4 ? { cols: 4, rows: 4 } : ways === 2 ? { cols: 4, rows: 8 } : { cols: 8, rows: 8 });

export function floodFill(cells, ways, start, color) {
  const z = zoneOf(ways);
  const idx = (x, y) => y * 8 + x;
  const sx = start % 8;
  const sy = Math.floor(start / 8);
  if (sx >= z.cols || sy >= z.rows) return cells;
  const target = cells[start];
  if (target === color) return cells;
  const out = [...cells];
  const stack = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= z.cols || y >= z.rows || out[idx(x, y)] !== target) continue;
    out[idx(x, y)] = color;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return out;
}

export function studioView(app, scene, props) {
  const { w, h } = app;
  const lay = app.layout('studio');
  const save = app.save;
  const land = app.o === 'l';
  scene.el.append(el('div', 'sky-fallback'));
  const stage = createStage(scene.el, { ch: 2, w, h, kind: 'ground' });
  workshop(stage, app.o);

  const draftRaw = save.free.draft;
  let src = draftRaw ? [...draftRaw.cells] : blankCells();
  let ways = draftRaw?.ways || 4;
  let name = draftRaw?.name || 'Sun';
  let glaze = 2;
  let tool = 'brush';
  let editing = null; // id of the tile in the box she opened
  let history = [];
  let layingPick = false;
  let replacing = false;

  const sign = signBoard(scene.el, { sign: { x: lay.save.x - 10 - 0, y: lay.save.y, w: 0, h: 0 }, speaker: lay.speaker || { x: 0, y: 0, w: 64, h: 64 } }, { onRepeat: () => app.repeat(), w, h });
  sign.board.style.display = 'none';
  sign.speaker.style.display = 'none';
  // the line is shown in a small ribbon above the board instead (the bottom is full of tools)
  const note = el('div', 'label');
  note.style.cssText = `left:${Math.round(lay.paint.x)}px;top:${Math.round(lay.save.h < 62 ? Math.max(8, lay.paint.y - 52) : lay.paint.y - 12)}px;width:${Math.round(lay.paint.w)}px;box-sizing:border-box;text-align:center;font-size:18px;padding:3px 8px;z-index:6;opacity:0;transition:opacity .3s`;
  scene.el.append(note);
  const say = (id) => {
    const line = L(id);
    note.textContent = line.text;
    note.style.opacity = '1';
    app.say(line);
    scene.scope.later(() => { note.style.opacity = '0'; }, 4200);
  };
  app.setSign({ set() {} });

  // ---- the board ------------------------------------------------------------------------------------------------
  const board = el('div', 'tileboard', { role: 'application', 'aria-label': 'Tile board: paint with the glaze you chose', 'data-name': 'board' });
  scene.el.append(board);
  let zone = null;
  let cell = 64;
  let preview = null;
  let easel = null;
  const pr = lay.paint;
  // a phone on its side: the board and its preview share a short space, so its cells are smaller and the thumbs 56 across
  const small = lay.save.h < 62;
  const TH = small ? 56 : 72;

  function sizes() {
    const z = zoneOf(ways);
    const prevShown = ways !== 1;
    // cells as big as fit, at least what the picture needs; the preview takes the rest of the width
    let c;
    if (small) c = Math.floor(Math.min(pr.h / z.rows, (pr.w - (prevShown ? 130 : 0)) / z.cols));
    else if (land) c = Math.floor(Math.min(104, pr.h / z.rows, (pr.w - (prevShown ? 300 : 0)) / z.cols));
    else c = Math.floor(Math.min(100, (pr.h - (prevShown ? 170 : 0)) / z.rows, pr.w / z.cols));
    c = Math.max(small ? 16 : 48, c);
    const pw = z.cols * c;
    const ph = z.rows * c;
    const pv = prevShown ? (small ? Math.min(150, pr.h, pr.w - pw - 14) : Math.min(land ? 288 : 160, land ? pr.w - pw - 24 : pr.h - ph - 18)) : 0;
    return { z, c, pw, ph, pv };
  }

  function drawBoard() {
    const { z, c, pw, ph, pv } = sizes();
    cell = c;
    zone = { z, pw, ph };
    const full = mirror(src, ways);
    const gapB = small ? 14 : 24;
    const totalW = land ? pw + (pv ? gapB + pv : 0) : Math.max(pw, pv);
    const totalH = land ? ph : ph + (pv ? 18 + pv : 0);
    const x0 = pr.x + (pr.w - totalW) / 2;
    const y0 = pr.y + Math.max(0, (pr.h - totalH) / 2);
    board.style.cssText = `position:absolute;left:${Math.round(x0)}px;top:${Math.round(y0)}px;width:${pw}px;height:${ph}px;touch-action:none`;
    // the paint zone: cells as blobs on a tile, plus a grid of faint grout
    let grid = '';
    for (let i = 1; i < z.cols; i += 1) grid += `<path d="M${i * c} 0V${ph}" stroke="${P.cobaltLight}" stroke-width="1.5" opacity=".35"/>`;
    for (let j = 1; j < z.rows; j += 1) grid += `<path d="M0 ${j * c}H${pw}" stroke="${P.cobaltLight}" stroke-width="1.5" opacity=".35"/>`;
    const cells = [];
    for (let y = 0; y < z.rows; y += 1) for (let x = 0; x < z.cols; x += 1) cells.push(full[y * 8 + x]);
    const mini = [];
    let blobs = '';
    for (let y = 0; y < z.rows; y += 1) {
      for (let x = 0; x < z.cols; x += 1) {
        const v = src[y * 8 + x];
        if (v) blobs += `<circle cx="${x * c + c / 2}" cy="${y * c + c / 2}" r="${c * 0.52}" fill="${GLAZES[v].hex}"/>`;
      }
    }
    void cells;
    void mini;
    board.innerHTML = `<svg width="${pw}" height="${ph}" viewBox="0 0 ${pw} ${ph}"><rect width="${pw}" height="${ph}" fill="${P.tile}"/>${blobs}${grid}<rect x="2" y="2" width="${pw - 4}" height="${ph - 4}" fill="none" stroke="${P.cobalt}" stroke-width="5"/></svg>`;
    board.style.boxShadow = '6px 8px 0 rgba(58,58,140,.42)';
    // the painter's table: a wooden tray under the paper and the little pavement patch
    easel?.remove();
    easel = el('div', 'easel');
    easel.style.cssText = `left:${Math.round(x0 - 24)}px;top:${Math.round(y0 - 24)}px;width:${Math.round(totalW + 48)}px;height:${Math.round(totalH + 48)}px`;
    scene.el.insertBefore(easel, board);
    // the live preview of the whole tile
    preview?.remove();
    if (pv) {
      preview = el('div', 'tilepreview', { role: 'img', 'aria-label': 'The whole tile, as it will look on the lane' });
      const px = land ? x0 + pw + gapB : pr.x + (pr.w - pv) / 2;
      const py = land ? y0 + (ph - pv) / 2 : y0 + ph + 18;
      preview.style.cssText = `position:absolute;left:${Math.round(px)}px;top:${Math.round(py)}px;width:${pv}px;height:${pv}px;box-shadow:5px 7px 0 rgba(58,58,140,.42)`;
      const half = pv / 2;
      // a real small patch of pavement: the tile laid four times, edge to edge
      const one = tileSvg(full, 64, { seed: 3 }).replace(/width="64" height="64"/, `width="${half}" height="${half}"`);
      preview.innerHTML = `<div style="display:grid;grid-template-columns:${half}px ${half}px;line-height:0">${one}${one}${one}${one}</div>`;
      scene.el.append(preview);
    }
  }

  function snapshot() {
    history.push([...src]);
    if (history.length > HISTORY) history.shift();
  }
  function persist() {
    save.free.draft = { cells: [...src], ways, name };
    app.commitLater();
  }
  function cellAt(e) {
    const r = board.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / cell);
    const y = Math.floor((e.clientY - r.top) / cell);
    if (x < 0 || y < 0 || x >= zone.z.cols || y >= zone.z.rows) return null;
    return { x, y, i: y * 8 + x };
  }
  let painting = false;
  let last = null;
  const paintAt = (c) => {
    if (!c) return;
    const val = tool === 'rub' ? 0 : glaze;
    if (src[c.i] === val) return;
    src[c.i] = val;
    app.sfx.tink(1400 + glaze * 90);
  };
  board.addEventListener('pointerdown', (e) => {
    if (!app.inputReady) return;
    e.preventDefault();
    const c = cellAt(e);
    if (!c) return;
    snapshot();
    if (tool === 'fill') {
      src = floodFill(src, ways, c.i, glaze);
      app.sfx.water();
      drawBoard();
      persist();
      return;
    }
    painting = true;
    last = c;
    board.setPointerCapture?.(e.pointerId);
    paintAt(c);
    drawBoard();
    persist();
  });
  board.addEventListener('pointermove', (e) => {
    if (!painting) return;
    const c = cellAt(e);
    if (!c || (last && c.i === last.i)) return;
    // every cell the finger crosses
    if (last) {
      const steps = Math.max(Math.abs(c.x - last.x), Math.abs(c.y - last.y));
      for (let s = 1; s <= steps; s += 1) {
        const x = Math.round(last.x + ((c.x - last.x) * s) / steps);
        const y = Math.round(last.y + ((c.y - last.y) * s) / steps);
        paintAt({ x, y, i: y * 8 + x });
      }
    } else paintAt(c);
    last = c;
    drawBoard();
    persist();
  });
  const stop = () => { painting = false; last = null; };
  board.addEventListener('pointerup', stop);
  board.addEventListener('pointercancel', stop);

  // ---- palette and tools --------------------------------------------------------------------------------------------
  const swatches = GLAZES.map((g, i) => {
    const b = tile(scene.el, { name: `btn:glaze${i}`, rect: lay[`glaze${i}`], aria: `${g.name} glaze`, onPress: () => { glaze = i; if (tool === 'rub') tool = 'brush'; paintTools(); app.sfx.tap(); } });
    b.innerHTML = `<svg width="${lay[`glaze${i}`].h < 76 ? 28 : 38}" height="${lay[`glaze${i}`].h < 76 ? 28 : 38}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="${g.hex}" stroke="${P.cobaltDeep}" stroke-width="3"/><circle cx="17" cy="16" r="6" fill="#fff" opacity=".45"/></svg><span class="lab" style="margin-top:2px">${g.name === 'turquoise' ? 'sea' : g.name === 'terracotta' ? 'clay' : g.name}</span>`;
    return b;
  });
  const toolDefs = [
    ['brush', 'brush', 'Brush', () => { tool = 'brush'; }],
    ['fill', 'fill', 'Fill', () => { tool = 'fill'; }],
    ['rub', 'rub', 'Rub out', () => { tool = 'rub'; }],
    ['undo', 'undo', 'Undo', () => { const p = history.pop(); if (p) { src = p; drawBoard(); persist(); app.sfx.coinBack(); } }],
    ['clear', 'clear', 'Clear', () => askClear()],
    ['ways', 'ways', '4 ways', () => { ways = ways === 4 ? 2 : ways === 2 ? 1 : 4; drawBoard(); persist(); }],
    ['name', 'star', name, () => { name = TILE_NAMES[(TILE_NAMES.indexOf(name) + 1) % TILE_NAMES.length]; persist(); }],
  ];
  const toolTiles = toolDefs.map(([id, ic, label, fn], i) => tile(scene.el, { name: `btn:${id}`, icon: ic, label, rect: lay[`tool${i}`], repeat: id === 'undo', onPress: () => {
    if (!app.inputReady || layingPick) return;
    fn();
    paintTools();
  }, aria: label }));
  function paintTools() {
    swatches.forEach((b, i) => b.classList.toggle('sel', i === glaze && tool !== 'rub'));
    toolTiles[0].classList.toggle('sel', tool === 'brush');
    toolTiles[1].classList.toggle('sel', tool === 'fill');
    toolTiles[2].classList.toggle('sel', tool === 'rub');
    toolTiles[5].api.setLabel(ways === 4 ? '4 ways' : ways === 2 ? '2 ways' : '1 way', 'Ways: how many ways the tile copies itself');
    toolTiles[6].api.setLabel(name, `Name of the tile: ${name}`);
  }

  // ---- the box of tiles, save and lay ----------------------------------------------------------------------------------
  const strip = el('div', 'tilebox', { role: 'list', 'aria-label': 'Your tile box' });
  place(strip, lay.strip);
  strip.style.cssText += `;position:absolute;z-index:4;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px;overflow:hidden;padding:4px 8px;background:rgba(248,245,236,.94);border:3px solid ${P.cobalt};border-radius:8px;box-shadow:4px 5px 0 rgba(58,58,140,.42)`;
  scene.el.append(strip);
  function drawStrip() {
    strip.replaceChildren();
    if (save.free.tiles.length) {
      const nb = el('button', 'thumb', { type: 'button', 'aria-label': 'New tile: a blank board', 'data-name': 'tilebox:new', role: 'listitem' });
      nb.style.cssText = `flex:none;width:${TH}px;height:${TH}px;position:relative;background:${P.tile};box-shadow:4px 5px 0 rgba(58,58,140,.42);border:3px dashed ${P.cobalt};display:flex;align-items:center;justify-content:center;font:700 ${small ? 34 : 44}px/1 var(--ui, sans-serif);color:${P.cobalt};${editing === null ? `outline:5px solid ${P.lemonDeep}` : ''}`;
      nb.textContent = '+';
      bindPress(nb, () => {
        if (!app.inputReady) return;
        app.sfx.page();
        editing = null;
        src = blankCells();
        history = [];
        drawBoard();
        drawStrip();
        paintTools();
        persist();
      });
      strip.append(nb);
    }
    save.free.tiles.forEach((t, i) => {
      const b = el('button', 'thumb', { type: 'button', 'aria-label': `Open your tile ${t.name}`, 'data-name': `tilebox:${i}`, role: 'listitem' });
      b.style.cssText = `flex:none;width:${TH}px;height:${TH}px;position:relative;background:${P.tile};box-shadow:4px 5px 0 rgba(58,58,140,.42);${editing === t.id ? `outline:5px solid ${P.lemonDeep}` : ''}`;
      b.innerHTML = tileSvg(t.cells, 64, { seed: i + 7 }).replace(/width="64" height="64"/, `width="${TH}" height="${TH}"`);
      bindPress(b, () => {
        if (!app.inputReady) return;
        if (replacing) {
          const nt = makeTile(t.id);
          save.free.tiles[i] = nt;
          replacing = false;
          editing = nt.id;
          app.commit();
          say('studio.saved');
          drawStrip();
          return;
        }
        app.sfx.page();
        editing = t.id;
        src = ways === 4 || true ? sourceOf(t) : [...t.cells];
        ways = t.ways;
        name = t.name;
        history = [];
        drawBoard();
        drawStrip();
        paintTools();
        persist();
      }, { repeat: true });
      strip.append(b);
    });
    if (!save.free.tiles.length) strip.innerHTML = `<span style="align-self:center;font-weight:700;font-size:20px;color:${P.cobaltDeep};padding-left:8px">Your tile box is empty</span>`;
  }
  const sourceOf = (t) => {
    const c = blankCells();
    const z = zoneOf(t.ways);
    for (let y = 0; y < z.rows; y += 1) for (let x = 0; x < z.cols; x += 1) c[y * 8 + x] = t.cells[y * 8 + x];
    return c;
  };
  const makeTile = (id = null) => ({ id: id || `t${Date.now().toString(36).slice(-6)}`, name, ways, cells: mirror(src, ways) });

  const saveBtn = tile(scene.el, { name: 'btn:savetile', icon: 'save', label: 'Save tile', rect: lay.save, primary: true, wide: true, onPress: () => {
    if (!app.inputReady) return;
    app.sfx.tileLaid();
    const tiles = save.free.tiles;
    if (editing && tiles.some((t) => t.id === editing)) {
      const i = tiles.findIndex((t) => t.id === editing);
      tiles[i] = makeTile(editing);
    } else if (tiles.length < LIMITS.tiles) {
      const t = makeTile();
      tiles.push(t);
      editing = t.id;
    } else {
      replacing = true;
      note.textContent = 'The box is full. Tap the tile to put away.';
      note.style.opacity = '1';
      return;
    }
    app.commit();
    say('studio.saved');
    drawStrip();
  } });
  const layBtn = tile(scene.el, { name: 'btn:laytile', icon: 'lay', label: 'Lay on the lane', rect: lay.laying, wide: true, onPress: () => {
    if (!app.inputReady) return;
    // make sure it is in the box first
    const tiles = save.free.tiles;
    let t = tiles.find((x) => x.id === editing);
    if (!t) {
      if (tiles.length >= LIMITS.tiles) {
        note.textContent = 'Save it to the box first.';
        note.style.opacity = '1';
        return;
      }
      t = makeTile();
      tiles.push(t);
      editing = t.id;
    } else if (save.free.ring.includes(t.id)) {
      // already on the lane: pressing again never lays a clone. A changed tile becomes a new tile of its own.
      const now = makeTile(t.id);
      if (JSON.stringify(now.cells) === JSON.stringify(t.cells) && now.ways === t.ways) {
        note.textContent = 'It is already on the lane.';
        note.style.opacity = '1';
        return;
      }
      if (tiles.length >= LIMITS.tiles) {
        note.textContent = 'Save it to the box first.';
        note.style.opacity = '1';
        return;
      }
      t = makeTile();
      tiles.push(t);
      editing = t.id;
    } else {
      Object.assign(t, makeTile(t.id));
    }
    const ring = save.free.ring;
    while (ring.length < LIMITS.ring) ring.push(null);
    const free = ring.findIndex((r) => !r || !tiles.some((x) => x.id === r));
    if (free >= 0) {
      ring[free] = t.id;
      app.commit();
      app.sfx.tileLaid();
      say('studio.laid');
      drawStrip();
    } else openRing(t);
  } });

  function openRing(t) {
    layingPick = true;
    const panel = el('div', 'panel', { role: 'dialog', 'aria-label': 'Which spot on the lane?' });
    place(panel, { x: Math.round(w * 0.1), y: Math.round(h * 0.2), w: Math.round(w * 0.8), h: Math.round(h * 0.42) });
    panel.innerHTML = '<h2>Tap a tile to swap it</h2>';
    const row = el('div');
    row.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap';
    save.free.ring.forEach((id, i) => {
      const tt = save.free.tiles.find((x) => x.id === id);
      const b = el('button', 'thumb', { type: 'button', 'aria-label': `Swap spot ${i + 1}`, 'data-name': `ring:${i}` });
      b.style.cssText = `width:84px;height:84px;background:${P.tile};box-shadow:4px 5px 0 rgba(58,58,140,.42)`;
      b.innerHTML = tt ? tileSvg(tt.cells, 64, { seed: i }).replace(/width="64" height="64"/, 'width="84" height="84"') : '';
      bindPress(b, () => {
        save.free.ring[i] = t.id;
        app.commit();
        panel.remove();
        layingPick = false;
        say('studio.laid');
      });
      row.append(b);
    });
    panel.append(row);
    scene.el.append(panel);
  }

  function askClear() {
    layingPick = true;
    const panel = el('div', 'panel', { role: 'dialog', 'aria-label': 'Clear the tile?' });
    const pw = Math.min(520, w - 40);
    place(panel, { x: Math.round((w - pw) / 2), y: Math.round(h * 0.3), w: pw, h: 250 });
    panel.innerHTML = `<h2>Clear the tile?</h2><p>Paint it all white again.</p>`;
    const yes = tile(panel, { name: 'btn:clear-yes', icon: 'clear', label: 'Clear', rect: { x: 24, y: 150, w: 210, h: 84 }, primary: true, wide: true, onPress: () => {
      snapshot();
      src = blankCells();
      editing = null; // a cleared board is a new tile: saving it adds to the box, it never replaces the one that was open
      drawBoard();
      drawStrip();
      persist();
      panel.remove();
      layingPick = false;
    } });
    const no = tile(panel, { name: 'btn:clear-no', icon: 'back', label: 'Keep it', rect: { x: 250, y: 150, w: 210, h: 84 }, wide: true, onPress: () => { panel.remove(); layingPick = false; } });
    void yes; void no;
    scene.el.append(panel);
  }

  topBar(app, scene, lay, { lane: false });
  tile(scene.el, { name: 'btn:back', icon: 'back', label: 'Back', rect: lay.back, onPress: () => { if (app.inputReady) { app.sfx.tap(); app.goBack(props.back); } } });
  drawBoard();
  drawStrip();
  paintTools();
  say('studio.hello');
  return {
    destroy() {
      app.saver.flush();
      stage.destroy();
    },
  };
}
