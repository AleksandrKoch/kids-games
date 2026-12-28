/* The writing game: the letters of one word stand on the screen as empty tracks; the child traces them one after another.
   A letter that is ready is named, a word that is ready is said, and its picture (words.js) comes. Nothing can go wrong:
   what is drawn beside a track simply fades. */

/* The letters as centre lines, in the order and direction they are written (from the owner's book "Skills 5").
   0 = top line, 50 = middle line, 100 = the line one writes on, 140 = below it. A stroke of one point is a dot. */
const LETTERS = (() => {
  const ball = (a0, a1, move = 'M') => {
    const n = Math.ceil(Math.abs(a1 - a0) / 90), q = (a1 - a0) / n * Math.PI / 180, k = 4 / 3 * Math.tan(q / 4), f = v => v.toFixed(1);
    const at = a => [23 + 23 * Math.cos(a), 75 + 25 * Math.sin(a), -23 * Math.sin(a), 25 * Math.cos(a)];
    let a = a0 * Math.PI / 180, [x, y, u, v] = at(a), s = `${move}${f(x)} ${f(y)}`;
    for (let i = 0; i < n; i++) { const [X, Y, U, V] = at(a += q); s += `C${f(x + k * u)} ${f(y + k * v)} ${f(X - k * U)} ${f(Y - k * V)} ${f(X)} ${f(Y)}`; [x, y, u, v] = [X, Y, U, V]; }
    return s;
  };
  return {
    a: [46, ball(-20, -380), 'M46 50L46 100'], b: [46, 'M0 0L0 100', ball(180, 540)], c: [44, ball(-40, -320)], d: [46, ball(-20, -380), 'M46 0L46 100'],
    e: [46, 'M1 75L46 75' + ball(0, -320, 'L')], f: [32, 'M32 8C26 -2 10 0 10 16L10 100', 'M0 50L28 50'], g: [46, ball(-20, -380), 'M46 50L46 122C46 146 8 146 2 128'],
    h: [40, 'M0 0L0 100', 'M0 99L0 72C0 48 40 46 40 72L40 100'], i: [0, 'M0 50L0 100', 'M0 22'], j: [12, 'M12 50L12 122C12 146 -14 146 -18 128', 'M12 22'],
    k: [38, 'M0 0L0 100', 'M36 50L2 76L38 100'], l: [0, 'M0 0L0 100'], m: [64, 'M0 50L0 100', 'M0 99L0 70C0 48 32 48 32 70L32 100', 'M32 99L32 70C32 48 64 48 64 70L64 100'],
    n: [40, 'M0 50L0 100', 'M0 99L0 72C0 48 40 46 40 72L40 100'], o: [46, ball(-60, -420)], p: [46, 'M0 50L0 140', ball(180, 540)], q: [46, ball(-20, -380), 'M46 50L46 130Q47 140 58 134'],
    r: [32, 'M0 50L0 100', 'M0 99L0 74C0 56 18 46 34 54'], s: [42, 'M40 60C34 46 4 46 4 62C4 78 42 71 42 87C42 104 8 104 1 91'], t: [30, 'M14 14L14 100', 'M0 50L30 50'],
    u: [40, 'M0 50L0 78C0 104 40 104 40 78L40 50', 'M40 50L40 100'], v: [44, 'M0 50L22 100L44 50'], w: [60, 'M0 50L15 100L30 50L45 100L60 50'], x: [42, 'M0 50L42 100', 'M42 50L0 100'],
    y: [44, 'M0 50L22 100', 'M44 50L10 140'], z: [42, 'M0 50L41 50L0 100L42 100'],
    T: [50, 'M25 0L25 100', 'M0 0L50 0'], V: [56, 'M0 0L28 100L56 0'], P: [44, 'M0 0L0 100', 'M0 0L18 0C52 0 52 54 18 54L0 54'], '-': [26, 'M0 74L26 74'],
  };
})();
const WRITE_COLORS = ['#ef3e36', '#2f7de0', '#2f9e44', '#e8590c', '#8a4fd3', '#d6336c', '#0c8599'];

