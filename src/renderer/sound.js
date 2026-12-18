// Small, soft UI sounds made with Web Audio — no sound files, same on Mac and Windows.
let ctx = null, master = null;
let enabled = true, volume = 0.6;

export function configure(on, vol) {
  enabled = on !== false;
  if (typeof vol === "number" && isFinite(vol)) volume = Math.max(0, Math.min(1, vol));
  if (master) master.gain.value = volume * 2.4;
}
function ac() {
  if (!enabled || volume <= 0) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = volume * 2.4;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch (e) { return null; }
}
// one soft note: f0 → f1, shaped with a quick attack and smooth decay
function tone(c, { f0, f1 = f0, type = "sine", t = 0, dur = 0.12, gain = 0.12, attack = 0.004 }) {
  const now = c.currentTime + t;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, now);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g); g.connect(master); o.start(now); o.stop(now + dur + 0.02);
}
let noiseBuf = null;
function noise(c, { t = 0, dur = 0.18, from = 500, to = 2600, gain = 0.09, q = 1.2 }) {
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const now = c.currentTime + t;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; f.type = "bandpass"; f.Q.value = q;
  f.frequency.setValueAtTime(from, now); f.frequency.exponentialRampToValueAtTime(to, now + dur);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(gain, now + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(now); s.stop(now + dur + 0.02);
}

const SOUNDS = {
  tap: (c) => tone(c, { f0: 1100, f1: 760, dur: 0.05, gain: 0.07 }),
  select: (c) => { tone(c, { f0: 660, f1: 700, type: "triangle", dur: 0.08, gain: 0.09 }); tone(c, { f0: 1320, dur: 0.05, gain: 0.025 }); },
  pop: (c) => tone(c, { f0: 520, f1: 980, dur: 0.09, gain: 0.1 }),
  page: (c) => noise(c, { dur: 0.2, from: 700, to: 2800, gain: 0.08 }),
  pageBack: (c) => noise(c, { dur: 0.2, from: 2800, to: 700, gain: 0.08 }),
  add: (c) => { tone(c, { f0: 1046.5, dur: 0.16, gain: 0.11 }); tone(c, { f0: 1318.5, t: 0.08, dur: 0.24, gain: 0.11 }); },
  done: (c) => { [784, 987.8, 1318.5].forEach((f, i) => tone(c, { f0: f, t: i * 0.06, dur: 0.2, gain: 0.09 })); },
  undone: (c) => { tone(c, { f0: 880, dur: 0.1, gain: 0.08 }); tone(c, { f0: 660, t: 0.07, dur: 0.14, gain: 0.08 }); },
  star: (c) => { tone(c, { f0: 1568, dur: 0.22, gain: 0.07 }); tone(c, { f0: 2093, t: 0.05, dur: 0.3, gain: 0.06 }); tone(c, { f0: 2637, t: 0.1, dur: 0.35, gain: 0.04 }); },
  unstar: (c) => tone(c, { f0: 1400, f1: 900, dur: 0.14, gain: 0.07 }),
  del: (c) => { tone(c, { f0: 320, f1: 110, dur: 0.18, gain: 0.14 }); noise(c, { dur: 0.12, from: 1800, to: 400, gain: 0.04 }); },
  restore: (c) => { tone(c, { f0: 523.3, f1: 784, dur: 0.18, gain: 0.1 }); tone(c, { f0: 1046.5, t: 0.1, dur: 0.18, gain: 0.06 }); },
  error: (c) => { tone(c, { f0: 247, type: "triangle", dur: 0.1, gain: 0.12 }); tone(c, { f0: 233, type: "triangle", t: 0.11, dur: 0.14, gain: 0.12 }); },
  open: (c) => { tone(c, { f0: 440, f1: 660, dur: 0.14, gain: 0.07 }); noise(c, { dur: 0.14, from: 500, to: 1800, gain: 0.03 }); },
  close: (c) => { tone(c, { f0: 660, f1: 440, dur: 0.12, gain: 0.06 }); },
  login: (c) => { [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(c, { f0: f, t: i * 0.07, dur: 0.26, gain: 0.08 })); },
};
export function play(name) {
  const c = ac(); if (!c || !SOUNDS[name]) return;
  try { SOUNDS[name](c); } catch (e) {}
}
// slider / drag: a tiny tick whose pitch follows the value (0..1), at most ~25 per second
let lastTick = 0;
export function tick(v) {
  const c = ac(); if (!c) return;
  const now = performance.now(); if (now - lastTick < 38) return; lastTick = now;
  tone(c, { f0: 700 + 1500 * Math.max(0, Math.min(1, v)), dur: 0.03, gain: 0.05, attack: 0.002 });
}
// hovering cells while dragging the mouse across the calendar: very quiet, rate-limited
let lastSweep = 0;
export function sweep(i) {
  const c = ac(); if (!c) return;
  const now = performance.now(); if (now - lastSweep < 45) return; lastSweep = now;
  tone(c, { f0: 500 + (i % 7) * 70, dur: 0.035, gain: 0.035, type: "triangle" });
}
