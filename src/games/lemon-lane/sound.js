// Lemon Lane's noises. Every one goes through the shared mixer.
// A few soft wooden notes at a time, so a flurry of taps stays quiet.

import { withMix } from '../../sound.js';

const MAX = 5;
let active = 0;
let lastClink = 0;
let lastPlop = 0;

const PLACE = {
  lemon: 659.25,
  sugar: 587.33,
  water: 392,
  ice: 523.25,
  cookie: 440,
};

function hold(ms) {
  active += 1;
  const release = () => {
    active = Math.max(0, active - 1);
  };
  const id = setTimeout(release, ms);
  id.unref?.();
}

function room() {
  return active < MAX;
}

function ampOf(ctx, dest, time, peak, dur) {
  const amp = ctx.createGain();
  const level = Math.max(0.0001, peak);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.exponentialRampToValueAtTime(level, time + Math.min(0.018, dur * 0.35));
  amp.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(dur, 0.03));
  amp.connect(dest);
  return amp;
}

function tone(ctx, dest, time, freq, dur, peak, type = 'sine') {
  const amp = ampOf(ctx, dest, time, peak, dur);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(48, freq), time);
  osc.connect(amp);
  osc.start(time);
  osc.stop(time + dur + 0.03);
  return osc;
}

/** A picture landing in the pitcher. Pentatonic, short, quiet. */
export function playPlace(audio, id) {
  if (!audio || !room()) return;
  const freq = PLACE[id] || 494;
  hold(160);
  withMix(audio, (ctx, dest, time) => {
    tone(ctx, dest, time, freq, 0.12, 0.04, 'sine');
    tone(ctx, dest, time + 0.012, freq * 1.5, 0.1, 0.016, 'triangle');
  });
}

/** Two coins touching. Rate-limited so a pile does not become a rattle. */
export function playClink(audio) {
  const now = globalThis.performance?.now?.() ?? Date.now();
  if (!audio || !room() || now - lastClink < 90) return;
  lastClink = now;
  hold(110);
  withMix(audio, (ctx, dest, time) => {
    tone(ctx, dest, time, 1480, 0.055, 0.028, 'sine');
    tone(ctx, dest, time + 0.008, 1976, 0.045, 0.014, 'triangle');
  });
}

/** A drop meeting the cup. Lower and softer than a coin. */
export function playPlop(audio) {
  const now = globalThis.performance?.now?.() ?? Date.now();
  if (!audio || !room() || now - lastPlop < 120) return;
  lastPlop = now;
  hold(140);
  withMix(audio, (ctx, dest, time) => {
    const osc = tone(ctx, dest, time, 420, 0.09, 0.02, 'sine');
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.09);
  });
}

/** Lemonade leaving the pitcher. A low filtered pour, once. */
export function playPour(audio) {
  if (!audio || !room()) return;
  hold(480);
  withMix(audio, (ctx, dest, time) => {
    const seconds = 0.4;
    const rate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(rate * seconds));
    const buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      const env = Math.sin(Math.PI * t) * (1 - t * 0.35);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(880, time);
    filter.frequency.exponentialRampToValueAtTime(380, time + seconds);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(0.035, time + 0.05);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + seconds);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(dest);
    source.start(time);
    source.stop(time + seconds + 0.02);
    tone(ctx, dest, time, 494, 0.32, 0.018, 'sine');
  });
}

/** The cup is in their hands. A quiet fifth, not a fanfare. */
export function playServe(audio) {
  if (!audio || !room()) return;
  hold(280);
  withMix(audio, (ctx, dest, time) => {
    tone(ctx, dest, time, 523.25, 0.16, 0.03, 'triangle');
    tone(ctx, dest, time + 0.07, 784, 0.18, 0.022, 'sine');
  });
}

/** Coins leaving the jar for something the stand needed. */
export function playSpend(audio) {
  if (!audio || !room()) return;
  hold(240);
  withMix(audio, (ctx, dest, time) => {
    tone(ctx, dest, time, 330, 0.1, 0.03, 'triangle');
    tone(ctx, dest, time + 0.06, 494, 0.14, 0.022, 'sine');
  });
}

/** The pitcher poured back out. A short step down. */
export function playEmpty(audio) {
  if (!audio || !room()) return;
  hold(180);
  withMix(audio, (ctx, dest, time) => {
    const osc = tone(ctx, dest, time, 392, 0.12, 0.025, 'sine');
    osc.frequency.exponentialRampToValueAtTime(262, time + 0.12);
  });
}
