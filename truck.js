/* The dump truck of the building game. It shares the small parts (engine, seats, radio ...) with the
   car; car.js puts it together. The same space: +x front, +y up, +z the right side, wheels on y = 0. */

const TRUCK_PARTS = [
  { id: 'engine', name: 'Engine', needs: [], thumb: [40, 28], slots: [{ view: [38, 42, 6.6], n: [0.3, 0.95, 0] }] },
  { id: 'hood', name: 'Hood', needs: ['engine'], thumb: [40, 35], slots: [{ view: [38, 32, 7.4], n: [0.5, 0.85, 0] }] },
  { id: 'grille', name: 'Grille', needs: [], thumb: [30, 14], slots: [{ view: [20, 12, 6.6], n: [1, 0, 0] }] },
  { id: 'lamp', name: 'Headlight', needs: [], thumb: [35, 12], slots: [{ view: [22, 12, 6.6], n: [1, 0, 0] }, { view: [-22, 12, 6.6], n: [1, 0, 0] }] },
  { id: 'steer', name: 'Steering wheel', needs: [], thumb: [155, 25], slots: [{ view: [140, 44, 6.6], n: [-0.6, 0.8, 0] }] },
  { id: 'radio', name: 'Radio', needs: [], thumb: [155, 18], slots: [{ view: [145, 44, 6.4], n: [-0.6, 0.8, 0] }] },
  { id: 'seat', name: 'Seat', needs: [], thumb: [45, 25], slots: [{ view: [60, 46, 6.8], n: [0, 1, 0] }, { view: [60, 46, 6.8], n: [0, 1, 0] }] },
  { id: 'roof', name: 'Roof', needs: ['steer', 'radio', 'seat'], thumb: [50, 22], slots: [{ view: [52, 22, 8.4], n: [0, 1, 0] }] },
  { id: 'glassF', name: 'Front window', needs: ['roof'], thumb: [35, 20], slots: [{ view: [28, 20, 7.4], n: [0.9, 0.44, 0] }] },
  { id: 'glassR', name: 'Back window', needs: ['roof'], thumb: [145, 15], slots: [{ view: [150, 22, 7.4], n: [-0.95, 0.3, 0] }] },
  { id: 'door', name: 'Door', needs: ['roof'], thumb: [65, 12], slots: [{ view: [68, 14, 7.2], n: [0, 0, 1] }, { view: [-68, 14, 7.2], n: [0, 0, -1] }] },
  { id: 'glassS', name: 'Side window', needs: ['door'], swings: 'door', thumb: [80, 8], slots: [{ view: [72, 16, 6.8], n: [0, 0, 1] }, { view: [-72, 16, 6.8], n: [0, 0, -1] }] },
  { id: 'mirror', name: 'Mirror', needs: ['door'], swings: 'door', thumb: [140, 12], slots: [{ view: [66, 16, 6.6], n: [0, 0.3, 0.95] }, { view: [-66, 16, 6.6], n: [0, 0.3, -0.95] }] },
  { id: 'tank', name: 'Fuel tank', needs: [], thumb: [55, 18], slots: [{ view: [72, 10, 6.8], n: [0, 0, 1] }, { view: [-72, 10, 6.8], n: [0, 0, -1] }] },
  { id: 'pipe', name: 'Exhaust pipe', needs: [], thumb: [60, 10], slots: [{ view: [100, 20, 8], n: [-0.3, 0.6, 0.74] }] },
  { id: 'piston', name: 'Piston', needs: [], thumb: [70, 30], slots: [{ view: [125, 42, 7], n: [0, 1, 0] }] },
  { id: 'bed', name: 'Dump bed', needs: ['pipe', 'glassR', 'piston'], thumb: [60, 28], slots: [{ view: [115, 24, 9], n: [-0.1, 0.99, 0] }] },
  { id: 'gate', name: 'Tailgate', needs: ['bed'], swings: 'bed', thumb: [140, 15], slots: [{ view: [150, 18, 7.8], n: [-1, 0, 0] }] },
  { id: 'tail', name: 'Tail light', needs: [], thumb: [140, 15], slots: [{ view: [158, 12, 7], n: [-1, 0, 0] }, { view: [-158, 12, 7], n: [-1, 0, 0] }] },
  { id: 'plate', name: 'License plate', needs: [], thumb: [160, 10], slots: [{ view: [165, 12, 6.8], n: [-1, 0, 0] }] },
  { id: 'bumper', name: 'Bumper', needs: [], thumb: [40, 25], slots: [{ view: [28, 12, 7.2], n: [1, 0, 0] }] },
  { id: 'wheel', name: 'Wheel', needs: [], thumb: [65, 12], slots: [62, 80, 105, -62, -80, -105].map(a => ({ view: [a, 9, 8], n: [0, 0, Math.sign(a)] })) },
];

