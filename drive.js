/* The driving game: an endless road with crossings through towns, farms and mountains. A touch on a road: the car turns into it at the next crossing.
   The autopilot stops at a stop sign and at a red light, lets the others pass and goes on. Without it the child does that with two buttons, Go and Stop;
   who does not stop then meets a car from the side: a comic crash, nothing breaks, and the same crossing comes again.
   The road goes to -z. The own car stays at the origin and the world moves; s is the way driven. One unit is half a meter.
   A turn: the side street is a road of its own (`side`), laid together with the crossing. After the turn it takes the place of the old road: the world is turned by 90 degrees at once,
   which nobody sees, and s goes on from the middle of the same crossing. */

const DRIVE_VIEW = { up: 10, back: 15.5, ahead: 7, lens: 43, far: 87, speed: 9 };      // camera above, behind, what it looks at, its angle; how far one sees
const TILE = 12, ROAD = 3.5, LANE_X = 1.7;          // the world is laid in tiles; half the width of the road; the middle of a lane
const LINE = 6, HALF_W = 0.95;                       // the stop line is so far before the middle of the crossing; half the width of the own car (half its length: nose)
const TURN = { '1': { r: 3.5, from: 5.2, v: 4.2, say: 'Turn right' }, '-1': { r: 5.5, from: 3.8, v: 5.2, say: 'Turn left' } };      // the bend: its radius, where it begins before the middle, how fast
const DRIVE_STOP = 180;                              // after so many seconds the game asks: more, or stop?
const GREEN = 30, YELLOW = 2.5;                      // seconds; the green light does not wait for ever
const SAME_PLACE = 3;                                // so many crossings in one place
/* near: low things beside the road; mid: along the road; back: behind them. */
const DRIVE_PLACES = [
  { id: 'town', ground: '#a9c98a', sky: '#b5e0f7', near: ['tree', 'bush', 'flowers'], mid: ['house', 'house', 'tree'], back: ['house', 'tree', 'tree'] },
  { id: 'meadow', ground: '#7fcf5e', sky: '#b5e0f7', near: ['flowers', 'flowers', 'bush'], mid: ['tree', 'pond', 'flowers', 'cow'], back: ['tree', 'bush', 'tree'] },
  { id: 'farm', ground: '#9fcf55', sky: '#bfe5f5', near: ['flowers', 'hay', 'bush'], mid: ['cow', 'barn', 'hay', 'cow'], back: ['windmill', 'tree', 'barn', 'hay'] },
  { id: 'forest', ground: '#62a851', sky: '#c3e6da', near: ['bush', 'flowers', 'rock'], mid: ['pine', 'pine', 'tree'], back: ['pine', 'pine', 'tree'] },
  { id: 'mountains', ground: '#8fbf6a', sky: '#c9e2f2', near: ['rock', 'bush', 'flowers'], mid: ['pine', 'rock', 'pine'], back: ['mountain'] },
  { id: 'winter', ground: '#f3f8fc', sky: '#dcebf5', near: ['snowman', 'rock'], mid: ['snowpine', 'snowhouse', 'snowpine'], back: ['snowpine', 'snowpine', 'mountain'] },
  { id: 'city', ground: '#b9c0b4', sky: '#bfdff2', near: ['tree', 'bush'], mid: ['tower'], back: ['tower'] },
  { id: 'desert', ground: '#f0cf8b', sky: '#fbe6c2', near: ['rock', 'cactus'], mid: ['cactus', 'redrock', 'cactus'], back: ['redrock', 'cactus'] },
  { id: 'beach', ground: '#f5e0ab', sky: '#b9e6fa', near: ['rock', 'palm'], mid: ['palm', 'house', 'palm'], back: ['palm', 'house'], sea: true },
];
const DRIVE_SIZE = { tower: 4.2, house: 4.6, snowhouse: 4.6, tree: 3.6, pine: 3.5, snowpine: 3.5, bush: 2.6, flowers: 2.2, rock: 2.6, mountain: 8.5, redrock: 5, pond: 3.6, cow: 2.6, hay: 2.8, barn: 5, windmill: 5, cactus: 3.4, palm: 4, snowman: 2.4 };

