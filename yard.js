/* The free play of the train game (the owner's wishes): a map ten times as large as a board, two trains with up to ten wagons, switches, a passenger and a freight station.
   One keeps building while the trains run. `Railway` (train.js) hands everything over to this class while the free play is on; it lends the renderer, the scene, the models and the sounds. */

const FW = 30, FH = 18, YARD_WAGONS = 10, YARD_RIVER = 14;
const YARD_HOMES = [{ c: 11, r: 9 }, { c: 25, r: 14 }];      // the cell of each engine at the beginning; the wagons stand to the left of it
const YARD_OLD = [8, 5];                                     // where the small board of the earlier free play lies on the big map: its saved track still fits
const YARD_NOSE = 0.82;                                           // from the middle of the engine to its front
/* Where a train goes that comes in at a side; undefined: it cannot. A switch: from its stem to the chosen way (sel -1 left, 0 straight on, 1 right), from anywhere else to the stem. */
const yardStem = p => (p.rot + 2) % 4, yardWay = (p, sel) => (p.rot + sel + 4) % 4;
const yardExit = (p, from) => {
  if (p.type === 'w') return from === yardStem(p) ? yardWay(p, p.sel || 0) : yardStem(p);
  const s = pieceSides(p); return s.includes(from) ? (s[0] === from ? s[1] : s[0]) : undefined;
};
const yardJoins = (p, a, b) => p.type === 'w' ? a === yardStem(p) || b === yardStem(p) : pieceSides(p).includes(a) && pieceSides(p).includes(b);

