// Coins and lemonade. Matter.js does the settling. The pour is guided into
// the cup so a drop never misses and looks like a mistake. Drawing stays on
// one canvas, and the loop stops when the pour is done.

import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';
import { ease, lerp, loop } from '../../kit/motion.js';
import { coinSvg, cupSvg } from './art.js';
import { playClink, playPlop, playPour, playServe } from './sound.js';

const { Body } = Matter;

function guide(world, x1, y1, x2, y2) {
  const len = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
  const body = world.addWall((x1 + x2) / 2, (y1 + y2) / 2, len, 18);
  Body.setAngle(body, Math.atan2(y2 - y1, x2 - x1));
  body.friction = 0.015;
  return body;
}

/**
 * A cup under a spout. `count` drops start at the spout and run down two
 * guides into the bowl. Gravity is the kit's gentle pull.
 */
export function createPour({
  width = 360,
  height = 280,
  spout = { x: 250, y: 48 },
  cup = { x: 130, rim: 150, w: 96, h: 84 },
  count = 7,
} = {}) {
  const w = Math.max(40, width);
  const h = Math.max(40, height);
  const world = createWorld({ width: w, height: h, gravity: 1.55, floor: false });
  const left = cup.x - cup.w / 2;
  const right = cup.x + cup.w / 2;
  const floorY = cup.rim + cup.h;
  const mouth = cup.rim + 8;
  guide(world, spout.x - 32, spout.y - 18, left + 6, mouth);
  guide(world, spout.x + 26, spout.y - 12, right - 6, mouth);
  world.addWall(left - 8, cup.rim + cup.h / 2, 16, cup.h + 12);
  world.addWall(right + 8, cup.rim + cup.h / 2, 16, cup.h + 12);
  const floor = world.addWall(cup.x, floorY + 10, cup.w + 20, 24);
  floor.friction = 0.6;
  const drops = [];
  const dx = cup.x - spout.x;
  const dy = Math.max(12, mouth - spout.y);
  const len = Math.max(1, Math.hypot(dx, dy));
  for (let i = 0; i < count; i += 1) {
    // Stay inside the wide mouth of the guides. A wide scatter falls beside them.
    const body = world.addBall(
      spout.x + (i - (count - 1) / 2) * 1.6,
      spout.y - 6 + (i % 2) * 3,
      5,
      {
        restitution: 0.04,
        friction: 0.04,
        frictionAir: 0.01,
        density: 0.002,
        label: 'drop',
      },
    );
    Body.setVelocity(body, {
      x: (dx / len) * 0.85,
      y: 0.65 + (i % 3) * 0.12,
    });
    drops.push(body);
  }
  const shape = { ...cup, left, right, floorY };
  function contains(place) {
    return place.x > left - 4
      && place.x < right + 4
      && place.y > cup.rim - 8
      && place.y < floorY + 20;
  }
  return { world, drops, cup: shape, contains };
}

/** A drop that has left the scene is put back in the bowl. The cup still fills. */
export function keepInCup(pour) {
  const { world, cup } = pour;
  pour.drops.forEach((body, index) => {
    const place = world.place(body);
    const lost = !Number.isFinite(place.y)
      || place.y > world.height + 24
      || place.x < -30
      || place.x > world.width + 30;
    if (!lost) return;
    const nudge = ((index % 5) - 2) * Math.min(8, cup.w * 0.08);
    Body.setPosition(body, { x: cup.x + nudge, y: cup.rim + 18 });
    Body.setVelocity(body, { x: 0, y: 1.2 });
  });
}

/** The coin jar. Call `addCoin` as each coin arrives, then `step`. */
export function createJar({ width = 64, height = 96 } = {}) {
  const w = Math.max(36, width);
  const h = Math.max(48, height);
  const world = createWorld({ width: w, height: h, gravity: 1.7 });
  world.addWall(-18, h / 2, 36, h + 120);
  world.addWall(w + 18, h / 2, 36, h + 120);
  const radius = Math.max(5, Math.min(8, w * 0.16));
  const coins = [];
  function addCoin(i = coins.length) {
    const body = world.addBall(
      w * (0.36 + (i % 2) * 0.28),
      8 + (i % 3) * 3,
      radius,
      {
        restitution: 0.28,
        friction: 0.58,
        frictionAir: 0.02,
        density: 0.004,
        label: 'coin',
      },
    );
    Body.setVelocity(body, { x: i % 2 ? 0.7 : -0.55, y: 1.5 });
    coins.push(body);
    return body;
  }
  return { world, coins, radius, addCoin, width: w, height: h };
}

