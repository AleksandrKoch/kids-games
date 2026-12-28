/* The water game (the owner's idea): nothing to win, no end, only water to splash with all fingers. It is real: thousands of
   particles that push each other away and cannot be pressed together (the FLIP method), so it splashes, sloshes and falls in drops by itself.
   A slap throws it up, a finger drawn through it pushes it, a finger held in the air pours. The duck and the ball float and can be thrown, the submarine stays as deep as it is put.
   Lengths are in cells, y goes down. The particles are drawn as soft dots into a small picture; where it is dense enough, there is water. */
const WATER_COLORS = [['#8be4ff', '#0a7fd6'], ['#8ff5dc', '#0a9e93'], ['#ffc2dd', '#e0428f'], ['#d9c5ff', '#7340d1'], ['#ffe08a', '#f08419'], ['#c9f59b', '#3c9b35']];
/* light: how much of its edge is under water when it floats, so less is higher. parts: a long body as circles beside each other. */
const WATER_TOYS = [
  { r: 5, light: 0.4, at: 0.25, art: '<path d="M10 62q-2 32 40 32t42-34q0-12-10-15-8 12-26 12-14 0-21-7-3-4-12-9-10 6-13 21z" fill="#ffd23f"/><circle cx="36" cy="30" r="22" fill="#ffd23f"/><path d="M17 30L-3 34q0 9 10 9h13z" fill="#ff922b"/><path d="M50 66q10 14 28 4 0 16-14 16T50 66z" fill="#ffb703"/><circle cx="30" cy="25" r="4" fill="#22223b" stroke="none"/>', upright: 0.9 },
  { r: 3.2, light: 0.4, at: 0.78, art: '<circle cx="50" cy="50" r="45" fill="#51c96b"/><path d="M8 34Q50 60 92 34M8 66Q50 92 92 66" fill="none" stroke="#fff" stroke-width="9"/><circle cx="50" cy="50" r="45" fill="none"/>' },
  // as heavy as water: it stays as deep as it is put. Drawn in front of the water, its hull covers the hole that it makes
  { r: 3.3, parts: [-3.9, -1.3, 1.3, 3.9], light: 0.75, deep: 1, at: 0.52, upright: 0.22, box: [-104, -82, 208, 164], art: '<path d="M10-34v-34h22" fill="none" stroke-width="13" stroke-linecap="round"/><path d="M10-34v-34h21" fill="none" stroke="#ffb703" stroke-width="6" stroke-linecap="round"/><path d="M-30-30l6-24q2-6 8-6h36q6 0 8 6l6 24z" fill="#ffb703"/><path d="M-76 0q-10-24-18-26-6 0-6 8V18q0 8 6 8 8-2 18-26z" fill="#ff922b"/><path d="M-60-20l-22-20h24l24 14zM-60 20l-22 20h24l24-14z" fill="#ff922b"/><rect x="-78" y="-38" width="156" height="76" rx="38" fill="#ffd23f"/><path d="M-71 14q10 22 34 22h74q24 0 34-22z" fill="#ffb703" stroke="none"/><path d="M-44-27H38" stroke="#fff3bf" stroke-width="6" stroke-linecap="round"/><g fill="#a5e3ff"><circle cx="-34" cy="-2" r="12"/><circle cx="2" cy="-2" r="12"/><circle cx="40" cy="-2" r="16"/></g><path d="M31-5q3-7 10-8" fill="none" stroke="#fff" stroke-linecap="round"/><rect x="-78" y="-38" width="156" height="76" rx="38" fill="none"/>' },
];

