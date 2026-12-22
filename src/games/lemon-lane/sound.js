// Lemon Lane's noises: glass, ceramic and brass, warm and close, over the sea. Everything goes through the shared
// mixer (withMix). Quiet voices, at most MAX at a time, every effect rate-limited. The game works silent.
import { withMix } from '../../sound.js';

export const MAX = 5;
let active = 0;
const lastAt = {};

const now = () => globalThis.performance?.now?.() ?? Date.now();

export function hold(ms) {
  active += 1;
  const id = setTimeout(() => {
    active = Math.max(0, active - 1);
  }, ms);
  id.unref?.();
}
export const room = () => active < MAX;
export const activeVoices = () => active;
export const resetVoices = () => {
  active = 0;
  for (const k of Object.keys(lastAt)) delete lastAt[k];
};

/** Rate limit by name: true when this effect may play. */
function ok(name, gapMs = 60) {
  const t = now();
  if (t - (lastAt[name] ?? -1e9) < gapMs) return false;
  lastAt[name] = t;
  return room();
}

export function ampOf(ctx, dest, time, peak, dur, attack = 0.018) {
  const amp = ctx.createGain();
  const level = Math.max(0.0001, Math.min(peak, 0.035));
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.exponentialRampToValueAtTime(level, time + Math.min(attack, dur * 0.35));
  amp.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(dur, 0.03));
  amp.connect(dest);
  return amp;
}

export function tone(ctx, dest, time, freq, dur, peak, type = 'sine', attack = 0.018) {
  const amp = ampOf(ctx, dest, time, peak, dur, attack);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), time);
  osc.connect(amp);
  osc.start(time);
  osc.stop(time + dur + 0.03);
  return osc;
}

function noiseBuffer(ctx, seconds) {
  const rate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Filtered noise: a burst (hands, water, sugar). `f0` to `f1` sweeps the filter over the length. */
export function noise(ctx, dest, time, dur, peak, { type = 'bandpass', f0 = 1000, f1 = null, q = 1, attack = 0.02 } = {}) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f0, time);
  if (f1) filter.frequency.exponentialRampToValueAtTime(f1, time + dur);
  const amp = ampOf(ctx, dest, time, peak, dur, attack);
  source.connect(filter);
  filter.connect(amp);
  source.start(time);
  source.stop(time + dur + 0.04);
  return source;
}

const COIN_F = { 1: 1760, 2: 1568, 5: 1318, 10: 1047 };
const COIN_D = { 1: 0.09, 2: 0.11, 5: 0.14, 10: 0.18 };
const SEMI = (n) => 2 ** (n / 12);

