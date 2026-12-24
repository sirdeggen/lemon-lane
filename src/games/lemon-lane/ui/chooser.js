// Free play: two big painted panels, the Tile Studio and the Stand Lab. Both open from the first screen.
import { createStage } from './stage.js';
import { tile, el, place } from './kit.js';
import { topBar } from './bar.js';
import { bindPress } from '../../../press.js';
import { P, LIGHTS } from '../art/palette.js';
import { tileGroup } from '../art/tile.js';
import { placePerson, placeCat } from './figures.js';
import { storyTile } from '../tiles.js';
import * as PR from '../art/props.js';

export function chooserView(app, scene, props) {
  const { w, h } = app;
  const lay = app.layout('chooser');
  const stage = createStage(scene.el, { ch: app.chapterNo(), w, h, kind: 'ground' });
  scene.el.prepend(el('div', 'sky-fallback'));
  const land = w > h;
  // The two doors of free play are two things standing on the lane in front of the stand: an easel with four painted
  // tiles, and a bench with the brass scale. Each is the whole button; its name hangs under it on a small sign.
  // Audrey stands between them, glad, and Limone sits at her feet.
  const compact = !!lay.area; // a phone on its side: the two doors fill the space between the rails
  const bw = compact ? Math.min(300, Math.floor((lay.area.w - 24) / 2)) : land ? Math.min(340, Math.floor((w - 330) / 2)) : Math.min(360, Math.floor((w - 56) / 2));
  const bh = compact ? Math.min(lay.area.h, 300) : land ? Math.max(180, Math.min(420, h - (lay.home.y + lay.home.h) - 120)) : 310;
  const easel = (() => {
    const t = [0, 1, 2, 3].map((i) => `<g transform="translate(${52 + (i % 2) * 102} ${34 + Math.floor(i / 2) * 102}) scale(1)">${tileGroup(storyTile(1 + i * 5), 96, { seed: 4 + i })}</g>`).join('');
    return `<svg viewBox="0 0 300 330" width="100%" height="100%" preserveAspectRatio="xMidYMax meet"><ellipse cx="156" cy="304" rx="132" ry="14" fill="${P.shadow}" opacity=".32" style="mix-blend-mode:multiply"/>
<path d="M62 300L102 40M238 300L198 40M150 40V300" stroke="#6B4A2E" stroke-width="12" stroke-linecap="round"/><path d="M62 300L102 40M238 300L198 40" stroke="#A97B45" stroke-width="7" stroke-linecap="round"/>
<rect x="38" y="20" width="224" height="224" rx="8" fill="#8E6A3A" transform="translate(5 6)"/><rect x="38" y="20" width="224" height="224" rx="8" fill="#C99A55"/><rect x="46" y="28" width="208" height="208" rx="5" fill="${P.cobalt}"/>${t}
<rect x="28" y="248" width="244" height="16" rx="5" fill="#8E6A3A"/><rect x="28" y="244" width="244" height="14" rx="5" fill="#D9A862"/>
<rect x="214" y="206" width="34" height="38" rx="5" fill="${P.terracotta}"/><rect x="214" y="206" width="34" height="9" rx="4" fill="${P.lemon}"/><path d="M60 236L132 214" stroke="#6B4A2E" stroke-width="5" stroke-linecap="round"/><path d="M128 215L142 211" stroke="${P.boug}" stroke-width="7" stroke-linecap="round"/></svg>`;
  })();
  const bench = `<svg viewBox="0 0 300 330" width="100%" height="100%" preserveAspectRatio="xMidYMax meet"><ellipse cx="150" cy="310" rx="140" ry="14" fill="${P.shadow}" opacity=".32" style="mix-blend-mode:multiply"/>
<rect x="34" y="262" width="16" height="46" fill="#8E6A3A"/><rect x="250" y="262" width="16" height="46" fill="#8E6A3A"/><rect x="48" y="282" width="204" height="8" fill="#8E6A3A"/>
<path d="M20 248H280L292 270H8Z" fill="#8E6A3A"/><path d="M20 244H280L290 264H10Z" fill="${P.tile}"/><path d="M20 244H280L290 264H10Z" fill="none" stroke="${P.cobalt}" stroke-width="4"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${34 + i * 32} 244h16l3 20h-16z" fill="${P.cobaltLight}" opacity=".55"/>`).join('')}
<g transform="translate(150 96) scale(.66)">${PR.scaleBase(150)}${PR.scaleBeam()}</g>
<g transform="translate(34 96) scale(.66)">${PR.pan()}</g><g transform="translate(266 96) scale(.66)">${PR.pan({ glaze: true })}</g>
<g transform="translate(34 172) scale(.5)">${PR.lemon(1)}</g><g transform="translate(24 176) scale(.46)">${PR.lemon(1, { seed: 3 })}</g>
<g transform="translate(266 164) scale(.34)">${PR.coin(5)}</g><g transform="translate(266 160) scale(.34)">${PR.coin(2)}</g></svg>`;
  const panels = [{ id: 'studio', name: 'Tile Studio', art: easel }, { id: 'lab', name: 'Stand Lab', art: bench }];
  const gap = compact ? 24 : land ? 170 : 16;
  const total = 2 * bw + gap;
  const x0 = compact ? lay.area.x + (lay.area.w - total) / 2 : (w - total) / 2;
  const top = lay.home.y + lay.home.h + 30;
  const y0 = compact ? lay.area.y + (lay.area.h - bh) / 2 : land ? Math.max(top + 20, h - bh - 70) : Math.max(top + 20, Math.round(h * 0.45));
  panels.forEach((p, i) => {
    const b = el('button', 'choice vignette', { type: 'button', 'data-name': `btn:${p.id}`, 'aria-label': p.name });
    const bx = x0 + i * (bw + gap);
    const by = y0;
    place(b, { x: Math.round(bx), y: Math.round(by), w: bw, h: bh });
    b.innerHTML = `${p.art}<span>${p.name}</span>`;
    bindPress(b, () => {
      if (!app.inputReady) return;
      app.sfx.tap();
      app.go(p.id, { back: { screen: 'chooser', props: { back: props.back || 'title' } } }); // Back from the studio or the lab lands on the chooser again
    });
    scene.el.append(b);
  });
  // Audrey and Limone between them
  const sc = stage.art.s;
  const phone = (w < 500 && !land) || compact;
  const [ax, ay] = stage.art.toArt(w / 2, h - 74);
  const ak = Math.min(1.1, (h * (land ? 0.44 : 0.3)) / 360 / sc);
  if (!phone) placePerson(stage.back, 'audrey', 'glad', { x: ax, y: ay, k: ak, bust: false, light: LIGHTS[0] });
  const [cx2, cy2] = stage.art.toArt(land ? w / 2 + 110 : phone ? w * 0.5 : w * 0.76, phone ? y0 + bh + 60 : h - 74);
  placeCat(stage.front, 'watch', { x: cx2, y: cy2, k: 0.55 });
  topBar(app, scene, lay, { lane: false });
  tile(scene.el, { name: 'btn:back', icon: 'back', label: 'Back', rect: lay.back, onPress: () => { if (app.inputReady) { app.sfx.tap(); app.goBack(props.back); } } });
  return { destroy: () => stage.destroy() };
}