function driveModels(T, kit) {
  const K = trainModels(T, kit), { M, B, group, mesh, merge } = K, { slab, std } = kit;
  const flat = (w, l, m, x, y, z) => { const o = mesh(new T.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m, x, y, z); o.castShadow = false; return o; };
  const paper = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const word = (g, x, y, size, color) => { g.fillStyle = color; g.font = `700 ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', x, y, size > 100 ? 244 : 196); };
  const eight = (g, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } g.closePath(); };
  const face = std('#fff', 0.5, 0, { map: paper(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d6202a'; eight(g, 120); g.fill(); word(g, 128, 133, 84, '#fff'); }) });
  const painted = std('#fff', 0.9, 0, { map: paper(256, 256, g => word(g, 128, 128, 116, '#fff')), transparent: true, depthWrite: false });
  const pole = (r, h, m, x, y, z) => mesh(new T.CylinderGeometry(r, r, h, 10), m, x, y, z);

  const road = l => {      // a piece of the own road
    const g = group(flat(2 * ROAD, l, M.asphalt, 0, 0.02, 0));
    for (const s of [1, -1]) g.add(B(0.3, 0.14, l, M.stone, s * (ROAD + 0.15), 0.05, 0, 0));
    for (let z = -l / 2 + 1.5; z < l / 2; z += 3) g.add(flat(0.17, 1.6, M.yellow, 0, 0.03, z));
    return g;
  };
  /* What stands along one tile. low: near a crossing, so that the side street can be seen. */
  const strip = (place, k, low) => {
    const rnd = trainRandom(k * 71 + place.id.length * 13 + (low ? 7 : 0)), g = road(TILE);
    const put = (kind, x, z) => {
      const [, , o] = K.make[kind](rnd), r = DRIVE_SIZE[kind] * (0.88 + rnd() * 0.24);
      o.scale.setScalar(r); o.position.set(x, 0, z);
      if (['house', 'snowhouse', 'tower', 'barn', 'windmill'].includes(kind)) o.rotation.y = -Math.sign(x) * (kind === 'tower' ? 0.12 : 0.55); else if (kind === 'cow') o.rotation.y = rnd() * 6;
      g.add(o);
    };
    const small = place.near.filter(n => !['tree', 'palm', 'cactus'].includes(n));
    for (const s of [1, -1]) {
      const sea = place.sea && s > 0 && !low;
      if (sea) g.add(flat(110, TILE, M.water, 74, 0.03, 0), flat(1.6, TILE, M.white, 18.6, 0.02, 0));
      put(rnd.pick(low ? small : place.near), s * (6.3 + rnd() * 1.2), -3 + rnd() * 2);
      if (low) { put(rnd.pick(small), s * (11 + rnd() * 4), 1 + rnd() * 3); continue; }
      put(rnd.pick(small), s * (6.2 + rnd()), 3 + rnd() * 2);
      const m = rnd.pick(place.mid); put(m, s * (m === 'tower' ? 10.5 : 11.5 + rnd()), -2.8);
      put(rnd.pick(place.mid.filter(n => n !== 'house' && n !== 'barn' || n !== m)) || m, s * (m === 'tower' ? 10.5 : 11.5 + rnd()), 3);
      if (!sea) for (const z of [-3, 3]) put(rnd.pick(place.back), s * (19 + rnd() * 5 + (place.back[0] === 'mountain' ? 4 : 0)), z);
    }
    g.traverse(o => { if (o.isMesh && Math.abs(o.position.x) > 40) o.castShadow = false; });
    return merge(g);
  };
  const crossing = stop => {
    const g = group(flat(TILE, 2 * ROAD, M.asphalt, 0, 0.022, 0), flat(2 * ROAD, TILE, M.asphalt, 0, 0.02, 0));
    for (const s of [1, -1]) {
      for (let x = 0; x < 6; x++) g.add(flat(0.62, 1.5, M.line, -3 + x * 1.2, 0.034, s * 4.6));
      for (const t of [1, -1]) g.add(B(TILE / 2 - ROAD, 0.14, 0.3, M.stone, s * (TILE / 2 + ROAD) / 2, 0.05, t * (ROAD + 0.15), 0), B(0.3, 0.14, TILE / 2 - ROAD, M.stone, s * (ROAD + 0.15), 0.05, t * (TILE / 2 + ROAD) / 2, 0));
    }
    g.add(flat(ROAD - 0.3, 0.42, M.line, LANE_X + 0.05, 0.036, LINE - 0.1));
    if (stop) {
      const o = mesh(new T.CircleGeometry(1.12, 8, Math.PI / 8), face, 5.3, 3.7, LINE + 0.12), text = flat(2.7, 3, painted, LANE_X, 0.04, LINE + 2.6);
      g.add(pole(0.09, 3.7, M.stone, 5.3, 1.85, LINE), mesh(new T.CylinderGeometry(1.2, 1.2, 0.08, 8, 1).rotateY(Math.PI / 8).rotateX(Math.PI / 2), M.white, 5.3, 3.7, LINE + 0.06), o, text);
    }
    return merge(g);
  };
  /* The lights: one beside the stop line, one over the lane behind the crossing. */
  const lamps = [0, 1, 2].map(() => Object.fromEntries([['r', '#ff2a1a'], ['y', '#ffb800'], ['g', '#19e04a']].map(([k, c]) => [k, std('#2b2f38', 0.5, 0, { emissive: c, emissiveIntensity: 0 })])));
  const signals = set => {
    const head = (x, y, z) => { const h = group(B(1.1, 3, 0.6, M.dark, 0, 0, 0, 0.1)); ['r', 'y', 'g'].forEach((k, i) => h.add(mesh(new T.SphereGeometry(0.41, 18, 10).scale(1, 1, 0.45), set[k], 0, 0.95 - i * 0.95, 0.3))); h.position.set(x, y, z); return h; };
    return merge(group(pole(0.13, 3, M.dark, 5.5, 1.5, LINE), head(5.5, 3.9, LINE), pole(0.15, 6.4, M.dark, 4.9, 3.2, -LINE), B(4, 0.18, 0.18, M.dark, 3, 6.3, -LINE, 0), head(LANE_X, 5.5, -LINE + 0.1)));
  };
  /* The other cars: the shape of the big one, but light to draw. They look to +x. */
  const other = i => {
    const m = [M.blue, M.yellow, M.white, M.purple, M.orange, M.teal, M.red][i], bus = i === 6, l = bus ? 2.9 : 2, g = group();
    const wheel = (x, z) => [mesh(new T.CylinderGeometry(0.4, 0.4, 0.26, 18).rotateX(Math.PI / 2), M.dark, x, 0.4, z), mesh(new T.CylinderGeometry(0.2, 0.2, 0.3, 12).rotateX(Math.PI / 2), M.white, x, 0.4, z)];
    if (bus) {
      g.add(B(5.8, 1.9, 1.9, m, 0, 1.35, 0, 0.16), B(5.5, 0.12, 1.94, M.white, 0, 1.05, 0, 0), B(0.06, 0.8, 1.6, M.glass, 2.88, 1.75, 0, 0), B(0.06, 0.7, 1.5, M.glass, -2.88, 1.75, 0, 0));
      for (let x = -2.2; x < 2.4; x += 0.95) g.add(B(0.75, 0.65, 1.94, M.glass, x, 1.75, 0, 0));
    } else {
      g.add(mesh(slab([[-1.96, 0.28, 0.12], [1.96, 0.28, 0.12], [2, 0.74, 0.16], [1.08, 0.97, 0.2], [-1.94, 0.99, 0.16]], -0.93, 0.93, 0.1), m), mesh(slab([[-1.62, 0.93, 0.05], [1, 0.93, 0.05], [0.34, 1.47, 0.16], [-1.12, 1.49, 0.16]], -0.78, 0.78, 0.08), M.glass), mesh(slab([[-1.14, 1.42, 0.03], [0.36, 1.4, 0.03], [0.24, 1.52, 0.06], [-1.04, 1.54, 0.06]], -0.76, 0.76, 0.03), m), B(0.09, 0.55, 1.6, m, -0.42, 1.2, 0, 0), B(3.7, 0.08, 1.9, M.dark, 0, 0.32, 0, 0));
    }
    for (const x of bus ? [-1.8, 1.8] : [-1.21, 1.21]) for (const z of [-0.84, 0.84]) g.add(...wheel(x, z));
    for (const z of [-0.62, 0.62]) g.add(B(0.08, 0.2, 0.34, M.cream, l - 0.04, 0.66, z, 0), B(0.08, 0.18, 0.34, M.roof, -l + 0.03, 0.72, z, 0));
    const o = merge(g); o.userData.half = l; return o;
  };
  /* The arrow on a road: that way one can go. It points to -z. */
  const point = new T.ShapeGeometry(new T.Shape([[-0.55, -2], [0.55, -2], [0.55, 0.2], [1.5, 0.2], [0, 2.1], [-1.5, 0.2], [-0.55, 0.2]].map(p => new T.Vector2(...p)))).rotateX(-Math.PI / 2);
  const pale = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }), bright = new T.MeshBasicMaterial({ color: '#3df06a' });
  const arrow = () => new T.Mesh(point, pale);
  return { ...K, arrow, pale, bright, flat, strip, crossing, lamps, signals, others: [0, 1, 2, 3, 4, 5, 6].map(other) };
}

/* ---------- the game ---------- */

class Drive {
  /* el: { root, desk, canvas, wait, go, stop, boom, again, more, auto }; on: { save, say, home } */
  constructor(el, on) {
    this.el = el; this.on = on; this.phase = null; this.tweens = new Set(); this.view = { ...DRIVE_VIEW };
    // at the first touch, not when the finger leaves: braking must not wait
    for (const [b, f] of [[el.go, () => this.press(true)], [el.stop, () => this.press(false)]]) { b.addEventListener('pointerdown', e => { if (!e.button) f(); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') f(); }); }
    el.canvas.addEventListener('pointerdown', e => this.touch(e));
    addEventListener('keydown', e => { if (!this.isOpen || e.repeat || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowUp') this.press(true); if (e.key === 'ArrowDown') this.press(false); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.isOpen) this.motor(false); });
    new ResizeObserver(() => this.resize()).observe(el.desk);
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.renderer = null; if (this.isOpen) { this.make(); this.load(this.saved, this.car); } });
  }
  /* car: the saved car of the building game: its color and its number. */
  async open(state, car) {
    const turn = this.turn = (this.turn || 0) + 1;
    this.isOpen = true; this.el.wait.hidden = false;
    this.T ||= await import('./lib/three.module.js');
    await new Promise(r => setTimeout(r, 30));
    if (turn !== this.turn) return;
    if (!this.renderer) this.make();
    this.load(state, car);
    this.el.wait.hidden = true; this.last = 0;
    this.loop ||= requestAnimationFrame(t => this.tick(t));
  }
  close() {
    this.turn = (this.turn || 0) + 1; this.isOpen = false; this.phase = null;
    this.stopAsking(); this.tweens.clear(); this.motor(false);
    cancelAnimationFrame(this.loop); this.loop = 0;
  }

  make() {
    const T = this.T, kit = modelKit(T), r = this.renderer = new T.WebGLRenderer({ canvas: this.el.canvas, antialias: true });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.03;
    const studio = new T.Scene(), flat = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
    studio.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), flat('#b4c8da', 0.8)));
    for (const [x, y, z, k] of [[0, 14, 0, 4.5], [13, 7, 6, 3], [-13, 7, -6, 2.5]]) { const m = new T.Mesh(new T.PlaneGeometry(11, 7), flat('#fff', k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); }
    const pm = new T.PMREMGenerator(r), env = pm.fromScene(studio, 0.03).texture; pm.dispose();
    const s = this.scene = new T.Scene(), sun = this.sun = new T.DirectionalLight('#fff4e2', 2.1);
    s.background = new T.Color(DRIVE_PLACES[0].sky); s.fog = new T.Fog(DRIVE_PLACES[0].sky, 40, 72); s.environment = env; s.environmentIntensity = 0.6;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.06;
    Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 40, bottom: -36, near: 1, far: 130 });
    sun.position.set(-20, 46, 14); sun.target.position.set(0, 0, -20);
    s.add(sun, sun.target, new T.HemisphereLight('#fff', '#b9c4d0', 0.8));
    this.camera = new T.PerspectiveCamera(40, 1, 0.5, 200);
    this.K = driveModels(T, kit); this.ray = new T.Raycaster(); this.sharp = 2; this.slow = 0;
    this.world = new T.Group(); s.add(this.world);
    this.shelf = new Map();
    this.grass = Object.fromEntries(DRIVE_PLACES.map(p => [p.id, kit.std(p.ground, 0.95)]));
    this.lawn = new T.PlaneGeometry(240, 1).rotateX(-Math.PI / 2);
    this.cross = [this.K.crossing(true), this.K.crossing(false)];

    this.hero = new T.Group(); this.hero.position.x = LANE_X; this.hero.rotation.y = Math.PI / 2; s.add(this.hero); this.own = {}; this.kit = kit;
    this.blink = [1, -1].map(q => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#ffae00' }); for (const x of [1, -1]) { const o = new T.Mesh(new T.BoxGeometry(0.22, 0.24, 0.3), m); o.position.set(x, 0.86, q * 0.86); g.add(o); } g.visible = false; this.hero.add(g); return g; });      // right, left
  }
  /* The car of the building game, whole, in few pieces; a light one throws its shadow. */
  buildCar() {
    const T = this.T, kit = this.kit, body = new T.Group(), c = this.model = makeCar(T, kit, 'car'), still = new T.Group(); still.add(c.body);
    c.motor = 1; const wheels = [];
    for (const p of c.slots) { p.root.position.copy(p.pos); if (p.part.id === 'wheel') { body.add(p.root); wheels.push([p.pivot, c.radius]); } else if (!['engine', 'toolbox', 'radio'].includes(p.part.id)) still.add(p.root); }
    body.add(kit.merge(still));
    body.traverse(o => { o.castShadow = false; });
    const shade = this.K.others[0].clone(), none = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    shade.traverse(o => { if (o.isMesh) { o.material = none; o.castShadow = true; o.receiveShadow = false; } }); body.add(shade);
    return { body, wheels, nose: 2, tails: [c.mat.tail], model: c };
  }
  /* A vehicle of the factory: { body, paint, ... }. */
  factoryCar(v) {
    const F = this.F ||= factoryModels(this.T, modelKit(this.T, { curve: 4, soft: 1 })), { g, wheels } = F.vehicle(v), parts = {};
    g.traverse(o => { if (o.userData.move) parts[o.userData.move] = o.children[0]; });
    return { body: new this.T.Group().add(g), wheels: wheels.map(w => [w, w.position.y]), nose: FACTORY_BODY[v.body].long / 2, tails: [F.X.tail], model: { motor: 1 }, parts, F };
  }
  /* The own car: that of the factory, or of the building game. */
  takeCar(car) {
    const key = car?.factory ? JSON.stringify(car.factory) : 'build';
    if (this.own.key !== key) {
      if (this.own.body) { this.own.body.removeFromParent(); if (this.own.key !== 'build') this.own.body.traverse(o => o.isMesh && o.geometry.dispose()); }
      if (key === 'build') this.built ||= this.buildCar();
      this.own = { ...(key === 'build' ? this.built : this.factoryCar(car.factory)), key }; this.hero.add(this.own.body);
    }
    this.body = this.own.body; this.nose = this.own.nose; this.model = this.own.model;
    if (key === 'build') { this.model.mat.paint.color.set(car?.color || '#ef3e36'); this.model.setPlate(car?.plate || (this.plate ||= randomPlate())); }
    for (const g of this.blink) g.children.forEach((o, i) => { o.position.x = (i ? -1 : 1) * (this.nose - 0.06); });
  }

  /* ---------- the way ---------- */

  /* state: n, the number of the next crossing, so the journey goes on where it was. */
  load(state, car) {
    this.saved = state; this.car = car;
    this.stopAsking(); this.tweens.clear(); this.motor(false);
    this.takeCar(car); this.world.clear(); this.road = this.newRoad(null); this.world.add(this.road.g);
    this.turning = this.old = null; this.later = 0; this.yaw = this.cam = this.swing = 0; this.held = false; this.auto = state?.auto !== false; this.wish = this.auto; this.showAuto();
    this.n0 = state?.n || 0; this.ways = []; this.time = 0; this.s = 0; this.v = 0; this.dec = 8;
    this.plan(); this.pose(); this.resize();
    this.scene.background.set(this.place(this.n0).sky); this.scene.fog.color.set(this.place(this.n0).sky);
    for (const low of [false, true]) for (let k = 0; k < (low ? 2 : 4); k++) this.strip(this.place(this.n0), k, low);
    this.lay();
    this.setPhase('drive'); this.setGo(false);
    if (this.auto) this.tween(1, () => {}, () => { if (this.wish && !this.go && !this.held) { this.setGo(true); this.on.say('Go'); } });
  }
  /* A road with its tiles. from: the crossing at which it begins; then it is first a side street. */
  newRoad(from) { return { g: new this.T.Group(), tiles: new Map(), from, base: from ? from.i : -1e9 }; }
  place(n) { return DRIVE_PLACES[Math.floor(n / SAME_PLACE) % DRIVE_PLACES.length]; }
  /* Crossings ahead, by chance; the first two are always one of each kind. */
  plan() {
    while (!this.ways.length || this.ways[this.ways.length - 1].X < this.s + 150) {
      const last = this.ways[this.ways.length - 1], n = last ? last.n + 1 : this.n0, i = last ? last.i + 5 + Math.floor(Math.random() * 2) : 5;
      const two = this.ways.slice(-2), kind = this.ways.length === 1 ? 'stop' : !last ? 'light' : two.length > 1 && two[0].kind === two[1].kind ? (last.kind === 'stop' ? 'light' : 'stop') : Math.random() < 0.5 ? 'stop' : 'light';
      // red or green, half and half, but never more than three times the same
      const old = this.colors ||= [], same = old.length > 2 && old.every(g => g === old[0]), green = kind === 'light' && (same ? !old[0] : Math.random() < 0.5);
      if (kind === 'light') { old.push(green); if (old.length > 3) old.shift(); }
      this.ways.push(this.fresh({ n, i, X: i * TILE, kind, green, dir: 0, road: this.turning ? this.turning.road : this.road }));
    }
    while (this.ways.length && this.ways[0].X < this.s - 30) { const c = this.ways.shift(); for (const o of c.cars) o.o.removeFromParent(); }
  }
  fresh(c) { for (const o of c.cars || []) o.o.removeFromParent(); return Object.assign(c, { cars: [], light: c.kind === 'light' ? (c.green ? 'g' : 'r') : '', clear: false, waiting: false, seen: 0, lit: 0, hold: 0, t: 0, awake: false, passed: false, hunter: null }); }
  next() { return this.ways.find(c => !c.passed); }
  strip(place, k, low) {
    const key = place.id + k + low;
    if (!this.shelf.has(key)) this.shelf.set(key, this.K.strip(place, k, low));
    return this.shelf.get(key);
  }
  /* A side street has only a narrow lawn, else it would hide the land along the road one drives on. */
  lawnOf(place, wide = 1) { const o = new this.T.Mesh(this.lawn, this.grass[place.id]); o.scale.set(wide, 1, TILE); o.receiveShadow = true; o.userData.lawn = true; return o; }
  /* The land changes in the middle between two crossings, so round a crossing it is the same on all sides. */
  landOf(R, i) {
    const a = this.ways.filter(w => w.i < i && (!R.from || w.i >= R.base)).pop() || R.from, b = this.ways.find(w => w.i >= i);
    return this.place(b?.i === i ? b.n : a && i - a.i <= 2 ? a.n : R.from && !R.main ? R.from.n + 1 : b ? b.n : a ? a.n + 1 : this.n0);
  }
  tile(R, i, low, wide) {
    const p = this.landOf(R, i), g = new this.T.Group(); g.add(this.strip(p, low ? i & 1 : (i * 7 + 400) % 4, low).clone(), this.lawnOf(p, wide));
    g.position.z = -i * TILE; R.g.add(g); R.tiles.set(i, g); return g;
  }
  /* The street to the right (1) or to the left (-1) of a crossing: a road whose crossing lies on the middle of this one. */
  side(c, dir) {
    const R = this.newRoad(c), a = -dir * Math.PI / 2; for (let k = 1; k <= 5; k++) this.tile(R, c.i + k, k < 3, 0.25);
    R.g.rotation.y = a; R.g.position.set(-c.X * Math.sin(a) * -1, 0.006, c.X * Math.cos(a)); return R;
  }
  /* The tiles that can be seen are there, the others are not. */
  lay() {
    const R = this.turning ? this.turning.road : this.road, from = Math.max(R.base + 1, Math.floor((this.s - this.view.back - 8) / TILE)), to = Math.ceil((this.s + this.view.far + 6) / TILE);
    for (const [i, t] of R.tiles) if (i < from || i > to) { t.removeFromParent(); R.tiles.delete(i); }
    for (let i = from; i <= to; i++) {
      if (R.tiles.has(i)) continue;
      const c = this.ways.find(w => w.i === i);
      if (!c) { this.tile(R, i, this.ways.some(w => Math.abs(w.i - i) === 1) || i - R.base < 3, 1); continue; }
      const g = new this.T.Group(); g.add(this.cross[c.kind === 'stop' ? 0 : 1].clone(), this.lawnOf(this.place(c.n)));
      if (c.kind === 'light') g.add(this.K.signals(this.K.lamps[c.n % 3]));
      c.sides = { '1': this.side(c, 1), '-1': this.side(c, -1) }; g.add(c.sides[1].g, c.sides[-1].g);
      c.arrows = [-1, 0, 1].map(d => { const o = this.K.arrow(); o.position.set(d * 8, 0.07, d ? 0 : -9); o.rotation.y = -d * Math.PI / 2; g.add(o); return { d, o }; });
      g.position.z = -i * TILE; R.g.add(g); R.tiles.set(i, g);
    }
  }
  /* The next place is made ready one piece at a time, so nothing halts. */
  prepare() {
    for (const n of [1, 2]) { const p = this.place(this.next().n + n); for (const low of [false, true]) for (let k = 0; k < (low ? 2 : 4); k++) if (!this.shelf.has(p.id + k + low)) { this.strip(p, k, low); return; } }
  }

  /* ---------- the two buttons ---------- */

  setPhase(p) { this.phase = p; this.el.root.dataset.phase = p; this.idle = 0; this.el.again.hidden = p !== 'again'; if (p !== 'crash' && p !== 'again') this.el.boom.hidden = true; }
  setGo(on) { this.go = on; this.el.go.setAttribute('aria-pressed', on); this.el.stop.setAttribute('aria-pressed', !on); this.idle = 0; this.el.go.classList.remove('ready'); }
  /* What the voice says: always why the car stops or goes (the owner's wish). Far from a crossing only Stop and Go. */
  why(on, c = this.next()) {
    const d = c.X - LINE - this.nose - this.s, light = c.kind === 'light';
    if (this.turning || d > 16 || d < -3 || on !== this.legal(c)) return on ? 'Go' : 'Stop';
    return light ? on ? 'Green light, go' : 'Red light, stop' : on ? 'No cars, go' : 'Stop sign, stop';
  }
  press(on) {
    if (this.phase !== 'drive' || (on ? this.go : !this.go && !this.wish)) return;
    Sound.click(); this.wish = on; const c = this.next(), d = c.X - LINE - 0.6 - this.nose - this.s;
    // the autopilot does not go at a red light: it goes by itself when it is free
    if (on && this.auto && !this.legal(c) && d < 1 && !this.turning) { this.held = true; this.on.say(this.why(false)); this.el.stop.classList.remove('nod'); void this.el.stop.offsetWidth; this.el.stop.classList.add('nod'); return; }
    const was = this.go; this.held = false; this.setGo(on); if (on || was) this.on.say(this.why(on));
    if (on) return;
    // at the right moment the car stops just at the line; else it brakes softly
    this.dec = !this.legal(c) && d > 2.2 && d < 13 ? Math.max(3, this.v * this.v / 2 / d) : 8;
  }
  showAuto() { this.el.auto.setAttribute('aria-pressed', this.auto); }
  setAuto(on) {
    if (this.phase !== 'drive') return;
    Sound.click(); this.auto = on; if (!on && this.held) this.wish = false; this.held = false; this.showAuto(); this.on.say(on ? 'Autopilot on' : 'Autopilot off'); this.keep();
    if (on && !this.go) this.wish = true, this.held = true;      // it looks whether it may go, and goes
  }
  keep() { this.saved = { ...this.saved, auto: this.auto }; this.on.save(this.saved); }
  /* Stops in time at the line, and goes on when it is free. */
  pilot(c) {
    if (!this.auto || this.phase !== 'drive' || this.turning) return;
    const d = c.X - LINE - 0.6 - this.nose - this.s;
    if (this.legal(c)) { if (this.held) { this.held = false; if (this.wish) { this.setGo(true); this.on.say(this.why(true)); } } return; }
    if (this.go && d < this.v * this.v / 2 / 5.5 + 0.3) {
      if (d < -2.2) { c.clear = true; return; }      // already on the crossing: nobody else comes
      this.held = true; this.setGo(false); this.on.say(this.why(false));
    } else if (this.held && !this.go && this.v < 0.05 && d > 3) { this.held = false; this.setGo(true); }
    if (this.held) this.dec = Math.min(30, Math.max(2.5, this.v * this.v / 2 / Math.max(0.06, d)));
  }
  /* A touch on a road: there the car turns at the next crossing. Everything beside the own road counts as the road on that side: a small finger need not hit exactly. */
  touch(e) {
    if (this.phase !== 'drive' && this.phase !== 'ask') return;
    const a = this.el.canvas.getBoundingClientRect(), T = this.T, hit = new T.Vector3(), nx = (e.clientX - a.left) / a.width * 2 - 1;
    this.ray.setFromCamera(new T.Vector2(nx, 1 - (e.clientY - a.top) / a.height * 2), this.camera);
    if (this.ray.ray.intersectSphere(new T.Sphere(new T.Vector3(LANE_X, 0.8, 0), Math.max(2, this.nose * 0.8)), hit)) { for (const f of [392, 494]) Sound.tone('triangle', f, f * 0.99, 0, 0.32, 0.13); return; }      // its horn
    if (this.phase !== 'drive') return;
    const x = this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), hit) ? hit.x : nx * 20;
    this.choose(Math.abs(x) < 4.6 ? 0 : Math.sign(x));
    if (this.auto && !this.go && !this.held) this.press(true);
  }
  choose(dir) {
    const c = this.next(); Sound.click(); this.idle = 0;
    // too late for this crossing: it counts for the next one
    if (this.turning || this.s > c.X - TURN[1].from) { this.later = dir; if (dir) this.on.say(TURN[dir].say); return; }
    if (dir && dir !== c.dir) { this.on.say(TURN[dir].say); this.told = performance.now(); }
    c.dir = dir;
  }
  motor(on) { Builder.prototype.motor.call(this, on); }

  /* ---------- the crossings ---------- */

  legal(c) { return c.light === 'g' || c.light === 'y' || c.clear; }
  /* So far from the middle of a crossing a car is out of the picture: there it comes and goes. */
  edge(c) { return Math.min(110, Math.max(0, c.X - this.s + this.view.back) * Math.tan(this.camera.fov / 2 * RAD) * this.camera.aspect + 6); }
  newCar(c, dir, q) {
    const k = Math.random() < 0.12 ? 6 : Math.floor(Math.random() * 6), o = this.K.others[k].clone(), half = this.K.others[k].userData.half;
    o.rotation.y = dir > 0 ? 0 : Math.PI; o.position.z = -(c.X - dir * LANE_X); c.road.g.add(o);
    const car = { o, dir, q, half, v: this.view.speed }; c.cars.push(car); return car;
  }
  /* How long the own car needs for a way of d. */
  eta(d) {
    if (d <= 0) return 0;
    if (!this.go) { const x = Math.max(0, this.v * this.v - 2 * this.dec * d); return (this.v - Math.sqrt(x)) / this.dec; }
    const V = this.view.speed, a = 4.5, up = Math.max(0, (V * V - this.v * this.v) / 2 / a);
    return d < up ? (Math.sqrt(this.v * this.v + 2 * a * d) - this.v) / a : Math.max(0, V - this.v) / a + (d - up) / V;
  }
  /* The car that is to hit: it comes so that both are there at the same time. If the child stops, it just drives past. */
  hunt(c) {
    const end = this.go ? 1e9 : this.s + this.v * this.v / 2 / this.dec, open = dir => { const lane = c.X - dir * LANE_X; return end + this.nose > lane - HALF_W + 0.1 && this.s - this.nose < lane + HALF_W - 0.1; };
    if (this.phase !== 'drive' || this.legal(c) || (c.hunter && !open(c.hunter.dir))) c.hunter = null;
    if (this.phase !== 'drive' || this.legal(c) || c.turned) return;
    const when = dir => this.eta(Math.min(c.X - dir * LANE_X, end - 0.02) - this.s), aim = (dir, half) => dir > 0 ? LANE_X - HALF_W - half : -(LANE_X + HALF_W + half);
    if (!c.hunter) {
      const dirs = [1, -1].filter(d => open(d) && when(d) < 4);
      if (!dirs.length) return;
      let best = null, near = 1e9;
      for (const o of c.cars) if (dirs.includes(o.dir)) { const v = (aim(o.dir, o.half) - o.q) / Math.max(0.2, when(o.dir)); if (v > 5 && v < 15 && Math.abs(v - 9) < near) { near = Math.abs(v - 9); best = o; } }
      if (!best) { const dir = dirs[Math.floor(Math.random() * dirs.length)]; best = this.newCar(c, dir, 0); best.q = aim(dir, best.half) - Math.max(this.edge(c), 9 * when(dir)); }
      c.hunter = best;
    }
    const h = c.hunter, left = aim(h.dir, h.half) - h.q, t = when(h.dir);
    h.want = Math.min(42, left / Math.max(0.03, t));
    return { h, left, t };
  }
  cars_(c, dt) {
    const V = this.view.speed, ahead = c.X - this.s, front = ahead - LINE - this.nose, still = this.v < 0.05 && !this.go, free = this.legal(c);
    if (!c.awake && ahead < this.view.far + 20) { c.awake = true; if (free) for (const d of [1, -1]) this.newCar(c, d, -LINE - 2.4 - 1); else for (const [d, q] of [[1, -34], [-1, -20], [1, -6], [-1, 14]]) this.newCar(c, d, q); }
    if (!c.awake) return;
    // green ends after half a minute, but not right before a car that is coming, nor when it is past the line
    if (this.phase === 'drive' && !c.passed && !c.clear && ahead < this.view.far && (c.light === 'g' || c.light === 'y')) {
      c.lit += dt;
      if (c.light === 'g' && c.lit > GREEN && front > 0 && !(this.go && front < 45)) { c.light = 'y'; c.lit = 0; this.el.go.classList.remove('ready'); }
      else if (c.light === 'y' && c.lit > YELLOW) { if (front <= 0) c.clear = true; else Object.assign(c, { green: false, waiting: false, seen: 0, pause: 0, t: 0.5, hold: 5 }); c.light = 'r'; c.lit = 0; }
    }
    // the child has stopped: two more pass, then it is free
    if (!c.passed && !free && this.phase === 'drive' && still && (c.kind === 'light' ? front < 45 : front < 22)) c.waiting = true;
    const coming = c.cars.filter(o => o.q < 5).length;
    if (!free) c.hold -= dt;      // red again: at least five seconds
    if (c.waiting && !free && still && c.seen > 1 && !coming && c.hold <= 0) { c.pause = (c.pause || 0) + dt; if (c.pause > 0.5) { c.pause = 0; if (c.kind === 'light') { c.light = 'g'; c.lit = 0; Sound.tone('sine', 660, 660, 0, 0.25, 0.08); Sound.tone('sine', 880, 880, 0.14, 0.35, 0.08); } else c.clear = true; } }
    if (!free && this.phase === 'drive' && (c.t -= dt) <= 0 && !(c.waiting && c.seen + coming > 1)) { const d = Math.random() < 0.5 ? 1 : -1, from = -Math.max(40, this.edge(c)); if (!c.cars.some(o => o.dir === d && o.q < from + 10)) this.newCar(c, d, from); c.t = 1.5 + Math.random() * 2; }
    if (c.passed && !c.turned && ahead < -LINE - this.nose - 2) c.open = true;
    const plot = this.hunt(c);
    for (const dir of [1, -1]) {
      const list = c.cars.filter(o => o.dir === dir).sort((a, b) => b.q - a.q);
      list.forEach((o, i) => {
        let want = V;
        if (o === c.hunter) want = o.want; else if (c.hunter && c.hunter.dir === dir && o.q > c.hunter.q) want = Math.max(V, c.hunter.v);
        else {
          let room = 1e9;
          if (c.light && free && !c.open && o.q + o.half < -LINE + 0.3) room = -LINE - 0.4 - o.half - o.q;
          if (this.phase !== 'drive' && this.phase !== 'ask' && c === this.at && o.q < 0) room = o.q < -9 ? Math.min(room, -9 - o.q) : 0;
          if (i) room = Math.min(room, list[i - 1].q - list[i - 1].half - o.half - 1.4 - o.q);
          want = Math.min(want, Math.sqrt(2 * 7 * Math.max(0, room)));
        }
        if (o.wreck) return;
        o.v = o === c.hunter ? (plot && plot.t < 0.6 ? want : o.v + (want - o.v) * Math.min(1, dt * 7)) : want < o.v ? Math.max(want, o.v - 24 * dt) : Math.min(want, o.v + 6 * dt);
        const was = o.q; o.q += o.v * dt;
        if (was <= 2 && o.q > 2 && c.waiting) c.seen++;
      });
    }
    // the moment
    if (plot && this.phase === 'drive') { const lane = c.X - plot.h.dir * LANE_X, over = Math.abs(this.s - lane) < this.nose + HALF_W - 0.15, left = (plot.h.dir > 0 ? LANE_X - HALF_W : -(LANE_X + HALF_W)) - plot.h.half - plot.h.q; if (over && left < 0.05) this.crash(c, plot.h, left); }
    for (const o of c.cars) if (!o.wreck) o.o.position.x = o.dir * o.q;
    // or the child drives into a car that is just passing
    if (this.phase === 'drive' && !c.turned && Math.abs(ahead) < 6) { const o = c.cars.find(o => Math.abs(this.s - c.X + o.dir * LANE_X) < this.nose + HALF_W - 0.1 && Math.abs(o.dir * o.q - LANE_X) < HALF_W + o.half - 0.1); if (o) this.crash(c, o, 0, true); }
    for (const o of c.cars.filter(o => o.q > Math.max(50, this.edge(c)))) { o.o.removeFromParent(); c.cars.splice(c.cars.indexOf(o), 1); }
    if (c.light) { const set = this.K.lamps[c.n % 3]; for (const k of 'ryg') set[k].emissiveIntensity = k === c.light ? 0.95 : 0; }
  }

  /* bow: the own car has hit the other one, not the other way round. Both stop at once and are pushed off their way; the cars stay whole. */
  crash(c, h, left, bow) {
    h.q += left; h.wreck = true; h.v = 0; this.at = c; c.hunter = null;
    this.setPhase('crash'); this.setGo(false); this.v = 0; this.motor(false);
    const T = this.T, z0 = h.o.position.z, x0 = h.dir * h.q, turn = h.o.rotation.y, s0 = this.s, point = new T.Vector3(h.dir > 0 ? LANE_X - HALF_W : LANE_X + HALF_W, 1.4, 0).project(this.camera);
    this.el.boom.hidden = false; this.el.boom.style.left = Math.max(26, Math.min(74, (point.x + 1) * 50)) + '%'; this.el.boom.style.top = Math.max(44, (1 - point.y) * 50) + '%';
    // soft: a thud, a small rattle, and a slide down
    Sound.tone('sine', 150, 48, 0, 0.32, 0.55); Sound.tone('triangle', 320, 90, 0, 0.16, 0.25); [0.12, 0.2, 0.3].forEach((t, i) => Sound.tone('triangle', 620 - i * 110, 420 - i * 80, t, 0.07, 0.09)); Sound.tone('sine', 520, 170, 0.36, 0.5, 0.1);
    this.tween(0.75, t => {
      const k = 1 - (1 - t) ** 3, hop = Math.sin(Math.PI * Math.min(1, t * 1.6));
      this.pose(h.dir * (bow ? 0.3 : 1.5) * k, h.dir * (bow ? 0.22 : -0.42) * k, 0.28 * hop, h.dir * 0.1 * hop);
      this.s = s0 + (bow ? -0.8 : 0.7) * k;
      h.o.position.set(x0 + h.dir * (bow ? 0.4 : -0.9) * k, 0.2 * hop, z0 - (bow ? 1.1 : 0.5) * k); h.o.rotation.y = turn + h.dir * 0.3 * k;
      this.shake = 0.35 * (1 - t) ** 2;
    }, () => { this.shake = 0; });
    this.tween(0.45, () => {}, () => this.on.say('Crash'));
    this.tween(2, () => {}, () => { this.setPhase('again'); this.on.say('Start again'); });
  }
  /* The same crossing once more. */
  again() {
    if (this.phase !== 'again') return;
    const c = this.at; this.at = null; this.tweens.clear();
    this.fresh(c); this.s = c.X - 48; this.v = 0; this.pose(); this.lay();
    this.el.canvas.classList.remove('fade'); void this.el.canvas.offsetWidth; this.el.canvas.classList.add('fade');
    this.setPhase('drive'); this.setGo(false); this.wish = this.held = this.auto;
  }
  pose(x = 0, turn = 0, up = 0, roll = 0) { this.off = turn; this.hero.position.set(LANE_X + x, up, 0); this.hero.rotation.set(0, Math.PI / 2 + turn, 0); this.body.rotation.x = roll; }

  /* ---------- the bend ---------- */

  /* From here the ways ahead belong to the side street. */
  bend(c) {
    const dir = c.dir, b = TURN[dir], R = c.sides[dir];
    this.turning = { ...b, c, dir, road: R, long: b.r * Math.PI / 2, d: this.s - (c.X - b.from) }; c.turned = true;
    this.ways.length = this.ways.indexOf(c) + 1; this.plan();
    for (const [i, t] of R.tiles) if (i - c.i > 2) { t.removeFromParent(); R.tiles.delete(i); }      // these are out of the picture now, and are laid anew with the crossings
    if (!this.told || performance.now() - this.told > 2500) this.on.say(b.say);
  }
  /* The bend is done: the side street becomes the road, and the whole world turns by 90 degrees together with the camera. */
  turned() {
    const { c, dir, road: R, d, long, from } = this.turning, a = -dir * Math.PI / 2, O = this.road, X = c.X;
    this.old?.g.removeFromParent(); this.old = O; R.g.removeFromParent(); this.world.add(R.g); R.main = true;
    R.g.rotation.y = 0; R.g.position.set(0, 0.006, 0); R.g.traverse(o => { if (o.userData.lawn && o.parent.parent === R.g) o.scale.x = 1; });
    O.g.rotation.y = -a; O.g.position.set(-X * Math.sin(a), 0, -X + X * Math.cos(a)); O.end = X;
    this.road = R; this.turning = null; this.s = X + from + d - long; this.yaw = 0; this.cam -= a;
  }
  /* Where the own car is on the road, and the world so that it is always at the same place of the picture. The camera follows a bend a little later. */
  stand(dt) {
    const t = this.turning; let x = LANE_X, z = -this.s; this.yaw = 0;
    if (t) { const a = Math.min(1, t.d / t.long) * Math.PI / 2; this.yaw = -t.dir * a; x = LANE_X + t.dir * t.r * (1 - Math.cos(a)); z = -t.c.X + t.from - t.r * Math.sin(a); }
    if (this.old && this.s > this.old.end + 34) { this.old.g.removeFromParent(); this.old = null; this.road.g.position.y = 0; }
    const W = 3.4; for (let i = 0; i < 2; i++) { this.swing += (W * W * (this.yaw - this.cam) - 2 * W * this.swing) * dt / 2; this.cam += this.swing * dt / 2; }
    const q = -this.cam, sin = Math.sin(q), cos = Math.cos(q);
    this.world.rotation.y = q; this.world.position.set(LANE_X - (x * cos + z * sin), 0, -(-x * sin + z * cos));
    this.hero.rotation.y = Math.PI / 2 + (this.off || 0) + this.yaw - this.cam;
  }

  /* ---------- more, or stop? ---------- */

  ask() { this.wish = this.held = false; this.setGo(false); this.dec = 8; this.setPhase('ask'); this.stopSway = swayInTurn(this.el.more, this.on.say); }
  stopAsking() { this.stopSway?.(); this.stopSway = null; }
  answer(more) {
    if (this.phase !== 'ask') return;
    this.stopAsking(); this.time = 0;
    if (more) { this.setPhase('drive'); this.wish = true; this.setGo(true); } else this.on.home();
  }

  /* ---------- every frame ---------- */

  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); return t; }
  resize() {
    if (!this.renderer || !this.isOpen) return;
    const w = this.el.desk.clientWidth, h = this.el.desk.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(Math.min(this.sharp, devicePixelRatio || 1)); this.renderer.setSize(w, h, false);
    this.look();
  }
  /* Where the camera is. Upright it opens wider, so that the side street can still be seen. */
  look() {
    const v = this.view, k = this.camera, f = this.scene.fog, a = this.w / this.h, q = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    k.aspect = a; k.fov = 2 / RAD * Math.atan(Math.max(Math.tan(v.lens / 2 * RAD), 0.4 / a)); k.far = v.far + 60; k.updateProjectionMatrix();
    k.position.set(0.9 + q, v.up + q, v.back); k.lookAt(0.9 + q, 0.5, -v.ahead);
    f.near = v.far * 0.55; f.far = v.far;
  }
  setView(view) { Object.assign(this.view, view); if (this.renderer && this.phase) { this.look(); this.lay(); } }

  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t));
    const real = now - (this.last || now), dt = Math.min(0.05, real / 1000);
    this.last = now;
    if (this.lost || !this.w || !this.phase) return;
    if (real > 40 && real < 400) this.slow++; else if (this.slow) this.slow -= 0.25;
    if (this.slow > 50 && this.sharp > 1) { this.sharp -= 0.5; this.slow = 0; this.resize(); }      // a tired tablet: fewer points
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
    this.frames = (this.frames || 0) + 1; if (now - (this.since || 0) > 1000) { this.fps = Math.round(this.frames * 1000 / (now - (this.since || now - 1000))); this.frames = 0; this.since = now; }
  }
  step(dt) {
    for (const t of [...this.tweens]) {
      if (!this.tweens.has(t)) continue;
      t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at);
      if (t.at >= 1) { this.tweens.delete(t); t.end?.(); }
    }
    const was = this.v, c0 = this.next();
    if (this.phase === 'drive' || this.phase === 'ask') {
      this.pilot(c0);
      let V = this.view.speed; const t = this.turning, b = TURN[c0.dir];
      if (t) V = Math.min(V, t.v); else if (b && !c0.turned && (this.auto || this.legal(c0))) V = Math.min(V, Math.sqrt(b.v * b.v + 9 * Math.max(0, c0.X - b.from - this.s)));      // slower before the bend
      this.v = this.go ? (this.v > V ? Math.max(V, this.v - 8 * dt) : Math.min(V, this.v + 4.5 * dt)) : Math.max(0, this.v - this.dec * dt);
      const way = (was + this.v) / 2 * dt;
      if (t) { t.d += way; this.s = t.c.X + t.from * (2 * t.d / t.long - 1); if (t.d >= t.long) this.turned(); } else { this.s += way; if (b && !c0.turned && this.phase === 'drive' && this.legal(c0) && this.s >= c0.X - b.from) this.bend(c0); }
    }
    this.stand(dt);
    if (!this.turning && this.s - this.nose > c0.X + LANE_X + HALF_W && this.phase === 'drive') { c0.passed = true; this.saved = { n: c0.n + 1, auto: this.auto }; this.on.save(this.saved); this.next().dir = this.later; this.later = 0; }
    this.plan(); this.lay(); this.prepare();
    for (const c of this.ways) this.cars_(c, dt);

    // the own car: wheels, a nod when it brakes, brake lights, motor
    this.gone = (this.gone || 0) + (was + this.v) / 2 * dt; for (const [w, q] of this.own.wheels) w.rotation.z = -this.gone / q;
    const now = performance.now() / 1000, on = Math.floor(now * 3) % 2, dir = this.turning ? this.turning.dir : c0.passed || c0.turned ? 0 : c0.dir, F = this.own.F; this.blink[0].visible = dir === 1 && !on; this.blink[1].visible = dir === -1 && !on;
    if (F) { const f = Math.floor(now * 5) % 2, P = this.own.parts; F.X.flashR.emissiveIntensity = f ? 2.2 : 0.25; F.X.flashB.emissiveIntensity = f ? 0.25 : 2.2; F.X.flashO.emissiveIntensity = f ? 1.8 : 0.25; if (P.propeller) P.propeller.rotation.y += dt * (2 + this.v * 1.5); if (P.dish) P.dish.rotation.y += dt; if (P.drum) P.drum.rotation.y += dt * 1.2; }
    // side streets in the thick of the fog, or behind, are not drawn: that is half of the work
    for (const w of this.ways) if (w.sides) for (const d of [1, -1]) { const S = w.sides[d], far = w.X - this.s; if (S !== this.road && !(this.turning && this.turning.road === S)) S.g.visible = far < 72 && far > (w.turned ? -17 : -14); }
    for (const w of this.ways) for (const a of w.arrows || []) { const near = w === this.next() && !this.turning && this.s < w.X - 4 && w.X - this.s < 62; a.o.visible = near; a.o.material = a.d === w.dir ? this.K.bright : this.K.pale; a.o.scale.setScalar(a.d === w.dir ? 1.12 + 0.14 * Math.sin(now * 6) : 1); }
    const nod = dt ? (this.v - was) / dt : 0; this.nod = (this.nod || 0) + (Math.max(-9, Math.min(5, nod)) * 0.0045 - (this.nod || 0)) * Math.min(1, dt * 7); this.body.rotation.z = this.phase === 'crash' ? 0 : this.nod;
    for (const m of this.own.tails) m.emissiveIntensity = this.go ? 0.15 : 1.6;
    const loud = this.v > 0.1 || this.go;
    if (loud !== !!this.engine && !document.hidden) this.motor(loud);
    if (this.engine) { const t = Sound.ctx.currentTime, f = 40 + this.v * 4.2; this.engine.a.frequency.setTargetAtTime(f, t, 0.08); this.engine.b.frequency.setTargetAtTime(f * 1.5, t, 0.08); this.engine.f.frequency.setTargetAtTime(200 + this.v * 28, t, 0.08); this.engine.g.gain.setTargetAtTime(0.13, t, 0.2); }

    const c = this.next(), P = this.place(this.s > c.X - 36 || c.n === this.n0 ? c.n : c.n - 1), sky = this.sky ||= new this.T.Color(), k = 1 - Math.exp(-dt * 0.9);
    sky.set(P.sky); this.scene.background.lerp(sky, k); this.scene.fog.color.copy(this.scene.background);
    if (this.phase === 'drive') {
      this.time += dt; this.idle += dt;
      // it may go, but has been standing for a while: the button moves
      if (!this.go && !this.held && this.v === 0 && !this.el.go.classList.contains('ready') && this.idle > (this.legal(c) ? 7 : this.time < 12 ? 1.5 : 1e9) && c.light !== 'y' && (this.legal(c) || !c.waiting)) this.el.go.classList.add('ready');
      const last = this.ways.filter(w => w.passed).pop();
      if (this.time > DRIVE_STOP && !this.turning && this.v > 1 && c.X - this.s > 34 && (!last || this.s - last.X > 10)) this.ask();
    }
    if (this.shake || this.shaken) { this.look(); this.shaken = !!this.shake; }
  }
}