/** The effect set. `on()` says whether the Sound switch is on; every effect returns at once when it is off. */
export function createSfx(audio, on = () => true) {
  const play = (name, gap, fn, ms = 300) => {
    if (!audio || !on() || !ok(name, gap)) return;
    hold(ms);
    withMix(audio, (ctx, dest, t) => {
      try {
        fn(ctx, dest, t);
      } catch {
        // A sound must not break the tap that asked for it.
      }
    });
  };
  return {
    tap: () => play('tap', 80, (c, d, t) => tone(c, d, t, 660, 0.03, 0.012, 'triangle'), 80),
    coinTink: (v = 1) => play('coin', 50, (c, d, t) => {
      const f = COIN_F[v] || 1568;
      tone(c, d, t, f, COIN_D[v] || 0.1, 0.035, 'sine', 0.008);
      tone(c, d, t, f * 2.76, (COIN_D[v] || 0.1) * 0.7, 0.014, 'sine', 0.008);
      tone(c, d, t + 0.012, 220, 0.04, 0.014, 'sine', 0.006);
    }, 220),
    coinUp: () => play('coinUp', 60, (c, d, t) => tone(c, d, t, 900, 0.03, 0.012, 'triangle'), 60),
    coinBack: () => play('coinBack', 60, (c, d, t) => tone(c, d, t, 700, 0.04, 0.012, 'triangle'), 70),
    beam: () => play('beam', 250, (c, d, t) => noise(c, d, t, 0.08, 0.01, { f0: 600, f1: 400, q: 3 }), 100),
    level: () => play('level', 400, (c, d, t) => {
      tone(c, d, t, 1318.5, 0.16, 0.03, 'triangle');
      tone(c, d, t, 1318.5, 0.16, 0.012, 'sine');
      tone(c, d, t + 0.11, 1568, 0.16, 0.03, 'triangle');
    }, 320),
    count: () => play('count', 90, (c, d, t) => tone(c, d, t, 1568, 0.12, 0.02), 140),
    handOver: () => play('handOver', 400, (c, d, t) => {
      noise(c, d, t, 0.12, 0.02, { f0: 3000, q: 1.5 });
      tone(c, d, t + 0.1, 523.25, 0.16, 0.025);
      tone(c, d, t + 0.1, 783.99, 0.16, 0.02);
    }, 320),
    squeeze: () => play('squeeze', 300, (c, d, t) => {
      noise(c, d, t, 0.5, 0.03, { f0: 900, f1: 500, q: 2, attack: 0.06 });
      const o = tone(c, d, t + 0.5, 700, 0.09, 0.03);
      o.frequency.exponentialRampToValueAtTime(350, t + 0.59);
    }, 650),
    sugar: () => play('sugar', 200, (c, d, t) => noise(c, d, t, 0.25, 0.018, { type: 'highpass', f0: 5000, attack: 0.09 }), 300),
    water: () => play('water', 300, (c, d, t) => {
      noise(c, d, t, 0.5, 0.03, { type: 'lowpass', f0: 800, f1: 420, attack: 0.05 });
      for (let i = 0; i < 3; i += 1) {
        const o = tone(c, d, t + 0.08 + i * 0.13, 500 + i * 140, 0.03, 0.014);
        o.frequency.exponentialRampToValueAtTime(900, t + 0.11 + i * 0.13);
      }
    }, 550),
    taste: (verdict) => play('taste', 300, (c, d, t) => {
      noise(c, d, t, 0.08, 0.02, { f0: 400, f1: 1400, q: 2 });
      const v = t + 0.1;
      if (verdict === 'good') {
        tone(c, d, v, 523.25, 0.12, 0.03, 'triangle');
        tone(c, d, v + 0.12, 659.25, 0.14, 0.03, 'triangle');
      } else if (verdict === 'sour') {
        const o = tone(c, d, v, 392, 0.25, 0.03, 'triangle');
        o.frequency.linearRampToValueAtTime(370, v + 0.25);
        const lfo = c.createOscillator();
        const lg = c.createGain();
        lfo.frequency.value = 6;
        lg.gain.value = 8;
        lfo.connect(lg);
        lg.connect(o.frequency);
        lfo.start(v);
        lfo.stop(v + 0.28);
      } else if (verdict === 'sweet') {
        const o = tone(c, d, v, 440, 0.3, 0.03, 'sine');
        o.frequency.linearRampToValueAtTime(523.25, v + 0.3);
      } else if (verdict === 'weak') tone(c, d, v, 164.8, 0.2, 0.03, 'sine');
      else tone(c, d, v, 659.25, 0.18, 0.03, 'triangle', 0.02);
    }, 600),
    pour: (n = 3) => play('pour', 400, (c, d, t) => {
      noise(c, d, t, 0.5, 0.025, { type: 'lowpass', f0: 800, f1: 420, attack: 0.05 });
      for (let i = 0; i < Math.min(n, 8); i += 1) tone(c, d, t + 0.4 + i * 0.12, 2200, 0.04, 0.02, 'triangle', 0.004);
    }, 600 + n * 90),
    tileLaid: () => play('tile', 400, (c, d, t) => {
      noise(c, d, t, 0.04, 0.025, { f0: 2500, q: 1 });
      tone(c, d, t, 600, 0.06, 0.025);
      [523.25, 659.25, 783.99].forEach((f, i) => tone(c, d, t + 0.1 + i * 0.1, f, 0.12, 0.025));
    }, 500),
    hint: () => play('hint', 400, (c, d, t) => {
      tone(c, d, t, 1760, 0.8, 0.02);
      tone(c, d, t, 2637, 0.8, 0.012);
    }, 800),
    purr: () => play('purr', 800, (c, d, t) => {
      const s = noise(c, d, t, 1.2, 0.01, { type: 'lowpass', f0: 200, attack: 0.2 });
      return s;
    }, 1200),
    sip: () => play('sip', 200, (c, d, t) => noise(c, d, t, 0.1, 0.018, { f0: 400, f1: 1400, q: 2 }), 150),
    page: () => play('page', 300, (c, d, t) => noise(c, d, t, 0.2, 0.012, { f0: 1800, f1: 900, q: 0.8 }), 250),
    stamp: () => play('stamp', 200, (c, d, t) => {
      tone(c, d, t, 180, 0.09, 0.03);
      noise(c, d, t, 0.05, 0.02, { f0: 900, q: 1 });
    }, 150),
    chord: () => play('chord', 3000, (c, d, t) => [261.63, 329.63, 392, 493.88].forEach((f) => tone(c, d, t, f, 3.4, 0.012, 'sine', 1.6)), 3600),
    tink: (f = 2200) => play('tink', 70, (c, d, t) => tone(c, d, t, f, 0.04, 0.02, 'triangle', 0.004), 60),
    fountain: () => play('fountain', 300, (c, d, t) => noise(c, d, t, 0.6, 0.008, { f0: 3600, q: 0.7, attack: 0.1 }), 700),
  };
}