class Water {
  static GRAVITY = 170; static MAX = 150; static FILL = 0.5;      // cells a second; how full
  constructor(el) {
    Object.assign(this, { el, fingers: new Map(), toys: [], color: 0, on: false, cells: 84, count: 0, busy: 0 });
    const d = el.desk;
    d.addEventListener('pointerdown', e => this.down(e));
    d.addEventListener('pointermove', e => { const f = this.fingers.get(e.pointerId); if (f) this.aim(f, e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) d.addEventListener(t, e => this.up(e));
    d.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    el.color.onclick = () => { this.color = (this.color + 1) % WATER_COLORS.length; this.dye(); };
    addEventListener('resize', () => { if (this.on) this.fill(); });
    document.addEventListener('visibilitychange', () => { this.last = 0; for (const t of this.toys) t.held = null; this.fingers.clear(); if (document.hidden) Sound.waterLoop(0); });
  }

  open() {
    this.on = true;
    if (!this.gl) this.startGl();
    this.dye(); this.fill();
    const run = t => { if (!this.on) return; this.raf = requestAnimationFrame(run); this.frame(t); };
    this.last = 0; this.raf = requestAnimationFrame(run);
  }
  close() { this.on = false; cancelAnimationFrame(this.raf); this.fingers.clear(); this.el.toys.innerHTML = this.el.front.innerHTML = ''; Sound.waterLoop(0); }

  /* The basin: as wide as the screen, filled half. */
  fill() {
    const { desk, canvas } = this.el, w = desk.clientWidth, h = desk.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    this.fingers.clear();
    // about the same number of cells on an upright screen
    const s = this.size = Math.sqrt(w * h / (this.cells * this.cells * 0.72)), nx = this.nx = Math.round(w / s) + 2, ny = this.ny = Math.ceil(h / (w / (nx - 2))) + 2, n = nx * ny;      // with a wall around
    this.size = w / (nx - 2); this.high = ny - 1; this.y0 = this.high - h / this.size;        // the floor, on the side of a cell; the upper edge of the screen
    for (const k of ['u', 'v', 'du', 'dv', 'pu', 'pv', 'dens']) this[k] = new Float32Array(n);
    this.open_ = new Uint8Array(n); this.wall = new Uint8Array(n); this.wet = new Uint8Array(n);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) this.wall[j * nx + i] = i && i < nx - 1 && j < ny - 1 ? 1 : 0;       // no lid: drops may fly above the screen
    const step = 0.6, line = step * Math.sqrt(3) / 2, top = this.high - (this.high - this.y0) * Water.FILL, list = [];
    for (let y = this.high - 0.3, k = 0; y > top; y -= line, k++) for (let x = 1.3 + (k % 2) * step / 2; x < nx - 1.3; x += step) list.push(x, y);
    this.count = list.length / 2;
    this.pos = new Float32Array(list); this.vel = new Float32Array(list.length); this.draw_ = new Float32Array(this.count * 3); this.rest = 0;
    this.hx = Math.ceil(nx / 0.66) + 1; this.hy = Math.ceil(ny / 0.66) + 1; this.first = new Int32Array(this.hx * this.hy + 1); this.sorted = new Int32Array(this.count);
    this.el.toys.innerHTML = this.el.front.innerHTML = '';
    const draw = t => { const to = t.deep ? this.el.front : this.el.toys; to.insertAdjacentHTML('beforeend', `<svg viewBox="${(t.box || [-4, -4, 108, 108]).join(' ')}"><g stroke="#22223b" stroke-width="4" stroke-linejoin="round">${t.art}</g></svg>`); return to.lastElementChild; };
    this.toys = WATER_TOYS.map(t => ({ ...t, el: draw(t), parts: t.parts || [0], half: t.r + Math.max(0, ...(t.parts || [])), x: 1 + (nx - 2) * t.at, y: t.deep ? (top + this.high) / 2 : top - t.r, vx: 0, vy: 0, a: 0, va: 0, face: 1, held: null }));
    for (const t of this.toys) t.el.style.width = (t.box ? t.box[2] / 10 : t.r * 2 * 1.16) * this.size + 'px';
    this.took = 0; this.frames = 0;
  }

  /* ---------- fingers ---------- */
  aim(f, e) { const r = this.el.desk.getBoundingClientRect(); f.tx = (e.clientX - r.left) / this.size + 1; f.ty = (e.clientY - r.top) / this.size + this.y0; }
  down(e) {
    if (e.button) return;
    e.preventDefault(); Sound.unlock();
    try { this.el.desk.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    const f = { r: 0.5, vx: 0, vy: 0, grow: 0, age: 0, solid: false };
    this.aim(f, e); f.x = f.tx; f.y = f.ty;
    f.toy = this.toys.find(t => !t.held && t.parts.some(p => Math.hypot(t.x + p - f.x, t.y - f.y) < t.r + 1.5));
    this.fingers.set(e.pointerId, f);
    if (f.toy) { f.toy.held = f; f.ox = f.toy.x - f.x; f.oy = f.toy.y - f.y; return; }
    if (this.wetAt(f.x, f.y) || this.wetAt(f.x, f.y + 2)) this.slap(f);
  }
  up(e) { const f = this.fingers.get(e.pointerId); if (!f) return; if (f.toy) f.toy.held = null; this.fingers.delete(e.pointerId); }
  wetAt(x, y) { const i = x | 0, j = y | 0; return i > 0 && j > 0 && i < this.nx - 1 && j < this.ny - 1 && this.wet[j * this.nx + i] === 1; }

  /* A hand hits the water: it is thrown up and to the sides. */
  slap(f) {
    const { pos, vel } = this, R = 7;
    f.solid = true;
    for (let k = 0; k < pos.length; k += 2) {
      const x = pos[k] - f.x, y = pos[k + 1] - f.y, d = Math.hypot(x, y);
      if (d < R) { const q = 1 - d / R; vel[k] += x * 13 * q + (Math.random() - 0.5) * 50 * q; vel[k + 1] -= (95 + Math.random() * 60) * q; }
    }
    Sound.splash(0.75);
  }

  /* A finger held in the air: water runs out of it, taken from the ground, so there is always the same. */
  pour(f) {
    const { pos, vel, count } = this;
    for (let n = 0, tries = 0; n < 4 && tries < 60; tries++) {
      const k = (Math.random() * count | 0) * 2;
      if (pos[k + 1] < this.high - 6) continue;
      pos[k] = Math.max(1.4, Math.min(this.nx - 1.4, f.x + (Math.random() - 0.5) * 2.4)); pos[k + 1] = f.y + Math.random() * 1.2; vel[k] = (Math.random() - 0.5) * 5; vel[k + 1] = 22; n++;
    }
  }

  /* ---------- the water ---------- */
  step(dt) {
    const { pos, vel, nx, count } = this, g = Water.GRAVITY * dt, max = Water.MAX, right = nx - 1.3, floor = this.high - 0.3;
    this.time = (this.time || 0) + dt;
    for (const f of this.fingers.values()) {
      f.age += dt;
      const c = v => Math.max(-130, Math.min(130, v));
      f.vx = c((f.tx - f.x) / dt); f.vy = c((f.ty - f.y) / dt); f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.toy) continue;
      const wet = this.wetAt(f.x, f.y), fast = Math.hypot(f.vx, f.vy);
      if (wet && !f.solid) { f.solid = true; if (fast > 25) Sound.splash(Math.min(1, fast / 110)); }
      if (f.solid) { const r = Math.min(3.1, f.r + 32 * dt); f.grow = (r - f.r) / dt; f.r = r; }
      if (!wet && f.solid && f.age > 0.4 && !this.wetAt(f.x, f.y + 5)) { f.solid = false; f.r = 0.5; f.grow = 0; f.age = 0; }
      if (!f.solid && f.age > 0.14 && fast < 60) this.pour(f);
    }
    this.float(dt);
    const solids = this.solids = [...[...this.fingers.values()].filter(f => f.solid && !f.toy), ...this.toys.flatMap(t => t.parts.map(p => ({ x: t.x + p, y: t.y, r: t.r, vx: t.vx, vy: t.vy })))];
    // a slow swell, so it never stands quite still
    const swell = 7 * dt, wave = this.time * 0.9;
    for (let k = 0; k < count * 2; k += 2) {
      let vx = vel[k] + Math.sin(pos[k] * 0.075 + wave) * Math.sin(wave * 0.61) * swell, vy = vel[k + 1] + g;
      vx = vx > max ? max : vx < -max ? -max : vx; vy = vy > max ? max : vy < -max ? -max : vy;
      pos[k] += vx * dt; pos[k + 1] += vy * dt; vel[k] = vx; vel[k + 1] = vy;
    }
    this.apart();
    for (let k = 0; k < count * 2; k += 2) {
      let x = pos[k], y = pos[k + 1];
      for (const o of solids) {
        const dx = x - o.x, dy = y - o.y, r = o.r + 0.2;
        if (dx > r || dx < -r || dy > r || dy < -r) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r * r || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), a = dx / d, b = dy / d, push = (o.vx - vel[k]) * a + (o.vy - vel[k + 1]) * b + (o.grow || 0);
        x = o.x + a * r; y = o.y + b * r;
        if (push > 0) { vel[k] += a * push; vel[k + 1] += b * push; }
      }
      if (x < 1.3) { x = 1.3; if (vel[k] < 0) vel[k] *= -0.2; } else if (x > right) { x = right; if (vel[k] > 0) vel[k] *= -0.2; }
      if (y > floor) { y = floor; if (vel[k + 1] > 0) vel[k + 1] = 0; } else if (y < -60) { y = -60; vel[k + 1] = 0; }
      pos[k] = x; pos[k + 1] = y;
    }
    this.toGrid(); this.solve(dt); this.fromGrid();
  }

