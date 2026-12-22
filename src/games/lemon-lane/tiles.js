// The pavement: 18 story tiles, and the maths behind her own tiles in the studio.
// A quarter is 4 rows of 4 characters; `.` white, c cobalt, l lemon, p pink, t turquoise, g leaf, r terracotta.

export const GLAZES = [
  { id: '.', name: 'white', hex: '#F8F5EC' },
  { id: 'c', name: 'cobalt', hex: '#1E4FA8' },
  { id: 'l', name: 'lemon', hex: '#F6D336' },
  { id: 'p', name: 'pink', hex: '#D93E8C' },
  { id: 't', name: 'turquoise', hex: '#19B3B1' },
  { id: 'g', name: 'leaf', hex: '#4E7D2B' },
  { id: 'r', name: 'terracotta', hex: '#C9532E' },
];

/** The quarters from the design (section 6.7), with a few cells tuned so each tile reads as its motif. */
export const STORY_TILES = [
  ['.l..', 'l.c.', '.c..', '....'],
  ['c.c.', '.l..', 'c.c.', '....'],
  ['.cc.', 'cll.', 'cl..', '....'],
  ['.l.l', 'l.l.', '.l.l', 'l.l.'],
  ['p.p.', '.pp.', 'p.p.', '.p..'],
  ['c.l.', '.cl.', 'll..', '.l..'],
  ['cpcp', 'pcpc', 'cpcp', 'pcpc'],
  ['.t..', 'ttl.', '.t..', '..c.'],
  ['tl.t', '.l..', '.lt.', 't..l'],
  ['cc..', '.cc.', '..cc', '...c'],
  ['rl.r', 'lr.l', '.rl.', 'r.lr'],
  ['ll..', 'll.c', '..cc', '.ccc'],
  ['pl.p', 'lpl.', '.lpl', 'pl.p'],
  ['c...', 'cc..', 'ccc.', 'cccc'],
  ['cc..', 'c.l.', '.l.l', '..ll'],
  ['t.t.', '.ll.', 't.t.', '.t.t'],
  ['c.t.', '.c.t', 't.c.', '.t.c'],
  ['.l..', 'lcl.', '.cl.', '..l.'],
].map(Object.freeze);

/** Index of a glaze character in the 7-glaze palette. */
export const glazeIndex = (ch) => Math.max(0, GLAZES.findIndex((g) => g.id === ch));

/** A 4 by 4 quarter mirrored left-right and top-bottom into 64 cell indexes (row by row of 8). */
export function expand(quarter) {
  const q = quarter.map((row) => [...row].map(glazeIndex));
  const cells = [];
  for (let y = 0; y < 8; y += 1) {
    const qy = y < 4 ? y : 7 - y;
    for (let x = 0; x < 8; x += 1) {
      const qx = x < 4 ? x : 7 - x;
      cells.push(q[qy][qx]);
    }
  }
  return cells;
}

/**
 * Copy the painted cells across the board. ways 4: the upper-left quarter is hers and the rest mirrors it;
 * ways 2: the left half mirrors to the right; ways 1: every cell is hers.
 */
export function mirror(cells, ways) {
  const out = [...cells];
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      let sx = x;
      let sy = y;
      if (ways === 4) {
        sx = x < 4 ? x : 7 - x;
        sy = y < 4 ? y : 7 - y;
      } else if (ways === 2) {
        sx = x < 4 ? x : 7 - x;
      }
      out[y * 8 + x] = cells[sy * 8 + sx];
    }
  }
  return out;
}

export const blankCells = () => Array(64).fill(0);
export const TILE_NAMES = ['Sun', 'Wave', 'Lemon', 'Flower', 'Star', 'Fish', 'Moon', 'Boat'];

/** The cells of a story tile for puzzle number n (1 to 18). */
export const storyTile = (n) => expand(STORY_TILES[Math.max(0, Math.min(17, n - 1))]);
