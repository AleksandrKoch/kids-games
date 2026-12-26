/* The city game: a crane sets blocks as on the picture, every finished house stays, and the city grows.
   Cars drive on the streets and wait at the traffic lights. One block is one unit; x right, y up, z towards the viewer. */

const CITY_LEVELS = [
  { name: 'With light', count: [4, 6], light: true },      // the place of the block glows
  { name: 'No light', count: [8, 12] },
  { name: 'Tall house', count: [13, 18], front: true },     // the picture shows only the front
  { name: 'Free play', free: true },
];
const CP = 7, C_COLS = 6, C_ROWS = 5;            // the size of a plot with its streets, and the plots of a district
const CITY_STOP = 3;                               // after so many houses the game asks: more, or stop?
const WALLS = ['brick', 'cream', 'teal', 'yellow', 'blue', 'pink', 'mint'], ROOFS = ['red', 'navy', 'purple', 'green'];
const FREE_SIZE = { w: 3, d: 2, h: 6 };
/* A district is one place; the next one looks different. */
const DISTRICTS = [
  { ground: '#7fcf5e', park: '#6abf4b', plot: '#a5dd86', trees: ['tree', 'tree', 'pine', 'bush'] },
  { ground: '#eef5fa', park: '#ffffff', plot: '#dfeaf2', trees: ['snowpine', 'snowpine', 'snowman'] },
  { ground: '#f0cf8b', park: '#e2c274', plot: '#f7e0ab', trees: ['palm', 'cactus', 'palm', 'rock'] },
  { ground: '#8fbf6a', park: '#79ad55', plot: '#b2d692', trees: ['pine', 'pine', 'rock', 'bush'] },
];

/* A house by chance: { w, d, cells: [[x, y, z, 'w|b|d|r|f', colour]] } in the order in which it can be built.
   The back row has the colours of the front row, so the picture tells everything. */
function planHouse(seed, level) {
  const rnd = trainRandom(seed), { count: [min, max], front } = CITY_LEVELS[level];
  for (;;) {
    const w = level === 2 ? 3 : rnd.int(2, 3), d = level && rnd() < (front ? 0.6 : 0.4) ? 2 : 1, top = level ? rnd.int(2, 5) : rnd.int(1, 2);
    const heights = Array.from({ length: w }, () => level && rnd() < 0.45 ? rnd.int(1, top) : top), n = heights.reduce((s, h) => s + (h + 1) * d, 0);
    if (n < min || n > max) continue;
    const bag = [...WALLS], cs = Array.from({ length: level === 2 ? 3 : level ? 2 : rnd.int(1, 2) }, () => bag.splice(rnd.int(0, bag.length - 1), 1)[0]), pattern = rnd.int(0, 4), k = cs.length;
    const color = (x, y) => cs[pattern === 0 ? y % k : pattern === 1 ? x % k : pattern === 2 ? (x + y) % k : pattern === 3 ? (y ? 1 + y % (k - 1 || 1) : 0) % k : (x === w >> 1 ? 0 : 1 + y % (k - 1 || 1)) % k];
    const door = rnd.int(0, w - 1), roof = [rnd() < 0.65 ? 'r' : 'f', rnd.pick(ROOFS)], balcony = rnd.pick(cs), cells = [];
    for (let y = 0; y <= top; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      if (y > heights[x]) continue;
      if (y === heights[x]) { cells.push([x, y, z, ...roof]); continue; }
      const c = color(x, y), first = z === d - 1;
      cells.push([x, y, z, first && !y && x === door ? 'd' : first && y && c === balcony && (x + y) % 2 ? 'b' : 'w', c]);
    }
    if (new Set(cells.map(c => c[3] + c[4])).size > 6) continue;
    return { w, d, cells };
  }
}
/* The plots of a district from the back to the front, so that no finished house stands before the new one. */
function districtPlots(n) {
  const rnd = trainRandom(n * 17 + 3), list = [];
  for (let r = 0; r < C_ROWS; r++) { const park = rnd.int(0, C_COLS - 1); for (let i = 0; i < C_COLS; i++) { const c = r % 2 ? C_COLS - 1 - i : i; list.push({ c, r, park: c === park, x: (c - (C_COLS - 1) / 2) * CP, z: (r - (C_ROWS - 1) / 2) * CP }); } }
  return list;
}

/* ---------- traffic ---------- */

/* Streets lie between the plots; crossings i = 0..6, j = 0..5. Directions: 0 right, 1 near, 2 left, 3 far. Cars keep to the
   right side. A car turns left only where nobody can come towards it, so with the lights no two ways ever cross. */
