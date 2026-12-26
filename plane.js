/* The airplane of the building game: PLANE_PARTS, its body and parts, the airport with the sky, and the flight.
   car.js puts it together. The same space: +x front, +y up, +z the right side, wheels on y = 0.
   The hull is drawn flat, as [along the plane, along the skin around it], and sculptPlane() rolls it up:
   0 is the middle of the right side, HALF the middle of the left side over the roof, -HALF the same under the belly. */

const HULL = 0.8, HULL_Y = 1.6, HALF = Math.PI * HULL;
/* Middle and radius of the hull at x: round at the nose, thin and a little higher at the tail. */
const hullAt = x => {
  if (x > 2.2) { const u = Math.min(1, (x - 2.2) / 1.45); return [HULL_Y - 0.1 * u * u, HULL * Math.sqrt(1 - u * u)]; }
  if (x < -1.2) { const v = ((-1.2 - x) / 2.5) ** 1.6; return [HULL_Y + 0.42 * v, HULL - 0.62 * v]; }
  return [HULL_Y, HULL];
};
function sculptPlane([x, s, out]) {
  const [y, r] = hullAt(x), a = s / HULL;
  return [x, y + (r + out) * Math.sin(a), (r + out) * Math.cos(a)];
}

const PLANE_DOOR = [1.3, 1.86, -0.42, 0.5];                              // from, to, bottom, top (along the skin)
const PLANE_WINDOWS = [0.95, 0.5, 0.05, -0.4, -0.85, -1.27];
const PLANE_ENGINE = [0.5, 0.66, 1.75], PLANE_NAV = [-0.33, 1.31, 3.72], PLANE_LAMP = [0.86, 1.03, 1.1];
const PLANE_LEGS = [[2.35, 0.2, 0], [-0.4, 0.26, 0.6], [-0.4, 0.26, -0.6]];      // the axles

/* Every place has its own camera target, the 4th number of `view`: the plane is big and some parts are small.
   whole: one move puts all of them on (the seats, the row of windows). */
const PLANE_PARTS = [
  { id: 'steer', name: 'Steering wheel', needs: [], thumb: [155, 25], slots: [{ view: [150, 46, 7, [2.3, 1.9, 0]], n: [-0.6, 0.8, 0] }] },
  { id: 'pilot', name: 'Pilot seat', needs: ['steer'], thumb: [45, 25], slots: [0, 1].map(() => ({ view: [50, 42, 7.5, [2, 1.9, 0]], n: [0, 1, 0] })) },
  { id: 'seats', name: 'Seats', whole: true, needs: [], thumb: [45, 25], slots: [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ view: [55, 42, 9.5, [0, 1.9, 0]], n: [0, 1, 0] })) },
  { id: 'roof', name: 'Roof', needs: ['steer', 'pilot', 'seats'], thumb: [50, 22], slots: [{ view: [52, 24, 12, [0.6, 2, 0]], n: [0, 1, 0] }] },
  { id: 'nose', name: 'Nose', needs: [], thumb: [40, 15], slots: [{ view: [35, 14, 8.5, [2.6, 1.9, 0]], n: [1, 0, 0] }] },
  { id: 'glassF', name: 'Front window', needs: ['roof'], thumb: [30, 25], slots: [{ view: [28, 26, 7.5, [2.4, 2.2, 0]], n: [0.75, 0.65, 0] }] },
  { id: 'port', name: 'Windows', whole: true, needs: ['roof'], thumb: [80, 8], slots: [1, -1].flatMap(s => PLANE_WINDOWS.map(x => ({ view: [s * 78, 14, 8, [x * 0.5, 2.2, 0]], n: [0, 0.3, s] }))) },
  { id: 'door', name: 'Door', needs: ['roof'], thumb: [65, 12], slots: [1, -1].map(s => ({ view: [s * 66, 14, 8, [1.5, 2, 0]], n: [0, 0, s] })) },
  { id: 'wing', name: 'Wing', needs: [], thumb: [62, 38], slots: [1, -1].map(s => ({ view: [s * 52, 30, 13.5, [0, 1.6, s * 1.6]], n: [0, 0, s] })) },
  { id: 'engine', name: 'Engine', needs: ['wing'], thumb: [35, 12], slots: [1, -1].map(s => ({ view: [s * 42, 8, 8.5, [0.4, 1.2, s * 1.6]], n: [0.45, -0.3, s * 0.85] })) },
  { id: 'lamp', name: 'Headlight', needs: ['wing'], thumb: [35, 12], slots: [1, -1].map(s => ({ view: [s * 26, 16, 7, [0.8, 1.5, s * 1.1]], n: [1, 0, 0] })) },
  { id: 'nav', name: 'Wing light', needs: ['wing'], thumb: [40, 20], slots: [1, -1].map(s => ({ view: [s * 40, 18, 7, [-0.3, 1.8, s * 3.4]], n: [0.8, 0.2, s * 0.5] })) },
  { id: 'tail', name: 'Tail', needs: [], thumb: [75, 10], slots: [{ view: [118, 18, 10.5, [-2.4, 2.9, 0]], n: [0, 1, 0] }] },
  { id: 'fins', name: 'Tail wing', needs: [], thumb: [110, 35], slots: [1, -1].map(s => ({ view: [s * 118, 24, 9, [-2.6, 2.4, 0]], n: [0, 0, s] })) },
  { id: 'wheel', name: 'Wheel', needs: [], thumb: [55, 10], slots: [{ view: [48, 6, 9, [1.4, 1, 0]], n: [0, -1, 0] }, { view: [66, 6, 9, [0.2, 1, 0.3]], n: [0, -1, 0] }, { view: [-66, 6, 9, [0.2, 1, -0.3]], n: [0, -1, 0] }] },
];

