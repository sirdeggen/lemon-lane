// The top bar: Home (always top-left), Lane, chapter ribbon, Sound and Voice.
import { el, place, tile, fitLabel } from './kit.js';
import { CHAPTERS } from '../puzzles.js';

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
    const r = el('div', 'ribbon', null, ribbon);
    place(r, rects.ribbon);
    r.style.fontSize = `${fitLabel(ribbon.toUpperCase(), rects.ribbon.w - 56, 18)}px`;
    scene.el.append(r);
    out.ribbon = r;
  }
  return out;
}

export const chapterName = (n) => CHAPTERS[Math.max(0, Math.min(4, n - 1))].name;