const LANE = 0.42, BOX = 1.25, EDGE = CP - 2 * BOX, CAR_V = 2, HALT = 0.5;
const LIGHT = { green: 5, yellow: 1.3, red: 1.2 };      // red: both ways wait until the crossing is empty
class Traffic {
  constructor(seed, cars) {
    this.t = 0; this.rnd = trainRandom(seed); this.cars = [];
    for (let k = 0; this.cars.length < cars && k < 400; k++) {
      const i = this.rnd.int(0, C_COLS), j = this.rnd.int(0, C_ROWS), d = this.rnd.int(0, 3), s = this.rnd.int(0, 1) * 1.9 + 0.9;
      if (!this.open(i, j, d) || this.cars.some(c => c.i === i && c.j === j && c.d === d && Math.abs(c.s - s) < 1.8)) continue;
      const c = { i, j, d, s, v: 0, turning: false, look: this.rnd.int(0, 29) };
      this.cars.push(c); this.choose(c);
    }
  }
  open(i, j, d) { const a = i + SIDE_C[d], b = j + SIDE_R[d]; return i >= 0 && j >= 0 && i <= C_COLS && j <= C_ROWS && a >= 0 && b >= 0 && a <= C_COLS && b <= C_ROWS; }
  /* A light stands where at least three streets meet. */
  hasLight(i, j) { return [0, 1, 2, 3].filter(d => this.open(i, j, d)).length > 2; }
  /* 'g', 'y' or 'r' for cars that come in direction d. Neighbouring crossings change by turns. */
  light(i, j, d) {
    const half = LIGHT.green + LIGHT.yellow + LIGHT.red, t = (this.t + ((i + j) % 2 + d % 2) * half) % (2 * half);
    return t < LIGHT.green ? 'g' : t < LIGHT.green + LIGHT.yellow ? 'y' : 'r';
  }
  /* A car is on the street from crossing i, j in direction d, or turning from it into direction to at the crossing ci, cj. */
  choose(c) {
    c.ci = c.i + SIDE_C[c.d]; c.cj = c.j + SIDE_R[c.d];
    const right = (c.d + 1) % 4, left = (c.d + 3) % 4, ways = [c.d, c.d, right].filter(d => this.open(c.ci, c.cj, d));
    if (this.open(c.ci, c.cj, left) && !this.open(c.ci, c.cj, c.d)) ways.push(left, left);      // no street ahead: nobody comes from there
    c.to = this.rnd.pick(ways);
    c.len = c.to === c.d ? 2 * BOX : Math.PI / 2 * (c.to === right ? BOX - LANE : BOX + LANE);
  }
  step(dt) {
    this.t += dt;
    for (const c of this.cars) {
      let free = 1e9;
      const gap = 1.75;
      for (const o of this.cars) {
        if (o === c) continue;
        const same = o.i === c.i && o.j === c.j && o.d === c.d;
        if (!c.turning) {
          if (same && !o.turning && o.s > c.s) free = Math.min(free, o.s - c.s - gap);
          if (same && o.turning) free = Math.min(free, EDGE - c.s + o.s - gap);
        } else {
          if (!o.turning && o.i === c.ci && o.j === c.cj && o.d === c.to) free = Math.min(free, c.len - c.s + o.s - gap);
          if (same && o.turning && o.s > c.s) free = Math.min(free, o.s - c.s - gap);
        }
      }
      if (!c.turning) {
        const stop = EDGE - HALT - c.s, busy = this.cars.some(o => o !== c && ((o.turning && o.ci === c.ci && o.cj === c.cj && o.to === c.to && o.d !== c.d) || (!o.turning && o.i === c.ci && o.j === c.cj && o.d === c.to && o.s < 1.9)));
        const l = this.hasLight(c.ci, c.cj) ? this.light(c.ci, c.cj, c.d) : 'g';
        if (c.v < 0.8 && stop <= -0.05 && l === 'r') free = 0;      // stopped a little too far on: it waits all the same
        if (stop > -0.05 && (busy || l === 'r' || (l === 'y' && (c.v < 1.2 || stop > c.v * c.v / 7)))) free = Math.min(free, stop);
      }
      c.v = Math.max(0, Math.min(c.v + 2.2 * dt, c.turning && c.to !== c.d ? 1.5 : CAR_V, Math.sqrt(2 * 3 * Math.max(0, free))));
      c.s += Math.min(c.v * dt, Math.max(0, free));
      if (!c.turning && c.s >= EDGE) { c.s -= EDGE; c.turning = true; }
      else if (c.turning && c.s >= c.len) { c.s -= c.len; c.turning = false; c.i = c.ci; c.j = c.cj; c.d = c.to; this.choose(c); }
    }
  }
  /* Where a car stands, and where it looks. */
  where(c) {
    const X = i => (i - C_COLS / 2) * CP, Z = j => (j - C_ROWS / 2) * CP, dx = SIDE_C[c.d], dz = SIDE_R[c.d], rx = -dz, rz = dx;      // r: to the right of the way
    if (!c.turning) { const k = BOX + c.s; return { x: X(c.i) + dx * k + rx * LANE, z: Z(c.j) + dz * k + rz * LANE, dx, dz }; }
    const x = X(c.ci) + rx * LANE - dx * BOX, z = Z(c.cj) + rz * LANE - dz * BOX;
    if (c.to === c.d) return { x: x + dx * c.s, z: z + dz * c.s, dx, dz };
    const side = c.to === (c.d + 1) % 4 ? 1 : -1, R = side > 0 ? BOX - LANE : BOX + LANE, a = c.s / R, sin = Math.sin(a), cos = Math.cos(a);
    return { x: x + dx * R * sin + rx * side * R * (1 - cos), z: z + dz * R * sin + rz * side * R * (1 - cos), dx: dx * cos + rx * side * sin, dz: dz * cos + rz * side * sin };
  }
}

/* ---------- the models ---------- */

