// Rewrites src/games/lemon-lane/puzzles.js and story.js data blocks from the json blocks of docs/DESIGN.md.
// Run: node docs/sync-data.mjs   (the design test fails when the two drift apart)
import { readFileSync, writeFileSync } from 'node:fs';
const md = readFileSync(new URL('./DESIGN.md', import.meta.url), 'utf8');
const block = (tag) => JSON.parse(md.match(new RegExp('```json ' + tag + '\\n([\\s\\S]*?)\\n```'))[1]);
const P = block('puzzles');
const S = block('story');
const puzzles = ['{', `"rules": ${JSON.stringify(P.rules)},`, '"puzzles": ['];
P.puzzles.forEach((p, i) => puzzles.push(` ${JSON.stringify(p)}${i < P.puzzles.length - 1 ? ',' : ''}`));
puzzles.push(']', '}');
const story = ['{', `"speakers": ${JSON.stringify(S.speakers)},`, '"lines": {'];
const e = Object.entries(S.lines);
e.forEach(([k, v], i) => story.push(` ${JSON.stringify(k)}: ${JSON.stringify(v)}${i < e.length - 1 ? ',' : ''}`));
story.push('}', '}');
const patch = (file, body, extra) => {
  const p = new URL(`../src/games/lemon-lane/${file}`, import.meta.url);
  let s = readFileSync(p, 'utf8');
  s = s.replace(/const DATA = [\s\S]*?\n};\n/, `const DATA = ${body.join('\n')};\n`);
  if (extra) s = s.replace(/const STORY_CHAPTERS = .*;\n/, `const STORY_CHAPTERS = ${JSON.stringify(S.chapters)};\n`);
  writeFileSync(p, s);
};
patch('puzzles.js', puzzles, true);
patch('story.js', story, false);
console.log('synced', P.puzzles.length, 'puzzles and', e.length, 'lines');