// ---- ambient beds and Tomas's tune -----------------------------------------------------------------------------

/**
 * The ambient bed: the sea always, plus one thing per chapter. `setChapter(n)` crossfades, `stop()` fades out.
 * It only runs while `on()` is true and the page is visible.
 */
export function createBed(audio, on = () => true) {
  let ch = 0;
  let timer = null;
  let nodes = null;
  let running = false;
  const stopNodes = (n, fade = 0.4) => {
    if (!n) return;
    try {
      const t = n.ctx.currentTime;
      n.gain.gain.cancelScheduledValues(t);
      n.gain.gain.setValueAtTime(Math.max(0.0001, n.gain.gain.value), t);
      n.gain.gain.exponentialRampToValueAtTime(0.0001, t + fade);
      n.sources.forEach((s) => s.stop(t + fade + 0.05));
    } catch {
      // already stopped
    }
  };
  const start = (chapter) => {
    withMix(audio, (ctx, dest, t) => {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(1, t + 2);
      gain.connect(dest);
      const sources = [];
      // sea: brown noise through a 400 Hz lowpass with a slow swell
      const buf = ctx.createBuffer(1, (ctx.sampleRate || 44100) * 4, ctx.sampleRate || 44100);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i += 1) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 400;
      const swell = ctx.createGain();
      swell.gain.value = chapter === 5 ? 0.009 : 0.012;
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.08;
      lg.gain.value = swell.gain.value * 0.5;
      lfo.connect(lg);
      lg.connect(swell.gain);
      src.connect(lp);
      lp.connect(swell);
      swell.connect(gain);
      src.start(t);
      lfo.start(t);
      sources.push(src, lfo);
      if (chapter === 2) {
        // cicadas: 4.2 kHz noise pulsed at 28 Hz, gated slowly
        const nb = ctx.createBufferSource();
        nb.buffer = noiseBuffer(ctx, 2);
        nb.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 4200;
        bp.Q.value = 6;
        const pulse = ctx.createGain();
        pulse.gain.value = 0.003;
        const lf = ctx.createOscillator();
        lf.frequency.value = 28;
        const lfg = ctx.createGain();
        lfg.gain.value = 0.003;
        lf.connect(lfg);
        lfg.connect(pulse.gain);
        const gate = ctx.createGain();
        gate.gain.value = 0.7;
        const gl = ctx.createOscillator();
        gl.frequency.value = 0.4;
        const ggl = ctx.createGain();
        ggl.gain.value = 0.3;
        gl.connect(ggl);
        ggl.connect(gate.gain);
        nb.connect(bp);
        bp.connect(pulse);
        pulse.connect(gate);
        gate.connect(gain);
        nb.start(t);
        lf.start(t);
        gl.start(t);
        sources.push(nb, lf, gl);
      }
      if (chapter === 4 || chapter === 5) {
        const cr = ctx.createOscillator();
        cr.type = 'sine';
        cr.frequency.value = 4800;
        const am = ctx.createGain();
        am.gain.value = chapter === 4 ? 0.004 : 0.003;
        const lf = ctx.createOscillator();
        lf.frequency.value = 6;
        const lfg = ctx.createGain();
        lfg.gain.value = am.gain.value;
        lf.connect(lfg);
        lfg.connect(am.gain);
        cr.connect(am);
        am.connect(gain);
        cr.start(t);
        lf.start(t);
        sources.push(cr, lf);
      }
      nodes = { ctx, gain, sources };
    });
  };
  const oneShots = () => {
    if (!running || !on() || !audio) return;
    if (ch === 1 || ch === 3) {
      withMix(audio, (ctx, dest, t) => {
        const o = tone(ctx, dest, t, 1800, 0.35, 0.01, 'sine', 0.05);
        o.frequency.exponentialRampToValueAtTime(1200, t + 0.35);
      });
    }
    if (ch === 3) withMix(audio, (ctx, dest, t) => tone(ctx, dest, t + 0.4, 1500, 0.03, 0.008, 'triangle', 0.004));
    if (ch === 4) withMix(audio, (ctx, dest, t) => tone(ctx, dest, t, 2093, 0.9, 0.006, 'sine', 0.01));
    timer = setTimeout(oneShots, 3000 + Math.random() * 8000);
  };
  return {
    setChapter(n) {
      if (!audio) return;
      ch = n;
      if (!running || !on()) return;
      stopNodes(nodes, 1.5);
      nodes = null;
      start(n);
    },
    run() {
      if (running || !audio || !on()) return;
      running = true;
      start(ch || 1);
      clearTimeout(timer);
      timer = setTimeout(oneShots, 4000);
    },
    stop() {
      running = false;
      clearTimeout(timer);
      stopNodes(nodes, 0.4);
      nodes = null;
    },
    get running() {
      return running;
    },
  };
}