class Write {
  static TRACK = 15;       // how wide a track is, in letter units
  constructor(el, on) {
    Object.assign(this, { el, on, order: [], n: 0, on_: false, penSeen: false, cur: null });
    const d = el.desk;
    d.addEventListener('pointerdown', e => this.down(e));
    d.addEventListener('pointermove', e => this.move(e));
    for (const t of ['pointerup', 'pointercancel']) d.addEventListener(t, e => this.up(e));
    d.addEventListener('touchstart', e => { if (this.phase === 'write') e.preventDefault(); }, { passive: false });     // no magnifier, no scrolling
    el.next.onclick = () => this.word(this.n + 1);
    el.art.onclick = () => this.wave();
    el.help.onclick = () => this.show();
  }

  /* A new game: all words in a new order. When they are used up, they go round again. */
  open() {
    this.on_ = true;
    this.order = Object.keys(WORDS);
    for (let i = this.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; }
    this.word(0);
  }
  close() { this.on_ = false; this.phase = ''; this.cur = null; clearTimeout(this.wait); clearTimeout(this.idle); cancelAnimationFrame(this.raf); this.el.svg.innerHTML = this.el.art.innerHTML = ''; }

  word(n) {
    clearTimeout(this.wait);
    this.n = n % this.order.length; this.text = this.order[this.n];
    this.cur = null; this.letter = 0; this.stroke = 0; this.at = 0; this.missed = 0;
    this.setPhase('write'); this.el.next.hidden = true; this.el.art.hidden = true;
    for (const w of [this.text, this.order[(this.n + 1) % this.order.length], ...this.text.replace(/[^a-z]/gi, '').split('').map(c => 'letter ' + c)]) this.on.load(w);
    this.build(); this.mark(); this.rest();
  }
  setPhase(p) { this.phase = this.el.root.dataset.phase = p; }

  build() {
    const T = Write.TRACK, gap = 34, svg = this.el.svg;
    const lay = rows => {
      let i = this.n, wide = 0;
      const lines = rows.map((text, k) => {
        let x = 0;
        const list = [...text].map(c => {
          const [w, ...s] = c === ' ' ? [14] : LETTERS[c], l = { c, x: x + (c === 'j' ? 12 : 0), y: k * 150, color: WRITE_COLORS[i++ % WRITE_COLORS.length], s };
          x = l.x + w + gap + (c === 'q' ? 8 : 0);
          return l;
        }).filter(l => l.c !== ' ');
        wide = Math.max(wide, x - gap);
        return [list, x - gap];
      });
      for (const [list, x] of lines) for (const l of list) l.x += (wide - x) / 2;
      const last = rows[rows.length - 1], up = /[bdfhkltTVP]/.test(rows[0]) ? 0 : /[ij]/.test(rows[0]) ? 22 : 50, low = (rows.length - 1) * 150 + (/[gjpqy]/.test(last) ? 140 : 100);
      // never bigger than this: a letter should be written with the hand, not with the whole arm
      const w = Math.max(wide + 60, 210), need = low - up + 40, h = Math.max(need, 150);
      return { letters: lines.flatMap(l => l[0]), rows, w, h, top: up - 20 - (h - need) / 2, left: (wide - w) / 2, scale: Math.min(this.el.desk.clientWidth / w, this.el.desk.clientHeight / h) };
    };
    // two words stand side by side or below each other, whichever makes the letters bigger
    const one = lay([this.text]), more = this.text.includes(' ') ? lay(this.text.split(' ')) : one, { letters, rows, w, h, top, left } = more.scale > one.scale ? more : one;
    this.letters = letters;
    svg.setAttribute('viewBox', `${left} ${top} ${w} ${h}`);
    const all = (cls, extra) => this.letters.map((l, i) => `<g class="${cls}" data-i="${i}" transform="translate(${l.x} ${l.y})">${l.s.map(d => `<path d="${d.includes('L') || d.includes('C') ? d : d + 'h.01'}" ${extra(l)}/>`).join('')}</g>`).join('');
    svg.innerHTML = `<g class="lines">${rows.map((_, k) => `<path d="M-3000 ${k * 150 + 100}H3000"/><path d="M-3000 ${k * 150 + 50}H3000" stroke-dasharray="7 7"/>`).join('')}</g>`
      + all('rim', () => `stroke-width="${T + 4}"`) + all('track', () => `stroke-width="${T}"`) + '<path class="trail"/>' + all('ink', l => `stroke="${l.color}" stroke-width="${T}" visibility="hidden"`)
      + '<g class="mark"><path class="arrow"/><circle class="dot" r="6"/></g><circle class="ghost" r="8" visibility="hidden"/>';
    const ink = svg.querySelectorAll('.ink');
    this.letters.forEach((l, i) => {
      l.g = ink[i];
      l.paths = [...ink[i].children].map((p, k) => {
        const len = /[LC]/.test(l.s[k]) ? p.getTotalLength() : 0, n = Math.round(len), pts = [];
        for (let j = 0; j <= n; j++) { const q = p.getPointAtLength(n ? len * j / n : 0); pts.push([q.x + l.x, q.y + l.y]); }
        if (!len) { const [a, b] = l.s[k].match(/[\d.]+/g).map(Number); pts[0] = [a + l.x, b + l.y]; }
        return { p, len, pts };
      });
    });
    this.trail = svg.querySelector('.trail'); this.ghost = svg.querySelector('.ghost'); this.marker = svg.querySelector('.mark');
  }
  get path() { return this.letters[this.letter]?.paths[this.stroke]; }

