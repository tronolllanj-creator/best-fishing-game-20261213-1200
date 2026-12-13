import { createRng } from './random.js';

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

// Procedural WebAudio for TIDEBELL HARBOR. No audio files: everything is
// synthesised from oscillators, a single cached noise buffer, and filters.
export function createAudio() {
  let ctx = null, master = null, noise = null, muted = false;

  function blip(o, when) {
    if (!ctx || muted) return;
    const t0 = when || ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(0.1, o.from || 440), t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(0.1, o.to), t0 + (o.dur || 0.1));
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(o.amp || 0.3, t0 + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.1));
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + (o.dur || 0.1) + 0.05);
  }

  function noiseHit(o, when) {
    if (!ctx || muted || !noise) return;
    const t0 = when || ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.from || 800, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.to), t0 + (o.dur || 0.1));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(o.amp || 0.25, t0 + (o.attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.1));
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + (o.dur || 0.1) + 0.1);
  }

  function lazy() {
    if (ctx) return;
    const AC = window.AudioContext || (window && window.webkitAudioContext);
    if (!AC) return;
    try {
      ctx = new AC();
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.2), ctx.sampleRate);
      const data = buf.getChannelData(0);
      const rng = createRng(1337);
      for (let i = 0; i < data.length; i++) data[i] = rng.range(-1, 1);
      noise = buf;
      master = ctx.createGain(); master.gain.value = 0.3; master.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }

  function unlock() {
    lazy();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  const api = {
    setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.3; },
    get muted() { return muted; },
    unlock,
    cast() { noiseHit({ from: 500, to: 2600, type: 'bandpass', dur: 0.34, amp: 0.22, attack: 0.05 }); },
    plop() { blip({ from: 300, to: 60, type: 'sine', dur: 0.2, amp: 0.42 }); noiseHit({ from: 1400, to: 300, dur: 0.08, amp: 0.2 }); },
    chime() { const t = ctx ? ctx.currentTime : 0; [880, 1318.5].forEach((f, i) => blip({ from: f, type: 'sine', dur: 0.6, amp: 0.26, attack: 0.005, }, t + i * 0.02)); blip({ from: 1760, type: 'sine', dur: 0.4, amp: 0.12 }, t + 0.04); },
    reel() { const t = ctx ? ctx.currentTime : 0; [660, 990].forEach((f, i) => blip({ from: f, type: 'triangle', dur: 0.05, amp: 0.12 }, t + i * 0.03)); },
    splash() { noiseHit({ from: 3600, to: 600, dur: 0.26, amp: 0.3, attack: 0.004 }); },
    coin() { const t = ctx ? ctx.currentTime : 0; [784, 987.77, 1174.66, 1567.98].forEach((f, i) => blip({ from: f, type: 'triangle', dur: 0.14, amp: 0.16 }, t + i * 0.05)); },
    snap() { noiseHit({ from: 2200, to: 900, type: 'highpass', dur: 0.09, amp: 0.32, attack: 0.002 }); blip({ from: 440, to: 110, type: 'square', dur: 0.12, amp: 0.12 }); },
    bell() { const t = ctx ? ctx.currentTime : 0; [196, 392].forEach((f, i) => blip({ from: f, type: 'sine', dur: 2.0, amp: i ? 0.12 : 0.22, attack: 0.004 }, t + i * 0.015)); },
    buy() { [523.25, 659.25, 783.99].forEach((f, i) => blip({ from: f, type: 'square', dur: 0.09, amp: 0.14 }, (ctx ? ctx.currentTime : 0) + i * 0.06)); },
    escape() { blip({ from: 740, to: 260, type: 'sawtooth', dur: 0.4, amp: 0.16 }); }
  };
  return api;
}