  /* Particles that are too close push each other apart. */
  apart() {
    const { pos, first, sorted, hx, hy, count } = this, inv = 1 / 0.66, min = 0.6, min2 = min * min;
    first.fill(0);
    const cell = k => { let i = pos[k] * inv | 0, j = pos[k + 1] * inv | 0; if (j < 0) j = 0; else if (j >= hy) j = hy - 1; if (i < 0) i = 0; else if (i >= hx) i = hx - 1; return j * hx + i; };
    for (let p = 0; p < count; p++) first[cell(p * 2)]++;
    let sum = 0; for (let c = 0; c < hx * hy; c++) { sum += first[c]; first[c] = sum; } first[hx * hy] = sum;
    for (let p = 0; p < count; p++) sorted[--first[cell(p * 2)]] = p;
    for (let p = 0; p < count; p++) {
      const k = p * 2, ci = pos[k] * inv | 0, cj = pos[k + 1] * inv | 0;
      if (cj < 1) continue;                                     // high above the screen
      const i0 = Math.max(0, ci - 1), i1 = Math.min(hx - 1, ci + 1), j1 = Math.min(hy - 1, cj + 1);
      for (let j = Math.max(0, cj - 1); j <= j1; j++) for (let q = first[j * hx + i0], e = first[j * hx + i1 + 1]; q < e; q++) {
        const o = sorted[q]; if (o <= p) continue;
        const l = o * 2, dx = pos[l] - pos[k], dy = pos[l + 1] - pos[k + 1], d2 = dx * dx + dy * dy;
        if (d2 >= min2 || d2 === 0) continue;
        const d = Math.sqrt(d2), s = 0.5 * (min - d) / d;
        pos[k] -= dx * s; pos[k + 1] -= dy * s; pos[l] += dx * s; pos[l + 1] += dy * s;
      }
    }
  }

