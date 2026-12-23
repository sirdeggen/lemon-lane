// The top bar: Home (always top-left), Lane, chapter ribbon, Sound and Voice.
import { el, place, tile, fitLabel } from './kit.js';
import { CHAPTERS, PUZZLES } from '../puzzles.js';
import { storyTile } from '../tiles.js';
import { tileSvg } from '../art/tile.js';

export function topBar(app, scene, rects, { lane = true, onLane = null, ribbon = null } = {}) {
  const out = {};
  out.home = tile(scene.el, { name: 'btn:home', icon: 'home', label: 'Home', rect: rects.home, onPress: () => {
    app.sfx.tap();
    app.api.onHome?.();
  } });
  if (lane && rects.lane) out.lane = tile(scene.el, { name: 'btn:lane', icon: 'lane', label: 'Lane', rect: rects.lane, onPress: () => {
    app.sfx.tap();
    onLane?.();
  } });
  const sound = tile(scene.el, { name: 'btn:sound', icon: app.save.settings.sound ? 'sound' : 'soundOff', label: 'Sound', rect: rects.sound, aria: 'Sound', onPress: () => {
    app.setSetting('sound', !app.save.settings.sound);
    paint();
    app.sfx.tap();
  } });
  const voice = tile(scene.el, { name: 'btn:voice', icon: app.save.settings.voice ? 'voice' : 'voiceOff', label: 'Voice', rect: rects.voice, aria: 'Voice', onPress: () => {
    app.setSetting('voice', !app.save.settings.voice);
    paint();
    app.sfx.tap();
  } });
  function paint() {
    const s = app.save.settings;
    sound.api.setIcon(s.sound ? 'sound' : 'soundOff');
    sound.api.setDim(!s.sound);
    sound.setAttribute('aria-pressed', s.sound ? 'true' : 'false');
    voice.api.setIcon(s.voice ? 'voice' : 'voiceOff');
    voice.api.setDim(!s.voice);
    voice.setAttribute('aria-pressed', s.voice ? 'true' : 'false');
  }
  paint();
  out.sound = sound;
  out.voice = voice;
  if (ribbon && rects.ribbon) {
    // one painted sign hangs at the top: the chapter's name, and its tiles (pale slots until they are laid)
    const r = el('div', 'ribbon');
    place(r, rects.ribbon);
    const ids = ribbon.ids || [];
    const cell = Math.min(40, Math.floor(rects.ribbon.h - 18));
    const slotsW = ids.length * (cell + 5);
    const title = el('span', 'rt', null, ribbon.title);
    title.style.fontSize = `${fitLabel(ribbon.title.toUpperCase(), rects.ribbon.w - slotsW - 44, 18)}px`;
    const slots = el('span', 'rs');
    r.append(title, slots);
    const paint = () => {
      slots.innerHTML = ids.map((id) => {
        const n = PUZZLES.findIndex((p) => p.id === id) + 1;
        const done = !!app.save.solved[id];
        const cur = !done && id === ids.find((x) => !app.save.solved[x]);
        return `<span class="rtile${done ? ' done' : cur ? ' cur' : ''}" data-tile="${n}" style="width:${cell}px;height:${cell}px">${done ? tileSvg(storyTile(n), cell).replace(/width="\d+" height="\d+"/, `width="${cell}" height="${cell}"`) : ''}</span>`;
      }).join('');
    };
    paint();
    scene.el.append(r);
    out.ribbon = r;
    out.paintRibbon = paint;
  }
  return out;
}

export const chapterName = (n) => CHAPTERS[Math.max(0, Math.min(4, n - 1))].name;
