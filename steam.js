/* The sounds of the steam train and of the diesel train, worked out once as waves: steam is noise, a whistle is several pipes
   blown together, each a little unsteady, with an echo from outside. No sound files. */

const Steam = {
  rate: 32000, waves: null, playing: new Set(),

  make() {
    if (this.waves) return;
    const R = this.rate, noise = () => Math.random() * 2 - 1, TAU = 2 * Math.PI;
    /* A filter for noise: gives the band around f. */
    const band = q => { let l = 0, b = 0; return (x, f) => { const k = 2 * Math.sin(Math.PI * Math.min(f, R / 7) / R); l += k * b; b += k * (x - l - b / q); return b / q; }; };
    /* Takes the sharp top off. */
    const dull = (d, f) => { const k = 1 - Math.exp(-TAU * f / R); let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += k * (d[i] - a); b += k * (a - b); d[i] = b; } return d; };
    const wave = (sec, fn) => { const d = new Float32Array(Math.round(sec * R)); for (let i = 0; i < d.length; i++) d[i] = fn(i / R); return d; };
    /* Echo: several delays that feed themselves, darker each time. */
    const outside = (d, wet, back) => {
      const out = Float32Array.from(d);
      for (const ms of [47.3, 61.9, 73.7, 89.3]) { const n = Math.round(ms * R / 1000), line = new Float32Array(n); let low = 0; for (let i = 0; i < d.length; i++) { const y = line[i % n]; low += 0.3 * (y - low); line[i % n] = d[i] + low * back; out[i] += y * wet / 2; } }
      return out;
    };
    const level = (d, peak) => { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); const n = d.length, e = Math.round(0.03 * R); for (let i = 0; i < n; i++) d[i] *= peak / m * Math.min(1, (n - i) / e); return d; };

    const blows = [[0, 0.3], [0.46, 1.05]], whistle = new Float32Array(Math.round(2.7 * R));      // toot, tooooot
    for (const [f0, loud] of [[349, 1], [440, 0.85], [523, 0.75], [587, 0.45]]) for (const [from, len] of blows) {
      const late = Math.random() * 0.025, air = band(14), beat = Math.random() * TAU;
      let phase = Math.random() * TAU, shake = 0, drift = 0;
      for (let i = Math.round((from + late) * R), t = 0; t < len + 0.4 && i < whistle.length; i++, t += 1 / R) {
        shake += 0.004 * (noise() - shake); drift += 0.0006 * (noise() - drift);
        const off = Math.max(0, t - len), f = f0 * (1 - 0.13 * Math.exp(-t / 0.06) - 0.09 * (1 - Math.exp(-off / 0.12)) + 0.0025 * Math.sin(TAU * 5.1 * t + beat) + 0.25 * drift);
        phase += TAU * f / R;
        const blow = (1 - Math.exp(-t / 0.045)) * Math.exp(-off / 0.07) * (1 + 5 * shake);
        whistle[i] += loud * blow * (Math.sin(phase) + 0.24 * Math.sin(2 * phase) + 0.15 * Math.sin(3 * phase) + 0.05 * Math.sin(4 * phase) + 1.5 * air(noise(), f));
      }
    }
    const hiss = band(0.8);
    for (let i = 0; i < whistle.length; i++) { const t = i / R; let a = 0; for (const [from, len] of blows) if (t > from) a += (1 - Math.exp(-(t - from) / 0.01)) * Math.exp(-Math.max(0, t - from - len) / 0.06) * (0.35 + 0.8 * Math.exp(-(t - from) / 0.05)); whistle[i] += a * hiss(noise(), 2600); }

    /* One stroke of the engine: a burst of steam out of the chimney. Four of them, never quite the same. */
    const chuff = (k, loud) => {
      const low = band(0.9), mid = band(0.8), high = band(0.7);
      return level(outside(dull(wave(0.5, t => {
        const a = (1 - Math.exp(-t / 0.007)) * (Math.exp(-t / 0.055) + 0.16 * Math.exp(-t / 0.15)), open = 1 + 0.9 * Math.exp(-t / 0.035), n = noise();
        return a * (1.5 * low(n, 330 * k * open) + 1.1 * mid(n, 900 * k * open) + 0.4 * high(n, 2400 * k)) + 0.14 * Math.sin(TAU * 82 * k * t) * Math.exp(-t / 0.05) * (1 - Math.exp(-t / 0.004));
      }), 1500), 0.22, 0.45), 0.34 * loud);
    };
    /* Two axles over a joint of the rails: ta-dam. */
    const clack = () => { const a = band(9), b = band(8), c = band(6); return level(outside(wave(0.4, t => { let x = 0; for (const [at, g] of [[0, 0.8], [0.1, 1]]) if (t >= at) x += g * Math.exp(-(t - at) / 0.006); x *= noise(); return 2 * a(x, 210) + 1.2 * b(x, 560) + 0.5 * c(x, 1350); }), 0.15, 0.4), 0.16); };
    /* The horn of a diesel engine: five trumpets blown with air, rich in overtones, a chord. Long, short, long. */
    const honks = [[0, 0.75], [0.98, 0.95]], horn = new Float32Array(Math.round(2.7 * R));
    for (const [f0, loud] of [[208, 1], [247, 0.95], [311, 0.85], [370, 0.8], [415, 0.6]]) for (const [from, len] of honks) {
      const late = Math.random() * 0.03, air = band(5);
      let phase = Math.random() * TAU, shake = 0;
      for (let i = Math.round((from + late) * R), t = 0; t < len + 0.4 && i < horn.length; i++, t += 1 / R) {
        shake += 0.003 * (noise() - shake);
        const off = Math.max(0, t - len), f = f0 * (1 - 0.05 * Math.exp(-t / 0.05) - 0.05 * (1 - Math.exp(-off / 0.1)) + 0.12 * shake);
        phase += TAU * f / R;
        let y = 0; for (let k = 1; k < 8; k++) y += Math.sin(k * phase + k) / (1 + 0.55 * k);
        horn[i] += loud * (1 - Math.exp(-t / 0.05)) * Math.exp(-off / 0.06) * (1 + 4 * shake) * (y + 0.5 * air(noise(), 3 * f));
      }
    }
    /* The big motor: heavy strokes close together, none like the other; the end fits the beginning, so it can go round. */
    const growl = () => {
      const len = 2 * R, strokes = 44, d = new Float32Array(len), low = band(1.2), mid = band(1);
      for (let n = 0; n < strokes; n++) {
        const from = Math.round((n + 0.12 * Math.random()) * len / strokes), loud = 0.75 + 0.35 * Math.random() + (n % 4 ? 0 : 0.35), deep = 62 + 8 * Math.random();
        for (let i = 0; i < 0.16 * R; i++) { const t = i / R, a = (1 - Math.exp(-t / 0.004)) * Math.exp(-t / 0.035), x = noise(); d[(from + i) % len] += loud * a * (0.9 * Math.sin(TAU * deep * t) + 1.3 * low(x, 170) + 0.5 * mid(x, 480)); }
      }
      let m = 0; for (const x of d) m = Math.max(m, Math.abs(x));
      return d.map(x => x * 0.3 / m);
    };
    const release = band(0.8);
    this.waves = {
      whistle: level(outside(whistle, 0.35, 0.72), 0.36),
      horn: level(outside(dull(horn, 2600), 0.35, 0.72), 0.34), motor: growl(),
      chuff0: chuff(1, 1), chuff1: chuff(0.88, 0.8), chuff2: chuff(0.95, 0.92), chuff3: chuff(0.84, 0.76), clack: clack(),
      release: level(dull(wave(1.5, t => (1 - Math.exp(-t / 0.05)) * Math.exp(-t / 0.4) * release(noise(), 1500 + 1700 * Math.exp(-t / 0.5))), 3500), 0.13),
    };
  },

  play(name, gain = 1, speed = 1, round = false) {
    const c = Sound.ctx;
    if (!c || !Sound.volume || (name !== 'whistle' && name !== 'horn' && !Sound.ready())) return;      // strokes must not gather while the sound wakes up
    this.make();
    let b = this.waves[name];
    if (b instanceof Float32Array) { const w = c.createBuffer(1, b.length, this.rate); w.getChannelData(0).set(b); b = this.waves[name] = w; }
    const src = c.createBufferSource(), g = c.createGain(), me = { name, src, g };
    src.buffer = b; src.loop = round; src.playbackRate.value = speed; g.gain.value = gain;
    src.connect(g).connect(Sound.out); src.start();
    this.playing.add(me); src.onended = () => this.playing.delete(me);
    return me;
  },
  /* Changes a sound that goes round. */
  set(p, gain, speed) { const t = Sound.ctx.currentTime; p.g.gain.setTargetAtTime(gain, t, 0.12); p.src.playbackRate.setTargetAtTime(speed, t, 0.2); },
  /* Lets a sound, or all of them, fade at once. */
  stop(name, soft = 0.025) {
    for (const p of this.playing) if (!name || p.name === name) { const t = Sound.ctx.currentTime; p.g.gain.setTargetAtTime(0, t, soft); p.src.stop(t + 6 * soft); this.playing.delete(p); }
  },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) Steam.stop(); });