  toGrid() {
    const { pos, vel, u, v, du, dv, dens, wet, wall, nx, ny, count } = this, open = this.open_;
    u.fill(0); v.fill(0); du.fill(0); dv.fill(0); dens.fill(0); wet.fill(0); open.set(wall);
    for (const o of this.solids) this.cellsOf(o, c => { open[c] = 0; });
    for (let k = 0; k < count * 2; k += 2) {
      const x = pos[k], y = pos[k + 1];
      if (y < 1) continue;
      wet[(y | 0) * nx + (x | 0)] = 1;
      // u lives on the left side of a cell, v on its upper side
      let i = x | 0, fy = y - 0.5, j = fy | 0, a = x - i, b = fy - j, c = j * nx + i, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, q = vel[k];
      u[c] += w0 * q; u[c + 1] += w1 * q; u[c + nx] += w2 * q; u[c + nx + 1] += w3 * q; du[c] += w0; du[c + 1] += w1; du[c + nx] += w2; du[c + nx + 1] += w3;
      const fx = x - 0.5; i = fx | 0; j = y | 0; a = fx - i; b = y - j; c = j * nx + i; w0 = (1 - a) * (1 - b); w1 = a * (1 - b); w2 = (1 - a) * b; w3 = a * b; q = vel[k + 1];
      v[c] += w0 * q; v[c + 1] += w1 * q; v[c + nx] += w2 * q; v[c + nx + 1] += w3 * q; dv[c] += w0; dv[c + 1] += w1; dv[c + nx] += w2; dv[c + nx + 1] += w3;
      j = fy | 0; b = fy - j; c = j * nx + i; dens[c] += (1 - a) * (1 - b); dens[c + 1] += a * (1 - b); dens[c + nx] += (1 - a) * b; dens[c + nx + 1] += a * b;
    }
    const n = nx * ny;
    for (let c = 0; c < n; c++) { if (du[c]) u[c] /= du[c]; if (dv[c]) v[c] /= dv[c]; }
    for (let c = nx; c < n; c++) { if (!wall[c] || !wall[c - 1]) u[c] = 0; if (!wall[c]) v[c] = 0; if (!open[c]) wet[c] = 0; }
    for (const o of this.solids) this.cellsOf(o, (c, a, b) => {
      const g = (o.grow || 0) / Math.max(1, Math.hypot(a, b)), x = o.vx + a * g, y = o.vy + b * g;
      if (wall[c - 1]) u[c] = x; if (wall[c + 1]) u[c + 1] = x; v[c] = y; if (wall[c + nx]) v[c + nx] = y;
    });
    if (!this.rest) { let s = 0, m = 0; for (let c = 0; c < n; c++) if (wet[c]) { s += dens[c]; m++; } this.rest = m ? s / m : 0; }
    this.pu.set(u); this.pv.set(v);
  }
  cellsOf(o, fn) {
    const { nx, ny } = this, r = o.r - 0.2;
    for (let j = Math.max(1, Math.floor(o.y - r)); j <= Math.min(ny - 2, o.y + r); j++) for (let i = Math.max(1, Math.floor(o.x - r)); i <= Math.min(nx - 2, o.x + r); i++) {
      const a = i + 0.5 - o.x, b = j + 0.5 - o.y;
      if (a * a + b * b < r * r) fn(j * nx + i, a, b);
    }
  }