/* What differs between the models for the game itself. zoom: how far the camera stands; eye: the height
   it looks at; pad: how much higher the lift reaches; horn: the notes and how it sounds. */
const BUILD_MODELS = {
  car: { title: 'Build a car', parts: CAR_PARTS, zoom: 1, eye: 0.72, pad: 0, beam: [0, 0], horn: { notes: [392, 494], type: 'square', gain: 0.09, tone: 5000 }, motor: 1 },
  truck: { title: 'Build a dump truck', parts: TRUCK_PARTS, zoom: 1.24, eye: 1, pad: 0.295, beam: [0.2, 0.21], horn: { notes: [116.5, 146.8, 174.6], type: 'sawtooth', gain: 0.17, tone: 1100 }, motor: 0.7 },
};

const BED_HINGE = [-2.15, 0.95], BED_UP = 0.85;

/* Narrower at the nose and the roof, a little round on top. The bed is straight. */
function sculptTruck([x, y, z]) {
  const e = Math.max(0, (x - 1.4) / 0.8), crown = Math.max(0, Math.min(1, (y - 1) / 0.25)) * 0.045 * (1 - Math.min(1, (z / 0.9) ** 2));
  return [x - 0.14 * e * z * z, y + crown, z * (1 - 0.07 * e * e) * (1 - 0.13 * Math.max(0, y - 1.3))];
}