BUILD_MODELS.plane = {
  title: 'Build an airplane', parts: PLANE_PARTS, zoom: 1, eye: 1.5, pad: 0, beam: [-1.05, 0.36, 1.1], fly: true, base: '#e8eef5', steep: 66,
  // night: turned to the front, so both lights on the wings are seen
  views: { rest: [46, 20, 15.5], paint: [48, 15, 15], drive: [76, 9, 14.5], night: [46, 25, 15], out: [128, 14, 16] },
  horn: { notes: [262, 330], type: 'triangle', gain: 0.16, tone: 1500 }, motor: 1,
};

/* t: the tools and shared parts of car.js. */
function planeModel(T, { slab, smooth, mesh, group, std, refine }, { mat, rod, block, slant, sculpt, seat, build }) {
  const old = { steer: build.steer };
  Object.assign(mat, {
    wing: new T.MeshPhysicalMaterial({ color: '#f7f9fc', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.1 }), wall: std('#dfe8ef', 0.8), floor: std('#5c7896', 0.9), cloth: std('#3f7fd0', 0.75),
    port: std('#a5dcfa', 0.06, 0.1, { transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide, emissive: '#ffcf6a', emissiveIntensity: 0 }),
    green: std('#1fbf55', 0.2, 0, { emissive: '#16ff5a', emissiveIntensity: 0.25 }), redLamp: std('#e8261f', 0.2, 0, { emissive: '#ff1a10', emissiveIntensity: 0.25 }),
  });
  /* A piece of the skin, cut out flat and rolled up. The light is worked out while it is flat and turned with it:
     thin triangles, rolled up, would show as dark specks. */
  const bent = (pts, t0, t1, m, bevel, holes) => {
    const g = smooth(refine(slab(pts, t0, t1, bevel, holes), 0.17)), p = g.attributes.position, q = g.attributes.normal, n = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), s = p.getY(i), t = p.getZ(i), a = s / HULL, S = Math.sin(a), C = Math.cos(a), [y0, r0] = hullAt(x - 0.01), [y1, r1] = hullAt(x + 0.01), slope = (r1 - r0 + (y1 - y0) * S) / 0.02;
      const k = q.getX(i) || q.getY(i) ? 0 : t > (t0 + t1) / 2 ? 1 : -1, u = k || q.getZ(i), f = Math.hypot(1, slope), v = q.getY(i);
      n.set(q.getX(i) - u * slope / f, v * C + u * S / f, -v * S + u * C / f).normalize();
      q.setXYZ(i, n.x, n.y, n.z);
      p.setXYZ(i, ...sculptPlane([x, s, t]));
    }
    return mesh(g, m);
  };
  /* The same piece of skin on the right (0) or on the left (1). */
  const side = (i, pts) => i ? pts.map(([x, s, r]) => [x, HALF - s, r]).reverse() : pts;
  const ring = (pts, r, m, out = 0) => {
    const list = pts.flatMap((a, k) => { const b = pts[(k + 1) % pts.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); return Array.from({ length: n }, (_, t) => new T.Vector3(...sculpt([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n, out]))); });
    return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(list, true, 'catmullrom', 0.3), list.length * 2, r, 7, true), m);
  };
  const oval = (x, s, w, h) => Array.from({ length: 16 }, (_, k) => { const a = k * Math.PI / 8, p = v => Math.sign(v) * Math.abs(v) ** 0.7; return [x + w * p(Math.cos(a)), s + h * p(Math.sin(a))]; });
  const closed = tris => {      // faces turned outward, whichever way the points went
    let v = 0;
    for (let i = 0; i < tris.length; i += 9) { const [a, b, c, d, e, f, g, h, k] = tris.slice(i, i + 9); v += a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g); }
    if (v < 0) for (let i = 0; i < tris.length; i += 9) for (let k = 0; k < 3; k++) [tris[i + k], tris[i + 3 + k]] = [tris[i + 3 + k], tris[i + k]];
    return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(tris, 3));
  };
  /* A wing through sections [x of its front edge, length, thickness, y, z, how far it is tilted up]. */
  const foil = (list, m, s = 1) => {
    const N = 22, tris = [], at = ([x, c, t, y, z, a = 0]) => Array.from({ length: N }, (_, k) => {
      const u = (1 - Math.cos(2 * Math.PI * k / N)) / 2, h = Math.sign(N / 2 - k) * (k % (N / 2) ? 1 : 0) * t / 2 * Math.max(0.05, 2.97 * Math.sqrt(u) - 1.26 * u - 3.52 * u * u + 2.84 * u ** 3 - u ** 4);
      return [x - c * u, y + h * Math.cos(a), (z - h * Math.sin(a)) * s];
    });
    const rings = list.map(at), mid = r => r.reduce((a, p) => a.map((v, i) => v + p[i] / N), [0, 0, 0]);
    for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < N; k++) { const a = rings[j], b = rings[j + 1], q = (k + 1) % N; tris.push(...a[k], ...b[k], ...b[q], ...a[k], ...b[q], ...a[q]); }
    const first = rings[0], last = rings[rings.length - 1], c = mid(first), d = mid(last);
    for (let k = 0; k < N; k++) { const q = (k + 1) % N; tris.push(...c, ...first[k], ...first[q], ...d, ...last[q], ...last[k]); }
    return mesh(smooth(closed(tris), 0.9), m);
  };
  /* A closed piece of the hull from x0 to x1: the nose, the very end of the tail. */
  const cap = (x0, x1, m, out = 0) => {
    const tris = [], X = Array.from({ length: 13 }, (_, i) => x0 + (x1 - x0) * Math.sin(i / 12 * Math.PI / 2)), N = 44, p = (x, k) => sculpt([x, k * 2 * HALF / N, out]);
    for (let i = 0; i < 12; i++) for (let k = 0; k < N; k++) { const a = p(X[i], k), b = p(X[i + 1], k), c = p(X[i + 1], k + 1), d = p(X[i], k + 1); tris.push(...a, ...b, ...c, ...a, ...c, ...d); }
    for (const [x, turn] of [[x0, 1], [x1, 0]]) { const [y, r] = hullAt(x); if (r > 0.01) for (let k = 0; k < N; k++) tris.push(x, y, 0, ...p(x, k + turn), ...p(x, k + 1 - turn)); }
    return mesh(smooth(closed(tris)), m);
  };
  const [D0, D1, DB, DT] = PLANE_DOOR, BACK = -1.5, FRONT = 3.1, SKIN = 0.05, E = PLANE_ENGINE;
  const WIND = [[2.4, 0.42, 0.07], [2.92, 0.5, 0.07], [2.92, HALF - 0.5, 0.07], [2.4, HALF - 0.42, 0.07]];

  const body = () => {
    const g = new T.Group();
    // the lower half, with the doorways cut in, and the whole tail behind the cabin
    g.add(bent([[BACK, -HALF], [D0, -HALF], [D0, -HALF - DB, 0.1], [D1, -HALF - DB, 0.1], [D1, -HALF], [FRONT, -HALF], [FRONT, 0], [D1, 0], [D1, DB, 0.1], [D0, DB, 0.1], [D0, 0], [BACK, 0]], -SKIN, 0, mat.paint, 0.006));
    g.add(bent([[-3.6, -HALF], [BACK, -HALF], [BACK, 0], [-3.6, 0]], -SKIN, 0, mat.paint, 0.003), bent([[-3.6, 0], [BACK - 0.004, 0], [BACK - 0.004, HALF], [-3.6, HALF]], -SKIN, 0, mat.paint, 0.003));
    g.add(cap(-3.6, -3.72, mat.dark, -0.012), rod('x', 0.08, 0.1, mat.steel, -3.75, hullAt(-3.7)[0], 0));
    // walls at both ends of the cabin, the floor, and what the nose goes on
    g.add(rod('x', 0.74, 0.03, mat.wall, BACK - 0.02, HULL_Y, 0), rod('x', 0.55, 0.05, mat.dark, FRONT - 0.03, hullAt(FRONT)[0], 0), rod('x', 0.12, 0.08, mat.yellow, FRONT + 0.03, hullAt(FRONT)[0], 0));
    g.add(block(3.85, 0.04, 1.22, mat.floor, 0.43, 1.18, 0, 0.01), block(0.65, 0.04, 0.96, mat.floor, 2.68, 1.18, 0, 0.01));
    for (const s of [1, -1]) for (const o of [-0.11, 0.11]) g.add(block(2.5, 0.03, 0.04, mat.steel, -0.15, 1.21, s * 0.36 + o, 0.005), block(0.5, 0.03, 0.04, mat.steel, 2.1, 1.21, s * 0.31 + o, 0.005));
    // the dashboard with its screens and a stub for the steering wheel
    g.add(mesh(slab([[2.98, 1.2], [2.72, 1.2, 0.03], [2.66, 1.5, 0.04], [2.76, 1.66, 0.04], [2.98, 1.68]], -0.47, 0.47, 0.02), mat.dark), slant(rod('x', 0.04, 0.14, mat.yellow, 2.63, 1.55, -0.31), -0.45));
    for (const z of [-0.1, 0.12, 0.32]) g.add(slant(block(0.012, 0.11, 0.16, mat.screen, 2.7, 1.585, z, 0.01), -0.55));
    // under the cabin: the box between the wings, with pegs for them and dark bays for the wheels
    g.add(block(2.5, 0.36, 1.44, mat.paint, -0.05, 0.96, 0, 0.1), block(0.62, 0.02, 1.0, mat.dark, -0.4, 0.779, 0, 0.005), bent([[1.5, -HALF / 2 - 0.13, 0.04], [2.5, -HALF / 2 - 0.13, 0.04], [2.5, -HALF / 2 + 0.13, 0.04], [1.5, -HALF / 2 + 0.13, 0.04]], -0.01, 0.008, mat.dark, 0.003));
    for (const s of [1, -1]) {
      for (const x of [0.5, -0.15]) g.add(rod('z', 0.05, 0.12, mat.yellow, x, 1, s * 0.74));
      g.add(block(0.86, 0.1, 0.2, mat.paint, -3.02, 1.95, s * 0.43, 0.03), rod('z', 0.03, 0.08, mat.yellow, -2.9, 1.95, s * 0.545));
    }
    for (const [x, , z] of PLANE_LEGS) g.add(rod('y', 0.05, 0.1, mat.yellow, x, 0.77, z));
    // the ridge the tail stands on
    g.add(block(1.38, 0.24, 0.17, mat.paint, -2.8, 2.25, 0, 0.05), rod('y', 0.035, 0.08, mat.yellow, -2.6, 2.39, 0), rod('y', 0.035, 0.08, mat.yellow, -3.1, 2.39, 0));
    return g;
  };

  const small = (o, k, x, y, z) => { const g = group(o); g.scale.setScalar(k); g.position.set(x, y, z); return group(g); };
  const tire = (R, w, x, y, z) => {
    const turn = pts => mesh(new T.LatheGeometry(pts.map(([r, h]) => new T.Vector2(r * R, h * w)), 36).rotateX(Math.PI / 2), mat.rubber, x, y, z), g = group(turn([[0.55, -0.5], [0.86, -0.5], [0.97, -0.36], [1, -0.15], [1, 0.15], [0.97, 0.36], [0.86, 0.5], [0.55, 0.5]]));
    g.add(rod('z', R * 0.57, w * 0.8, mat.chrome, x, y, z));
    for (let k = 0; k < 5; k++) for (const s of [1, -1]) g.add(rod('z', R * 0.09, 0.012, mat.dark, x + R * 0.34 * Math.cos(k * 1.257), y + R * 0.34 * Math.sin(k * 1.257), z + s * w * 0.41));
    return g;
  };
  const parts = {
    steer: () => small(old.steer(), 0.72, 2.56 - 0.32 * 0.72, 1.6 - 0.92 * 0.72, -0.31 + 0.4 * 0.72),
    pilot: i => small(seat(0.46, 0, 0), 0.78, 2.1, 0.922, i ? -0.31 : 0.31),
    seats(i) {
      const was = mat.seat; mat.seat = mat.cloth;
      const g = small(seat(0.46, 0, 0), 0.78, 0.82 - (i >> 1) * 0.6, 0.922, i % 2 ? -0.36 : 0.36);
      mat.seat = was;
      return g;
    },
    roof: () => group(bent([[BACK, 0], [D0, 0], [D0, DT, 0.1], [D1, DT, 0.1], [D1, 0], [FRONT, 0], [FRONT, HALF], [D1, HALF], [D1, HALF - DT, 0.1], [D0, HALF - DT, 0.1], [D0, HALF], [BACK, HALF]], -SKIN, 0, mat.paint, 0.006,
      [WIND, ...PLANE_WINDOWS.flatMap(x => [oval(x, 0.29, 0.1, 0.135), oval(x, HALF - 0.29, 0.1, 0.135)])])),
    nose: () => group(cap(FRONT + 0.005, 3.65, mat.wing), rod('x', 0.025, 0.12, mat.steel, 3.68, 1.5, 0)),
    glassF() {
      const pts = [[2.415, 0.45], [2.905, 0.53], [2.905, HALF - 0.53], [2.415, HALF - 0.45]], g = group(bent(pts, -0.03, -0.018, mat.glass, 0.002), ring(pts, 0.022, mat.rubber, -0.016));
      for (const s of [HALF / 2, HALF / 2 - 0.42, HALF / 2 + 0.42]) g.add(bent([[2.41, s - 0.02], [2.91, s - 0.02], [2.91, s + 0.02], [2.41, s + 0.02]], -0.035, 0.004, mat.rubber, 0.004));
      return g;
    },
    port(i) {
      const x = PLANE_WINDOWS[i % 6], s = i < 6 ? 0.29 : HALF - 0.29, pts = oval(x, s, 0.088, 0.122);
      return group(bent(pts, -0.03, -0.02, mat.port, 0.002), ring(pts, 0.018, mat.wing, -0.008));
    },
    door(i) {
      const a = D0 + 0.012, b = D1 - 0.012, m = (D0 + D1) / 2, hole = oval(m, 0.27, 0.1, 0.12), glass = side(i, oval(m, 0.27, 0.088, 0.108)), H = sculpt([m - 0.14, i ? HALF + 0.05 : -0.05, 0.014]);
      return group(bent(side(i, [[a, DB + 0.012, 0.09], [b, DB + 0.012, 0.09], [b, DT - 0.012, 0.09], [a, DT - 0.012, 0.09]]), -SKIN, 0.006, mat.paint, 0.008, [side(i, hole)]),
        bent(glass, -0.03, -0.02, mat.port, 0.002), ring(glass, 0.018, mat.wing, -0.006), block(0.16, 0.045, 0.03, mat.chrome, ...H, 0.01));
    },
    wing(i) {
      const s = i ? -1 : 1;
      return group(foil([[1, 1.75, 0.2, 1, 0.735], [0.325, 1.2, 0.14, 1.14, 2.2], [-0.35, 0.68, 0.085, 1.29, 3.68]], mat.wing, s),
        foil([[-0.35, 0.68, 0.085, 1.29, 3.68, 0.1], [-0.41, 0.63, 0.075, 1.32, 3.8, 0.45], [-0.5, 0.55, 0.065, 1.42, 3.9, 1.05], [-0.78, 0.34, 0.04, 1.85, 4, 1.3]], mat.paint, s));
    },
    engine(i) {
      const z = E[2] * (i ? -1 : 1), lathe = (pts, m) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 44).rotateZ(-Math.PI / 2), m, E[0], E[1], z);
      return group(lathe([[0.2, -0.5], [0.23, -0.52], [0.3, -0.3], [0.335, 0], [0.34, 0.25], [0.325, 0.42]], mat.paint), lathe([[0.326, 0.41], [0.315, 0.47], [0.295, 0.49], [0.272, 0.46], [0.265, 0.4], [0.262, 0.06]], mat.chrome),
        lathe([[0.001, -0.72], [0.06, -0.66], [0.13, -0.48], [0.13, -0.3]], mat.steel), rod('x', 0.262, 0.03, mat.dark, E[0] + 0.08, E[1], z), rod('x', 0.2, 0.02, mat.dark, E[0] - 0.42, E[1], z),
        mesh(slab([[E[0] - 0.55, 1.05], [E[0] - 0.4, 0.9, 0.05], [E[0] + 0.3, 0.95, 0.05], [E[0] + 0.05, 1.05, 0.03]], z - 0.035, z + 0.035, 0.01), mat.wing));
    },
    engineInner(i) {      // the fan: it turns by itself
      const z = E[2] * (i ? -1 : 1), x = E[0] + 0.22, g = group(mesh(new T.SphereGeometry(0.085, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(1.4, 1, 1), mat.dark, x, E[1], z), block(0.02, 0.05, 0.022, mat.white, x + 0.075, E[1] + 0.05, z, 0.004));
      for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7, o = block(0.012, 0.185, 0.07, mat.steel, 0, 0.155, 0, 0.003), arm = group(o); o.rotation.y = 0.6; arm.rotation.x = a; arm.position.set(x, E[1], z); g.add(arm); }
      return g;
    },
    lamp(i) {
      const [x, y, z] = PLANE_LAMP, lens = mesh(new T.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(0.6, 1, 1), mat.lens, x + 0.1, y, i ? -z : z);
      return group(rod('x', 0.1, 0.18, mat.chrome, x + 0.02, y, i ? -z : z, 0.125), lens);
    },
    nav(i) {
      const [x, y, z] = PLANE_NAV, s = i ? -1 : 1;
      return group(rod('x', 0.07, 0.1, mat.dark, x, y, s * z), mesh(new T.SphereGeometry(0.085, 24, 16).scale(1.25, 1, 1), i ? mat.redLamp : mat.green, x + 0.1, y, s * z));
    },
    tail: () => group(foil([[-2.2, 1.3, 0.13, 2.365, 0, -Math.PI / 2], [-2.72, 0.95, 0.1, 3.1, 0, -Math.PI / 2], [-3.12, 0.66, 0.07, 3.72, 0, -Math.PI / 2], [-3.2, 0.55, 0.03, 3.77, 0, -Math.PI / 2]], mat.paint),
      foil([[-2.735, 0.935, 0.108, 3.12, 0, -Math.PI / 2], [-2.94, 0.8, 0.094, 3.44, 0, -Math.PI / 2]], mat.wing)),
    fins: i => foil([[-2.62, 0.8, 0.085, 1.95, 0.535], [-3.1, 0.48, 0.05, 2.04, 1.62], [-3.17, 0.38, 0.02, 2.045, 1.68]], mat.wing, i ? -1 : 1),
    wheel(i) {
      const [x, y, z] = PLANE_LEGS[i], w = i ? 0.21 : 0.17;
      return group(rod('y', 0.075, 0.07, mat.steel, x, 0.76, z), rod('y', 0.045, 0.76 - y, mat.chrome, x, (0.76 + y) / 2, z), rod('y', 0.062, 0.2, mat.steel, x, 0.65, z), rod('z', 0.035, w + 0.12, mat.steel, x, y, z),
        slant(block(0.03, 0.4, 0.04, mat.steel, x - 0.1, 0.55, z, 0.01), 0.42));
    },
    wheelInner(i) { const [x, y, z] = PLANE_LEGS[i], o = i ? 0.115 : 0.09, w = i ? 0.13 : 0.1; return group(tire(y, w, x, y, z + o), tire(y, w, x, y, z - o)); },
  };

  // the glow around the two lights, and their light on the wings; only in the dark
  const halo = [1, -1].map(s => {
    const c = s > 0 ? '#28ff6a' : '#ff3324', g = group(), [x, y, z] = PLANE_NAV;
    for (const [r, o] of [[0.2, 0.4], [0.36, 0.16]]) { const m = mesh(new T.SphereGeometry(r, 20, 14), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.castShadow = m.receiveShadow = false; m.raycast = () => {}; g.add(m); }
    const l = new T.PointLight(c, 0, 5, 1.6); l.position.set(0.25, 0.35, -s * 0.25);
    g.add(l); g.position.set(x + 0.1, y, s * z); g.visible = false;
    return { g, l, mat: s > 0 ? mat.green : mat.redLamp };
  });
  let dark = 0;
  /* Green and red take turns, about a second each; by day both only shine a little. */
  const blink = sec => halo.forEach((h, i) => {
    const t = (sec / 0.9 + i) % 2, on = dark * (t < 1 ? Math.min(1, t * 7, (1 - t) * 5) : 0);
    h.g.visible = on > 0.02; h.g.scale.setScalar(0.6 + 0.4 * on); h.l.intensity = 5 * on; h.mat.emissiveIntensity = 0.25 + 2.4 * on;
  });

  return {
    parts: PLANE_PARTS, body, build: parts, radius: PLANE_LEGS[1][1], wheels: PLANE_LEGS, extra: halo.map(h => h.g),
    hinge: { door: s => [D1 - 0.02, HULL_Y, 0.76 * s], wheel: (_, i) => [PLANE_LEGS[i][0], 1, PLANE_LEGS[i][2]] },
    inner: { engine: i => [E[0] + 0.22, E[1], E[2] * (i ? -1 : 1)], wheel: i => PLANE_LEGS[i] },
    night(k) { dark = k; mat.port.emissiveIntensity = 0.9 * k; mat.port.opacity = 0.5 + 0.35 * k; blink(0); },
    blink,
    roll(slots, way) { for (const s of slots) if (s.part.id === 'wheel') s.inner.rotation.z = -way / PLANE_LEGS[s.index][1]; },
    spin(slots, a) { for (const s of slots) if (s.part.id === 'engine') s.inner.rotation.x = a; },
    /* The wheels: 1 is down, 0 is folded into the belly, the front one backward, the others to the middle. */
    gear(slots, k) {
      for (const s of slots) if (s.part.id === 'wheel') {
        const a = (1 - k) * Math.PI / 2;
        s.pivot.rotation.set(s.index ? (s.index === 1 ? a : -a) : 0, 0, s.index ? 0 : -a);
        s.pivot.scale.setScalar(0.5 + 0.5 * k); s.root.visible = k > 0.03;
      }
    },
  };
}

