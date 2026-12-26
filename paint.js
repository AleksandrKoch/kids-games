/* The coloring engine.
   Three stacked canvases: base (finished color), live (the stroke being drawn or rewound),
   lines (black outlines, always on top). The work is a list of steps ("ops"), so it can be
   saved, undone and played backwards:
     { t:'stroke', tool, color, inside, p:Float32Array[x,y,width, ...] }
     { t:'fill', color, x, y }
   A stroke of the eraser takes color off the base instead of adding it.
   Areas are found from the outlines each time, and steps keep a point rather than an area
   number, so saved work survives small changes to a picture. */

const TOOLS = {
  marker: { touch: 54, min: 24, max: 96 },   // line width in sheet units, by pen pressure
  pencil: { touch: 13, min: 6, max: 26 },
  eraser: { touch: 70, min: 28, max: 120 },
};

function newCanvas() {
  const c = document.createElement('canvas');
  c.width = SHEET_W; c.height = SHEET_H;
  return c;
}

class Paint {
  constructor(stage, onChange) {
    this.stage = stage;
    this.onChange = onChange;
    this.base = newCanvas(); this.live = newCanvas(); this.lines = newCanvas();
    stage.append(this.base, this.live, this.lines);
    this.b = this.base.getContext('2d');
    this.l = this.live.getContext('2d');
    this.before = newCanvas();   // the base without the eraser stroke now drawn or rewound
    this.scratch = newCanvas(); this.s = this.scratch.getContext('2d');
    this.tool = 'marker'; this.mode = 'free'; this.color = '#ef3e36';
    this.ops = []; this.marks = []; this.masks = new Map();
    this.cur = null; this.rw = null; this.penSeen = false; this.ready = false;

    stage.addEventListener('pointerdown', e => this.down(e));
    stage.addEventListener('pointermove', e => this.move(e));
    stage.addEventListener('pointerup', e => this.up(e));
    stage.addEventListener('pointercancel', e => this.up(e));
    // iPadOS: no scrolling, magnifier or text selection while coloring
    for (const t of ['touchstart', 'touchmove'])
      stage.addEventListener(t, e => e.preventDefault(), { passive: false });
  }

  /* ---------- opening a picture ---------- */

  async load(pic, ops) {
    this.close();
    const token = this.token = {};
    const img = new Image();
    img.src = artUrl(pic);
    await img.decode();
    if (token !== this.token) return false;
    const g = this.lines.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, SHEET_W, SHEET_H);
    g.drawImage(img, 0, 0, SHEET_W, SHEET_H);
    const d = g.getImageData(0, 0, SHEET_W, SHEET_H), px = d.data;
    for (let i = 0; i < px.length; i += 4) {   // white paper -> transparent, outline -> black
      px[i + 3] = 255 - px[i];
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
    g.putImageData(d, 0, 0);
    this.findAreas(px);
    for (const op of ops || []) { this.ops.push(op); this.drawOp(this.b, op); this.mark(); }
    this.ready = true;
    this.onChange(false);
    return true;
  }

  close() {
    this.token = null; this.ready = false;
    this.cur = null; Sound.stop();
    if (this.rw) { cancelAnimationFrame(this.rw.raf); this.rw = null; }
    this.ops = []; this.dropMarks(-1); this.markEvery = 2500; this.masks.clear();
    this.live.style.opacity = '';
    for (const c of [this.b, this.l]) c.clearRect(0, 0, SHEET_W, SHEET_H);
  }

  /* Number every area enclosed by outlines, then grow the areas under the outlines so that
     color always reaches the middle of the black line and leaves no white gap. */
  findAreas(px) {
    const W = SHEET_W, H = SHEET_H, N = W * H, LINE = 65535;
    const a = new Uint16Array(N), q = new Int32Array(N);
    for (let i = 0; i < N; i++) if (px[i * 4 + 3] > 110) a[i] = LINE;
    let next = 1;
    for (let s = 0; s < N; s++) {
      if (a[s]) continue;
      let head = 0, tail = 0; q[tail++] = s; a[s] = next;
      while (head < tail) {
        const i = q[head++], x = i % W;
        if (x > 0 && !a[i - 1]) { a[i - 1] = next; q[tail++] = i - 1; }
        if (x < W - 1 && !a[i + 1]) { a[i + 1] = next; q[tail++] = i + 1; }
        if (i >= W && !a[i - W]) { a[i - W] = next; q[tail++] = i - W; }
        if (i < N - W && !a[i + W]) { a[i + W] = next; q[tail++] = i + W; }
      }
      if (tail < 200) for (let k = 0; k < tail; k++) a[q[k]] = LINE;   // speck between lines
      else next++;
    }
    let head = 0, tail = 0;
    for (let i = 0; i < N; i++) if (a[i] !== LINE) {
      const x = i % W;
      if ((x > 0 && a[i - 1] === LINE) || (x < W - 1 && a[i + 1] === LINE) ||
          (i >= W && a[i - W] === LINE) || (i < N - W && a[i + W] === LINE)) q[tail++] = i;
    }
    while (head < tail) {
      const i = q[head++], x = i % W, v = a[i];
      if (x > 0 && a[i - 1] === LINE) { a[i - 1] = v; q[tail++] = i - 1; }
      if (x < W - 1 && a[i + 1] === LINE) { a[i + 1] = v; q[tail++] = i + 1; }
      if (i >= W && a[i - W] === LINE) { a[i - W] = v; q[tail++] = i - W; }
      if (i < N - W && a[i + W] === LINE) { a[i + W] = v; q[tail++] = i + W; }
    }
    this.areas = a; this.areaCount = next - 1;
  }

