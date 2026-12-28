/* The car factory (the owner's idea): a vehicle comes on the conveyor, at each station the child chooses one part, as on the picture of the order, and the robot arm puts it in.
   A finished vehicle drives to its place on the parking lot, and the next order comes. Nothing is ever late, nothing can be lost: a wrong part is shown over the vehicle, the arm shakes it and takes it back. */

const FACTORY_STEPS = ['body', 'wheels', 'seats', 'top', 'paint', 'side'];      // the roof before the paint (the owner's wish); the seats before the roof, they come in from above
const FACTORY_SAVED = ['body', 'wheels', 'paint', 'seats', 'side', 'top'];      // the order in which a finished vehicle is saved: never change it
const FACTORY_LEVELS = {      // the numbers are saved; 0 was "5 parts", which the owner took out
  1: { name: '6 parts', steps: FACTORY_STEPS, show: 5 },
  2: { name: 'Free play', steps: FACTORY_STEPS, show: 99, free: true },
};
const FA_LOT = 9, FA_ROW = 3;                       // so many vehicles stand on one parking lot, in rows of three
const FA_GAP = 10, FA_BELT = 0.5;                   // from station to station, and how high the conveyor is
const FA_ALIKE = {                                  // what is easily mistaken: at 6 parts one of these is always among the choices
  body: { car: ['sport', 'open'], open: ['car', 'sport'], tractor: ['jeep'], garbage: ['tanker', 'mixer'], mixer: ['tanker', 'dump'], tow: ['pickup', 'mixer'], sport: ['car', 'open'], jeep: ['car', 'pickup'], pickup: ['jeep', 'dump'], van: ['jeep', 'bus'], bus: ['double', 'van'], double: ['bus'], fire: ['tanker', 'dump'], dump: ['mixer', 'tow'], tanker: ['mixer', 'garbage'] },
  paint: { red: ['orange', 'pink'], orange: ['yellow', 'red'], yellow: ['orange', 'lime'], green: ['lime'], blue: ['purple', 'sky'], purple: ['blue', 'pink'], pink: ['purple', 'red'], white: ['yellow', 'sky'], black: ['brown', 'blue'], sky: ['blue'], lime: ['green', 'yellow'], brown: ['orange', 'black'] },
  seats: { red: ['orange', 'pink'], orange: ['yellow', 'red'], yellow: ['orange'], green: ['blue'], blue: ['purple'], purple: ['blue', 'pink'], pink: ['red', 'purple'], brown: ['orange'] },
  wheels: { plain: ['star', 'white'], star: ['plain', 'gold'], red: ['rough'], rough: ['red'], yellow: ['smile', 'gold'], blue: ['green'], green: ['blue'], gold: ['star', 'yellow'], white: ['plain'], smile: ['yellow'] },
  side: { star: ['flower', 'moon'], cross: ['star'], flame: ['heart', 'bolt'], bolt: ['flame', 'note'], flower: ['heart'], stripe: ['checks'], checks: ['stripe'], heart: ['flower', 'flame'], paw: ['flower'], moon: ['star'], crown: ['star'], note: ['seven', 'bolt'], seven: ['note'] },
  top: { plain: ['beacon'], lights: ['sign'], beacon: ['lights'], ladder: ['rack', 'surf'], rack: ['ladder', 'gift'], sign: ['lights'], cone: ['pizza', 'hotdog'], duck: ['dino'], surf: ['ladder'], gift: ['rack'], pizza: ['hotdog'], hotdog: ['pizza'], propeller: ['dish'], rocket: ['propeller'], dish: ['propeller'], dino: ['duck'] },
};

const FA_TALL = { cone: 1.4, dino: 1.1, pizza: 1.15, rocket: 1.05, dish: 1.15, duck: 0.85, gift: 0.9, propeller: 0.7 };      // how far these stick up from the roof
/* The station of the wheels. The robots in the order of the wheels: s: near (1) or far side, x: front (1) or rear. Where they stand (foot, out), and the hatches with the wheels (hatch, row). */
const FA_WHEEL = { robots: [{ x: -1, s: 1 }, { x: -1, s: -1 }, { x: 1, s: 1 }, { x: 1, s: -1 }], foot: 3.6, out: 3.05, hatch: 1, row: 2.75 };

const FA_HOLD = 1;                                  // from the hand of an arm at the ceiling down to the headrest

/* A new order: mostly a vehicle that everybody knows, else anything. last: the order before, it does not come twice in a row. */
function factoryOrder(last) {
  const pick = list => list[Math.floor(Math.random() * list.length)], all = s => Object.keys(FACTORY[s]);
  for (;;) {
    const k = Math.random() < 0.68 ? pick(FACTORY_KINDS) : {}, o = {};
    for (const s of FACTORY_STEPS) o[s] = pick(k[s] || all(s));
    if (!last || factoryName(o) !== factoryName(last) || o.paint !== last.paint) return o;
  }
}
/* What lies on the shelf at a station, the right one always among it. */
function factoryChoices(step, right, show, hard) {
  const all = Object.keys(FACTORY[step]);
  if (show >= all.length) return all;
  const out = [right], add = list => { list = list.filter(x => !out.includes(x)); if (list.length) out.push(list[Math.floor(Math.random() * list.length)]); };
  if (hard) add(FA_ALIKE[step]?.[right] || []);
  while (out.length < Math.min(show, all.length)) add(all);
  return out.sort((a, b) => all.indexOf(a) - all.indexOf(b));
}