// Tomas's tune: a tarantella in A minor, 6/8, form A A B A, original. Eighth = 0.192 s.
export const EIGHTH = 0.192;
const N = { 'G#4': 68, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, A5: 81, B5: 83, C6: 84, D6: 86 };
const HZ = (name) => 440 * SEMI(N[name] - 69);
const A_BARS = ['A4 C5 E5 A5 E5 C5', 'A4 C5 E5 C6 B5 A5', 'G#4 B4 D5 B5 D5 B4', 'A4 E5 A5 A5 - -'];
const B_BARS = ['F5 A5 D6 A5 F5 D5', 'E5 A4 C5 E5 A5 E5', 'D5 B4 G#4 B4 D5 F5', 'E5 C5 A4 A4 - -'];
export const TUNE_BARS = [...A_BARS, ...A_BARS, ...B_BARS, ...A_BARS];
const CHORDS = ['Am', 'Am', 'E7', 'Am', 'Am', 'Am', 'E7', 'Am', 'Dm', 'Am', 'E7', 'Am', 'Am', 'Am', 'E7', 'Am'];
const CH_HZ = { Am: [220, 261.63, 329.63], E7: [207.65, 246.94, 293.66], Dm: [220, 293.66, 349.23] };

/** The notes of one bar: [{ at (in eighths), len (in eighths), hz }]. */
export function barNotes(bar) {
  const parts = bar.split(' ');
  const out = [];
  parts.forEach((p, i) => {
    if (p === '-') out[out.length - 1].len += 1;
    else out.push({ at: i, len: 1, hz: HZ(p) });
  });
  return out;
}

