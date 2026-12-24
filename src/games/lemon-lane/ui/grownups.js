// A small note for grown-ups on a painted board. Plain text, not spoken.
import { tile, el, place } from './kit.js';
import { topBar } from './bar.js';
import { VOICE_CREDIT } from '../../../sound.js';

export function grownupsView(app, scene, props) {
  const { w, h } = app;
  const lay = app.layout('grownups');
  scene.el.append(el('div', 'sky-fallback'));
  const panel = el('div', 'panel', { role: 'region', 'aria-label': 'Note for grown-ups' });
  const px = 24;
  // a phone on its side: the note stands between the two rails, above Close
  if (lay.area) place(panel, lay.area);
  else place(panel, { x: px + (app.ins.left || 0), y: lay.sound.y + lay.sound.h + 18, w: w - 2 * px - (app.ins.left || 0) - (app.ins.right || 0), h: lay.close.y - (lay.sound.y + lay.sound.h + 18) - 16 });
  if (lay.area) panel.style.padding = '10px 16px';
  panel.innerHTML = `<h2>For grown-ups</h2>
<p><b>What this teaches.</b> Making exact amounts with coins and giving change by counting up; ratio and scaling (a recipe made twice or three times as big keeps its taste); reading and building a picture graph; reading cloud and wind signs to predict tomorrow; and checking work twice, because two mistakes can hide each other.</p>
<p><b>Something to talk about.</b> Rosa says: "Count twice. Say true." When is it hard to say true? Who can help you put a mistake right?</p>
<p><b>Something to do away from the screen.</b> Make real lemonade together. Measure with one cup. Taste it, then change the sugar a little at a time. Ask: what happens if we make twice as much?</p>
<p><b>Credits.</b> Lemon Lane is a Sparkle Games story. The words, pictures and music are made in code. Fonts: Pacifico and Andika, SIL Open Font License. ${VOICE_CREDIT}</p>
<p><b>Saves.</b> Your progress is kept on this device only.</p>`;
  scene.el.append(panel);
  // the note always fits: the text shrinks (never below 18 px) instead of scrolling
  let fs = lay.area ? 18 : 22;
  const least = lay.area ? 12 : 18;
  while (panel.scrollHeight > panel.clientHeight + 2 && fs > least) {
    fs -= 1;
    panel.querySelectorAll('p').forEach((p) => { p.style.fontSize = `${fs}px`; p.style.marginBottom = '8px'; });
    if (lay.area) panel.querySelector('h2').style.cssText = 'font-size:20px;margin:0 0 4px';
  }
  topBar(app, scene, lay, { lane: false });
  tile(scene.el, { name: 'btn:close', icon: 'close', label: 'Close', rect: lay.close, primary: true, wide: true, onPress: () => {
    if (!app.inputReady) return;
    app.sfx.tap();
    app.goBack(props.back);
  } });
  return { destroy() {} };
}
