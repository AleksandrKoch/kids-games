/* All sounds are made here from noise and tones: no sound files.
   A drawing tool is a loop of noise, shaped to its material; the faster the hand moves, the
   louder and brighter it is, and it dies away as soon as the hand rests. */

const BRUSH = {   // grain: how rough the paper feels, from 0 to 1, and grains a second
  marker: { type: 'bandpass', freq: 900, q: 0.9, grain: 0.35, rate: 45, gain: 0.55 },    // soft felt
  pencil: { type: 'bandpass', freq: 3600, q: 0.9, grain: 0.85, rate: 130, gain: 0.42 },    // dry scratch
  eraser: { type: 'lowpass', freq: 620, q: 0.7, grain: 0.6, rate: 28, gain: 0.6 },        // dull rub
};

const Sound = {
  ctx: null, out: null, now: null, loops: {}, volume: 0.7,

  /* iPadOS lets sound begin only after a finished tap, and stops it when the iPad sleeps. */
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.out = this.ctx.createGain();
        const cap = this.ctx.createDynamicsCompressor();      // no crackle at full volume
        cap.threshold.value = -6; cap.knee.value = 4; cap.ratio.value = 20; cap.attack.value = 0.002; cap.release.value = 0.1;
        this.out.connect(cap).connect(this.ctx.destination);
        this.setVolume(this.volume);
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch (e) { /* no sound on this device */ }
  },
  /* 0..1. Squared, because that is how the ear hears it; 0.7 leaves the sounds as they were made. */
  setVolume(v) {
    this.volume = v;
    if (this.ctx) this.out.gain.setTargetAtTime(2 * v * v, this.ctx.currentTime, 0.015);
  },
  ready() { return this.ctx && this.ctx.state === 'running'; },

  /* Two seconds of noise whose loudness jumps from grain to grain, like paper under a tip. */
  noise(ctx, tool) {
    const { grain, rate } = BRUSH[tool], sr = ctx.sampleRate, n = sr * 2;
    const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), k = rate * 2;
    const v = Array.from({ length: k }, () => 1 - grain * Math.random());
    for (let i = 0; i < n; i++) {
      const at = i * k / n, j = at | 0, t = at - j;
      d[i] = (Math.random() * 2 - 1) * (v[j] * (1 - t) + v[(j + 1) % k] * t);
    }
    return b;
  },

  /* Pen down. */
  start(tool) {
    this.stop();
    if (this.ready()) this.now = this.brush(this.ctx, tool, this.loops[tool] ||= this.noise(this.ctx, tool), this.out);
  },

  brush(ctx, tool, buffer, out) {
    const o = BRUSH[tool], src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buffer; src.loop = true;
    f.type = o.type; f.frequency.value = o.freq; f.Q.value = o.q;
    g.gain.value = 0;
    src.connect(f).connect(g).connect(out);
    src.start(0, Math.random() * 1.9);
    const b = { o, src, f, g, speed: 0 };
    this.level(b, ctx.currentTime, 0.35);      // the tip touches the paper
    return b;
  },

  /* Loudness 0..1 now, fading by itself unless the hand keeps moving. */
  level(b, t, k) {
    const g = b.g.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(b.o.gain * k, t, 0.015);
    g.setTargetAtTime(0, t + 0.06, 0.035);
  },

  /* The hand moved this many sheet units in this many milliseconds. */
  move(dist, ms) {
    const b = this.now;
    if (!b || !dist) return;
    b.speed += (Math.min(6, dist / Math.max(4, ms)) - b.speed) * 0.35;
    const k = Math.min(1, b.speed / 3), t = this.ctx.currentTime;
    this.level(b, t, 0.25 + 0.75 * Math.sqrt(k));
    b.f.frequency.setTargetAtTime(b.o.freq * (0.85 + 0.45 * k), t, 0.03);
    b.src.playbackRate.setTargetAtTime(0.8 + 0.4 * k, t, 0.03);
  },

  /* Pen up. */
  stop() {
    const b = this.now;
    if (!b) return;
    this.now = null;
    const t = this.ctx.currentTime;
    b.g.gain.cancelScheduledValues(t);
    b.g.gain.setTargetAtTime(0, t, 0.02);
    b.src.stop(t + 0.2);
  },

  tone(type, from, to, at, len, gain) {
    if (!this.ctx || !this.volume) return;      // still waking up: it sounds in a moment
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.01);
  },
  /* A recorded voice, read once and kept. */
  voices: {},
  voice(url) {
    return this.voices[url] ||= fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); })
      .catch(e => { delete this.voices[url]; throw e; });
  },
  async speak(url, after) {
    const me = this.speaking = {}, asked = Date.now();
    if (!after) this.hush();
    try {
      const data = await this.voice(url).catch(() => this.voice(url.replace(/^voice-\w+/, 'voice')));      // a word the second voice has not: the first one says it
      if (!this.ctx || !this.volume) return;
      const sound = await new Promise((ok, no) => this.ctx.decodeAudioData(data.slice(0), ok, no));
      if ((!after && this.speaking !== me) || Date.now() - asked > 3000) return;      // too late to be about this touch
      const c = this.ctx, src = c.createBufferSource(), at = Math.max(c.currentTime + 0.08, after ? this.talkEnd || 0 : 0);
      src.buffer = sound; src.connect(this.out); src.start(at);
      this.talk = src; this.talkEnd = at + sound.duration + 0.1;
    } catch (e) { console.warn('No voice:', e.message); }
  },
  hush() { try { this.talk?.stop(); } catch (e) { /* not begun */ } this.talk = null; this.talkEnd = 0; },
  /* The wrench of a car workshop: the motor runs up, then it hammers the nuts tight. rate: a little higher or lower, so that several do not sound like one. */
  wrench(rate = 1) {
    if (!this.ctx || !this.volume) return;
    const c = this.ctx, R = c.sampleRate;
    if (!this.wrenchTune) {
      const n = Math.round(R * 1.05), b = this.wrenchTune = c.createBuffer(1, n, R), d = b.getChannelData(0); let a = 0, soft = 0, low = 0;
      for (let i = 0; i < n; i++) {
        const t = i / R, hit = t > 0.6, f = hit ? 205 : 120 + 250 * (1 - Math.exp(-t / 0.13)), air = Math.random() * 2 - 1; a += 2 * Math.PI * f / R; soft += (air - soft) * 0.3;
        let y = (hit ? 0.3 : 0.5) * (Math.sin(a) + 0.5 * Math.sin(2 * a) + 0.35 * Math.sin(3 * a) + 0.18 * Math.sin(5 * a)) + soft * 0.35;
        if (hit) { const k = (t - 0.6) % 0.046; y += Math.exp(-k / 0.011) * (1.5 * soft + 0.5 * Math.sin(2 * Math.PI * 760 * k) + 0.25 * Math.sin(2 * Math.PI * 1730 * k)); }
        low += (y - low) * 0.42; d[i] = low * Math.min(1, t / 0.03) * Math.min(1, (1.05 - t) / 0.09);
      }
    }
    const o = c.createBufferSource(), g = c.createGain(); o.buffer = this.wrenchTune; o.playbackRate.value = rate; g.gain.value = 0.13; o.connect(g).connect(this.out); o.start();
  },
  /* Water: k is how hard it is hit. Two bursts of noise, the deep one first, then some drops that fall back. */
  splash(k) {
    if (!this.ready() || !this.volume || this.ctx.currentTime < (this.wetAt || 0)) return;
    const c = this.ctx, t = c.currentTime, noise = this.wetNoise();
    this.wetAt = t + 0.07;
    for (const [type, from, to, at, len, gain] of [['lowpass', 900, 260, 0, 0.22 + 0.2 * k, 0.5], ['bandpass', 2600, 1100, 0.03, 0.35 + 0.5 * k, 0.26]]) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), r = 0.85 + Math.random() * 0.3;
      s.buffer = noise; f.type = type; f.Q.value = 0.6; f.frequency.setValueAtTime(from * r, t + at); f.frequency.exponentialRampToValueAtTime(to * r, t + at + len);
      g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain * k), t + at + 0.025); g.gain.exponentialRampToValueAtTime(0.0008, t + at + len);
      s.connect(f).connect(g).connect(this.out); s.start(t + at, Math.random() * 1.2); s.stop(t + at + len + 0.02);
    }
    for (let i = 0; i < 2 + 4 * k; i++) { const q = 420 + Math.random() * 700; this.tone('sine', q, q * 1.9, 0.18 + Math.random() * 0.7, 0.05 + Math.random() * 0.05, 0.03 + 0.04 * k); }
  },
  wetNoise() { if (!this.wetBuffer) { const c = this.ctx, b = this.wetBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return this.wetBuffer; },
  /* The rushing of moving water, 0..1; 0 ends it. */
  waterLoop(k) {
    if (!this.ready()) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.rushing) {
      if (!k) return;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.wetNoise(); s.loop = true; f.type = 'bandpass'; f.Q.value = 0.5; g.gain.value = 0;
      s.connect(f).connect(g).connect(this.out); s.start(); this.rushing = { s, f, g };
    }
    const r = this.rushing; r.g.gain.setTargetAtTime(k * 0.16, t, 0.09); r.f.frequency.setTargetAtTime(420 + 900 * k, t, 0.12);
    if (!k) { r.s.stop(t + 0.6); this.rushing = null; }
  },
  drop() { this.tone('sine', 260, 720, 0, 0.13, 0.22); },          // fill: a drop of paint
  click() { this.tone('sine', 1100, 520, 0, 0.06, 0.2); },         // any button
  snap() {   // a part in place: a wooden knock and two bright notes
    this.tone('sine', 210, 90, 0, 0.09, 0.4);
    this.tone('triangle', 520, 520, 0.02, 0.16, 0.25); this.tone('triangle', 780, 780, 0.09, 0.22, 0.25);
  },
  /* The jet engines of the airplane: only air, no tones. jet(0..1) sets how strong they are. */
  jet() {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), low = c.createBiquadFilter(), g = c.createGain();
    if (!this.air) {      // soft noise; its end flows into its beginning, so the loop is not heard
      const n = c.sampleRate * 3, over = c.sampleRate / 2 | 0, raw = new Float32Array(n + over);
      let v = 0;
      for (let i = 0; i < n + over; i++) { v = v * 0.93 + (Math.random() * 2 - 1) * 0.25; raw[i] = v; }
      this.air = c.createBuffer(1, n, c.sampleRate);
      const d = this.air.getChannelData(0);
      for (let i = 0; i < n; i++) { const k = i < over ? i / over : 1; d[i] = raw[i] * Math.sqrt(k) + (i < over ? raw[n + i] * Math.sqrt(1 - k) : 0); }
    }
    src.buffer = this.air; src.loop = true;
    f.type = 'lowpass'; f.frequency.value = 260; low.type = 'highpass'; low.frequency.value = 60; g.gain.value = 0;
    src.connect(f).connect(low).connect(g).connect(this.out); src.start();
    const jet = k => { const t = c.currentTime; f.frequency.setTargetAtTime(260 + 1500 * k, t, 0.25); g.gain.setTargetAtTime(0.1 + 0.4 * k, t, 0.25); };
    jet(0.1);
    return { a: src, g, jet };
  },
  /* A short rush of the same air. */
  rush(sec) {
    if (!this.ready() || !this.volume) return;
    const e = this.jet(), t = this.ctx.currentTime;
    e.jet(0.5); e.g.gain.setTargetAtTime(0, t + sec * 0.6, sec * 0.15); e.a.stop(t + sec * 1.6);
  },
  /* A puzzle piece in place (the owner's wish): a real drop falling into still water, each time a little higher or lower. drop.mp3: "Single Water Drop" by paespedro, freesound.org/s/174718, CC0, with a soft echo added. */
  async plink() {
    if (!this.ctx || !this.volume) return;
    try {
      const data = await this.voice('drop.mp3'), c = this.ctx;
      this.plinkTune ||= await new Promise((ok, no) => c.decodeAudioData(data.slice(0), ok, no));
      const src = c.createBufferSource(), g = c.createGain(); src.buffer = this.plinkTune; src.playbackRate.value = 0.9 + Math.random() * 0.25; g.gain.value = 0.6;
      src.connect(g).connect(this.out); src.start();
    } catch (e) { this.drop(); }
  },
  pick() { this.tone('sine', 420, 640, 0, 0.08, 0.14); },          // a car part in the hand
  bump() { this.tone('sine', 170, 120, 0, 0.12, 0.3); },           // it does not go on yet: soft, not a buzzer
};

for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, () => Sound.unlock(), true);
document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.stop(); });