export function createTune(audio, on = () => true, duck = () => 1) {
  let timer = null;
  let playing = false;
  let bar = 0;
  let nextTime = 0;
  const schedule = () => {
    if (!playing || !audio) return;
    withMix(audio, (ctx, dest, t0) => {
      const t = Math.max(t0, nextTime || t0);
      const sec = EIGHTH * 6;
      const gain = duck();
      for (const n of barNotes(TUNE_BARS[bar])) {
        const at = t + n.at * EIGHTH;
        const dur = n.len * EIGHTH;
        const amp = ctx.createGain();
        amp.gain.setValueAtTime(0.0001, at);
        amp.gain.exponentialRampToValueAtTime(0.02 * gain, at + 0.018);
        amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2400;
        const saw = ctx.createOscillator();
        saw.type = 'sawtooth';
        const tri = ctx.createOscillator();
        tri.type = 'triangle';
        const gs = ctx.createGain();
        gs.gain.value = 0.6;
        const gt = ctx.createGain();
        gt.gain.value = 0.4;
        for (const o of [saw, tri]) {
          o.frequency.setValueAtTime(n.hz, at);
          const lfo = ctx.createOscillator();
          const lg = ctx.createGain();
          lfo.frequency.value = 5.5;
          lg.gain.value = n.hz * 0.004;
          lfo.connect(lg);
          lg.connect(o.frequency);
          lfo.start(at);
          lfo.stop(at + dur + 0.05);
        }
        saw.connect(gs);
        tri.connect(gt);
        gs.connect(lp);
        gt.connect(lp);
        lp.connect(amp);
        amp.connect(dest);
        saw.start(at);
        tri.start(at);
        saw.stop(at + dur + 0.05);
        tri.stop(at + dur + 0.05);
      }
      for (const beat of [0, 3]) {
        for (const hz of CH_HZ[CHORDS[bar]]) {
          const at = t + beat * EIGHTH;
          const o = ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = hz;
          const a = ctx.createGain();
          a.gain.setValueAtTime(0.0001, at);
          a.gain.exponentialRampToValueAtTime(0.004 * gain, at + 0.01);
          a.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
          o.connect(a);
          a.connect(dest);
          o.start(at);
          o.stop(at + 0.18);
        }
      }
      nextTime = t + sec;
      bar = (bar + 1) % TUNE_BARS.length;
      timer = setTimeout(schedule, Math.max(50, (nextTime - ctx.currentTime - 0.3) * 1000));
    });
  };
  return {
    start() {
      if (playing || !audio || !on()) return;
      playing = true;
      nextTime = 0;
      schedule();
    },
    stop() {
      playing = false;
      clearTimeout(timer);
    },
    get playing() {
      return playing;
    },
  };
}

/** The title's slow pentatonic pluck: C D E G A, one note every 1.8 s, a random walk, until the story begins. */
export function createPluck(audio, on = () => true) {
  const scale = [261.63, 293.66, 329.63, 392, 440, 523.25];
  let i = 2;
  let timer = null;
  let playing = false;
  const step = () => {
    if (!playing) return;
    if (on()) {
      i = Math.max(0, Math.min(scale.length - 1, i + (Math.random() < 0.5 ? -1 : 1)));
      withMix(audio, (ctx, dest, t) => tone(ctx, dest, t, scale[i], 0.9, 0.012, 'triangle', 0.01));
    }
    timer = setTimeout(step, 1800);
  };
  return {
    start() {
      if (playing || !audio) return;
      playing = true;
      timer = setTimeout(step, 600);
    },
    stop() {
      playing = false;
      clearTimeout(timer);
    },
  };
}
