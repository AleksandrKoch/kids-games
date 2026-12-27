/* The school bus of the building game (the owner's idea). Like the dump truck it takes the small parts (engine, seat, radio ...)
   from car.js, which puts it together. The same space: +x front, +y up, +z the right side, wheels on y = 0.
   Two front doors, each in one piece with its window, a door at the back, and a stop sign on the driver's side that swings out and blinks. */

const BUS_WINDOWS = [0, 1, 2, 3, 4].map(i => -2.7 + i * 0.655);      // the back edge of each window, 0.595 long
const BUS_ROWS = [-2.2, -1.58, -0.96, -0.34];                      // the benches

const BUS_PARTS = [
  { id: 'engine', name: 'Engine', needs: [], thumb: [40, 28], slots: [{ view: [38, 42, 8, [1.5, 1.3, 0]], n: [0.3, 0.95, 0] }] },
  { id: 'hood', name: 'Hood', needs: ['engine'], thumb: [40, 35], slots: [{ view: [38, 32, 8.6, [1.5, 1.4, 0]], n: [0.5, 0.85, 0] }] },
  { id: 'grille', name: 'Grille', needs: [], thumb: [30, 14], slots: [{ view: [20, 12, 8, [2, 1.3, 0]], n: [1, 0, 0] }] },
  { id: 'lamp', name: 'Headlight', needs: [], thumb: [35, 12], slots: [1, -1].map(s => ({ view: [s * 22, 12, 8, [2, 1.3, 0]], n: [1, 0, 0] })) },
  { id: 'steer', name: 'Steering wheel', needs: [], thumb: [155, 25], slots: [{ view: [140, 44, 8, [0.6, 1.5, 0]], n: [-0.6, 0.8, 0] }] },
  { id: 'radio', name: 'Radio', needs: [], thumb: [155, 18], slots: [{ view: [145, 44, 7.8, [0.6, 1.5, 0]], n: [-0.6, 0.8, 0] }] },
  { id: 'seat', name: 'Seat', needs: [], thumb: [45, 25], slots: [{ view: [60, 46, 8.2, [0.6, 1.4, 0]], n: [0, 1, 0] }] },
  { id: 'seats', name: 'Seats', whole: true, needs: [], thumb: [45, 25], slots: BUS_ROWS.flatMap(() => [1, -1]).map(() => ({ view: [58, 44, 9.6, [-0.8, 1.5, 0]], n: [0, 1, 0] })) },
  { id: 'roof', name: 'Roof', needs: ['steer', 'radio', 'seat', 'seats'], thumb: [40, 16], slots: [{ view: [50, 22, 11.4, [0, 1.8, 0]], n: [0, 1, 0] }] },
  { id: 'glassF', name: 'Front window', needs: ['roof'], thumb: [35, 20], slots: [{ view: [28, 20, 9, [1.3, 1.8, 0]], n: [0.98, 0.2, 0] }] },
  { id: 'window', name: 'Windows', whole: true, needs: ['roof'], thumb: [80, 8], slots: [1, -1].flatMap(s => BUS_WINDOWS.map(() => ({ view: [s * 84, 14, 9.6, [-0.8, 1.7, 0]], n: [0, 0, s] }))) },
  { id: 'door', name: 'Door', needs: ['roof'], thumb: [65, 12], slots: [1, -1].map(s => ({ view: [s * 68, 14, 8.6, [0.8, 1.6, 0]], n: [0, 0, s] })) },
  { id: 'rear', name: 'Back door', needs: ['roof'], thumb: [150, 12], slots: [{ view: [156, 14, 9, [-1.6, 1.6, 0]], n: [-1, 0, 0] }] },
  { id: 'glassR', name: 'Back window', needs: ['rear'], swings: 'rear', thumb: [150, 12], slots: [{ view: [158, 16, 8.4, [-1.8, 1.9, 0]], n: [-1, 0, 0] }] },
  { id: 'sign', name: 'Stop sign', needs: [], thumb: [-80, 8], slots: [{ view: [-74, 12, 8.2, [0.1, 1.5, 0]], n: [0, 0, -1] }] },
  { id: 'mirror', name: 'Mirror', needs: [], thumb: [30, 12], slots: [1, -1].map(s => ({ view: [s * 44, 16, 8.6, [1.4, 1.7, 0]], n: [0, 0.3, s * 0.95] })) },
  { id: 'pipe', name: 'Exhaust pipe', needs: [], thumb: [140, 12], slots: [{ view: [-148, 6, 8, [-1.9, 1, 0]], n: [-1, 0, 0] }] },
  { id: 'tail', name: 'Tail light', needs: [], thumb: [140, 15], slots: [1, -1].map(s => ({ view: [s * 158, 12, 8.2, [-1.9, 1.4, 0]], n: [-1, 0, 0] })) },
  { id: 'plate', name: 'License plate', needs: [], thumb: [160, 10], slots: [{ view: [165, 12, 8, [-1.9, 1.3, 0]], n: [-1, 0, 0] }] },
  { id: 'bumper', name: 'Bumper', needs: [], thumb: [40, 25], slots: [{ view: [28, 12, 9, [1.6, 1.2, 0]], n: [1, 0, 0] }, { view: [152, 12, 9, [-1.6, 1.2, 0]], n: [-1, 0, 0] }] },
  { id: 'wheel', name: 'Wheel', needs: [], thumb: [65, 12], slots: [[62, 1], [105, -1], [-62, 1], [-105, -1]].map(([a, e]) => ({ view: [a, 9, 9.4, [e * 0.9, 1.2, 0]], n: [0, 0, Math.sign(a)] })) },
];

