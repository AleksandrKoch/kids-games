/* The building game: put a car together in the garage, paint it, drive it.
   three.js (lib/) is loaded only when the game is opened.
   One transparent canvas lies over the whole screen: the garage is drawn inside the desk, the
   part in the hand is drawn over everything, so it can travel from the shelf to the car. */

/* light: the free place glows. ready: the shelf shows which parts can go on now.
   Parts never go on in the wrong order, on any level. */
const BUILD_LEVELS = [
  { name: 'With light', light: true, ready: true },
  { name: 'No light', light: false, ready: true },
  { name: 'What comes first?', light: false, ready: false },
];

const VIEW = { rest: [42, 20, 7.8], paint: [48, 16, 7.4], drive: [118, 16, 9.4] };
const ON_SHELF = 12;                // so many kinds of parts lie on the shelf; the next ones come as they go
const SLIDE_IN = 0.42;                // a part waits this far outside its place, then slides in
const LIFT = 0.42;               // the car is up on the lift while it is being built
const RAD = Math.PI / 180;
const ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

class Builder {
  /* el: { root, desk, shelf, canvas, hand, wait }; on: { save(state), said(name), built(), phase(name) } */
  constructor(el, on) {
    this.el = el; this.on = on;
    this.phase = null; this.finger = null; this.held = null; this.tweens = new Set();
    el.shelf.addEventListener('pointerdown', e => this.shelfDown(e));
    el.desk.addEventListener('pointerdown', e => this.deskDown(e));
    el.desk.addEventListener('wheel', e => { if (this.model?.flat && this.phase) { e.preventDefault(); this.near(this.goal.r * (1 + Math.sign(e.deltaY) * 0.12)); } }, { passive: false });
    addEventListener('pointermove', e => this.move(e));
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => this.up(e));
    addEventListener('blur', () => { if (this.gas) this.pedal(false); this.horn(false); });
    new ResizeObserver(() => this.resize()).observe(el.root);
    document.addEventListener('visibilitychange', () => this.fresh());
    for (const t of ['pageshow', 'focus']) addEventListener(t, () => this.fresh());
    // iPadOS may take the graphics memory of a page in the background: build everything again
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; if (this.isOpen) this.rebuild(); });
  }

  /* ---------- opening ---------- */

  async open(state, id) {
    const turn = this.turn = (this.turn || 0) + 1;
    this.isOpen = true;
    this.el.wait.hidden = false;
    if (id !== this.id) { this.phase = null; this.el.shelf.innerHTML = ''; this.el.canvas.style.visibility = 'hidden'; }
    this.T ||= await import('./lib/three.module.js');
    await new Promise(r => setTimeout(r, 30));          // lets the waiting sign appear
    if (turn !== this.turn) return false;
    if (!this.renderer) this.make();
    this.use(id);
    this.load(state);
    this.el.wait.hidden = true; this.el.canvas.style.visibility = '';
    this.last = 0; this.fresh();
    this.loop ||= requestAnimationFrame(t => this.tick(t));
    return true;
  }

  /* The iPad sometimes does not show a picture that was drawn only once: the apartment stayed blank until something moved. So after opening, resizing and coming back
     many pictures are drawn one after the other, and later one every second even if nothing changes (`tick`). */
  fresh() { this.again = 45; this.dirty = true; }

  close() {
    this.turn = (this.turn || 0) + 1;
    this.isOpen = false;
    this.letGo();
    this.car?.reset?.();
    this.pedal(false); this.motor(false); this.horn(false); this.music(false);      // the drive itself can no longer stop the motor
    cancelAnimationFrame(this.loop); this.loop = 0;
  }

  rebuild() {
    const s = this.state();
    this.renderer.dispose();
    this.tweens.clear(); this.held = null; this.finger = null;
    this.make(); this.use(this.id); this.load(s);
  }

  make() {
    const T = this.T, kit = this.kit = modelKit(T);
    const r = this.renderer = new T.WebGLRenderer({ canvas: this.el.canvas, antialias: true, alpha: true });
    r.autoClear = false;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
    r.setClearColor(0, 0);

    // a white studio with bright windows: what the paint and the chrome reflect
    const studio = new T.Scene(), glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
    studio.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), glow('#9fb4c8', 0.75)));
    for (const [w, h, x, y, z, k] of [[14, 6, 0, 14, 0, 5], [5, 9, 13, 6, 6, 3], [5, 9, -13, 6, -6, 2.5], [9, 3, 0, 5, 15, 2.2], [9, 3, 0, 5, -15, 2.2]]) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), glow('#fff', k));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
    }
    const ground = new T.Mesh(new T.CircleGeometry(19, 24), glow('#6d6a66', 0.6));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -3; studio.add(ground);
    const pm = new T.PMREMGenerator(r), env = pm.fromScene(studio, 0.03).texture;
    pm.dispose();

    const lit = () => {
      const s = new T.Scene(), sun = new T.DirectionalLight('#fff4e2', 2.1);
      s.environment = env; s.environmentIntensity = 0.62;
      sun.position.set(4, 9, 5.5);
      const soft = new T.HemisphereLight('#fff', '#b9c4d0', 0.9);
      s.add(sun, sun.target, soft); s.userData = { sun, soft };
      return s;
    };
    this.scene = lit(); this.top = lit();
    const sun = this.scene.userData.sun;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 20 });

    this.camera = new T.PerspectiveCamera(35, 1, 0.3, 120);
    this.cam = { az: 42, el: 20, r: 7.8, x: 0, y: 0.75, z: 0 }; this.goal = { ...this.cam };

    this.glowMat = new T.MeshBasicMaterial({ color: '#ffc400', transparent: true, opacity: 0.5, depthTest: false, depthWrite: false });
    this.places = { car: { garage: makeGarage(T, kit), road: makeRoad(T, kit) } };
    this.scene.add(this.places.car.garage.root, this.places.car.road.root);
    this.ray = new T.Raycaster();
    this.made = {}; this.yard = null; this.yards = {};
  }

  /* Takes the car or the truck into the garage; each is made once. */
  use(id) {
    this.chassis?.removeFromParent();
    this.id = id; this.model = BUILD_MODELS[id];
    const fly = !!this.model.fly;
    if (fly && !this.places.plane) { const p = this.places.plane = { garage: makeGarage(this.T, this.kit, true), road: makeAirport(this.T, this.kit) }; this.scene.add(p.garage.root, p.road.root); }
    for (const p of Object.values(this.places)) p.garage.root.visible = p.road.root.visible = false;
    Object.assign(this, this.places[fly ? 'plane' : 'car']);
    let m = this.made[id];
    if (!m) {
      m = this.made[id] = { car: id === 'house' ? makeHouse(this.T, this.kit) : id === 'apartment' ? makeApartment(this.T, this.kit) : makeCar(this.T, this.kit, id), chassis: new this.T.Group() };
      m.chassis.add(m.car.body);
      for (const s of m.car.slots) {
        s.ghost = s.root.clone();
        s.ghost.traverse(o => { if (o.isMesh) { o.material = this.glowMat; o.renderOrder = 5; o.castShadow = o.receiveShadow = false; } });
      }
      if (m.car.extra) m.chassis.add(...m.car.extra);
      if (fly) m.flight = new Flight(this.road, m.car, m.chassis);
      if (m.car.tilt) { m.rocks = makeRocks(this.T, this.kit); m.chassis.add(m.rocks.root); }
    }
    Object.assign(this, { car: m.car, chassis: m.chassis, rocks: m.rocks || null, flight: m.flight || null });
    const yard = !!this.model.yard, sun = this.scene.userData.sun, b = yard ? 13 : fly ? 6.5 : 5;
    if (this.yard) this.yard.root.visible = false;
    if (yard) {
      if (!this.yards[id]) { const y = this.yards[id] = makeRoad(this.T, this.kit, this.model.flat ? 36 : true); if (this.model.flat) { y.root.position.set(11.6, 0, 0); y.root.rotation.y = Math.PI / 2; } this.scene.add(y.root); }      // the street of the apartment runs along its windows
      this.yard = this.yards[id];
    }
    if (!yard) m.beams ||= this.makeBeams();
    sun.position.set(4, 9, 5.5).multiplyScalar(yard ? 2.4 : fly ? 1.4 : 1); sun.shadow.normalBias = yard ? 0.05 : 0.025;
    Object.assign(sun.shadow.camera, { left: -b, right: b, top: b, bottom: -b, far: yard ? 50 : fly ? 45 : 20 });
    sun.shadow.camera.updateProjectionMatrix();
    this.lift = this.model.lift ?? LIFT; this.slide = this.model.slide ?? SLIDE_IN;
    m.thumbs ||= this.takeThumbs();
    this.beams = m.beams || null; this.thumbs = m.thumbs;
    this.scene.add(this.chassis);
  }

  makeBeams() {
    const T = this.T, g = new T.Group(), spot = new T.SpotLight('#ffeeb8', 90, 16, 0.5, 0.7, 1.4);
    spot.position.set(1.9, 0.75, 0); spot.target.position.set(9, 0, 0);
    g.add(spot, spot.target);
    const m = new T.MeshBasicMaterial({ color: '#ffeeb0', transparent: true, opacity: 0.13, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    for (const s of [1, -1]) {
      const c = new T.Mesh(new T.ConeGeometry(0.75, 4.2, 28, 1, true).translate(0, -2.1, 0).rotateZ(Math.PI / 2 - 0.08), m);
      c.position.set(2.0, 0.67, s * (this.model.beam[2] || 0.55)); g.add(c);
    }
    g.visible = false;
    g.position.set(this.model.beam[0], this.model.beam[1], 0);
    this.chassis.add(g);
    return g;
  }

  /* Pictures of the parts for the shelf, taken with the same renderer. */
  takeThumbs(parts = this.model.parts) {
    const T = this.T, r = this.renderer, size = 256, out = {}, cam = new T.PerspectiveCamera(20, 1, 0.1, 50);
    r.setPixelRatio(1); r.setSize(size, size, false); r.setScissorTest(false); r.setViewport(0, 0, size, size);
    for (const part of parts) {
      if (part.fixed) continue;
      const s = this.car.slots.filter(x => x.part === part)[part.pic || 0], [az, el] = part.thumb.map(a => a * RAD);
      const ball = new T.Box3().setFromObject(s.root).getBoundingSphere(new T.Sphere());
      this.top.add(s.root);
      cam.position.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(ball.radius * 5.6).add(ball.center);
      cam.lookAt(ball.center);
      r.setClearColor(0, 0); r.clear(); r.render(this.top, cam);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(this.el.canvas, 0, 0);
      out[part.id] = c.toDataURL();
      this.top.remove(s.root);
    }
    return out;
  }

  resize() {
    if (!this.renderer || !this.isOpen) return;
    const a = this.el.root.getBoundingClientRect(), d = this.el.desk.getBoundingClientRect();
    if (!a.width || !d.width) return;
    this.box = { x: d.left - a.left, y: d.top - a.top, w: d.width, h: d.height, W: a.width, H: a.height };
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.renderer.setSize(a.width, a.height, false);
    this.camera.aspect = d.width / d.height;
    // the picture fits the desk, but reaches beyond it over the whole canvas
    this.camera.setViewOffset(d.width, d.height, -this.box.x, -this.box.y, a.width, a.height);
    this.fresh();
  }

  /* ---------- state ---------- */

  state() {
    return { level: this.level, phase: this.phase, color: this.color, plate: this.plate, on: this.car.slots.filter(s => s.on && !s.part.fixed).map(s => s.id) };
  }
  save() { this.on.save(this.state()); }

  load(state) {
    this.stopAll();
    this.level = state?.level ?? 0;
    this.color = state?.color || null;
    this.fails = 0;
    this.plate = state?.plate || randomPlate();
    this.car.setPlate(this.plate);
    this.car.mat.paint.color.set((!this.model.walk && this.color) || this.model.base || '#dfe5ec');
    this.car.mat.paint.metalness = 0;
    for (const s of this.car.slots) {
      s.on = !!s.part.fixed || !!state?.on?.includes(s.id);      // fixed: there from the start
      s.root.removeFromParent(); s.root.scale.setScalar(1); s.root.position.copy(s.pos); s.root.rotation.set(0, 0, 0);
      s.pivot.rotation.set(0, 0, 0); s.opened = false; s.act?.(0);
      if (s.on) this.chassis.add(s.root);
    }
    for (const s of this.car.auto?.slots || []) { s.pivot.rotation.set(0, 0, 0); s.opened = false; }
    this.lid = false; this.car.reset?.();
    if (this.part('plate')) Object.assign(this.thumbs, this.takeThumbs([this.part('plate')]));      // the shelf shows this car's own number
    for (const s of this.car.slots) if (s.on) this.chassis.add(s.root);
    const all = this.car.slots.every(s => s.on);
    this.setPhase(all ? 'paint' : 'build', true);      // also when the game was closed right after the last part
    this.resize();
    Object.assign(this.cam, this.goal);
    this.idle = 0;
    if (state && !state.plate) this.save();
  }

  start(level) { this.load({ level, on: [], color: null }); this.save(); }

  stopAll() {
    this.letGo();
    this.tweens.clear(); this.pedal(false); this.motor(false); this.horn(false); this.music(false);
    this.el.root.style.setProperty('--veil', 0);
    this.night = false; this.busy = false; this.speed = 0; this.nightK = 0;
  }

  setPhase(p, quick) {
    this.phase = p;
    const drive = p === 'drive';
    const yard = !!this.model.yard;
    if (this.yard) this.yard.root.visible = yard;
    this.garage.root.visible = !drive && !yard; this.road.root.visible = drive;
    this.camera.far = drive && this.flight ? 420 : 120; this.camera.updateProjectionMatrix();
    this.flight?.reset(drive ? 5 : 0);
    this.chassis.position.set(0, p === 'build' ? this.lift : 0, 0); this.chassis.rotation.set(0, 0, 0);
    this.garage.lift.position.y = this.model.pad + (p === 'build' ? this.lift : 0);
    this.bedDown();
    this.garage.door.position.y = 0;
    const views = this.model.views || VIEW;
    this.look(this.far(p === 'build' ? views.rest : views[p]));
    if (!drive) this.setNight(false, true);
    this.fillShelf();
    this.el.root.dataset.phase = p; this.el.root.dataset.model = this.id;
    this.el.root.classList.remove('open');
    this.on.phase(p);
    this.dirty = true;
    if (!quick) this.save();
  }

  left(part) { return this.car.slots.filter(s => s.part === part && !s.on); }
  part(id) { return this.model.parts.find(p => p.id === id); }
  missing(part) { return part.needs.map(id => this.part(id)).filter(p => this.left(p).length); }
  tile(part) { return this.el.shelf.querySelector(`[data-part="${part.id}"]`); }

  fillShelf() {
    if (this.phase !== 'build') return;
    const ready = BUILD_LEVELS[this.level].ready;
    this.el.shelf.innerHTML = this.model.parts.filter(p => this.left(p).length).slice(0, ON_SHELF).map(p => {
      const n = this.left(p).length;
      return `<div class="part${ready && this.missing(p).length ? ' notyet' : ''}" data-part="${p.id}" role="img" aria-label="${p.name}">` +
        `<img src="${this.thumbs[p.id]}" alt="" draggable="false">${n > 1 && !p.whole ? `<span>${'<i></i>'.repeat(n)}</span>` : ''}</div>`;
    }).join('');
  }

  /* ---------- camera ---------- */

  look([az, el, r, at]) {
    const g = this.goal;
    g.az = this.cam.az + ((az - this.cam.az + 540) % 360 + 360) % 360 - 180;      // the short way round
    g.el = el; g.r = r;
    [g.x, g.y, g.z] = at || [0, this.model.eye + (this.phase === 'build' ? this.lift : 0), 0];
    this.dirty = true;
  }

  far([az, el, r, at]) { return [az, el, r * this.model.zoom, at]; }

  placeCamera() {
    this.arrows();
    const c = this.cam, r = c.r * Math.max(1, 1.22 / this.camera.aspect), az = c.az * RAD, el = c.el * RAD;
    this.camera.position.set(c.x + r * Math.cos(el) * Math.cos(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.sin(az));
    this.camera.lookAt(c.x, c.y, c.z);
    // from behind a wall (a long bus, or the iPad upright) nothing of that wall stands in the way
    for (const [w, x, z] of this.garage.walls) w.visible = this.camera.position.x * x + this.camera.position.z * z < this.garage.size;
    this.car.face?.(this.camera.position, c);
    this.camera.updateMatrixWorld();
  }

  /* World point -> screen point inside the canvas, and back onto the plane facing the camera through `through`. */
  toScreen(v) {
    const p = v.clone().project(this.camera);
    return { x: (p.x + 1) / 2 * this.box.W, y: (1 - p.y) / 2 * this.box.H };
  }
  toWorld(x, y, through) {
    const T = this.T, ndc = new T.Vector2(x / this.box.W * 2 - 1, 1 - y / this.box.H * 2);
    this.ray.setFromCamera(ndc, this.camera);
    const n = this.camera.getWorldDirection(new T.Vector3()), k = through.clone().sub(this.ray.ray.origin).dot(n) / this.ray.ray.direction.dot(n);
    return this.ray.ray.origin.clone().addScaledVector(this.ray.ray.direction, k);
  }
  world(slot) { return slot.pos.clone().add(this.chassis.position); }
  outside(slot) { return this.world(slot).addScaledVector(slot.n, this.slide); }

  seen(slot) {
    // on the big plot the camera must also be near this place, not only turned to it
    const at = slot.view[3], g = this.goal;
    if (at && (Math.abs(g.r - slot.view[2]) > 2.5 || Math.hypot(g.x - at[0], g.z - at[2]) > 4)) return false;
    if (this.model.flat && Math.abs(((slot.view[0] - g.az + 540) % 360 + 360) % 360 - 180) > 75) return false;      // not from behind
    const az = this.goal.az * RAD, el = this.goal.el * RAD, b = this.box;
    const facing = slot.n.x * Math.cos(el) * Math.cos(az) + slot.n.y * Math.sin(el) + slot.n.z * Math.cos(el) * Math.sin(az);
    if (facing < (at ? 0.3 : 0.5)) return false;
    const p = this.toScreen(this.world(slot));
    return p.x > b.x + b.w * 0.1 && p.x < b.x + b.w * 0.9 && p.y > b.y + b.h * 0.1 && p.y < b.y + b.h * 0.9;
  }

  /* ---------- hands ---------- */

  point(e) { const a = this.el.root.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top }; }

  shelfDown(e) {
    this.idle = 0;
    if (this.phase !== 'build' || e.button) return;
    if (this.held?.auto) this.letGo();
    if (this.finger !== null || this.busy) return;
    const tile = e.target.closest('.part');
    if (!tile) return;
    e.preventDefault();
    const part = this.part(tile.dataset.part);
    if (BUILD_LEVELS[this.level].ready && this.missing(part).length) { this.refuse(part); return; }
    this.finger = e.pointerId;
    const lift = e.pointerType === 'touch' ? 46 : 0;      // a finger would hide the part
    this.take(part, this.point(e), lift);
  }

  take(part, p, lift, auto = false) {
    const free = this.left(part);
    if (!free.some(s => this.seen(s))) {
      const d = s => Math.abs(((s.view[0] - this.cam.az + 540) % 360 + 360) % 360 - 180);
      this.look(free.slice().sort((a, b) => d(a) - d(b))[0].view);
    }
    this.held = { part, x: p.x, y: p.y, lift, auto, slot: null, from: p, moved: false };
    this.tile(part)?.classList.add('taken');
    if (BUILD_LEVELS[this.level].light || auto) for (const s of free) if (!this.missing(part).length) this.chassis.add(s.ghost);
    if (!auto) Sound.pick();
    this.dirty = true;
  }

  /* The free place nearest to the part in the hand, among those on the side we look at. */
  aim() {
    const h = this.held, free = this.left(h.part), view = free.filter(s => this.seen(s));
    let best = null, dist = 1e9;
    for (const s of view.length ? view : free) {
      const q = this.toScreen(this.world(s)), d = Math.min(Math.hypot(q.x - h.x, q.y - h.y), Math.hypot(q.x - h.x, q.y - h.y + h.lift));
      if (d < dist) { dist = d; best = s; }
    }
    return { slot: best, dist };
  }
  reach(slot) {      // how near is near enough, in pixels: about half of the part, never less than a fingertip
    const c = this.world(slot), size = new this.T.Box3().setFromObject(slot.ghost, false).getSize(new this.T.Vector3()).length() || 0.5;
    const px = this.box.h / (2 * Math.tan(17.5 * RAD) * c.distanceTo(this.camera.position));
    return Math.max(64, Math.min(150, size * px * 0.36));
  }

  /* Every frame: the part follows the hand, and near its place it is drawn to it. */
  carry() {
    const h = this.held;
    if (!h) return;
    const { slot, dist } = this.aim();
    if (slot !== h.slot) {
      h.slot?.root.removeFromParent();
      h.slot = slot;
      slot.root.scale.setScalar(1);
      this.top.add(slot.root);
    }
    const at = this.outside(slot), pos = this.toWorld(h.x, h.y - h.lift, at), near = this.reach(slot);
    h.near = dist < near;
    if (h.near && !this.missing(h.part).length && (BUILD_LEVELS[this.level].light || h.auto)) pos.lerp(at, 0.75 * (1 - dist / near));
    slot.root.position.copy(pos);
  }

  /* Two fingers on the desk (or the mouse wheel) bring the apartment nearer or farther. */
  spread(p) { const k = this.pinch; k.a = p; this.near(k.r * k.d / Math.max(30, Math.hypot(k.a.x - k.b.x, k.a.y - k.b.y))); }
  near(r) { this.goal.r = Math.max(2.2, Math.min(38, r)); this.dirty = true; }

  move(e) {
    if (this.pinch && e.pointerId === this.pinch.id) { this.pinch.b = this.point(e); this.spread(this.pinch.a); return; }
    if (e.pointerId !== this.finger) return;
    const p = this.point(e);
    this.idle = 0;
    if (this.pinch) { this.spread(p); return; }
    if (this.held) { Object.assign(this.held, p); this.dirty = true; return; }
    if (!this.orbit) return;
    const o = this.orbit, dx = p.x - o.x, dy = p.y - o.y;
    if (!o.moved && Math.hypot(p.x - o.x0, p.y - o.y0) < 9) return;
    o.moved = true; o.x = p.x; o.y = p.y;
    this.goal.az += dx * 0.38; this.goal.el = Math.max(4, Math.min(this.model.steep || 62, this.goal.el + dy * 0.25));
    this.cam.az += dx * 0.3;
    this.dirty = true;
  }

  up(e) {
    if (this.pinch && (e.pointerId === this.pinch.id || e.pointerId === this.finger)) { this.pinch = null; this.finger = null; this.orbit = null; return; }
    if (e.pointerId !== this.finger) return;
    this.finger = null;
    if (this.onWheel) { this.onWheel = false; this.horn(false); return; }
    if (this.held) { if (e.type === 'pointerup') Object.assign(this.held, this.point(e)); this.drop(); return; }
    const o = this.orbit;
    this.orbit = null;
    if (o && !o.moved && e.type === 'pointerup') this.tap(o);
  }

  drop() {
    const h = this.held;
    this.carry();
    const wrong = this.missing(h.part).length > 0;
    if (h.near && !wrong) { this.put(h.slot); return; }
    if (h.near) {
      this.fails++;
      Sound.bump();
      this.shake();
      if (this.fails > 1) this.nudge(this.missing(h.part));
    }
    this.putBack();
  }

  /* On the car: the part slides in, clicks, and a ring of sparks says yes. */
  put(slot) {
    const from = slot.root.position.clone(), auto = this.held.auto;
    this.endHold();
    this.fails = 0;
    slot.on = true;
    const rest = slot.part.whole ? this.left(slot.part).sort((a, b) => a.pos.distanceTo(slot.pos) - b.pos.distanceTo(slot.pos)) : [];
    for (const s of rest) s.on = true;
    this.fillShelf();
    const last = this.car.slots.every(s => s.on);
    if (last) this.busy = true;
    // first in front of its place, still over everything, then straight in: never through the body
    const wait = this.outside(slot);
    const same = slot.part.whole === 'together' ? rest.splice(0) : [];      // these go in side by side with it
    const slide = () => this.tween(same.length ? 0.4 : 0.24, t => { for (const s of [slot, ...same]) s.root.position.copy(s.pos).addScaledVector(s.n, this.slide * (1 - ease(t))); }, () => {
      Sound.snap();
      if (!auto) this.on.said(slot.part.name);
      for (const s of [slot, ...same]) this.sparks(this.world(s));
      this.tween(0.24, t => slot.root.scale.setScalar(1 + 0.09 * Math.sin(Math.PI * t)), () => { slot.root.scale.setScalar(1); if (rest.length) this.follow(rest, last); else if (last) this.finish(); });
    });
    this.tween(0.05 + 0.2 * Math.min(1, from.distanceTo(wait)), t => slot.root.position.lerpVectors(from, wait, ease(t)), () => { this.chassis.add(slot.root, ...same.map(s => { s.root.scale.setScalar(1); return s.root; })); slide(); });
    this.save();
  }

  /* The other pieces of the lawn, the fence or the driveway come one after another, the nearest first. */
  follow(list, last) {
    const gap = 0.14, sec = 0.3;
    if (!this.held) this.look(this.far(this.model.views.rest));
    list.forEach((s, i) => {
      const from = s.pos.clone().addScaledVector(s.n, this.slide), all = i * gap + sec;
      this.tween(all, t => {
        const k = (t * all - i * gap) / sec;
        if (k <= 0) return;
        if (!s.root.parent) { this.chassis.add(s.root); Sound.pick(); }
        s.root.position.lerpVectors(from, s.pos, ease(Math.min(1, k)));
      }, () => { if (i === list.length - 1) { Sound.snap(); if (last) this.finish(); } });
    });
  }

  /* Back to the shelf, softly. */
  putBack() {
    const { slot, part } = this.held, tile = this.tile(part), r = tile.getBoundingClientRect(), a = this.el.root.getBoundingClientRect();
    const root = slot.root, from = this.toScreen(root.position), to = { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 };
    this.held = null; this.busy = true;
    this.hideGhosts();
    this.tween(0.32, t => {
      const k = ease(t);
      root.position.copy(this.toWorld(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, this.world(slot)));
      root.scale.setScalar(1 - 0.6 * k);
    }, () => { root.removeFromParent(); root.scale.setScalar(1); this.busy = false; tile.classList.remove('taken'); });
  }

  hideGhosts() { for (const s of this.car.slots) s.ghost.removeFromParent(); this.dirty = true; }
  endHold() { this.held = null; this.el.hand.hidden = true; this.hideGhosts(); this.el.shelf.querySelectorAll('.taken').forEach(t => t.classList.remove('taken')); }
  letGo() {      // at once: the game is closed, or a finger interrupts the hint
    this.finger = null; this.orbit = null; this.pinch = null;
    if (this.onWheel) { this.onWheel = false; this.horn(false); }
    if (!this.held) return;
    if (this.held.tween) this.tweens.delete(this.held.tween);
    this.held.slot?.root.removeFromParent();
    this.endHold();
  }

  /* Not this one yet: it shakes its head, and what must come first hops. */
  refuse(part) {
    Sound.bump();
    this.hop(this.tile(part), 'no');
    this.nudge(this.missing(part));
  }
  nudge(parts) { for (const p of parts) this.hop(this.tile(p), 'hop'); }
  hop(tile, name) {
    if (!tile) return;
    tile.classList.remove('no', 'hop'); void tile.offsetWidth;
    tile.classList.add(name);
    tile.addEventListener('animationend', () => tile.classList.remove(name), { once: true });
  }
  shake() { this.tween(0.35, t => { this.chassis.rotation.x = 0.012 * Math.sin(t * Math.PI * 5) * (1 - t); }, () => { this.chassis.rotation.x = 0; }); }

  /* The help button, or a long rest: a hand shows one move, but leaves it to the child. */
  hint() {
    if (this.phase !== 'build' || this.held || this.busy || this.finger !== null) return;
    const part = this.model.parts.find(p => this.left(p).length && !this.missing(p).length);
    if (!part) return;
    this.idle = 0;
    const tile = this.tile(part);
    tile.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = tile.getBoundingClientRect(), a = this.el.root.getBoundingClientRect(), p = { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 };
    this.take(part, p, 0, true);
    const h = this.held, hand = this.el.hand;
    hand.hidden = false;
    h.tween = this.tween(3, t => {
      if (this.held !== h) return;
      const k = ease(Math.max(0, Math.min(1, (t - 0.18) / 0.5)));
      if (h.slot) { const q = this.toScreen(this.world(h.slot)); h.x = p.x + (q.x - p.x) * k; h.y = p.y + (q.y - p.y) * k; }
      hand.style.transform = `translate(${h.x}px, ${h.y}px)`;
      hand.style.opacity = Math.min(1, t * 10, (1 - t) * 8);
    }, () => { if (this.held === h) { this.letGo(); this.idle = 0; } });
  }

  /* ---------- the desk: turning the car, touching it ---------- */

  deskDown(e) {
    this.idle = 0;
    if (this.held?.auto) this.letGo();
    if (this.model?.flat && this.orbit && !this.pinch && e.pointerId !== this.finger) {
      const a = { x: this.orbit.x, y: this.orbit.y }, b = this.point(e);
      this.pinch = { id: e.pointerId, a, b, d: Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)), r: this.goal.r };
      return;
    }
    if (this.finger !== null || e.button || !this.phase) return;
    this.finger = e.pointerId;
    const p = this.point(e);
    if (this.touched(p)?.part.id === 'steer') { this.horn(true); this.onWheel = true; return; }      // honks as long as it is held
    this.orbit = { x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false };
  }

  /* The finished car: doors and hood open, headlights go on. */
  /* The part of the finished car under the finger; the front and back windows let it through. */
  touched(p) {
    if (this.phase === 'build' || this.busy) return null;
    this.toWorld(p.x, p.y, new this.T.Vector3());      // aims this.ray
    const hit = this.ray.intersectObject(this.chassis, true).find(h => h.object.isMesh && this.shown(h.object) && !/^glass[FR]/.test(h.object.userData.slot) && !this.beams?.getObjectById(h.object.id));
    this.sub = hit?.object.userData.sub;      // the part of the car that stands at the house
    return this.car.slots.find(s => s.id === hit?.object.userData.slot) || null;
  }
  shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  tap(p) {
    const slot = this.touched(p);
    if (!slot) return;
    if (this.model.flat) { this.car.tap(slot, this.sub, this); return; }
    if (this.model.yard) { this.tapHouse(slot, this.sub); return; }
    const id = slot.part.id;
    if (id === 'engine' && this.flight) { this.whirl(slot); return; }
    if (id === 'lamp' || id === 'nav') { this.setNight(!this.night); Sound.click(); return; }
    if (id === 'radio') { this.music(!this.playing); return; }
    const flap = slot.part.swings ? this.car.slots.find(s => s.id === slot.part.swings + slot.index) : slot;
    if (flap.part.id === 'bed') { this.tip(flap, !flap.opened); return; }
    if (flap.part.id === 'sign') { this.swing(flap, !flap.opened); return; }      // on the road too
    if (this.phase !== 'paint' || !['door', 'hood', 'trunk', 'rear'].includes(flap.part.id)) return;
    this.swing(flap, !flap.opened);
  }
  /* The fans of the airplane take a few turns. */
  whirl(slot) {
    if (this.phase !== 'paint' || slot.moving) return;
    slot.moving = true;
    Sound.rush(1.8);
    this.tween(2.2, t => this.car.spin(Math.PI * 14 * ease(t)), () => { slot.moving = false; });
  }
  /* The finished house: everything says its name; what can open, light up or run does it. */
  tapHouse(slot, sub) {
    this.on.said(slot.part.name);
    const auto = this.car.auto.slots, c = sub && auto.find(s => s.id === sub), flap = c?.part.swings ? auto.find(s => s.id === c.part.swings + c.index) : c;
    if (flap?.part.id === 'lamp') { this.setNight(!this.night); return; }
    if (flap && ['door', 'hood', 'trunk'].includes(flap.part.id)) { this.swing(flap, !flap.opened, auto); return; }
    if (slot.act && !slot.moving) {
      slot.moving = true;
      const once = slot.part.id === 'tree', open = slot.opened = !slot.opened && !once;
      if (open || once) Sound.pick(); else Sound.snap();
      this.tween(once ? 1 : 0.7, t => slot.act(once ? t : ease(open ? t : 1 - t)), () => { slot.moving = false; });
    } else if (!slot.act && !slot.moving && !slot.part.lid && slot.part.id !== 'wall') {
      slot.moving = true;
      this.tween(0.3, t => slot.root.scale.setScalar(1 + 0.05 * Math.sin(Math.PI * t)), () => { slot.moving = false; });
    }
  }
  /* The roof goes up and away, so the rooms can be seen, and comes back. */
  roof() {
    if (this.busy || this.phase !== 'paint') return;
    if (this.model.flat) { this.storeys(!this.lid); return; }
    const open = this.lid = !this.lid, list = this.car.slots.filter(s => s.part.lid);
    this.busy = true;
    this.el.root.classList.toggle('open', open);
    this.look(this.model.views[open ? 'open' : 'paint']);
    if (open) Sound.pick(); else for (const s of list) this.chassis.add(s.root);
    this.tween(1.1, t => { for (const s of list) s.root.position.y = s.pos.y + 11 * ease(open ? t : 1 - t); }, () => {
      this.busy = false;
      if (open) for (const s of list) s.root.removeFromParent(); else Sound.snap();
    });
  }

  /* The apartment: the floors above and the roof come down onto it, seen from the street, and go up again. */
  storeys(on) {
    const cap = this.car.cap;
    this.lid = on; this.busy = true; cap.visible = true;
    this.el.root.classList.toggle('open', on);
    this.look(this.model.views[on ? 'street' : 'paint']);
    if (!on) Sound.pick();
    this.tween(1.2, t => { cap.position.y = 13 * (1 - ease(on ? t : 1 - t)); }, () => { this.busy = false; cap.visible = on; this.dirty = true; if (on) Sound.snap(); });
  }
  /* The whole apartment again, after a look into a room. */
  whole() { if (this.busy || !this.model.flat) return; if (this.lid) this.storeys(false); else this.look(this.model.views[this.phase === 'build' ? 'rest' : 'paint']); }

  /* The room before the camera, null: the whole apartment is seen. */
  room() {
    const g = this.goal, gap = w => Math.hypot(w[2][3][0] - g.x, w[2][3][2] - g.z);
    return g.r < 14 && !this.lid ? this.model.walk.reduce((a, b) => gap(b) < gap(a) ? b : a) : null;
  }
  /* The buttons with the rooms, in the place of the colors. */
  visit(w) {
    if (this.busy || !this.model?.walk) return;
    if (this.lid) this.storeys(false); else Sound.click();
    this.look(w[2]); this.trail = null; this.on.said(w[0]);
  }
  /* The arrows at the edges: from room to room. Where an arrow leads: the nearest room on that side of the picture; the arrow back always leads to where we came from. */
  way(dir) {
    const g = this.goal, t = this.trail, az = g.az * RAD;
    if (t && dir === t.back && t.at === this.spot()) return t;
    const here = this.room(), [x, z] = here ? here[1] : [g.x, g.z];
    let best = null, least = Infinity;
    for (const w of this.model.walk) {
      const dx = w[1][0] - x, dz = w[1][1] - z, d = Math.hypot(dx, dz), right = dx * Math.sin(az) - dz * Math.cos(az), up = -dx * Math.cos(az) - dz * Math.sin(az);
      const c = { up, down: -up, right, left: -right }[dir] / d;
      const far = d * (2 - c) + (w[3] || 0);
      if (w !== here && d > 0.8 && c > 0.7 && far < least) { least = far; best = w; }
    }
    return best && { name: best[0], view: best[2] };
  }
  spot() { const g = this.goal; return [g.az, g.el, g.r, g.x, g.y, g.z].map(v => v.toFixed(2)).join(); }
  walk(dir) {
    if (this.busy || this.held || this.lid || !this.model?.walk) return;
    const to = this.way(dir), g = this.goal;
    if (!to) return;
    const room = g.r < 14 && this.model.walk.find(w => w[2][0] === ((g.az + 540) % 360 + 360) % 360 - 180 && w[2][3][0] === g.x && w[2][3][2] === g.z);
    const from = { name: room ? room[0] : '', view: [g.az, g.el, g.r, [g.x, g.y, g.z]], back: { up: 'down', down: 'up', left: 'right', right: 'left' }[dir] };
    Sound.click(); this.look(to.view); this.trail = { ...from, at: this.spot() };
    if (to.name) this.on.said(to.name);
  }
  /* Only the arrows that lead somewhere are seen; the button of the room we are in is yellow. */
  arrows() {
    const on = this.model.walk && !this.lid && !this.held && (this.phase === 'build' || this.phase === 'paint'), key = on ? this.spot() + this.id + (this.trail?.at || '') : '';
    if (key === this.arrowKey) return;
    this.arrowKey = key;
    const here = on && this.room(); [...this.el.rooms.children].forEach((b, i) => b.setAttribute('aria-pressed', !!here && this.model.walk[i] === here));
    for (const b of this.el.nav.children) b.hidden = !on || !this.way(b.dataset.way);
  }

  /* The dump bed: slowly up, with the hum of the pump, and down again. Turns around half way too. */
  tip(slot, open) {
    if (slot.opened === open) return;
    slot.opened = open;
    if (this.bedTween) this.tweens.delete(this.bedTween);
    const a = this.bed || 0, b = open ? BED_UP : 0, sec = 0.2 + 1.7 * Math.abs(b - a) / BED_UP;
    Sound.tone('triangle', open ? 110 : 190, open ? 190 : 110, 0, sec, 0.2);
    if (open && this.phase === 'paint') this.look([125, 15, 10.4]);
    this.bedTween = this.tween(sec, t => { this.bed = a + (b - a) * ease(t); this.car.tilt(this.bed); }, () => { this.bedTween = null; if (!open) Sound.bump(); });
  }
  bedDown() {
    if (!this.rocks) return;
    if (this.bedTween) this.tweens.delete(this.bedTween);
    this.bedTween = null; this.bed = 0;
    this.car.tilt(0); this.rocks.reset();
    this.rocks.root.visible = this.phase !== 'build';
    for (const s of this.car.slots) if (s.part.id === 'bed') s.opened = false;
  }

  swing(slot, open, slots = this.car.slots) {
    if (slot.part.id === 'bed') { this.tip(slot, open); return; }
    if (slot.opened === open) return;
    slot.opened = open;
    const id = slot.part.id, axis = id === 'hood' || id === 'trunk' ? 'z' : 'y', a = slot.pivot.rotation[axis], b = !open ? 0 : { hood: 0.95, trunk: -1, door: 1.05 * (slot.index ? -1 : 1), rear: -1.5, sign: -Math.PI / 2 }[id];
    const all = slots.filter(s => s === slot || (s.part.swings === id && s.index === slot.index));
    if (open) Sound.pick(); else Sound.snap();
    this.tween(0.5, t => { for (const s of all) s.pivot.rotation[axis] = a + (b - a) * ease(t); });
  }

  /* ---------- finished, paint, drive ---------- */

  finish() {
    this.on.built();
    if (this.model.yard) { this.look(this.model.views.paint); this.tween(1.1, () => {}, () => { this.busy = false; this.setPhase('paint'); }); return; }
    this.look(this.far([this.goal.az, 18, 7.8]));
    this.tween(1.1, t => { const y = this.lift * (1 - ease(t)); this.chassis.position.y = y; this.garage.lift.position.y = y + this.model.pad; }, () => { this.busy = false; this.setPhase('paint'); });
  }

  setColor(c) {
    const m = this.car.mat.paint, a = m.color.clone(), b = new this.T.Color(c);
    this.color = c;
    Sound.drop();
    this.tween(0.45, t => m.color.lerpColors(a, b, ease(t)));
    this.save();
  }

  drive() {      // out through the garage door
    if (this.busy || this.phase !== 'paint') return;
    this.busy = true;
    for (const s of this.car.slots) if (s.opened) this.swing(s, false);
    const [open, out] = this.flight ? [5, 13] : [3.3, 8.5];
    this.look(this.far(this.model.views?.out || [128, 16, 8.6]));
    Sound.pick();
    this.tween(1, t => { this.garage.door.position.y = open * ease(t); }, () => {
      this.motor(true);
      this.tween(1.5, t => { const x = out * t * t; this.chassis.position.x = x; this.roll(x); this.el.root.style.setProperty('--veil', Math.max(0, (t - 0.65) / 0.35)); }, () => {
        this.motor(false);
        this.busy = false; this.speed = 5;
        this.setPhase('drive');
        Object.assign(this.cam, this.goal);
        this.tween(0.5, t => this.el.root.style.setProperty('--veil', 1 - t));
      });
    });
  }
  home() {
    if (this.busy || this.phase !== 'drive') return;
    this.busy = true; this.pedal(false); this.motor(false); this.music(false);
    this.tween(0.4, t => this.el.root.style.setProperty('--veil', t), () => {
      this.busy = false; this.speed = 0; this.setPhase('paint'); Object.assign(this.cam, this.goal);
      this.tween(0.4, t => this.el.root.style.setProperty('--veil', 1 - t));
    });
  }

  roll(x) { if (this.car.roll) this.car.roll(x); else for (const s of this.car.slots) if (s.part.id === 'wheel') s.pivot.rotation.z = -x / this.car.radius; }

  pedal(on) {
    this.gas = on;
    if (on) this.motor(true);
    this.idle = 0; this.dirty = true;
  }

  setNight(on, quick) {
    this.night = on;
    this.el.root.classList.toggle('night', on);
    const a = this.nightK || 0, b = on ? 1 : 0;
    const set = k => {
      const T = this.T, day = new T.Color('#8fd3f7'), dark = new T.Color('#142046'), s = this.scene, sun = s.userData.sun, out = this.phase === 'drive', yard = this.model.yard, sky = yard ? this.yard : this.road;
      this.nightK = k;
      s.background = day.lerp(dark, k);
      s.fog = yard ? new T.Fog(s.background, 45, 95) : out && this.flight ? new T.Fog(s.background, 55, 175) : out ? new T.Fog(s.background, 24, 52) : null;
      s.environmentIntensity = 0.62 * (1 - 0.72 * k);
      sun.intensity = 2.1 * (1 - 0.82 * k); s.userData.soft.intensity = 0.9 * (1 - 0.75 * k); sun.color.set('#fff4e2').lerp(new T.Color('#8fa8ff'), k);
      this.car.mat.lens.emissiveIntensity = 0.12 + 1.6 * k; this.car.mat.tail.emissiveIntensity = 0.15 + 1.1 * k;
      if (this.beams) { this.beams.visible = k > 0.02; this.beams.children[0].intensity = 90 * k; this.beams.children[2].material.opacity = 0.13 * k; }
      this.car.night?.(k); sky.night?.(k);
      sky.stars.material.opacity = k; sky.sun.material.color.set('#ffe27a').lerp(new T.Color('#f4f3e4'), k);
    };
    if (this.flight && this.phase === 'drive' && !quick) { const [az, el, r] = this.model.views[on ? 'night' : 'drive']; this.look([az, Math.max(4, el - this.flight.h / CEILING * 5), r]); }
    if (quick) set(b); else this.tween(0.8, t => set(a + (b - a) * t));
    this.dirty = true;
  }

  /* ---------- sounds of the car ---------- */

  /* Sounds as long as it is held; a quick tap is still a real beep. */
  horn(on) {
    if (!on) {
      const h = this.honk;
      if (!h) return;
      this.honk = null;
      const t = Math.max(Sound.ctx.currentTime, h.from + 0.22);
      h.g.gain.setTargetAtTime(0, t, 0.035);
      for (const o of h.list) o.stop(t + 0.3);
      return;
    }
    if (this.honk || !Sound.ready()) return;
    const c = Sound.ctx, { notes, type, gain, tone } = this.model.horn, g = c.createGain(), f = c.createBiquadFilter(), from = c.currentTime;
    f.type = 'lowpass'; f.frequency.value = tone;
    g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(gain, from + 0.03);
    f.connect(g).connect(Sound.out);
    this.honk = { g, from, list: notes.map(n => { const o = c.createOscillator(); o.type = type; o.frequency.value = n; o.connect(f); o.start(); return o; }) };
  }
  motor(on) {
    if (!on) {
      const m = this.engine;
      if (!m) return;
      this.engine = null;
      const t = Sound.ctx.currentTime;
      m.g.gain.setTargetAtTime(0, t, m.jet ? 0.4 : 0.12); m.a.stop(t + (m.jet ? 2.5 : 0.8)); m.b?.stop(t + 0.8);
      return;
    }
    if (this.engine || !Sound.ready()) return;
    if (this.flight) { this.engine = Sound.jet(); return; }
    const c = Sound.ctx, g = c.createGain(), f = c.createBiquadFilter(), a = c.createOscillator(), b = c.createOscillator();
    a.type = 'sawtooth'; b.type = 'triangle'; a.frequency.value = 42 * this.model.motor; b.frequency.value = 63 * this.model.motor;
    f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0;
    a.connect(f); b.connect(f); f.connect(g).connect(Sound.out); a.start(); b.start();
    g.gain.setTargetAtTime(0.22, c.currentTime, 0.15);
    this.engine = { a, b, f, g };
  }
  /* The radio plays a small round tune of our own. */
  music(on) {
    if (!!this.playing === on) return;
    clearInterval(this.playing); this.playing = null;
    this.el.root.classList.toggle('playing', on);
    if (!on) return;
    const tune = [0, 4, 7, 4, 5, 9, 7, 0, 2, 5, 9, 5, 7, 4, 2, 0], bass = [0, 5, 2, 7];
    let i = 0;
    const hz = n => 392 * 2 ** (n / 12), beat = () => {
      const n = tune[i % 16];
      Sound.tone('triangle', hz(n), hz(n), 0, 0.3, 0.16);
      if (i % 4 === 0) Sound.tone('sine', hz(bass[i / 4 % 4] - 24), hz(bass[i / 4 % 4] - 24), 0, 0.7, 0.24);
      if (i % 2) Sound.tone('sine', 2400, 1800, 0, 0.03, 0.03);
      i++;
    };
    this.playing = setInterval(beat, 270);
    beat();
  }

  /* ---------- time ---------- */

  tween(sec, step, end) {
    const t = { sec, step, end, at: 0 };
    this.tweens.add(t);
    this.dirty = true;
    return t;
  }

  sparks(at) {
    const T = this.T, g = new T.Group(), geo = this.sparkGeo ||= new T.SphereGeometry(0.035, 8, 6);
    const p = this.toScreen(at), c = this.toWorld(p.x, p.y, at), right = new T.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    const m = new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true, depthTest: false });
    const dots = Array.from({ length: 12 }, (_, i) => { const o = new T.Mesh(geo, m), a = i * Math.PI / 6; g.add(o); return [o, right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))]; });
    g.position.copy(c); this.top.add(g);
    this.tween(0.5, t => { for (const [o, d] of dots) { o.position.copy(d).multiplyScalar(0.25 + 0.55 * Math.sqrt(t)); o.scale.setScalar(1.3 - t); } m.opacity = 1 - t * t; }, () => { g.removeFromParent(); m.dispose(); });
  }

  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t));
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.lost || !this.box) return;

    for (const t of [...this.tweens]) {
      if (!this.tweens.has(t)) continue;
      t.at = Math.min(1, t.at + dt / t.sec);
      t.step(t.at);
      if (t.at >= 1) { this.tweens.delete(t); t.end?.(); }
      this.dirty = true;
    }
    const k = 1 - Math.exp(-dt * 6);
    for (const q in this.goal) {
      const d = this.goal[q] - this.cam[q];
      if (Math.abs(d) > 1e-3) { this.cam[q] += d * k; this.dirty = true; } else this.cam[q] = this.goal[q];
    }
    if (this.phase === 'drive') { if (this.flight) this.flyStep(dt); else this.driveStep(dt); }
    if (this.car.flash) {      // the red lights of the bus, as long as its stop sign is out
      const out = this.phase !== 'build' && this.car.slots.some(s => s.part.id === 'sign' && s.opened);
      if (out || this.flashing) { this.car.flash(out ? now / 1000 : -1); this.dirty = true; }
      this.flashing = out;
    }
    if (this.car.blink && this.nightK && this.phase !== 'build') { this.car.blink(now / 1000); this.dirty = true; }
    if (this.car.live?.(dt, this.phase !== 'build')) this.dirty = true;
    if (this.rocks?.root.visible && this.rocks.step(dt, this.bed || 0, this.phase === 'drive' ? this.speed * dt : 0, () => Sound.tone('sine', 90 + 70 * Math.random(), 50, 0, 0.09, 0.16))) this.dirty = true;
    if (this.phase === 'build' && !this.held && !this.busy && !document.querySelector('dialog[open]')) {
      this.idle += dt;
      if (this.idle > (this.level ? 40 : 18)) this.hint();
    }
    if (this.held) { this.glowMat.opacity = 0.42 + 0.2 * Math.sin(now / 260); this.dirty = true; }
    if (this.again > 0) { this.again--; this.dirty = true; }
    if (!this.dirty && now - (this.drawn || 0) < 1000) return;
    this.dirty = false; this.drawn = now;
    this.placeCamera();
    this.carry();
    this.draw();
  }

  driveStep(dt) {
    const want = this.gas ? 11 : 0;
    this.speed += (want - this.speed) * (1 - Math.exp(-dt * (this.gas ? 1.1 : 0.9)));
    if (!this.gas && this.speed < 0.08) { this.speed = 0; this.motor(false); }
    if (this.engine) {
      const t = Sound.ctx.currentTime, f = (40 + this.speed * 6) * this.model.motor;
      this.engine.a.frequency.setTargetAtTime(f, t, 0.08); this.engine.b.frequency.setTargetAtTime(f * 1.5, t, 0.08); this.engine.f.frequency.setTargetAtTime(220 + this.speed * 45, t, 0.08);
    }
    if (!this.speed && !this.playing) return;
    this.way = (this.way || 0) + this.speed * dt;
    this.roll(this.way);
    this.road.move(this.way);
    this.dance = (this.dance || 0) + dt;
    this.chassis.position.y = 0.012 * Math.sin(this.way * 1.7) * Math.min(1, this.speed / 5) + (this.playing ? 0.015 * Math.abs(Math.sin(this.dance * 5.8)) : 0);
    this.chassis.rotation.z = (want - this.speed) * 0.0022;
    this.dirty = true;
  }

  flyStep(dt) {
    const f = this.flight, h = f.h;
    if (!f.step(dt, this.gas, () => { Sound.tone('sine', 130, 60, 0, 0.16, 0.22); Sound.rush(0.35); })) { this.motor(false); return; }
    // the higher, the more level the view: then the sun and the clouds are behind the plane
    this.goal.el = Math.max(4, this.goal.el - (f.h - h) / CEILING * 5);
    this.engine?.jet?.(Math.min(1, f.v / 25) * (this.gas ? 1 : 0.55));
    this.dirty = true;
  }

  draw() {
    const r = this.renderer, b = this.box;
    r.setScissorTest(false); r.setViewport(0, 0, b.W, b.H);
    r.setClearColor(0, 0); r.clear();      // the sky of the road was the last clear color
    r.setScissor(b.x, b.H - b.y - b.h, b.w, b.h); r.setScissorTest(true);
    r.render(this.scene, this.camera);
    r.setScissorTest(false);
    if (this.top.children.length > 3) { r.clearDepth(); r.render(this.top, this.camera); }
  }
}