function cityModels(T, kit) {
  const K = trainModels(T, kit), { M, B, ball, group, mesh, merge } = K, { slab, std } = kit;
  const X = { brick: M.brick, cream: M.cream, teal: M.teal, yellow: std('#ffd25a', 0.7), blue: std('#6ea8f0', 0.7), pink: std('#ff9cc0', 0.7), mint: std('#9bdcb0', 0.7), red: M.roof, navy: M.blue, purple: M.purple, green: M.green, dirt: std('#d9b27c', 1), crane: std('#ffb400', 0.45) };
  const rod = (r, h, m, x, y, z, n = 14) => mesh(new T.CylinderGeometry(r, r, h, n), m, x, y, z);
  /* w window, b balcony, d door, r roof, f flat roof. far: a plain one for the finished city. */
  const block = (k, color, far = false, lit = false) => {
    const g = group(), q = far ? 0 : 0.05, m = X[color], z = 0.49;
    if (k === 'r') { g.add(mesh(slab([[-0.56, 0, 0.03], [0.56, 0, 0.03], [0, 0.72, 0.05]], -0.5, 0.5, far ? 0 : 0.03).rotateY(Math.PI / 2), m)); return g; }
    if (k === 'f') { g.add(B(1.03, 0.2, 1.03, m, 0, 0.1, 0, q), B(0.8, 0.06, 0.8, M.stone, 0, 0.2, 0, 0)); return g; }
    g.add(B(0.98, 0.98, 0.98, m, 0, 0.49, 0, q));
    for (let s = 0; s < (far ? 2 : 4); s++) {
      const h = group();
      if (k === 'd' && !s) h.add(B(0.5, 0.78, 0.05, M.brown, 0, 0.4, z, 0), B(0.62, 0.09, 0.14, M.white, 0, 0.84, z + 0.02, 0), ball(0.035, M.yellow, 0.16, 0.4, z + 0.05));
      else h.add(B(0.56, 0.56, 0.05, M.white, 0, 0.54, z, 0), B(0.44, 0.44, 0.06, lit ? M.yellow : M.glass, 0, 0.54, z + 0.004, 0), B(0.04, 0.44, 0.07, M.white, 0, 0.54, z + 0.004, 0));
      if (k === 'b' && !s) h.add(B(0.8, 0.06, 0.3, M.white, 0, 0.2, z + 0.15, 0), B(0.8, 0.05, 0.04, M.red, 0, 0.46, z + 0.28, 0), ...[-0.36, -0.12, 0.12, 0.36].map(x => B(0.04, 0.26, 0.04, M.red, x, 0.33, z + 0.28, 0)));
      h.rotation.y = s * Math.PI / 2; g.add(h);
    }
    return g;
  };
  const house = (h, far, lit = false) => { const g = group(); for (const [x, y, z, k, c] of h.cells) { const o = block(k, c, far, lit && (x * 3 + y * 5 + z) % 4 < 2); o.position.set(x - (h.w - 1) / 2, y, z - (h.d - 1) / 2); g.add(o); } return merge(g); };

  const beam = (a, b, t = 0.07, m = X.crane) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), o = B(t, t, p.distanceTo(q), m, 0, 0, 0, 0); o.position.copy(p).lerp(q, 0.5); o.lookAt(q); return o; };
  const crane = (h, out) => {
    const s = 0.28, mast = group(B(1.3, 0.3, 1.3, M.stone, 0, 0.15, 0, 0.05)), arm = group();
    for (const x of [-s, s]) for (const z of [-s, s]) mast.add(beam([x, 0.3, z], [x, h, z], 0.09));
    for (let y = 0.3, i = 0; y < h - 0.2; y += 0.56, i++) for (const k of [-s, s]) { const n = Math.min(h, y + 0.56), f = i % 2 ? 1 : -1; mast.add(beam([-s * f, y, k], [s * f, n, k], 0.045), beam([k, y, -s * f], [k, n, s * f], 0.045)); }
    arm.add(B(0.75, 0.24, 0.75, M.dark, 0, 0.1, 0, 0.04), B(0.62, 0.68, 0.62, X.crane, 0, 0.55, 0.6, 0.07), B(0.54, 0.36, 0.05, M.glass, 0, 0.65, 0.9, 0), B(0.05, 0.36, 0.46, M.glass, 0.31, 0.65, 0.62, 0), beam([0, 0.2, 0], [0, 1.7, 0], 0.13));
    for (const z of [-0.2, 0.2]) { arm.add(beam([-2, 0.42, z], [out, 0.42, z], 0.07)); for (let x = 0; x < out - 0.3; x += 0.5) arm.add(beam([x, 0.42, z], [x + 0.25, 0.8, 0], 0.04), beam([x + 0.25, 0.8, 0], [x + 0.5, 0.42, z], 0.04)); }
    arm.add(beam([0, 0.8, 0], [out - 0.2, 0.8, 0], 0.07), beam([0, 1.7, 0], [out * 0.62, 0.8, 0], 0.035), beam([0, 1.7, 0], [-1.9, 0.42, 0], 0.035), B(0.75, 0.6, 0.55, M.stone, -1.7, 0.2, 0, 0.05));
    merge(mast); merge(arm);
    const trolley = B(0.42, 0.16, 0.55, M.dark, 1, 0.34, 0, 0.03), cable = rod(0.025, 1, M.dark, 1, 0, 0, 8), hook = merge(group(B(0.2, 0.22, 0.2, M.red, 0, 0.55, 0, 0.05), beam([0, 0.46, 0], [-0.32, 0.02, 0], 0.03), beam([0, 0.46, 0], [0.32, 0.02, 0], 0.03)));
    arm.add(trolley, cable, hook); arm.position.y = h;
    return { g: group(mast, arm), arm, trolley, cable, hook, h };
  };
  const lorry = () => {
    const g = group(B(3, 0.18, 1.1, M.dark, 0, 0.5, 0, 0.03), B(0.95, 1.15, 1.15, M.red, 1.35, 1.1, 0, 0.12), B(0.05, 0.5, 0.95, M.glass, 1.84, 1.32, 0, 0), B(0.5, 0.42, 1.18, M.glass, 1.45, 1.34, 0, 0), B(2.05, 0.1, 1.2, M.stone, -0.45, 0.63, 0, 0.02));
    for (const x of [-1, -0.35, 1.25]) for (const z of [-0.55, 0.55]) g.add(mesh(new T.CylinderGeometry(0.33, 0.33, 0.24, 18).rotateX(Math.PI / 2), M.dark, x, 0.35, z), mesh(new T.CylinderGeometry(0.16, 0.16, 0.27, 12).rotateX(Math.PI / 2), M.white, x, 0.35, z));
    return g;
  };
  /* Lamps of the same light share a material: two kinds of crossings, two ways, three colours. */
  const lamps = [0, 1].map(() => [0, 1].map(() => Object.fromEntries([['r', '#ff2a1a'], ['y', '#ffb800'], ['g', '#19e04a']].map(([k, c]) => [k, Object.assign(std('#2b2f38', 0.5, 0, { emissive: c, emissiveIntensity: 0 }), { glow: c })]))));
  const signal = set => { const g = group(rod(0.04, 0.62, M.dark, 0, 0.31, 0, 8), B(0.24, 0.7, 0.24, M.dark, 0, 0.92, 0, 0)); ['g', 'y', 'r'].forEach((k, i) => g.add(mesh(new T.SphereGeometry(0.115, 10, 6).scale(1.4, 0.95, 1.4), set[k], 0, 0.7 + i * 0.22, 0))); return g; };
  return { ...K, X, block, house, crane, lorry, lamps, signal };
}

/* ---------- the game ---------- */