BUILD_MODELS.bus = {
  title: 'Build a school bus', parts: BUS_PARTS, zoom: 1, eye: 1.15, pad: 0.295, beam: [0.85, 0.21], base: '#ffbc0a',
  views: { rest: [44, 18, 10.8], paint: [44, 14, 10.6], drive: [116, 14, 14], out: [128, 15, 12] },
  horn: { notes: [185, 233], type: 'sawtooth', gain: 0.14, tone: 1500 }, motor: 0.75,
};

/* Narrower at the nose; the top is a round vault. */
function sculptBus([x, y, z]) {
  const e = Math.max(0, (x - 2.05) / 0.8), k = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a))), q = Math.min(1, Math.abs(z) / 0.93);
  const up = y > 1.7 ? k(y, 1.97, 2.1) * 0.15 * (1 - q ** 4) : k(y, 1, 1.25) * k(x, 1.45, 1.75) * 0.05 * (1 - q * q);
  return [x - 0.14 * e * z * z, y + up, z * (1 - 0.09 * e * e) * (1 - 0.05 * Math.max(0, y - 1.35))];
}

/* t: the tools and shared parts of car.js. */
function busModel(T, { slab, refine, smooth, mesh, group, std }, { mat, tube, rod, block, slant, sculpt, seat, build }) {
  const R = 0.45, D = 0.65, AXLES = [1.95, -1.55], ARCH = 0.53, BACK = -2.86, LOW = 0.5;      // D: how far the nose of the truck is moved to the front
  /* Like bent() of car.js, but the long straight part behind the nose is not cut into so many triangles. */
  const LONG = 1.2, less = x => x < LONG ? LONG + (x - LONG) / 6 : x, more = x => x < LONG ? LONG + (x - LONG) * 6 : x;
  const bent = (pts, z0, z1, m, bevel, holes) => {
    const g = slab(pts, z0, z1, bevel, holes), each = f => { const p = o.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f([p.getX(i), p.getY(i), p.getZ(i)])); };
    let o = g; each(([x, y, z]) => [less(x), y, z]);
    o = refine(g, 0.17); each(([x, y, z]) => sculpt([more(x), y, z]));
    return mesh(smooth(o), m);
  };
  const sided = (s, pts, z0, z1, m, bevel, holes) => s > 0 ? bent(pts, z0, z1, m, bevel, holes) : bent(pts, -z1, -z0, m, bevel, holes);
  const shift = (o, x, y, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; return group(o); };
  const nose = pts => pts.map(([x, ...r]) => [x + D, ...r]);
  Object.assign(mat, {
    top: new T.MeshPhysicalMaterial({ color: '#f6f8fa', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.1 }), black: std('#23262f', 0.4), floor: std('#59636f', 0.9), cloth: std('#3d6fb5', 0.7),
    amber: std('#ff9a1a', 0.25, 0, { emissive: '#ff8a00', emissiveIntensity: 0.2 }), flashA: std('#e0201c', 0.2, 0, { emissive: '#ff1a10', emissiveIntensity: 0.15 }), flashB: std('#e0201c', 0.2, 0, { emissive: '#ff1a10', emissiveIntensity: 0.15 }),
  });

  /* The two signs with words are painted on a canvas. */
  const paper = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return new T.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const FONT = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  mat.name = paper(512, 128, g => { g.fillStyle = '#ffb300'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#15171d'; g.font = `700 96px ${FONT}`; g.fillText('SCHOOL BUS', 256, 70, 480); });
  mat.stop = paper(256, 256, g => {
    const eight = r => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } g.closePath(); g.fill(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d6202a'; eight(124); g.fillStyle = '#fff'; g.font = `700 86px ${FONT}`; g.fillText('STOP', 128, 134, 200);
  });

  /* The arch is moved out first, so that it is a true circle after sculpt(). It ends at the height y. */
  const unpull = (X, y) => { let x = X; for (let i = 0; i < 12; i++) x += X - sculpt([x, y, 0.94])[0]; return x; };
  const arch = (cx, y0, y1) => { const a = Math.asin((y0 - R) / ARCH), b = Math.PI - Math.asin((y1 - R) / ARCH); return Array.from({ length: 21 }, (_, i) => { const t = a + (b - a) * i / 20, y = R + ARCH * Math.sin(t); return [unpull(cx + ARCH * Math.cos(t), y), y]; }); };

  /* A flat board across the bus at the back. */
  const board = (y0, y1, z0, z1, m = mat.paint) => bent([[BACK, y0, 0.01], [BACK + 0.06, y0, 0.01], [BACK + 0.06, y1, 0.01], [BACK, y1, 0.01]], z0, z1, m, 0.012);
  /* The black box over the front or back window: the name and the lights. e: 1 front, -1 back. */
  const header = (x, e) => {
    const g = group(block(0.1, 0.25, 1.52, mat.black, x, 2.13, 0, 0.03)), face = mesh(new T.PlaneGeometry(0.78, 0.195).rotateY(e * Math.PI / 2), mat.name, x + e * 0.0525, 2.13, 0);
    face.castShadow = false; g.add(face);
    for (const s of [1, -1]) {
      g.add(rod('x', 0.066, 0.05, mat.amber, x + e * 0.05, 2.13, s * 0.49), rod('x', 0.066, 0.05, s > 0 ? mat.flashA : mat.flashB, x + e * 0.05, 2.13, s * 0.65));
    }
    return g;
  };

  const body = () => {
    const g = new T.Group();
    for (const s of [1, -1]) {
      g.add(sided(s, [[BACK, LOW, 0.04], [BACK, 1.32, 0.01], [0.63, 1.32, 0.02], [0.63, 0.7, 0.05], [1.39, 0.7, 0.05], [1.39, 1.32, 0.02], [1.85, 1.3, 0.3], [2.6, 1.18, 0.14], [2.79, 1.02, 0.12], [2.79, 0.66, 0.05], [2.73, 0.62, 0.03],
        ...arch(AXLES[0], 0.62, LOW), ...arch(AXLES[1], LOW, LOW)].reverse(), 0.8, 0.952, mat.paint, 0.022));
      for (const [x, y0] of [[AXLES[0], 0.62], [AXLES[1], LOW]]) {
        g.add(tube(arch(x, y0, LOW).map(([a, y]) => { const p = sculpt([a, y, 0.94]); return [p[0], p[1], p[2] * s]; }), 0.028, mat.dark, false));
        g.add(rod('z', 0.2, 0.05, mat.steel, x, R, s * 0.62), rod('z', 0.09, 0.14, mat.chrome, x, R, s * 0.68), block(0.4, 0.05, 0.09, mat.steel, x, 0.545, s * 0.33));
        for (let k = 0; k < 5; k++) g.add(rod('z', 0.018, 0.08, mat.chrome, x + 0.14 * Math.cos(k * 1.257), R + 0.14 * Math.sin(k * 1.257), s * 0.66));
      }
      // the inside of the arches
      g.add(block(0.95, 0.52, 0.05, mat.dark, 1.42 + D, 0.88, s * 0.58), block(1, 0.03, 0.2, mat.dark, 1.32 + D, 1.02, s * 0.68), block(0.02, 0.42, 0.18, mat.dark, 1.83 + D, 0.82, s * 0.68, 0));
      g.add(block(1.12, 0.5, 0.04, mat.dark, AXLES[1], 0.77, s * 0.58, 0), block(1.12, 0.03, 0.24, mat.dark, AXLES[1], 1.005, s * 0.69, 0));
      for (const x of [-0.55, 0.55]) g.add(block(0.03, 0.42, 0.22, mat.dark, AXLES[1] + x, 0.8, s * 0.69, 0));
      // the frame, and the studs of the bumpers
      g.add(block(5.3, 0.14, 0.12, mat.dark, -0.05, 0.63, s * 0.33, 0.02));
      for (const e of [1, -1]) g.add(block(0.3, 0.12, 0.12, mat.dark, e > 0 ? 2.72 : -2.7, 0.55, s * 0.33, 0.02), rod('x', 0.05, 0.08, mat.yellow, e > 0 ? 2.86 : -2.87, 0.54, s * 0.33));
      // sockets of the lights
      const L = sculpt([2.76, 0.86, s * 0.6]);
      g.add(rod('x', 0.15, 0.05, mat.dark, L[0] + 0.02, L[1], L[2]), rod('x', 0.05, 0.07, mat.yellow, L[0] + 0.03, L[1], L[2]));
      g.add(block(0.02, 0.17, 0.23, mat.steel, BACK - 0.002, 1.16, s * 0.6, 0.01), rod('x', 0.035, 0.04, mat.yellow, BACK - 0.01, 1.16, s * 0.6));
      for (const x of [1.2, 1.65]) g.add(rod('y', 0.07, 0.07, mat.yellow, x + D, 0.66, s * 0.3));
      // black rails along the side
      g.add(block(3.4, 0.035, 0.03, mat.black, -1.12, 1.24, s * 0.953, 0.01), block(3.4, 0.035, 0.03, mat.black, -1.12, 1.05, s * 0.953, 0.01), block(1.5, 0.035, 0.03, mat.black, -0.17, 0.68, s * 0.953, 0.01), block(0.6, 0.035, 0.03, mat.black, -2.51, 0.68, s * 0.953, 0.01));
      g.add(board(LOW, 1.32, s > 0 ? 0.375 : -0.82, s > 0 ? 0.82 : -0.375));
      // a step under the door, the holder of the mirror
      g.add(block(0.6, 0.05, 0.16, mat.black, 1.01, 0.5, s * 0.9, 0.015), rod('y', 0.035, 0.05, mat.yellow, 1.72, 1.325, s * 0.8));
      if (s < 0) for (const y of [1, 1.24]) g.add(block(0.07, 0.05, 0.03, mat.yellow, 0.42, y, -0.96, 0.01));      // where the stop sign goes
    }
    for (const x of AXLES) g.add(rod('z', 0.06, 1.24, mat.steel, x, R, 0));
    g.add(block(0.012, 0.15, 0.36, mat.steel, BACK - 0.001, 0.8, 0.598, 0.005),
      // the floor: narrow between the back wheels
      block(2.62, 0.05, 1.6, mat.floor, 0.28, 0.68, 0), block(1.14, 0.05, 1.14, mat.floor, AXLES[1], 0.68, 0), block(0.72, 0.05, 1.6, mat.floor, -2.45, 0.68, 0), board(LOW + 0.06, 0.7, -0.4, 0.4, mat.black),
      block(0.05, 0.62, 1.5, mat.dark, 0.955 + D, 0.96, 0), block(0.9, 0.04, 1.1, mat.dark, 1.45 + D, 0.62, 0),
      bent(nose([[1.9, 0.62], [2.08, 0.62, 0.03], [2.14, 0.66, 0.05], [2.14, 1.02, 0.12], [1.95, 1.18, 0.14], [1.88, 1.195], [1.88, 1.08], [1.9, 1]]), -0.805, 0.805, mat.paint, 0.015),
      bent(nose([[2.05, 0.72, 0.02], [2.15, 0.72, 0.02], [2.148, 1.02, 0.02], [2.05, 1.02, 0.02]]), -0.36, 0.36, mat.dark, 0.01),
      ...Array.from({ length: 9 }, (_, k) => block(0.012, 0.25, 0.02, mat.steel, 2.15 + D, 0.87, -0.28 + k * 0.07, 0)),
      // the driver's seat stands on rails; the exhaust pipe goes on a stub
      ...[-0.13, 0.13].map(o => block(0.55, 0.03, 0.05, mat.steel, 0.32 + D, 0.715, -0.4 + o)), rod('x', 0.03, 0.3, mat.yellow, -2.62, 0.43, -0.55), block(0.06, 0.12, 0.06, mat.steel, -2.7, 0.49, -0.55, 0.01),
      // dashboard
      bent(nose([[0.96, 0.92], [0.72, 0.94, 0.05], [0.64, 1.1, 0.05], [0.7, 1.28, 0.08], [0.8, 1.31, 0.04], [0.96, 1.31]]), -0.78, 0.78, mat.dark, 0.03),
      bent(nose([[0.8, 1.26], [0.8, 1.315], [0.98, 1.318], [0.98, 1.26]]), -0.79, 0.79, mat.paint, 0.01),
      slant(block(0.02, 0.17, 0.4, mat.steel, 0.649 + D, 1.2, 0.02, 0.02), -0.3), slant(rod('x', 0.045, 0.14, mat.yellow, 0.62 + D, 1.22, -0.4), -0.45));
    for (const z of [-0.52, -0.28]) g.add(slant(rod('x', 0.055, 0.02, mat.white, 0.676 + D, 1.29, z), -0.3));
    return g;
  };

  const old = { engine: build.engine, steer: build.steer, radio: build.radio, plate: build.plate };
  const SIGN = [0.42, 1.12, -1.0], S8 = 0.215;      // the hinge of the stop sign, its size
  const parts = {
    engine: () => shift(old.engine(), 0.2 + D, 0.27),
    steer: () => shift(old.steer(), 0.2 + D, 0.35),
    radio: () => shift(old.radio(), 0.2 + D, 0.35),
    seat: () => shift(seat(0.46, 0, -0.4), 0.3 + D, 0.34),
    plate: () => shift(old.plate(), BACK + 1.984, 0.2, 0.598),
    /* A bench for two, high enough to go over the back wheels. */
    seats(i) {
      const x = BUS_ROWS[i >> 1], s = i % 2 ? -1 : 1, z = s * 0.52;
      return group(block(0.4, 0.12, 0.54, mat.cloth, x + 0.05, 1.09, z, 0.045), slant(block(0.11, 0.58, 0.54, mat.cloth, x - 0.17, 1.33, z, 0.045), 0.1), slant(block(0.13, 0.05, 0.5, mat.seam, x - 0.197, 1.58, z, 0.02), 0.1),
        block(0.34, 0.03, 0.05, mat.steel, x + 0.05, 1.025, s * 0.32, 0.01), rod('y', 0.018, 0.33, mat.chrome, x + 0.18, 0.865, s * 0.32), rod('y', 0.018, 0.33, mat.chrome, x - 0.1, 0.865, s * 0.32));
    },
    hood() {
      const g = group(bent(nose([[0.985, 1.27], [0.985, 1.318, 0.01], [1.25, 1.3, 0.3], [1.872, 1.196, 0.04], [1.872, 1.145, 0.02], [1.25, 1.25, 0.3]]), -0.77, 0.77, mat.paint, 0.016));
      g.add(bent(nose([[1.05, 1.27], [1.05, 1.36, 0.03], [1.3, 1.345, 0.2], [1.78, 1.265, 0.03], [1.78, 1.18]]), -0.24, 0.24, mat.paint, 0.02));
      return g;
    },
    /* The white vault with everything that carries it: the posts between the windows and the wall at the back. */
    roof() {
      const g = group();
      for (const s of [1, -1]) {
        g.add(sided(s, [[1.62, 1.305, 0.02], [1.462, 2.1, 0.03], [BACK, 2.1, 0.03], [BACK, 1.325, 0.01], [0.615, 1.325, 0.01], [0.615, 1.93, 0.05], [1.33, 1.93, 0.07], [1.45, 1.305, 0.01]], 0.84, 0.95, mat.paint, 0.016,
          BUS_WINDOWS.map(x => [[x + 0.595, 1.39, 0.05], [x, 1.39, 0.05], [x, 1.93, 0.05], [x + 0.595, 1.93, 0.05]])));
        const z = (a, b) => s > 0 ? [a, b] : [-b, -a];
        g.add(board(1.325, 2.06, ...z(0.375, 0.47)), board(1.325, 2.06, ...z(0.74, 0.845)), board(1.325, 1.42, ...z(0.46, 0.75)), board(1.87, 2.06, ...z(0.46, 0.75)),
          block(0.012, 0.47, 0.3, mat.glass, BACK + 0.03, 1.645, s * 0.605, 0));
      }
      g.add(board(1.95, 2.06, -0.4, 0.4));
      g.add(bent([[1.51, 1.95, 0.01], [1.49, 2.1, 0.05], [1.36, 2.19, 0.1], [-2.76, 2.19, 0.1], [-2.89, 2.1, 0.05], [-2.89, 2.045, 0.01], [-2.8, 2.045, 0.01], [-2.72, 2.1, 0.03], [1.33, 2.1, 0.03], [1.43, 1.95, 0.01]], -0.955, 0.955, mat.top, 0.018));
      g.add(header(1.545, 1), header(-2.905, -1));
      return g;
    },
    glassF: () => build.glass([1.59, 1.335], [1.472, 1.94]),
    /* A bus window: a black frame and a bar across, as if it could be pushed down. */
    window(i) {
      const s = i < 5 ? 1 : -1, x = BUS_WINDOWS[i % 5], a = x + 0.012, b = x + 0.583, hole = [[b - 0.03, 1.432, 0.03], [a + 0.03, 1.432, 0.03], [a + 0.03, 1.888, 0.03], [b - 0.03, 1.888, 0.03]];
      return group(sided(s, [[a, 1.402, 0.05], [b, 1.402, 0.05], [b, 1.918, 0.05], [a, 1.918, 0.05]], 0.875, 0.93, mat.black, 0.008, [hole]), sided(s, [...hole].reverse(), 0.896, 0.906, mat.glass, 0.002),
        sided(s, [[a + 0.02, 1.665], [b - 0.02, 1.665], [b - 0.02, 1.69], [a + 0.02, 1.69]], 0.885, 0.922, mat.black, 0.004));
    },
    /* One piece with its window (the owner's wish). On the right the door for the children, with two leaves and glass down to the step; on the left the driver's. */
    door(i) {
      const s = i ? -1 : 1, H = sculpt([0.77, 1.14, 0.95]), cw = pts => [...pts].reverse();
      const out = [[0.645, 0.715, 0.05], [1.375, 0.715, 0.05], [1.375, 1.315, 0.01], [1.425, 1.335, 0.01], [1.316, 1.914, 0.05], [0.645, 1.914, 0.04]];
      const panes = i ? [[[0.705, 1.365, 0.04], [1.355, 1.365, 0.04], [1.262, 1.86, 0.05], [0.705, 1.86, 0.04]]]
        : [[0.705, 0.965], [1.035, 1.315]].flatMap(([a, b], k) => [[[a, 0.8, 0.04], [b, 0.8, 0.04], [b, 1.255, 0.04], [a, 1.255, 0.04]], [[a, 1.34, 0.04], [k ? 1.36 : b, 1.34, 0.04], [k ? 1.264 : b, 1.86, 0.04], [a, 1.86, 0.04]]]);
      const g = group(sided(s, out, 0.845, 0.952, mat.paint, 0.018, panes.map(cw)));
      for (const p of panes) {
        const mx = p.reduce((n, q) => n + q[0], 0) / 4, my = p.reduce((n, q) => n + q[1], 0) / 4, inner = p.map(([x, y, r]) => [x + Math.sign(mx - x) * 0.022, y + Math.sign(my - y) * 0.022, r * 0.7]);
        const rim = p.map(([x, y, r]) => [x - Math.sign(mx - x) * 0.006, y - Math.sign(my - y) * 0.006, r]);
        g.add(sided(s, rim, 0.88, 0.925, mat.black, 0.006, [cw(inner)]), sided(s, inner, 0.898, 0.908, mat.glass, 0.002));
      }
      if (i) g.add(sided(s, [[0.7, 0.77, 0.05], [1.32, 0.77, 0.05], [1.32, 1.27, 0.05], [0.7, 1.27, 0.05]], 0.82, 0.86, mat.seat, 0.015), block(0.18, 0.045, 0.035, mat.chrome, H[0], H[1], (H[2] + 0.012) * s, 0.015));
      else g.add(sided(1, [[0.991, 0.74], [1.009, 0.74], [1.009, 1.89], [0.991, 1.89]], 0.945, 0.958, mat.black, 0.004), ...[0.978, 1.022].map(x => block(0.02, 0.26, 0.03, mat.chrome, x, 1.05, 0.965, 0.008)));
      return g;
    },
    /* The door at the back: closed below, a window above. */
    rear() {
      const g = group(board(0.72, 1.4, -0.36, 0.36), board(1.84, 1.935, -0.36, 0.36), board(1.385, 1.855, -0.36, -0.275), board(1.385, 1.855, 0.275, 0.36), bent([[BACK + 0.055, 0.78, 0.01], [BACK + 0.085, 0.78, 0.01], [BACK + 0.085, 1.34, 0.01], [BACK + 0.055, 1.34, 0.01]], -0.3, 0.3, mat.seat, 0.01));
      g.add(block(0.035, 0.05, 0.2, mat.chrome, BACK - 0.022, 1.14, 0.2, 0.012), block(0.02, 0.035, 0.66, mat.black, BACK - 0.006, 0.95, 0, 0.006));
      return g;
    },
    glassR() {
      const x = BACK + 0.012, y0 = 1.405, y1 = 1.835, z = 0.268;
      return group(block(0.012, y1 - y0, 2 * z, mat.glass, x, (y0 + y1) / 2, 0, 0), tube([[x, y0, -z], [x, y0, 0], [x, y0, z], [x, (y0 + y1) / 2, z], [x, y1, z], [x, y1, 0], [x, y1, -z], [x, (y0 + y1) / 2, -z]], 0.018, mat.rubber));
    },
    /* Lies flat on the side, both faces say STOP; it swings out around its front edge. */
    sign() {
      const [hx, y, z] = SIGN, x = hx - 0.06 - S8, eight = (m, r, d) => { const o = mesh(new T.CylinderGeometry(r, r, d, 8, 1).rotateY(Math.PI / 8).rotateX(Math.PI / 2), m, x, y, z); return o; };
      const g = group(eight(mat.white, S8, 0.024), rod('y', 0.018, 0.34, mat.black, hx, y, z)), geo = new T.CircleGeometry(S8 * 0.985, 8, Math.PI / 8);
      const back = mesh(geo, mat.stop, x, y, z + 0.0135), front = mesh(geo.clone().rotateY(Math.PI), mat.stop, x, y, z - 0.0135);
      for (const f of [front, back]) f.castShadow = false;
      g.add(front, back);
      for (const o of [-0.12, 0.12]) g.add(block(0.1, 0.03, 0.03, mat.black, hx - 0.04, y + o * 0.8, z, 0.008), block(0.04, 0.04, 0.05, mat.black, hx, y + o, z + 0.02, 0.01));
      for (const e of [1, -1]) g.add(rod('z', 0.026, 0.05, e > 0 ? mat.flashA : mat.flashB, x, y + e * S8 * 0.7, z));
      return g;
    },
    /* On a long arm in front of the door, so the driver sees the children before the bus. */
    mirror(i) {
      const s = i ? -1 : 1, z = 1.12 * s, x = 1.98;
      return group(tube([[1.72, 1.36, 0.8 * s], [1.74, 1.46, 0.84 * s], [1.86, 1.6, 0.98 * s], [x, 1.66, 1.1 * s]], 0.018, mat.black, false), tube([[1.72, 1.36, 0.8 * s], [1.8, 1.4, 0.88 * s], [x, 1.45, 1.1 * s]], 0.018, mat.black, false),
        block(0.06, 0.36, 0.2, mat.black, x + 0.02, 1.56, z, 0.028), block(0.012, 0.3, 0.155, mat.chrome, x - 0.016, 1.56, z, 0.01));
    },
    grille() {
      const g = group(), bar = (y0, y1, z0, z1, m = mat.chrome) => g.add(bent(nose([[2.12, y0, 0.01], [2.19, y0, 0.012], [2.19, y1, 0.012], [2.12, y1, 0.01]]), z0, z1, m, 0.01));
      bar(0.69, 0.73, -0.4, 0.4); bar(1.01, 1.05, -0.4, 0.4); bar(0.72, 1.02, -0.4, -0.36); bar(0.72, 1.02, 0.36, 0.4);
      for (let k = 0; k < 5; k++) bar(0.755 + k * 0.05, 0.777 + k * 0.05, -0.37, 0.37, mat.black);
      g.add(rod('x', 0.07, 0.03, mat.yellow, 2.195 + D, 0.87, 0));
      return g;
    },
    lamp(i) {
      const L = sculpt([2.76, 0.86, 0.6 * (i ? -1 : 1)]), g = group(rod('x', 0.165, 0.1, mat.chrome, 0, 0, 0, 0.155));
      const lens = mesh(new T.SphereGeometry(0.135, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2), mat.lens, 0.045, 0, 0);
      lens.scale.x = 0.45; g.add(lens);
      return shift(g, L[0] + 0.08, L[1], L[2]);
    },
    bumper(i) {
      if (i) return group(block(0.13, 0.17, 1.8, mat.black, BACK - 0.115, 0.545, 0, 0.04));
      return group(bent(nose([[2.17, 0.42, 0.05], [2.34, 0.42, 0.06], [2.34, 0.63, 0.06], [2.17, 0.63, 0.05]]), -0.97, 0.97, mat.black, 0.04));
    },
    tail: i => group(block(0.07, 0.2, 0.27, mat.tail, BACK - 0.045, 1.16, i ? -0.6 : 0.6, 0.03), block(0.02, 0.05, 0.2, mat.white, BACK - 0.077, 1.11, i ? -0.6 : 0.6, 0.008)),
    pipe: () => group(rod('x', 0.05, 0.5, mat.chrome, -2.8, 0.38, -0.55), rod('x', 0.056, 0.06, mat.steel, -3.05, 0.38, -0.55), rod('x', 0.04, 0.012, mat.dark, -3.083, 0.38, -0.55)),
  };

  return {
    parts: BUS_PARTS, body, build: parts, radius: R, tire: [1.052, 1.1],
    wheels: [1, -1].flatMap(s => AXLES.map(x => [x, R, s * 0.8])),
    hinge: { door: s => [1.385, 1, 0.88 * s], hood: () => [0.985 + D, 1.28, 0], rear: () => [BACK, 1.3, -0.36], sign: () => SIGN },
    /* The red lights by turns while the stop sign is out; t < 0: off. */
    flash(slots, t) {
      const a = t < 0 ? 0 : Math.sin(t * 5.5);
      mat.flashA.emissiveIntensity = 0.15 + 2.2 * Math.max(0, Math.min(1, a * 3)); mat.flashB.emissiveIntensity = 0.15 + 2.2 * Math.max(0, Math.min(1, -a * 3));
    },
  };
}