/* ---------- the garage ---------- */

/* big: the hangar of the airplane. */
function makeGarage(T, { box, mesh, group, std, merge }, big = false) {
  const W = big ? 14 : 10, H = big ? 8 : 6, DW = big ? 5.4 : 2.2, DH = big ? 5 : 3.3, S = 2 * W + 2;      // the walls, half of the door, its height, the floor
  const root = group(), lift = group(), door = group();
  const c = { floor: std('#c9d3dc', 0.55), wall: std('#ffe3b0', 0.9, 0, { emissive: '#ffdca0', emissiveIntensity: 0.42 }), low: std('#4aa3d8', 0.8, 0, { emissive: '#4aa3d8', emissiveIntensity: 0.4 }), line: std('#fff', 0.8), wood: std('#c98d52', 0.8), red: std('#e9483f', 0.5), blue: std('#3b7fd9', 0.5), green: std('#4db35e', 0.6), yellow: std('#ffc928', 0.5), dark: std('#3a3f4d', 0.8), steel: std('#b9c2cd', 0.4, 0.7) };
  const add = (g, m, x, y, z, to = root) => { const o = mesh(g, m, x, y, z); to.add(o); return o; };
  const flat = (w, h, m, x, y, z) => { const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; root.add(o); return o; };
  flat(S, S, c.floor, 0, 0, 0);
  // a painted ring under the car, and tiles
  const ring = mesh(new T.RingGeometry(big ? 5.1 : 3.05, big ? 5.3 : 3.2, 64), c.yellow, 0, 0.006, 0); ring.rotation.x = -Math.PI / 2; ring.castShadow = false; root.add(ring);
  for (let i = -W / 2; i <= W / 2; i++) { const m = std('#b6c2cd', 0.7); flat(0.03, S, m, i * 2, 0.003, 0); flat(S, 0.03, m, 0, 0.003, i * 2); }

  // four walls seen only from inside; the front one has the door opening
  const wall = (ry, hole) => {
    const g = group();
    const face = (x0, x1, y0, y1, m) => { const o = mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), m, (x0 + x1) / 2, (y0 + y1) / 2, -W); o.castShadow = false; g.add(o); };
    for (const [a, b] of hole ? [[-W, -DW], [DW, W]] : [[-W, W]]) { face(a, b, 1.5, H, c.wall); face(a, b, 0, 1.4, c.low); face(a, b, 1.4, 1.5, c.line); }
    if (hole) face(-DW, DW, DH, H, c.wall);
    g.rotation.y = ry; root.add(g);
    return g;
  };
  const front = wall(-Math.PI / 2, true), back = wall(Math.PI / 2), right = wall(Math.PI), left = wall(0);
  // the roller door and the light behind it
  for (let i = 0; i < DH / 0.55 - 0.01; i++) add(box(2 * DW, 0.52, 0.08, 0.03), i % 2 ? c.red : c.line, 0, 0.27 + i * 0.55, -W - 0.08, door);
  front.add(door);
  const sky = mesh(new T.PlaneGeometry(4 * DW, DH + 1.7), new T.MeshBasicMaterial({ color: '#a5e0ff' }), 0, DH / 2 + 0.15, -W - 2); sky.castShadow = false; front.add(sky);
  const grass = mesh(new T.PlaneGeometry(4 * DW, 1.6), new T.MeshBasicMaterial({ color: '#79c75a' }), 0, 0.5, -W - 1.9); grass.castShadow = false; front.add(grass);

  // shelves with boxes, a tool board, tires, a cabinet, windows
  for (const y of [1.9, 2.9]) {
    add(box(5, 0.09, 0.6, 0.03), c.wood, -4, y, -W + 0.35, left);
    [c.red, c.yellow, c.blue, c.green, c.red].forEach((m, i) => add(box(0.45 + (i * 7 % 3) * 0.12, 0.4 + (i * 5 % 3) * 0.1, 0.4, 0.05), m, -5.9 + i * 0.95, y + 0.29, -W + 0.35, left));
  }
  add(box(3, 1.7, 0.08, 0.05), c.wood, 2.6, 2.7, -W + 0.05, left);
  [-0.9, -0.3, 0.3, 0.9].forEach((x, i) => {
    const m = [c.red, c.blue, c.yellow, c.green][i];
    add(box(0.13, 0.65, 0.1, 0.05), m, 2.6 + x, 2.4, -W + 0.16, left);
    add(i % 2 ? new T.TorusGeometry(0.13, 0.05, 10, 20) : box(0.4, 0.17, 0.12, 0.04), c.steel, 2.6 + x, 2.95, -W + 0.16, left);
  });
  const tire = new T.TorusGeometry(0.42, 0.19, 14, 32);
  for (const [x, y, z] of [[6.5, 0.2, -8.6], [6.5, 0.56, -8.6], [6.5, 0.92, -8.6], [7.9, 0.2, -8.2]]) { const o = add(tire, c.dark, x, y, z + 10 - W); o.rotation.x = Math.PI / 2; }
  for (const [g, xs] of [[right, [-4.5, 0, 4.5]], [back, [-4, 4]]]) for (const x of xs) {
    add(box(2.6, 1.9, 0.12, 0.08), c.line, x, 3.2, -W + 0.05, g);
    const p = mesh(new T.PlaneGeometry(2.25, 1.55), new T.MeshBasicMaterial({ color: '#a5e0ff' }), x, 3.2, -W + 0.14); p.castShadow = false; g.add(p);
    add(box(0.08, 1.6, 0.06, 0.02), c.line, x, 3.2, -W + 0.16, g);
  }
  add(box(1.7, 1.3, 0.8, 0.06), c.red, 0, 0.72, -W + 0.6, back);
  for (let i = 0; i < 3; i++) add(box(1.4, 0.3, 0.05, 0.03), c.steel, 0, 0.34 + i * 0.38, -W + 1.03, back);

  // the lift: four pads on two rails; for the airplane higher, under its belly
  if (big) for (const s of [1, -1]) {
    add(box(1.5, 0.12, 0.2, 0.04), c.yellow, 0.35, 0.715, s * 0.24, lift);
    add(box(2, 0.06, 0.36, 0.02), c.dark, 0.35, 0.03, s * 0.24);
    for (const x of [0.9, -0.05]) add(new T.CylinderGeometry(0.08, 0.08, 1.2, 20), c.steel, x, 0.06, s * 0.24, lift);
  } else for (const s of [1, -1]) {
    add(box(2.0, 0.1, 0.26, 0.04), c.yellow, 0, 0.215, s * 0.42, lift);
    add(box(2.6, 0.05, 0.4, 0.02), c.dark, 0, 0.03, s * 0.42);
    for (const x of [0.6, -0.6]) add(new T.CylinderGeometry(0.07, 0.07, 1.2, 20), c.steel, x, -0.4, s * 0.42, lift);
  }
  merge(door); merge(lift);
  front.remove(door);
  for (const g of [front, back, right, left]) merge(g);
  front.add(door); root.add(lift);
  return { root, lift, door, size: W, walls: [[front, 1, 0], [back, -1, 0], [right, 0, 1], [left, 0, -1]] };
}

