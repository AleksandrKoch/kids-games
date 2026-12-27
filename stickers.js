/* The sticker game, like in a sticker book: the main thing on a photo is a white shape made of polygons with numbers, the stickers lie
   beside it in the order of their numbers. A sticker goes to the place with its own number.
   The numbers are mixed anew in every game. A wrong place: the sticker just glides back. */

/* The photos, 1600 x 1200 in photos/<id>.jpg, only without copyright (CC0 or public domain). `from`: where each was found.
   points: corners on a sheet of 800 x 600; pieces: which corners make a piece, 20 to 30 of them, all clockwise and without gaps
   (tools/check-stickers.py checks this). An id is a save key: do not rename it, and do not change the pieces of a photo that is published. */
const PHOTOS = [
  { id: 'dog', name: 'Dog', from: 'https://www.rawpixel.com/image/3296612 (CC0)',
    points: [[146,82],[164,65],[217,57],[238,30],[297,23],[344,43],[361,72],[387,76],[399,122],[454,152],[526,230],[584,305],[632,380],[651,460],[634,526],[572,546],[486,557],[481,575],[409,573],[404,547],[355,544],[353,523],[311,522],[316,487],[364,473],[342,395],[302,350],[280,292],[274,248],[249,204],[214,178],[162,152],[156,110],[216,104],[284,70],[267,114],[336,132],[402,214],[372,202],[274,176],[332,260],[462,242],[514,316],[372,326],[444,395],[424,446],[558,400],[502,440],[580,480],[500,506],[424,510]],
    pieces: [[0,1,2,33,32],[32,33,30,31],[2,3,34,35,33],[3,4,5,34],[5,6,36,34],[6,7,8,36],[36,8,37,38],[33,35,39,29,30],[35,34,36,39],[39,36,38,40,28,29],[8,9,41,37],[9,10,42,41],[10,11,42],[28,40,43,27],[40,38,37,41,43],[43,41,42,44],[27,43,25,26],[25,43,44,45,24],[42,11,12,46],[44,42,46,47],[46,12,13,48],[47,46,48,49],[48,13,14,15],[49,48,15,16],[45,44,47,49,50],[50,49,16,17,18,19],[24,45,50,19,20,21],[23,24,21,22]] },
];
const photoUrl = p => `photos/${p.id}.jpg`;
const NUMBER_WORDS = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const numberWord = n => NUMBER_WORDS[n - 1] || (n === 30 ? 'thirty' : 'twenty ' + NUMBER_WORDS[n - 21]);

class Stickers {
  /* el: root, board (svg), photo (img), tray, layer; on: save(state), win(), say(word) */
  constructor(el, on) {
    Object.assign(this, { el, on, pieces: [], drag: null, penSeen: false });
    const r = el.root;
    r.addEventListener('pointerdown', e => this.down(e));
    r.addEventListener('pointermove', e => this.move(e));
    for (const t of ['pointerup', 'pointercancel']) r.addEventListener(t, e => this.up(e));
    r.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    new ResizeObserver(() => this.layout()).observe(r);
  }

  async open(photo, state) {
    this.close();
    const token = this.token = {};
    this.photo = photo;
    this.el.photo.src = photoUrl(photo);
    await this.el.photo.decode().catch(() => {});
    if (token !== this.token) return;
    this.pieces = photo.pieces.map((p, i) => this.piece(p.map(k => photo.points[k]), i));
    if (state && state.nums.length === this.pieces.length) this.deal(state.nums, state.set); else this.start();
  }
  close() {
    this.token = null; this.drag = null; this.over = false; clearTimeout(this.timer);
    this.pieces = []; this.el.board.innerHTML = this.el.tray.innerHTML = this.el.layer.innerHTML = '';
  }