class Factory {
  /* el: { root, desk, canvas, shelf, card, wait, drag, park, ride, prev, next, line, count, help }; on: { save, say, joy, ride } */
  constructor(el, on) {
    this.el = el; this.on = on; this.phase = null; this.tweens = new Set(); this.finger = null;
    el.shelf.addEventListener('pointerdown', e => this.take(e));
    el.desk.addEventListener('pointerdown', e => this.deskDown(e));
    addEventListener('pointermove', e => { if (e.pointerId === this.finger) this.move(e); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === this.finger) this.up(e); });
    new ResizeObserver(() => this.resize()).observe(el.desk);
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.renderer = null; if (this.isOpen) { this.make(); this.load(this.state); } });
    addEventListener('pageshow', () => { this.fresh = 45; }); document.addEventListener('visibilitychange', () => { this.fresh = 45; });
  }

  async open(state) {
    const turn = this.turn = (this.turn || 0) + 1;
    this.isOpen = true; this.el.wait.hidden = false;
    this.T ||= await import('./lib/three.module.js');
    await new Promise(r => setTimeout(r, 30));
    if (turn !== this.turn) return;
    if (!this.renderer) this.make();
    this.load(state);
    this.el.wait.hidden = true; this.last = 0;
    this.loop ||= requestAnimationFrame(t => this.tick(t));
  }
  close() {
    this.turn = (this.turn || 0) + 1; this.isOpen = false; this.letGo(); this.tweens.clear(); this.quiet();
    cancelAnimationFrame(this.loop); this.loop = 0;
  }
  honk() { for (const [i, f] of [330, 415].entries()) for (const at of [0, 0.24]) Sound.tone('triangle', f, f, at, at ? 0.34 : 0.16, i ? 0.07 : 0.1); }
  quiet() { for (const id of ['factory-belt', 'factory-arm', 'factory-spray', 'factory-drive']) FlatSound.stop(id); }

  make() {
    const T = this.T, kit = this.kit = modelKit(T, { curve: 4, soft: 1 }), r = this.renderer = new T.WebGLRenderer({ canvas: this.el.canvas, antialias: true, alpha: true });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.03;
    const studio = new T.Scene(), flat = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
    studio.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), flat('#b4c8da', 0.8)));
    for (const [x, y, z, k] of [[0, 14, 0, 4.5], [13, 7, 6, 3], [-13, 7, -6, 2.5]]) { const m = new T.Mesh(new T.PlaneGeometry(11, 7), flat('#fff', k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); }
    const pm = new T.PMREMGenerator(r), env = pm.fromScene(studio, 0.03).texture; pm.dispose();
    const s = this.scene = new T.Scene(), sun = this.sun = new T.DirectionalLight('#fff4e2', 2.1);
    s.environment = env; s.environmentIntensity = 0.6;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
    s.add(sun, sun.target, new T.HemisphereLight('#fff', '#b9c4d0', 0.8));
    this.camera = new T.PerspectiveCamera(30, 1, 0.5, 160); this.F = factoryModels(T, kit); this.icons = {};
    this.hall = this.makeHall(); this.lot = this.makeLot(); this.table = this.makeTable();
    s.add(this.hall, this.lot, this.table);
    const cloud = new T.IcosahedronGeometry(1, 2);
    this.puffs = Array.from({ length: 34 }, () => { const o = new T.Mesh(cloud, new T.MeshStandardMaterial({ transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 })); o.visible = false; s.add(o); return { o, age: 9, life: 1 }; });
    this.car = this.shown = null; this.parked = [];
  }

  /* ---------- the hall ---------- */

  makeHall() {
    const { K, F, T } = { K: this.F, F: this.F, T: this.T }, { M, B, rod, X, group, mesh, merge } = K, { std } = this.kit, g = group(), still = group(), n = FACTORY_STEPS.length, long = (n + 2) * FA_GAP, mid = (n - 1) / 2 * FA_GAP;
    const floor = [std('#d7dce2', 0.7), std('#ccd2da', 0.7)], wall = std('#dfeaf2', 0.95), wall2 = std('#8fb6d3', 0.9), sky = std('#bfe6ff', 0.3, 0, { emissive: '#bfe6ff', emissiveIntensity: 0.35 }), belt = std('#3a3f4c', 0.9), slat = std('#4d5361', 0.9), side = std('#ffb81f', 0.5);
    for (let i = 0; i < long / 2.5; i++) for (let k = 0; k < 6; k++) { const o = B(2.5, 0.1, 2.5, floor[(i + k) % 2], mid - long / 2 + (i + 0.5) * 2.5, -0.05, -4.4 + k * 2.5, 0); o.castShadow = false; still.add(o); }
    still.add(B(long, 5.4, 0.2, wall, mid, 3.3, -5.7, 0), B(long, 1.1, 0.24, wall2, mid, 0.55, -5.7, 0));
    // the conveyor
    still.add(B(long, FA_BELT - 0.06, 2.5, belt, mid, (FA_BELT - 0.06) / 2, 0, 0)); for (const s of [1, -1]) still.add(B(long, 0.16, 0.14, side, mid, FA_BELT - 0.04, s * 1.32, 0.03));
    for (let x = mid - long / 2 + 1; x < mid + long / 2; x += 2) for (const s of [1, -1]) still.add(rod(0.12, 0.12, 0.05, X.steel, x, 0.22, s * 1.27, 'z'));
    this.slats = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.03, 2.44), slat, 60); this.slats.receiveShadow = true; this.slats.frustumCulled = false;
    for (let i = 0; i < 60; i++) this.slats.setMatrixAt(i, new T.Matrix4().makeTranslation((i - 30) * 1, FA_BELT - 0.05, 0)); g.add(this.slats);
    for (let i = 0; i < n; i++) {      // behind each station: windows, a cabinet, and the sign of what is done here
      const x = i * FA_GAP;
      for (const d of [-3.3, 3.3]) still.add(B(2.5, 2, 0.1, X.white, x + d, 3.6, -5.58, 0), B(2.3, 1.8, 0.1, sky, x + d, 3.6, -5.54, 0), B(0.08, 1.8, 0.12, X.white, x + d, 3.6, -5.52, 0));
      still.add(B(1.5, 1.6, 0.8, [X.blue, X.red, X.leaf, X.orange, X.pink, X.gold][i], x + 3.6, 0.8, -5.1), B(1.3, 0.08, 0.05, X.white, x + 3.6, 1.1, -4.68, 0), B(1.3, 0.08, 0.05, X.white, x + 3.6, 0.6, -4.68, 0));
      if (FACTORY_STEPS[i] === 'wheels') {      // four robots, one for each wheel, and the hatches out of which the wheels rise
        for (const q of FA_WHEEL.robots) still.add(B(2, 0.05, 0.62, side, x + q.x * FA_WHEEL.hatch, 0.02, q.s * FA_WHEEL.row, 0.02), B(1.84, 0.07, 0.44, X.black, x + q.x * FA_WHEEL.hatch, 0.02, q.s * FA_WHEEL.row, 0), rod(0.52, 0.6, 0.22, X.black, x + q.x * FA_WHEEL.foot, 0.11, q.s * FA_WHEEL.out), rod(0.3, 0.4, 0.8, side, x + q.x * FA_WHEEL.foot, 0.6, q.s * FA_WHEEL.out));
        continue;
      }
      if (FACTORY_STEPS[i] === 'seats') continue;      // its arms come from the ceiling
      still.add(B(1.7, 0.95, 1.2, X.primer, x - 3.1, 0.475, -3.1), B(1.8, 0.08, 1.3, X.grey, x - 3.1, 0.98, -3.1, 0.02));      // the table from which the arm takes the parts
      if (FACTORY_STEPS[i] === 'side') {      // the printer of the stickers: they fly by themselves
        still.add(B(1.3, 0.62, 0.9, X.white, x - 3.1, 1.33, -3.1, 0.08), B(0.9, 0.06, 0.5, X.black, x - 3.1, 1.65, -3.1, 0)); [X.red, X.gold, X.leaf, X.blue].forEach((m, k) => still.add(B(0.16, 0.16, 0.03, m, x - 3.46 + k * 0.24, 1.3, -2.64, 0.02))); continue;
      }
      still.add(rod(0.75, 0.85, 0.3, X.black, x, 0.15, -3.4), rod(0.5, 0.6, 0.9, side, x, 0.75, -3.4));
    }
    // both ends: gates into the dark
    for (const [x, m] of [[-FA_GAP * 0.72, X.black], [(n - 1) * FA_GAP + FA_GAP * 0.78, X.black]]) still.add(B(0.5, 3.6, 0.6, side, x, 1.8, -1.9), B(0.5, 3.6, 0.6, side, x, 1.8, 1.9), B(0.5, 0.7, 4.4, side, x, 3.7, 0));
    const all = merge(still); all.children.forEach(o => { if (o.material === wall || o.material === wall2) o.castShadow = false; }); g.add(all);
    this.arms = FACTORY_STEPS.map((s, i) => { if (s === 'wheels' || s === 'seats' || s === 'side') return null; const a = this.makeArm(); a.root.position.set(i * FA_GAP, 0, -3.4); g.add(a.root); return a; });
    this.wheelArms = FA_WHEEL.robots.map(q => { const a = this.makeWrench(q), x0 = FACTORY_STEPS.indexOf('wheels') * FA_GAP; a.root.position.set(x0 + q.x * FA_WHEEL.foot, 0, q.s * FA_WHEEL.out); a.rest = new T.Vector3(x0 + q.x * 2.75, 2.0, q.s * 3.95); g.add(a.root, a.tool); return a; });
    this.ceiling = FA_WHEEL.robots.map(q => { const a = this.makeHanging(); a.q = q; a.root.visible = false; g.add(a.root); return a; });
    return g;
  }
  /* The robot arm: turns on its foot, two links, a hand that always hangs down. */
  makeArm() {
    const { X, B, rod, ball, group, merge } = this.F, side = this.armPaint ||= this.kit.std('#ff8c1a', 0.45), L = 3.1;
    const root = group(), up = group(merge(group(B(0.34, 0.34, L, side, 0, 0, L / 2, 0.08), rod(0.34, 0.34, 0.5, X.black, 0, 0, 0, 'x'), B(0.36, 0.1, 1.2, X.black, 0, 0.16, L / 2)))), fore = group(merge(group(B(0.26, 0.26, L, side, 0, 0, L / 2, 0.06), rod(0.27, 0.27, 0.44, X.black, 0, 0, 0, 'x')))), hand = group(merge(group(ball(0.17, X.black, 0, 0, 0), rod(0.1, 0.1, 0.26, X.steel, 0, -0.17, 0), rod(0.24, 0.2, 0.07, X.black, 0, -0.33, 0))));
    up.position.y = 1.35; fore.position.z = L; hand.position.z = L; root.add(up); up.add(fore); fore.add(hand);
    const a = { root, up, fore, hand, L, at: null }; return a;
  }
  /* The small robot at a wheel: two links and a wrench, which always points at the vehicle. s: 1 on the near side, -1 on the far side. */
  makeWrench({ s }) {
    const { X, B, rod, ball, group, merge } = this.F, paint = this.armPaint, L = 1.8, root = group(), up = group(merge(group(B(0.24, 0.24, L, paint, 0, 0, L / 2, 0.06), rod(0.24, 0.24, 0.4, X.black, 0, 0, 0, 'x'), B(0.25, 0.07, 0.8, X.black, 0, 0.11, L / 2)))), fore = group(merge(group(B(0.19, 0.19, L, paint, 0, 0, L / 2, 0.05), rod(0.2, 0.2, 0.34, X.black, 0, 0, 0, 'x')))), hand = group(merge(group(ball(0.17, X.black, 0, 0, 0))));
    up.position.y = 1.15; fore.position.z = L; hand.position.z = L; root.add(up); up.add(fore); fore.add(hand);
    const spin = group(merge(group(rod(0.07, 0.07, 0.24, X.steel, 0, 0, -0.5, 'z'), rod(0.23, 0.23, 0.05, X.black, 0, 0, -0.62, 'z'), ...[0, 1, 2, 3, 4].map(i => rod(0.05, 0.05, 0.11, i ? X.steel : X.gold, 0.16 * Math.cos(i * Math.PI * 0.4), 0.16 * Math.sin(i * Math.PI * 0.4), -0.675, 'z')))));
    const tool = group(merge(group(rod(0.19, 0.16, 0.36, X.gold, 0, 0, -0.18, 'z'), rod(0.12, 0.12, 0.1, X.black, 0, 0, -0.4, 'z'), B(0.12, 0.3, 0.14, X.black, 0, -0.2, -0.12, 0.03))), spin); tool.rotation.y = s > 0 ? 0 : Math.PI;
    return { root, up, fore, hand, tool, spin, L, foot: 1.15, tip: 0, at: null };
  }
  /* An arm that hangs from the ceiling on a long column. Its elbow points outwards. foot: how high it hangs now. */
  makeHanging() {
    const { X, B, rod, ball, group, merge } = this.F, paint = this.armPaint, L = 2, up = group(merge(group(B(0.24, 0.24, L, paint, 0, 0, L / 2, 0.06), rod(0.24, 0.24, 0.4, X.black, 0, 0, 0, 'x'), B(0.25, 0.07, 0.9, X.black, 0, -0.11, L / 2)))), fore = group(merge(group(B(0.19, 0.19, L, paint, 0, 0, L / 2, 0.05), rod(0.2, 0.2, 0.34, X.black, 0, 0, 0, 'x')))), hand = group(merge(group(ball(0.16, X.black, 0, 0, 0))));
    const root = group(merge(group(rod(0.17, 0.17, 9, X.steel, 0, 4.6, 0), rod(0.27, 0.27, 0.3, X.gold, 0, 0.3, 0))), up); fore.position.z = L; hand.position.z = L; up.add(fore); fore.add(hand);
    return { root, up, fore, hand, tool: null, L, foot: 9, tip: 0, bend: -1, at: null };
  }
  /* What holds the seats: a rail with a pair of fingers over each headrest. xs: the seats along the rail, from its middle. */
  makeHolder(xs, head) {
    const { X, B, rod, group, merge } = this.F, a = Math.min(...xs) + head, b = Math.max(...xs) + head, finger = s => group(merge(group(...xs.map(x => B(0.1, 0.2, 0.05, X.black, x + head, -FA_HOLD + 0.025, s * 0.165, 0.01))))), l = finger(-1), r = finger(1);
    const g = group(merge(group(rod(0.06, 0.06, 0.8, X.steel, 0, -0.42, 0), B(b - a + 0.26, 0.09, 0.14, X.gold, (a + b) / 2, -0.83, 0, 0.02), ...xs.map(x => B(0.18, 0.13, 0.4, X.black, x + head, -FA_HOLD + 0.07, 0, 0.03)))), l, r);
    return { g, open: k => { l.position.z = -0.06 * k; r.position.z = 0.06 * k; } };
  }
  /* The tip of the hand goes to this point of the hall. */
  reach(a, p) {
    const x = p.x - a.root.position.x, z = p.z - a.root.position.z, y = p.y + (a.tip ?? 0.37) - (a.foot ?? 1.35), r = Math.hypot(x, z), D = Math.max(0.6, Math.min(2 * a.L - 0.02, Math.hypot(r, y))), rise = Math.atan2(y, r), k = Math.acos(D / (2 * a.L)) * (a.bend || 1);
    a.root.rotation.y = Math.atan2(x, z); a.up.rotation.x = -(rise + k); a.fore.rotation.x = 2 * k; a.hand.rotation.x = rise - k; a.at = p.clone(); if (a.tool) a.tool.position.copy(p); this.dirty = true;
  }
  rest(i) { return new this.T.Vector3(i * FA_GAP - 2.2, 3.1, -2.4); }

  /* ---------- the parking lot ---------- */

  makeLot() {
    const K = this.F, { M, B, group, merge, X } = K, still = group(), g = group(), rnd = trainRandom(5), put = (kind, x, z, k = 1.9) => { const [, , o] = K.make[kind](rnd); o.scale.multiplyScalar(k); o.position.multiplyScalar(k).add(new this.T.Vector3(x, 0, z)); still.add(o); };
    still.add(B(60, 0.2, 44, K.ground('#8fd06c'), 0, -0.16, 0, 0), B(27.4, 0.1, 17.6, M.asphalt, -1, -0.02, 0.6, 0), B(14, 0.1, 4, M.asphalt, -20, -0.021, 7.2, 0));
    for (let r = 0; r < FA_ROW; r++) for (let c = 0; c <= 3; c++) still.add(B(0.14, 0.02, 3.4, M.line, -9 + c * 7.8 - 3.6, 0.04, this.place(r * 3).z, 0));
    for (let i = 0; i < 9; i++) if (i !== 5 && i !== 6) put(i % 3 ? 'tree' : 'bush', -15 + i * 3.6, -11, 2.4);
    for (const z of [-7, -2, 3]) put(z === -2 ? 'bush' : 'tree', 16, z, 2.4); put('flowers', -17, 1, 2.4); put('tree', -18, -4, 2.4); put('house', 5, -11.6, 3); put('bush', 9, 11.4, 2); put('flowers', 0, 11.4, 2); put('bush', -9, 11.4, 2);
    // the factory at the edge, where the vehicles come from
    still.add(B(6, 4, 7, K.ground('#dfeaf2'), -27, 2, 7.2, 0), B(0.2, 3, 4, X.black, -23.95, 1.5, 7.2, 0), B(6.2, 0.4, 7.2, X.blue, -27, 4.1, 7.2, 0));
    g.add(merge(still)); g.visible = false; return g;
  }
  /* The place of the i-th vehicle: from the back to the front, in each row from the right to the left (the owner's wish): they come from the left at the front, so the way is always free. */
  place(i) { return new this.T.Vector3(-9 + (2 - i % 3) * 7.8 + 0.3, 0.03, -5 + Math.floor(i / 3) * 4.4); }

  /* The turntable on which the order is seen from all sides. */
  makeTable() {
    const { mesh, X, group, merge } = this.F, T = this.T, g = group(merge(group(mesh(new T.CylinderGeometry(4.2, 4.4, 0.3, 72), X.white, 0, -0.17, 0), mesh(new T.CylinderGeometry(3.9, 3.9, 0.04, 72), this.kit.std('#8fc4ea', 0.5), 0, 0, 0)))); g.visible = false; return g;
  }

  /* ---------- state ---------- */

  get level() { return FACTORY_LEVELS[this.state.level]; }
  get step() { return this.level.steps[this.state.at]; }
  newCar(state) { const free = FACTORY_LEVELS[state.level].free; return { ...state, at: 0, have: {}, order: free ? null : factoryOrder(state.order), choices: null }; }
  save() { this.on.save({ ...this.state }); }
  load(state) {
    this.letGo(); this.tweens.clear(); this.quiet();
    this.dispose(this.shown); this.shown = null; for (const g of this.parked) this.dispose(g); this.parked = [];
    this.state = state?.have ? { ...state } : this.newCar({ level: 1, cars: [], order: null });
    if (!FACTORY_LEVELS[this.state.level]) Object.assign(this.state, { level: 1, choices: null });
    // a vehicle begun when the stations had another order: it goes on at the first part that is missing
    const steps = this.level.steps, h = this.state.have, first = steps.findIndex(s => !h[s]), at = first < 0 ? steps.length : first;
    if (at !== this.state.at) { this.state.have = Object.fromEntries(Object.entries(h).filter(([s]) => steps.indexOf(s) < at)); this.state.at = at; this.state.choices = null; }
    this.busy = false; this.wrong = null; this.el.root.dataset.busy = ''; this.el.card.classList.remove('done'); this.lotNo = Math.max(0, Math.ceil(this.state.cars.length / FA_LOT) - 1);
    this.showLine(); this.fresh = 45;
    if (!state?.have) this.save();
  }
  start(level) { this.state = this.newCar({ ...this.state, level }); this.save(); this.load(this.state); }
  /* This vehicle from the beginning, the order stays. */
  restart() { if (this.phase !== 'line' || this.busy) return false; Object.assign(this.state, { at: 0, have: {}, choices: null }); this.save(); this.load(this.state); }

  dispose(o) { if (!o) return; o.removeFromParent(); o.traverse(m => m.isMesh && m.geometry.dispose()); }
  setPhase(p) {
    this.el.ride.hidden = true; this.chosen = null; this.phase = p; this.el.root.dataset.phase = p; this.hall.visible = p === 'line'; this.lot.visible = p === 'park'; this.table.visible = p === 'order';
    this.scene.background = new this.T.Color({ line: '#cfdde8', park: '#a9dcf7', order: '#dcebf6' }[p]);
    if (this.car) this.car.g.visible = p === 'line';
    for (const c of this.parked) c.visible = p === 'park';
    this.frame(true); this.dirty = true; this.fresh = Math.max(this.fresh || 0, 8);
  }

  /* ---------- the conveyor ---------- */

  stationX(step = this.step) { return FACTORY_STEPS.indexOf(step) * FA_GAP; }
  /* Puts the vehicle there as far as it is built. */
  showLine() {
    if (this.car) this.dispose(this.car.g);
    const v = this.state.have, F = this.F, g = F.group(), pallet = F.merge(F.group(F.B(2.4, 0.12, 0.9, F.X.gold, 0, 0.06, 0), F.B(0.3, 0.2, 0.9, F.X.black, -0.8, 0.2, 0), F.B(0.3, 0.2, 0.9, F.X.black, 0.8, 0.2, 0)));
    this.car = { g, pallet, parts: {}, turns: [], paint: F.X.primer.clone() }; g.add(pallet); this.scene.add(g);
    if (v.paint) this.tint(v.paint);
    for (const s of FACTORY_STEPS) if (v[s] && s !== 'paint') this.fit(s, v[s]);
    const x = this.step ? this.stationX() : (FACTORY_STEPS.length - 1) * FA_GAP; g.position.set(x, FA_BELT, 0); this.roll(0);
    this.arms.forEach((a, i) => a && this.reach(a, this.rest(i))); for (const a of this.wheelArms) this.reach(a, a.rest); this.hideCeiling();
    this.setPhase('line'); this.fillShelf(); this.showCard(); this.showCount();
    if (!this.step) this.finish();
  }
  tint(id) { const m = this.F.color('paint', id); this.car.paint.color.copy(m.color); this.car.paint.roughness = m.roughness; this.car.paint.metalness = 0; }
  model(step, id, kind = this.state.have.body) {
    const F = this.F, m = this.car.paint;
    if (step === 'body') return { g: F.body(id, m) };
    if (step === 'wheels') return F.wheels(kind, id);
    return { g: step === 'seats' ? F.seats(kind, id) : step === 'side' ? F.side(kind, id) : F.top(kind, id, m) };
  }
  fit(step, id) { const o = this.model(step, id); this.car.parts[step] = o.g; if (o.list) this.car.turns = o.list; this.car.g.add(o.g); return o.g; }
  /* The conveyor and the vehicle go on together. */
  roll(dx) { this.car.g.position.x += dx; this.slats.position.x = this.car.g.position.x; this.dirty = true; }
  travel(to, end) {
    const from = this.car.g.position.x, far = to - from; FlatSound.start('factory-belt', 'hum');
    this.tween(Math.max(0.6, far / 5.5), t => this.roll(from + far * ease(t) - this.car.g.position.x), () => { FlatSound.stop('factory-belt'); Sound.click(); end(); });
  }

  /* The shelf: the choices of this station. They are saved, so they do not change when the game is opened again. */
  fillShelf() {
    const s = this.step, L = this.level, st = this.state;
    if (s && !st.choices) { st.choices = factoryChoices(s, st.order?.[s], L.show, !L.free); this.save(); }
    this.el.shelf.innerHTML = !s ? '' : st.choices.map(id => `<div class="part${this.wrong?.includes(id) ? ' notyet' : ''}" data-id="${id}" role="button" aria-label="${choiceName(s, id)}"><img src="${this.icon(s, id)}" alt="" draggable="false"></div>`).join('');
    this.el.shelf.classList.toggle('many', !!L.free); this.el.root.dataset.many = L.free ? 1 : '';
  }
  showCount() { const n = this.state.cars.length; this.el.count.textContent = n || ''; this.el.park.classList.toggle('off', !n); }

  /* Small pictures of the parts, each made once. */
  shot(o, look, from, fov, w = 256, h = 256) {
    const T = this.T, r = this.renderer, s = new T.Scene(), sun = new T.DirectionalLight('#fff', 2), k = new T.PerspectiveCamera(fov, w / h, 0.1, 80);
    s.environment = this.scene.environment; s.environmentIntensity = 0.75; sun.position.set(-3, 7, 6); s.add(sun, new T.HemisphereLight('#fff', '#b9c4d0', 0.6), o);
    k.position.set(...from); k.lookAt(...look);
    r.setPixelRatio(1); r.setSize(w, h, false); r.setClearColor(0, 0); r.render(s, k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.el.canvas, 0, 0);
    s.remove(o); this.dispose(o); this.sized = false; this.resize(); this.fresh = Math.max(this.fresh || 0, 4);
    return c.toDataURL();
  }
  icon(step, id) {
    const key = step + id; if (this.icons[key]) return this.icons[key];
    const F = this.F, { X, B, rod, group } = F; let o, a;
    if (step === 'body') { o = F.body(id, X.primer); const l = FACTORY_BODY[id].long; a = [[l * 0.03, 1.0, 0], [l * 0.6, 3.6, 14], l > 5.3 ? 28 : l > 4.7 ? 23 : 19.5]; if (id === 'double') a[0][1] = 1.45; a[2] *= 0.6; a.push(330, 196); }
    else if (step === 'wheels') { o = F.wheel(id, 1); a = [[0, 0, 0], [1.6, 0.8, 7], 21]; }
    else if (step === 'paint') { const m = F.color('paint', id); o = group(rod(0.8, 0.66, 1.3, X.steel, 0, 0, 0), rod(0.84, 0.84, 0.1, X.grey, 0, 0.66, 0), rod(0.74, 0.74, 0.1, m, 0, 0.7, 0), B(0.34, 0.7, 0.1, m, 0.2, 0.42, 0.77, 0.05), B(0.26, 0.4, 0.1, m, -0.14, 0.54, 0.78, 0.05), rod(0.52, 0.5, 0.5, m, 0, -0.22, 0.34)); a = [[0, 0.02, 0], [0, 4, 6.2], 19]; }
    else if (step === 'seats') { o = F.chair(F.color('seats', id)); o.rotation.y = -0.5; a = [[-0.02, 0.32, 0], [0, 1.2, 3], 19]; }
    else if (step === 'side') { o = F.sticker(id, 1.5); a = [[0, 0, 0], [0.3, 0.2, 4], ['stripe', 'checks'].includes(id) ? 23 : 17]; }
    else { o = group(B(2.2, 0.12, 1.5, X.primer, 0, -0.07, 0, 0.05)); if (id !== 'plain') o.add(F.thing(id, 1.9)); o.rotation.y = -0.5; const t = FA_TALL[id]; a = t ? [[0, t * 0.43, 0], [0, 3, 8], Math.max(13, t * 11)] : [[0, 0.16, 0], [0, 3.4, 7.4], 16]; }
    return this.icons[key] = this.shot(o, ...a);
  }

  /* ---------- the order ---------- */

  showCard() {
    const o = this.state.order; this.el.card.hidden = !o; if (!o) return;
    const key = JSON.stringify(o); if (this.cardKey === key) return;
    const S = FACTORY_BODY[o.body];
    this.cardKey = key; this.el.card.querySelector('img').src = this.shot(this.F.vehicle(o, true).g, [0, (S.roof + (FA_TALL[o.top] || 0.2)) * 0.5, 0], [S.long * 0.85, 4.6, 12], Math.max(S.long > 5.3 ? 24.5 : S.long > 4.7 ? 21 : 18.5, 5.6 * (S.roof + (FA_TALL[o.top] || 0.2))), 480, 340);
  }
  /* The card was touched: the order stands on a turntable, one can turn it. The conveyor is not drawn meanwhile. */
  look(on = this.phase !== 'order') {
    if (!this.state.order || this.phase === 'park' || (on && this.busy)) return;
    if (on === (this.phase === 'order')) return;
    Sound.click(); this.letGo();
    if (!on) { this.dispose(this.shown); this.shown = null; this.setPhase('line'); return; }
    this.shown = this.F.vehicle(this.state.order, true).g; this.shown.rotation.y = -0.6; this.scene.add(this.shown); this.spin = 0.45; this.setPhase('order'); this.on.say(factoryName(this.state.order));
  }

  /* ---------- a choice ---------- */

  take(e) {
    const tile = e.target.closest('.part'); this.idle = 0;
    if (!tile || e.button || this.busy || this.finger !== null || this.phase !== 'line' || tile.classList.contains('notyet')) return;
    e.preventDefault(); this.finger = e.pointerId; Sound.pick();
    this.held = { id: tile.dataset.id, x: e.clientX, y: e.clientY }; this.el.drag.src = tile.querySelector('img').src; this.move(e);
  }
  move(e) {
    if (this.turning) { const dx = e.clientX - this.turning.x; this.turning.x = e.clientX; this.shown.rotation.y += dx * 0.012; this.spin = 0; this.dirty = true; return; }
    const h = this.held; if (!h) return;
    h.far ||= Math.hypot(e.clientX - h.x, e.clientY - h.y) > 12;
    const z = this.el.root.getBoundingClientRect(); this.el.drag.hidden = !h.far; this.el.drag.style.transform = `translate(${e.clientX - z.left - 70}px, ${e.clientY - z.top - (e.pointerType === 'touch' ? 120 : 70)}px)`;
  }
  up(e) {
    const h = this.held, a = this.el.desk.getBoundingClientRect(); this.letGo();
    // a touch is enough; dragged, the part must come over the picture
    if (h && e.type === 'pointerup' && (!h.far || (e.clientX > a.left && e.clientX < a.right && e.clientY > a.top && e.clientY < a.bottom))) this.choose(h.id);
  }
  letGo() { this.finger = null; this.held = this.turning = null; this.el.drag.hidden = true; }
  deskDown(e) {
    this.idle = 0; if (e.target.closest('button') || e.button || this.finger !== null) return;
    if (this.phase === 'order') { this.finger = e.pointerId; this.turning = { x: e.clientX }; }
    else if (this.phase === 'park') this.tapParked(e);
  }
  choose(id) {
    const s = this.step, st = this.state; if (!s || this.busy) return;
    const right = !st.order || st.order[s] === id; this.busy = true; this.on.say(choiceName(s, id)); this.el.root.dataset.busy = 1;
    this.work(s, id, right, () => {
      this.busy = false; this.el.root.dataset.busy = '';
      if (!right) { (this.wrong ||= []).push(id); this.fillShelf(); this.el.shelf.querySelector(`[data-id="${id}"]`)?.classList.add('no'); return; }
      this.wrong = null; st.have[s] = id; st.at++;
      st.choices = null; this.save();
      if (!this.step) { this.finish(); return; }
      this.busy = true; this.fillShelf(); this.travel(this.stationX(), () => { this.busy = false; });
    });
  }
  /* The arm fetches the part, brings it over the vehicle, and lets it down, or shakes it and takes it back. */
  work(s, id, right, end) {
    if (s === 'wheels') { this.workWheels(id, right, end); return; } if (s === 'seats') { this.workSeats(id, right, end); return; } if (s === 'side') { this.workSticker(id, right, end); return; }
    const T = this.T, V = (x, y, z) => new T.Vector3(x, y, z), i = FACTORY_STEPS.indexOf(s), arm = this.arms[i], rest = this.rest(i), car = this.car.g.position, x0 = i * FA_GAP, hum = on => on ? FlatSound.start('factory-arm', 'fan') : FlatSound.stop('factory-arm');
    const kind = s === 'body' ? id : this.state.have.body, S = FACTORY_BODY[kind], paint = s === 'paint', table = V(x0 - 3.1, 1.75, -3.1);
    let part, grip, lift;
    if (paint) { part = this.F.group(this.F.rod(0.2, 0.2, 0.42, this.F.X.steel, 0, -0.21, 0), this.F.rod(0.21, 0.21, 0.16, this.F.color('paint', id), 0, -0.21, 0), this.F.cone(0.13, 0.2, this.F.X.black, 0, -0.6, 0)); grip = V(0, 0, 0); }
    else part = this.model(s, id, kind).g;
    const carrier = this.F.group(part); carrier.position.copy(car); this.scene.add(carrier);
    if (!grip) { const b = new T.Box3().setFromObject(part).translate(car.clone().negate()); grip = V((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2); if (s === 'top') grip.x = S.bar[0] + 0.001; }
    const stands = this.state.have.top, tall = !stands || stands === 'plain' ? 0 : FA_TALL[stands] || 0.35, over = x => S.roof + 1 + tall * Math.max(0, Math.min(1, 2.2 - Math.abs(x - S.deck[0]) / 0.7));      // the spray gun goes over what stands on the roof
    lift = V(0, paint ? S.roof + 1.1 : 1.15, paint ? -1.2 : 0);
    const big = !paint, from = big ? V(0, 3.9 - grip.y + 1.2, -0.6) : table.clone().sub(car).sub(grip);      // large parts come from above, small ones from the table
    const put = o => { carrier.position.copy(car).add(o); this.reach(arm, carrier.position.clone().add(grip)); }, mix = (a, b, t) => a.clone().lerp(b, t), steps = [];
    const start = arm.at || rest, first = car.clone().add(from).add(grip);
    carrier.scale.setScalar(0.001); carrier.position.copy(car).add(from);
    steps.push([0.4, t => { this.reach(arm, mix(start, first, ease(t))); if (!big) { carrier.scale.setScalar(Math.max(0.001, Math.min(1, t * 1.6))); carrier.position.copy(first).sub(grip.clone().multiplyScalar(carrier.scale.x)); } }, () => { carrier.scale.setScalar(1); carrier.position.copy(car).add(from); Sound.click(); hum(true); }]);
    steps.push([0.65, t => { const o = mix(from, lift, ease(t)); o.y += (big ? 0 : 0.9) * Math.sin(Math.PI * t); put(o); }]);
    if (!right) {
      steps.push([0.75, t => { const o = lift.clone(); o.x += 0.28 * Math.sin(t * Math.PI * 6) * (1 - t * 0.4); put(o); }, () => Sound.bump()], [0.55, t => { const o = mix(lift, from, ease(t)); o.y += (big ? 0 : 0.9) * Math.sin(Math.PI * t); put(o); }], [0.18, t => { if (!big) carrier.scale.setScalar(Math.max(0.001, 1 - t)); }, () => { hum(false); this.dispose(carrier); }]);
    } else if (paint) {
      const L = S.long / 2 + 0.2, c0 = this.car.paint.color.clone(), c1 = this.F.color('paint', id).color; let n = 0;
      steps.push([0.25, t => put(mix(lift, V(-L, lift.y, 0.3), ease(t))), () => { FlatSound.start('factory-spray', 'sizzle'); }]);
      steps.push([1.9, t => {
        const k = t * 3, x = -L * Math.cos(Math.PI * k), o = V(x, over(x), 0.4 * Math.sin(k * 5)); put(o); this.car.paint.color.lerpColors(c0, c1, ease(t));
        for (; n < t * 30; n++) this.puff(car.clone().add(V(o.x + (Math.random() - 0.5) * 0.7, S.roof * (0.3 + 0.75 * Math.random()) + 0.1, (Math.random() - 0.3) * 2)), c1);
      }, () => { FlatSound.stop('factory-spray'); this.tint(id); }], [0.4, t => put(mix(V(L, S.roof + 1, 0), V(0, S.roof + 1.4, -1.2), ease(t))), () => { hum(false); this.dispose(carrier); }]);
    } else {
      steps.push([0.42, t => put(mix(lift, V(0, 0, 0), ease(t)))]);
      steps.push([0.05, () => {}, () => { hum(false); Sound.snap(); this.dispose(carrier); this.fit(s, id); this.settle(); }]);
    }
    steps.push([0.45, t => { const a = arm.at0 ||= arm.at.clone(); this.reach(arm, mix(a, rest, ease(t))); }, () => { arm.at0 = null; }]);
    const go = () => { const m = steps.shift(); if (!m) { end(); return; } this.tween(m[0], m[1], () => { m[2]?.(); go(); }); };
    go();
  }
  /* The four robots, almost at the same time: each takes a wheel at its middle out of the hatch, brings it to the side of the vehicle, pushes it onto the axle and tightens the nuts. */
  workWheels(id, right, end) {
    const T = this.T, V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a.clone().lerp(b, ease(Math.max(0, Math.min(1, t)))), S = FACTORY_BODY[this.state.have.body], car = this.car, base = car.g.position.clone(), { g, list } = this.model('wheels', id), x0 = this.stationX('wheels');
    car.g.add(g);      // the wheels belong to the vehicle from the start, they only are somewhere else
    const jobs = this.wheelArms.map((arm, i) => {
      const q = FA_WHEEL.robots[i], w = list[i], axle = w.position.clone().add(base), r = w.position.y, hatch = V(x0 + q.x * FA_WHEEL.hatch, r + 0.14, q.s * FA_WHEEL.row), z = d => V(0, 0, q.s * d), tip = 0.14 + 0.11 * r + 0.73;
      return { arm, w, q, axle, hatch, r, z, tip, late: q.x < 0 ? 0.16 : 0, out: hatch.clone().add(V(0, 0.3, q.s * 0.35)), before: axle.clone().add(z(0.85)), done: {} };
    });
    // how long each part of the work takes, one after the other
    const parts = right ? { rise: 0.45, grip: 0.2, pull: 0.25, carry: 0.65, push: 0.38, turn: 1.05, back: 0.28, home: 0.5 } : { rise: 0.45, grip: 0.2, pull: 0.25, carry: 0.65, shake: 0.75, carry2: 0.6, pull2: 0.25, back: 0.2, home: 0.5 };
    const names = Object.keys(parts), total = names.reduce((n, k) => n + parts[k], 0), once = (j, k, f) => { if (!j.done[k]) { j.done[k] = true; f(); } };
    const step = (j, time) => {
      let k = 0, t = Math.max(0, time); while (k < names.length - 1 && t >= parts[names[k]]) t -= parts[names[k++]];
      const name = names[k], u = Math.min(1, t / parts[name]), { arm, w, q, axle, hatch, out, before, z, tip, r } = j, near = q.s > 0; let hub = null, hand = null;
      // the wheel is at hub; the robot holds it there, or its hand is somewhere else
      if (name === 'rise') { hub = hatch.clone(); hub.y += (2 * r + 0.3) * (ease(Math.min(1, u * 1.25)) - 1); hand = mix(arm.rest, hatch.clone().add(z(tip + 0.45)), u); }
      else if (name === 'grip') { hub = hatch; hand = hatch.clone().add(z(tip + 0.45 * (1 - ease(u)))); }
      else if (name === 'pull') { if (near) once(j, 'grip', () => Sound.click()); hub = mix(hatch, out, u); }
      else if (name === 'carry') { hub = mix(out, before, u); hub.y += 0.3 * Math.sin(Math.PI * u); w.rotation.z = -q.x * 0.9 * (1 - ease(u)) * ease(Math.min(1, u * 5)); }
      else if (name === 'push') { hub = axle.clone().add(z(0.85 * (1 - u * u))); w.rotation.z = 0; }
      else if (name === 'turn') {
        hub = axle; once(j, 'on', () => { if (near) { Sound.tone('sine', 190, 80, 0, 0.12, 0.3); Sound.wrench(q.x > 0 ? 1 : 0.93); } if (near && q.x > 0) this.settle(); });
        // it runs up, then goes on in small jerks
        const s = u * parts.turn; arm.spin.rotation.z = -(s < 0.6 ? 34 * s * s : 12.2 + 0.32 * Math.floor((s - 0.6) / 0.046)); hand = axle.clone().add(z(tip)); if (s > 0.6 && s < 1) hand.y += 0.012 * Math.sin(s * 137);
      } else if (name === 'shake') { if (near && q.x > 0) once(j, 'no', () => Sound.bump()); hub = before.clone(); hub.x += 0.26 * Math.sin(u * Math.PI * 6) * (1 - u * 0.4); }
      else if (name === 'carry2') { hub = mix(before, out, u); hub.y += 0.3 * Math.sin(Math.PI * u); } else if (name === 'pull2') hub = mix(out, hatch, u);
      else {
        const from = (right ? axle : hatch).clone(), away = from.clone().add(z(tip + 0.6)); hub = from; hand = name === 'back' ? mix(from.clone().add(z(tip)), away, u) : mix(away, arm.rest, u);
        if (!right && name === 'home') hub.y -= (2 * r + 0.3) * ease(u);
      }
      w.position.copy(hub).sub(base); this.reach(arm, hand || hub.clone().add(z(tip)));
    };
    FlatSound.start('factory-arm', 'fan');
    this.tween(total + 0.16, t => { for (const j of jobs) step(j, t * (total + 0.16) - j.late); }, () => {
      FlatSound.stop('factory-arm');
      if (right) { this.car.parts.wheels = g; this.car.turns = list; } else this.dispose(g);
      end();
    });
  }
  hideCeiling() { for (const a of this.ceiling) { a.root.visible = false; this.dispose(a.tool); a.tool = null; } }
  /* Four arms come down from the ceiling (the owner's idea), which is never seen, and set the seats all at once: one each, in a bus three each; where there are only two seats, two arms come. The double-decker: first the lower floor, then the upper one. */
  workSeats(id, right, end) {
    const T = this.T, V = (x, y, z) => new T.Vector3(x, y, z), kind = this.state.have.body, S = FACTORY_BODY[kind], car = this.car, base = car.g.position.clone(), all = this.F.seatPlaces(kind), mid = (Math.max(...S.seats) + Math.min(...S.seats)) / 2, floors = S.upper && right ? [0, 1] : [0], lap = u => Math.max(0, Math.min(1, u));
    const parts = right ? { come: 0.85, down: 0.7, open: 0.22, up: 0.4, leave: 0.55 } : { come: 0.85, shake: 0.75, leave: 0.7 }, names = Object.keys(parts), total = names.reduce((n, k) => n + parts[k], 0), late = 0.12;
    const round = () => {
      const floor = floors.shift(); if (floor === undefined) { FlatSound.stop('factory-arm'); this.hideCeiling(); if (right) { for (const o of [...loads]) this.dispose(o); this.fit('seats', id); } end(); return; }
      const jobs = this.ceiling.map(arm => {
        const { q } = arm, list = all.filter(p => p.up === floor && p.z * q.s > 0 && (S.seats.length === 1 ? q.x > 0 : (p.x - mid) * q.x > 0)); if (!list.length) return null;
        const xs = list.map(p => p.x), x = (Math.max(...xs) + Math.min(...xs)) / 2, p = list[0], load = this.F.seats(kind, id, list), hold = this.makeHolder(xs.map(v => v - x), p.head); car.g.add(load); loads.push(load); this.hall.add(hold.g); arm.tool = hold.g; arm.root.visible = true;
        arm.root.position.set(base.x + x + q.x * 0.75, 0, q.s * 1.35);
        return { arm, load, hold, late: q.x > 0 ? 0 : late, hand: base.clone().add(V(x, p.y + p.tall + FA_HOLD, p.z)), over: S.roof - p.y + 0.3, done: {} };
      }).filter(Boolean);
      const once = (j, k, f) => { if (!j.done[k]) { j.done[k] = true; f(); } };
      const step = (j, time) => {
        let k = 0, t = Math.max(0, time); while (k < names.length - 1 && t >= parts[names[k]]) t -= parts[names[k++]];
        const name = names[k], u = lap(t / parts[name]), { arm, load, hold, hand, over } = j; let high = over, side = 0, roof = 0, open = 0, free = false;      // high: over its place; roof: how far up at the ceiling
        if (name === 'come') roof = 1 - ease(u);
        else if (name === 'down') high = over * (1 - ease(u));
        else if (name === 'open') { high = 0; open = ease(u); free = true; once(j, 'set', () => { if (j === jobs[0]) { Sound.snap(); this.settle(); } else if (j === jobs[jobs.length - 1]) Sound.click(); }); }
        else if (name === 'up') { high = over * ease(u); open = 1; free = true; }
        else if (name === 'shake') { if (j === jobs[0]) once(j, 'no', () => Sound.bump()); side = 0.26 * Math.sin(u * Math.PI * 6) * (1 - u * 0.4); }
        else { roof = ease(u); free = right; open = right ? 1 : 0; }
        // the column comes down first, then the arm stretches
        const top = hand.y + over + 2.4 - 0.5 * (over - high), rise = 7 * roof; arm.foot = top + rise; arm.root.position.y = arm.foot;
        const p = hand.clone().add(V(side, high + rise + 0.35 * Math.sin(Math.PI * roof), 0)); this.reach(arm, p); hold.open(open);
        load.position.copy(free ? V(0, 0, 0) : p.clone().sub(hand));
      };
      for (const j of jobs) step(j, 0);
      this.tween(total + late, t => { for (const j of jobs) step(j, t * (total + late) - j.late); }, () => { for (const j of jobs) { this.dispose(j.hold.g); j.arm.tool = null; if (!right) this.dispose(j.load); } round(); });
    }, loads = [];
    FlatSound.start('factory-arm', 'fan'); round();
  }
  /* The stickers fly by themselves (the owner's idea): out of the printer, round the rear of the vehicle, and onto both sides. */
  workSticker(id, right, end) {
    const T = this.T, V = (x, y, z) => new T.Vector3(x, y, z), kind = this.state.have.body, S = FACTORY_BODY[kind], g = this.F.side(kind, id), mouth = V(-3.1, 1.75 - FA_BELT, -3.1); this.car.g.add(g);
    const list = [...g.children].map((o, i) => {
      const s = i ? -1 : 1, home = o.position.clone(), before = home.clone().add(V(0, 0.3, s * 1.15)), way = new T.CatmullRomCurve3(s > 0 ? [mouth, mouth.clone().add(V(0, 0.9, 0.3)), V(-S.long / 2 - 0.75, 1.75, -0.2), V(home.x - 1.1, home.y + 0.75, home.z + 1.3), before] : [mouth, mouth.clone().add(V(0, 0.7, 0)), before]);
      return { o, s, home, before, way, size: o.scale.x };
    });
    const fly = (sec, back, then) => this.tween(sec, t => { const u = back ? 1 - ease(t) : ease(t); for (const q of list) { q.o.position.copy(q.way.getPoint(u)); q.o.scale.setScalar(q.size * Math.max(0.001, Math.min(1, u * 4))); q.o.rotation.z = q.s * 2 * Math.PI * (1 - u); } }, then);
    Sound.tone('sine', 320, 760, 0, 0.35, 0.09);
    fly(1.25, false, () => {
      if (right) this.tween(0.24, t => { for (const q of list) q.o.position.lerpVectors(q.before, q.home, t * t); }, () => {
        Sound.snap(); this.car.parts.side = g; this.settle();
        this.tween(0.35, t => { for (const q of list) q.o.scale.setScalar(q.size * (1 + 0.16 * Math.sin(Math.PI * t))); }, () => { for (const q of list) { q.o.scale.setScalar(q.size); q.o.position.copy(q.home); q.o.rotation.z = 0; } end(); });
      });
      else { Sound.bump(); this.tween(0.75, t => { for (const q of list) q.o.position.x = q.before.x + 0.26 * Math.sin(t * Math.PI * 6) * (1 - t * 0.4); }, () => fly(0.9, true, () => { this.dispose(g); end(); })); }
    });
  }
  /* The vehicle gives a little under the new part. */
  settle() { const g = this.car.g; this.tween(0.28, t => { g.position.y = FA_BELT - 0.05 * Math.sin(Math.PI * t); }, () => { g.position.y = FA_BELT; }); }
  puff(at, color) { const p = this.puffs.reduce((a, b) => a.age / a.life > b.age / b.life ? a : b); p.age = 0; p.life = 0.7 + Math.random() * 0.3; p.o.position.copy(at); p.o.material.color.copy(color); p.o.visible = true; }

  /* ---------- finished ---------- */

  /* It hoots, flashes, and drives off the conveyor to its place on the parking lot. Then the next vehicle begins. */
  finish() {
    const st = this.state, v = { ...st.have }, name = factoryName(v), car = this.car; this.busy = true; this.el.root.dataset.busy = 1; this.el.card.classList.add('done');
    st.cars.push(FACTORY_SAVED.map(s => v[s] || '')); const n = st.cars.length - 1; this.state = this.newCar(st); this.cardKey = null; this.save();
    this.on.joy(); this.on.say(name); this.flash(3);
    this.tween(0.6, () => {}, () => { this.honk(); });
    this.tween(1.5, () => {}, () => {
      const x = car.g.position.x, y = car.g.position.y; car.pallet.visible = false; FlatSound.start('factory-drive', 'hum');
      this.tween(1.5, t => { const d = 11 * t * t; this.drive(car, x + d, y - 0.0, 0); }, () => { this.arrive(v, n); });
    });
  }
  drive(car, x, y, z) { const p = car.g.position, dx = x - p.x; p.set(x, y, z); for (const w of car.turns) w.rotation.z -= dx / 0.45; this.dirty = true; }
  /* The lights of a vehicle: all police, fire and warning lights blink. */
  flash(sec) { const { flashR, flashB, flashO, lamp } = this.F.X; this.tween(sec, t => { const on = Math.floor(t * sec * 5) % 2, k = t < 1; flashR.emissiveIntensity = k && on ? 2.2 : 0.25; flashB.emissiveIntensity = k && !on ? 2.2 : 0.25; flashO.emissiveIntensity = k && on ? 1.8 : 0.25; lamp.emissiveIntensity = k && t < 0.6 && on ? 1.6 : 0.25; }); }
  arrive(v, n) {
    this.lotNo = Math.floor(n / FA_LOT); this.fillLot(n); this.setPhase('park'); this.showArrows();
    const F = this.F.vehicle(v), g = F.g, to = this.place(n % FA_LOT), lane = 7.2, car = { g, turns: F.wheels }; this.scene.add(g); this.parked.push(g); g.userData.v = v;
    // along the lane at the front, round the corner between the rows, and into its place
    const pts = [[-24, lane], [to.x - 6.5, lane], [to.x - 5.2, (lane + to.z) / 2 + 0.4], [to.x - 3.4, to.z], [to.x, to.z]].map(([x, z]) => new this.T.Vector3(x, 0.03, z)), path = new this.T.CatmullRomCurve3(to.z > 3 ? [pts[0], new this.T.Vector3(to.x - 5, 0.03, (lane + to.z) / 2 + 0.2), pts[4]] : pts, false, 'centripetal'), long = path.getLength();
    let gone = 0; g.position.copy(pts[0]);
    this.tween(Math.min(4.2, 1.6 + long / 11), t => { const k = 1 - (1 - t) ** 1.7, p = path.getPointAt(k), d = path.getTangentAt(k), ds = k * long - gone; gone = k * long; g.position.copy(p); g.rotation.y = Math.atan2(-d.z, d.x); for (const w of car.turns) w.rotation.z -= ds / 0.45; this.dirty = true; }, () => {
      FlatSound.stop('factory-drive'); Sound.snap(); g.rotation.y = 0; this.F.merge(g); this.showCount(); this.live(g);
      this.tween(2.4, () => {}, () => { this.busy = false; this.el.root.dataset.busy = ''; this.toLine(); });
    });
  }

  /* The vehicles of one parking lot. The others are only a list: that keeps it fast. upTo: without this one and those after it. */
  fillLot(upTo = Infinity) {
    for (const g of this.parked) this.dispose(g); this.parked = [];
    const first = this.lotNo * FA_LOT;
    this.state.cars.slice(first, first + FA_LOT).forEach((c, i) => {
      if (first + i >= upTo) return;
      const v = Object.fromEntries(FACTORY_SAVED.map((s, k) => [s, c[k] || undefined])), g = this.F.vehicle(v, true).g; g.position.copy(this.place(i)); g.userData.v = v; this.scene.add(g); this.parked.push(g);
    });
  }
  showArrows() { const last = Math.ceil(this.state.cars.length / FA_LOT) - 1; this.el.prev.hidden = this.lotNo <= 0; this.el.next.hidden = this.lotNo >= last; }
  /* A visit to the parking lots, by the button. */
  toPark(lot = 1e9) {
    if (this.busy || !this.state.cars.length || this.phase === 'park') return;
    if (this.phase === 'order') this.look(false);
    Sound.click(); this.lotNo = Math.min(lot, Math.ceil(this.state.cars.length / FA_LOT) - 1); this.fillLot(); this.setPhase('park'); this.showArrows(); this.on.say('Parking lot');
  }
  visit(d) { if (this.busy || this.phase !== 'park') return; const last = Math.ceil(this.state.cars.length / FA_LOT) - 1, n = Math.max(0, Math.min(last, this.lotNo + d)); if (n === this.lotNo) return; Sound.click(); this.lotNo = n; this.fillLot(); this.setPhase('park'); this.showArrows(); }
  toLine() {
    if (this.busy) return;
    for (const g of this.parked) this.dispose(g); this.parked = [];
    this.el.card.classList.remove('done'); this.showLine();
    if (!this.state.at) { this.busy = true; this.car.g.position.x = -FA_GAP; this.frame(true); this.travel(0, () => { this.busy = false; }); }
  }
  /* A touch on a parked vehicle: it hops, flashes and says what it is. */
  tapParked(e) {
    if (this.busy) return;
    const T = this.T, a = this.el.desk.getBoundingClientRect(), ray = this.ray ||= new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - a.left) / a.width * 2 - 1, 1 - (e.clientY - a.top) / a.height * 2), this.camera);
    let best = null, near = 1e9; for (const g of this.parked) { const b = new T.Box3().setFromObject(g).expandByScalar(0.15), hit = ray.ray.intersectBox(b, new T.Vector3()), d = hit && hit.distanceTo(ray.ray.origin); if (hit && d < near) { near = d; best = g; } }
    if (!best) return;
    this.on.say(factoryName(best.userData.v)); this.live(best);
    // the steering wheel above it: this one can be driven
    const p = best.position.clone(); p.y += FACTORY_BODY[best.userData.v.body].roof + 0.5; p.project(this.camera);
    this.chosen = best.userData.v; const b = this.el.ride; b.style.left = Math.max(60, Math.min(a.width - 60, (p.x + 1) / 2 * a.width)) + 'px'; b.style.top = Math.max(110, (1 - p.y) / 2 * a.height) + 'px'; b.hidden = true; void b.offsetWidth; b.hidden = false;
  }
  ride() { if (this.phase !== 'park' || !this.chosen) return; Sound.click(); this.on.ride(this.chosen, this.lotNo); }
  /* A parked vehicle shows what it can do: what stands on its roof and its own body move, each in its own way. All of it ends as it began. */
  live(g) {
    if (g.userData.busy) return; g.userData.busy = true;
    const v = g.userData.v, y = g.position.y, x = g.position.x, V = (a, b, c) => new this.T.Vector3(a, b, c), up = t => ease(Math.min(1, 3.2 * Math.min(t, 1 - t))), sway = t => Math.sin(Math.PI * t), PI2 = 2 * Math.PI, S = FACTORY_BODY[v.body], back = S.wheels[0], tones = list => list.forEach(([a, b, at, len, vol = 0.09]) => Sound.tone('triangle', a, b, at, len, vol));
    const part = {}; g.traverse(o => { if (o.userData.move) part[o.userData.move] = o.children[0]; });
    let long = 1.2; const run = (sec, f) => { long = Math.max(long, sec); this.tween(sec, t => { f(t); this.dirty = true; }); }, smoke = (sec, at, color, n = 14) => { let k = 0; const c = new this.T.Color(color); run(sec, t => { for (; k < t * n; k++) this.puff(at(t).add(g.position), c); }); };
    const top = part[v.top], acts = {
      ladder: o => run(2.3, t => { o.rotation.z = 0.62 * up(t); }), propeller: o => run(2.2, t => { o.rotation.y = PI2 * 6 * ease(t); }), dish: o => run(2.2, t => { o.rotation.y = PI2 * ease(t); }), pizza: o => run(1.6, t => { o.rotation.y = PI2 * 2 * ease(t); }),
      gift: o => { run(1.8, t => { o.position.y = 0.75 * up(t); o.rotation.y = 1.2 * up(t); }); tones([[660, 660, 0.1, 0.15], [830, 830, 0.24, 0.15], [990, 990, 0.38, 0.3]]); },
      rocket: o => { run(2.3, t => { const k = up(t); o.position.set(1.5 * k, 2.2 * k, 0); }); smoke(1.9, () => V(S.deck[0] + top.position.x * 0.9 - 0.3, S.deck[1] + top.position.y * 0.9 + 0.2, 0), '#ffffff', 16); },
      duck: o => { run(1.4, t => { o.rotation.y = 0.5 * Math.sin(PI2 * 3 * t) * sway(t); o.position.y = 0.16 * Math.abs(Math.sin(PI2 * 1.5 * t)); }); tones([[470, 330, 0.1, 0.16], [470, 320, 0.42, 0.2]]); },
      dino: o => run(1.8, t => { o.position.y = 0.28 * Math.abs(Math.sin(PI2 * 1.5 * t)); o.rotation.z = 0.22 * Math.sin(PI2 * 3 * t) * sway(t); }), cone: o => run(1.5, t => { o.rotation.z = 0.24 * Math.sin(PI2 * 3 * t) * sway(t); }),
      hotdog: o => run(1.6, t => { o.rotation.y = PI2 * ease(t); o.position.y = 0.3 * sway(t); }), surf: o => run(2, t => { o.rotation.x = 0.35 * Math.sin(PI2 * 2 * t) * sway(t); o.rotation.z = 0.2 * Math.sin(PI2 * 2 * t + 1) * sway(t); o.position.y = 0.18 * sway(t); }),
    };
    if (top) acts[v.top](top);
    const hop = () => run(0.4, t => { g.position.y = y + 0.35 * sway(t); }), bodies = {
      dump: () => { run(2.4, t => { part.bed.rotation.z = 0.62 * up(t); }); }, garbage: () => run(2.3, t => { part.hatch.rotation.z = -1.15 * up(t); }), mixer: () => run(2.4, t => { part.drum.rotation.y = PI2 * 2 * ease(t); }), tow: () => run(2.4, t => { part.crane.rotation.z = -0.38 * up(t); }),
      sport: () => { run(1.3, t => { const a = 0.34 * sway(t), c = Math.cos(a), s = Math.sin(a); g.rotation.z = a; g.position.x = x + back * (1 - c) + S.r * s; g.position.y = y + S.r * (1 - c) - back * s; }); tones([[70, 170, 0, 0.5, 0.16], [170, 80, 0.5, 0.6, 0.14]]); smoke(0.9, () => V(back - 0.6, 0.25, (Math.random() - 0.5) * 1.6), '#ffffff', 10); },
      jeep: () => run(1.3, t => { g.position.y = y + 0.32 * Math.abs(Math.sin(PI2 * 1.5 * t)) * (1 - 0.5 * t); g.rotation.z = 0.09 * Math.sin(PI2 * 1.5 * t) * (1 - t); }), pickup: () => run(1.2, t => { g.rotation.x = 0.07 * Math.sin(PI2 * 3 * t) * sway(t); }),
      tractor: () => { run(1.6, t => { g.position.y = y + 0.035 * Math.abs(Math.sin(PI2 * 7 * t)) * sway(t); }); smoke(1.5, () => V(1.25, 2.1, 0.26), '#5a606c', 9); tones([0, 1, 2, 3, 4, 5, 6].map(i => [95, 70, i * 0.2, 0.12, 0.14])); }, tanker: () => { hop(); smoke(1.6, t => V(-3.2, 0.9 - 0.4 * (t * 6 % 1), 0), '#5cc4f5', 14); },
    };
    (bodies[v.body] || hop)();
    if (['dump', 'garbage', 'mixer', 'tow'].includes(v.body) || v.top === 'ladder') { FlatSound.start('factory-arm', 'fan'); this.tween(2.2, () => {}, () => FlatSound.stop('factory-arm')); }
    if (v.top === 'lights') tones([0, 1, 2, 3, 4, 5].map(i => i % 2 ? [440, 440, i * 0.32, 0.3, 0.07] : [587, 587, i * 0.32, 0.3, 0.07])); else if (!['sport', 'tractor'].includes(v.body)) this.honk();
    this.flash(v.top === 'lights' || v.top === 'beacon' ? 2.2 : 1.2);
    this.tween(long + 0.05, () => {}, () => { g.position.set(x, y, g.position.z); g.rotation.set(0, 0, 0); for (const k in part) { part[k].position.set(0, 0, 0); part[k].rotation.set(0, 0, 0); } g.userData.busy = false; });
  }

  /* Help: the right part hops on the shelf. */
  help() {
    this.idle = 0; if (this.busy) return;
    if (this.phase === 'order') { this.look(false); return; } if (this.phase !== 'line') return;
    const o = this.state.order, t = o ? this.el.shelf.querySelector(`[data-id="${o[this.step]}"]`) : null, list = t ? [t] : [...this.el.shelf.children];
    for (const q of list) { q.classList.remove('hop'); q.offsetWidth; q.classList.add('hop'); }
    if (o) wave(this.el.card);
  }

  /* ---------- every frame ---------- */

  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); this.dirty = true; return t; }
  resize() {
    if (!this.renderer || !this.isOpen) return;
    const w = this.el.desk.clientWidth, h = this.el.desk.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (this.phase) this.frame(true); this.dirty = true; this.fresh = Math.max(this.fresh || 0, 8);
  }
  /* Where the camera stands. now: at once, without gliding. */
  frame(now) {
    const p = this.phase, wide = Math.max(1, 1.38 / (this.camera.aspect || 1.38)), c = this.camera;
    if (p === 'line') {
      const x = Math.max(-0.4, Math.min((FACTORY_STEPS.length - 1) * FA_GAP, this.car.g.position.x)), tall = (FACTORY_BODY[this.state.have.body]?.roof || 0) > 2.6 ? 1.17 : 1; this.far = now || !this.far ? tall : this.far + (tall - this.far) * 0.08; if (Math.abs(this.far - tall) > 0.002) this.dirty = true; const room = this.step === 'wheels' || this.step === 'seats' ? 1.1 : 1; this.roomy = now || !this.roomy ? room : this.roomy + (room - this.roomy) * 0.08; if (Math.abs(this.roomy - room) > 0.002) this.dirty = true; const d = 12.9 * wide * this.far * this.roomy;
      this.eye = now || this.eye === undefined ? x : this.eye + (x - this.eye) * 0.14; if (Math.abs(this.eye - x) > 0.002) this.dirty = true;
      c.position.set(this.eye + 0.1 * d, 1.5 + 0.36 * d, 0.93 * d); c.lookAt(this.eye, 1.8, -0.6); this.light(this.eye, 0, 9);
    } else if (p === 'park') { const d = 30 * wide; c.position.set(0.5, 0.74 * d, 1.2 + 0.72 * d); c.lookAt(-0.8, 0, 0.6); this.light(-1, 0, 17); }
    else { const o = this.state.order, S = FACTORY_BODY[o.body], d = Math.max((S.long > 5 ? 16 : 12.5) * wide, 4.4 * (S.roof + (FA_TALL[o.top] || 0))); c.position.set(0, 0.34 * d, 0.94 * d); c.lookAt(0, (S.roof + (FA_TALL[o.top] || 0) * 0.6) * 0.5, 0); this.light(0, 0, 6); }
    c.updateMatrixWorld();
  }
  light(x, z, r) {
    const s = this.sun, k = s.shadow.camera; s.position.set(x - 6, 15, z + 9); s.target.position.set(x, 0, z);
    if (k.right !== r) { Object.assign(k, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 50 }); k.updateProjectionMatrix(); }
  }
  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t));
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    if (this.lost || !this.w || !this.phase) return;
    for (const t of [...this.tweens]) { if (!this.tweens.has(t)) continue; t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at); if (t.at >= 1) { this.tweens.delete(t); t.end?.(); } this.dirty = true; }
    for (const p of this.puffs) if (p.age < p.life) { p.age += dt; const k = p.age / p.life; p.o.scale.setScalar(0.12 + 0.4 * k); p.o.material.opacity = 0.55 * (1 - k); p.o.position.y -= dt * 0.35; p.o.visible = k < 1; this.dirty = true; }
    if (this.phase === 'order' && this.shown && this.spin) { this.shown.rotation.y += this.spin * dt; this.dirty = true; }
    if (this.phase === 'line' && !this.busy && !document.querySelector('dialog[open]')) { this.idle = (this.idle || 0) + dt; if (this.idle > 45) { this.idle = 0; wave(this.el.help); } }
    // an iPad sometimes does not show a picture that is drawn only once: so more are drawn after a change, and one every second
    if (this.fresh > 0) { this.fresh--; this.dirty = true; } if (now - (this.drawn || 0) > 1000) this.dirty = true;
    if (!this.dirty) return;
    this.dirty = false; this.drawn = now; this.frame(); this.renderer.render(this.scene, this.camera);
  }
}
