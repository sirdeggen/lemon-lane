// Free play: two big painted panels, the Tile Studio and the Stand Lab. Both open from the first screen.
import { createStage } from './stage.js';
import { tile, el, place } from './kit.js';
import { topBar } from './bar.js';
import { bindPress } from '../../../press.js';
import { P } from '../art/palette.js';
import { tileSvg } from '../art/tile.js';
import { storyTile } from '../tiles.js';
import * as PR from '../art/props.js';

export function chooserView(app, scene, props) {
  const { w, h } = app;
  const lay = app.layout('chooser');
  const stage = createStage(scene.el, { ch: app.chapterNo(), w, h, kind: 'ground' });
  scene.el.prepend(el('div', 'sky-fallback'));
  const land = w > h;
  const pw = Math.min(360, Math.floor((w - 120) / (land ? 2 : 1) / 1));
  const ph = Math.min(420, land ? h - 220 : Math.floor((h - 260) / 2));
  const panels = [
    { id: 'studio', name: 'Tile Studio', art: `<svg viewBox="0 0 200 170" width="100%" height="100%">${[0, 1, 2, 3].map((i) => `<g transform="translate(${20 + (i % 2) * 82} ${12 + Math.floor(i / 2) * 78}) scale(1.15)">${tileSvg(storyTile(1 + i * 5), 64).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`).join('')}</svg>` },
    { id: 'lab', name: 'Stand Lab', art: `<svg viewBox="-45 8 290 170" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><g transform="translate(100 52) scale(.46)">${PR.scaleBase(150)}</g><g transform="translate(100 52) scale(.46)">${PR.scaleBeam()}</g><g transform="translate(18 100) scale(.44)">${PR.pan()}</g><g transform="translate(182 100) scale(.44)">${PR.pan({ glaze: true })}</g></svg>` },
  ];
  const gap = 28;
  const total = land ? 2 * pw + gap : pw;
  const x0 = (w - total) / 2;
  const y0 = land ? Math.max(lay.home.y + lay.home.h + 24, (h - ph) / 2) : lay.home.y + lay.home.h + 30;
  // the two doors of free play hang as painted shop signs from one cobalt rail, on cords
  const railY = lay.home.y + lay.home.h + 14;
  const rail = el('div', 'shoprail');
  place(rail, { x: Math.round(x0 - 30), y: railY, w: Math.round(total + 60), h: 16 });
  scene.el.append(rail);
  panels.forEach((p, i) => {
    const b = el('button', 'choice shopsign', { type: 'button', 'data-name': `btn:${p.id}`, 'aria-label': p.name });
    const by = land ? y0 : y0 + i * (ph + 20);
    place(b, { x: land ? x0 + i * (pw + gap) : x0, y: by, w: pw, h: ph });
    b.style.setProperty('--cord', land || i === 0 ? `${Math.max(12, by - railY - 12)}px` : '0px');
    b.innerHTML = `${p.art}<span>${p.name}</span>`;
    bindPress(b, () => {
      if (!app.inputReady) return;
      app.sfx.tap();
      app.go(p.id, { back: { screen: 'chooser', props: { back: props.back || 'title' } } }); // Back from the studio or the lab lands on the chooser again
    });
    scene.el.append(b);
  });
  topBar(app, scene, lay, { lane: false });
  tile(scene.el, { name: 'btn:back', icon: 'back', label: 'Back', rect: lay.back, onPress: () => { if (app.inputReady) { app.sfx.tap(); app.goBack(props.back); } } });
  return { destroy: () => stage.destroy() };
}