  /* Where to go on: a dot, and an arrow for the way. */
  mark() {
    const p = this.path, svg = this.el.svg;
    svg.querySelectorAll('.rim').forEach((g, i) => g.classList.toggle('now', this.phase === 'write' && i === this.letter));
    this.marker.setAttribute('visibility', p ? 'visible' : 'hidden');
    if (!p) return;
    const [x, y] = p.pts[this.at], dot = this.marker.querySelector('.dot'), arrow = this.marker.querySelector('.arrow');
    dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    const j = Math.min(p.pts.length - 1, this.at + 17), i = Math.max(this.at, j - 5), [a, b] = p.pts[i], [c, d] = p.pts[j], t = Math.atan2(d - b, c - a);
    arrow.setAttribute('visibility', j - this.at > 12 && !this.cur ? 'inherit' : 'hidden');
    const at = (r, o) => `${(c + r * Math.cos(t + o)).toFixed(1)} ${(d + r * Math.sin(t + o)).toFixed(1)}`;
    arrow.setAttribute('d', `M${at(7, 2.45)}L${c.toFixed(1)} ${d.toFixed(1)}L${at(7, -2.45)}`);
  }

  /* ---------- pen and finger ---------- */
  point(e) {
    const m = this.el.svg.getScreenCTM();
    return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d];
  }
  down(e) {
    if (this.phase !== 'write' || (e.pointerType === 'mouse' && e.button)) return;
    const pen = e.pointerType === 'pen';
    if (pen) this.penSeen = true;
    else if (e.pointerType === 'touch' && this.penSeen) return;    // a resting palm
    if (this.cur && (!pen || this.cur.pen)) return;
    e.preventDefault();
    try { this.el.desk.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    this.hush();
    this.cur = { id: e.pointerId, pen, line: [], got: 0, last: null };
    this.trail.classList.remove('gone');
    this.feed(this.point(e));
  }
  move(e) {
    if (!this.cur || e.pointerId !== this.cur.id) return;
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of all.length ? all : [e]) if (this.cur) this.feed(this.point(ev));
  }
  up(e) {
    const c = this.cur;
    if (!c || e.pointerId !== c.id) return;
    this.cur = null;
    this.trail.classList.add('gone');
    if (this.phase !== 'write') return;
    this.missed = c.got ? 0 : this.missed + 1;
    this.mark();
    if (this.missed >= 2) { this.missed = 0; this.show(); } else this.rest();
  }

  /* The pen came to q: go there in small steps, and let the track fill up behind it. */
  feed(q) {
    const c = this.cur, from = c.last || q, far = Math.hypot(q[0] - from[0], q[1] - from[1]), n = Math.max(1, Math.ceil(far / 3));
    if (c.last && far < 0.4) return;
    c.last = q; c.line.push(q);
    this.trail.setAttribute('d', 'M' + c.line.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + (c.line.length < 2 ? 'h.01' : ''));
    for (let i = 1; i <= n && this.phase === 'write'; i++) this.step([from[0] + (q[0] - from[0]) * i / n, from[1] + (q[1] - from[1]) * i / n]);
    if (this.phase === 'write') this.mark();
  }
  step(q) {
    const p = this.path, dist = i => Math.hypot(p.pts[i][0] - q[0], p.pts[i][1] - q[1]);
    const near = Math.max(13, 30 / this.el.svg.getScreenCTM().a);         // a finger is thick: at least 30 px
    if (!p.len) { if (dist(0) < near) { this.fill(p, 0); this.strokeDone(); } return; }
    // only a little way ahead counts, so a round letter cannot be closed at once and the direction is learned
    let best = this.at, d = dist(best);
    for (let i = this.at + 1; i < Math.min(p.pts.length, this.at + 15); i++) { const v = dist(i); if (v < d) { d = v; best = i; } }
    if (best === this.at || d > near) return;
    this.at = best; this.cur.got++;
    this.fill(p, best);
    if (p.pts.length - 1 - best <= 5) this.strokeDone();
  }
  fill(p, i) {
    p.p.setAttribute('visibility', 'visible');
    if (p.len) p.p.setAttribute('stroke-dasharray', i >= p.pts.length - 1 ? 'none' : `${i} 9999`);
  }
  strokeDone() {
    const l = this.letters[this.letter], p = this.path;
    this.fill(p, p.pts.length - 1);
    this.cur.got++;
    this.at = 0; this.stroke++;
    if (this.stroke < l.paths.length) return;
    this.stroke = 0; this.letter++;
    l.g.classList.add('ready');
    if (l.c !== '-') this.on.say('letter ' + l.c);
    if (this.letter < this.letters.length) return;
    this.setPhase('ready'); this.mark(); this.trail.classList.add('gone');
    this.wait = setTimeout(() => this.finish(), 900);           // first the name of the last letter
  }

  finish() {
    const { art, next } = this.el;
    this.setPhase('done'); this.cur = null;
    art.innerHTML = wordArt(this.text); art.setAttribute('aria-label', this.text); art.hidden = false;
    this.on.done();
    this.wave();
    this.wait = setTimeout(() => { next.hidden = false; }, 1300);
  }
  /* The picture moves and the word is said, again at every touch. */
  wave() {
    const s = this.el.art.firstElementChild;
    if (!s) return;
    s.classList.remove('on'); s.getBoundingClientRect(); s.classList.add('on');
    this.on.say(this.text);
  }

  /* ---------- how it goes: a dot runs along the track ---------- */
  rest() { clearTimeout(this.idle); if (this.phase === 'write') this.idle = setTimeout(() => this.show(), 12000); }
  hush() { clearTimeout(this.idle); cancelAnimationFrame(this.raf); this.ghost.setAttribute('visibility', 'hidden'); }
  show() {
    if (this.phase !== 'write' || this.cur) return;
    this.hush();
    const p = this.path, from = this.at, n = p.pts.length - 1, ms = 500 + (n - from) * 14, g = this.ghost;
    let t0 = 0;
    const tick = t => {
      t0 ||= t;
      const k = (t - t0) / ms;
      if (k > 2.3 || this.path !== p) { this.hush(); this.rest(); return; }
      const u = Math.min(1, k % 1.15), [x, y] = p.pts[Math.round(from + (n - from) * u)];
      g.setAttribute('cx', x); g.setAttribute('cy', y); g.setAttribute('visibility', 'visible');
      if (!p.len) g.setAttribute('r', 8 + 3 * Math.sin(k * 14)); else g.setAttribute('r', 8);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}