/* t: the tools and shared parts of car.js. */
function truckModel(T, { slab, mesh, group }, { mat, bent, sided, tube, rod, block, slant, sculpt, seat, build }) {
  const R = 0.45, FRONT = 1.3, AXLES = [FRONT, -0.75, -1.7], ARCH = 0.53;
  const shift = (o, x, y, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; return group(o); };
  const plain = (pts, z0, z1, m, bevel = 0.015) => mesh(slab(pts, z0, z1, bevel), m);

  /* The arch is moved out first, so that it is a true circle after sculpt(). */
  const unpull = (X, y) => { let x = X; for (let i = 0; i < 12; i++) x += X - sculpt([x, y, 0.94])[0]; return x; };
  const arch = (a, b) => Array.from({ length: 21 }, (_, i) => { const t = a + (b - a) * i / 20, y = R + ARCH * Math.sin(t); return [unpull(FRONT + ARCH * Math.cos(t), y), y]; });

  const body = () => {
    const g = new T.Group(), low = Math.asin((0.62 - R) / ARCH);
    for (const s of [1, -1]) {
      g.add(sided(s, [[-0.16, 0.62, 0.03], [-0.16, 1.3, 0.02], [-0.02, 1.3, 0.02], [-0.02, 0.7, 0.05], [0.74, 0.7, 0.05], [0.74, 1.32, 0.02], [1.2, 1.3, 0.3], [1.95, 1.18, 0.14],
        [2.14, 1.02, 0.12], [2.14, 0.66, 0.05], [2.08, 0.62, 0.03], ...arch(low, Math.PI - low)], 0.8, 0.95, mat.paint, 0.022));
      g.add(tube(arch(low, Math.PI - low).map(([x, y]) => { const p = sculpt([x, y, 0.94]); return [p[0], p[1], p[2] * s]; }), 0.028, mat.dark, false));
      // the inside of the front arch
      g.add(block(0.95, 0.52, 0.05, mat.dark, 1.42, 0.88, s * 0.58), block(1, 0.03, 0.2, mat.dark, 1.32, 1.02, s * 0.68), block(0.02, 0.42, 0.18, mat.dark, 1.83, 0.82, s * 0.68, 0));
      // the frame, and what the wheels go on
      g.add(block(4.1, 0.14, 0.12, mat.dark, -0.25, 0.63, s * 0.33, 0.02), block(0.45, 0.12, 0.12, mat.dark, 2, 0.57, s * 0.33, 0.02), rod('x', 0.05, 0.08, mat.yellow, 2.2, 0.55, s * 0.33));
      for (const x of AXLES) {
        g.add(rod('z', 0.2, 0.05, mat.steel, x, R, s * 0.62), rod('z', 0.09, 0.14, mat.chrome, x, R, s * 0.68), block(0.4, 0.05, 0.09, mat.steel, x, 0.545, s * 0.33));
        for (let k = 0; k < 5; k++) g.add(rod('z', 0.018, 0.08, mat.chrome, x + 0.14 * Math.cos(k * 1.257), R + 0.14 * Math.sin(k * 1.257), s * 0.66));
      }
      // hinge of the bed, its rest at the front, holders of the tank
      g.add(block(0.16, 0.3, 0.08, mat.steel, BED_HINGE[0], 0.82, s * 0.43, 0.03), block(0.12, 0.17, 0.12, mat.rubber, -0.5, 0.78, s * 0.33, 0.02));
      for (const x of [0.02, 0.42]) g.add(block(0.06, 0.08, 0.2, mat.yellow, x, 0.5, s * 0.48, 0.02));
      // sockets of the lights
      const L = sculpt([2.11, 0.86, s * 0.6]);
      g.add(rod('x', 0.15, 0.05, mat.dark, L[0] + 0.02, L[1], L[2]), rod('x', 0.05, 0.07, mat.yellow, L[0] + 0.03, L[1], L[2]));
      g.add(block(0.02, 0.13, 0.23, mat.steel, -2.247, 0.62, s * 0.6, 0.01), rod('x', 0.035, 0.05, mat.yellow, -2.25, 0.62, s * 0.6));
      // mounts of the engine, rails of the seats
      for (const x of [1.2, 1.65]) g.add(rod('y', 0.07, 0.07, mat.yellow, x, 0.66, s * 0.3));
      for (const o of [-0.13, 0.13]) g.add(block(0.55, 0.03, 0.05, mat.steel, 0.32, 0.695, s * 0.4 + o));
    }
    for (const x of AXLES) g.add(rod('z', 0.06, 1.24, mat.steel, x, R, 0));
    g.add(block(0.08, 0.2, 1.5, mat.dark, -2.2, 0.62, 0, 0.02), block(0.1, 0.1, 0.6, mat.dark, -1.4, 0.7, 0), block(0.1, 0.1, 0.6, mat.dark, -0.4, 0.63, 0),
      block(0.012, 0.15, 0.36, mat.steel, -2.244, 0.62, 0, 0.005),
      block(1.08, 0.05, 1.6, mat.dark, 0.39, 0.655, 0), block(0.06, 0.68, 1.62, mat.paint, -0.13, 0.965, 0, 0.02), block(0.05, 0.62, 1.5, mat.dark, 0.955, 0.96, 0),
      block(0.9, 0.04, 1.1, mat.dark, 1.45, 0.62, 0),
      bent([[1.9, 0.62], [2.08, 0.62, 0.03], [2.14, 0.66, 0.05], [2.14, 1.02, 0.12], [1.95, 1.18, 0.14], [1.88, 1.195], [1.88, 1.08], [1.9, 1]], -0.805, 0.805, mat.paint, 0.015),
      bent([[2.05, 0.72, 0.02], [2.15, 0.72, 0.02], [2.148, 1.02, 0.02], [2.05, 1.02, 0.02]], -0.36, 0.36, mat.dark, 0.01),
      ...Array.from({ length: 9 }, (_, k) => block(0.012, 0.25, 0.02, mat.steel, 2.15, 0.87, -0.28 + k * 0.07, 0)),
      // holder of the exhaust pipe
      block(0.06, 0.06, 0.46, mat.steel, -0.24, 0.63, 0.56, 0.01), rod('y', 0.035, 0.08, mat.yellow, -0.24, 0.69, 0.74),
      // dashboard
      bent([[0.96, 0.92], [0.72, 0.94, 0.05], [0.64, 1.1, 0.05], [0.7, 1.28, 0.08], [0.8, 1.31, 0.04], [0.96, 1.31]], -0.78, 0.78, mat.dark, 0.03),
      bent([[0.8, 1.26], [0.8, 1.315], [0.98, 1.318], [0.98, 1.26]], -0.79, 0.79, mat.paint, 0.01),
      slant(block(0.02, 0.17, 0.4, mat.steel, 0.649, 1.2, 0.02, 0.02), -0.3), slant(rod('x', 0.045, 0.14, mat.yellow, 0.62, 1.22, -0.4), -0.45));
    for (const z of [-0.52, -0.28]) g.add(slant(rod('x', 0.055, 0.02, mat.white, 0.676, 1.29, z), -0.3));
    return g;
  };

  const old = { engine: build.engine, steer: build.steer, radio: build.radio, plate: build.plate };
  const P = [-1.4, 0.8], A = [-0.66, 0.92], L0 = Math.hypot(A[0] - P[0], A[1] - P[1]), A0 = Math.atan2(A[1] - P[1], A[0] - P[0]);
  const along = (...list) => { const g = group(...list); g.position.set(P[0], P[1], 0); g.rotation.z = A0; return group(g); };
  const parts = {
    engine: () => shift(old.engine(), 0.2, 0.27),
    steer: () => shift(old.steer(), 0.2, 0.35),
    radio: () => shift(old.radio(), 0.2, 0.35),
    seat: i => shift(seat(0.46, 0, i ? -0.4 : 0.4), 0.3, 0.32),
    plate: () => shift(old.plate(), -0.256, 0.02),
    hood() {
      const g = group(bent([[0.985, 1.27], [0.985, 1.318, 0.01], [1.25, 1.3, 0.3], [1.872, 1.196, 0.04], [1.872, 1.145, 0.02], [1.25, 1.25, 0.3]], -0.79, 0.79, mat.paint, 0.016));
      g.add(bent([[1.05, 1.27], [1.05, 1.36, 0.03], [1.3, 1.345, 0.2], [1.78, 1.265, 0.03], [1.78, 1.18]], -0.2, 0.2, mat.paint, 0.02));
      return g;
    },
    roof() {
      const g = group();
      for (const s of [1, -1]) g.add(sided(s, [[0.97, 1.305, 0.02], [0.69, 1.985, 0.14], [-0.17, 1.985, 0.1], [-0.17, 1.305, 0.02], [-0.025, 1.305, 0.01], [-0.025, 1.87, 0.05], [0.565, 1.87, 0.07], [0.8, 1.305, 0.01]], 0.82, 0.915, mat.paint, 0.02));
      g.add(bent([[0.745, 1.88, 0.02], [0.68, 1.985, 0.05], [0.25, 2.01, 0.4], [-0.1, 1.99, 0.06], [-0.185, 1.88, 0.02], [-0.1, 1.9, 0.05], [0.25, 1.945, 0.4], [0.65, 1.92, 0.05]], -0.905, 0.905, mat.paint, 0.022));
      for (const z of [-0.3, 0, 0.3]) g.add(block(0.08, 0.045, 0.1, mat.yellow, 0.61, 2.045, z, 0.015));
      return g;
    },
    glassF: () => build.glass([0.935, 1.335], [0.7, 1.9]),
    glassR: () => build.glass([-0.172, 1.335], [-0.172, 1.88]),
    glassS: i => build.pane(i, [[0.755, 1.316], [-0.01, 1.316], [-0.01, 1.855], [0.545, 1.855]], 0.872),
    door(i) {
      const s = i ? -1 : 1, H = sculpt([0.12, 1.14, 0.95]);
      return group(sided(s, [[-0.005, 0.715, 0.05], [0.725, 0.715, 0.05], [0.725, 1.298, 0.03], [-0.005, 1.298, 0.03]], 0.8, 0.952, mat.paint, 0.026),
        sided(s, [[0.05, 0.77, 0.05], [0.67, 0.77, 0.05], [0.67, 1.24, 0.05], [0.05, 1.24, 0.05]], 0.775, 0.82, mat.seat, 0.015),
        block(0.18, 0.045, 0.035, mat.chrome, H[0], H[1], (H[2] + 0.012) * s, 0.015));
    },
    mirror(i) {
      const s = i ? -1 : 1, x = 0.68, z = 1.08 * s;
      return group(block(0.06, 0.32, 0.17, mat.paint, x, 1.5, z, 0.025), block(0.012, 0.27, 0.13, mat.chrome, x - 0.034, 1.5, z, 0.01),
        rod('z', 0.016, 0.2, mat.dark, x, 1.6, 0.94 * s), rod('z', 0.016, 0.2, mat.dark, x, 1.4, 0.96 * s));
    },
    grille() {
      const g = group(), bar = (y0, y1, z0, z1) => g.add(bent([[2.12, y0, 0.01], [2.19, y0, 0.012], [2.19, y1, 0.012], [2.12, y1, 0.01]], z0, z1, mat.chrome, 0.01));
      bar(0.69, 0.73, -0.4, 0.4); bar(1.01, 1.05, -0.4, 0.4); bar(0.72, 1.02, -0.4, -0.36); bar(0.72, 1.02, 0.36, 0.4);
      for (let k = 0; k < 5; k++) bar(0.755 + k * 0.05, 0.777 + k * 0.05, -0.37, 0.37);
      g.add(rod('x', 0.07, 0.03, mat.red, 2.195, 0.87, 0));
      return g;
    },
    lamp(i) {
      const L = sculpt([2.11, 0.86, 0.6 * (i ? -1 : 1)]), g = group(rod('x', 0.165, 0.1, mat.chrome, 0, 0, 0, 0.155));
      const lens = mesh(new T.SphereGeometry(0.135, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2), mat.lens, 0.045, 0, 0);
      lens.scale.x = 0.45; g.add(lens);
      return shift(g, L[0] + 0.08, L[1], L[2]);
    },
    bumper: () => group(bent([[2.17, 0.42, 0.05], [2.34, 0.42, 0.06], [2.34, 0.63, 0.06], [2.17, 0.63, 0.05]], -0.97, 0.97, mat.chrome, 0.04), ...[1, -1].map(s => block(0.03, 0.09, 0.2, mat.yellow, 2.335, 0.525, s * 0.42, 0.01))),
    tail: i => group(block(0.07, 0.16, 0.27, mat.tail, -2.285, 0.62, i ? -0.6 : 0.6, 0.03), block(0.02, 0.045, 0.2, mat.white, -2.317, 0.58, i ? -0.6 : 0.6, 0.008)),
    tank(i) {
      const s = i ? -1 : 1, z = 0.73 * s, g = group(rod('x', 0.16, 0.7, mat.chrome, 0.22, 0.445, z));
      for (const x of [0.02, 0.42]) g.add(rod('x', 0.165, 0.05, mat.dark, x, 0.445, z));
      g.add(rod('z', 0.045, 0.04, mat.red, 0.22, 0.51, z + 0.15 * s));
      return g;
    },
    pipe: () => group(rod('y', 0.042, 1.52, mat.chrome, -0.24, 1.46, 0.74), rod('y', 0.072, 0.55, mat.steel, -0.24, 1.15, 0.74), slant(rod('y', 0.05, 0.12, mat.chrome, -0.262, 2.25, 0.74), 0.4)),
    // the red cylinder turns, the bright rod slides out of it
    piston: () => along(rod('x', 0.085, 0.62, mat.red, 0.31, 0, 0), rod('z', 0.07, 0.2, mat.dark, 0, 0, 0), rod('x', 0.1, 0.05, mat.yellow, 0.6, 0, 0)),
    pistonInner: () => along(rod('x', 0.05, 0.7, mat.chrome, 0.39, 0, 0), rod('z', 0.065, 0.16, mat.yellow, L0, 0, 0)),
    bed() {
      const g = group(block(2.02, 0.06, 1.88, mat.steel, -1.35, 1, 0, 0.01), block(0.06, 1.14, 1.9, mat.paint, -0.375, 1.56, 0, 0.02), block(0.74, 0.05, 1.1, mat.paint, -0.03, 2.125, 0, 0.02),
        block(0.08, 0.07, 0.56, mat.dark, A[0], 0.945, 0));
      for (const s of [1, -1]) {
        const z = (a, b) => s > 0 ? [a, b] : [-b, -a];
        g.add(plain([[-2.36, 0.97], [-0.35, 0.97], [-0.35, 1.7], [-2.36, 1.58]], ...z(0.9, 0.96), mat.paint), plain([[-2.37, 1.55], [-0.35, 1.67], [-0.35, 1.74], [-2.37, 1.62]], ...z(0.885, 1.0), mat.paint));
        for (const x of [-2.32, -1.85, -1.38, -0.91]) g.add(block(0.08, 0.6, 0.05, mat.paint, x, 1.27, s * 0.975, 0.015));
        g.add(block(1.95, 0.09, 0.1, mat.dark, -1.36, 0.925, s * 0.3, 0.01), rod('z', 0.06, 0.16, mat.yellow, BED_HINGE[0], BED_HINGE[1], s * 0.42));
      }
      return g;
    },
    gate: () => group(),
    gateInner() {
      const g = group(block(0.05, 0.53, 1.76, mat.paint, -2.375, 1.3, 0, 0.015), rod('z', 0.028, 1.94, mat.steel, -2.375, 1.585, 0));
      for (const z of [-0.6, 0, 0.6]) g.add(block(0.05, 0.5, 0.08, mat.paint, -2.41, 1.3, z, 0.015));
      return g;
    },
  };

  return {
    parts: TRUCK_PARTS, body, build: parts, radius: R, tire: [1.052, 1.1],
    wheels: [1, -1].flatMap(s => AXLES.map(x => [x, R, s * 0.8])),
    hinge: { door: s => [0.735, 1, 0.88 * s], hood: () => [0.985, 1.28, 0], bed: () => [...BED_HINGE, 0], piston: () => [...P, 0] },
    inner: { gate: [-2.375, 1.585, 0], piston: [...P, 0] },
    /* The bed at this angle: the piston reaches after it, and the gate keeps hanging straight down. */
    tilt(slots, a) {
      const get = id => slots.find(s => s.id === id), bed = get('bed0'), gate = get('gate0'), piston = get('piston0');
      bed.pivot.rotation.z = gate.pivot.rotation.z = a; gate.inner.rotation.z = -a;
      const x = A[0] - BED_HINGE[0], y = A[1] - BED_HINGE[1], c = Math.cos(a), s = Math.sin(a);
      const dx = BED_HINGE[0] + x * c - y * s - P[0], dy = BED_HINGE[1] + x * s + y * c - P[1], out = Math.hypot(dx, dy) - L0;
      piston.pivot.rotation.z = Math.atan2(dy, dx) - A0;
      piston.inner.position.copy(piston.innerAt).add(new T.Vector3(out * Math.cos(A0), out * Math.sin(A0), 0));
    },
  };
}

