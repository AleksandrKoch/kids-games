/* The city game: a crane sets blocks as on the picture, every finished house stays, and the city grows.
   Cars drive on the streets and wait at the traffic lights. One block is one unit; x right, y up, z towards the viewer. */

const CITY_LEVELS = [
  { count: [4, 6] },      // not offered any more: only small houses of #city-full
  { name: 'House', count: [8, 12], deep: 0.4 },
  { name: 'Tall house', count: [13, 18], deep: 0.6 },     // deep: how often a house is two rows thick
  { name: 'Free play', free: true },
];
const CP = 7, C_COLS = 6, C_ROWS = 5;            // the size of a plot with its streets, and the plots of a district
const CITY_STOP = 3;                               // after so many houses the game asks: more, or stop?
const WALLS = ['brick', 'cream', 'teal', 'yellow', 'blue', 'pink', 'mint'], ROOFS = ['red', 'navy', 'purple', 'green'];
const FREE_SIZE = { w: 3, d: 2, h: 6 };
const SMALL = 0.78;                               // the size of a block on a truck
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
  const rnd = trainRandom(seed), { count: [min, max], deep } = CITY_LEVELS[level];
  for (;;) {
    const w = level === 2 ? 3 : rnd.int(2, 3), d = level && rnd() < deep ? 2 : 1, top = level ? rnd.int(2, 5) : rnd.int(1, 2);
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
/* The sides of a cell that look at another block of the same house, as bits: 1 front, 2 right, 4 back, 8 left. kind(x, y, z): what stands there. */
function innerSides([x, y, z], kind) { return [[0, 1], [1, 0], [0, -1], [-1, 0]].reduce((m, [a, b], i) => m | ('wbd'.includes(kind(x + a, y, z + b) || '-') ? 1 << i : 0), 0); }
/* The plots of a district from the back to the front, so that no finished house stands before the new one. */
function districtPlots(n) {
  const rnd = trainRandom(n * 17 + 3), list = [];
  for (let r = 0; r < C_ROWS; r++) { const park = rnd.int(0, C_COLS - 1); for (let i = 0; i < C_COLS; i++) { const c = r % 2 ? C_COLS - 1 - i : i; list.push({ c, r, park: c === park, x: (c - (C_COLS - 1) / 2) * CP, z: (r - (C_ROWS - 1) / 2) * CP }); } }
  return list;
}

/* ---------- traffic ---------- */

/* Streets lie between the plots; crossings i = 0..6, j = 0..5. Directions: 0 right, 1 near, 2 left, 3 far. Cars keep to the
   right side. A car turns left only where nobody can come towards it, so with the lights no two ways ever cross.
   Every street leads to the edge of the board. A car that leaves drives over the edge, then it comes in on another road. */
const LANE = 0.42, BOX = 1.25, EDGE = CP - 2 * BOX, CAR_V = 2, HALT = 0.5;
const BOARD_RIM = 5.5, B_X = C_COLS * CP / 2 + BOARD_RIM, B_Z = C_ROWS * CP / 2 + BOARD_RIM;      // the board: how far it goes on around the outer streets, and its edges
const inTown = (i, j) => i >= 0 && j >= 0 && i <= C_COLS && j <= C_ROWS;
const LIGHT = { green: 5, yellow: 1.3, red: 1.2 };      // red: both ways wait until the crossing is empty
class Traffic {
  constructor(seed, cars, shut = []) {
    this.closed = new Map(); this.trucks = []; this.shut(shut);
    this.t = 0; this.rnd = trainRandom(seed); this.cars = [];
    for (let k = 0; this.cars.length < cars && k < 400; k++) {
      const i = this.rnd.int(0, C_COLS), j = this.rnd.int(0, C_ROWS), d = this.rnd.int(0, 3), s = this.rnd.int(0, 1) * 1.9 + 0.9;
      if (!this.open(i, j, d) || this.cars.some(c => c.i === i && c.j === j && c.d === d && Math.abs(c.s - s) < 1.8)) continue;
      const c = { i, j, d, s, v: 0, turning: false, look: this.rnd.int(0, 29) };
      this.cars.push(c); this.choose(c);
    }
  }
  /* Closes streets, [i, j, d], for the cars; streets that then lead nowhere are closed too (1), so that nobody gets stuck. */
  shut(list) {
    this.closed.clear();
    for (const [i, j, d] of list) this.closed.set(this.name(i, j, d), 2);
    for (let more = true; more;) {
      more = false;
      for (let i = 0; i <= C_COLS; i++) for (let j = 0; j <= C_ROWS; j++) { const ways = [0, 1, 2, 3].filter(d => this.open(i, j, d)); if (ways.length === 1) { this.closed.set(this.name(i, j, ways[0]), 1); more = true; } }
    }
    for (const c of this.cars || []) if (!c.turning) this.choose(c);
  }
  name(i, j, d) { return d > 1 ? this.name(i + SIDE_C[d], j + SIDE_R[d], d - 2) : [i, j, d].join(); }
  /* Is no car left on the closed streets? */
  empty() { return !this.cars.some(c => this.closed.get(this.name(c.i, c.j, c.d)) === 2 || (c.turning && this.closed.get(this.name(c.ci, c.cj, c.to)) === 2)); }
  open(i, j, d) { return this.street(i, j, d) && !this.closed.has(this.name(i, j, d)); }
  street(i, j, d) { const a = i + SIDE_C[d], b = j + SIDE_R[d]; return inTown(i, j) || inTown(a, b); }
  /* A light stands where at least three streets meet. */
  hasLight(i, j) { return [0, 1, 2, 3].filter(d => this.street(i, j, d)).length > 2; }
  /* 'g', 'y' or 'r' for cars that come in direction d. Neighbouring crossings change by turns. */
  light(i, j, d) {
    const half = LIGHT.green + LIGHT.yellow + LIGHT.red, t = (this.t + ((i + j) % 2 + d % 2) * half) % (2 * half);
    return t < LIGHT.green ? 'g' : t < LIGHT.green + LIGHT.yellow ? 'y' : 'r';
  }
  /* A car is on the street from crossing i, j in direction d, or turning from it into direction to at the crossing ci, cj. */
  choose(c) {
    c.ci = c.i + SIDE_C[c.d]; c.cj = c.j + SIDE_R[c.d];
    if (!inTown(c.ci, c.cj)) { c.to = c.d; return; }      // out of the city
    const right = (c.d + 1) % 4, left = (c.d + 3) % 4, ways = [c.d, inTown(c.ci + SIDE_C[c.d], c.cj + SIDE_R[c.d]) ? c.d : right, right].filter(d => this.open(c.ci, c.cj, d));
    if (this.open(c.ci, c.cj, left) && !this.open(c.ci, c.cj, c.d)) ways.push(left, left);      // no street ahead: nobody comes from there
    for (const k of [1, 2]) if (!ways.length) ways.push(...[c.d, right, left].filter(d => this.closed.get(this.name(c.ci, c.cj, d)) === k));      // out of a street that has just been closed
    c.to = this.rnd.pick(ways);
    c.len = c.to === c.d ? 2 * BOX : Math.PI / 2 * (c.to === right ? BOX - LANE : BOX + LANE);
  }
  /* seen(x, z): can the child see this place? Until the game says so, a road ends after 30 units. */
  far(c) { const p = this.where(c); return this.seen ? c.s > 4 && (c.s > 90 || !this.seen(p.x, p.z)) : c.s > 30; }
  /* A car that is out of sight comes in on another road, from where nobody sees it either. */
  comeIn(c) {
    const d = this.rnd.int(0, 3), i = d === 0 ? -1 : d === 2 ? C_COLS + 1 : this.rnd.int(0, C_COLS), j = d === 1 ? -1 : d === 3 ? C_ROWS + 1 : this.rnd.int(0, C_ROWS), n = { ...c, i, j, d, s: EDGE - 4, turning: false };
    while (n.s > -90) { const p = this.where(n); if (this.seen ? !this.seen(p.x, p.z) : n.s < -20) break; n.s -= 2; }
    const p = this.where(n);
    if (this.cars.some(o => o !== c && o.i === i && o.j === j && o.d === d && Math.abs(o.s - n.s) < 4) || this.trucks.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 5)) return;      // later
    Object.assign(c, n); this.choose(c);
  }
  step(dt) {
    this.t += dt;
    for (const c of this.cars) {
      const out = !c.turning && !inTown(c.ci, c.cj);
      if (out && this.far(c)) { this.comeIn(c); continue; }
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
      if (!c.turning && !out) {
        const stop = EDGE - HALT - c.s, busy = this.cars.some(o => o !== c && ((o.turning && o.ci === c.ci && o.cj === c.cj && o.to === c.to && o.d !== c.d) || (!o.turning && o.i === c.ci && o.j === c.cj && o.d === c.to && o.s < 1.9)))
          || this.trucks.some(o => {      // a truck that crosses here, or will at once
            const x = (c.ci - C_COLS / 2) * CP - o.x, z = (c.cj - C_ROWS / 2) * CP - o.z, a = x * SIDE_C[o.d] + z * SIDE_R[o.d];
            return o.d !== c.d && Math.abs(x * SIDE_R[o.d] - z * SIDE_C[o.d]) < 1 && a > -2.6 && a < (o.v > 0.5 ? 5 : 2.4);
          });
        const l = this.hasLight(c.ci, c.cj) ? this.light(c.ci, c.cj, c.d) : 'g';
        if (c.v < 0.8 && stop <= -0.05 && l === 'r') free = 0;      // stopped a little too far on: it waits all the same
        if (stop > -0.05 && (busy || l === 'r' || (l === 'y' && (c.v < 1.2 || stop > c.v * c.v / 7)))) free = Math.min(free, stop);
      }
      if (this.trucks.length) {      // a truck on its way to the building site goes first
        const p = this.where(c);
        for (const o of this.trucks) { if (c.turning && o.d !== c.to) continue; const x = o.x - p.x, z = o.z - p.z, ahead = x * p.dx + z * p.dz; if (ahead > 0 && ahead < 4 && Math.abs(x * p.dz - z * p.dx) < 0.62) free = Math.min(free, ahead - 2.3); }
      }
      c.v = Math.max(0, Math.min(c.v + 2.2 * dt, c.turning && c.to !== c.d ? 1.5 : CAR_V, Math.sqrt(2 * 3 * Math.max(0, free))));
      c.s += Math.min(c.v * dt, Math.max(0, free));
      if (!c.turning && !out && c.s >= EDGE) { c.s -= EDGE; c.turning = true; }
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
  const X = { brick: M.brick, cream: M.cream, teal: M.teal, yellow: std('#ffd25a', 0.7), blue: std('#6ea8f0', 0.7), pink: std('#ff9cc0', 0.7), mint: std('#9bdcb0', 0.7), red: M.roof, navy: M.blue, purple: M.purple, green: M.green, dirt: std('#d9b27c', 1), pad: std('#f4f7fa', 0.9), rim: std('#7f97ad', 0.9), crane: std('#ffb400', 0.45), hall: std('#6a5648', 1), step: std('#c9a37c', 1) };
  const rod = (r, h, m, x, y, z, n = 14) => mesh(new T.CylinderGeometry(r, r, h, n), m, x, y, z);
  /* w window, b balcony, d door, r roof, f flat roof. far: a plain one for the finished city.
     inner: sides that look into the house (innerSides): a passage there, no window (the owner's wish). */
  const arch = (w, h, z, m) => mesh(slab([[-w / 2, 0.02], [w / 2, 0.02], [w / 2, h, w / 2.2], [-w / 2, h, w / 2.2]], 0.465, z, 0), m);
  const block = (k, color, far = false, lit = false, inner = 0) => {
    const g = group(), q = far ? 0 : 0.05, m = X[color], z = 0.49;
    if (k === 'r') { g.add(mesh(slab([[-0.56, 0, 0.03], [0.56, 0, 0.03], [0, 0.72, 0.05]], -0.5, 0.5, far ? 0 : 0.03).rotateY(Math.PI / 2), m)); return g; }
    if (k === 'f') { g.add(B(1.03, 0.2, 1.03, m, 0, 0.1, 0, q), B(0.8, 0.06, 0.8, M.stone, 0, 0.2, 0, 0)); return g; }
    g.add(B(0.98, 0.98, 0.98, m, 0, 0.49, 0, q));
    for (let s = 0; s < (far ? 2 : 4); s++) {
      const h = group(), hall = inner >> s & 1;
      if (hall && far) continue;      // nobody can see it
      if (hall) h.add(arch(0.62, 0.86, 0.505, M.white), arch(0.48, 0.79, 0.511, X.hall), mesh(slab([[-0.24, 0.02], [0.24, 0.02], [0.13, 0.2], [-0.13, 0.2]], 0.465, 0.515, 0), X.step));
      else if (k === 'd' && !s) h.add(B(0.5, 0.78, 0.05, M.brown, 0, 0.4, z, 0), B(0.62, 0.09, 0.14, M.white, 0, 0.84, z + 0.02, 0), ball(0.035, M.yellow, 0.16, 0.4, z + 0.05));
      else h.add(B(0.56, 0.56, 0.05, M.white, 0, 0.54, z, 0), B(0.44, 0.44, 0.06, lit ? M.yellow : M.glass, 0, 0.54, z + 0.004, 0), B(0.04, 0.44, 0.07, M.white, 0, 0.54, z + 0.004, 0));
      if (k === 'b' && !s && !hall) h.add(B(0.8, 0.06, 0.3, M.white, 0, 0.2, z + 0.15, 0), B(0.8, 0.05, 0.04, M.red, 0, 0.46, z + 0.28, 0), ...[-0.36, -0.12, 0.12, 0.36].map(x => B(0.04, 0.26, 0.04, M.red, x, 0.33, z + 0.28, 0)));
      h.rotation.y = s * Math.PI / 2; g.add(h);
    }
    return g;
  };
  const house = (h, far, lit = false) => { const g = group(), at = new Map(h.cells.map(c => [c.slice(0, 3).join(), c[3]])), kind = (...p) => at.get(p.join()); for (const [x, y, z, k, c] of h.cells) { const o = block(k, c, far, lit && (x * 3 + y * 5 + z) % 4 < 2, innerSides([x, y, z], kind)); o.position.set(x - (h.w - 1) / 2, y, z - (h.d - 1) / 2); g.add(o); } return merge(g); };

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
  /* A truck looks to +x and carries two blocks behind the cab. */
  const lorry = color => {
    const g = group(B(2.62, 0.13, 0.62, M.dark, -0.33, 0.3, 0, 0), B(0.56, 0.72, 0.78, X[color], 0.72, 0.72, 0, 0.08), B(0.04, 0.3, 0.64, M.glass, 1, 0.86, 0, 0), B(0.3, 0.27, 0.8, M.glass, 0.78, 0.87, 0, 0), B(2.04, 0.08, 0.82, M.stone, -0.62, 0.4, 0, 0));
    for (const x of [-1.25, -0.7, 0.7]) for (const z of [-0.33, 0.33]) g.add(mesh(new T.CylinderGeometry(0.21, 0.21, 0.16, 14).rotateX(Math.PI / 2), M.dark, x, 0.21, z), mesh(new T.CylinderGeometry(0.1, 0.1, 0.19, 10).rotateX(Math.PI / 2), M.white, x, 0.21, z));
    for (const z of [-0.25, 0.25]) g.add(ball(0.055, M.yellow, 1, 0.5, z));
    return merge(g);
  };
  /* Lamps of the same light share a material: two kinds of crossings, two ways, three colours. */
  const lamps = [0, 1].map(() => [0, 1].map(() => Object.fromEntries([['r', '#ff2a1a'], ['y', '#ffb800'], ['g', '#19e04a']].map(([k, c]) => [k, Object.assign(std('#2b2f38', 0.5, 0, { emissive: c, emissiveIntensity: 0 }), { glow: c })]))));
  const signal = set => { const g = group(rod(0.04, 0.62, M.dark, 0, 0.31, 0, 8), B(0.24, 0.7, 0.24, M.dark, 0, 0.92, 0, 0)); ['g', 'y', 'r'].forEach((k, i) => g.add(mesh(new T.SphereGeometry(0.115, 10, 6).scale(1.4, 0.95, 1.4), set[k], 0, 0.7 + i * 0.22, 0))); return g; };
  return { ...K, X, block, house, crane, lorry, lamps, signal };
}

/* ---------- the game ---------- */

class City {
  /* el: { root, desk, colors, canvas, card, hand, wait, go, more, prev, next, fps }; on: { save, say, home, joy } */
  constructor(el, on) {
    this.el = el; this.on = on; this.phase = null; this.finger = null; this.tweens = new Set();
    el.desk.addEventListener('pointerdown', e => this.deskDown(e));
    addEventListener('pointermove', e => { if (e.pointerId === this.finger) this.move(e); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === this.finger) this.up(e); });
    new ResizeObserver(() => this.resize()).observe(el.desk);
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.renderer = this.sides = this.edge = null; if (this.isOpen) { this.make(); this.load(this.state); } });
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
    // whatever drives over the edge of the board is cut off there: it disappears bit by bit
    r.clippingPlanes = [[1, 0, B_X], [-1, 0, B_X], [0, 1, B_Z], [0, -1, B_Z]].map(([x, z, far]) => new T.Plane(new T.Vector3(x, 0, z), far + 0.01));
    const s = this.scene = new T.Scene(), sun = this.sun = new T.DirectionalLight('#fff4e2', 2.1);
    s.background = new T.Color('#a9dcf7'); s.environment = env; s.environmentIntensity = 0.6;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05;
    s.add(sun, sun.target, new T.HemisphereLight('#fff', '#b9c4d0', 0.8));
    this.camera = new T.PerspectiveCamera(30, 1, 0.5, 260);
    this.K = cityModels(T, kit); this.ray = new T.Raycaster(); this.cam = null; this.town = this.site = this.crane = null; this.sharp = 2; this.slow = 0;
    this.frame = new T.Group(); this.glass = {};
  }

  /* The place where the block will stand glows: a block of yellow glass of the same shape (a wall, one with a balcony, a pointed or
     a flat roof). Every side has its own shade, as if the light came from above, and the edges are drawn: so it looks solid. */
  showFrame(cell, k) {
    const kind = k === 'r' || k === 'f' || k === 'b' ? k : 'w', g = this.glass[kind] ||= this.glassBlock(kind);
    if (this.frame.children[0] !== g) { this.frame.clear(); this.frame.add(g); }
    this.frame.position.copy(this.spot(cell)); this.scene.add(this.frame);
  }
  glassBlock(kind) {
    const T = this.T, V = (x, y, z) => new T.Vector3(x, y, z), g = new T.Group(), rods = new T.Group(), spots = [], colors = [], edges = new Map();
    this.sides ||= new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    this.edge ||= new T.MeshBasicMaterial({ color: '#d97800', toneMapped: false });
    const solid = (pts, faces) => {
      const mid = pts.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(pts.length);
      for (const f of faces) {
        const p = f.map(i => pts[i]), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
        if (n.dot(p[0].clone().sub(mid)) < 0) n.negate();
        const c = new T.Color(n.y > 0.4 ? (n.z < -0.1 ? '#ffd95a' : '#fff0a0') : Math.abs(n.x) > 0.5 ? '#f0960a' : '#ffc928');
        for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) { spots.push(q.x, q.y, q.z); colors.push(c.r, c.g, c.b); }
        f.forEach((a, i) => { const b = f[(i + 1) % f.length], s = [pts[a], pts[b]]; edges.set([a, b].sort((x, y) => x - y).join() + '/' + pts.id, s); });
      }
    };
    const box = (x, y0, y1, z0, z1, id) => solid(Object.assign([V(-x, y0, z0), V(x, y0, z0), V(x, y0, z1), V(-x, y0, z1), V(-x, y1, z0), V(x, y1, z0), V(x, y1, z1), V(-x, y1, z1)], { id }), [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [1, 2, 6, 5], [0, 3, 7, 4]]);
    if (kind === 'r') solid([V(-0.52, 0, -0.58), V(0.52, 0, -0.58), V(0.52, 0, 0.58), V(-0.52, 0, 0.58), V(-0.52, 0.76, 0), V(0.52, 0.76, 0)], [[0, 1, 2, 3], [3, 2, 5, 4], [1, 0, 4, 5], [1, 2, 5], [0, 3, 4]]);
    else if (kind === 'f') box(0.53, 0, 0.25, -0.53, 0.53, 0);
    else { box(0.505, 0, 1, -0.505, 0.505, 0); if (kind === 'b') box(0.42, 0.16, 0.5, 0.505, 0.81, 1); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(spots, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    for (const [a, b] of edges.values()) {
      const m = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, a.distanceTo(b), 8), this.edge); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      const end = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), this.edge); end.position.copy(a); rods.add(m, end);
    }
    g.add(this.K.merge(rods), new T.Mesh(geo, this.sides));
    g.traverse(o => { o.castShadow = o.receiveShadow = false; });
    return g;
  }

  /* A picture of the house for the card. */
  shot(o, w, h, from, at, fov) {
    const T = this.T, r = this.renderer, s = new T.Scene(), sun = new T.DirectionalLight('#fff', 2), k = new T.PerspectiveCamera(fov, w / h, 0.1, 100);
    s.environment = this.scene.environment; sun.position.set(-3, 6, 5); s.add(sun, o); k.position.set(...from); k.lookAt(...at);
    r.setPixelRatio(1); r.setSize(w, h, false); r.setClearColor(0, 0); r.render(s, k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.el.canvas, 0, 0);
    this.sized = false;
    return c.toDataURL();
  }
  dispose(o) { o?.removeFromParent(); o?.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); }

  /* ---------- the city ---------- */

  /* Streets, parks, lights, cars and all finished houses of district n. */
  showTown(n) {
    const T = this.T, K = this.K, { M, B, group } = K, look = DISTRICTS[n % DISTRICTS.length], houses = this.state.towns[n], rnd = trainRandom(n * 31 + 7), still = group(), root = new T.Group(), W = C_COLS * CP, D = C_ROWS * CP, things = [];
    this.dispose(this.town?.root);
    const thing = (kind, x, z, s) => { const [name, h, o] = K.make[kind](trainRandom(rnd.int(1, 1e6))); o.position.set(x, 0.03, z); o.scale.setScalar(s); still.add(o); things.push({ name, at: new T.Vector3(x, 0, z), h: h * s }); };
    // the board; the roads lead to its very edge
    const dash = (x, z, turned) => still.add(K.mesh(new T.PlaneGeometry(turned ? 0.07 : 0.5, turned ? 0.5 : 0.07).rotateX(-Math.PI / 2), M.line, x, 0.038, z));
    still.add(B(2 * B_X, 0.5, 2 * B_Z, K.ground(look.ground), 0, -0.25, 0, 0));
    for (let j = 0; j <= C_ROWS; j++) for (let k = 2; k < BOARD_RIM; k++) for (const e of [-1, 1]) dash(e * (W / 2 + k), (j - C_ROWS / 2) * CP, false);
    for (let i = 0; i <= C_COLS; i++) for (let k = 2; k < BOARD_RIM; k++) for (const e of [-1, 1]) dash((i - C_COLS / 2) * CP, e * (D / 2 + k), true);
    for (let j = 0; j <= C_ROWS; j++) still.add(B(2 * B_X, 0.03, 1.9, M.asphalt, 0, 0.012, (j - C_ROWS / 2) * CP, 0));
    for (let i = 0; i <= C_COLS; i++) still.add(B(1.9, 0.03, 2 * B_Z, M.asphalt, (i - C_COLS / 2) * CP, 0.014, 0, 0));
    const T0 = new Traffic(n + 5, 12, this.streets(n)), at = (i, j) => [(i - C_COLS / 2) * CP, (j - C_ROWS / 2) * CP];
    for (let i = 0; i <= C_COLS; i++) for (let j = 0; j <= C_ROWS; j++) {
      const [x, z] = at(i, j);
      if (i < C_COLS) for (let k = 2; k < CP - 1.6; k += 1) still.add(B(0.5, 0.01, 0.07, M.line, x + k, 0.033, z, 0));
      if (j < C_ROWS) for (let k = 2; k < CP - 1.6; k += 1) still.add(B(0.07, 0.01, 0.5, M.line, x, 0.033, z + k, 0));
      if (!T0.hasLight(i, j)) continue;
      for (let d = 0; d < 4; d++) {
        if (!T0.street(i, j, (d + 2) % 4)) continue;      // nobody comes from there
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
    // trees around the city, never on a road
    for (let k = 0, left = 30; k < 900 && left; k++) {
      const x = (rnd() - 0.5) * 2 * (B_X - 0.8), z = (rnd() - 0.5) * 2 * (B_Z - 0.8), out = Math.max(Math.abs(x) - W / 2, Math.abs(z) - D / 2), near = (v, size) => Math.abs(v) < size / 2 + 1.8 && Math.abs(((v + size / 2) % CP + CP) % CP - CP / 2) > CP / 2 - 1.8;
      if (out < 2 || near(x, W) || near(z, D)) continue;
      thing(rnd.pick(look.trees), x, z, 1 + 0.25 * rnd()); left--;
    }
    root.add(K.merge(still));
    this.town = { n, root, things, plots: plots.filter(p => !p.park), look, traffic: T0, houses: [] };
    T0.seen = (x, z) => this.seen(x, z);
    const all = group();
    houses.forEach((h, i) => { const p = this.town.plots[i]; all.add(this.finished(h, p)); });
    root.add(K.merge(all));
    this.cars = T0.cars.map(c => { const o = K.auto(c.look); o.scale.setScalar(1.35); root.add(o); return { o, c }; });
    this.moveCars(0);
    this.flat(root); this.scene.add(root);
  }
  /* The streets in front of the building site and on both sides of it: the trucks stand there. */
  streets(n) {
    if (n !== this.state.towns.length - 1) return [];
    const { c, r } = districtPlots(n).filter(p => !p.park)[this.state.towns[n].length];
    return [[c, r + 1, 0], [c, r, 1], [c + 1, r, 1]];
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

  /* here: the trucks stand there already. */
  startSite(here) {
    if (this.phase === 'done') this.phase = 'build';
    const T = this.T, K = this.K, st = this.state, p = this.town.plots[st.towns[this.town.n].length], root = new T.Group();
    this.dispose(this.site?.root);
    const s = this.site = { p, root, blocks: new Map(), at: new T.Vector3(p.x + 0.5, 0.1, p.z - 0.2), free: !!CITY_LEVELS[st.level].free };
    s.goal = s.free ? null : st.plan; s.w = s.free ? FREE_SIZE.w : s.goal.w; s.d = s.free ? FREE_SIZE.d : s.goal.d;
    s.top = s.free ? 5.5 : Math.max(...s.goal.cells.map(c => c[1])) + 1;
    const ground = K.group(K.B(4.8, 0.1, 4.8, K.X.dirt, p.x, 0.05, p.z, 0.03));
    for (const [x, z] of [[-2, 2.05], [2.1, 2.05], [2.1, -2]]) ground.add(K.mesh(new T.ConeGeometry(0.13, 0.4, 14), K.M.orange, p.x + x, 0.3, p.z + z), K.B(0.32, 0.04, 0.32, K.M.orange, p.x + x, 0.12, p.z + z, 0));
    // the foundation: a light plate wherever a block stands on the ground, so the child sees at once where the house begins
    const feet = s.free ? Array.from({ length: s.w * s.d }, (_, i) => [i % s.w, 0, Math.floor(i / s.w)]) : s.goal.cells.filter(c => !c[1]);
    for (const c of feet) { const at = this.spot(c); ground.add(K.B(0.97, 0.05, 0.97, K.X.rim, at.x, 0.085, at.z, 0), K.B(0.83, 0.05, 0.83, K.X.pad, at.x, 0.092, at.z, 0)); }
    root.add(K.merge(ground));
    const c = this.crane = K.crane(s.top + 1.9, 7.2); c.g.position.set(p.x - 1.7, 0.1, p.z - 1.5); root.add(c.g);
    this.scene.add(root);
    this.rest = new T.Vector3(p.x + 1.6, s.top + 0.9, p.z + 1.3); this.hook = this.rest.clone(); this.speed = new T.Vector3(); this.job = null; this.setCrane();
    for (const cell of st.put) this.set(cell);
    this.dressHouse();
    this.el.card.hidden = s.free;
    /* the picture is always a little from the side, so it shows whether the house is one or two rows thick */
    if (!s.free) { const o = K.house(s.goal, false), h = s.top; this.el.card.firstElementChild.src = this.shot(o, 300, 320, [6, h * 0.5 + 6.5, 13], [0, h * 0.46, 0], 3.9 * Math.max(h, 3.2) + 3); this.dispose(o); }
    // each in the lane of its way, and never with the cab towards the viewer: it would hide the blocks
    const all = [{ x: 1.6, z: 3.92, d: 0 }, { x: -1.5, z: 3.08, d: 2 }, { x: 3.92, z: 0.2, d: 3 }, { x: -3.08, z: 0.4, d: 3 }];
    const gone = t => t.state === 'off' && t.s >= 4 && t.town === this.town;      // the empty ones drive on
    for (const t of this.fleet || []) if (!gone(t)) this.dispose(t.o);
    this.fleet = (this.fleet || []).filter(gone); this.wait = here ? 0 : 5; this.supply = [['w', 'b'], ['d', 'r'], ['f', 'w']];
    this.bays = all.slice(0, s.free ? 3 : 4).map(b => ({ ...b, x: p.x + b.x, z: p.z + b.z }));
    this.town.traffic.shut(this.streets(this.town.n));
    if (here) { this.callTrucks(); for (const t of this.fleet) if (t.state !== 'off') { t.s = 0; t.state = 'here'; this.putTruck(t); } }
  }

  /* ---------- the trucks ---------- */

  /* Which sides of this place look into the house: by the plan, or in the free mode by the blocks that stand there. */
  inner(cell) {
    if (cell[3] === 'r' || cell[3] === 'f') return 0;
    const s = this.site, goal = s.goal && (s.kinds ||= new Map(s.goal.cells.map(c => [c.slice(0, 3).join(), c[3]])));
    return innerSides(cell, (...p) => goal ? goal.get(p.join()) : s.blocks.get(p.join())?.cell[3]);
  }
  /* A block belongs to every place of its look: the same kind and colour, and in front a window or a passage as there. So blocks of the
     back row and of the front row are never mixed up (the owner's wish). Passages at the sides do not count: they are hard to see. */
  sort(k, c, inner) { return k + c + (inner & 1); }
  belongs(b, cell) { return this.site.free || this.sort(b.k, b.c, b.inner) === this.sort(cell[3], cell[4], this.inner(cell)); }
  /* A block comes on the truck as the plan needs it; over another place of the same look its sides change. */
  dress(o, k, c, inner) {
    if (k === 'r' || k === 'f' || (o.userData.inner || 0) === inner) return;
    const fresh = this.K.merge(this.K.block(k, c, false, false, inner));
    for (const m of o.children) m.geometry.dispose();
    o.clear(); o.add(...fresh.children); o.userData.inner = inner;
  }
  dressHouse() { for (const b of this.site.blocks.values()) if (b.o !== this.job?.o) this.dress(b.o, b.cell[3], b.cell[4], this.inner(b.cell)); }
  /* The blocks that are still needed and on no truck, in the order of building. */
  missing() {
    const have = this.fleet.filter(t => t.state !== 'off').flatMap(t => t.load).filter(Boolean).map(b => this.sort(b.k, b.c, b.inner)), out = [];
    if (this.job && this.job.stage !== 'place') have.push(this.sort(this.job.k, this.job.c, this.job.inner));
    for (const c of this.site.goal.cells) { if (this.site.blocks.has(c.slice(0, 3).join())) continue; const i = have.indexOf(this.sort(c[3], c[4], this.inner(c))); if (i < 0) out.push(c); else have.splice(i, 1); }
    return out;
  }
  callTrucks() {
    if (this.phase === 'done' || this.site.gone || this.wait > 0) return;
    for (const bay of this.bays) {
      if (this.fleet.some(t => t.bay === bay && (t.state !== 'off' || t.s < 4))) continue;
      let load;
      if (this.site.free) load = this.supply[this.bays.indexOf(bay)].map(k => [k, this.color(k)]);
      else { const m = this.missing(); if (!m.length) return; load = [m[0]]; if (m.length > 1) load.push(m[1 + Math.floor(Math.random() * Math.min(3, m.length - 1))]); load = load.map(c => [c[3], c[4], this.inner(c)]); }
      // one behind the other: a door, a balcony or a passage stands nearer to the viewer, where it can be seen
      if (bay.d % 2 && load[1]) { const special = b => b[0] === 'd' || b[0] === 'b' ? 2 : b[2] & 1; load.sort((a, b) => special(a) - special(b)); }
      const o = this.K.lorry(['red', 'navy', 'green', 'purple', 'yellow', 'teal'][this.trucks = ((this.trucks || 0) + 1) % 6]), t = { o, bay, town: this.town, s: this.comeFrom(bay), v: 4.2, state: 'come', load: [], patience: 0 };
      o.rotation.y = -bay.d * Math.PI / 2; this.scene.add(o); this.fleet.push(t);
      load.forEach(([k, c, inner], i) => this.loadBlock(t, i, k, c, inner));
      this.putTruck(t);
    }
  }
  loadBlock(t, i, k, c, inner = 0) {
    const o = this.K.merge(this.K.block(k, c, false, false, inner));
    o.userData.inner = inner;
    this.onTruck({ k, c, o, inner }, t, i);
  }
  /* The blocks face the viewer whatever way the truck looks. */
  onTruck(b, t, i) { b.o.position.set(-0.08 - i * 1.08, 0.44, 0); b.o.rotation.y = -t.o.rotation.y; b.o.scale.setScalar(SMALL); t.o.add(b.o); t.load[i] = b; }
  putTruck(t) {
    const d = t.bay.d;
    t.o.position.set(t.bay.x + SIDE_C[d] * t.s, 0.03, t.bay.z + SIDE_R[d] * t.s); t.o.updateMatrixWorld(true);
  }
  /* Is anything of a car or a truck at this place on the board and on the screen? */
  seen(x, z) {
    if (Math.abs(x) > B_X + 1.7 || Math.abs(z) > B_Z + 1.7) return false;
    const V = this.T.Vector3, c = this.camera;
    for (const a of [-1.7, 0, 1.7]) for (const b of [-1.7, 0, 1.7]) for (const y of [0, 1.4]) {
      const p = new V(x + a, y, z + b).applyMatrix4(c.matrixWorldInverse);
      if (p.z < 0) { p.applyMatrix4(c.projectionMatrix); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) return true; }
    }
    return false;
  }
  /* A truck comes over the edge of the board or from outside the picture, but not from farther than needed: the child waits for it. */
  comeFrom(bay) {
    if (!this.goal || !this.cam) return -9;
    let s = -8;
    const shown = () => this.seen(bay.x + SIDE_C[bay.d] * s, bay.z + SIDE_R[bay.d] * s), taken = () => this.cars.some(({ o }) => Math.hypot(o.position.x - bay.x - SIDE_C[bay.d] * s, o.position.z - bay.z - SIDE_R[bay.d] * s) < 6);
    for (const view of [this.goal, this.cam]) { this.look3(view); while (s > -90 && (shown() || taken())) s -= 1; }
    return s;
  }
  stepTrucks(dt) {
    if (this.wait > 0) {      // the last cars leave the closed streets first
      this.wait -= dt;
      if (this.town.traffic.empty() || this.wait <= 0) { this.wait = 0; this.callTrucks(); }
    }
    for (const t of [...this.fleet]) {
      if (t.state === 'here') continue;
      const dx = SIDE_C[t.bay.d], dz = SIDE_R[t.bay.d];
      const at = t.o.position, ahead = o => { const x = o.x - at.x, z = o.z - at.z; return Math.abs(x * dz - z * dx) < 0.62 ? x * dx + z * dz : -1; };
      let free = 1e9;
      for (const { o } of this.cars) { const a = ahead(o.position); if (a > 0 && a < 9) free = Math.min(free, a - 2.4); }
      for (const { c } of this.cars) if (c.turning && (c.to !== t.bay.d || c.d !== t.bay.d)) {      // whoever is on a crossing leaves it first
        const a = ahead({ x: (c.ci - C_COLS / 2) * CP - dz * LANE, z: (c.cj - C_ROWS / 2) * CP + dx * LANE });
        if (a > 1.7 && a < 9) free = Math.min(free, a - 2.6);
      }
      for (const q of this.fleet) {      // another truck in front; where two ways cross, the first one goes first
        if (q === t || q.state === 'here') continue;
        if (q.bay.d === t.bay.d) { const a = ahead(q.o.position); if (a > 0 && a < 9) free = Math.min(free, a - 3.2); continue; }
        if (q.bay.d % 2 === t.bay.d % 2 || this.fleet.indexOf(q) > this.fleet.indexOf(t)) continue;
        const x = q.o.position.x - at.x, z = q.o.position.z - at.z, a = x * dx + z * dz, side = x * dz - z * dx, to = side * (SIDE_C[q.bay.d] * dz - SIDE_R[q.bay.d] * dx);
        if (a > 0 && a < 6 && (Math.abs(side) < 1.6 || (q.v > 0.3 && (Math.abs(side) < 2.2 || (to < 0 && Math.abs(side) < 5))))) free = Math.min(free, a - 2.4);
      }
      if (t.state === 'off' && t.s > 3.5) {      // farther on it waits at a red light like everybody
        const u = dx ? at.x / CP + C_COLS / 2 : at.z / CP + C_ROWS / 2, step = dx + dz, n = step > 0 ? Math.ceil(u) : Math.floor(u), i = dx ? n : Math.round((at.x + dz * LANE) / CP + C_COLS / 2), j = dx ? Math.round((at.z - dx * LANE) / CP + C_ROWS / 2) : n, stop = Math.abs(n - u) * CP - BOX - 1.7;
        if (inTown(i, j) && stop > -0.1 && this.town.traffic.light(i, j, t.bay.d) !== 'g') free = Math.min(free, stop);
      }
      t.patience = t.v < 0.05 && free < 0.1 ? t.patience + dt : t.patience > 13 ? Math.min(t.patience + dt, 15) : 0;
      if (t.patience >= 15) t.patience = 0;      // longer than any red light: nobody lets it through, so it goes
      const way = t.state === 'come' ? -t.s : 1e9, most = t.patience > 13 ? 1e9 : Math.max(0, free);
      t.v = Math.min(t.v + 5 * dt, 4.2, Math.sqrt(2 * 4 * Math.max(0, way)) + 0.05, Math.sqrt(2 * 5 * most));
      t.s = t.state === 'come' ? Math.min(0, t.s + t.v * dt) : t.s + t.v * dt;
      if (t.state === 'come' && t.s > -0.004) { t.s = 0; t.state = 'here'; }
      this.putTruck(t);
      if (t.state === 'off' && t.s > 6 && (t.s > 150 || !this.seen(t.o.position.x, t.o.position.z))) { this.dispose(t.o); this.fleet.splice(this.fleet.indexOf(t), 1); this.callTrucks(); }
      else if (t.state === 'off' && t.s >= 4 && !t.called) { t.called = true; this.callTrucks(); }
    }
    this.town.traffic.trucks = this.fleet.filter(t => t.state !== 'here').map(t => ({ x: t.o.position.x, z: t.o.position.z, d: t.bay.d, v: t.v }));
  }
  /* After a block has left: empty trucks drive off. If nothing on the trucks fits anywhere, one of them makes room for what does. */
  checkTrucks() {
    if (this.site.free) return;
    const used = t => this.job && this.job.truck === t && this.job.stage !== 'place', off = t => { t.state = 'off'; t.v = 0; };
    for (const t of this.fleet) if (t.state === 'here' && !t.load.some(Boolean) && !used(t)) off(t);
    if (this.phase !== 'build' || this.job || !this.missing().length) return;
    const fits = this.places(), ready = this.fleet.filter(t => t.state !== 'off');
    if (ready.some(t => t.load.some(b => b && fits.some(c => this.belongs(b, c))))) return;
    const least = ready.filter(t => t.state === 'here').sort((a, b) => a.load.filter(Boolean).length - b.load.filter(Boolean).length)[0];
    if (ready.length >= this.bays.length && least) off(least); else this.callTrucks();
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
  showColors() {
    const free = this.site.free;
    this.el.root.dataset.free = free ? 1 : '';
    if (free) this.el.colors.innerHTML = [...WALLS, ...ROOFS].map(c => `<button data-color="${c}" aria-label="${c}" aria-pressed="${c === this.color(WALLS.includes(c) ? 'w' : 'r')}" style="background:#${this.K.X[c].color.getHexString()}"></button>`).join('');
    this.el.go.classList.toggle('off', !this.site.blocks.size);
    if (!this.sized) this.resize();
  }
  paint(c) { if (WALLS.includes(c)) this.state.wall = c; else this.state.roof = c; this.showColors(); this.save(); for (const t of this.fleet) t.load.forEach((b, i) => { if (b) { this.dispose(b.o); this.loadBlock(t, i, b.k, this.color(b.k)); } });
    const j = this.job;
    if (j?.stage === 'hang') { const o = this.K.merge(this.K.block(j.k, j.c = this.color(j.k))); o.position.copy(j.o.position); o.scale.copy(j.o.scale); this.dispose(j.o); this.scene.add(j.o = o); }      // the block on the hook too
  }

  /* ---------- state ---------- */

  /* towns: for every district its finished houses; plan and put: the house on the site now. */
  fresh(level, old) { const free = CITY_LEVELS[level].free; return { ...(old || { towns: [[]], done: 0 }), level, plan: free ? null : planHouse(1 + Math.floor(Math.random() * 1e8), level), put: [] }; }
  save() { if (!this.demo) this.on.save({ ...this.state }); }
  load(state) {
    this.letGo(); this.stopAsking?.(); this.tweens.clear();
    this.state = state?.towns ? { ...state } : this.fresh(1);
    this.state.level ||= 1;      // saved in the level with light, which is gone
    this.showTown(this.state.towns.length - 1); this.startSite(true); this.setPhase('build');
    this.cam = { ...this.goal };
    if (!state?.towns) this.save();
  }
  start(level) { this.state = this.fresh(level, this.state); this.save(); this.load(this.state); }

  /* Only this site from the beginning, the same house again: the finished houses stay. */
  restart() {
    this.letGo();
    if (this.phase !== 'build') return;      // the last block was just landing: the house is finished
    this.state.put = []; this.save();
    this.startSite(true); this.setPhase('build');
  }

  setPhase(p) {
    this.endHelp(); this.phase = p; this.idle = 0; this.el.root.dataset.phase = p; this.el.card.classList.remove('large');
    const many = this.state.towns.length > 1 && p === 'town';
    this.el.prev.hidden = !many || !this.town.n; this.el.next.hidden = !many || this.town.n >= this.state.towns.length - 1;
    this.showColors(); this.aim();
  }

  /* ---------- the hands ---------- */

  point(e) { const a = this.el.desk.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top }; }
  aimRay(x, y) { this.ray.setFromCamera(new this.T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera); return this.ray.ray; }
  toScreen(v) { const p = v.clone().project(this.camera); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }
  middle(cell) { return this.toScreen(this.spot(cell).add(new this.T.Vector3(0, 0.5, 0))); }

  deskDown(e) {
    if (e.target.closest('button')) return;
    this.idle = 0; this.endHelp();
    if (this.finger !== null || e.button || !this.phase) return;
    this.finger = e.pointerId; this.press = { ...this.point(e), lift: e.pointerType === 'touch' ? 40 : 0 }; this.press.x0 = this.press.x; this.press.y0 = this.press.y;
    this.press.far = 0;
    if (this.phase !== 'build') return;
    const j = this.waiting(), { x, y } = this.press, mine = j && j === this.job && (this.surface(j, x, y) || this.touches(j, x, y));
    this.press.block = mine ? null : this.blockAt(x, y);
    if (this.press.block) {
      if (j && j === this.job) { if (j.stage === 'fetch') this.job = null; else j.stage = 'back'; }      // another block instead of the one on the hook
      this.want = this.press; this.fetch(); return;
    }
    if (this.site.free && !j) {      // the uppermost block of a column can be taken off again
      let best = null, near = 1e9;
      const ray = this.aimRay(this.press.x, this.press.y), hit = new this.T.Vector3();
      for (const [key, b] of this.site.blocks) { const [x, y, z] = b.cell, box = new this.T.Box3().setFromCenterAndSize(b.o.position.clone().add(new this.T.Vector3(0, 0.45, 0)), new this.T.Vector3(1, 0.95, 1)); if (ray.intersectBox(box, hit)) { const d = hit.distanceTo(ray.origin); if (d < near) { near = d; best = this.site.blocks.has([x, y + 1, z].join()) ? null : key; } } }
      this.press.key = best;
    }
  }
  /* Two ways to build: hold a block and lead it to its place, or touch the block, then touch the place. In the second way the block
     hangs a little above its truck (stage hang) and waits. This is the job that waits so, or will as soon as the hook is there. */
  waiting() {
    const j = this.job;
    if (j && !j.demo && j.press !== this.press && (j.stage === 'fetch' || j.stage === 'hang' || (j.stage === 'shake' && j.stay))) return j;
    return this.want && this.want !== this.press ? this.want : null;
  }
  /* Only a touch, also with a hand that slips a little? */
  short(h) { return h.far < 0.6 * this.unit() && h.x > -1e3; }
  touches(j, x, y) { const m = this.toScreen(this.base(j).add(new this.T.Vector3(0, 0.45 * j.size, 0))); return j.stage !== 'fetch' && Math.hypot(m.x - x, m.y - y) < 0.5 * this.unit(); }
  /* The place whose ground, or the top of the block under it, was touched, if this block belongs there. */
  surface(j, x, y) {
    const { origin: o, direction: d } = this.aimRay(x, y);
    for (const c of this.places().sort((a, b) => b[1] - a[1])) {
      const p = this.spot(c), k = (p.y - o.y) / d.y;
      if (Math.abs(o.x + d.x * k - p.x) <= 0.5 && Math.abs(o.z + d.z * k - p.z) <= 0.5) return this.belongs(j, c) ? { cell: [c[0], c[1], c[2], j.k, j.c], good: true } : null;
    }
    return null;
  }
  /* The second touch, while the block hangs: to its place, a shake of the head, or back when the block itself is touched. */
  sendTo(j, h) {
    const own = !this.surface(j, h.x, h.y) && this.touches(j, h.x, h.y);
    if (own && j.truck) { j.stage = 'back'; return; }
    const place = own ? { cell: j.cell, good: true } : this.surface(j, h.x, h.y) || this.target({ ...j, press: { ...h, lift: 0 } });
    if (!place) { this.tap(h); return; }
    if (!place.good) { j.stage = 'shake'; j.stay = true; j.t = 0; j.from = this.hook.clone(); Sound.bump(); return; }
    // straight up, over everything that stands there, and down
    j.high = Math.max(this.spot(place.cell).y, ...[...this.site.blocks.values()].map(b => this.spot(b.cell).y + 1)) + 0.15 + this.high(j.k);
    this.showFrame(place.cell, j.k);
    this.putAt(j, place);
  }
  putAt(j, place) { j.place = place; j.stage = 'place'; this.site.blocks.set(place.cell.slice(0, 3).join(), { cell: place.cell, o: j.o }); this.keep(); this.showColors(); }
  /* The block on a truck under the finger, or close beside it. */
  blockAt(x, y) {
    let best = null, far = 0.75 * this.unit();
    for (const t of this.fleet) if (t.state === 'here') t.load.forEach((b, i) => { if (!b) return; const m = this.toScreen(b.o.getWorldPosition(new this.T.Vector3()).add(new this.T.Vector3(0, this.high(b.k) * SMALL * 0.6, 0.1))), d = Math.hypot(m.x - x, m.y - y); if (d < far) { far = d; best = { truck: t, i }; } });
    return best;
  }
  move(e) {
    const p = this.point(e), d = this.press;
    this.idle = 0;
    if (!d) return;
    Object.assign(d, p);
    d.far = Math.max(d.far, Math.hypot(p.x - d.x0, p.y - d.y0));
    if (d.far > 10) d.moved = true;
    const j = this.job;
    if (d.moved && !d.block && j && j === this.waiting() && j.stage !== 'fetch') { j.press = d; j.stage = 'carry'; j.led = true; }      // the hanging block is led by hand after all
    if (d.key && d.moved && this.phase === 'build') { d.block = { key: d.key }; d.key = null; this.want = d; this.fetch(); }
  }

  /* ---------- the crane at work ---------- */

  /* job: the block the crane is busy with. Stages: fetch (the hook goes to it), carry (it follows the hand), hang (it waits for the touch on its place), place, shake, back.
     The hook always glides towards a point, so nothing ever jumps; the block hangs on the hook. */
  fetch() {
    const w = this.want;
    if (!w || this.job) return;
    this.want = null;
    const { truck, i, key } = w.block, b = key ? this.site.blocks.get(key) : truck.load[i];
    if (!b || (truck && truck.state !== 'here')) return;
    this.job = { press: w, truck, i, key, o: b.o, k: b.k || b.cell[3], c: b.c || b.cell[4], inner: b.inner || 0, cell: b.cell, stage: 'fetch', size: key ? 1 : SMALL, aim: w.aim };
  }
  base(j) { return j.o.getWorldPosition(new this.T.Vector3()); }
  stepCrane(dt) {
    const T = this.T, j = this.job, V = (x, y, z) => new T.Vector3(x, y, z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    let to = this.rest, soft = 0.3;
    if (j) {
      const held = this.press === j.press, tall = this.high(j.k);
      soft = 0.1;
      if (j.stage === 'fetch') {
        const p = this.base(j).add(V(0, tall * j.size, 0)), far = flat(p, this.hook);
        to = p.clone().add(V(0, Math.min(1.6, far * 0.5), 0)); soft = 0.085;
        if (j.demo) soft = 0.2;
        if (!held && !j.press.moved && !this.short(j.press)) { this.job = null; return; }      // the touch was broken off
        if (this.hook.distanceTo(p) < 0.1) {
          this.scene.attach(j.o); j.o.rotation.set(0, 0, 0); j.stage = j.demo ? 'show' : 'carry'; j.up = Math.max(this.spot(j.demo || j.cell || [0, 0, 0]).y + 1.1, this.hook.y - tall + 0.8); Sound.pick();
          if (j.key) { this.site.blocks.delete(j.key); this.keep(); this.dressHouse(); } else j.truck.load[j.i] = null;
        }
      } else if (j.stage === 'carry') {
        const h = j.press, place = this.target(j);
        j.place = place;
        if (held) {
          to = this.overGround(h.x, h.y - h.lift);
          if (place) {      // drawn to the place, the more the nearer, never at once
            const p = this.spot(place.cell).add(V(0, 0.3, 0)), k = Math.max(0, 1 - place.far / 1.25); to.lerp(p, 0.55 * k * k * (3 - 2 * k));
            this.showFrame(place.cell, j.k);
          } else this.frame.removeFromParent();
          to.y += tall;
        } else {
          this.frame.removeFromParent(); to = this.hook;
          if (this.short(h)) { j.stage = 'hang'; if (j.led) j.aim = h; j.led = false; }
          else if (place?.good) this.putAt(j, place);
          else if (place) { j.stage = 'shake'; j.t = 0; j.from = this.hook.clone(); Sound.bump(); }
          else j.stage = 'back';
        }
      } else if (j.stage === 'hang') {
        const p = j.truck ? j.truck.o.localToWorld(V(-0.08 - j.i * 1.08, 0.44, 0)) : this.spot(j.cell);
        to = p.add(V(0, 0.5 + tall, 0)); soft = 0.15;
        if (j.aim) { const h = j.aim; j.aim = null; this.sendTo(j, h); }
      } else if (j.stage === 'show') {      // help: up, over the place, down, a wait, and back to the truck
        const p = this.spot(j.demo).add(V(0, tall, 0)), high = j.up + tall;
        soft = 0.22;
        if (!j.over) { to = p.clone().setY(high); if (this.hook.y < high - 0.5) { to.x = this.hook.x; to.z = this.hook.z; } if (flat(p, this.hook) < 0.06) j.over = true; }
        else { to = p; if (this.hook.y - p.y < 0.5) this.frame.removeFromParent(); }
        if (j.over && this.hook.distanceTo(p) < 0.03) { if (!j.t) Sound.snap(); j.t = (j.t || 0) + dt; if (j.t > 1.3) j.stage = 'back'; }
      } else if (j.stage === 'place') {
        const p = this.spot(j.place.cell).add(V(0, tall, 0));
        to = p.clone().add(V(0, Math.min(0.9, flat(p, this.hook) * 0.9), 0));
        if (j.high) {
          soft = 0.12;
          if (flat(p, this.hook) < 0.06) j.high = 0; else { to = p.clone().setY(j.high); if (this.hook.y < j.high - 0.3) { to.x = this.hook.x; to.z = this.hook.z; } }
        }
        if (this.hook.y - p.y < 0.5 && !j.high) this.frame.removeFromParent();
        if (this.hook.distanceTo(p) < 0.025) { this.landed(j); return; }
      } else if (j.stage === 'shake') {      // not its place: a shake of the head
        j.t += dt; to = j.from.clone().add(V(0.22 * Math.sin(j.t * 17), 0.15, 0)); soft = 0.05;
        if (j.t > 0.55) { j.stage = j.stay ? 'hang' : 'back'; j.stay = false; }
      } else {
        if (j.demo && this.helping) soft = 0.2;
        const p = j.truck ? j.truck.o.localToWorld(V(-0.08 - j.i * 1.08, 0.44 + tall * SMALL, 0)) : this.rest;
        to = p.clone().add(V(0, Math.min(1.6, flat(p, this.hook) * 0.5), 0));
        if (!j.truck) { j.size -= dt * 3; if (j.size < 0.05) { this.dispose(j.o); this.job = null; this.fetch(); return; } }      // a block of the free mode that is not wanted
        else if (this.hook.distanceTo(p) < 0.06) { this.onTruck(j, j.truck, j.i); Sound.click(); this.job = null; if (j.demo && this.helping) { this.endHelp(); this.setHelp('done'); } this.fetch(); return; }
      }
      if (j.stage !== 'fetch') { const want = j.stage === 'back' ? (j.truck ? SMALL : j.size) : 1; j.size += (want - j.size) * (1 - Math.exp(-dt * 9)); }
    }
    this.glide(to, soft, dt);
    if (j && j === this.job && j.stage !== 'fetch') {
      const cell = j.stage === 'show' ? j.demo : j.stage === 'place' || (j.stage === 'carry' && j.place?.good) ? j.place.cell : null;
      this.dress(j.o, j.k, j.c, cell ? this.inner(cell) : j.inner);
    }
    if (j && j.stage !== 'fetch' && j.o.parent) { j.o.scale.setScalar(j.size); j.o.position.copy(this.hook); j.o.position.y -= this.high(j.k) * j.size; }
    if (j?.demo && this.helping) {      // the hand goes with the block
      const m = this.toScreen(this.base(j).add(V(0, 0.45 * j.size, 0.3))), a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect(), hand = this.el.hand;
      hand.hidden = j.stage === 'back' || !!j.t; hand.style.opacity = 1; hand.style.transform = `translate(${m.x + a.left - z.left}px, ${m.y + a.top - z.top}px)`;
    }
  }
  /* A soft start and a soft end, whatever happens to the goal on the way. */
  glide(to, soft, dt) {
    const w = 2 / soft, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    for (const a of ['x', 'y', 'z']) {
      const most = 16 * soft, d = Math.max(-most, Math.min(most, this.hook[a] - to[a])), goal = this.hook[a] - d, t = (this.speed[a] + w * d) * dt;
      this.speed[a] = (this.speed[a] - w * t) * e; this.hook[a] = goal + (d + t) * e;
    }
  }
  /* The point under the finger: over the trucks and the ground at a fixed height, and up along the front of the house. */
  overGround(x, y) {
    const r = this.aimRay(x, y), wall = this.site.at.z + (this.site.d - 1) / 2 + 0.9, low = 1.35, p = this.site.p;
    let k = (low - r.origin.y) / r.direction.y;
    if (k < 0 || r.origin.z + r.direction.z * k < wall) k = (wall - r.origin.z) / r.direction.z;
    const v = r.origin.clone().addScaledVector(r.direction, k); v.y -= 0.45;
    return v.clamp(new this.T.Vector3(p.x - 5, 0.15, p.z - 3), new this.T.Vector3(p.x + 5, this.crane.h - 1.5, p.z + 5));
  }
  landed(j) {
    j.o.position.copy(this.spot(j.place.cell)); j.o.scale.setScalar(1); this.site.root.attach(j.o); Sound.snap();
    this.job = null; this.dressHouse();
    if (j.truck && this.site.free) { this.loadBlock(j.truck, j.i, j.k, this.color(j.k)); const o = j.truck.load[j.i].o; this.tween(0.3, t => o.scale.setScalar(Math.max(0.01, SMALL * t))); }
    if (!this.site.free && this.site.blocks.size === this.site.goal.cells.length) { this.checkTrucks(); this.finish(); return; }
    this.checkTrucks(); this.fetch();
  }
  keep() { this.state.put = [...this.site.blocks.values()].map(b => b.cell); this.save(); }
  /* The open place nearest to the hand; one where the block belongs wins over its neighbour. */
  target(j) {
    const h = j.press, unit = this.unit();
    let best = null, far = 1.25;
    for (const c of this.places()) {
      const good = this.belongs(j, c), m = this.middle(c);
      for (const lift of h.lift ? [h.lift, 0] : [0]) { const d = Math.hypot(m.x - h.x, m.y - h.y + lift) / unit + (good ? 0 : 0.4); if (d < far) { far = d; best = { cell: [c[0], c[1], c[2], j.k, j.c], good }; } }
    }
    return best && { ...best, far };
  }
  unit() { const a = this.toScreen(this.site.at), b = this.toScreen(this.site.at.clone().add(new this.T.Vector3(1, 0, 0))); return Math.hypot(a.x - b.x, a.y - b.y); }
  high(k) { return k === 'r' ? 0.72 : k === 'f' ? 0.2 : 0.98; }
  up(e) {
    this.finger = null;
    const d = this.press; this.press = null;
    if (!d) return;
    if (e.type === 'pointerup') Object.assign(d, this.point(e)); else { d.x = d.y = -1e4; }
    d.far = Math.max(d.far, Math.hypot(d.x - d.x0, d.y - d.y0));
    if (this.want === d && !this.short(d)) this.want = null;
    if (e.type !== 'pointerup' || d.moved || d.block) return;
    const j = this.phase === 'build' && this.waiting();
    if (j) j.aim = d;
    else if (d.key) { d.block = { key: d.key }; d.key = null; this.want = d; this.fetch(); }
    else this.tap(d);
  }
  letGo() {
    const j = this.job;
    this.finger = null; this.press = this.want = null; this.endHelp();
    if (!j) return;
    this.job = null; this.frame.removeFromParent();
    if (j.stage === 'fetch') return;
    if (j.stage === 'place') { this.landed(j); return; }
    if (j.truck) { this.dress(j.o, j.k, j.c, j.inner); this.onTruck(j, j.truck, j.i); }
    else { this.dispose(j.o); this.set(j.cell); this.keep(); this.dressHouse(); }
  }
  /* A touch: a car honks, everything else says its name. */
  tap(p) {
    const T = this.T, a = this.aimRay(p.x, p.y), hit = new T.Vector3();
    let best = null, near = 1e9;
    const list = this.town.things.concat(this.cars.map(({ o, c }) => ({ name: c.look % 5 === 4 ? 'Bus' : 'Car', at: o.position, h: 0.7, car: 1 })));
    if (this.phase === 'build' || this.phase === 'done') list.push({ name: 'Crane', at: this.crane.g.position, h: this.crane.h }, ...this.fleet.map(t => ({ name: 'Big truck', at: t.o.position, h: 1, car: 1 })));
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
    this.setPhase('done'); this.on.joy(); for (const t of this.fleet) t.state = 'off';
    const house = s.free ? this.trim([...s.blocks.values()].map(b => b.cell)) : st.plan;
    // from here on the next house is what is saved
    const towns = st.towns.map((t, i) => i === n ? [...t, house] : t);
    if (towns[n].length >= this.town.plots.length) towns.push([]);
    this.state = { ...this.fresh(st.level, { ...st, towns, done: st.done + 1 }) };
    this.save();
    // the light goes on, the crane leaves, and somebody moves in
    this.tween(0.9, () => {}, () => {
      this.dispose(s.root); this.site.gone = true; this.town.traffic.shut([]);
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
    if (other || this.site.gone) this.startSite(other);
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
    for (const t of this.fleet) t.o.visible = n === this.state.towns.length - 1;
    this.setPhase('town');
  }
  go() { if (this.phase !== 'build' || !this.site.free) return; this.letGo(); if (this.site.blocks.size) this.finish(); }

  ask() { this.setPhase('ask'); this.stopAsking = swayInTurn(this.el.more, this.on.say); }
  answer(more) {
    if (this.phase !== 'ask') return;
    this.stopAsking();
    if (more) { this.phase = 'town'; this.next(); } else this.on.home();
  }

  /* ---------- help ---------- */

  /* The help button shows the finished house on the site, half transparent, until the next touch. With it comes a second
     button: the crane does one step by itself and takes the block back to its truck, so that the child does it. */
  help() {
    if (this.phase !== 'build' || this.finger !== null || this.site.free || (this.job && !this.job.demo && this.job.stage !== 'hang')) return;
    if (this.job?.stage === 'hang') this.job.stage = 'back';
    const on = this.helping === 'show';
    this.endHelp(); this.idle = 0;
    if (on) return;
    this.setHelp('show');
    const g = new this.T.Group();
    for (const c of this.site.goal.cells) if (!this.site.blocks.has(c.slice(0, 3).join())) { const o = this.K.block(c[3], c[4], false, false, this.inner(c)); o.position.copy(this.spot(c)); g.add(o); }
    this.ghost = seeThrough(this.K, this.K.merge(g)); this.scene.add(this.ghost);
  }
  setHelp(s) { this.helping = s; this.el.root.dataset.help = s; this.el.help.setAttribute('aria-pressed', s === 'show'); }
  endHelp() {
    if (!this.helping) return;
    this.setHelp(''); this.stepping = false;
    if (this.ghost) { this.dispose(this.ghost); this.ghost = null; }
    this.el.hand.hidden = true;
    const j = this.job;
    if (j?.demo) { this.frame.removeFromParent(); if (j.stage === 'fetch') this.job = null; else j.stage = 'back'; }
  }
  step() {
    if (this.phase !== 'build' || this.finger !== null || this.job || !this.helping) return;
    this.endHelp(); this.idle = 0; this.setHelp('step'); this.stepping = true;
  }
  /* The step begins as soon as a block that fits stands ready on a truck. */
  beginStep() {
    for (const c of this.places()) for (const truck of this.fleet) if (truck.state === 'here') {
      const i = truck.load.findIndex(b => b && this.belongs(b, c));
      if (i < 0) continue;
      const b = truck.load[i];
      this.stepping = false; this.showFrame(c, c[3]);
      this.job = { press: { moved: true }, truck, i, o: b.o, k: b.k, c: b.c, inner: b.inner, stage: 'fetch', size: SMALL, demo: c };
      return;
    }
  }

  /* ---------- every frame ---------- */

  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); return t; }
  resize() {
    if (!this.renderer || !this.isOpen) return;
    const w = this.el.desk.clientWidth, h = this.el.desk.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h; this.sized = true;
    this.renderer.setPixelRatio(Math.min(this.sharp, devicePixelRatio || 1)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.aim();
  }
  /* Where the camera should be: as near as the site, or the whole city, fits. */
  aim() {
    if (!this.site || !this.w) return;
    const V = (x, y, z) => new this.T.Vector3(x, y, z), near = this.phase === 'build' || this.phase === 'done', { p, top } = this.site, W = B_X, D = B_Z;
    const g = near ? { x: p.x + 0.1, y: (top + 1.4) * 0.5, z: p.z + 1, side: 0.1, up: 0.62 } : { x: 0, y: 0, z: 1.2, side: 0.16, up: 0.76 };
    const at = near ? [V(p.x - 2.5, 0, p.z + 4.5), V(p.x + 2.5, 0, p.z + 4.5), V(p.x - (this.bays.length > 3 ? 3.7 : 2.9), 0, p.z + 1), V(p.x + 4.4, 0, p.z + 1), V(p.x - 1.7, top + 3.3, p.z - 1.5), V(p.x + 2.6, top + 2.2, p.z)] : [V(-W, 0, D), V(W, 0, D), V(-W, 2, -D), V(W, 2, -D)], was = this.cam;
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
    const c = this.crane, dx = this.hook.x - c.g.position.x, dz = this.hook.z - c.g.position.z, to = Math.max(0.9, Math.min(7, Math.hypot(dx, dz))), y = this.hook.y - c.h - 0.1, len = Math.max(0.1, 0.3 - y - 0.6);
    c.arm.rotation.y = Math.atan2(-dz, dx); c.trolley.position.x = c.hook.position.x = c.cable.position.x = to; c.hook.position.y = y; c.cable.scale.y = len; c.cable.position.y = 0.3 - len / 2;
  }

  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t));
    const dt = Math.min(0.06, (now - (this.last || now)) / 1000);
    if (this.lost || !this.w || !this.phase) { this.last = now; return; }
    const calm = !this.job || (this.job.stage === 'hang' && !this.job.aim);
    if (calm && !this.tweens.size && !this.moving && this.speed.lengthSq() < 1e-3 && now - this.last < 31) return;      // only the cars move: 30 pictures a second are enough
    if (now - this.last > 55 && now - this.last < 400) this.slow++; else if (this.slow) this.slow -= 0.25;
    if (this.slow > 40 && this.sharp > 1) { this.sharp -= 0.5; this.slow = 0; this.resize(); }      // a tired tablet: fewer points, the same speed
    this.last = now;
    for (const t of [...this.tweens]) {
      if (!this.tweens.has(t)) continue;
      t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at);
      if (t.at >= 1) { this.tweens.delete(t); t.end?.(); }
    }
    this.moveCars(dt);
    if (this.town.n === this.state.towns.length - 1 || this.phase === 'done') this.stepTrucks(dt);
    if (!this.site.gone) { this.stepCrane(dt); if (!this.site.gone) this.setCrane(); }
    const k = 1 - Math.exp(-dt * 2.6);
    this.moving = false;
    for (const q in this.goal) { const d = this.goal[q] - this.cam[q]; if (Math.abs(d) > 2e-3) { this.cam[q] += d * k; if (Math.abs(d) > 0.08) this.moving = true; } }
    if (this.stepping && !this.job) this.beginStep();
    if (this.phase === 'build' && calm && !this.helping && !document.querySelector('dialog[open]')) { this.idle += dt; if (this.idle > 45) { this.idle = 0; wave(this.el.help); } }
    if (this.sides) this.sides.opacity = 0.5 + 0.12 * Math.sin(now / 320);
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
