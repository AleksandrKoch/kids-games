/* The freight station of the train game (the owner's idea): a crane that turns between the train and the heap behind it, and a big tank with a hose.
   It stands in the free play (yard.js, `wide`) and on some boards of the journey (train.js). host: who moves it (`tween`, `dirty`) and has the models. */

const freightUse = id => id === 'coach' ? 'people' : id === 'tank' ? 'hose' : 'crane';

class Freight {
  /* x, z: the middle of the platform, the track runs one cell nearer. tank, crane: where the hose and the hook meet the train. heap: from the crane to the coal. */
  constructor(host, { root, still, x, z, wide, tank, crane, heap }) {
    const { T, K } = host, { M, B, rod, ball, group, merge, mesh } = K, slab = (host.kit || host.g.kit).slab, track = z + RC, put = (...list) => still.add(...list);
    Object.assign(this, { host, root, places: { hose: tank, crane } });
    put(B(wide, 0.2, 1.35, M.stone, x, 0.1, z - 0.02), B(wide, 0.03, 0.08, M.yellow, x, 0.205, z + 0.61));
    // the tank
    const tx = tank;
    put(rod(0.5, 0.5, 0.95, M.white, tx, 0.67, z - 0.2), rod(0.52, 0.52, 0.05, M.blue, tx, 1.16, z - 0.2), rod(0.51, 0.51, 0.09, M.blue, tx, 0.36, z - 0.2), B(0.16, 0.8, 0.03, M.dark, tx - 0.22, 0.68, z + 0.26));
    this.gauge = mesh(new T.BoxGeometry(0.1, 0.72, 0.03).translate(0, 0.36, 0), M.orange, tx - 0.22, 0.32, z + 0.275); this.gauge.scale.y = 0.7; this.root.add(this.gauge);
    put(rod(0.05, 0.06, 1.6, M.dark, tx + 0.35, 1, z + 0.45));
    const reach = track - (z + 0.45), arm = this.arm = group(merge(group(rod(0.045, 0.045, Math.hypot(reach, 0.35), M.blue, 0, 0, Math.hypot(reach, 0.35) / 2, 'z'), ball(0.08, M.dark, 0, 0, 0)))), hose = this.hose = group(mesh(new T.CylinderGeometry(0.04, 0.04, 1, 12).translate(0, -0.5, 0), M.dark), rod(0.075, 0.06, 0.08, M.yellow, 0, -1, 0));
    arm.position.set(tx + 0.35, 1.8, z + 0.45); hose.position.set(0, 0, Math.hypot(reach, 0.35)); arm.rotation.y = -Math.atan2(0.35, reach); arm.add(hose); this.root.add(arm); this.pump(0);
    // the crane
    const cx = crane, cz = track - 1.45;
    put(B(0.42, 0.12, 0.42, M.dark, cx, 0.26, cz), rod(0.09, 0.11, 2, M.yellow, cx, 1.2, cz));
    const jib = this.jib = group(merge(group(B(0.13, 0.13, 1.95, M.yellow, 0, 0, 0.5), B(0.3, 0.26, 0.3, M.dark, 0, 0, -0.45), B(0.3, 0.32, 0.3, M.yellow, 0.14, -0.2, 0.1), B(0.31, 0.16, 0.2, M.glass, 0.14, -0.16, 0.17))));
    jib.position.set(cx, 2.35, cz); this.root.add(jib);
    this.cable = mesh(new T.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, -0.5, 0), M.dark, 0, 0, 1.45); this.tip = group(); this.tip.position.z = 1.45; jib.add(this.cable, this.tip);
    const jaw = k => { const o = mesh(slab([[0, 0], [0.24, 0], [0.24, -0.1], [0.02, -0.26], [0, -0.26]], -0.17, 0.17, 0.01), M.dark); if (k < 0) o.rotation.y = Math.PI; return o; };
    this.grab = group(jaw(1), jaw(-1), rod(0.05, 0.05, 0.1, M.yellow, 0, 0.03, 0)); this.hook = group(B(0.1, 0.1, 0.1, M.yellow, 0, 0, 0), rod(0.02, 0.02, 0.12, M.dark, 0, -0.08, 0));
    this.fill = {}; for (const [k, m] of [['coal', M.coal], ['apples', M.red], ['grain', M.hay]]) { const f = this.fill[k] = merge(group(...[[-0.12, 0], [0, 0.08], [0.12, 0], [0, -0.09], [-0.06, 0.06], [0.07, -0.05]].map(([a, b]) => ball(0.09, m, a, 0, b)))); this.tip.add(f); }
    this.crate = merge(group(B(0.32, 0.3, 0.3, M.wood, 0, -0.27, 0, 0.01), B(0.34, 0.04, 0.32, M.brown, 0, -0.18, 0, 0), B(0.34, 0.04, 0.32, M.brown, 0, -0.36, 0, 0)));
    this.tip.add(this.grab, this.hook, this.crate); this.empty(); this.swing(1, 0.1);
    // what lies there
    for (let i = 0; i < 20; i++) { const d = 0.09 * Math.sqrt(i); put(ball(0.13 + i % 3 * 0.02, M.coal, cx + heap + d * Math.sin(i * 2.4), 0.43 - d * 0.5, cz + d * Math.cos(i * 2.4))); }
    if (wide > 4) put(B(0.34, 0.3, 0.32, M.wood, cx - 0.55, 0.35, z - 0.42), B(0.3, 0.28, 0.3, M.wood, cx - 0.53, 0.64, z - 0.42), B(0.34, 0.3, 0.32, M.brown, cx - 0.95, 0.35, z - 0.36));
    else put(B(0.32, 0.3, 0.3, M.wood, cx + 0.42, 0.35, z - 0.44));
  }
  empty() { this.grab.visible = false; this.hook.visible = true; this.crate.visible = false; for (const f of Object.values(this.fill)) f.visible = false; if (this.item) { this.item.removeFromParent(); this.item = null; } }
  /* turn: 0 over the train, 1 over the heap; drop: 0 up, 1 down. */
  swing(turn, drop) { this.jib.rotation.y = Math.PI / 2 * turn; const y = 0.5 + drop * (turn > 0.5 ? 1.3 : 0.68); this.cable.scale.y = y; this.tip.position.y = -y; this.host.dirty = true; }
  pump(k) { this.arm.rotation.x = -0.25 * (1 - k); const l = 0.32 + 0.42 * k; this.hose.scale.y = l; this.hose.rotation.x = -this.arm.rotation.x; this.host.dirty = true; }
  rest() { this.empty(); this.swing(1, 0.1); this.pump(0); Freight.hush(); }
  static hush() { for (const id of ['freight-crane', 'freight-hose']) FlatSound.stop(id); }
  /* The car stands at its place: the hose pumps, or the crane loads. What is full becomes empty, what is empty full. car: { id, use, full, o } */
  serve(car, on) {
    const full = car.full, sound = car.use === 'hose' ? 'freight-hose' : 'freight-crane'; car.full = !full;
    FlatSound.start(sound, car.use === 'hose' ? 'water' : 'hum');
    const done = () => { FlatSound.stop(sound); on(); };
    if (car.use === 'hose') {
      const from = this.gauge.scale.y, to = full ? 1 : 0.35;
      this.host.tween(2.8, q => { this.pump(ease(Math.max(0, Math.min(1, q * 5, (1 - q) * 5)))); this.gauge.scale.y = from + (to - from) * ease(Math.max(0, Math.min(1, (q - 0.2) / 0.6))); }, done);
      return;
    }
    if (car.id === 'sheep') {      // the sheep jump by themselves
      const l = car.o.userData.load, side = this.jib.position.z - car.o.position.z, turn = -car.o.rotation.y, x = Math.sin(turn) * side, z = Math.cos(turn) * side;
      l.visible = true; this.host.tween(1.3, q => { const k = full ? ease(q) : 1 - ease(q); l.position.set(-x * k, 1.1 * Math.sin(Math.PI * k) - 0.45 * k, z * k); l.scale.setScalar(1 - 0.0001); }, () => { l.position.set(0, 0, 0); l.visible = !full; done(); });
      return;
    }
    const load = car.o.userData.load, bulk = { coal: 'coal', hopper: 'coal', apples: 'apples', grain: 'grain' }[car.id];
    this.empty();
    const hold = yes => {
      if (bulk) this.fill[bulk].visible = yes;
      else if (car.id === 'boxcar') this.crate.visible = yes;
      else if (yes && load) { const o = this.item = load.clone(); o.visible = true; o.position.set(0, car.id === 'logs' ? -1.25 : -1.02, 0); o.rotation.y = 0; this.tip.add(o); }
      else if (this.item) { this.item.removeFromParent(); this.item = null; }
      if (yes) Sound.pick(); else Sound.click();
    };
    if (bulk) { this.grab.visible = true; this.hook.visible = false; }
    const a = full ? 0 : 1, b = 1 - a, moves = [[0.45, q => this.swing(1 + (a - 1) * ease(q), 0.1)], [0.4, q => this.swing(a, 0.1 + 0.9 * ease(q)), () => { hold(true); if (load && full) load.visible = false; }], [0.35, q => this.swing(a, 1 - 0.9 * ease(q))], [0.6, q => this.swing(a + (b - a) * ease(q), 0.1)], [0.4, q => this.swing(b, 0.1 + 0.9 * ease(q)), () => { hold(false); if (load && !full) load.visible = true; }], [0.3, q => this.swing(b, 1 - 0.9 * ease(q))], [0.35, q => this.swing(b + (1 - b) * ease(q), 0.1)]];
    const go = () => { const m = moves.shift(); if (!m) { this.empty(); done(); return; } this.host.tween(m[0], m[1], () => { m[2]?.(); go(); }); };
    go();
  }
}