/* The rocks in the bed. They slide when it is steep enough, fall behind the truck and lie there;
   when the bed is down again they go away and a new load appears. */
function makeRocks(T, { mesh, group, std }) {
  const root = group(), mats = ['#8c8378', '#a69a89', '#75695c', '#b3a893'].map(c => std(c, 0.95, 0, { flatShading: true })), list = [];
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) {
    const r = 0.15 + rnd() * 0.07, o = mesh(new T.IcosahedronGeometry(1, 0), mats[i % 4]), top = i >= 14;
    const u = top ? 0.5 + (i - 14) % 4 * 0.3 : 0.18 + i % 7 * 0.23, z = top ? (i % 2 ? 0.3 : -0.3) + rnd() * 0.2 : (i < 7 ? 0.4 : -0.4) + (rnd() - 0.5) * 0.4;
    o.userData.slot = 'bed0'; o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    list.push({ o, r, u0: u + rnd() * 0.08, v: 0.08 + r * 0.75 + (top ? 0.24 : 0), z });
    root.add(o);
  }
  let size = 1, gone = false, angle = 0;
  const place = k => {
    if (k.mode === 'bed') { const c = Math.cos(angle), s = Math.sin(angle); k.o.position.set(BED_HINGE[0] + k.u * c - k.v * s, BED_HINGE[1] + k.u * s + k.v * c, k.z); }
    k.o.scale.set(k.r * size, k.r * 0.85 * size, k.r * size);
  };
  const fill = s => { size = s; gone = false; for (const k of list) { k.mode = 'bed'; k.u = k.u0; k.vel = 0; place(k); } };
  fill(1);
  return {
    root, reset() { angle = 0; fill(1); },
    /* road: how far the ground has moved back. True while something moves. */
    step(dt, a, road, thud) {
      let busy = a !== angle;
      angle = a;
      const pull = 5.5 * (Math.sin(a) - 0.5 * Math.cos(a)), away = list.some(k => k.mode !== 'bed');
      if (gone || (away && a < 0.02)) {      // the bed is down: the old rocks go, new ones come
        gone = true; size -= dt * 4;
        if (size <= 0) fill(0.01);
        busy = true;
      } else if (size < 1) { size = Math.min(1, size + dt * 3); busy = true; }
      for (const k of list) {
        const p = k.o.position;
        if (k.mode === 'bed') {
          if (pull > 0) { k.vel += pull * dt; k.u -= k.vel * dt; busy = true; }
          else k.vel = 0;
          if (k.u < -0.24) { place(k); k.mode = 'air'; k.vx = -k.vel * Math.cos(a); k.vy = -k.vel * Math.sin(a); }
        } else {
          p.x -= road;
          if (k.mode === 'air') {
            busy = true;
            k.vy -= 9 * dt; p.x += k.vx * dt; p.y += k.vy * dt; k.o.rotation.z += 4 * dt;
            if (p.y < k.r * 0.7) { p.y = k.r * 0.7; k.mode = 'rest'; k.roll = k.vx * 0.7; thud(); }
          } else if (Math.abs(k.roll) > 0.03) { busy = true; p.x += k.roll * dt; k.o.rotation.z -= k.roll * dt / k.r; k.roll *= Math.exp(-4 * dt); }
          if (road) busy = true;
        }
        place(k);
      }
      return busy;
    },
  };
}
