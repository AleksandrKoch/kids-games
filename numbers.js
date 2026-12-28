/* Color by number (the owner's idea). A picture made of white cubes with numbers; at the side round buttons with the colors and their numbers. The child chooses a color, which grows, and touches a place with the same number:
   the cubes of this place turn over into the color. A wrong place: the right color blinks at the side, nothing is lost. The pictures are in numbers-art.js; three.js draws them. */

const NUM_DEEP = 3, NUM_BLANK = '#c6d1df', NUM_TILT = { x: 0.1, y: 0.3, z: 0.045 };

class Numbers {
  /* el: root, desk, canvas, bar (the colors), layer, wait; on: save(state), win(image), say(word), begun(yes) */
  constructor(el, on) {
    Object.assign(this, { el, on, tweens: new Set(), pic: null, chosen: 0 });
    el.canvas.addEventListener('pointerdown', e => this.down(e));
    el.root.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    el.bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !this.busy) this.choose(+b.dataset.n); });
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.renderer = null; if (this.pic) { this.make(); this.build(); } });
    addEventListener('pageshow', () => { this.fresh = 45; }); document.addEventListener('visibilitychange', () => { this.fresh = 45; });
  }

  async open(pic, state) {
    this.close(); const token = this.token = {}; this.el.wait.hidden = false; this.el.bar.innerHTML = '';
    this.el.desk.style.setProperty('--in', pic.bg[0]); this.el.desk.style.setProperty('--out', pic.bg[1]);
    this.T ||= await import('./lib/three.module.js');
    await Promise.all([document.fonts?.load('600 40px Fredoka').catch(() => {}), new Promise(r => setTimeout(r, 30))]);
    if (token !== this.token) return;
    if (!this.renderer) this.make();
    this.pic = cubeSections(pic); this.load(state); this.el.wait.hidden = true; this.last = 0;
    this.loop ||= requestAnimationFrame(t => this.tick(t));
  }
  close() {
    this.token = null; this.pic = null; this.busy = false; this.tweens.clear(); this.el.layer.innerHTML = ''; this.clear();
    cancelAnimationFrame(this.loop); this.loop = 0;
  }
  /* The start of a picture, or where the child left it. */
  load(state) {
    this.tweens.clear(); this.el.layer.innerHTML = ''; this.busy = false; this.chosen = 0; this.home = 0; this.jump = 0;
    for (const s of this.pic.sections) s.set = !!state?.set.includes(s.id);
    this.build(); this.showBar(); this.fresh = 45;
    this.tween(0.9, k => { this.home = -1.5 * (1 - k) ** 3; });
  }
  restart() { this.load(null); this.save(); }
  save() { this.on.save({ set: this.pic.sections.filter(s => s.set).map(s => s.id) }); }
  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); step(0); return t; }
  left(n) { return this.pic.sections.filter(s => s.n === n && !s.set); }

  /* ---------- the cubes ---------- */
  make() {
    const T = this.T, r = this.renderer = new T.WebGLRenderer({ canvas: this.el.canvas, antialias: true, alpha: true }), s = this.scene = new T.Scene();
    const sun = new T.DirectionalLight('#fff', 2.2), side = new T.DirectionalLight('#fff', 0.5); sun.position.set(3, 7, 9); side.position.set(-6, 1, 4); s.add(sun, side, new T.HemisphereLight('#fff', '#b4bed2', 2.15));
    this.camera = new T.PerspectiveCamera(24, 1, 1, 400); this.cube = modelKit(T, { curve: 2, soft: 2 }).box(0.97, 0.97, 1, 0.11);
    this.paint = new T.MeshStandardMaterial({ roughness: 0.42 }); this.w = 0;
  }
  clear() {
    if (!this.root) return;
    this.root.removeFromParent(); this.solid.dispose(); this.loose.dispose(); this.sheet.geometry.dispose(); this.sheet.material.map.dispose(); this.sheet.material.dispose(); this.shade.geometry.dispose(); this.shade.material.map.dispose(); this.shade.material.dispose(); this.root = null;
  }
  build() {
    this.clear();
    const T = this.T, { w, h, cells, sections, of } = this.pic, root = this.root = new T.Group(), list = [], full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && cells[y * w + x];
    this.at = cells.map(() => []);      // which cubes belong to a cell; those inside, which nobody can see, are left out
    cells.forEach((c, i) => { if (!c) return; const x = i % w, y = Math.floor(i / w), inner = full(x - 1, y) && full(x + 1, y) && full(x, y - 1) && full(x, y + 1); for (let d = 0; d < NUM_DEEP; d++) if (d === 0 || d === NUM_DEEP - 1 || !inner) { this.at[i].push(list.length); list.push([i, d]); } });
    this.list = list; this.solid = new T.InstancedMesh(this.cube, this.paint, list.length); this.solid.frustumCulled = false; this.white = new T.Color(NUM_BLANK); this.tones = sections.map(s => new T.Color(s.color));
    list.forEach(([i], k) => { this.place(k, 0); const s = sections[of[i]]; this.solid.setColorAt(k, s.set ? this.tones[s.k] : this.white); });
    // loose cubes around the picture: each takes its color when all places of this color are done
    const n = this.pic.colors.length, m = this.looseAt = Array.from({ length: n + 3 }, (_, i) => { const a = i * 2.4 + 0.5, R = 1.12 + (i * 0.37 % 0.22); return { x: Math.cos(a) * R * (w / 2 + 1.6), y: Math.sin(a) * R * (h / 2 + 1.2), z: -5 - i % 3 * 1.5, s: 0.7 + (i * 0.61 % 0.7), t: i * 1.3, n: i % n + 1 }; });
    this.loose = new T.InstancedMesh(this.cube, this.paint, m.length); this.loose.frustumCulled = false; this.showLoose(0);
    // the numbers and the lines between the places: one drawing just before the cubes
    const c = this.page = document.createElement('canvas'), U = this.unit = 48; c.width = w * U; c.height = h * U; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    this.sheet = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); this.sheet.position.z = NUM_DEEP / 2 + 0.03; this.write();
    const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'), f = g.createRadialGradient(64, 64, 4, 64, 64, 64); f.addColorStop(0, 'rgba(10,16,48,.42)'); f.addColorStop(1, 'rgba(10,16,48,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    this.shade = new T.Mesh(new T.PlaneGeometry(w * 1.15, 3), new T.MeshBasicMaterial({ map: new T.CanvasTexture(q), transparent: true, depthWrite: false })); this.shade.position.set(0, -h / 2 - 1.6, -NUM_DEEP); this.shade.renderOrder = -1;
    this.body = new T.Group(); this.body.add(this.solid, this.sheet); root.add(this.body, this.loose, this.shade); this.scene.add(root); this.w = 0; this.dirty = true;
  }
  place(k, up, turn = 0) {
    const [i, d] = this.list[k], { w, h } = this.pic, m = this.mat ||= new this.T.Matrix4(), q = this.rot ||= new this.T.Euler();
    m.makeRotationFromEuler(q.set(turn, 0, 0)); m.setPosition(i % w + 0.5 - w / 2, h / 2 - 0.5 - Math.floor(i / w), NUM_DEEP / 2 - 0.5 - d + up); this.solid.setMatrixAt(k, m); this.solid.instanceMatrix.needsUpdate = true;
  }
  showLoose(t) {
    const o = this.dummy ||= new this.T.Object3D();
    this.looseAt.forEach((c, i) => { o.position.set(c.x * (1 + 0.12 * Math.sin(t * Math.PI)), c.y + 1.4 * Math.sin(t * Math.PI * 2 + i), c.z); o.rotation.set(c.t + t * 5, c.t * 2 + t * 6, 0); o.scale.setScalar(c.s); o.updateMatrix(); this.loose.setMatrixAt(i, o.matrix); this.loose.setColorAt(i, this.left(c.n).length ? this.white : (this.tint ||= new this.T.Color()).set(CUBE_COLORS[this.pic.colors[c.n - 1]])); });
    this.loose.instanceMatrix.needsUpdate = this.loose.instanceColor.needsUpdate = true; this.dirty = true;
  }
  write() {
    const g = this.page.getContext('2d'), U = this.unit, { w, h, of, sections } = this.pic, open = k => k >= 0 && !sections[k].set, at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : of[y * w + x];
    g.clearRect(0, 0, w * U, h * U); g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#4d5d74'; g.beginPath();
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
      const a = at(x, y), b = at(x - 1, y), c = at(x, y - 1);
      if (a !== b && (open(a) || open(b))) { const e = x === 0 ? 3 : x === w ? -3 : 0; g.moveTo(x * U + e, y * U); g.lineTo(x * U + e, y * U + U); }
      if (a !== c && (open(a) || open(c))) { const e = y === 0 ? 3 : y === h ? -3 : 0; g.moveTo(x * U, y * U + e); g.lineTo(x * U + U, y * U + e); }
    }
    g.stroke(); g.fillStyle = '#22223b'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const s of sections) if (!s.set) for (const p of s.spots) { const size = U * Math.min(2.1, p.d * 0.9); g.font = `600 ${size}px Fredoka, Arial, sans-serif`; g.fillText(s.n, p.x * U, p.y * U + size * 0.35); }
    this.sheet.material.map.needsUpdate = true; this.dirty = true;
  }

  /* ---------- the colors at the side ---------- */
  showBar() {
    this.el.bar.innerHTML = [...this.pic.colors].map((c, i) => { const v = CUBE_COLORS[c], dark = 'YLSHPWO'.includes(c); return `<button data-n="${i + 1}" style="--c:${v};--t:${dark ? '#22223b' : '#fff'}" aria-label="Color ${i + 1}"><b>${i + 1}</b></button>`; }).join('');
    this.el.bar.style.setProperty('--n', this.pic.colors.length); this.showChosen();
  }
  showChosen() { for (const b of this.el.bar.children) { const n = +b.dataset.n; b.setAttribute('aria-pressed', n === this.chosen); b.classList.toggle('done', !this.left(n).length); } }
  choose(n, quiet) {
    if (!this.pic || !this.left(n).length) return;
    this.chosen = n; this.showChosen(); if (!quiet) this.on.say(numberWord(n));
  }
  /* The color the child needs blinks. */
  call(n) { const b = this.el.bar.children[n - 1]; for (const o of this.el.bar.children) o.classList.remove('call'); void b.offsetWidth; b.classList.add('call'); }

  /* ---------- touching the picture ---------- */
  down(e) {
    if (!this.pic || this.busy || !this.root || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault(); const now = performance.now();
    if (e.pointerType === 'pen') this.pen = now; else if (e.pointerType === 'touch' && now - (this.pen || -1e4) < 900) return;      // a resting palm
    const p = this.under(e.clientX, e.clientY), s = p && this.sectionAt(p.x, p.y); if (!s || s.set) return;
    if (s.n === this.chosen) this.fill(s, p); else { Sound.bump(); this.call(s.n); this.on.say(numberWord(s.n)); }
  }
  /* The point of the picture under the finger, in cells. */
  under(x, y) {
    const T = this.T, b = this.el.canvas.getBoundingClientRect(), ray = this.ray ||= new T.Raycaster(); this.pose(); this.root.updateMatrixWorld(true);
    ray.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.camera);
    const a = this.body.worldToLocal(ray.ray.origin.clone()), d = this.body.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction)).sub(a), k = (NUM_DEEP / 2 - a.z) / d.z;
    return { x: a.x + d.x * k + this.pic.w / 2, y: this.pic.h / 2 - a.y - d.y * k };
  }
  /* The place there. A finger is wide: small places of the chosen color are also found close beside them. */
  sectionAt(x, y) {
    const { w, h, of, sections } = this.pic, near = s => Math.min(...s.cells.map(i => Math.hypot(Math.max(0, Math.abs(i % w + 0.5 - x) - 0.5), Math.max(0, Math.abs(Math.floor(i / w) + 0.5 - y) - 0.5))));
    const here = x >= 0 && y >= 0 && x < w && y < h ? sections[of[Math.floor(y) * w + Math.floor(x)]] : null; if (here && !here.set && here.n === this.chosen) return here;
    const small = sections.filter(s => !s.set && s.n === this.chosen && s.cells.length < 5).map(s => [near(s), s]).filter(q => q[0] < 0.7).sort((a, b) => a[0] - b[0])[0]; if (small) return small[1];
    return here || sections.map(s => [near(s), s]).filter(q => q[0] < 1).sort((a, b) => a[0] - b[0])[0]?.[1];
  }
  /* The cubes of a place turn over into their color, one after the other, beginning under the finger. */
  fill(s, p) {
    const { w } = this.pic; s.set = true; this.write(); Sound.drop(); const wave = s.cells.map(i => ({ i, at: Math.hypot(i % w + 0.5 - p.x, Math.floor(i / w) + 0.5 - p.y) * 0.035, on: false })), long = Math.max(...wave.map(c => c.at)) + 0.42;
    this.tween(long, k => {
      for (const c of wave) {
        const q = Math.max(0, Math.min(1, (k * long - c.at) / 0.42)); if (c.over || (q <= 0 && !c.on)) continue;
        if (q >= 0.4 && !c.on) { c.on = true; for (const j of this.at[c.i]) this.solid.setColorAt(j, this.tones[s.k]); this.solid.instanceColor.needsUpdate = true; }
        this.at[c.i].forEach((j, d) => this.place(j, 1.1 * Math.sin(Math.PI * q), d ? 0 : -Math.PI * q)); if (q >= 1) { c.over = true; this.at[c.i].forEach(j => this.place(j, 0)); }
      }
    }, () => { for (const c of wave) for (const j of this.at[c.i]) { this.place(j, 0); this.solid.setColorAt(j, this.tones[s.k]); } this.solid.instanceColor.needsUpdate = true; });
    if (!this.left(s.n).length) { if (this.chosen === s.n) this.chosen = 0; this.showLoose(0); Sound.snap(); }
    this.showChosen(); this.save();
    if (this.pic.sections.every(q => q.set)) { this.busy = true; this.tween(long + 0.35, () => {}, () => this.finish()); }
  }
  /* All done: the picture jumps and turns once around, the loose cubes dance. */
  finish() {
    this.on.say(this.pic.name);
    this.tween(2.3, k => { const e = k * k * (3 - 2 * k); this.home = 2 * Math.PI * e; this.jump = 1.1 * Math.abs(Math.sin(2 * Math.PI * k)) * (1 - k * 0.4); this.showLoose(k); }, () => {
      this.home = this.jump = 0; this.showLoose(0); this.draw(); const image = this.photo(); this.on.win(image); this.busy = false;
    });
  }
  /* The finished picture on its background, for the dialog. */
  photo() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), v = this.el.canvas, k = Math.max(800 / v.width, 600 / v.height); c.width = 800; c.height = 600;
    const f = g.createRadialGradient(400, 300, 20, 400, 300, 480), fit = Math.min(800 / v.width, 600 / v.height); f.addColorStop(0, this.pic.bg[0]); f.addColorStop(1, this.pic.bg[1]); g.fillStyle = f; g.fillRect(0, 0, 800, 600);
    const s = (k + fit) / 2 > fit * 1.15 ? fit : (k + fit) / 2; g.drawImage(v, 400 - v.width * s / 2, 300 - v.height * s / 2, v.width * s, v.height * s); return c.toDataURL('image/jpeg', 0.9);
  }

  /* Help (the owner's wish): the topmost color that is still needed grows, a drop of it flies to a place with this number and colors it. */
  help() {
    if (!this.pic || this.busy) return;
    const n = [...this.pic.colors].findIndex((_, i) => this.left(i + 1).length) + 1; if (!n) return;
    const s = this.left(n).sort((a, b) => b.cells.length - a.cells.length)[0], p = s.spots[0], token = this.token; this.busy = true; this.choose(n); this.call(n);
    const b = this.el.bar.children[n - 1], drop = document.createElement('i'), to = this.onScreen(p.x, p.y), r = this.el.root.getBoundingClientRect(); drop.style.setProperty('--c', s.color); drop.style.setProperty('--t', b.style.getPropertyValue('--t')); drop.textContent = n;
    this.tween(0.9, () => {}, () => {
      const a = b.getBoundingClientRect(), x0 = a.left + a.width / 2 - r.left, y0 = a.top + a.height / 2 - r.top, x1 = to.x - r.left, y1 = to.y - r.top; this.el.layer.append(drop);
      this.tween(1, k => { const e = k * k * (3 - 2 * k); drop.style.transform = `translate(${x0 + (x1 - x0) * e}px,${y0 + (y1 - y0) * e - 70 * Math.sin(Math.PI * e)}px) translate(-50%,-50%)`; }, () => { drop.remove(); if (token !== this.token) return; this.busy = false; this.fill(s, p); });
    });
  }
  onScreen(x, y) { this.pose(); this.root.updateMatrixWorld(true); const v = this.body.localToWorld(new this.T.Vector3(x - this.pic.w / 2, this.pic.h / 2 - y, NUM_DEEP / 2)).project(this.camera), b = this.el.canvas.getBoundingClientRect(); return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height }; }

  /* ---------- each picture on the screen ---------- */
  pose() { this.body.rotation.set(NUM_TILT.x, NUM_TILT.y + (this.home || 0), NUM_TILT.z); this.body.position.y = this.jump || 0; }
  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t)); const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; if (!this.root || this.lost) return;
    for (const t of [...this.tweens]) { if (!this.tweens.has(t)) continue; t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at); if (t.at >= 1) { this.tweens.delete(t); t.end?.(); } this.dirty = true; if (!this.root) return; }
    const w = this.el.desk.clientWidth, h = this.el.desk.clientHeight; if (w < 10 || h < 10) return;
    if (w !== this.w || h !== this.h) this.size(w, h);
    if (this.fresh > 0) { this.fresh--; this.dirty = true; }
    if (this.dirty || now - (this.drawn || 0) > 1000) { this.dirty = false; this.drawn = now; this.draw(); }      // once a second in any case: the owner's iPad sometimes did not show a single picture
  }
  draw() { this.pose(); this.renderer.render(this.scene, this.camera); }
  size(w, h) {
    this.w = w; this.h = h; const r = this.renderer, c = this.camera; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h, false); c.aspect = w / h;
    const half = Math.tan(c.fov * Math.PI / 360), need = Math.max((this.pic.h + 3) / 2 / half, (this.pic.w + 2.4) / 2 / half / c.aspect); c.position.set(0, 0, need + 1); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); this.dirty = true;
  }
}