/* ---------- the airport, the country and the sky ---------- */

const CEILING = 16;      // as high as it flies; here the white trails begin

/* The plane stays where it is; the world moves back and sinks away under it. */
function makeAirport(T, { box, mesh, group, std, merge }) {
  const root = group(), world = group(), LOOP = 280, things = [], M4 = new T.Matrix4(), NONE = new T.Matrix4().makeScale(0, 0, 0);
  root.add(world);
  const c = { grass: std('#74c655', 0.95), road: std('#59606e', 0.9), line: std('#fff', 0.8), side: std('#8b93a0', 0.9), trunk: std('#96643a', 0.9), leaf: std('#3f9f4a', 0.85), pine: std('#2f8a57', 0.85), water: std('#3fa9e0', 0.12, 0.1),
    fieldA: std('#e9cf62', 0.95), fieldB: std('#9bd45e', 0.95), fieldC: std('#58b04c', 0.95), fieldD: std('#c99a5b', 0.95), wall: std('#fff1d6', 0.85), wall2: std('#ffd98a', 0.85), roof: std('#d94f3d', 0.7), roof2: std('#3f78c9', 0.7), hill: std('#8ed36c', 1), white: std('#f4f7fa', 0.6),
    glass: std('#8fcdf0', 0.15, 0.1, { emissive: '#ffcf5a', emissiveIntensity: 0 }), orange: std('#ff8a2b', 0.7), lamp: std('#fff3c0', 0.4, 0, { emissive: '#ffd66b', emissiveIntensity: 0.1 }), cloud: std('#fff', 1, 0, { emissive: '#cfe4f5', emissiveIntensity: 0.45 }) };
  let seed = 23;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const flat = (geo, m, x, y, z) => { const o = mesh(geo, m, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
  const put = (o, x, z) => { o.position.z = z; things.push([o, x]); world.add(o); };
  world.add(flat(new T.PlaneGeometry(700, 700), c.grass, 0, -0.08, 0));

  // fields, lakes, hills; nothing high stands near the runway, nor between it and the camera
  const FIELD = [c.fieldA, c.fieldB, c.fieldC, c.fieldD];
  for (let i = 0; i < 34; i++) { const z = i % 3 ? -34 - (i % 5) * 19 - rnd() * 6 : 26 + (i % 4) * 22, o = flat(new T.PlaneGeometry(17 + rnd() * 14, 12 + rnd() * 6), FIELD[i % 4], 0, -0.06 + (i % 6) * 0.007, 0); put(o, i * LOOP / 34 + rnd() * 5, z); }
  for (let i = 0; i < 6; i++) { const g = group(); for (const [x, z, a, b] of [[0, 0, 9, 5], [7, 2, 6, 4], [-6, -2, 5, 3.5]]) { const o = flat(new T.CircleGeometry(1, 36), c.water, x, 0, z); o.scale.set(a, b, 1); g.add(o); } merge(g); g.position.y = 0.005; put(g, 20 + i * 47, i % 2 ? -29 : -62); }
  for (let i = 0; i < 9; i++) { const o = mesh(new T.IcosahedronGeometry(1, 3), c.hill, 0, -3, 0); o.scale.set(19 + rnd() * 9, 9 + rnd() * 6, 13); o.castShadow = false; put(o, i * 31, -118 - rnd() * 10); }
  const house = i => {
    const g = group(mesh(box(3, 2, 2.6, 0), i % 2 ? c.wall : c.wall2, 0, 1, 0)), roof = mesh(new T.ConeGeometry(2.5, 1.4, 4, 1).rotateY(Math.PI / 4), i % 3 ? c.roof : c.roof2, 0, 2.7, 0);
    roof.scale.z = 0.88; g.add(roof);
    for (const x of [-0.95, 0, 0.95]) g.add(mesh(box(0.5, 0.6, 0.06, 0), c.glass, x, 1.15, 1.31));
    return g;
  };
  for (let v = 0; v < 7; v++) { const g = group(); for (let k = 0; k < 4; k++) { const h = house(v + k); h.position.set(k * 4.6 - 7 + rnd(), 0, (k % 2) * -4.5); h.rotation.y = (rnd() - 0.5) * 0.7; g.add(h); } merge(g); g.traverse(o => { o.castShadow = false; }); put(g, 14 + v * 40, v % 2 ? -47 : -24); }

  // trees: one shape many times, so a whole forest is quick to draw
  const many = (geo, m, n) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.receiveShadow = true; world.add(o); return o; };
  const TREES = Array.from({ length: 190 }, (_, i) => ({ x: rnd() * LOOP, z: i % 6 ? -15 - 88 * rnd() ** 1.3 : 32 + rnd() * 45, s: 0.8 + rnd() * 0.9, pine: i % 3 === 0 }));
  const trunks = many(new T.CylinderGeometry(0.14, 0.18, 1.4, 7).translate(0, 0.7, 0), c.trunk, 190), round = many(new T.SphereGeometry(1, 10, 8).translate(0, 2, 0), c.leaf, 190), pines = many(new T.ConeGeometry(0.95, 2.9, 10).translate(0, 2.2, 0), c.pine, 190);

  // the runway: strips [from, to] measured along the way, with lines and lamps wherever there is a strip
  const strip = Array.from({ length: 3 }, () => { const g = group(flat(new T.PlaneGeometry(1, 11), c.road, 0, 0, 0), ...[1, -1].flatMap(s => [flat(new T.PlaneGeometry(1, 0.22), c.line, 0, 0.012, s * 4.9), flat(new T.PlaneGeometry(1, 1.2), c.side, 0, -0.004, s * 6)])); world.add(g); return g; });
  const dash = many(new T.PlaneGeometry(2.6, 0.34).rotateX(-Math.PI / 2), c.line, 48), lamps = many(new T.SphereGeometry(0.13, 10, 8), c.lamp, 100);

  // the airport itself: the terminal, the tower, the hangar, a wind sock
  const port = group(mesh(box(17, 3.2, 5, 0.1), c.white, 0, 1.6, 0), mesh(box(17.8, 0.35, 5.8, 0.1), c.roof2, 0, 3.35, 0), mesh(box(16, 1.5, 0.1, 0), c.glass, 0, 1.75, 2.52));
  for (let i = -7; i <= 7; i++) port.add(mesh(box(0.12, 1.6, 0.14, 0), c.white, i * 1.07, 1.75, 2.54));
  port.add(mesh(new T.CylinderGeometry(0.75, 1, 7, 20), c.white, 13, 3.5, 0), mesh(new T.CylinderGeometry(1.75, 1.2, 1.5, 12), c.glass, 13, 7.7, 0), mesh(new T.CylinderGeometry(1.9, 1.9, 0.3, 20), c.orange, 13, 8.6, 0), mesh(new T.CylinderGeometry(0.04, 0.04, 1.4, 6), c.side, 13, 9.4, 0));
  port.add(mesh(new T.CylinderGeometry(4.4, 4.4, 8, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), c.side, -17, 0, 0), mesh(box(6.4, 3, 0.1, 0), c.orange, -17, 1.5, 4.02));
  port.add(mesh(new T.CylinderGeometry(0.05, 0.05, 3, 8), c.white, 20, 1.5, 5), mesh(new T.CylinderGeometry(0.14, 0.34, 0.6, 12, 1, true).rotateZ(Math.PI / 2), c.orange, 19.6, 2.9, 5), mesh(new T.CylinderGeometry(0.09, 0.14, 0.5, 12, 1, true).rotateZ(Math.PI / 2), c.white, 19.05, 2.88, 5), mesh(new T.CylinderGeometry(0.05, 0.09, 0.5, 12, 1, true).rotateZ(Math.PI / 2), c.orange, 18.55, 2.84, 5));
  c.orange.side = c.white.side = T.DoubleSide;
  merge(port); port.traverse(o => { o.castShadow = false; }); port.position.z = -21; world.add(port);

  // clouds at the height where the plane flies, near and far
  const ball = new T.IcosahedronGeometry(1, 3), CLOUD = [[[0, 0, 0, 1.5], [1.7, -0.25, 0.2, 1.1], [-1.7, -0.3, 0, 1.05], [0.7, 0.5, -0.3, 1]], [[0, 0, 0, 1.3], [1.5, 0.1, 0, 1.4], [3, -0.3, 0.2, 0.95], [-1.4, -0.3, 0, 0.9]], [[0, 0, 0, 1.6], [2, -0.35, 0, 1], [-1.9, -0.2, 0, 1.2], [-3.3, -0.5, 0, 0.7], [0.4, -0.3, 0.9, 1]]]
    .map(list => merge(group(...list.map(([x, y, z, s]) => { const o = mesh(ball, c.cloud, x, y, z); o.scale.set(s, s * 0.72, s); o.castShadow = false; return o; }))));
  for (let i = 0; i < 34; i++) {
    const near = i % 4 === 0, z = i % 9 === 8 ? 40 + rnd() * 40 : near ? -11 - rnd() * 7 : -24 - rnd() * 66, o = CLOUD[i % 3].clone(), s = near ? 0.9 + rnd() * 0.5 : 1.7 + rnd() * 1.6;
    o.scale.setScalar(s); o.position.y = near ? CEILING - 4 + rnd() * 9 : CEILING - 7 + rnd() * 17;
    put(o, i * LOOP / 34 + rnd() * 6, z);
  }

  const sun = mesh(new T.SphereGeometry(7, 32, 20), new T.MeshBasicMaterial({ color: '#ffe27a', fog: false }), 6, 19, -150), shine = mesh(new T.SphereGeometry(10.5, 32, 20), new T.MeshBasicMaterial({ color: '#fff2b0', fog: false, transparent: true, opacity: 0.35, depthWrite: false }), 6, 19, -153);
  sun.castShadow = shine.castShadow = false;
  const at = [];
  for (let i = 0; i < 420; i++) { const a = rnd() * Math.PI * 2, e = 0.03 + rnd() * 1.2; at.push(230 * Math.cos(e) * Math.cos(a), 230 * Math.sin(e), 230 * Math.cos(e) * Math.sin(a)); }
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.PointsMaterial({ color: '#fff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  root.add(shine, sun, stars);

  // the white trails: puffs that stay in the air where they were made
  const puffs = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: '#fff' }), 240);
  puffs.frustumCulled = false; world.add(puffs);

  const wrap = (x, way, loop = LOOP) => ((x - way) % loop + loop) % loop - loop / 2;
  return {
    root, stars, sun, port,
    night(k) { c.cloud.emissiveIntensity = 0.45 * (1 - 0.8 * k); c.glass.emissiveIntensity = 0.95 * k; c.lamp.emissiveIntensity = 0.1 + 2 * k; puffs.material.color.set('#ffffff').lerp(new T.Color('#8794bd'), k); shine.material.opacity = 0.35 - 0.2 * k; },
    show(way, h, strips, portAt, trail) {
      world.position.y = -h;
      for (const [o, x] of things) o.position.x = wrap(x, way);
      TREES.forEach((t, i) => {
        M4.makeScale(t.s, t.s, t.s).setPosition(wrap(t.x, way), 0, t.z);
        trunks.setMatrixAt(i, M4); round.setMatrixAt(i, t.pine ? NONE : M4); pines.setMatrixAt(i, t.pine ? M4 : NONE);
      });
      strip.forEach((g, i) => {
        const s = strips[i], a = s ? Math.max(-160, s[0] - way) : 0, b = s ? Math.min(160, s[1] - way) : 0;
        g.visible = b > a;
        if (g.visible) { g.scale.x = b - a; g.position.x = (a + b) / 2; }
      });
      const on = x => strips.some(s => way + x > s[0] + 1.5 && way + x < s[1] - 1.5);
      for (let i = 0; i < 48; i++) { const x = wrap(i * 6, way, 288); dash.setMatrixAt(i, on(x) ? M4.makeTranslation(x, 0.014, 0) : NONE); }
      for (let i = 0; i < 50; i++) { const x = wrap(i * 6, way, 300); for (const s of [0, 1]) lamps.setMatrixAt(i * 2 + s, on(x) ? M4.makeTranslation(x, 0.1, s ? 5.7 : -5.7) : NONE); }
      port.position.x = portAt - way; port.visible = Math.abs(port.position.x) < 150;
      for (let i = 0; i < 120; i++) for (const s of [0, 1]) {
        const p = trail[i], d = p ? way - p.way : 0, r = !p ? 0 : (0.1 + 0.32 * (1 - Math.exp(-d / 16))) * Math.min(1, Math.max(0, (56 - d) / 26));
        puffs.setMatrixAt(i * 2 + s, r > 0.004 ? M4.makeScale(r + 0.8, r, r).setPosition(-1.2 - d, p.y, (s ? 1 : -1) * PLANE_ENGINE[2]) : NONE);
      }
      for (const o of [trunks, round, pines, dash, lamps, puffs]) o.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- the flight ---------- */

/* Hold the button: it rolls, takes off, climbs to the ceiling and flies there. Let go: it comes down, lands, brakes and stops.
   There is always a runway under it when it touches the ground, so it cannot go wrong. */
class Flight {
  constructor(air, car, chassis) { Object.assign(this, { air, car, chassis }); this.reset(); }

  reset(v = 0) {
    Object.assign(this, { v, h: 0, up: 0, pitch: 0, gear: 1, way: 0, fan: 0, sec: 0, landing: false, strips: [[-200, 160]], portAt: 4, trail: [] });
    this.place();
  }

  /* True while something moves. */
  step(dt, gas, touch) {
    const TAKEOFF = 11, was = this.h, air = this.h > 0;
    if (!gas && !air && this.v < 0.05 && Math.abs(this.pitch) < 0.001) { this.v = 0; return false; }
    this.sec += dt;
    this.v += ((gas ? 25 : air ? 14 : 0) - this.v) * (1 - Math.exp(-dt * (gas ? 0.34 : air ? 0.5 : 0.8)));
    if (!gas && !air) this.v = Math.max(0, this.v - 0.8 * dt);
    this.way += this.v * dt;

    // the runway: endless while the plane is near the ground, then left behind; a new one waits ahead when it comes down
    let last = this.strips[this.strips.length - 1];
    if (!gas && air && last[1] < this.way + 70) { last = [this.way + 100, this.way + 260]; this.strips.push(last); this.portAt = last[0] + 62; }
    if (!air || !gas) last[1] = Math.max(last[1], this.way + 160);
    if (this.strips.length > 1 && this.strips[0][1] < this.way - 160) this.strips.shift();

    const low = !gas && this.way < last[0] + 8 ? 2.6 : 0;      // no runway below yet: a little longer in the air
    let up = 0;
    if (gas) up = this.v > TAKEOFF ? 3.7 * Math.min(1, (this.v - TAKEOFF) / 4) * Math.min(1, Math.max(0, (CEILING - this.h) / 3.5)) : air ? 0.6 : 0;
    else if (air) up = this.h > low ? -3.3 * Math.min(1, (low ? 0.02 : 0.2) + (this.h - low) / 4.5) : Math.min(1, low - this.h);
    this.up += (up - this.up) * (1 - Math.exp(-dt * 1.7));
    this.h = Math.max(0, this.h + this.up * dt);
    if (!this.h) { if (was > 0 && !gas) touch(); this.up = Math.max(0, this.up); if (!gas) this.up = 0; }

    const tilt = this.h ? this.up > 0.1 ? 0.03 + 0.045 * this.up : !gas && this.h < 2.6 ? 0.075 : 0.022 * this.up : gas && this.v > TAKEOFF - 2 ? 0.1 : 0;
    this.pitch += (tilt - this.pitch) * (1 - Math.exp(-dt * 2.4));
    const down = !(gas && this.h > 3);
    this.gear = Math.max(0, Math.min(1, this.gear + (down ? dt : -dt) / 1.3));
    this.fan += dt * (2 + this.v * 0.9);

    // the white trails, only up at the ceiling
    if (gas && this.h > CEILING - 1) {
      if (!this.trail.length || this.way - this.trail[0].way > 3) this.trail.unshift({ way: this.way, y: this.h + PLANE_ENGINE[1] });
      while (this.way - this.trail[0].way > 0.5) this.trail.unshift({ way: this.trail[0].way + 0.5, y: this.h + PLANE_ENGINE[1] });
    }
    while (this.trail.length > 120 || (this.trail.length && this.way - this.trail[this.trail.length - 1].way > 56)) this.trail.pop();
    this.place();
    return true;
  }

  place() {
    const p = this.chassis, k = Math.min(1, this.h / 4), s = this.sec;
    p.position.y = 0.4 * Math.sin(this.pitch) * (1 - k) + 0.09 * k * Math.sin(s * 1.3) + (this.h ? 0 : 0.008 * Math.sin(this.way * 2.1) * Math.min(1, this.v / 5));
    p.rotation.set(0.035 * k * Math.sin(s * 0.8), 0, this.pitch);
    this.car.gear(this.gear); this.car.roll(this.way); this.car.spin(this.fan);
    this.air.show(this.way, this.h, this.strips, this.portAt, this.trail);
  }
}