function fitCanvas(canvas, ctx, w, h) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const bw = Math.max(1, Math.round(w * dpr));
  const bh = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function relTo(el, origin) {
  const a = el.getBoundingClientRect();
  const b = origin.getBoundingClientRect();
  return {
    x: a.left - b.left,
    y: a.top - b.top,
    w: a.width,
    h: a.height,
    cx: a.left - b.left + a.width / 2,
    cy: a.top - b.top + a.height / 2,
  };
}

function centerOf(el) {
  const a = el.getBoundingClientRect();
  return { x: a.left + a.width / 2, y: a.top + a.height / 2, w: a.width, h: a.height, top: a.top };
}

function drawDrop(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = '#D4A857';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 1.5, y - 1.7, 1.7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fill();
}

function drawPour(ctx, pour, w, h) {
  ctx.clearRect(0, 0, w, h);
  const { cup } = pour;
  let inside = 0;
  const spots = [];
  for (const body of pour.drops) {
    const place = pour.world.place(body);
    if (pour.contains(place)) inside += 1;
    spots.push(place);
  }
  const level = pour.drops.length ? inside / pour.drops.length : 0;
  if (level > 0.02) {
    const bowlW = cup.w * 0.62;
    const bowlTop = cup.rim + cup.h * (1 - level) * 0.78;
    const bowlH = Math.max(4, cup.rim + cup.h - bowlTop);
    const x = cup.x - bowlW / 2;
    const r = Math.min(8, bowlW / 2, bowlH / 2);
    ctx.fillStyle = 'rgba(212, 168, 87, 0.92)';
    ctx.beginPath();
    ctx.moveTo(x + r, bowlTop);
    ctx.lineTo(x + bowlW - r, bowlTop);
    ctx.quadraticCurveTo(x + bowlW, bowlTop, x + bowlW, bowlTop + r);
    ctx.lineTo(x + bowlW, bowlTop + bowlH);
    ctx.lineTo(x, bowlTop + bowlH);
    ctx.lineTo(x, bowlTop + r);
    ctx.quadraticCurveTo(x, bowlTop, x + r, bowlTop);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(cup.x, bowlTop + 2, cup.w * 0.24, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const place of spots) {
    if (place.y < -30 || place.y > h + 30) continue;
    drawDrop(ctx, place.x, place.y);
  }
}

function drawCoins(ctx, jar) {
  ctx.clearRect(0, 0, jar.width, jar.height);
  for (const body of jar.coins) {
    const place = jar.world.place(body);
    ctx.save();
    ctx.translate(place.x, place.y);
    ctx.rotate(place.angle);
    ctx.beginPath();
    ctx.arc(0, 0, jar.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#D4A857';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#5E4632';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, jar.radius * 0.42, 0, Math.PI * 2);
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(-jar.radius * 0.28, -jar.radius * 0.32, jar.radius * 0.28, jar.radius * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.restore();
  }
}

function makeFlyer(root, from) {
  const el = document.createElement('div');
  el.className = 'll-fly-coin';
  el.innerHTML = coinSvg();
  el.style.transform = `translate3d(${from.x}px, ${from.y}px, 0)`;
  root.appendChild(el);
  return el;
}

/**
 * Pour the cup, then carry coins into the jar. `onCoin(n)` as each coin lands
 * (or leaves, for a purchase). `onDone` once. Reduced motion skips the picture.
 */
export function createStandMotion({ root, audio, reduced = false } = {}) {
  let stopLoop = () => {};
  const worlds = [];
  const offs = [];
  let closed = false;

  function clear() {
    stopLoop();
    stopLoop = () => {};
    for (const off of offs) off();
    offs.length = 0;
    for (const world of worlds) world.destroy();
    worlds.length = 0;
    root.querySelectorAll?.('.ll-fx, .ll-jar-canvas, .ll-fly-coin').forEach((el) => el.remove());
    root.querySelector?.('.ll-pitcher')?.classList.remove('is-tip');
    root.querySelector?.('.ll-jar-glass')?.classList.remove('is-live');
  }

  function track(world) {
    worlds.push(world);
    return world;
  }

  return {
    pour({ coins = 1, onCoin, onDone } = {}) {
      clear();
      closed = false;
      const scene = root.querySelector?.('.ll-scene');
      const pitcher = root.querySelector?.('.ll-pitcher');
      const cupEl = root.querySelector?.('.ll-serve-cup');
      const glass = root.querySelector?.('.ll-jar-glass');
      const fromEl = root.querySelector?.('.ll-customer') || pitcher;
      if (reduced || !scene || !pitcher || !cupEl || !glass) {
        for (let i = 1; i <= coins; i += 1) onCoin?.(i);
        onDone?.();
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.className = 'll-fx';
      const ctx = canvas.getContext?.('2d');
      if (!ctx) {
        for (let i = 1; i <= coins; i += 1) onCoin?.(i);
        onDone?.();
        return;
      }
      scene.appendChild(canvas);
      pitcher.classList.add('is-tip');
      playPour(audio);
      const sceneBox = scene.getBoundingClientRect();
      const pit = relTo(pitcher, scene);
      const cupBox = relTo(cupEl, scene);
      const spout = { x: pit.x + pit.w * 0.2, y: pit.y + pit.h * 0.34 };
      const cup = {
        x: cupBox.cx,
        rim: cupBox.y + cupBox.h * 0.2,
        w: Math.max(40, cupBox.w * 0.78),
        h: Math.max(32, cupBox.h * 0.68),
      };
      const pour = createPour({
        width: Math.max(20, sceneBox.width),
        height: Math.max(20, sceneBox.height),
        spout,
        cup,
        count: 8,
      });
      track(pour.world);
      let splashes = 0;
      offs.push(pour.world.onContact((pair) => {
        const label = `${pair.bodyA?.label || ''} ${pair.bodyB?.label || ''}`;
        if (!label.includes('drop')) return;
        splashes += 1;
        if (splashes <= 5) playPlop(audio);
      }));
      fitCanvas(canvas, ctx, sceneBox.width, sceneBox.height);

      let phase = 'pour';
      let jar = null;
      let jarCtx = null;
      let flyers = [];
      let paid = 0;
      let lastArrive = 0;
      let served = false;
      const startedAt = globalThis.performance?.now?.() ?? Date.now();

      function finish() {
        if (closed) return;
        closed = true;
        clear();
        onDone?.();
      }

      function beginCoins(now) {
        phase = 'pay';
        if (!served) {
          served = true;
          playServe(audio);
          const size = cupEl.dataset?.size || 'small';
          cupEl.innerHTML = cupSvg(size, 1, 'll-serve-full');
        }
        canvas.remove();
        if (coins <= 0) {
          finish();
          return;
        }
        glass.classList.add('is-live');
        const gbox = glass.getBoundingClientRect();
        const jarCanvas = document.createElement('canvas');
        jarCanvas.className = 'll-jar-canvas';
        glass.appendChild(jarCanvas);
        jarCtx = jarCanvas.getContext?.('2d') || null;
        if (!jarCtx || gbox.width < 8) {
          for (let i = 1; i <= coins; i += 1) onCoin?.(i);
          finish();
          return;
        }
        jar = createJar({ width: gbox.width, height: gbox.height });
        track(jar.world);
        offs.push(jar.world.onContact((pair) => {
          const label = `${pair.bodyA?.label || ''} ${pair.bodyB?.label || ''}`;
          if (label.includes('coin')) playClink(audio);
        }));
        fitCanvas(jarCanvas, jarCtx, gbox.width, gbox.height);
        const from = centerOf(fromEl);
        const to = { x: gbox.left + gbox.width / 2, y: gbox.top + 8 };
        flyers = Array.from({ length: coins }, (_, i) => ({
          el: makeFlyer(root, from),
          from,
          to,
          delay: i * 90,
          dur: 620,
          born: now,
          arrived: false,
          jx: (i % 2 ? 10 : -10),
        }));
      }

      stopLoop = loop((dt, now) => {
        if (closed) return;
        const time = typeof now === 'number' ? now : (globalThis.performance?.now?.() ?? Date.now());
        if (phase === 'pour') {
          pour.world.step(dt);
          keepInCup(pour);
          const box = scene.getBoundingClientRect();
          fitCanvas(canvas, ctx, box.width, box.height);
          drawPour(ctx, pour, box.width, box.height);
          const inside = pour.drops.filter((body) => pour.contains(pour.world.place(body))).length;
          const elapsed = time - startedAt;
          if (elapsed > 1500 || (elapsed > 980 && inside >= pour.drops.length - 1)) beginCoins(time);
          return;
        }
        if (!jar || !jarCtx) return;
        jar.world.step(dt);
        const gbox = glass.getBoundingClientRect();
        fitCanvas(glass.querySelector('.ll-jar-canvas'), jarCtx, gbox.width, gbox.height);
        drawCoins(jarCtx, jar);
        let pending = false;
        for (const fly of flyers) {
          if (fly.arrived) continue;
          const u = (time - fly.born - fly.delay) / fly.dur;
          if (u < 0) {
            pending = true;
            continue;
          }
          const e = ease.outCubic(Math.min(1, u));
          const x = lerp(fly.from.x, fly.to.x, e) + fly.jx * Math.sin(Math.PI * e);
          const y = lerp(fly.from.y, fly.to.y, e) - Math.sin(Math.PI * e) * 42;
          fly.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          if (u < 1) {
            pending = true;
            continue;
          }
          fly.arrived = true;
          fly.el.remove();
          jar.addCoin(paid);
          paid += 1;
          lastArrive = time;
          onCoin?.(paid);
          playClink(audio);
        }
        const settled = !pending && paid >= coins && time - lastArrive > 420;
        if (settled) finish();
      });
    },

    spend({ count = 1, target, onCoin, onDone } = {}) {
      clear();
      closed = false;
      const glass = root.querySelector?.('.ll-jar-glass');
      if (reduced || !glass || !target || count <= 0) {
        for (let i = 1; i <= count; i += 1) onCoin?.(i);
        onDone?.();
        return;
      }
      const from = centerOf(glass);
      const to = centerOf(target);
      const flyers = Array.from({ length: count }, (_, i) => ({
        el: null,
        delay: i * 55,
        dur: 280,
        left: false,
        arrived: false,
        jx: (i % 2 ? 8 : -8),
      }));
      const born = globalThis.performance?.now?.() ?? Date.now();
      stopLoop = loop((dt, now) => {
        if (closed) return;
        const time = typeof now === 'number' ? now : (globalThis.performance?.now?.() ?? Date.now());
        let pending = false;
        for (const fly of flyers) {
          const u = (time - born - fly.delay) / fly.dur;
          if (u < 0) {
            pending = true;
            continue;
          }
          if (!fly.left) {
            fly.left = true;
            fly.el = makeFlyer(root, from);
            onCoin?.(flyers.filter((item) => item.left).length);
            playClink(audio);
          }
          const e = ease.outCubic(Math.min(1, u));
          const x = lerp(from.x, to.x, e) + fly.jx * Math.sin(Math.PI * e);
          const y = lerp(from.y, to.y, e) - Math.sin(Math.PI * e) * 28;
          fly.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          if (u < 1) {
            pending = true;
            continue;
          }
          if (!fly.arrived) {
            fly.arrived = true;
            fly.el.remove();
          }
        }
        if (!pending) {
          closed = true;
          clear();
          onDone?.();
        }
      });
    },

    destroy() {
      closed = true;
      clear();
    },
  };
}