class Yard {
  constructor(game) {
    this.g = game; this.el = game.el; this.y = game.el.yard; this.tweens = new Set(); this.fingers = new Map();
    this.el.desk.addEventListener('wheel', e => { if (game.yard !== this) return; e.preventDefault(); this.follow = null; this.goal.d = this.clampD(this.goal.d * (1 + Math.sign(e.deltaY) * 0.14)); }, { passive: false });
    for (const b of this.y.nav.children) b.onclick = () => this.nav(b.dataset.way);
    [...this.y.pair.children].forEach((d, i) => { d.children[0].onclick = () => this.press(i); d.children[1].onclick = () => this.make(i); });
    [...this.y.ways.children].forEach((b, i) => { b.onclick = () => this.sel && this.setWay(this.sel, i - 1); });
    this.y.reset.onclick = () => this.reset();
    addEventListener('pageshow', () => { this.again = 45; }); document.addEventListener('visibilitychange', () => { this.again = 45; });
  }
  get T() { return this.g.T; }
  get K() { return this.g.K; }
  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); this.dirty = true; return t; }
  wait(sec, end) { return this.tween(sec, () => {}, end); }
  spot(c, r) { return new this.T.Vector3((c - (FW - 1) / 2) * RC, 0, (r - (FH - 1) / 2) * RC); }
  cellAt(v) { return { c: Math.round(v.x / RC + (FW - 1) / 2), r: Math.round(v.z / RC + (FH - 1) / 2) }; }

  /* ---------- the map ---------- */

  load(state) {
    this.leave();
    const g = this.g, old = state.yard;
    this.state = state;
    if (!old) state.yard = { seed: state.seed, n: state.n, trains: [state.train?.cars.length ? { kind: state.train.kind, cars: state.train.cars, alt: false } : null, null], pieces: (state.free || []).map(([c, r, type, rot]) => [c + YARD_OLD[0], r + YARD_OLD[1], type, rot]) };
    this.now = state.yard;
    this.plan(); this.build();
    for (const [c, r, type, rot, sel] of this.now.pieces) if (!this.refused(type, c, r)) this.lay({ type, rot, sel }, c, r);
    this.trains = [null, null]; this.making = 0;
    for (const i of [0, 1]) this.setTrain(i, false);
    this.again = 45;
    g.phase = 'build'; g.resize();
    if (this.now.trains.some(Boolean)) this.setPhase('build'); else this.make(0);
    this.cam = { ...this.goal };
    if (!old) this.save();
  }
  leave() {
    this.letGo(); this.tweens.clear(); this.fingers.clear(); this.sounds(false);
    for (const t of this.trains || []) this.dropTrain(t);
    this.trains = [null, null];
    if (this.root) { const own = new Set(); Object.values(this.K.tracks).forEach(t => t.traverse(o => o.geometry && own.add(o.geometry))); this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh && !own.has(o.geometry)) o.geometry.dispose(); }); this.root = null; }
    this.g.chosen?.removeFromParent(); this.g.frame?.removeFromParent();
    if (this.wide) { this.wide = 0; Object.assign(this.g.sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 2, far: 45 }); this.g.sun.shadow.camera.updateProjectionMatrix(); this.g.camera.far = 140; }      // as the boards have it
    for (const o of [this.y.nav, this.y.pair, this.y.ways, this.y.reset, this.y.boom]) o.hidden = true;
    for (const k of this.el.knobs) k.hidden = true;
    this.el.root.dataset.yard = '';
  }
  save() { this.now.pieces = [...this.pieces.values()].map(p => [p.c, p.r, p.type, p.rot, p.sel || 0]); this.g.on.save({ ...this.state }); }

  /* The land: low hills in small groups, never where the trains stand, at the stations, or where the small board of the earlier free play was. */
  plan() {
    const rnd = trainRandom(this.now.seed + 31), place = this.region = PLACES[this.now.n % PLACES.length], high = this.high = new Set();
    this.blocked = new Set([[10, 8], [11, 8], [22, 13], [23, 13], [24, 13]].map(q => cellKey(...q)));
    const near = (c, r) => c === YARD_RIVER || (c >= 7 && c <= 17 && r >= 4 && r <= 11) || YARD_HOMES.some(h => Math.abs(r - h.r) <= 1 && c >= h.c - 11 && c <= h.c + 3) || (r === 12 && c > 20 && c < 26);
    for (let i = 0; i < 26; i++) {
      let c = rnd.int(0, FW - 1), r = rnd.int(0, FH - 1);
      for (let k = rnd.int(2, 5); k > 0; k--) {
        if (c >= 0 && r >= 0 && c < FW && r < FH && !near(c, r)) high.add(cellKey(c, r));
        const d = rnd.int(0, 3); c += SIDE_C[d]; r += SIDE_R[d];
      }
    }
    const tall = new Set(['tower', 'mountain', 'windmill', 'barn', 'redrock']), low = ['flowers', 'bush', 'rock', 'pond', 'hay', 'cow', 'cactus', 'snowman'].filter(k => place.things[k]), bag = Object.entries(place.things).flatMap(([k, w]) => Array(w).fill(k));
    this.stuff = [];
    for (const key of high) {
      if (rnd() > 0.85) continue;
      const [c, r] = key.split(',').map(Number); let kind = rnd.pick(bag);
      if (tall.has(kind) && !high.has(cellKey(c, r - 1))) kind = rnd.pick(low);
      this.stuff.push({ c, r, kind, seed: rnd.int(1, 1e6) });
    }
  }
  build() {
    const T = this.T, K = this.K, { M, B } = K, root = this.root = new T.Group(), still = new T.Group(), W = FW * RC, H = FH * RC, place = this.region, icy = place.ice;
    this.things = []; this.pieces = new Map(); this.auto = new Map(); this.fixed = new Map();
    still.add(B(W, 0.5, H + 0.5, M.earth, 0, -0.37, 0, 0));
    const g = place.flat.map(K.ground), [top, side] = place.hill.map(K.ground), x = this.spot(YARD_RIVER, 0).x;
    for (let c = 0; c < FW; c++) if (c !== YARD_RIVER) for (let r = 0; r < FH; r++) { const p = this.spot(c, r); still.add(B(RC, 0.12, RC, g[(c + r) % 2], p.x, -0.06, p.z, 0)); }
    still.add(B(RC, 0.06, H, icy ? M.ice : M.water, x, -0.11, 0, 0));
    for (const s of [1, -1]) still.add(B(0.12, 0.13, H, icy ? M.snow : M.bank, x + s * (RC / 2 - 0.06), -0.06, 0, 0));
    if (!icy) for (const r of [2, 12, 16]) { const z = this.spot(0, r).z; still.add(K.ball(0.13, M.yellow, x, 0, z), K.ball(0.085, M.yellow, x + 0.1, 0.13, z), B(0.08, 0.075, 0.075, M.orange, x + 0.2, 0.12, z)); }
    for (let r = 0; r < FH; r++) this.things.push({ c: YARD_RIVER, r, name: 'River' });
    for (const key of this.high) {
      const [c, r] = key.split(',').map(Number), at = this.spot(c, r), free = d => { const a = c + SIDE_C[d], b = r + SIDE_R[d]; return a >= 0 && b >= 0 && a < FW && b < FH && !this.high.has(cellKey(a, b)); }, open = [0, 1, 2, 3].map(free);
      const block = (y0, y1, back, m) => {
        const h = RC / 2, x1 = h - (open[0] ? back : 0), z1 = h - (open[1] ? back : 0), x0 = -h + (open[2] ? back : 0), z0 = -h + (open[3] ? back : 0), q = (i, j) => open[i] && open[j] ? 0.3 : 0;
        still.add(K.mesh(this.g.kit.slab([[x0, -z1, q(1, 2)], [x1, -z1, q(0, 1)], [x1, -z0, q(3, 0)], [x0, -z0, q(2, 3)]], 0, y1 - y0, 0).rotateX(-Math.PI / 2), m, at.x, y0, at.z));
      };
      block(0, HILL - 0.1, 0.07, side); block(HILL - 0.1, HILL, 0.03, top);
      this.things.push({ c, r, name: 'Hill' });
    }
    for (const t of this.stuff) {
      const [name, h, o] = K.make[t.kind](trainRandom(t.seed)), k = BIGGER[t.kind] || 1;
      o.scale.multiplyScalar(k); o.position.multiplyScalar(k).add(this.spot(t.c, t.r)).setY(HILL); still.add(o); this.things.unshift({ c: t.c, r: t.r, name });
    }
    // the passenger station, as on the boards
    const sp = this.stand = this.spot(10, 8).add(new T.Vector3(RC / 2, 0, 0.05)), st = K.station();
    still.add(B(2 * RC - 0.1, 0.04, RC - 0.1, M.stone, sp.x, 0.01, sp.z - 0.05, 0)); st.position.copy(sp); still.add(st);
    for (const c of [10, 11]) this.things.unshift({ c, r: 8, name: 'Station' });
    for (const c of [22, 23, 24]) this.things.unshift({ c, r: 13, name: 'Freight station' });
    const at = this.spot(23, 13), tx = this.spot(22, 0).x, cx = at.x + RC / 2;
    this.depot = new Freight(this, { root, still, x: at.x, z: at.z, wide: 3 * RC - 0.1, tank: tx, crane: cx, heap: 1.22 });
    root.add(K.merge(still)); this.g.scene.add(root);
    // the track at each station is always there
    for (const h of YARD_HOMES) for (let c = h.c - 2; c <= h.c; c++) { const p = { type: 's', rot: 0, c, r: h.r, o: this.K.tracks.s.clone() }; p.o.position.copy(this.spot(c, h.r)); root.add(p.o); this.fixed.set(cellKey(c, h.r), p); }
    this.waiting = []; this.people();
    this.devices = { people: { c: 10, r: 9, x: sp.x - 0.01, z: this.spot(0, 9).z }, crane: { c: 23, r: 14, x: cx - 0.01, z: this.spot(0, 14).z }, hose: { c: 22, r: 14, x: tx, z: this.spot(0, 14).z } };
  }
  people() {
    for (let n = 1 + Math.floor(Math.random() * 3) - this.waiting.length; n > 0; n--) {
      const look = Math.floor(Math.random() * 16), o = this.K.passenger(look), i = [0, 1, 2].find(k => !this.waiting.some(p => p.i === k));
      o.position.copy(this.stand).add(new this.T.Vector3(-0.95 + i * 0.32, 0.2, 0.42)); o.userData.guest = true; this.root.add(o); this.waiting.push({ o, look, i });
    }
  }

  /* ---------- the track ---------- */

  pieceAt(c, r) { const k = cellKey(c, r); return this.fixed.get(k) || this.auto.get(k) || this.pieces.get(k); }
  /* Land where a piece of this kind can lie, whatever lies there now. */
  land(type, c, r) { const k = cellKey(c, r); return c >= 0 && r >= 0 && c < FW && r < FH && !this.high.has(k) && !this.blocked.has(k) && (c === YARD_RIVER) === (type === 'b'); }
  refused(type, c, r) { const k = cellKey(c, r); return !this.land(type, c, r) || this.fixed.has(k) || this.auto.has(k) || this.under(c, r); }
  model(p) {
    const o = this.K.tracks[p.type].clone(); o.traverse(m => { m.castShadow = p.type === 'b'; });
    if (p.type !== 'b') o.rotation.y = -p.rot * Math.PI / 2;
    p.o = o; if (p.type === 'w') { o.children.at(-1).traverse(m => { m.castShadow = true; }); this.K.bendSwitch(o, p.bend = p.sel || 0, true); } return o;
  }
  /* The rails of a switch and its lever go over to the chosen way; for a train that comes from another side way they go over to that one, and back behind it. The chosen way (`sel`) stays. */
  showWay(p) {
    if (p.type !== 'w') return; const to = this.trainWay(p) ?? (p.sel || 0); if (to === (p.bending ? p.bending.to : p.bend)) return;
    const from = p.bend; if (p.bending) this.tweens.delete(p.bending);
    p.bending = this.tween(0.18 + 0.12 * Math.abs(to - from), q => { this.K.bendSwitch(p.o, p.bend = from + (to - from) * q * q * (3 - 2 * q)); }, () => { this.K.bendSwitch(p.o, p.bend = to); p.bending = null; }); p.bending.to = to;
  }
  /* The way of the train that is on this switch or just before it; undefined: no train. */
  trainWay(p) {
    const side = q => { const d = q.a === yardStem(p) ? q.b : q.a, k = (d - p.rot + 4) % 4; return k === 3 ? -1 : k; }, here = q => q.c === p.c && q.r === p.r;
    for (const t of this.trains || []) {
      if (!t) continue; const front = t.s + YARD_NOSE, back = t.s - t.long - 0.72, on = t.path.find(q => here(q) && q.at < front + (t.dir > 0 ? 0.4 : 0.1) && q.at + q.len > back - (t.dir > 0 ? 0 : 1.6)); if (on) return side(on);
      if (t.dir > 0 && t.v > 0) { let q = t.path[t.path.length - 1], at = q.at + q.len; while (at < front + 1.6 && (q = this.next(q))) { if (here(q)) return side(q); at += q.len; } }
    }
  }
  lay({ type, rot, sel = 0 }, c, r) { const p = { type, rot, sel, c, r }; this.lift(cellKey(c, r)); this.root.add(this.model(p)); p.o.position.copy(this.spot(c, r)); this.pieces.set(cellKey(c, r), p); this.dirty = true; return p; }
  lift(key) { const p = this.pieces.get(key); if (!p) return null; p.o.removeFromParent(); if (p.type === 'w') { this.tweens.delete(p.bending); for (const k of [4, 5]) p.o.children[k].geometry.dispose(); } this.pieces.delete(key); if (this.sel === p) this.choose(null); this.dirty = true; return p; }
  /* Does a train stand on this cell? */
  /* What is at a side of a cell, for `fitTurn`. */
  around(c, r) { return d => { const x = c + SIDE_C[d], y = r + SIDE_R[d], q = this.pieceAt(x, y); return q ? (yardExit(q, (d + 2) % 4) === undefined ? 0 : 2) : this.land('s', x, y) || (x === YARD_RIVER && d % 2 === 0 && this.land('b', x, y)) ? 1 : 0; }; }
  under(c, r) { return (this.trains || []).some(t => t && t.path.some(p => p.c === c && p.r === r && p.at < t.s + YARD_NOSE + 0.1 && p.at + p.len > t.s - t.long - 0.72)); }

  /* ---------- the trains ---------- */

  dropTrain(t) { if (!t) return; for (const c of t.cars) { c.o.removeFromParent(); c.o.traverse(m => m.isMesh && m.geometry.dispose()); } if (t.motor) Steam.stop('motor'); }
  /* Makes the train i as it is in the state and puts it at its place. */
  setTrain(i, others = true) {
    this.dropTrain(this.trains[i]); this.trains[i] = null;
    const d = this.now.trains[i];
    if (d) {
      const t = this.trains[i] = { i, kind: d.kind, cars: [], v: 0 }, set = TRAINS[d.kind];
      [null, ...d.cars].forEach((id, n) => {
        const o = id ? this.K.carriage(d.kind, id, n - 1) : this.K.head(d.kind, d.alt), car = { o, id, back: n ? set.first + (n - 1) * set.gap : 0, reach: o.userData.reach || 0.36, full: true, use: id && freightUse(id) };
        if (id === 'coach') car.seats = [0, 1, 2].map(k => { const p = this.K.passenger((n * 3 + k * 9 + i * 5) % 16); p.position.copy(this.seat(t, k)); p.visible = d.kind === 'steam'; o.add(p); return p; });
        this.g.scene.add(o); t.cars.push(car);
      });
      t.long = t.cars[t.cars.length - 1].back;
    }
    this.goHome(i);
    if (others) this.fillShelf();
  }
  seat(t, k) { return t.kind === 'diesel' ? new this.T.Vector3(k % 2 ? 0.5 : -0.5, 0.36, -0.12) : new this.T.Vector3(-0.36 + k * 0.36, 0.66, 0); }
  /* Puts the train at its place. The track behind the engine grows by itself, as long as the train is (the owner's wish): along the child's own track, if that is long enough, else straight on. */
  goHome(i) {
    const t = this.trains[i], h = YARD_HOMES[i];
    for (const [k, p] of this.auto) if (p.home === i) { p.o.removeFromParent(); this.auto.delete(k); }
    if (!t) return;
    const seg = (c, r, a, b) => ({ c, r, a, b, len: (a + 2) % 4 === b ? RC : Math.PI * RC / 4 }), need = t.long + 0.75;
    let list = [0, 1, 2].map(k => seg(h.c - k, h.r, 2, 0)), long = 2.5 * RC, fresh = [];
    while (long < need) {
      const last = list[list.length - 1], c = last.c + SIDE_C[last.a], r = last.r + SIDE_R[last.a], b = (last.a + 2) % 4, key = cellKey(c, r), mine = this.pieces.get(key);
      let a = mine && !list.some(p => p.c === c && p.r === r) ? yardExit(mine, b) : undefined;
      if (!mine && !this.fixed.has(key) && !this.auto.has(key)) { const type = c === YARD_RIVER ? 'b' : 's'; if (this.land(type, c, r) && (type === 's' || b % 2 === 0)) { a = last.a; fresh.push({ type, rot: a % 2, c, r }); } }
      if (a === undefined) {      // no room that way: straight on, over whatever lies there
        list = []; fresh = []; long = 0;
        for (let k = 0; long < need + RC / 2; k++) { list.push(seg(h.c - k, h.r, 2, 0)); long += RC; if (k > 2) { const q = this.pieces.get(cellKey(h.c - k, h.r)); if (!(q?.type === 's' && q.rot % 2 === 0)) { this.lift(cellKey(h.c - k, h.r)); fresh.push({ type: 's', rot: 0, c: h.c - k, r: h.r }); } } }
        break;
      }
      list.push(seg(c, r, a, b)); long += list[list.length - 1].len;
    }
    for (const p of fresh) { p.home = i; this.root.add(this.model(p)); p.o.position.copy(this.spot(p.c, p.r)); this.auto.set(cellKey(p.c, p.r), p); }
    t.path = list.reverse(); this.measure(t);
    Object.assign(t, { v: 0, dir: 1, run: false, busy: false, crash: false, atHome: true }); t.home = t.s = t.path[t.path.length - 1].at + RC / 2;
    t.turn = { hose: 0, crane: 0 };
    for (const c of t.cars) { c.served = false; c.full = true; if (c.o.userData.load) c.o.userData.load.visible = true; }
    this.place(t); if (this.g.phase === 'build') this.settle();
  }
  /* The track that has grown behind a train is the child's own from now on: it stays when wagons are taken off, so a round track is not torn. */
  settle() { for (const [k, p] of this.auto) this.pieces.set(k, Object.assign(p, { sel: 0 })); this.auto.clear(); }
  measure(t) { let at = 0; for (const p of t.path) { p.at = at; at += p.len; } }
  along(t, s) {
    const L = t.path; let i = L.length - 1; while (i > 0 && L[i].at > s) i--;
    const p = L[i], k = (s - p.at) / p.len, m = this.spot(p.c, p.r), H = RC / 2, ax = SIDE_C[p.a] * H, az = SIDE_R[p.a] * H, ex = SIDE_C[p.b] * H, ez = SIDE_R[p.b] * H;
    if ((p.a + 2) % 4 === p.b) return { x: m.x + ax + (ex - ax) * k, z: m.z + az + (ez - az) * k, dx: (ex - ax) / RC, dz: (ez - az) / RC };
    const w = k * Math.PI / 2, cx = ax + ex, cz = az + ez, c = Math.cos(w), n = Math.sin(w);
    return { x: m.x + cx - ex * c - ax * n, z: m.z + cz - ez * c - az * n, dx: (ex * n - ax * c) / H, dz: (ez * n - az * c) / H };
  }
  place(t, ds = 0) {
    for (const c of t.cars) {
      const f = this.along(t, t.s - c.back + c.reach), b = this.along(t, t.s - c.back - c.reach), turn = Math.atan2(b.z - f.z, f.x - b.x);
      c.o.position.set((f.x + b.x) / 2, 0.02, (f.z + b.z) / 2); c.o.rotation.set(0, turn, 0);
      c.o.userData.bogies?.forEach((g, i) => { const p = i ? b : f; g.rotation.y = Math.atan2(-p.dz, p.dx) - turn; });
      if (ds) for (const w of c.o.userData.axles) w.rotation.z -= ds / w.userData.r;
    }
    this.dirty = true;
  }
  /* The next piece after the last one of a way, as the switches lie now. */
  next(p) {
    const c = p.c + SIDE_C[p.b], r = p.r + SIDE_R[p.b], a = (p.b + 2) % 4, q = this.pieceAt(c, r), b = q && yardExit(q, a);
    return b === undefined ? null : { c, r, a, b, len: (a + 2) % 4 === b ? RC : Math.PI * RC / 4 };
  }
  /* A lap that is behind the train is forgotten, so the way back home is short. */
  forget(t) {
    const cut = t.path.findIndex(p => p.at + p.len > t.s - t.long - 1.5), out = [], seen = new Map();
    t.path.forEach((p, i) => {
      const k = `${p.c},${p.r},${p.a},${p.b}`;
      if (i <= cut && seen.has(k)) { for (const q of out.splice(seen.get(k) + 1)) if (seen.get(`${q.c},${q.r},${q.a},${q.b}`) > seen.get(k)) seen.delete(`${q.c},${q.r},${q.a},${q.b}`); out[out.length - 1] = { ...p }; return; }
      if (i <= cut) seen.set(k, out.length); out.push(p);
    });
    const off = t.s - t.path[t.path.length - 1].at; t.path = out; this.measure(t); t.s = out[out.length - 1].at + off;
  }
  /* Where the middle of the train must be so that the car stands at its crane, hose or platform. */
  stopFor(t, car) {
    const d = this.devices[car.use];
    for (let i = t.path.length - 1; i >= 0; i--) { const p = t.path[i]; if (p.c === d.c && p.r === d.r && (p.a + 2) % 4 === p.b && p.a % 2 === 0) { const m = this.spot(p.c, p.r); return p.at + RC / 2 + (d.x - m.x) * SIDE_C[p.b] + car.back; } }
    return -1e9;
  }

  /* The button of a train: go, stop. Or it asks for a second train. */
  press(i) {
    const g = this.g, t = this.trains[i];
    if (g.phase !== 'build') return;
    if (!t) { this.make(i); return; }
    if (t.crash) { Sound.bump(); wave(this.y.reset); return; }
    t.run = !t.run; Sound.click(); this.follow = t.run ? i : null; this.goal.d = Math.min(this.goal.d, this.near);
    if (t.run && t.atHome) { t.atHome = false; for (const c of t.cars) c.served = true; this.whistle(t); }
    this.showButtons();
  }
  whistle(t) { const g = this.g, n = t.kind === 'diesel' ? 'horn' : 'whistle'; Steam.stop(n); Steam.play(n); let k = 0; this.tween(1.7, q => { for (; k < q * 24; k++) this.puff(t, true); }); g.dirty = true; }
  puff(t, big) {
    const g = this.g, diesel = t.kind === 'diesel', p = g.puffs.reduce((a, b) => a.age / a.life > b.age / b.life ? a : b), any = k => (Math.random() - 0.5) * k;
    p.o.position.set(diesel ? 0.09 : 0.45, diesel ? 1.02 : 1.3, 0).applyMatrix4(t.cars[0].o.matrixWorld); p.o.material = diesel ? this.K.M.soot : this.K.M.smoke;
    Object.assign(p, big ? { life: 1.8 + any(0.6), size: 0.5 + any(0.24), x: any(0.7), z: any(0.7) } : { life: 1.6, size: 0.42, x: 0, z: 0 }); p.age = 0; p.o.visible = true;
  }
  step(t, dt) {
    if (t.crash || t.busy || (!t.run && t.v <= 0)) { t.v = 0; return; }
    let dist, what;
    if (t.dir > 0) {
      const end = () => { const p = t.path[t.path.length - 1]; return p.at + p.len; };
      while (end() < t.s + YARD_NOSE + 0.35) { const n = this.next(t.path[t.path.length - 1]); if (!n) break; n.at = end(); t.path.push(n); }
      if (t.path.length > 160) this.forget(t);
      let far = end(); for (let p = t.path[t.path.length - 1], k = 0; k < 3 && (p = this.next(p)); k++) far += p.len;
      dist = far - YARD_NOSE - t.s; what = 'end';
      for (const c of t.cars) if (c.use) {
        if (c.served) { if (this.stopFor(t, c) < t.s - 2.5) c.served = false; continue; }
        if (!this.turnOf(t, c)) continue;
        const q = this.stopFor(t, c) - t.s; if (q > -0.03 && q < dist) { dist = Math.max(0, q); what = c; }
      }
    } else {
      while (t.path.length > 1 && t.path[t.path.length - 1].at > t.s + YARD_NOSE + 0.3) t.path.pop();
      dist = t.s - t.home; what = 'home';
      const back = t.s - t.long - 0.72, i = t.path.findIndex(p => p.at + p.len > back), p = t.path[i], q = p && this.pieceAt(p.c, p.r);
      if (p && (!q || !yardJoins(q, p.a, p.b))) { dist = 0; what = 'gone'; }
    }
    const top = 3.4; t.v = Math.max(0, Math.min(top, t.v + (t.run ? 2.4 : -5) * dt, Math.sqrt(4.8 * Math.max(0, dist)) + 0.1));
    const ds = Math.min(Math.max(0, dist), t.v * dt); t.s += ds * t.dir; this.place(t, ds * t.dir);
    this.noise(t, ds, top);
    if (dist - ds > 0.004 || !t.run) return;
    t.v = 0;
    if (typeof what === 'object') { this.serve(t, what); return; }
    if (what === 'home') { this.goHome(t.i); this.showButtons(); return; }
    if (what === 'gone') { t.run = false; t.dir = 1; this.showButtons(); return; }
    // the track is not ready: a wait, and back home again
    const p = t.path[t.path.length - 1], at = this.spot(p.c + SIDE_C[p.b], p.r + SIDE_R[p.b]); t.busy = true; this.whistle(t);
    const f = this.g.frame.clone(); f.position.copy(at).setY(0.03); this.root.add(f);
    this.wait(1.6, () => { f.removeFromParent(); if (t.crash || !t.busy) return; t.busy = false; this.forget(t); t.dir = -1; });
  }
  noise(t, ds, top) {
    if (t.kind === 'steam') {
      t.chuff = (t.chuff || 0) + ds;
      if (t.chuff > 0.62) { t.chuff = 0; t.beat = ((t.beat || 0) + 1) % 4; Steam.play('chuff' + t.beat, (1 - 0.4 * t.v / top) * (0.7 + 0.2 * Math.random()), 0.96 + 0.08 * Math.random()); if (t.beat % 2) this.puff(t); }
    }
    t.joint = (t.joint || 0) + ds;
    if (t.joint > RC) { t.joint -= RC; Steam.play('clack', 0.35 + 0.4 * t.v / top, 0.95 + 0.1 * Math.random()); }
  }
  /* One motor for both diesel engines. on = false: silence. */
  sounds(on) {
    const list = on ? (this.trains || []).filter(t => t?.kind === 'diesel' && t.v > 0.05) : [], v = Math.max(0, ...list.map(t => t.v));
    if (list.length) { if (!Steam.playing.has(this.motor)) this.motor = Steam.play('motor', 0.05, 0.8, true); if (this.motor) Steam.set(this.motor, 0.5 + 0.4 * Math.min(1, v / 2), 0.8 + 0.15 * v); }
    else if (this.motor) { Steam.stop('motor', 0.25); this.motor = null; }
    if (!on) Freight.hush();
  }

  /* ---------- the stations ---------- */

  /* The car stands at its place. At the freight station only one wagon is served with the crane and one with the hose (the owner's wish: a long train stood there too long); the next time it is the turn of the next one. */
  serve(t, car) {
    t.busy = true; car.served = true;
    const on = () => { if (!t.crash) t.busy = false; };
    if (car.use === 'people') { this.board(t, car, on); return; }
    for (const c of t.cars) if (c.use === car.use) c.served = true;
    t.turn[car.use]++; this.depot.serve(car, on);
  }
  turnOf(t, car) { const list = t.cars.filter(c => c.use === car.use); return car.use === 'people' || list[t.turn[car.use] % list.length] === car; }
  board(t, car, end) {
    const V = this.T.Vector3, inside = t.kind === 'diesel', flip = Math.cos(car.o.rotation.y) < 0;
    let at = 0.3;
    const hop = (o, parent, to, done) => {
      this.wait(at, () => {
        Sound.pick(); parent.attach(o); o.visible = true; const from = o.position.clone();
        this.tween(0.6, q => { o.position.lerpVectors(from, to, ease(q)); o.position.y += 0.75 * Math.sin(Math.PI * q); }, () => { Sound.click(); if (done) done(); });
      }); at += 0.4;
    };
    Steam.play('release'); Sound.snap();
    const off = car.seats.map((p, k) => k).filter(k => car.seats[k]).sort(() => Math.random() - 0.5).slice(0, Math.max(1, this.waiting.length));
    off.forEach((k, i) => { const p = car.seats[k]; car.seats[k] = null; p.userData.guest = true; hop(p, this.root, this.stand.clone().add(new V(0.52 - i * 0.28, 0.2, 0.42)), () => this.wait(1.2, () => { const from = p.position.clone(), door = this.stand.clone().add(new V(0.1, 0.2, 0.05)); this.tween(0.7, q => p.position.lerpVectors(from, door, q), () => p.removeFromParent()); })); });
    at += 0.3;
    for (const w of this.waiting.splice(0)) { const k = [0, 1, 2].find(q => !car.seats[q]); if (k === undefined) { this.waiting.push(w); continue; } car.seats[k] = w.o; w.o.rotation.y = flip ? Math.PI : 0; hop(w.o, car.o, this.seat(t, k), () => { w.o.rotation.set(0, 0, 0); if (inside) w.o.visible = false; }); }
    this.wait(at + 0.5, () => { end(); this.wait(4, () => this.people()); });
  }

  /* ---------- a crash, and back to the beginning ---------- */

  /* Trains stop where they touch, nothing breaks (the owner's wish); the button puts them back to their places, the track stays. */
  watch() {
    const T = this.trains.filter(Boolean), dots = c => { const a = c.o.rotation.y, k = c.id ? 0.42 : 0.55, p = c.o.position; return [[p.x, p.z], [p.x + k * Math.cos(a), p.z - k * Math.sin(a)], [p.x - k * Math.cos(a), p.z + k * Math.sin(a)]]; };
    const all = T.map(t => t.cars.map(dots)), touch = (a, b) => { for (const p of a) for (const q of b) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6) return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
    if (T.length > 1 && T.some(t => t.v > 0) && !T.every(t => t.crash)) for (const a of all[0]) for (const b of all[1]) { const at = touch(a, b); if (at) { this.crash(T, at); return; } }
    T.forEach((t, i) => {      // or it meets its own tail
      if (!t.v || t.crash) return;
      const L = all[i], n = L.length, me = t.dir > 0 ? 0 : n - 1;
      for (let k = 0; k < n; k++) if (Math.abs(k - me) > 2) { const at = touch(L[me], L[k]); if (at) { this.crash([t], at); return; } }
    });
  }
  crash(list, [x, z]) {
    const p = new this.T.Vector3(x, 1.2, z).project(this.g.camera), boom = this.y.boom;
    boom.hidden = true; void boom.offsetWidth; boom.hidden = false; boom.style.left = Math.max(26, Math.min(74, (p.x + 1) * 50)) + '%'; boom.style.top = Math.max(44, Math.min(96, (1 - p.y) * 50)) + '%';
    this.boomAt = new this.T.Vector3(x, 1.2, z);
    Sound.tone('sine', 150, 48, 0, 0.32, 0.5); Sound.tone('triangle', 320, 90, 0, 0.16, 0.22); [0.12, 0.2, 0.3].forEach((t, i) => Sound.tone('triangle', 620 - i * 110, 420 - i * 80, t, 0.07, 0.09));
    for (const t of list) {
      const n = t.cars.length; Object.assign(t, { crash: true, run: false, busy: false, v: 0 });
      this.tween(0.9, q => t.cars.forEach((c, i) => { const k = Math.max(0, 1 - q * 1.1) * (1 - 0.5 * i / n), w = q * 34 - i * 0.9; c.o.rotation.z = 0.05 * k * Math.sin(w); c.o.position.y = 0.02 + 0.1 * k * Math.abs(Math.sin(w * 0.7)); }), () => this.place(t));
    }
    this.follow = null; this.wait(0.45, () => this.g.on.say('Crash')); this.wait(1.6, () => { boom.hidden = true; }); this.showButtons();
  }
  reset() { this.letGo(); this.tweens.clear(); this.depot.rest(); this.sounds(false); this.y.boom.hidden = true; Sound.snap(); this.rebuild(); this.showButtons(); }
  /* Both trains new at their places: also who was just jumping sits again. */
  rebuild() { for (const w of this.waiting) w.o.removeFromParent(); this.waiting = []; for (const o of [...this.root.children]) if (o.userData.guest) o.removeFromParent(); this.people(); for (const i of [0, 1]) this.setTrain(i, false); }

  /* ---------- putting a train together ---------- */

  make(i) {
    this.letGo(); this.reset(); this.making = i; this.setPhase('make');
  }
  get room() { const d = this.now.trains[this.making]; return !d || d.cars.length < YARD_WAGONS; }
  setPhase(p) {
    const g = this.g; g.phase = p; if (p === 'build') this.settle(); this.el.root.dataset.phase = p; this.el.root.dataset.free = 1; this.el.root.dataset.yard = p; g.finger = null; this.choose(null); this.follow = null;
    for (const o of [this.y.nav, this.y.pair]) o.hidden = p !== 'build';
    this.fillShelf(); this.showPlace(); this.aim(); this.showButtons();
  }
  /* The camera: all of the train that is put together; or near the station. */
  aim() {
    const t = this.trains[this.making], h = this.spot(YARD_HOMES[this.making].c, YARD_HOMES[this.making].r);
    if (this.g.phase !== 'make') { this.goal = { x: h.x, z: h.z, d: this.near, az: 0 }; return; }
    const at = [h, ...(t ? t.cars.map(c => c.o.position) : []), this.slot()], lo = k => Math.min(...at.map(p => p[k])), hi = k => Math.max(...at.map(p => p[k]));
    this.goal = { x: (lo('x') + hi('x')) / 2, z: (lo('z') + hi('z')) / 2 - 0.2, d: this.fit(Math.max(5, (hi('x') - lo('x')) / RC + 2), Math.max(3.2, (hi('z') - lo('z')) / RC + 2)), az: 0 };
  }
  slot() {
    const t = this.trains[this.making], h = this.spot(YARD_HOMES[this.making].c, YARD_HOMES[this.making].r), set = t && TRAINS[t.kind];
    if (!t) return h;
    const s = t.s - (set.first + (t.cars.length - 1) * set.gap); if (s > 0.3) { const a = this.along(t, s); return h.set(a.x, 0, a.z); }
    const a = this.along(t, 0.01); return h.set(a.x + a.dx * s, 0, a.z + a.dz * s);
  }
  showPlace() {
    const f = this.g.frame, M = this.K.M;
    if (this.g.phase === 'make' && this.room) { f.position.copy(this.slot()).setY(0.17); M.glow.opacity = 0.62; f.scale.set(0.84, 1, 0.62); this.g.scene.add(f); }
    else { M.glow.opacity = 0.42; f.scale.set(1, 1, 1); f.removeFromParent(); }
    this.dirty = true;
  }
  remake(spec) { this.now.trains[this.making] = spec; this.setTrain(this.making); this.showPlace(); this.aim(); this.save(); }
  add(kind, id) {
    const d = this.now.trains[this.making], other = this.now.trains[1 - this.making];
    if (!this.room) return;
    this.remake(id ? { ...d, cars: [...d.cars, id] } : { kind, cars: [], alt: other?.kind === kind && !other.alt });
    const o = this.trains[this.making].cars.at(-1).o, y = o.position.y;
    this.tween(0.35, q => { o.position.y = y + 1.3 * (1 - ease(q)); }, () => Sound.snap());
    this.g.on.say(id ? TRAINS[kind].cars[id] : TRAINS[kind].name);
  }
  /* The check mark: this train is ready. */
  go() {
    const d = this.now.trains[this.making], other = this.now.trains[1 - this.making];
    if (this.g.phase !== 'make') return;
    if (d ? !d.cars.length : !other) { Sound.bump(); const p = this.el.shelf.querySelector('.part'); if (p) wave(p); return; }
    this.letGo(); this.tweens.clear(); for (const t of this.trains) if (t) this.place(t);
    this.setPhase('build'); if (d) this.whistle(this.trains[this.making]); this.save();
  }

  /* ---------- the shelf and the buttons ---------- */

  fillShelf() {
    const shelf = this.el.shelf, making = this.g.phase === 'make', d = this.now.trains[this.making], other = this.now.trains[1 - this.making], th = this.g.thumbs;
    shelf.classList.toggle('many', making && !!d);
    const list = !making ? ['s', 'c', 'b', 'w'].map(t => ({ key: t, name: PIECE_NAME[t], piece: t })) : d ? Object.entries(TRAINS[d.kind].cars).map(([id, name]) => ({ key: d.kind + id, name, kind: d.kind, id })) : Object.entries(TRAINS).map(([kind, t]) => ({ key: kind + (other?.kind === kind && !other.alt ? '*' : ''), name: t.name, kind, id: '' }));
    // the tiles stay while a finger holds one: Safari may lose a finger whose tile is taken out of the page
    if ([...shelf.children].map(o => o.dataset.key).join() !== list.map(p => p.key).join()) shelf.innerHTML = list.map(p => `<div class="part" data-key="${p.key}" data-piece="${p.piece || ''}" data-kind="${p.kind || ''}" data-id="${p.id || ''}" role="img" aria-label="${p.name}"><img src="${th[p.key]}" alt="" draggable="false"></div>`).join('');
    for (const o of shelf.children) o.classList.toggle('none', making && !this.room);
    this.el.go.classList.toggle('ready', making && !!d?.cars.length && !this.held); this.el.go.classList.toggle('none', making && !(d ? d.cars.length : other));
  }
  showButtons() {
    [...this.y.pair.children].forEach((o, i) => {
      const t = this.trains[i], d = this.now.trains[i], b = o.children[0], img = b.querySelector('img'), other = this.now.trains[1 - i], src = d ? this.g.thumbs[d.kind + (d.alt ? '*' : '')] : this.g.thumbs[other?.kind === 'steam' ? 'diesel' : 'steam'];
      if (img.src !== src) img.src = src;
      b.dataset.is = !t ? 'none' : t.crash ? 'crash' : t.run ? 'run' : 'stop'; b.setAttribute('aria-label', !t ? 'One more train' : t.run ? 'Stop' : 'Go'); o.children[1].hidden = !t;
    });
    const T = this.trains.filter(Boolean), hit = T.some(t => t.crash);
    this.y.reset.hidden = this.g.phase !== 'build' || !(hit || (T.some(t => !t.atHome) && T.every(t => !t.run))); this.y.reset.classList.toggle('call', hit);
  }
  choose(p) {
    this.sel = p || null; const turns = p && p.type !== 'b';
    for (const k of this.el.knobs) k.hidden = !turns;
    this.y.ways.hidden = p?.type !== 'w';
    if (p) { this.g.chosen.position.copy(this.spot(p.c, p.r)).setY(0.03); this.g.scene.add(this.g.chosen); } else this.g.chosen?.removeFromParent();
    this.showWays(); this.dirty = true;
  }
  /* The buttons over a switch show its rails as they really lie on the screen. */
  showWays() {
    const p = this.sel; if (p?.type !== 'w' || !this.cam) return;
    const m = this.spot(p.c, p.r), o = this.g.toScreen(m), stem = this.g.toScreen(m.clone().add(new this.T.Vector3(SIDE_C[yardStem(p)] * RC / 2, 0, SIDE_R[yardStem(p)] * RC / 2)));
    [...this.y.ways.children].forEach((b, i) => {
      const d = yardWay(p, i - 1), q = this.g.toScreen(m.clone().add(new this.T.Vector3(SIDE_C[d] * RC / 2, 0, SIDE_R[d] * RC / 2)));
      b.setAttribute('aria-pressed', (p.sel || 0) === i - 1); b.firstElementChild.style.transform = `rotate(${Math.atan2(o.y - stem.y, o.x - stem.x)}rad)`;
      b.style.order = Math.round(Math.abs(q.x - o.x) < 6 ? 0 : q.x - o.x);
    });
  }
  setWay(p, sel) {
    if (this.under(p.c, p.r)) { this.stuck(p); return; }
    p.sel = sel; this.showWay(p); this.showWays(); Sound.snap(); this.save();
  }
  /* A touch on a switch: the next way that leads on to a track; if there are not two, simply the next one. */
  nextWay(p) {
    const on = s => { const d = yardWay(p, s), q = this.pieceAt(p.c + SIDE_C[d], p.r + SIDE_R[d]); return q && yardExit(q, (d + 2) % 4) !== undefined; }, list = [-1, 0, 1].filter(on), all = list.length > 1 ? list : [-1, 0, 1], now = p.sel || 0;
    this.setWay(p, all.find(s => s > now) ?? all[0]);
  }
  stuck(p) { Sound.bump(); const x = p.o.position.x; this.tween(0.3, q => { p.o.position.x = x + 0.05 * Math.sin(q * 19) * (1 - q); }, () => { p.o.position.x = this.spot(p.c, p.r).x; }); }
  /* The buttons turn by a quarter, always, so a track can also lead away; a touch only changes between the ways that join a track (`nextTurn`). */
  turnPiece(p, way, free = false) {
    if (this.under(p.c, p.r)) { this.stuck(p); return; }
    const from = p.o.rotation.y, next = free ? (p.rot + way + 4) % 4 : nextTurn(p, way, this.around(p.c, p.r)); way = Math.sign(turnBy(p.rot, next, way)); p.rot = next; const to = -p.rot * Math.PI / 2, full = 2 * Math.PI, turn = from - way * (((from - to) * way % full + full) % full);
    Sound.pick(); if (p.spin) this.tweens.delete(p.spin);
    p.spin = this.tween(0.18, q => { p.o.rotation.y = from + (turn - from) * q; }, () => { p.o.rotation.y = to; }); this.showWays(); this.save();
  }

  /* ---------- fingers ---------- */

  shelfDown(e) {
    const tile = e.target.closest('.part'), g = this.g;
    if (e.button || !tile || this.held || this.fingers.size) return;
    e.preventDefault(); this.follow = null;
    if (g.phase === 'make') { if (this.room) this.hold({ car: { kind: tile.dataset.kind, id: tile.dataset.id }, src: tile.dataset.key }, e); return; }
    // as it lies on the shelf, so it lies on the map, also when the map was turned
    this.hold({ type: tile.dataset.piece, rot: (4 - Math.round(this.cam.az / (Math.PI / 2)) % 4) % 4, sel: 0, from: null, src: tile.dataset.piece }, e);
  }
  hold(h, e) {
    this.held = Object.assign(h, { id: e.pointerId, lift: e.pointerType === 'touch' ? 46 : 0, ...this.g.point(e), begin: this.g.point(e) });
    if (h.type) { this.model(h); h.o.visible = false; this.g.scene.add(h.o); this.choose(null); }
    this.el.drag.src = this.g.thumbs[h.src]; Sound.pick(); this.hover();
  }
  deskDown(e) {
    const g = this.g, knob = this.el.knobs.indexOf(e.target.closest('.knob'));
    if (e.button || this.held) return;
    if (knob >= 0) { if (this.sel) this.turnPiece(this.sel, knob ? 1 : -1, true); return; }
    const p = g.point(e); this.fingers.set(e.pointerId, p); this.follow = null;
    if (this.fingers.size === 1) { const v = g.toGround(p.x, p.y, 0.1), k = v && this.cellAt(v); this.press1 = { ...p, ground: g.toGround(p.x, p.y), key: k && this.pieces.has(cellKey(k.c, k.r)) ? cellKey(k.c, k.r) : null, car: this.carAt(p) }; }
    else if (this.fingers.size === 2) { this.press1 = null; const [a, b] = [...this.fingers.values()]; this.two = { d: this.cam.d, az: this.cam.az, far: Math.hypot(a.x - b.x, a.y - b.y), turn: Math.atan2(b.y - a.y, b.x - a.x), ground: g.toGround((a.x + b.x) / 2, (a.y + b.y) / 2) }; }
  }
  move(e) {
    const g = this.g;
    if (this.held) { if (e.pointerId === this.held.id) { Object.assign(this.held, g.point(e)); this.hover(); } return; }
    if (!this.fingers.has(e.pointerId)) return;
    const p = g.point(e), d = this.press1; this.fingers.set(e.pointerId, p);
    if (this.fingers.size === 2 && this.two) {
      const [a, b] = [...this.fingers.values()], w = this.two, turn = Math.atan2(b.y - a.y, b.x - a.x) - w.turn;
      this.cam.d = this.clampD(w.d * w.far / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))); this.cam.az = w.az + Math.atan2(Math.sin(turn), Math.cos(turn));
      this.drag({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w.ground); return;
    }
    if (!d) return;
    if (!d.pan && Math.hypot(p.x - d.x, p.y - d.y) < 10) return;
    if (!d.pan && g.phase === 'make' && d.car >= 0) {      // a car pulled away is gone, the engine with all its wagons
      const was = this.now.trains[this.making], i = d.car - 1; this.fingers.clear(); this.tweens.clear();
      this.remake(i < 0 ? null : { ...was, cars: was.cars.filter((_, k) => k !== i) });
      this.hold({ car: { kind: was.kind, id: i < 0 ? '' : was.cars[i] }, was, src: was.kind + (i < 0 ? (was.alt ? '*' : '') : was.cars[i]) }, e); return;
    }
    if (!d.pan && g.phase === 'build' && d.key) {
      const q = this.pieces.get(d.key);
      if (this.under(q.c, q.r)) { this.stuck(q); d.key = null; return; }
      this.lift(d.key); this.fingers.clear(); this.hold({ type: q.type, rot: q.rot, sel: q.sel, from: q, src: q.type }, e); return;
    }
    d.pan = true; this.drag(p, d.ground);
  }
  /* Moves the map so that this point of the ground is under the finger. */
  drag(p, ground) {
    const g = this.g; if (!ground) return;
    this.lookAt(this.cam); const v = g.toGround(p.x, p.y);
    if (v) { this.cam.x += Math.max(-4, Math.min(4, ground.x - v.x)); this.cam.z += Math.max(-4, Math.min(4, ground.z - v.z)); }
    this.keep(this.cam); this.goal = { ...this.cam }; this.lookAt(this.cam); this.dirty = true;
  }
  up(e) {
    const g = this.g;
    if (this.held) { if (e.pointerId !== this.held.id) return; if (e.type === 'pointerup') { Object.assign(this.held, g.point(e)); this.hover(); this.drop(); } else this.letGo(); return; }
    if (!this.fingers.delete(e.pointerId)) return;
    const d = this.press1; this.press1 = null; this.two = null;
    if (d && !d.pan && !this.fingers.size && e.type === 'pointerup') this.tap(d);
    this.fingers.clear();
  }
  hover() {
    const g = this.g, h = this.held, inside = h.x > 0 && h.x < g.w && h.y > 0 && h.y < g.h, v = inside && g.toGround(h.x, h.y - h.lift, h.car ? 0 : 0.35), a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect();
    this.el.drag.style.transform = `translate(${h.x + a.left - z.left - 60}px, ${h.y + a.top - z.top - 60 - h.lift}px)`; this.el.drag.hidden = !!v && !h.car; h.in ||= inside && h.x < g.w - 90 && h.y < g.h - 90;
    if (h.car) { const s = this.slot(); h.to = !!v && this.room && (!h.was || Math.hypot(v.x - s.x, v.z - s.z) < 2.2 || Math.abs(v.z - s.z) < 1); return; }
    h.o.visible = !!v; const k = inside && this.cellAt(g.toGround(h.x, h.y - h.lift) || { x: 999, z: 999 }); h.to = k && !this.refused(h.type, k.c, k.r) ? k : null;
    const lie = h.to && !(h.from?.c === k.c && h.from.r === k.r) ? fitTurn(h.type, h.rot, this.around(k.c, k.r), { keep: !!h.from }) : h.rot;
    if (h.to) h.to.rot = lie; if (h.type !== 'b') h.o.rotation.y = -lie * Math.PI / 2;
    if (v) { const q = this.cellAt(v); h.o.position.copy(v).setY(0.35 + (this.high.has(cellKey(q.c, q.r)) ? HILL : 0)); if (h.to) h.o.position.lerp(this.spot(k.c, k.r).setY(0.35), 0.7); }
    if (h.to) { g.frame.position.copy(this.spot(k.c, k.r)).setY(0.03); g.scene.add(g.frame); } else g.frame.removeFromParent();
    this.dirty = true;
  }
  endHold() { const h = this.held; this.held = null; h.o?.removeFromParent(); this.el.drag.hidden = true; if (h.type) this.g.frame.removeFromParent(); this.dirty = true; return h; }
  drop() {
    const g = this.g, h = this.endHold(), inside = h.x > 0 && h.x < g.w && h.y > 0 && h.y < g.h, tap = Math.hypot(h.x - h.begin.x, h.y - h.begin.y) < 12;
    if (h.car) {
      if (h.was) { if (h.to) { this.remake(h.was); Sound.snap(); } else Sound.click(); }
      else if (h.to || tap) this.add(h.car.kind, h.car.id);
      this.fillShelf(); this.showPlace(); return;
    }
    const to = h.to || (h.from && inside && !this.refused(h.type, h.from.c, h.from.r) ? h.from : null);
    if (!to) { if (inside) Sound.bump(); this.save(); return; }
    const p = this.lay({ ...h, rot: to.rot }, to.c, to.r); this.tween(0.16, q => { p.o.position.y = 0.35 * (1 - q); }, () => Sound.snap());
    this.choose(p); this.save();
  }
  letGo() {
    this.fingers.clear(); this.press1 = this.two = null;
    if (!this.held) return;
    const h = this.endHold();
    if (h.was) this.remake(h.was); else if (h.from && !this.refused(h.type, h.from.c, h.from.r)) this.lay(h, h.from.c, h.from.r);
  }
  carAt(p) { const a = this.g.aimRay(p.x, p.y), T = this.T, s = new T.Sphere(new T.Vector3(), 0.62), hit = new T.Vector3(), t = this.g.phase === 'make' ? this.trains[this.making] : null; let best = -1, near = 1e9; t?.cars.forEach((c, i) => { s.center.copy(c.o.position).setY(0.6); if (a.intersectSphere(s, hit)) { const d = hit.distanceTo(a.origin); if (d < near) { near = d; best = i; } } }); return best; }
  /* A touch: the engine whistles, a wagon says its name, a piece turns, a switch changes its way, everything else says its name. */
  tap(p) {
    const T = this.T, g = this.g, a = g.aimRay(p.x, p.y), hit = new T.Vector3(); let best = null, near = 1e9;
    for (const t of this.trains) if (t) for (const c of t.cars) if (a.intersectSphere(new T.Sphere(c.o.position.clone().setY(0.6), 0.62), hit)) { const d = hit.distanceTo(a.origin); if (d < near) { near = d; best = { t, c }; } }
    if (best) { if (!best.c.id) this.whistle(best.t); else { Sound.click(); g.on.say(TRAINS[best.t.kind].cars[best.c.id]); } return; }
    const q = p.key && this.pieces.get(p.key);
    if (q && g.phase === 'build') {
      this.choose(q);
      if (q.type === 'w') this.nextWay(q); else if (q.type === 'b') { this.tween(0.25, k => { q.o.position.y = 0.12 * Math.sin(Math.PI * k); }); Sound.click(); } else this.turnPiece(q, 1);
      return;
    }
    this.choose(null);
    const v = g.toGround(p.x, p.y, 0.4), k = v && this.cellAt(v), thing = k && this.things.find(t => t.c === k.c && t.r === k.r); if (thing) g.on.say(thing.name);
  }
  restart() {
    this.letGo();
    if (this.g.phase === 'make') { this.remake(null); return; }
    for (const key of [...this.pieces.keys()]) this.lift(key);
    this.choose(null); this.reset(); this.save();
  }

  /* ---------- the camera ---------- */

  nav(way) {
    const step = this.goal.d * 0.32, a = this.goal.az, go = (x, z) => { this.goal.x += x * Math.cos(a) + z * Math.sin(a); this.goal.z += -x * Math.sin(a) + z * Math.cos(a); };
    this.follow = null; Sound.click();
    if (way === 'whole') { if (this.goal.d < this.full * 0.9) this.goal = { x: 0, z: 0, d: this.full, az: this.goal.az }; else { const t = this.trains.find(t => t?.run) || this.trains.find(Boolean), p = t ? t.cars[0].o.position : this.spot(YARD_HOMES[0].c, YARD_HOMES[0].r); this.goal = { x: p.x, z: p.z, d: this.near, az: this.goal.az }; } }
    else if (way === 'cw' || way === 'ccw') this.goal.az = (Math.round(this.goal.az / (Math.PI / 4)) + (way === 'cw' ? 1 : -1)) * Math.PI / 4;
    else go(way === 'left' ? -step : way === 'right' ? step : 0, way === 'up' ? -step : way === 'down' ? step : 0);
    this.keep(this.goal);
  }
  clampD(d) { return Math.max(this.close, Math.min(this.full, d)); }
  keep(q) { const k = Math.max(0, 1 - q.d / this.full); q.x = Math.max(-FW * RC / 2 * k - 2, Math.min(FW * RC / 2 * k + 2, q.x)); q.z = Math.max(-FH * RC / 2 * k - 2, Math.min(FH * RC / 2 * k + 2, q.z)); }
  lookAt({ x, z, d, az }) { const c = this.g.camera, a = 0.04 * d, b = 0.6 * d; c.position.set(x + a * Math.cos(az) + b * Math.sin(az), 0.8 * d, z - a * Math.sin(az) + b * Math.cos(az)); c.lookAt(x, 0, z); c.updateMatrixWorld(); }
  /* How far the camera must be to see so many cells. */
  fit(w, h) {
    const X = w * RC / 2, Z = h * RC / 2, at = [[-X, 0, Z], [X, 0, Z], [-X, 0.6, -Z], [X, 0.6, -Z]].map(p => new this.T.Vector3(...p)); let lo = 4, hi = 130;
    for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; this.lookAt({ x: 0, z: 0, d, az: 0 }); if (at.every(p => { const q = p.clone().project(this.g.camera); return Math.abs(q.x) < 0.98 && Math.abs(q.y) < 0.96; })) hi = d; else lo = d; }
    return hi;
  }
  resize() {
    const g = this.g, w = this.el.desk.clientWidth, h = this.el.desk.clientHeight; if (!w || !h) return;
    g.w = w; g.h = h; g.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); g.renderer.setSize(w, h, false);
    g.camera.aspect = w / h; g.camera.far = 260; g.camera.updateProjectionMatrix();
    this.full = this.fit(FW + 0.6, FH + 0.8); this.near = Math.min(this.full, w > h ? this.fit(12, 7.5) : this.fit(8, 9)); this.close = this.fit(5, 3);
    if (this.goal) this.goal.d = this.clampD(this.goal.d); else this.goal = { x: 0, z: 0, d: this.near, az: 0 };
    this.again = 45;
  }

  /* ---------- every frame ---------- */

  tick(dt, now) {
    const g = this.g;
    for (const t of [...this.tweens]) { if (!this.tweens.has(t)) continue; t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at); if (t.at >= 1) { this.tweens.delete(t); t.end?.(); } this.dirty = true; }
    if (g.yard !== this) return;
    for (const t of this.trains) if (t) this.step(t, dt);
    for (const p of this.pieces.values()) this.showWay(p);
    this.watch(); this.sounds(true);
    for (const p of g.puffs) if (p.age < p.life) {
      p.age += dt; const k = p.age / p.life, at = p.o.position; at.y += dt * 0.9; at.x += dt * p.x; at.z += dt * p.z;
      p.o.scale.setScalar(Math.max(0.001, 0.1 + (p.size - 0.1) * k) * (k > 0.7 ? (1 - k) / 0.3 : 1)); p.o.visible = k < 1; this.dirty = true;
    }
    const h = this.held;
    if (h?.type && h.in) {      // a piece held at the edge moves the map on
      const E = 46, x = h.x < E ? -1 : h.x > g.w - E ? 1 : 0, y = h.y - h.lift < E - 20 ? -1 : h.y > g.h - E ? 1 : 0;
      if (x || y) { const s = this.goal.d * 0.45 * dt, a = this.goal.az; this.goal.x += s * (x * Math.cos(a) + y * Math.sin(a)); this.goal.z += s * (-x * Math.sin(a) + y * Math.cos(a)); this.keep(this.goal); this.hover(); }
    }
    if (h?.type) { this.K.M.glow.opacity = 0.6 + 0.2 * Math.sin(now / 320); this.dirty = true; }
    const f = this.trains[this.follow]; if (f) { this.goal.x = f.cars[0].o.position.x; this.goal.z = f.cars[0].o.position.z; this.keep(this.goal); }
    const k = 1 - Math.exp(-dt * 4);
    for (const q in this.goal) { const d = this.goal[q] - this.cam[q]; if (Math.abs(d) > 2e-3) { this.cam[q] += d * k; this.dirty = true; } }
    if (this.again > 0) { this.again--; this.dirty = true; }      // see `fresh` in build.js: the iPad may lose a picture drawn only once
    if (!this.dirty && now - (this.drawn || 0) < 1000) return;
    this.dirty = false; this.drawn = now;
    this.lookAt(this.cam); this.showWays();
    if (!this.y.boom.hidden && this.boomAt) { const p = this.boomAt.clone().project(g.camera); this.y.boom.style.left = Math.max(26, Math.min(74, (p.x + 1) * 50)) + '%'; this.y.boom.style.top = Math.max(44, Math.min(96, (1 - p.y) * 50)) + '%'; }
    const S = g.sun, R = Math.max(12, Math.min(34, this.cam.d * 0.62)); S.position.set(this.cam.x - 14, 30, this.cam.z + 18); S.target.position.set(this.cam.x, 0, this.cam.z);
    if (Math.abs(R - (this.wide || 0)) > 1.5) { this.wide = R; Object.assign(S.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 2, far: 90 }); S.shadow.camera.updateProjectionMatrix(); }
    g.renderer.render(g.scene, g.camera);
  }
}