class City {
  /* el: { root, desk, shelf, colors, canvas, card, hand, wait, go, more, drag, prev, next, fps }; on: { save, say, home, joy } */
  constructor(el, on) {
    this.el = el; this.on = on; this.phase = null; this.finger = null; this.tweens = new Set();
    el.shelf.addEventListener('pointerdown', e => this.shelfDown(e));
    el.desk.addEventListener('pointerdown', e => this.deskDown(e));
    addEventListener('pointermove', e => { if (e.pointerId === this.finger) this.move(e); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === this.finger) this.up(e); });
    new ResizeObserver(() => this.resize()).observe(el.desk);
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.renderer = null; if (this.isOpen) { this.make(); this.load(this.state); } });
  }

  async open(state, demo) {
    const turn = this.turn = (this.turn || 0) + 1;
    this.isOpen = true; this.demo = demo; this.el.wait.hidden = false;
    this.T ||= await import('./lib/three.module.js');
    await new Promise(r => setTimeout(r, 30));
    if (turn !== this.turn) return;
    if (!this.renderer) this.make();
    this.load(state);
    this.el.wait.hidden = true; this.last = 0;
    this.loop ||= requestAnimationFrame(t => this.tick(t));
  }
  close() {
    this.turn = (this.turn || 0) + 1; this.isOpen = false;
    this.letGo(); this.stopAsking?.(); this.tweens.clear();
    cancelAnimationFrame(this.loop); this.loop = 0;
  }

  make() {
    const T = this.T, kit = modelKit(T), r = this.renderer = new T.WebGLRenderer({ canvas: this.el.canvas, antialias: true, alpha: true });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.03;
    const studio = new T.Scene(), flat = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
    studio.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), flat('#b4c8da', 0.8)));
    for (const [x, y, z, k] of [[0, 14, 0, 4.5], [13, 7, 6, 3], [-13, 7, -6, 2.5]]) { const m = new T.Mesh(new T.PlaneGeometry(11, 7), flat('#fff', k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); }
    const pm = new T.PMREMGenerator(r), env = pm.fromScene(studio, 0.03).texture; pm.dispose();
    const s = this.scene = new T.Scene(), sun = this.sun = new T.DirectionalLight('#fff4e2', 2.1);
    s.background = new T.Color('#a9dcf7'); s.environment = env; s.environmentIntensity = 0.6;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05;
    s.add(sun, sun.target, new T.HemisphereLight('#fff', '#b9c4d0', 0.8));
    this.camera = new T.PerspectiveCamera(30, 1, 0.5, 260);
    this.K = cityModels(T, kit); this.ray = new T.Raycaster(); this.cam = null; this.pics = {}; this.town = this.site = this.crane = null; this.sharp = 2; this.slow = 0;
    const glow = this.K.M.glow; glow.depthTest = false; glow.color.set('#ffa800');
    this.frame = this.K.mesh(new T.BoxGeometry(1.03, 1.03, 1.03), glow); this.frame.castShadow = this.frame.receiveShadow = false; this.frame.renderOrder = 5;
    this.marks = new T.Group(); s.add(this.marks);
  }

  /* A picture of a block for the shelf, or of the whole house for the card. */
  shot(o, w, h, from, at, fov) {
    const T = this.T, r = this.renderer, s = new T.Scene(), sun = new T.DirectionalLight('#fff', 2), k = new T.PerspectiveCamera(fov, w / h, 0.1, 100);
    s.environment = this.scene.environment; sun.position.set(-3, 6, 5); s.add(sun, o); k.position.set(...from); k.lookAt(...at);
    r.setPixelRatio(1); r.setSize(w, h, false); r.setClearColor(0, 0); r.render(s, k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.el.canvas, 0, 0);
    this.sized = false;
    return c.toDataURL();
  }
  pic(kind, color) {
    const key = kind + color;
    if (!this.pics[key]) { const o = this.K.merge(this.K.block(kind, color)); this.pics[key] = this.shot(o, 256, 200, [1.7, 2.2, 3.6], [0, kind === 'r' ? 0.3 : kind === 'f' ? 0.1 : 0.45, 0], 24); this.dispose(o); }
    return this.pics[key];
  }
  dispose(o) { o?.removeFromParent(); o?.traverse(m => { if (m.isMesh && m.geometry !== this.frame.geometry) m.geometry.dispose(); }); }

  /* ---------- the city ---------- */

  /* Streets, parks, lights, cars and all finished houses of district n. */
  showTown(n) {
    const T = this.T, K = this.K, { M, B, group } = K, look = DISTRICTS[n % DISTRICTS.length], houses = this.state.towns[n], rnd = trainRandom(n * 31 + 7), still = group(), root = new T.Group(), W = C_COLS * CP, D = C_ROWS * CP, things = [];
    this.dispose(this.town?.root);
    const thing = (kind, x, z, s) => { const [name, h, o] = K.make[kind](trainRandom(rnd.int(1, 1e6))); o.position.set(x, 0.03, z); o.scale.setScalar(s); still.add(o); things.push({ name, at: new T.Vector3(x, 0, z), h: h * s }); };
    still.add(B(W + 7, 0.5, D + 7, K.ground(look.ground), 0, -0.25, 0, 0));
    for (let j = 0; j <= C_ROWS; j++) still.add(B(W + 1.9, 0.03, 1.9, M.asphalt, 0, 0.012, (j - C_ROWS / 2) * CP, 0));
    for (let i = 0; i <= C_COLS; i++) still.add(B(1.9, 0.03, D + 1.9, M.asphalt, (i - C_COLS / 2) * CP, 0.014, 0, 0));
    const T0 = new Traffic(n + 5, 12), at = (i, j) => [(i - C_COLS / 2) * CP, (j - C_ROWS / 2) * CP];
    for (let i = 0; i <= C_COLS; i++) for (let j = 0; j <= C_ROWS; j++) {
      const [x, z] = at(i, j);
      if (i < C_COLS) for (let k = 2; k < CP - 1.6; k += 1) still.add(B(0.5, 0.01, 0.07, M.line, x + k, 0.033, z, 0));
      if (j < C_ROWS) for (let k = 2; k < CP - 1.6; k += 1) still.add(B(0.07, 0.01, 0.5, M.line, x, 0.033, z + k, 0));
      if (!T0.hasLight(i, j)) continue;
      for (let d = 0; d < 4; d++) {
        if (!T0.open(i, j, (d + 2) % 4)) continue;      // nobody comes from there
        const dx = SIDE_C[d], dz = SIDE_R[d], o = K.signal(K.lamps[(i + j) % 2][d % 2]);
        o.position.set(x - dx * 1.12 - dz * 1.12, 0, z - dz * 1.12 + dx * 1.12); still.add(o);
        things.push({ name: 'Traffic light', at: o.position.clone(), h: 1.3 });
        still.add(B(dx ? 0.09 : 0.8, 0.01, dx ? 0.8 : 0.09, M.line, x - dx * 1.12 - dz * LANE, 0.034, z - dz * 1.12 + dx * LANE, 0));
      }
    }
    const plots = districtPlots(n);
    plots.filter(p => p.park).forEach(p => {
      still.add(B(4.8, 0.05, 4.8, K.ground(look.park), p.x, 0.03, p.z, 0));
      const pond = K.make.pond()[2]; pond.position.set(p.x, 0.05, p.z); pond.scale.setScalar(1.9); still.add(pond); things.push({ name: 'Park', at: new T.Vector3(p.x, 0, p.z), h: 1.2 });
      for (const [a, b] of [[-1.7, -1.7], [1.7, -1.6], [-1.7, 1.6], [1.75, 1.7]]) thing(rnd.pick(look.trees), p.x + a, p.z + b, 1.15);
    });
    for (let k = 0; k < 26; k++) { const side = k % 4, u = (rnd() - 0.5) * (side % 2 ? D : W); thing(rnd.pick(look.trees), side === 0 ? u : side === 1 ? W / 2 + 2.3 : side === 2 ? u : -W / 2 - 2.3, side === 0 ? -D / 2 - 2.3 : side === 2 ? D / 2 + 2.3 : u, 1); }
    root.add(K.merge(still));
    this.town = { n, root, things, plots: plots.filter(p => !p.park), look, traffic: T0, houses: [] };
    const all = group();
    houses.forEach((h, i) => { const p = this.town.plots[i]; all.add(this.finished(h, p)); });
    root.add(K.merge(all));
    this.cars = T0.cars.map(c => { const o = K.auto(c.look); o.scale.setScalar(1.35); root.add(o); return { o, c }; });
    this.moveCars(0);
    this.flat(root); this.scene.add(root);
  }
  /* A finished house on its plot, with a lawn and light in some windows. */
  finished(h, p) {
    const T = this.T, K = this.K, g = K.group(K.B(4.8, 0.05, 4.8, K.ground(this.town.look.plot), p.x, 0.03, p.z, 0), K.B(0.7, 0.02, 2.2, K.M.stone, p.x + 0.5 + this.door(h), 0.06, p.z + 1.4, 0)), o = K.house(h, true, true), top = Math.max(...h.cells.map(c => c[1])) + 0.7, rnd = trainRandom(h.cells.length * 7 + p.c * 13 + p.r);
    o.position.set(p.x + 0.5, 0.05, p.z - 0.2); g.add(o);
    for (const [a, b, s] of [[-1.7, 1.3, 1], [-1.75, -1.3, 1.05]]) { const [name, high, t] = K.make[rnd.pick(this.town.look.trees)](rnd); t.position.set(p.x + a, 0.05, p.z + b); t.scale.setScalar(s); g.add(t); this.town.things.push({ name, at: new T.Vector3(p.x + a, 0, p.z + b), h: high }); }
    this.town.things.push({ name: top > 3 ? 'Building' : 'House', at: new T.Vector3(p.x + 0.5, 0, p.z - 0.2), h: top });
    return g;
  }
  /* Small and flat things throw no shadow: half the work for the tablet. */
  flat(g) { const { M, lamps } = this.K, no = new Set([M.line, M.asphalt, M.glass, M.white, M.yellow, M.water, M.bank, ...lamps.flat(2).flatMap(l => Object.values(l))]); g.traverse(m => { if (m.isMesh && no.has(m.material)) m.castShadow = false; }); }
  door(h) { const d = h.cells.find(c => c[3] === 'd'); return d ? d[0] - (h.w - 1) / 2 : 0; }

  moveCars(dt) {
    const t = this.town.traffic;
    t.step(dt);
    for (const { o, c } of this.cars) { const w = t.where(c); o.position.set(w.x, 0.03, w.z); o.rotation.y = Math.atan2(w.dx, w.dz); }
    for (const k of [0, 1]) for (const d of [0, 1]) { const on = t.light(k, 0, d); for (const c of 'ryg') { const m = this.K.lamps[k][d][c]; if (m.on !== (c === on)) { m.on = c === on; m.emissiveIntensity = m.on ? 0.75 : 0; m.color.set(m.on ? m.glow : '#454b57'); } } }
  }

  /* ---------- the building site ---------- */

  startSite() {
    const T = this.T, K = this.K, st = this.state, p = this.town.plots[st.towns[this.town.n].length], root = new T.Group();
    this.dispose(this.site?.root);
    const s = this.site = { p, root, blocks: new Map(), at: new T.Vector3(p.x + 0.5, 0.1, p.z - 0.2), free: !!CITY_LEVELS[st.level].free };
    s.goal = s.free ? null : st.plan; s.w = s.free ? FREE_SIZE.w : s.goal.w; s.d = s.free ? FREE_SIZE.d : s.goal.d;
    s.top = s.free ? 5.5 : Math.max(...s.goal.cells.map(c => c[1])) + 1;
    const ground = K.group(K.B(4.8, 0.1, 4.8, K.X.dirt, p.x, 0.05, p.z, 0.03));
    for (const x of [-0.2, 0.6, 1.4]) ground.add(K.mesh(new T.ConeGeometry(0.13, 0.4, 14), K.M.orange, p.x + x + 0.7, 0.3, p.z + 2.1), K.B(0.32, 0.04, 0.32, K.M.orange, p.x + x + 0.7, 0.12, p.z + 2.1, 0));
    const lorry = K.lorry(); lorry.position.set(p.x - 1.35, 0.1, p.z + 1.95); lorry.scale.setScalar(0.5); ground.add(lorry);
    root.add(K.merge(ground));
    const c = this.crane = K.crane(s.top + 1.9, 4.6); c.g.position.set(p.x - 1.7, 0.1, p.z - 1.5); root.add(c.g);
    this.scene.add(root);
    this.rest = new T.Vector3(p.x + 1.9, s.top + 0.7, p.z - 1.2); this.hook = this.rest.clone(); this.setCrane();
    for (const cell of st.put) this.set(cell);
    this.el.card.hidden = s.free;
    if (!s.free) { const o = K.house(s.goal, false), h = s.top, front = CITY_LEVELS[st.level].front; this.el.card.firstElementChild.src = this.shot(o, 300, 320, front ? [0, h * 0.5 + 0.6, 30] : [6, h * 0.5 + 6.5, 13], [0, h * 0.46, 0], front ? 2.2 * Math.max(h, 3.6) : 3.9 * Math.max(h, 3.2) + 3); this.dispose(o); }
    this.kinds = s.free ? ['w', 'b', 'd', 'r', 'f'].map(k => [k, null]) : [...new Map(s.goal.cells.map(c => [c[3] + c[4], [c[3], c[4]]])).values()].sort((a, b) => 'dwbrf'.indexOf(a[0]) - 'dwbrf'.indexOf(b[0]));
    this.el.shelf.innerHTML = '';
  }
  spot([x, y, z]) { const s = this.site; return new this.T.Vector3(s.at.x + x - (s.w - 1) / 2, s.at.y + y, s.at.z + z - (s.d - 1) / 2); }
  set(cell) {
    const o = this.K.merge(this.K.block(cell[3], cell[4]));
    o.position.copy(this.spot(cell)); this.site.root.add(o); this.site.blocks.set(cell.slice(0, 3).join(), { cell, o });
    return o;
  }
  /* The places where a block can stand now: on the ground or on a block, and never in front of an empty place. */
  places() {
    const s = this.site, has = (x, y, z) => s.blocks.get([x, y, z].join())?.cell, solid = c => c && c[3] !== 'r' && c[3] !== 'f', list = [];
    if (s.free) { for (let x = 0; x < s.w; x++) for (let z = 0; z < s.d; z++) for (let y = 0; y < FREE_SIZE.h; y++) if (!has(x, y, z)) { if (!y || solid(has(x, y - 1, z))) list.push([x, y, z]); break; } return list; }
    for (const c of s.goal.cells) { const [x, y, z] = c; if (!has(x, y, z) && (!y || has(x, y - 1, z)) && (!z || has(x, y, z - 1))) list.push(c); }
    return list;
  }
  color(k) { return k === 'r' || k === 'f' ? this.state.roof || 'red' : this.state.wall || 'cream'; }
  left(k, c) { const s = this.site; return s.free ? 1 : s.goal.cells.filter(q => q[3] === k && q[4] === c && !s.blocks.has(q.slice(0, 3).join())).length - (this.held && this.held.k === k && this.held.c === c ? 1 : 0); }

  fillShelf() {
    const el = this.el.shelf, free = this.site.free;
    // the tiles stay while a finger holds one: Safari may lose a finger whose tile is taken out of the page
    if (el.children.length !== this.kinds.length) el.innerHTML = this.kinds.map((_, i) => `<div class="part" data-i="${i}"><img alt="" draggable="false"><span></span></div>`).join('');
    this.kinds.forEach(([k, c], i) => {
      const d = el.children[i], n = Math.max(0, this.left(k, c)), src = this.pic(k, c || this.color(k));
      if (d.firstChild.src !== src) d.firstChild.src = src;
      d.classList.toggle('none', !n); d.lastChild.innerHTML = free ? '' : '<i></i>'.repeat(n);
    });
    this.el.colors.hidden = !free;
    if (free) this.el.colors.innerHTML = [...WALLS, ...ROOFS].map(c => `<button data-color="${c}" aria-label="${c}" aria-pressed="${c === this.color(WALLS.includes(c) ? 'w' : 'r')}" style="background:#${this.K.X[c].color.getHexString()}"></button>`).join('');
    this.el.go.hidden = !free || !this.site.blocks.size;
    if (!this.sized) this.resize();
  }
  paint(c) { if (WALLS.includes(c)) this.state.wall = c; else this.state.roof = c; this.fillShelf(); this.save(); }

  /* ---------- state ---------- */

  /* towns: for every district its finished houses; plan and put: the house on the site now. */
  fresh(level, old) { const free = CITY_LEVELS[level].free; return { ...(old || { towns: [[]], done: 0 }), level, plan: free ? null : planHouse(1 + Math.floor(Math.random() * 1e8), level), put: [] }; }
  save() { if (!this.demo) this.on.save({ ...this.state }); }
  load(state) {
    this.letGo(); this.stopAsking?.(); this.tweens.clear();
    this.state = state?.towns ? { ...state } : this.fresh(0);
    this.showTown(this.state.towns.length - 1); this.startSite(); this.setPhase('build');
    this.cam = { ...this.goal };
    if (!state?.towns) this.save();
  }
  start(level) { this.state = this.fresh(level, this.state); this.save(); this.load(this.state); }

  setPhase(p) {
    this.phase = p; this.idle = 0; this.el.root.dataset.phase = p; this.el.card.classList.remove('large');
    const many = this.state.towns.length > 1 && p === 'town';
    this.el.prev.hidden = !many || !this.town.n; this.el.next.hidden = !many || this.town.n >= this.state.towns.length - 1;
    this.fillShelf(); this.light(); this.aim(); this.dirty = true;
  }

  /* ---------- the hands ---------- */

  point(e) { const a = this.el.desk.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top }; }
  aimRay(x, y) { this.ray.setFromCamera(new this.T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera); return this.ray.ray; }
  toScreen(v) { const p = v.clone().project(this.camera); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }
  middle(cell) { return this.toScreen(this.spot(cell).add(new this.T.Vector3(0, 0.5, 0))); }

  shelfDown(e) {
    this.idle = 0;
    if (this.phase !== 'build' || e.button || this.finger !== null) return;
    this.endHint();
    const tile = e.target.closest('.part');
    if (!tile) return;
    e.preventDefault();
    const [k, c] = this.kinds[tile.dataset.i];
    if (this.left(k, c) < 1) return;
    this.finger = e.pointerId;
    this.take(k, c || this.color(k), e);
  }
  take(k, c, e, from = null) {
    const o = this.K.merge(this.K.block(k, c));
    o.visible = false; this.scene.add(o);
    this.held = { k, c, o, from, lift: e.pointerType === 'touch' ? 40 : 0, ...this.point(e) };
    this.el.drag.src = this.pic(k, c);
    Sound.pick(); this.fillShelf(); this.hover(); this.light();
  }
  deskDown(e) {
    this.idle = 0; this.endHint();
    if (this.finger !== null || e.button || !this.phase || e.target.closest('button')) return;
    this.finger = e.pointerId; this.press = this.point(e);
    if (this.phase === 'build' && this.site.free) {      // the uppermost block of a column can be taken off again
      let best = null, near = 1e9;
      const ray = this.aimRay(this.press.x, this.press.y), hit = new this.T.Vector3();
      for (const [key, b] of this.site.blocks) { const [x, y, z] = b.cell, box = new this.T.Box3().setFromCenterAndSize(b.o.position.clone().add(new this.T.Vector3(0, 0.45, 0)), new this.T.Vector3(1, 0.95, 1)); if (ray.intersectBox(box, hit)) { const d = hit.distanceTo(ray.origin); if (d < near) { near = d; best = this.site.blocks.has([x, y + 1, z].join()) ? null : key; } } }
      this.press.key = best;
    }
  }
  move(e) {
    const p = this.point(e), d = this.press;
    this.idle = 0;
    if (this.held) { Object.assign(this.held, p); this.hover(); return; }
    if (d?.key && this.phase === 'build' && Math.hypot(p.x - d.x, p.y - d.y) > 10) {
      const b = this.site.blocks.get(d.key);
      this.press = null; this.site.blocks.delete(d.key); this.dispose(b.o);
      this.take(b.cell[3], b.cell[4], e, b.cell);
    }
  }
  /* The open place nearest to the hand; one where the block belongs wins over its neighbour. */
  target() {
    const h = this.held, unit = this.unit();
    let best = null, far = 1.25 * unit;
    for (const c of this.places()) {
      const good = this.site.free || (c[3] === h.k && c[4] === h.c), m = this.middle(c);
      if (!good && CITY_LEVELS[this.state.level].light) continue;
      for (const lift of h.lift ? [h.lift, 0] : [0]) { const d = Math.hypot(m.x - h.x, m.y - h.y + lift) + (good ? 0 : 0.4 * unit); if (d < far) { far = d; best = c; } }
    }
    return best && { cell: [best[0], best[1], best[2], h.k, h.c], good: this.site.free || (best[3] === h.k && best[4] === h.c) };
  }
  unit() { const a = this.toScreen(this.site.at), b = this.toScreen(this.site.at.clone().add(new this.T.Vector3(1, 0, 0))); return Math.hypot(a.x - b.x, a.y - b.y); }
  hover() {
    const T = this.T, h = this.held, inside = h.x > 0 && h.x < this.w && h.y > 0 && h.y < this.h, a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect();
    h.o.visible = inside; this.el.drag.hidden = inside;
    this.el.drag.style.transform = `translate(${h.x + a.left - z.left - 60}px, ${h.y + a.top - z.top - 48 - h.lift}px)`;
    h.to = h.x > -10 && h.x < this.w + 10 && h.y > -10 && h.y < this.h + 10 ? this.target() : null;
    if (inside) {
      const r = this.aimRay(h.x, h.y - h.lift), k = (this.site.at.z + 0.4 - r.origin.z) / r.direction.z, v = r.origin.clone().addScaledVector(r.direction, k);
      v.y = Math.max(0.15, Math.min(this.crane.h - 1.6, v.y - 0.5)); v.x = Math.max(this.site.p.x - 2.4, Math.min(this.site.p.x + 3, v.x));
      if (h.to) v.lerp(this.spot(h.to.cell).add(new T.Vector3(0, 0.35, 0)), 0.75);
      h.o.position.copy(v); this.hook = v.clone().add(new T.Vector3(0, this.high(h.k), 0));
    } else this.hook = this.rest.clone();
    if (h.to) { this.frame.position.copy(this.spot(h.to.cell)).y += 0.5; this.scene.add(this.frame); } else this.frame.removeFromParent();
    this.dirty = true;
  }
  high(k) { return k === 'r' ? 0.72 : k === 'f' ? 0.2 : 0.98; }
  up(e) {
    this.finger = null;
    if (this.held) {
      if (e.type === 'pointerup') { Object.assign(this.held, this.point(e)); this.hover(); } else this.held.to = null;
      this.drop(); return;
    }
    const d = this.press; this.press = null;
    if (d && e.type === 'pointerup') this.tap(d);
  }
  drop() {
    const h = this.held, T = this.T, over = h.o.visible, from = h.o.position.clone(), to = h.to, up = new T.Vector3(0, this.high(h.k), 0);
    this.endHold();
    if (!to?.good) {      // not its place: a shake, and it goes back to the shelf
      if (over && to) {
        const o = this.K.merge(this.K.block(h.k, h.c)); this.scene.add(o); Sound.bump();
        this.tween(0.55, t => { o.position.copy(from); o.position.x += 0.16 * Math.sin(t * 20) * (1 - t); o.position.y += 0.5 * t * t; o.scale.setScalar(Math.max(0.01, t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4)); this.hook = o.position.clone().add(up); }, () => { this.dispose(o); this.hook = this.rest.clone(); });
      }
      this.fillShelf(); this.light(); this.save(); return;
    }
    const o = this.set(to.cell), end = o.position.clone(), all = !this.site.free && this.site.blocks.size === this.site.goal.cells.length;
    this.state.put = [...this.site.blocks.values()].map(b => b.cell); this.save();
    if (all) this.setPhase('done'); else { this.fillShelf(); this.light(); }
    this.tween(0.4, t => { o.position.lerpVectors(from, end, t * t * (3 - 2 * t)); this.hook = o.position.clone().add(up); }, () => {
      o.position.copy(end); Sound.snap();
      this.hook = end.clone().add(new T.Vector3(0, 1.5, 0)).min(new T.Vector3(1e9, this.crane.h - 0.7, 1e9));
      this.tween(0.5, () => {}, () => { if (!this.held) this.hook = this.rest.clone(); });
      if (all) this.finish();
    });
  }
  endHold() { this.dispose(this.held.o); this.held = null; this.frame.removeFromParent(); this.el.drag.hidden = true; this.dirty = true; }
  letGo() {
    this.finger = null; this.press = null; this.endHint();
    if (!this.held) return;
    const f = this.held.from;
    this.endHold();
    if (f) this.set(f);
  }
  /* On the first level the places for the block in the hand glow; without one, the places that can be filled now. */
  light() {
    this.marks.clear();
    if (this.phase !== 'build' || !CITY_LEVELS[this.state.level].light) return;
    const h = this.held;
    for (const c of this.places()) if (!h || (c[3] === h.k && c[4] === h.c)) { const o = this.frame.clone(); o.position.copy(this.spot(c)).y += 0.5; o.scale.setScalar(0.94); this.marks.add(o); }
    this.dirty = true;
  }

  /* A touch: a car honks, everything else says its name. */
  tap(p) {
    const T = this.T, a = this.aimRay(p.x, p.y), hit = new T.Vector3();
    let best = null, near = 1e9;
    const list = this.town.things.concat(this.cars.map(({ o, c }) => ({ name: c.look % 5 === 4 ? 'Bus' : 'Car', at: o.position, h: 0.7, car: 1 })));
    if (this.phase === 'build' || this.phase === 'done') list.push({ name: 'Crane', at: this.crane.g.position, h: this.crane.h }, { name: 'Big truck', at: new T.Vector3(this.site.p.x - 1.35, 0, this.site.p.z + 1.95), h: 0.9 });
    for (const t of list) {
      const r = t.name === 'Traffic light' ? 0.3 : t.name === 'Crane' ? 0.6 : t.car ? 0.7 : Math.min(1.6, Math.max(0.6, t.h * 0.5));
      if (a.intersectBox(new T.Box3(new T.Vector3(t.at.x - r, 0, t.at.z - r), new T.Vector3(t.at.x + r, t.h, t.at.z + r)), hit)) { const d = hit.distanceTo(a.origin) - (t.name === 'Traffic light' || t.car ? 2 : 0); if (d < near) { near = d; best = t; } }      // small things win over a house beside them
    }
    if (!best) return;
    if (best.car) for (const at of [0, 0.16]) for (const f of [392, 494]) Sound.tone('triangle', f, f * 0.99, at, 0.13, 0.09);
    this.on.say(best.name);
  }

  /* ---------- a finished house ---------- */

  finish() {
    const st = this.state, s = this.site, n = this.town.n, T = this.T;
    this.setPhase('done'); this.on.joy();
    const house = s.free ? this.trim([...s.blocks.values()].map(b => b.cell)) : st.plan;
    // from here on the next house is what is saved
    const towns = st.towns.map((t, i) => i === n ? [...t, house] : t);
    if (towns[n].length >= this.town.plots.length) towns.push([]);
    this.state = { ...this.fresh(st.level, { ...st, towns, done: st.done + 1 }) };
    this.save();
    // the light goes on, the crane leaves, and somebody moves in
    this.tween(0.9, () => {}, () => {
      this.dispose(s.root); this.site.gone = true;
      const g = this.K.merge(this.finished(house, s.p)); this.flat(g); this.town.root.add(g);
      this.tween(0.45, t => { g.position.y = 0.12 * Math.sin(Math.PI * t); }, () => { g.position.y = 0; }); Sound.snap();
      const rnd = Math.floor(Math.random() * 8), x = s.p.x + 0.5 + this.door(house), z = s.p.z - 0.2 + house.d / 2;
      [0, 1, 2].slice(0, 1 + rnd % 3).forEach((_, i) => {
        const o = this.K.passenger((rnd + i * 3) % 16); o.scale.setScalar(1.25); o.position.set(x, 0.08, s.p.z + 2.35 + i * 0.4); this.town.root.add(o);
        const far = o.position.z - z - 0.1;
        this.tween(0.6 + i * 0.3, () => {}, () => this.tween(1.5, t => { o.position.z = z + 0.1 + far * (1 - t); o.position.y = 0.08 + 0.14 * Math.abs(Math.sin(t * 12)); o.scale.setScalar(1.25 * Math.min(1, (1 - t) * 8 + 0.02)); }, () => { this.dispose(o); Sound.click(); }));
      });
      this.tween(3.2, () => {}, () => {
        this.setPhase('town'); this.tween(1.6, () => {}, () => { if (this.state.done % CITY_STOP === 0) this.ask(); else this.timer = this.tween(3.4, () => {}, () => this.next()); });
      });
    });
  }
  /* A house of the free mode without the empty columns around it. */
  trim(cells) {
    const lo = i => Math.min(...cells.map(c => c[i])), hi = i => Math.max(...cells.map(c => c[i])), x = lo(0), z = lo(2);
    return { w: hi(0) - x + 1, d: hi(2) - z + 1, cells: cells.map(c => [c[0] - x, c[1], c[2] - z, c[3], c[4]]) };
  }
  /* To the next plot, or back to the site from a look at the city. */
  next() {
    if (this.phase !== 'town') return;
    if (this.timer) { this.tweens.delete(this.timer); this.timer = null; }
    const last = this.state.towns.length - 1, other = this.town.n !== last;
    if (other) this.showTown(last);
    if (other || this.site.gone) this.startSite();
    this.site.root.visible = true; this.setPhase('build');
    if (other) this.cam = { ...this.goal };
  }
  /* The house button: a look at the whole city, and back. */
  look() { if (this.phase === 'town') this.next(); else if (this.phase === 'build') { this.letGo(); this.setPhase('town'); } }
  visit(step) {
    const n = this.town.n + step;
    if (this.phase !== 'town' || !this.state.towns[n]) return;
    if (this.timer) { this.tweens.delete(this.timer); this.timer = null; }
    this.showTown(n);
    if (!this.site.gone) this.site.root.visible = n === this.state.towns.length - 1;
    this.setPhase('town');
  }
  go() { if (this.phase === 'build' && this.site.free && this.site.blocks.size) { this.letGo(); this.finish(); } }

  ask() { this.setPhase('ask'); this.stopAsking = swayInTurn(this.el.more, this.on.say); }
  answer(more) {
    if (this.phase !== 'ask') return;
    this.stopAsking();
    if (more) { this.phase = 'town'; this.next(); } else this.on.home();
  }

  /* ---------- the light bulb ---------- */

  hint() {
    if (this.phase !== 'build' || this.held || this.finger !== null || this.hinting) return;
    this.idle = 0;
    const a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect(), hand = this.el.hand, c = this.places()[0];
    if (!c) return;
    const tile = this.site.free ? 0 : this.kinds.findIndex(([k, col]) => k === c[3] && col === c[4]), t = this.el.shelf.children[tile].getBoundingClientRect(), m = this.middle(c);
    const from = { x: t.left - z.left + t.width / 2, y: t.top - z.top + t.height / 2 }, to = { x: m.x + a.left - z.left, y: m.y + a.top - z.top };
    this.frame.position.copy(this.spot(c)).y += 0.5; this.scene.add(this.frame); hand.hidden = false;
    this.hinting = this.tween(2.8, t => {
      const k = ease(Math.max(0, Math.min(1, (t - 0.18) / 0.5)));
      hand.style.transform = `translate(${from.x + (to.x - from.x) * k}px, ${from.y + (to.y - from.y) * k}px)`; hand.style.opacity = Math.min(1, t * 10, (1 - t) * 8);
    }, () => this.endHint());
  }
  endHint() { if (!this.hinting) return; this.tweens.delete(this.hinting); this.hinting = null; this.el.hand.hidden = true; if (!this.held) this.frame.removeFromParent(); this.dirty = true; }

  /* ---------- every frame ---------- */

  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); this.dirty = true; return t; }
  resize() {
    if (!this.renderer || !this.isOpen) return;
    const w = this.el.desk.clientWidth, h = this.el.desk.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h; this.sized = true;
    this.renderer.setPixelRatio(Math.min(this.sharp, devicePixelRatio || 1)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.aim(); this.dirty = true;
  }
  /* Where the camera should be: as near as the site, or the whole city, fits. */
  aim() {
    if (!this.site || !this.w) return;
    const V = (x, y, z) => new this.T.Vector3(x, y, z), near = this.phase === 'build' || this.phase === 'done', { p, top } = this.site, W = C_COLS * CP / 2 + 2.4, D = C_ROWS * CP / 2 + 2.4;
    const g = near ? { x: p.x + 0.1, y: (top + 1.4) * 0.5, z: p.z, side: 0.13, up: 0.5 } : { x: 0, y: 0, z: 1.2, side: 0.16, up: 0.76 };
    const at = near ? [V(p.x - 2.6, 0, p.z + 2.6), V(p.x + 2.8, 0, p.z + 2.6), V(p.x - 1.7, top + 3.3, p.z - 1.5), V(p.x + 2.6, top + 2.2, p.z)] : [V(-W, 0, D), V(W, 0, D), V(-W, 2, -D), V(W, 2, -D)], was = this.cam;
    let hi = 60;
    for (let round = 0; round < 5; round++) {
      let lo = 6; hi = 170;
      for (let i = 0; i < 20; i++) { const d = (lo + hi) / 2; this.look3({ ...g, d }); if (at.every(v => { const q = v.clone().project(this.camera); return Math.abs(q.x) < 0.96 && Math.abs(q.y) < 0.96; })) hi = d; else lo = d; }
      // and in the middle of the picture
      this.look3({ ...g, d: hi });
      const q = at.map(v => v.clone().project(this.camera)), off = k => (Math.min(...q.map(v => v[k])) + Math.max(...q.map(v => v[k]))) / 2, k = hi * Math.tan(Math.PI / 12);
      g.x += off('x') * k * this.camera.aspect * 0.9; if (near) g.y += off('y') * k / Math.cos(g.up) * 0.9; else g.z -= off('y') * k / Math.sin(g.up) * 0.9;
    }
    this.goal = { ...g, d: hi };
    this.cam = was || { ...this.goal }; this.look3(this.cam);
  }
  look3({ x, y, z, d, side, up }) { this.camera.position.set(x + side * d, y + Math.sin(up) * d, z + Math.cos(up) * d); this.camera.lookAt(x, y, z); this.camera.updateMatrixWorld(); }

  setCrane() {
    const c = this.crane, dx = this.hook.x - c.g.position.x, dz = this.hook.z - c.g.position.z, to = Math.max(0.9, Math.min(4.4, Math.hypot(dx, dz))), y = this.hook.y - c.h - 0.1, len = Math.max(0.1, 0.3 - y - 0.6);
    c.arm.rotation.y = Math.atan2(-dz, dx); c.trolley.position.x = c.hook.position.x = c.cable.position.x = to; c.hook.position.y = y; c.cable.scale.y = len; c.cable.position.y = 0.3 - len / 2;
  }

  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t));
    const dt = Math.min(0.06, (now - (this.last || now)) / 1000);
    if (this.lost || !this.w || !this.phase) { this.last = now; return; }
    if (!this.held && !this.tweens.size && !this.moving && now - this.last < 31) return;      // only the cars move: 30 pictures a second are enough
    if (now - this.last > 55 && now - this.last < 400) this.slow++; else if (this.slow) this.slow -= 0.25;
    if (this.slow > 40 && this.sharp > 1) { this.sharp -= 0.5; this.slow = 0; this.resize(); }      // a tired tablet: fewer points, the same speed
    this.last = now;
    for (const t of [...this.tweens]) {
      if (!this.tweens.has(t)) continue;
      t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at);
      if (t.at >= 1) { this.tweens.delete(t); t.end?.(); }
    }
    this.moveCars(dt);
    if (!this.site.gone) this.setCrane();
    const k = 1 - Math.exp(-dt * 2.6);
    this.moving = false;
    for (const q in this.goal) { const d = this.goal[q] - this.cam[q]; if (Math.abs(d) > 2e-3) { this.cam[q] += d * k; if (Math.abs(d) > 0.08) this.moving = true; } }
    if (this.phase === 'build' && !this.held && !this.hinting && !document.querySelector('dialog[open]')) { this.idle += dt; if (this.idle > (this.site.free ? 1e9 : this.state.level ? 45 : 18)) this.hint(); }
    this.K.M.glow.opacity = 0.55 + 0.2 * Math.sin(now / 320);
    this.look3(this.cam);
    const c = this.cam, near = c.d < 45, half = near ? 17 : 34, cam = this.sun.shadow.camera;
    if (cam.right !== half) { Object.assign(cam, { left: -half, right: half, top: half * 0.9, bottom: -half * 0.9, near: 1, far: 120 }); cam.updateProjectionMatrix(); }
    const x = near ? c.x : 0, z = near ? c.z - 4 : 0; this.sun.position.set(x - 22, 46, z + 28); this.sun.target.position.set(x, 0, z);
    this.renderer.render(this.scene, this.camera);
    if (this.demo) { this.frames = (this.frames || 0) + 1; if (now - (this.since || 0) > 1000) { this.el.fps.textContent = Math.round(this.frames * 1000 / (now - (this.since || now - 1000))) + ' fps'; this.frames = 0; this.since = now; } }
  }
}
/* A full district by chance, to see on a tablet how fast it is. */
const cityDemo = () => { const n = districtPlots(0).filter(p => !p.park).length; return { level: 1, towns: [Array.from({ length: n - 1 }, (_, i) => planHouse(i * 97 + 5, i % 3))], done: 0, plan: planHouse(77, 1), put: [] }; };