  areaAt(x, y) {
    x = Math.max(0, Math.min(SHEET_W - 1, Math.round(x)));
    y = Math.max(0, Math.min(SHEET_H - 1, Math.round(y)));
    return this.areas[y * SHEET_W + x];
  }

  mask(area) {
    let m = this.masks.get(area);
    if (m) { this.masks.delete(area); this.masks.set(area, m); return m; }
    if (this.masks.size >= 6) {   // keep the six used last
      const [k, old] = this.masks.entries().next().value;
      this.masks.delete(k); m = old;
    } else m = newCanvas();
    const g = m.getContext('2d'), d = g.createImageData(SHEET_W, SHEET_H), px = new Uint32Array(d.data.buffer);
    for (let i = 0; i < px.length; i++) if (this.areas[i] === area) px[i] = 0xff000000;
    g.putImageData(d, 0, 0);
    this.masks.set(area, m);
    return m;
  }

  /* ---------- drawing steps ---------- */

  /* Draw points from..to of a stroke as a smooth curve through the midpoints. */
  drawStroke(g, op, from, to, tail) {
    const p = op.p;
    if (to < 1) return;
    g.strokeStyle = op.color; g.lineCap = g.lineJoin = 'round';
    if (from === 0) {
      g.lineWidth = p[2]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 0.1, p[1]); g.stroke();
    }
    let lw = -1, x = 0, y = 0;
    const lineTo = (nx, ny, w) => {
      const r = Math.max(1, Math.round(w / 1.5) * 1.5);
      if (r !== lw) {
        if (lw > 0) g.stroke();
        g.beginPath(); g.moveTo(x, y); g.lineWidth = lw = r;
      }
      g.lineTo(nx, ny); x = nx; y = ny;
    };
    for (let i = Math.max(1, from); i < to; i++) {
      const c = (i - 1) * 3, e = i * 3, s = i > 1 ? (i - 2) * 3 : c;
      const sx = (p[s] + p[c]) / 2, sy = (p[s + 1] + p[c + 1]) / 2, sw = (p[s + 2] + p[c + 2]) / 2;
      const ex = (p[c] + p[e]) / 2, ey = (p[c + 1] + p[e + 1]) / 2, ew = (p[c + 2] + p[e + 2]) / 2;
      if (lw < 0) { x = sx; y = sy; }
      const n = Math.max(1, Math.min(10, Math.ceil(Math.hypot(ex - sx, ey - sy) / 8)));
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t;
        lineTo(u * u * sx + 2 * u * t * p[c] + t * t * ex, u * u * sy + 2 * u * t * p[c + 1] + t * t * ey, u * sw + t * ew);
      }
    }
    if (tail && to > 1) {
      const e = (to - 1) * 3;
      if (lw < 0) { x = p[e]; y = p[e + 1]; }
      lineTo(p[e], p[e + 1], p[e + 2]);
    }
    if (lw > 0) g.stroke();
  }

  clip(g, op) {
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(this.mask(this.areaAt(op.p[0], op.p[1])), 0, 0);
    g.globalCompositeOperation = 'source-over';
  }

  drawOp(g, op, count) {
    const s = this.s;
    if (op.t === 'fill') {
      s.globalCompositeOperation = 'copy';
      s.drawImage(this.mask(this.areaAt(op.x, op.y)), 0, 0);
      s.globalCompositeOperation = 'source-in';
      s.fillStyle = op.color; s.fillRect(0, 0, SHEET_W, SHEET_H);
      s.globalCompositeOperation = 'source-over';
      g.drawImage(this.scratch, 0, 0);
      return;
    }
    const n = count == null ? op.p.length / 3 : count;
    if (op.tool === 'eraser') g.globalCompositeOperation = 'destination-out';
    if (!op.inside) {
      this.drawStroke(g, op, 0, n, true);
      g.globalCompositeOperation = 'source-over';
      return;
    }
    s.clearRect(0, 0, SHEET_W, SHEET_H);
    this.drawStroke(s, op, 0, n, true);
    this.clip(s, op);
    g.drawImage(this.scratch, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }

  copy(from, to) {
    const g = to.getContext('2d');
    g.globalCompositeOperation = 'copy';
    g.drawImage(from, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }

  /* ---------- pen and finger ---------- */

  point(e) {
    const r = this.live.getBoundingClientRect(), t = TOOLS[this.tool];
    const pen = e.pointerType === 'pen';
    const w = pen ? t.min + (t.max - t.min) * Math.pow(Math.min(1, e.pressure || 0), 0.8) : t.touch;
    return [(e.clientX - r.left) * SHEET_W / r.width, (e.clientY - r.top) * SHEET_H / r.height, w];
  }

  down(e) {
    if (!this.ready || (e.pointerType === 'mouse' && e.button)) return;
    const pen = e.pointerType === 'pen';
    if (pen) this.penSeen = true;
    else if (e.pointerType === 'touch' && this.penSeen) return;   // a resting palm
    this.finishUndo();
    if (this.rw) return;
    if (this.cur) {
      if (!pen || this.cur.pen) return;
      if (this.cur.op.tool === 'eraser') this.copy(this.before, this.base);
      this.cur = null;                      // the palm landed before the pen: drop its mark
      this.l.clearRect(0, 0, SHEET_W, SHEET_H);
    }
    e.preventDefault();
    const [x, y, w] = this.point(e);
    if (this.mode === 'fill') {
      const last = this.ops[this.ops.length - 1];
      if (last && last.t === 'fill' && last.color === this.color && this.areaAt(last.x, last.y) === this.areaAt(x, y)) return;
      const op = { t: 'fill', color: this.color, x, y };
      this.ops.push(op); this.drawOp(this.b, op); this.mark(); this.onChange(true);
      Sound.drop();
      return;
    }
    const erase = this.tool === 'eraser';
    if (erase && !this.ops.length) return;      // nothing to erase yet
    if (erase) this.copy(this.base, this.before);
    this.live.style.opacity = erase ? 0 : '';   // the eraser's own stroke is not shown
    try { this.stage.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    Sound.start(this.tool);
    this.cur = {
      id: e.pointerId, pen, drawn: 0, w, t: e.timeStamp,
      op: { t: 'stroke', tool: this.tool, color: this.color, inside: this.mode === 'inside', p: [x, y, w] },
    };
    this.drawLive();
  }

  move(e) {
    const c = this.cur;
    if (!c || e.pointerId !== c.id) return;
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    const p = c.op.p;
    let far = 0;
    for (const ev of all.length ? all : [e]) {
      const [x, y, w] = this.point(ev), n = p.length;
      const d = Math.hypot(x - p[n - 3], y - p[n - 2]);
      if (d < 3) continue;
      far += d;
      c.w += (w - c.w) * 0.3;               // pressure is jumpy: ease the width
      p.push(x, y, c.w);
    }
    if (far) { Sound.move(far, e.timeStamp - c.t); c.t = e.timeStamp; }
    if (!c.raf) c.raf = requestAnimationFrame(() => { c.raf = 0; if (this.cur === c) this.drawLive(); });
  }

  drawLive() {
    const c = this.cur, n = c.op.p.length / 3;
    if (n <= c.drawn) return;
    this.drawStroke(this.l, c.op, c.drawn, n, false);
    c.drawn = n;
    if (c.op.inside) this.clip(this.l, c.op);
    if (c.op.tool === 'eraser') {
      this.copy(this.before, this.base);
      this.b.globalCompositeOperation = 'destination-out';
      this.b.drawImage(this.live, 0, 0);
      this.b.globalCompositeOperation = 'source-over';
    }
  }

  up(e) {
    const c = this.cur;
    if (!c || e.pointerId !== c.id) return;
    this.cur = null;
    Sound.stop();
    const op = c.op;
    op.p = Float32Array.from(op.p);
    this.l.clearRect(0, 0, SHEET_W, SHEET_H);
    this.live.style.opacity = '';
    if (op.tool === 'eraser') this.copy(this.before, this.base);
    this.ops.push(op); this.drawOp(this.b, op); this.mark(); this.onChange(true);
  }

  /* ---------- undo ---------- */

  /* Now and then keep a copy of the base canvas, so going back redraws only a few steps.
     At most eight copies: when there are more, every other one goes. */
  mark() {
    const from = this.marks.length ? this.marks[this.marks.length - 1].n : 0;
    let cost = 0;
    for (let i = from; i < this.ops.length; i++) cost += this.ops[i].p ? this.ops[i].p.length / 3 : 250;
    if (cost < this.markEvery) return;
    if (this.marks.length >= 8) {
      this.marks = this.marks.filter((m, i) => i % 2 || (m.c.width = 0));
      this.markEvery *= 2;
    }
    const c = newCanvas();
    c.getContext('2d').drawImage(this.base, 0, 0);
    this.marks.push({ n: this.ops.length, c });
  }

  dropMarks(n) {
    this.marks = this.marks.filter(m => m.n <= n || (m.c.width = 0));
  }

  redraw(n) {
    this.dropMarks(n);
    this.b.clearRect(0, 0, SHEET_W, SHEET_H);
    const m = this.marks[this.marks.length - 1];
    if (m) this.b.drawImage(m.c, 0, 0);
    for (let i = m ? m.n : 0; i < n; i++) this.drawOp(this.b, this.ops[i]);
  }

  /* Tap Undo: the last step runs backwards and is gone. More taps queue more steps. */
  undo() {
    if (this.rw) { if (this.rw.steps < this.ops.length) this.rw.steps++; return; }
    this.startRewind(1);
  }

  /* The child is already doing something else: end a tapped undo at once. */
  finishUndo() { if (this.rw && this.rw.steps < Infinity) this.endRewind(); }

  clear() {
    this.finishUndo();
    if (!this.ready || this.cur || this.rw) return;
    this.ops = []; this.dropMarks(-1); this.markEvery = 2500;
    this.redraw(0);
    this.onChange(true);
  }

  /* Hold Undo: the drawing runs backwards, stroke by stroke, faster the longer it is held. */
  startRewind(steps = Infinity) {
    if (this.rw) { this.rw.steps = steps; this.rw.t0 = performance.now(); return true; }   // held during a tapped undo
    if (!this.ready || this.cur || !this.ops.length) return false;
    this.rw = { steps, t0: performance.now(), last: performance.now() };
    this.rewindNext();
    const tick = now => {
      const r = this.rw;
      if (!r) return;
      const dt = Math.min(50, Math.max(0, now - r.last)) / 1000;
      r.last = now;
      const speed = r.steps < Infinity ? r.steps : Math.min(5, 1 + Math.max(0, now - r.t0) / 2500);
      r.left -= dt * speed * r.rate;
      if (r.left <= 0) {
        this.ops.pop();
        if (r.op.tool === 'eraser') this.copy(this.before, this.base);
        this.onChange(true);
        r.steps--;
        if (!this.ops.length || !r.steps) { this.endRewind(); return; }
        this.rewindNext();
      } else this.rewindDraw();
      r.raf = requestAnimationFrame(tick);
    };
    this.rw.raf = requestAnimationFrame(tick);
    return true;
  }

  rewindNext() {
    const r = this.rw, op = this.ops[this.ops.length - 1];
    r.op = op;
    r.total = r.left = op.t === 'fill' ? 1 : op.p.length / 3;
    r.rate = op.t === 'fill' ? 3 : Math.max(120, r.total / 1.2);   // a stroke lasts 1.2 s at most
    // Show the last step on the live canvas first, then take it off the base: no flicker.
    this.live.style.opacity = '';
    this.l.clearRect(0, 0, SHEET_W, SHEET_H);
    if (op.tool !== 'eraser') this.drawOp(this.l, op);
    this.redraw(this.ops.length - 1);
    if (op.tool === 'eraser') { this.copy(this.base, this.before); this.drawOp(this.b, op); }
  }

  rewindDraw() {
    const r = this.rw;
    if (r.op.t === 'fill') { this.live.style.opacity = r.left; return; }
    if (r.op.tool === 'eraser') {   // the erased color comes back
      this.copy(this.before, this.base);
      this.drawOp(this.b, r.op, Math.ceil(r.left));
      return;
    }
    this.l.clearRect(0, 0, SHEET_W, SHEET_H);
    this.drawOp(this.l, r.op, Math.ceil(r.left));
  }

  endRewind() {
    const r = this.rw;
    if (!r) return;
    cancelAnimationFrame(r.raf);
    this.rw = null;
    if (this.ops.length && this.ops[this.ops.length - 1] === r.op) {
      if (r.steps < Infinity) { this.ops.length -= r.steps; this.redraw(this.ops.length); }
      else if (r.op.t === 'fill') this.ops.pop();
      else {   // let go in the middle of a stroke: what is still visible stays
        if (r.op.tool === 'eraser') this.copy(this.before, this.base);
        this.ops[this.ops.length - 1] = { ...r.op, p: r.op.p.slice(0, 3 * Math.ceil(r.left)) };
        this.drawOp(this.b, this.ops[this.ops.length - 1]);
      }
    }
    this.live.style.opacity = '';
    this.l.clearRect(0, 0, SHEET_W, SHEET_H);
    this.onChange(true);
  }

  /* The finished picture, small, for the gallery. */
  snapshot(w) {
    const c = document.createElement('canvas');
    c.width = w; c.height = w * SHEET_H / SHEET_W;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    for (const l of [this.base, this.lines]) g.drawImage(l, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  }
}