  piece(pts, i) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    /* the number stands where there is most room around it */
    const far = (x, y) => {
      let d = 1e9, inside = false;
      pts.forEach(([ax, ay], k) => {
        const [bx, by] = pts[(k + 1) % pts.length], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        d = Math.min(d, Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y));
        if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
      });
      return inside ? d : -d;
    };
    let best = [-1e9];
    for (let a = 1; a < 20; a++) for (let b = 1; b < 20; b++) { const x = x0 + w * a / 20, y = y0 + h * b / 20, d = far(x, y); if (d > best[0]) best = [d, x, y]; }
    return { i, pts, far, w, h, cx: x0 + w / 2, cy: y0 + h / 2, room: best[0], nx: best[1], ny: best[2], c: this.paper(pts, x0 + w / 2, y0 + h / 2, w, h), set: false, missed: 0 };
  }

  /* One sticker: its part of the photo with a white paper rim and a small shadow, two dots to a unit. */
  paper(pts, cx, cy, w, h) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = 2, pad = 9;
    c.width = (w + 2 * pad) * k; c.height = (h + 2 * pad) * k; c.className = 'sticker';
    g.scale(k, k); g.translate(w / 2 + pad - cx, h / 2 + pad - cy); g.lineJoin = 'round';
    const path = new Path2D(); pts.forEach((p, i) => path[i ? 'lineTo' : 'moveTo'](...p)); path.closePath();
    g.save(); g.shadowColor = 'rgba(8,24,50,.55)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 7; g.stroke(path); g.fill(path); g.restore();
    g.save(); g.clip(path); g.drawImage(this.el.photo, 0, 0, 800, 600); g.restore();
    return c;
  }

  /* ---------- a game ---------- */
  start() {
    const nums = this.pieces.map((_, i) => i + 1);
    for (let i = nums.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [nums[i], nums[j]] = [nums[j], nums[i]]; }
    this.deal(nums, []);
  }
  deal(nums, set) {
    this.drag = null; this.over = false; clearTimeout(this.timer);
    this.el.root.classList.remove('whole'); this.el.layer.innerHTML = '';
    this.pieces.forEach((p, i) => { p.n = nums[i]; p.set = set.includes(i); p.missed = 0; });
    this.el.board.innerHTML = this.pieces.map(p => {
      const size = Math.min(26, p.room * (p.n > 9 ? 1.25 : 1.5));
      return `<g data-i="${p.i}" class="${p.set ? 'set' : ''}"><polygon points="${p.pts.join(' ')}"/><text x="${p.nx.toFixed(1)}" y="${(p.ny + size * 0.35).toFixed(1)}" font-size="${size.toFixed(1)}">${p.n}</text></g>`;
    }).join('');
    this.el.tray.innerHTML = '';
    for (const p of [...this.pieces].sort((a, b) => a.n - b.n)) {
      const d = document.createElement('div');
      d.className = 'peel' + (p.set ? ' gone' : ''); d.dataset.i = p.i; d.innerHTML = `<div></div><b>${p.n}</b>`;
      p.peel = d; p.c.style.cssText = '';
      if (!p.set) d.firstChild.append(p.c);
      this.el.tray.append(d);
    }
    this.layout();
  }
  save() { this.on.save({ nums: this.pieces.map(p => p.n), set: this.pieces.filter(p => p.set).map(p => p.i) }); }
  mark(p) { return this.el.board.children[p.i]; }

  /* All stickers are seen at once, without scrolling: as many columns as make the cells biggest. */
  layout() {
    const t = this.el.tray, n = this.pieces.length, w = t.clientWidth - 12, h = t.clientHeight - 12;
    if (!n || w < 10 || h < 10) return;
    let best = [0];
    for (let c = 2; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(w / c, h / r - 20); if (s > best[0]) best = [s, c, r]; }
    t.style.gridTemplate = `repeat(${best[2]}, minmax(0, 1fr)) / repeat(${best[1]}, minmax(0, 1fr))`;
    const big = Math.max(...this.pieces.map(p => Math.max(p.w, p.h))) + 18;
    const cell = Math.min(w / best[1], h / best[2] - 20) - 5;
    /* long pieces are made smaller, so that the small ones do not become tiny */
    for (const p of this.pieces) { const m = Math.max(p.w, p.h) + 18; p.small = cell / m * Math.pow(m / big, 0.45); if (p !== this.drag?.p) this.rest(p); }
  }
  rest(p) { if (!p.set) p.c.style.cssText = `width:${(p.w + 18) * p.small}px;height:${(p.h + 18) * p.small}px`; }
  scale() { return this.el.board.getBoundingClientRect().width / 800; }

  /* ---------- pen and finger ---------- */
  down(e) {
    const peel = e.target.closest?.('.peel');
    if (this.over || !this.pieces.length || (e.pointerType === 'mouse' && e.button)) return;
    if (e.pointerType === 'pen') this.penSeen = true;
    else if (e.pointerType === 'touch' && this.penSeen && this.drag) return;       // a resting palm
    const spot = e.target.closest?.('#sboard g:not(.set)');
    if (spot && !this.drag) { this.on.say(numberWord(this.pieces[spot.dataset.i].n)); return; }
    if (!peel || this.drag) return;
    e.preventDefault();
    const p = this.pieces[peel.dataset.i];
    this.on.say(numberWord(p.n));
    if (p.set || p.flying) return;
    try { this.el.root.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    this.el.board.querySelectorAll('.show').forEach(g => g.classList.remove('show')); this.el.tray.querySelectorAll('.show').forEach(g => g.classList.remove('show'));
    this.drag = { p, id: e.pointerId };
    const s = this.scale();
    p.c.style.cssText = `width:${(p.w + 18) * s}px;height:${(p.h + 18) * s}px`;
    p.c.classList.add('up'); this.el.layer.append(p.c); peel.classList.add('out');
    this.hold(e.clientX, e.clientY);
    if (p.missed >= 2) this.mark(p).classList.add('show');
  }
  move(e) { if (this.drag?.id === e.pointerId) this.hold(e.clientX, e.clientY); }
  hold(x, y) {
    const r = this.el.root.getBoundingClientRect(), d = this.drag;
    d.x = x; d.y = y;
    d.p.c.style.transform = `translate(${x - r.left}px,${y - r.top}px) translate(-50%,-50%)`;
  }
  up(e) {
    const d = this.drag;
    if (d?.id !== e.pointerId) return;
    this.drag = null;
    const p = d.p, b = this.el.board.getBoundingClientRect(), s = this.scale(), x = (d.x - b.left) / s, y = (d.y - b.top) / s;
    this.mark(p).classList.remove('show');
    const near = Math.hypot(x - p.cx, y - p.cy) < Math.max(26, 26 / s) || p.far(x, y) > 0;
    if (e.type === 'pointerup' && near) { this.stick(p, b, s); return; }
    if (e.type === 'pointerup' && this.pieces.some(q => !q.set && q.far(x, y) > 0)) { p.missed++; Sound.bump(); }
    this.back(p);
  }
  glide(p, x, y, w, then) {
    const r = this.el.root.getBoundingClientRect(), token = this.token;
    p.flying = true;
    p.c.style.transition = 'transform .28s ease-out, width .28s, height .28s';
    p.c.style.transform = `translate(${x - r.left}px,${y - r.top}px) translate(-50%,-50%)`;
    p.c.style.width = (p.w + 18) * w + 'px'; p.c.style.height = (p.h + 18) * w + 'px';
    setTimeout(() => { p.flying = false; if (token === this.token && p.c.parentNode === this.el.layer) { p.c.classList.remove('up'); then(); } }, 300);
  }
  back(p) {
    const a = p.peel.firstChild.getBoundingClientRect();
    this.glide(p, a.left + a.width / 2, a.top + a.height / 2, p.small, () => { p.peel.classList.remove('out'); p.peel.firstChild.append(p.c); this.rest(p); });
  }
  stick(p, b, s) {
    p.set = true;
    this.glide(p, b.left + p.cx * s, b.top + p.cy * s, s, () => {
      p.c.remove(); p.peel.classList.remove('out'); p.peel.classList.add('gone'); this.mark(p).classList.add('set', 'fresh');
      Sound.snap();
      if (this.over) { this.el.root.classList.add('whole'); this.timer = setTimeout(() => this.on.win(), 1500); }
    });
    if (this.pieces.every(q => q.set)) this.over = true;
    this.save();
  }

  /* Help: the first sticker that is left and its place glow together. */
  help() {
    if (this.over || this.drag) return;
    const p = this.pieces.filter(q => !q.set).sort((a, b) => a.n - b.n)[0];
    if (!p) return;
    this.on.say(numberWord(p.n));
    for (const m of [this.mark(p), p.peel]) { m.classList.remove('show'); m.getBoundingClientRect(); m.classList.add('show'); }
  }
}
