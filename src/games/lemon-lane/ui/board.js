// The chalk board (p14, p15): a slate in a tile frame with rows of chalk strokes. Glass tokens go on the rows, one
// glass for each stroke; strokes a glass covers are circled in cobalt chalk. The lengths of the rows are the control.
import * as tally from '../engines/tally.js';
import { P } from '../art/palette.js';
import { frame } from '../art/frame.js';
import { placePerson, placeCat } from './figures.js';
import { svgEl } from './stage.js';
import { createDrag } from './drag.js';
import { bindPress } from '../../../press.js';
import { L } from '../story.js';

const SLATE = '#25444F';
const CHALK = '#F4F1E8';
const COVER = '#7FD6F2';

// Landscape and portrait boxes: the slate, and where the basket stands.
const LAY = {
  l: { slate: [50, 120, 830, 520], audrey: [1010, 770], basket: [980, 640], stool: [920, 650] },
  p: { slate: [30, 400, 840, 440], audrey: [150, 412], basket: [450, 884], stool: [326, 862] },
};

const glass = (half, extra = false) => {
  const fill = half ? `<path d="M-14 -4H14L12 18Q0 22 -12 18Z" fill="${P.lemon}"/>` : `<path d="M-15 -22H15L12 18Q0 22 -12 18Z" fill="${P.lemon}"/>`;
  return `<g opacity="${extra ? 0.55 : 1}">${fill}<path d="M-16 -26H16L13 19Q0 24 -13 19Z" fill="none" stroke="${extra ? CHALK : P.cobaltDeep}" stroke-width="3" ${extra ? 'stroke-dasharray="6 5"' : ''} stroke-linejoin="round"/>${half ? '<text x="0" y="-8" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="15" fill="#14327A">½</text>' : ''}</g>`;
};
const tokenFace = (half, extra = false) => `<g>${extra ? '' : `<circle cx="2" cy="3" r="31" fill="${P.shadow}" opacity="0.3" style="mix-blend-mode:multiply"/>`}<circle r="30" fill="${extra ? 'none' : P.tile}" stroke="${extra ? CHALK : P.cobalt}" stroke-width="${extra ? 3 : 4}" ${extra ? 'stroke-dasharray="7 6"' : ''}/>${extra ? '' : `<circle r="24" fill="none" stroke="${P.cobaltLight}" stroke-width="1.5" opacity="0.6"/>`}<g transform="scale(.92)">${glass(half, extra)}</g></g>`;

/** Tally strokes (groups of five with a diagonal), starting at (x, y); returns { svg, pos } where pos[i] is stroke i's x. */
function strokesOf(n, x, y, covered) {
  let s = '';
  const pos = [];
  const gap = 11;
  const group = 5 * gap + 14;
  for (let i = 0; i < n; i += 1) {
    const g = Math.floor(i / 5);
    const k = i % 5;
    const gx = x + g * group;
    const col = i < covered ? COVER : CHALK;
    if (k < 4) {
      s += `<path d="M${gx + k * gap} ${y - 20}L${gx + k * gap + 1} ${y + 20}" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>`;
      pos.push(gx + k * gap);
    } else {
      s += `<path d="M${gx - 8} ${y + 14}L${gx + 3 * gap + 8} ${y - 14}" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>`;
      pos.push(gx + 2 * gap);
    }
  }
  return { svg: s, pos, width: Math.ceil(n / 5) * group };
}