  /* Water cannot be pressed together: what flows into a cell must flow out of it. */
  solve() {
    const { u, v, wet, dens, nx, ny, rest } = this, open = this.open_, list = this.list ||= []; list.length = 0;
    for (let j = 1; j < ny - 1; j++) for (let i = 1, c = j * nx + 1; i < nx - 1; i++, c++) if (wet[c]) list.push(c);
    for (let it = 0; it < 32; it++) for (let q = 0; q < list.length; q++) {
      const c = list[q], a = open[c - 1], b = open[c + 1], d = open[c - nx], e = open[c + nx], s = a + b + d + e;
      if (!s) continue;
      let p = u[c + 1] - u[c] + v[c + nx] - v[c];
      const more = dens[c] - rest; if (more > 0) p -= more * 1.0;
      p *= -1.88 / s;
      u[c] -= a * p; u[c + 1] += b * p; v[c] -= d * p; v[c + nx] += e * p;
    }
  }

  fromGrid() {
    const { pos, vel, u, v, pu, pv, du, dv, nx, count } = this, keep = 0.955;
    let busy = 0;
    const pick = (f, old, on, c, w0, w1, w2, w3, q) => {
      const a = on[c] ? w0 : 0, b = on[c + 1] ? w1 : 0, d = on[c + nx] ? w2 : 0, e = on[c + nx + 1] ? w3 : 0, s = a + b + d + e;
      if (!s) return q;
      const now = (a * f[c] + b * f[c + 1] + d * f[c + nx] + e * f[c + nx + 1]) / s, was = (a * old[c] + b * old[c + 1] + d * old[c + nx] + e * old[c + nx + 1]) / s;
      return (1 - keep) * now + keep * (q + now - was);
    };
    for (let k = 0; k < count * 2; k += 2) {
      const x = pos[k], y = pos[k + 1];
      if (y < 1) continue;
      let i = x | 0, fy = y - 0.5, j = fy | 0, a = x - i, b = fy - j;
      vel[k] = pick(u, pu, du, j * nx + i, (1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b, vel[k]);
      const fx = x - 0.5; i = fx | 0; j = y | 0; a = fx - i; b = y - j;
      vel[k + 1] = pick(v, pv, dv, j * nx + i, (1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b, vel[k + 1]);
      const s = Math.abs(vel[k]) + Math.abs(vel[k + 1]); if (s > 22) busy += s;
    }
    this.busy = busy / count;
  }

  /* ---------- the toys ---------- */
  float(dt) {
    const { toys, nx } = this;
    for (const t of toys) {
      if (t.held) { t.keep = null; const f = t.held, c = v => Math.max(-110, Math.min(110, v)); t.vx = c((f.tx + f.ox - t.x) / dt * 0.45); t.vy = c((f.ty + f.oy - t.y) / dt * 0.45); } else {
        let wet = 0, all = 0, sx = 0, sy = 0, lean = 0;
        for (let i = 0; i < 20; i++) {      // how much of it is in the water, and how that moves
          const a = i * Math.PI / 10, x = t.x + Math.cos(a) * (t.half + 0.9), y = t.y + Math.sin(a) * (t.r + 0.9);
          const c = (y | 0) * nx + (x | 0);
          if (y >= 1 && !this.open_[c]) continue;      // a wall, the floor or another toy says nothing
          all++; if (!this.wetAt(x, y)) continue;
          wet++; sx += this.u[c]; sy += this.v[c]; lean += Math.cos(a);
        }
        const k = all ? wet / all : 0, pull = 1 - k / t.light;
        t.vy += Water.GRAVITY * dt * Math.max(t.deep ? 0 : -2.2, pull);
        if (t.deep && k > 0.5) { const slow = Math.exp(-1.6 * dt); t.vx *= slow; t.vy *= slow; }
        if (t.deep) {      // it keeps the depth where it came to rest; only a hard push moves it to another one
          if (k < 0.5 || Math.abs(t.keep - t.y) > 7) t.keep = null;
          if (t.keep == null) { if (k > 0.7 && Math.abs(t.vy) < 7) t.keep = t.y; } else t.vy += (t.keep - t.y) * 9 * dt;
        }
        if (wet) { const h = Math.min(0.5, k * dt); t.vx += (sx / wet - t.vx) * h * 4; t.vy += (sy / wet - t.vy) * Math.min(1, h * (t.deep ? 3 : 16)); }
        if (wet && !t.was && t.vy > 30) Sound.splash(Math.min(0.8, t.vy / 110));
        t.was = wet > 0;
        if (t.upright) t.va += (-t.a * 26 - t.va * 3.5 - lean * 0.6) * dt; else t.va += ((t.vx / t.r) * 0.6 - t.va) * Math.min(1, 2 * dt);
      }
      t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.va * dt; if (t.upright) t.a = Math.max(-t.upright, Math.min(t.upright, t.a));
      if (t.deep && Math.abs(t.vx) > 9) t.face = Math.sign(t.vx);       // it looks where it goes
      const l = 1 + t.half, r = nx - 1 - t.half, b = this.high - t.r;
      if (t.x < l) { t.x = l; t.vx = Math.abs(t.vx) * 0.5; } else if (t.x > r) { t.x = r; t.vx = -Math.abs(t.vx) * 0.5; }
      if (t.y > b) { t.y = b; t.vy = -Math.abs(t.vy) * 0.4; } else if (t.y < 1 + t.r) { t.y = 1 + t.r; t.vy = Math.abs(t.vy) * 0.3; }
    }
    for (let i = 0; i < toys.length; i++) for (let j = i + 1; j < toys.length; j++) {
      const a = toys[i], b = toys[j], y = b.y - a.y; let x = 1e9;
      for (const m of a.parts) for (const n of b.parts) { const q = b.x + n - a.x - m; if (Math.abs(q) < Math.abs(x)) x = q; }      // the nearest parts
      const d = Math.hypot(x, y) || 1, over = a.r + b.r - d;
      if (over <= 0) continue;
      const p = x / d, q = y / d, hit = (a.vx - b.vx) * p + (a.vy - b.vy) * q;
      a.x -= p * over / 2; a.y -= q * over / 2; b.x += p * over / 2; b.y += q * over / 2;
      if (hit > 0) { a.vx -= p * hit * 0.8; a.vy -= q * hit * 0.8; b.vx += p * hit * 0.8; b.vy += q * hit * 0.8; }
    }
  }

  /* ---------- drawing ---------- */
  frame(t) {
    if (!this.count) { this.fill(); return; }
    const gone = this.last ? Math.min(0.034, (t - this.last) / 1000) : 1 / 60; this.last = t;
    this.rest_ = Math.min(0.05, (this.rest_ || 0) + gone);
    const from = performance.now(); let n = 0;
    while (this.rest_ > 1 / 120 && n < 2) { this.step(1 / 60); this.rest_ -= 1 / 60; n++; }
    if (n) {      // too slow for this device: larger cells, fewer particles
      this.took += (performance.now() - from) / n;
      if (++this.frames === 90) { this.ms = this.took / 90; this.took = this.frames = 0; if (this.ms > 11 && this.cells > 52) { this.cells = Math.round(this.cells * 0.82); this.fill(); return; } }
    }
    Sound.waterLoop(Math.min(1, this.busy / 26));
    const s = this.size;
    for (const q of this.toys) q.el.style.transform = `translate(${((q.x - 1) * s).toFixed(1)}px,${((q.y - this.y0) * s).toFixed(1)}px) translate(-50%,-50%) rotate(${q.a.toFixed(3)}rad) scaleX(${q.face})`;
    this.paint();
  }
  dye() {
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), [a, b] = WATER_COLORS[this.color], next = WATER_COLORS[(this.color + 1) % WATER_COLORS.length];
    this.light = rgb(a); this.deep = rgb(b);
    this.el.color.style.color = next[1];
  }
  startGl() {
    const gl = this.gl = this.el.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error('No WebGL');
    const make = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      return { p, at: n => gl.getUniformLocation(p, n) };
    };
    const build = () => {
      this.dots = make('attribute vec3 p;uniform vec3 size;uniform float dot;varying float s;void main(){vec2 q=(p.xy-vec2(1.,size.z))/size.xy*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);gl_PointSize=dot;s=p.z;}',
        'precision mediump float;varying float s;void main(){vec2 q=gl_PointCoord*2.-1.;float r=1.-dot(q,q);if(r<=0.)discard;r*=r*.7;gl_FragColor=vec4(r,r*s,0,1);}');
      this.sheet = make('attribute vec2 p;varying vec2 at;void main(){at=p*.5+.5;gl_Position=vec4(p,0,1);}', `precision highp float;varying vec2 at;uniform sampler2D map;uniform vec2 px;uniform vec3 light,deep;uniform float time,wide;
        float d(vec2 o){return texture2D(map,at+o*px).r;}
        void main(){vec4 m=texture2D(map,at);float a=smoothstep(.34,.44,m.r);if(a<=0.){gl_FragColor=vec4(0);return;}
          vec2 g=vec2(d(vec2(2.5,0))-d(vec2(-2.5,0)),d(vec2(0,2.5))-d(vec2(0,-2.5)));
          float edge=1.-smoothstep(.45,.98,m.r),y=at.y;vec2 w=vec2(at.x*wide,at.y)*9.;
          float c=sin(w.x*1.7+time*.7+sin(w.y*2.1+time*.5)*1.3)+sin(w.y*2.6-time*.6+sin(w.x*1.3-time*.4)*1.6);
          vec3 q=mix(deep,light,clamp(y*1.25-.02,0.,.8));q+=pow(max(0.,1.-abs(c)),5.)*.1*(.35+y);
          q=mix(q,light,edge*.55);q+=edge*max(0.,-g.y+g.x*-.5)*1.3;
          float foam=clamp(m.g/max(m.r,.2)*1.15-.18,0.,.85);q=mix(q,vec3(1.),foam*(.35+.65*edge));
          float o=a*mix(.86,.96,max(edge,foam));gl_FragColor=vec4(min(q,1.)*o,o);}`);
      this.buf = gl.createBuffer(); this.quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.map = gl.createTexture(); this.box = gl.createFramebuffer(); this.mw = 0;
      gl.enableVertexAttribArray(0); gl.disable(gl.DEPTH_TEST);
    };
    build();
    this.el.canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    this.el.canvas.addEventListener('webglcontextrestored', build);
  }
  paint() {
    const { gl, pos, vel, count } = this, out = this.draw_, W = gl.canvas.width, H = gl.canvas.height, w = W >> 1, h = H >> 1;
    if (gl.isContextLost()) return;
    if (this.mw !== w || this.mh !== h) {
      this.mw = w; this.mh = h; gl.bindTexture(gl.TEXTURE_2D, this.map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.box); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.map, 0);
    }
    for (let i = 0, k = 0, o = 0; i < count; i++, k += 2, o += 3) { out[o] = pos[k]; out[o + 1] = pos[k + 1]; out[o + 2] = Math.min(1, (Math.abs(vel[k]) + Math.abs(vel[k + 1])) / 150); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.box); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.dots.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.uniform3f(this.dots.at('size'), this.nx - 2, this.high - this.y0, this.y0); gl.uniform1f(this.dots.at('dot'), 2.3 * w / (this.nx - 2));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, count); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
    const s = this.sheet; gl.useProgram(s.p); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(s.at('px'), 1 / w, 1 / h); gl.uniform3fv(s.at('light'), this.light); gl.uniform3fv(s.at('deep'), this.deep); gl.uniform1f(s.at('time'), (this.time || 0) % 1000); gl.uniform1f(s.at('wide'), W / H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