/* ---------- the road ---------- */

/* yard: the street in front of the house; nothing of it stands on the plot (a number: how far the plot reaches to both sides). */
function makeRoad(T, { box, mesh, group, std, merge }, yard = false) {
  const root = group(), LOOP = 84, things = [];
  const c = { grass: std('#74c655', 0.95), road: std('#59606e', 0.9), line: std('#fff', 0.8), curb: std('#d9dde2', 0.8), trunk: std('#96643a', 0.9), leaf: std('#3f9f4a', 0.85), leaf2: std('#62b84a', 0.85), pine: std('#2f8a57', 0.85), roof: std('#d94f3d', 0.7), roof2: std('#3f78c9', 0.7), wall: std('#fff1d6', 0.85), wall2: std('#ffd98a', 0.85), glass: std('#ffe9a0', 0.3, 0, { emissive: '#ffcf5a', emissiveIntensity: 0.25 }), door: std('#8a5230', 0.8), flower: std('#ff7eb6', 0.7), sunny: std('#ffd23f', 0.7), hill: std('#8ed36c', 1) };
  const flat = (w, h, m, y, z = 0) => { const o = mesh(new T.PlaneGeometry(w, h), m, 0, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; root.add(o); };
  flat(160, 160, c.grass, -0.02); flat(160, 5.4, c.road, 0);
  for (const z of [2.7, -2.7]) flat(160, 0.18, c.curb, 0.004, z);
  const put = (o, x, z) => {
    if (yard && z < -2.8 && z > -20 && Math.abs(((x % LOOP) + LOOP) % LOOP - LOOP / 2) < (yard === true ? 14 : yard)) return;
    if (yard && z < -20) z = yard === true ? -42 : -66;
    o.position.z = z; things.push([o, x]); if (o.isGroup) merge(o); root.add(o); };
  for (let i = 0; i < 21; i++) { const o = mesh(box(1.7, 0.012, 0.13, 0.005), c.line, 0, 0.006, 0); o.castShadow = false; put(o, i * 4, -1.35); }

  const ball = new T.IcosahedronGeometry(1, 3), cone = new T.ConeGeometry(1, 1.5, 20), pole = new T.CylinderGeometry(0.14, 0.18, 1.4, 10);
  const scaled = (g, m, x, y, z, s) => { const o = mesh(g, m, x, y, z); o.scale.setScalar(s); return o; };
  const tree = (i, s) => {
    const g = i % 3 ? group(mesh(pole, c.trunk, 0, 0.7, 0), scaled(ball, i % 2 ? c.leaf : c.leaf2, 0, 2, 0, 0.95), scaled(ball, i % 2 ? c.leaf : c.leaf2, 0.55, 1.7, 0.2, 0.6), scaled(ball, i % 2 ? c.leaf : c.leaf2, -0.5, 1.75, -0.1, 0.62))
      : group(mesh(pole, c.trunk, 0, 0.4, 0), scaled(cone, c.pine, 0, 1.5, 0, 1.05), scaled(cone, c.pine, 0, 2.3, 0, 0.82), scaled(cone, c.pine, 0, 3, 0, 0.58));
    g.scale.setScalar(s); return g;
  };
  const house = i => {
    const g = group(mesh(box(3, 2, 2.6, 0.05), i % 2 ? c.wall : c.wall2, 0, 1, 0)), roof = mesh(new T.ConeGeometry(2.5, 1.4, 4, 1).rotateY(Math.PI / 4), i % 2 ? c.roof : c.roof2, 0, 2.7, 0);
    roof.scale.z = 0.88; g.add(roof, mesh(box(0.35, 0.9, 0.35, 0.04), c.roof, 0.8, 2.9, 0.3));
    for (const s of [1, -1]) { g.add(mesh(box(0.6, 1.15, 0.1, 0.04), c.door, 0, 0.58, s * 1.3)); for (const x of [-0.95, 0.95]) g.add(mesh(box(0.6, 0.6, 0.1, 0.04), c.glass, x, 1.15, s * 1.3)); }
    return g;
  };
  // a fixed "random", so the road is always the same
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1; put(tree(i, 0.75 + rnd() * 0.5), i * 2.8 + rnd() * 1.5, s * (s > 0 ? 9.5 + rnd() * 7 : 4.6 + rnd() * 10)); }
  for (let i = 0; i < 7; i++) put(house(i), i * 12 + 5, i % 3 === 2 ? 13 : -7.5 - rnd() * 2);
  for (let i = 0; i < 40; i++) put(scaled(ball, i % 2 ? c.flower : c.sunny, 0, 0.1, 0, 0.1), rnd() * LOOP, (i % 2 ? 1 : -1) * (3.3 + rnd() * 1.6));
  for (let i = 0; i < 6; i++) { const o = mesh(ball, c.hill, 0, -2, 0); o.scale.set(9 + rnd() * 4, 5 + rnd() * 3, 7); o.castShadow = false; put(o, i * 14, i % 2 ? 26 : -25); }

  const cloudMat = new T.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true, opacity: 0.85 }), far = group();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + 0.2, g = group();
    for (const [x, y, s] of [[0, 0, 1.5], [1.6, -0.3, 1.1], [-1.6, -0.35, 1.05]]) { const o = scaled(ball, cloudMat, x, y, 0, s); o.castShadow = false; g.add(o); }
    g.position.set(48 * Math.cos(a), 13 + (i * 5 % 4) * 2.4, 48 * Math.sin(a)); g.lookAt(0, 8, 0); far.add(g);
  }
  const sun = mesh(new T.SphereGeometry(3, 24, 16), new T.MeshBasicMaterial({ color: '#ffe27a', fog: false }), 38, 24, -44); sun.castShadow = false;
  const at = [];
  for (let i = 0; i < 260; i++) { const a = rnd() * Math.PI * 2, e = 0.12 + rnd() * 1.1; at.push(70 * Math.cos(e) * Math.cos(a), 70 * Math.sin(e), 70 * Math.cos(e) * Math.sin(a)); }
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.PointsMaterial({ color: '#fff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  root.add(far, sun, stars);

  const move = way => { for (const [o, x] of things) o.position.x = ((x - way) % LOOP + LOOP) % LOOP - LOOP / 2; };
  move(0);
  if (yard) root.position.z = 9.75;
  return { root, move, stars, sun };
}