export function boardView(shell, props) {
  const { app, scene, stage, run } = shell;
  const { puzzle } = run;
  const d = puzzle.data;
  const land = app.o === 'l';
  const A = LAY[app.o];
  const front = stage.front;
  const back = stage.back;
  const art = stage.art;
  const sum = d.mode === 'sum';
  const ns = (name, attrs = {}, parent = front) => svgEl(name, attrs, parent);

  const [sx, sy, sw, sh] = A.slate;
  const audrey = placePerson(back, 'audrey', 'idle', land ? { x: A.audrey[0], y: A.audrey[1], k: 1.2, bust: false } : { x: A.audrey[0], y: A.audrey[1], k: 1.15, bust: true });
  const limone = placeCat(front, 'watch', { x: land ? 880 : 20, y: land ? 630 : 440, k: 0.5 });

  // the slate and its frame
  const slate = ns('g', { role: 'img', 'aria-label': 'Chalk board' });
  slate.innerHTML = `<rect x="${sx + 8}" y="${sy + 10}" width="${sw}" height="${sh}" fill="${P.shadow}" opacity="0.36" style="mix-blend-mode:multiply"/><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${SLATE}"/><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="#3C6070" opacity="0.18"/>${frame(sx, sy, sw, sh, 28)}`;
  const content = ns('g', { class: 'slate-content' });
  const rowsG = ns('g', { class: 'rows' });

  const rowDefs = sum ? [...d.sumOf.map((id) => d.rows.find((r) => r.id === id)), { id: d.target, label: d.target, count: tally.strokes(puzzle, d.target), build: true }] : d.rows.map((r) => ({ ...r, build: true }));
  const rowH = sum ? Math.min(104, (sh - 150) / 3) : Math.min(90, (sh - 140) / rowDefs.length);
  const top = sy + 112;
  const laneX = sx + 330;
  const laneW = sw - 330 - 52;
  const rowY = (i) => top + i * rowH + rowH / 2;
  // the key
  const key = ns('g', { transform: `translate(${sx + 44} ${sy + 64})`, 'pointer-events': 'none' });
  key.innerHTML = `<g transform="translate(14 -10) scale(.9)">${tokenFace(false)}</g><text x="52" y="-2" font-family="Andika, sans-serif" font-weight="700" font-size="28" fill="${CHALK}">${d.unit === 1 ? '= 1 glass' : '= 2 glasses'}</text>${d.half ? `<g transform="translate(290 -10) scale(.9)">${tokenFace(true)}</g><text x="328" y="-2" font-family="Andika, sans-serif" font-weight="700" font-size="28" fill="${CHALK}">= 1 glass</text>` : ''}`;

  const drag = createDrag({
    svg: front, art, sfx: app.sfx,
    onDrop: (piece, target) => {
      if (!shell.active()) return false;
      return addTo(target.id.slice(4), piece.data.kind);
    },
    onTap: () => shell.active(),
  });
  const targets = {};
  const rowNodes = {};
  const strokeCells = {};

  // the basket on its stool: whole glasses, and half glasses in p15
  const stool = ns('g', { transform: `translate(${A.stool[0]} ${A.stool[1]})` });
  const bw = d.half ? 250 : 170;
  stool.innerHTML = `<g transform="translate(${land ? 60 : 124} 0)"><ellipse cx="${bw / 2 - 40}" cy="108" rx="${bw / 2 + 36}" ry="14" fill="${P.shadow}" opacity="0.32" style="mix-blend-mode:multiply"/><path d="M${-40} 30Q${bw / 2 - 40} 10 ${bw - 40} 30L${bw - 56} 104Q${bw / 2 - 40} 114 ${-24} 104Z" fill="#C99A55"/><path d="M${-40} 30Q${bw / 2 - 40} 10 ${bw - 40} 30L${bw - 56} 104Q${bw / 2 - 40} 114 ${-24} 104Z" fill="none" stroke="#8E6A3A" stroke-width="4"/>${[0, 1, 2, 3].map((i) => `<path d="M${-34 + i * 3} ${46 + i * 16}Q${bw / 2 - 40} ${36 + i * 16} ${bw - 46 - i * 3} ${46 + i * 16}" stroke="#8E6A3A" stroke-width="3.4" fill="none"/>`).join('')}<path d="M${-40} 30Q${bw / 2 - 40} -4 ${bw - 40} 30" stroke="#8E6A3A" stroke-width="7" fill="none" stroke-linecap="round"/></g>`;
  const sources = ns('g', { class: 'sources' });

  function drawSources() {
    sources.replaceChildren();
    const kinds = d.half ? ['w', 'h'] : ['w'];
    kinds.forEach((k, i) => {
      const x = A.basket[0] - (kinds.length - 1) * 44 + i * 90;
      const y = A.basket[1];
      const g = ns('g', { transform: `translate(${x} ${y})`, 'aria-label': k === 'w' ? 'Whole glass' : 'Half glass', 'data-name': `basket:${k === 'w' ? 'whole' : 'half'}` }, sources);
      const hit = Math.max(art.px(72), 84);
      g.innerHTML = `<circle class="sel" r="44" fill="none" stroke="${P.cobalt}" stroke-width="5" stroke-dasharray="9 6"/><rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/><g transform="scale(1.25)">${tokenFace(k === 'h')}</g>`;
      drag.piece(g, { id: `src:${k}`, home: [x, y], clone: true, keep: true, data: { kind: k } });
    });
  }

  function drawRows(st) {
    rowsG.replaceChildren();
    drag.clear();
    rowDefs.forEach((r, i) => {
      const y = rowY(i);
      const mine = r.build;
      const tokens = mine ? st.rows[r.id] || [] : null;
      const g = ns('g', { class: 'row', 'data-row': r.id }, rowsG);
      const count = tally.strokes(puzzle, r.id);
      const covered = mine ? tally.covered(puzzle, st, r.id) : count;
      let inner = `<text x="${sx + 48}" y="${y + 10}" font-family="Andika, sans-serif" font-weight="700" font-size="${r.label.length > 4 ? 25 : 30}" fill="${st.answer === r.id ? P.lemon : CHALK}">${r.label}</text>`;
      inner += `<path d="M${sx + 40} ${y + rowH / 2 - 2}H${sx + sw - 44}" stroke="${CHALK}" stroke-width="1.5" stroke-dasharray="3 7" opacity="0.35"/>`;
      if (sum && r.id === d.target) {
        // the two days joined in one long tally, with a plus between
        const a = tally.strokes(puzzle, d.sumOf[0]);
        const b = tally.strokes(puzzle, d.sumOf[1]);
        const first = strokesOf(a, sx + 150, y, Math.min(a, covered));
        const second = strokesOf(b, sx + 150 + first.width + 34, y, Math.max(0, covered - a));
        inner += first.svg + `<text x="${sx + 150 + first.width + 6}" y="${y + 10}" font-family="Andika, sans-serif" font-weight="700" font-size="30" fill="${CHALK}">+</text>` + second.svg;
      } else {
        const sg = strokesOf(count, sx + 150, y, covered);
        inner += sg.svg;
        strokeCells[r.id] = sg;
      }
      g.innerHTML = inner;
      if (d.mode === 'build') {
        const lab = ns('rect', { x: sx + 36, y: y - rowH / 2 + 4, width: 112, height: rowH - 8, fill: 'transparent', 'pointer-events': 'all', role: 'button', tabindex: 0, 'aria-label': `Choose ${r.label} as the answer`, 'data-name': `label:${r.id}` }, g);
        bindPress(lab, () => { if (shell.active()) rowTap(r.id); });
      }
      // the lane: a hit area, dotted circles where nothing is yet, and the tokens
      const lane = ns('rect', { x: laneX - 10, y: y - rowH / 2 + 6, width: laneW + 20, height: rowH - 12, rx: 14, fill: 'transparent', 'pointer-events': 'all', 'data-target': `row:${r.id}`, 'data-name': `row:${r.id}`, class: 'lane', role: 'button', 'aria-label': `${r.label} row` }, g);
      rowNodes[r.id] = lane;
      if (mine) drag.target(lane, { id: `row:${r.id}`, accepts: (p) => p.id.startsWith('src:') });
      if (!mine) {
        const finished = r.id === 'tue' ? ['w', 'w', 'h'] : ['w'];
        finished.forEach((k, j) => {
          const t = ns('g', { transform: `translate(${laneX + 32 + j * 68} ${y})` }, g);
          t.innerHTML = tokenFace(k === 'h');
        });
        return;
      }
      for (let j = 0; j < Math.ceil(laneW / 68); j += 1) ns('circle', { cx: laneX + 32 + j * 68, cy: y, r: 6, fill: CHALK, opacity: j < tokens.length ? 0 : 0.28 }, g);
      const extras = tally.extra(puzzle, st, r.id);
      tokens.forEach((k, j) => {
        const t = ns('g', { transform: `translate(${laneX + 32 + j * 68} ${y})`, role: 'button', tabindex: 0, 'aria-label': `Take this ${k === 'h' ? 'half ' : ''}glass off ${r.label}`, 'data-name': `token:${r.id}:${j}` }, g);
        const hit = Math.max(art.px(64), 76);
        t.innerHTML = `<rect x="${-hit / 2}" y="${-hit / 2}" width="${hit}" height="${hit}" fill="transparent" pointer-events="all"/>${tokenFace(k === 'h', extras[j])}`;
        bindPress(t, () => takeBack(r.id, j));
      });
      // circle the strokes a glass covers, in cobalt chalk
      if (!sum) {
        let used = 0;
        tokens.forEach((k, j) => {
          const per = k === 'w' ? d.unit : d.unit / 2;
          const from = used;
          used += per;
          if (extras[j]) return;
          const pos = strokeCells[r.id].pos;
          const a = pos[from];
          const b = pos[Math.min(pos.length - 1, Math.max(from, Math.ceil(used) - 1))];
          if (a == null) return;
          ns('rect', { x: a - 9, y: y - 27, width: b - a + 20, height: 54, rx: 20, fill: 'none', stroke: COVER, 'stroke-width': 2.6, opacity: 0.9, 'pointer-events': 'none' }, g);
        });
      }
    });
    drawSources();
  }

  function takeBack(rowId, j) {
    if (!shell.active()) return;
    // once every row is covered the glasses are how she chooses her answer; Undo still takes things back
    if (d.mode === 'build' && tally.allCovered(puzzle, shell.state())) {
      rowTap(rowId);
      return;
    }
    const n = tally.take(puzzle, shell.state(), rowId, j);
    if (n !== shell.state()) {
      app.sfx.coinBack();
      shell.setState(n);
    }
  }

  function addTo(rowId, kind) {
    const st = shell.state();
    const n = tally.place(puzzle, st, rowId, kind);
    if (n === st) return false;
    app.sfx.tink(2200);
    audrey.set('counting');
    scene.scope.later(() => audrey.set('idle'), 900);
    shell.setState(n, { added: true });
    return true;
  }

  // taps on a row label choose it as the answer (p14), once every row is covered
  function rowTap(rowId) {
    if (d.mode !== 'build') return false;
    const st = shell.state();
    if (!tally.allCovered(puzzle, st)) return false;
    const n = tally.answer(puzzle, st, rowId);
    app.sfx.tap();
    shell.setState(n);
    return true;
  }

  let askShown = false;
  function refresh(info = {}) {
    const st = shell.state();
    drawRows(st);
    const all = tally.allCovered(puzzle, st);
    shell.primary?.api.setLabel(d.mode === 'build' && all ? "That's my answer" : 'Ready', d.mode === 'build' && all ? "That's my answer" : 'Ready');
    shell.setPrimaryDim(!all || (d.mode === 'build' && !st.answer));
    if (d.mode === 'build' && all && !askShown) {
      askShown = true;
      app.say({ who: 'narrator', text: puzzle.ask });
    }
    if (!all) askShown = false;
    // row taps only matter at the answer stage; the lane stays a drop target
    for (const [id, node] of Object.entries(rowNodes)) {
      node.addEventListener('pointerdown', (e) => {
        if (all && d.mode === 'build' && !drag.selected && !e.target.closest('[data-piece]')) {
          e.stopPropagation();
          rowTap(id);
        }
      }, { capture: false });
    }
    void info;
  }

  function primary() {
    const st = shell.state();
    if (!tally.allCovered(puzzle, st)) {
      app.say('early.tally');
      const row = tally.buildRows(puzzle).find((id) => !tally.rowExact(puzzle, st, id));
      pulseRow(row);
      return;
    }
    if (d.mode === 'build' && !tally.answerRight(puzzle, st)) {
      app.say(st.answer ? 'tally.look' : { who: 'narrator', text: puzzle.ask });
      return;
    }
    audrey.set('glad');
    shell.solved();
  }

  function pulseRow(id) {
    const lane = rowNodes[id];
    if (!lane) return;
    const b = lane.getBBox?.() || { x: 0, y: 0, width: 200, height: 70 };
    const ring = svgEl('rect', { x: sx + 36, y: b.y, width: sw - 72, height: b.height, rx: 18, class: 'pulse-ring' }, rowsG);
    scene.scope.later(() => ring.remove(), 4400);
  }

  function glow(step) {
    if (!step) return;
    if (step.do === 'token') {
      const node = sources.querySelector(`[data-name="basket:${step.kind === 'h' ? 'half' : 'whole'}"]`);
      if (node) {
        const ring = svgEl('circle', { r: 52, class: 'pulse-ring' }, node);
        scene.scope.later(() => ring.remove(), 4400);
      }
      pulseRow(step.row);
    } else if (step.do === 'answer') pulseRow(step.row);
    else if (step.do === 'untoken') pulseRow(step.row);
  }
  async function perform(step) {
    if (!step || step.do === 'press') return;
    if (step.do === 'token') {
      const node = sources.querySelector(`[data-name="basket:${step.kind === 'h' ? 'half' : 'whole'}"]`);
      const lane = rowNodes[step.row];
      if (node && lane) {
        const ghost = node.cloneNode(true);
        ghost.removeAttribute('data-piece');
        front.append(ghost);
        const r = lane.getBoundingClientRect();
        await drag.fly(ghost, art.toArt(r.left + 80, r.top + r.height / 2), 600);
        ghost.remove();
      }
      addTo(step.row, step.kind);
    } else if (step.do === 'untoken') {
      const row = shell.state().rows[step.row];
      const n = tally.take(puzzle, shell.state(), step.row, step.kind ? row.lastIndexOf(step.kind) : null);
      shell.setState(n);
    } else if (step.do === 'answer') rowTap(step.row);
  }

  refresh();
  return {
    refresh,
    primary,
    tipOut() {
      const n = tally.tipOut(puzzle, shell.state());
      if (n !== shell.state()) {
        app.sfx.coinBack();
        shell.setState(n);
      }
    },
    highlight(name) {
      if (name?.startsWith('row:')) pulseRow(name.slice(4));
      else if (name === 'btn:primary') shell.hintTile.api.glow();
    },
    glow,
    perform,
    catWiggle: () => {
      limone.set('wiggle');
      scene.scope.later(() => limone.set('watch'), 2600);
    },
    summary() {
      const st = shell.state();
      const rows = {};
      for (const id of tally.buildRows(puzzle)) rows[id] = { tokens: [...st.rows[id]], covered: tally.covered(puzzle, st, id), exact: tally.rowExact(puzzle, st, id) };
      return { rows, answer: st.answer, allCovered: tally.allCovered(puzzle, st), solved: tally.solved(puzzle, st), mode: d.mode };
    },
    destroy() {
      drag.destroy();
    },
  };
}
