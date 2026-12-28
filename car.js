/* The car of the building game, modelled in code: no model files.
   Car space: +x is the front, +y is up, +z is the car's right side; the wheels stand on y = 0.
   Almost everything is a side view (a rounded polygon in x, y) stretched along z. The painted
   parts and the glass then go through sculptCar(), which rounds the whole car in one go, so the
   parts keep fitting each other. */

/* What the child puts on the car, in the order the hint shows it. `needs`: what must be on before.
   A part always comes after what it needs. Each slot: view = where the camera looks from [degrees around,
   degrees up, distance], n = the side it is seen from, and the way it slides in. */
const CAR_PARTS = [
  { id: 'engine', name: 'Engine', needs: [], thumb: [40, 28], slots: [{ view: [38, 42, 5.6], n: [0.3, 0.95, 0] }] },
  { id: 'hood', name: 'Hood', needs: ['engine'], thumb: [40, 35], slots: [{ view: [38, 32, 6.4], n: [0.5, 0.85, 0] }] },
  { id: 'grille', name: 'Grille', needs: [], thumb: [30, 14], slots: [{ view: [20, 14, 5.6], n: [1, 0, 0] }] },
  { id: 'lamp', name: 'Headlight', needs: [], thumb: [35, 12], slots: [{ view: [22, 14, 5.6], n: [1, 0, 0] }, { view: [-22, 14, 5.6], n: [1, 0, 0] }] },
  { id: 'steer', name: 'Steering wheel', needs: [], thumb: [155, 25], slots: [{ view: [150, 44, 5.6], n: [-0.6, 0.8, 0] }] },
  { id: 'radio', name: 'Radio', needs: [], thumb: [155, 18], slots: [{ view: [155, 44, 5.2], n: [-0.6, 0.8, 0] }] },
  { id: 'seat', name: 'Seat', needs: [], thumb: [45, 25], slots: [{ view: [55, 46, 5.8], n: [0, 1, 0] }, { view: [55, 46, 5.8], n: [0, 1, 0] }] },
  { id: 'bench', name: 'Back seat', needs: [], thumb: [40, 25], slots: [{ view: [50, 46, 5.8], n: [0, 1, 0] }] },
  { id: 'roof', name: 'Roof', needs: ['steer', 'radio', 'seat', 'bench'], thumb: [50, 22], slots: [{ view: [52, 24, 7.2], n: [0, 1, 0] }] },
  { id: 'glassF', name: 'Front window', needs: ['roof'], thumb: [35, 25], slots: [{ view: [30, 26, 6.4], n: [0.75, 0.65, 0] }] },
  { id: 'glassR', name: 'Back window', needs: ['roof'], thumb: [145, 25], slots: [{ view: [150, 26, 6.4], n: [-0.75, 0.65, 0] }] },
  { id: 'glassQ', name: 'Side window', needs: ['roof'], thumb: [80, 8], slots: [{ view: [98, 18, 5.8], n: [0, 0, 1] }, { view: [-98, 18, 5.8], n: [0, 0, -1] }] },
  { id: 'door', name: 'Door', needs: ['roof'], thumb: [65, 12], slots: [{ view: [68, 16, 6.4], n: [0, 0, 1] }, { view: [-68, 16, 6.4], n: [0, 0, -1] }] },
  // these two are on the door and swing with it
  { id: 'glassS', name: 'Side window', needs: ['door'], swings: 'door', thumb: [80, 8], slots: [{ view: [72, 18, 5.8], n: [0, 0, 1] }, { view: [-72, 18, 5.8], n: [0, 0, -1] }] },
  { id: 'mirror', name: 'Mirror', needs: ['door'], swings: 'door', thumb: [140, 12], slots: [{ view: [66, 18, 5.4], n: [0, 0.3, 0.95] }, { view: [-66, 18, 5.4], n: [0, 0.3, -0.95] }] },
  { id: 'toolbox', name: 'Toolbox', needs: [], thumb: [140, 25], slots: [{ view: [150, 44, 5.6], n: [-0.3, 0.95, 0] }] },
  { id: 'trunk', name: 'Trunk', needs: ['toolbox'], thumb: [145, 30], slots: [{ view: [148, 32, 6], n: [-0.6, 0.8, 0] }] },
  { id: 'tail', name: 'Tail light', needs: [], thumb: [140, 15], slots: [{ view: [158, 14, 5.6], n: [-1, 0, 0] }, { view: [-158, 14, 5.6], n: [-1, 0, 0] }] },
  { id: 'plate', name: 'License plate', needs: [], thumb: [160, 10], slots: [{ view: [165, 14, 5.4], n: [-1, 0, 0] }] },
  { id: 'bumper', name: 'Bumper', needs: [], thumb: [40, 25], slots: [{ view: [28, 14, 6], n: [1, 0, 0] }, { view: [152, 14, 6], n: [-1, 0, 0] }] },
  { id: 'wheel', name: 'Wheel', needs: [], thumb: [65, 12], slots: [
    { view: [62, 10, 6.6], n: [0, 0, 1] }, { view: [62, 10, 6.6], n: [0, 0, 1] },
    { view: [-62, 10, 6.6], n: [0, 0, -1] }, { view: [-62, 10, 6.6], n: [0, 0, -1] }] },
];

/* Geometry helpers, for the car and for the garage and the road around it. */
function modelKit(T, { curve = 7, soft = 3 } = {}) {      // curve, soft: into how many pieces round corners and edges are cut; the factory takes fewer
  /* A polygon with rounded corners: [x, y, corner radius]. */
  const trace = (path, pts) => {
    const n = pts.length;
    pts.forEach(([x, y, r = 0], i) => {
      const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n];
      const la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
      const p = [x + (ax - x) * ra / la, y + (ay - y) * ra / la], q = [x + (bx - x) * rb / lb, y + (by - y) * rb / lb];
      if (i) path.lineTo(...p); else path.moveTo(...p);
      if (r) path.quadraticCurveTo(x, y, ...q);
    });
    path.closePath();
    return path;
  };
  /* The polygon stretched from z0 to z1, with soft edges. */
  const slab = (pts, z0, z1, bevel = 0.02, holes = []) => {
    const s = trace(new T.Shape(), pts);
    for (const h of holes) s.holes.push(trace(new T.Path(), h));
    const g = new T.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: soft, curveSegments: curve });
    return g.translate(0, 0, z0 + bevel);
  };
  /* A soft box around its middle. */
  const box = (w, h, d, r = 0.03) => !r ? new T.BoxGeometry(w, h, d) : slab([[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]], -d / 2, d / 2, Math.min(r, d / 2.2) * 0.8);

  /* Cuts long triangles so that a bent surface comes out smooth. Every edge is cut in its
     middle, so neighbours still meet. */
  const refine = (g, max) => {
    const p = (g.index ? g.toNonIndexed() : g).attributes.position.array, stack = [], out = [];
    for (let i = 0; i < p.length; i += 9) stack.push(Array.from(p.subarray(i, i + 9)));
    while (stack.length) {
      const t = stack.pop(), d = [0, 3, 6].map(a => { const b = (a + 3) % 9; return Math.hypot(t[a] - t[b], t[a + 1] - t[b + 1], t[a + 2] - t[b + 2]); });
      const m = Math.max(...d);
      if (m <= max) { out.push(...t); continue; }
      const a = d.indexOf(m) * 3, b = (a + 3) % 9, c = (a + 6) % 9, A = t.slice(a, a + 3), B = t.slice(b, b + 3), C = t.slice(c, c + 3), M = A.map((v, i) => (v + B[i]) / 2);
      stack.push([...A, ...M, ...C], [...M, ...B, ...C]);
    }
    return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(out, 3));
  };
  /* Smooth shading, except over edges sharper than the crease. */
  const smooth = (g, crease = 0.7) => {
    const p = g.attributes.position.array, n = p.length / 9, face = [], at = new Map(), out = new Float32Array(p.length), lim = Math.cos(crease);
    const key = i => `${Math.round(p[i] * 5e3)},${Math.round(p[i + 1] * 5e3)},${Math.round(p[i + 2] * 5e3)}`;
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), keys = [];
    for (let f = 0; f < n; f++) {
      a.fromArray(p, f * 9); b.fromArray(p, f * 9 + 3).sub(a); c.fromArray(p, f * 9 + 6).sub(a);
      const v = new T.Vector3().crossVectors(b, c);
      face.push({ v, u: v.clone().normalize() });
      for (let k = 0; k < 3; k++) { const q = key(f * 9 + k * 3); keys.push(q); if (!at.has(q)) at.set(q, []); at.get(q).push(f); }
    }
    for (let i = 0; i < n * 3; i++) {
      const me = face[i / 3 | 0];
      a.set(0, 0, 0);
      for (const f of at.get(keys[i])) if (face[f].u.dot(me.u) > lim) a.add(face[f].v);
      a.normalize().toArray(out, i * 3);
    }
    return g.setAttribute('normal', new T.BufferAttribute(out, 3));
  };
  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = !m.transparent; o.receiveShadow = true;
    return o;
  };
  const group = (...list) => { const g = new T.Group(); if (list.length) g.add(...list); return g; };
  const std = (color, roughness = 0.6, metalness = 0, more = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
  /* Joins the meshes of a finished group that share a material: far fewer things to draw. */
  const merge = g => {
    g.updateMatrixWorld(true);
    const back = g.matrixWorld.clone().invert(), sets = new Map(), old = [];
    g.traverse(o => {
      if (!o.isMesh) return;
      const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld.clone().premultiply(back)), k = o.material.uuid + o.castShadow;
      if (!sets.has(k)) sets.set(k, { o, list: [] });
      sets.get(k).list.push(geo); old.push(o);
    });
    g.clear();
    for (const { o, list } of sets.values()) {
      const out = new T.BufferGeometry();
      for (const a of o.material.map ? ['position', 'normal', 'uv'] : ['position', 'normal']) {
        const all = new Float32Array(list.reduce((n, x) => n + x.attributes[a].array.length, 0));
        let at = 0;
        for (const x of list) { all.set(x.attributes[a].array, at); at += x.attributes[a].array.length; }
        out.setAttribute(a, new T.BufferAttribute(all, a === 'uv' ? 2 : 3));
      }
      const m = mesh(out, o.material);
      m.castShadow = o.castShadow;
      g.add(m);
    }
    return g;
  };
  return { slab, box, refine, smooth, mesh, group, std, merge };
}

const WHEEL_R = 0.4, AXLE = 1.21, ARCH_R = 0.47;

/* The round shape of the whole car: narrower at the top and at both ends, bulging hood and roof. */
function sculptCar([x, y, z]) {
  const e = Math.max(0, (Math.abs(x) - 1.1) / 0.9);
  const crown = Math.max(0, Math.min(1, (y - 0.72) / 0.25)) * 0.055 * (1 - Math.min(1, (z / 0.9) ** 2));
  let w = (1 - 0.1 * e * e) * (1 - 0.35 * (Math.min(y, 0.98) - 0.7) ** 2);
  if (y > 0.98) w *= 1 - 0.36 * (y - 0.98);
  return [x - Math.sign(x) * 0.2 * e * z * z, y + crown, z * w];
}

/* Three letters and three digits. Without vowels and a few more letters no word can come out. */
function randomPlate() {
  const pick = s => s[Math.random() * s.length | 0], abc = 'BCDGHJLMNPRSVWXYZ';
  return pick(abc) + pick(abc) + pick(abc) + ' ' + pick('123456789') + pick('0123456789') + pick('0123456789');
}

/* Puts a model together: the car, the dump truck of truck.js, the school bus of bus.js or the airplane of plane.js. */
function makeCar(T, kit, model) {
  const sculpt = { truck: sculptTruck, bus: sculptBus, plane: sculptPlane }[model] || sculptCar;
  const { slab, box, refine, smooth, mesh, group, std, merge } = kit;
  const mat = {
    paint: new T.MeshPhysicalMaterial({ color: '#dfe5ec', roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07 }),
    chrome: std('#eef2f6', 0.16, 1), steel: std('#aab3bf', 0.38, 0.85),
    dark: std('#353a47', 0.75), rubber: std('#25262d', 0.82), seat: std('#d9853b', 0.62), seam: std('#f6d9a8', 0.6),
    red: std('#e2342b', 0.35), yellow: std('#ffc928', 0.4), blue: std('#2f7de0', 0.4), white: std('#fff', 0.5),
    glass: std('#a5dcfa', 0.04, 0.1, { transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide }),
    lens: std('#fffbe8', 0.12, 0, { emissive: '#fff0b0', emissiveIntensity: 0.12 }),
    tail: std('#e0201c', 0.2, 0, { emissive: '#ff1a10', emissiveIntensity: 0.15 }),
    screen: std('#0f3a4c', 0.2, 0, { emissive: '#37e0d0', emissiveIntensity: 0.75 }),
  };

  /* The number is painted on a canvas: white, a red name on top, dark blue signs, as in California. */
  const sign = document.createElement('canvas');
  sign.width = 512; sign.height = 220;
  const paper = new T.CanvasTexture(sign);
  paper.colorSpace = T.SRGBColorSpace; paper.anisotropy = 8;
  mat.plate = new T.MeshStandardMaterial({ map: paper, roughness: 0.45 });
  const setPlate = text => {
    const c = sign.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 220);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#c8202f'; c.font = 'italic 700 50px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive'; c.fillText('California', 256, 54, 300);
    c.fillStyle = '#1b2f7d'; c.font = '700 150px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; c.fillText(text, 256, 192, 470);
    paper.needsUpdate = true;
  };

  /* A slab bent to the shape of the car. */
  const bent = (pts, z0, z1, m, bevel, holes) => {
    const g = refine(slab(pts, z0, z1, bevel, holes), 0.17), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...sculpt([p.getX(i), p.getY(i), p.getZ(i)]));
    return mesh(smooth(g), m);
  };
  const sided = (s, pts, z0, z1, m, bevel, holes) => s > 0 ? bent(pts, z0, z1, m, bevel, holes) : bent(pts, -z1, -z0, m, bevel, holes);
  const tube = (pts, r, m, closed = true) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'catmullrom', 0.08), pts.length * 10, r, 8, closed), m);
  /* A cylinder along x, y or z. */
  const rod = (axis, r, len, m, x, y, z, r2 = r) => {
    const g = new T.CylinderGeometry(r2, r, len, 28);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    return mesh(g, m, x, y, z);
  };
  const block = (w, h, d, m, x, y, z, r) => mesh(box(w, h, d, r), m, x, y, z);
  /* The edge of a wheel arch. sculpt() pulls the ends of the car in, so the points are moved out
     first: on the finished car the arch is a true circle around the axle. */
  const unpull = x => { const k = 0.2 * 0.97 ** 2 / 0.9, a = Math.abs(x); return a <= 1.1 ? x : Math.sign(x) * (a - 1.1 * k) / (1 - k); };
  const arch = (cx, from, to) => Array.from({ length: 21 }, (_, i) => { const a = from + (to - from) * i / 20; return [unpull(cx + ARCH_R * Math.cos(a)), WHEEL_R + ARCH_R * Math.sin(a)]; });
  const IN = AXLE - ARCH_R, FAR = unpull(AXLE + ARCH_R);

  /* ---------- the bare body ---------- */

  const slant = (o, a) => { o.rotation.z = a; return o; };
  const carBody = () => {
  const body = new T.Group();
  for (const s of [1, -1]) {
    body.add(sided(s, [
      [-1.9, 0.3, 0.05], [-1.98, 0.42, 0.06], [-1.98, 0.86, 0.1], [-1.9, 0.98, 0.08], [-0.49, 0.98, 0.02], [-0.49, 0.41, 0.05], [0.67, 0.41, 0.05],
      [0.67, 1, 0.02], [1.25, 0.985, 0.3], [1.74, 0.88, 0.12], [1.98, 0.72, 0.14], [1.98, 0.42, 0.08], [1.9, 0.3, 0.05],
      [FAR, 0.3], ...arch(AXLE, 0, Math.PI), [IN, 0.3], [-IN, 0.3], ...arch(-AXLE, 0, Math.PI), [-FAR, 0.3]], 0.79, 0.98, mat.paint, 0.025));
    // dark lips around the wheels, and the stubs the wheels go on
    for (const cx of [AXLE, -AXLE]) {
      body.add(block(0.02, 0.42, 0.16, mat.dark, Math.sign(cx) * 1.668, 0.52, s * 0.672, 0));      // closes the arch towards the bumper
      body.add(tube(arch(cx, -0.1, Math.PI + 0.1).map(([x, y]) => { const p = sculpt([x, y, 0.965]); return [p[0], p[1], p[2] * s]; }), 0.028, mat.dark, false));
      body.add(rod('z', 0.2, 0.05, mat.steel, cx, WHEEL_R, s * 0.62), rod('z', 0.09, 0.14, mat.chrome, cx, WHEEL_R, s * 0.68));
      for (let k = 0; k < 5; k++) body.add(rod('z', 0.018, 0.08, mat.chrome, cx + 0.14 * Math.cos(k * 1.257), WHEEL_R + 0.14 * Math.sin(k * 1.257), s * 0.66));
    }
    body.add(block(0.9, 0.52, 0.05, mat.dark, 1.2, 0.57, s * 0.58), block(0.84, 0.03, 0.22, mat.dark, 1.17, 0.868, s * 0.69));
    body.add(block(1.02, 0.56, 0.05, mat.dark, -1.23, 0.6, s * 0.58), block(0.98, 0.03, 0.2, mat.dark, -1.21, 0.868, s * 0.68));
    // sockets of the lights
    const L = sculpt([1.95, 0.64, s * 0.6]), R = sculpt([-1.975, 0.6, s * 0.6]);
    body.add(rod('x', 0.15, 0.05, mat.dark, L[0] + 0.005, L[1], L[2]), rod('x', 0.05, 0.07, mat.yellow, L[0] + 0.01, L[1], L[2]));
    body.add(block(0.05, 0.15, 0.23, mat.dark, R[0] + 0.012, R[1], R[2], 0.02), rod('x', 0.035, 0.06, mat.yellow, R[0] - 0.005, R[1], R[2]));
    // studs for the bumpers
    for (const e of [1, -1]) body.add(rod('x', 0.05, 0.1, mat.yellow, e * 1.96, 0.4, s * 0.45));
  }
  body.add(
    bent([[1.8, 0.3], [1.9, 0.3, 0.05], [1.98, 0.42, 0.06], [1.98, 0.72, 0.14], [1.74, 0.865, 0.1], [1.68, 0.87], [1.68, 0.76], [1.8, 0.7]], -0.795, 0.795, mat.paint, 0.015),
    bent([[-1.8, 0.3], [-1.9, 0.3, 0.05], [-1.98, 0.42, 0.06], [-1.98, 0.725, 0.01], [-1.9, 0.725, 0.01], [-1.9, 0.38], [-1.8, 0.38]], -0.795, 0.795, mat.paint, 0.015),
    bent([[-1.02, 0.92], [-1.02, 0.98], [-1.43, 0.98, 0.01], [-1.43, 0.92]], -0.795, 0.795, mat.paint, 0.015),
    // the radiator, behind the grille; the place of the license plate; the trunk floor
    bent([[1.9, 0.56, 0.02], [1.988, 0.56, 0.02], [1.986, 0.73, 0.02], [1.9, 0.73, 0.02]], -0.34, 0.34, mat.dark, 0.01),
    ...Array.from({ length: 9 }, (_, k) => block(0.012, 0.14, 0.02, mat.steel, 1.986, 0.645, -0.28 + k * 0.07, 0)),
    block(0.012, 0.15, 0.36, mat.dark, -1.984, 0.6, 0, 0.005), ...[-0.15, 0.15].map(z => rod('x', 0.018, 0.02, mat.yellow, -1.992, 0.6, z)),
    block(0.8, 0.04, 1.14, mat.dark, -1.44, 0.4, 0),
    // floor, wall behind the engine, wall behind the back seat
    block(3.5, 0.06, 1.2, mat.dark, 0, 0.32, 0), block(1.45, 0.06, 1.66, mat.dark, 0, 0.33, 0),
    block(0.05, 0.6, 1.5, mat.dark, 0.74, 0.62, 0), block(0.05, 0.6, 1.5, mat.dark, -1.03, 0.62, 0),
    // engine mounts: this is where the engine goes
    ...[[1.0, 0.3], [1.0, -0.3], [1.45, 0.3], [1.45, -0.3]].flatMap(([x, z]) => [rod('y', 0.07, 0.07, mat.yellow, x, 0.38, z)]),
    // rails and a yellow bolt under each seat
    ...[[0.02, 0.4], [0.02, -0.4]].flatMap(([x, z]) => [block(0.55, 0.03, 0.05, mat.steel, x, 0.375, z - 0.13), block(0.55, 0.03, 0.05, mat.steel, x, 0.375, z + 0.13)]),
    block(0.05, 0.03, 1, mat.steel, -0.62, 0.375, 0),
    // dashboard with a hole for the radio and a stub for the steering wheel
    bent([[0.76, 0.6], [0.52, 0.62, 0.05], [0.44, 0.78, 0.05], [0.5, 0.96, 0.08], [0.6, 0.99, 0.04], [0.76, 0.99]], -0.78, 0.78, mat.dark, 0.03),
    bent([[0.6, 0.94], [0.6, 0.995], [0.78, 0.998], [0.78, 0.94]], -0.785, 0.785, mat.paint, 0.01),
  );
  body.add(slant(block(0.02, 0.17, 0.4, mat.steel, 0.449, 0.845, 0.02, 0.02), -0.3), slant(rod('x', 0.045, 0.14, mat.yellow, 0.42, 0.86, -0.4), -0.45));
  for (const z of [-0.52, -0.28]) body.add(slant(rod('x', 0.055, 0.02, mat.white, 0.476, 0.925, z), -0.3));
  return body;
  };

  /* ---------- the parts ---------- */

  const seat = (w, x, z, big) => {
    const g = group();
    const cushion = (pts, d, m, r) => mesh(smooth(refine(slab(pts, z - d / 2, z + d / 2, r), 0.2)), m);
    g.add(cushion([[x - 0.24, 0.39, 0.05], [x + 0.27, 0.39, 0.05], [x + 0.29, 0.58, 0.09], [x - 0.24, 0.55, 0.05]], w, mat.seat, 0.05));
    g.add(cushion([[x - 0.27, 0.44, 0.06], [x - 0.12, 0.5, 0.05], [x - 0.22, 1.03, 0.07], [x - 0.36, 1.03, 0.07]], w, mat.seat, 0.05));
    for (const o of big ? [-0.33, 0.33] : [0]) {
      g.add(cushion([[x - 0.38, 1.07, 0.05], [x - 0.25, 1.07, 0.05], [x - 0.27, 1.24, 0.06], [x - 0.38, 1.24, 0.06]], 0.24, mat.seat, 0.04).translateZ(o));
      for (const k of [-0.05, 0.05]) g.add(rod('y', 0.012, 0.1, mat.chrome, x - 0.31, 1.06, z + o + k));
    }
    // light stripes
    for (const o of big ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.09, 0.09]) g.add(slant(block(0.36, 0.012, 0.018, mat.seam, x + 0.04, 0.572, z + o, 0.004), 0.05), slant(block(0.012, 0.36, 0.018, mat.seam, x - 0.163, 0.8, z + o, 0.004), 0.187));
    return g;
  };

  const build = {
    engine() {
      const g = group(block(0.62, 0.26, 0.42, mat.steel, 1.2, 0.54, 0, 0.05), block(0.5, 0.1, 0.34, mat.dark, 1.2, 0.41, 0));
      for (const s of [1, -1]) {
        const head = group(block(0.6, 0.13, 0.2, mat.red, 0, 0, 0, 0.04));
        for (let k = 0; k < 3; k++) head.add(rod('y', 0.032, 0.05, mat.chrome, -0.19 + k * 0.19, 0.08, 0));
        head.position.set(1.2, 0.69, s * 0.18); head.rotation.x = s * 0.45;
        g.add(head);
        for (let k = 0; k < 3; k++) { const x = 1.01 + k * 0.19; g.add(tube([[x, 0.62, s * 0.24], [x, 0.6, s * 0.36], [x, 0.44, s * 0.4]], 0.032, mat.chrome, false)); }
      }
      g.add(rod('y', 0.15, 0.09, mat.blue, 1.16, 0.81, 0), rod('y', 0.155, 0.02, mat.chrome, 1.16, 0.865, 0), rod('y', 0.03, 0.04, mat.chrome, 1.16, 0.89, 0));
      g.add(rod('x', 0.12, 0.05, mat.yellow, 1.54, 0.55, 0), rod('x', 0.045, 0.08, mat.chrome, 1.55, 0.55, 0), rod('x', 0.06, 0.05, mat.yellow, 1.54, 0.72, 0.13));
      const a = [1.54, 0.67, -0.03], b = [1.54, 0.79, 0.13];
      g.add(tube([a, [1.54, 0.7, 0.06], b, [1.54, 0.74, 0.2], [1.54, 0.55, 0.13], [1.54, 0.42, 0], [1.54, 0.5, -0.12]], 0.014, mat.rubber));
      return g;
    },
    hood() {
      const g = group(bent([[0.785, 0.95], [0.785, 0.998, 0.01], [1.25, 0.985, 0.3], [1.675, 0.893, 0.04], [1.675, 0.84, 0.02], [1.25, 0.93, 0.3]], -0.785, 0.785, mat.paint, 0.016));
      for (const z of [-0.32, 0.32]) g.add(bent([[0.9, 0.95], [0.9, 1.012, 0.02], [1.25, 1.003, 0.3], [1.55, 0.942, 0.02], [1.55, 0.88]], z - 0.05, z + 0.05, mat.paint, 0.016));
      return g;
    },
    steer() {
      const g = group(mesh(new T.TorusGeometry(0.19, 0.03, 14, 40).rotateY(Math.PI / 2), mat.rubber), rod('x', 0.065, 0.06, mat.red, -0.01, 0, 0, 0.05), rod('x', 0.03, 0.1, mat.steel, 0.05, 0, 0));
      for (const a of [Math.PI / 2, Math.PI * 7 / 6, -Math.PI / 6]) { const o = block(0.022, 0.15, 0.04, mat.steel, 0, 0.11 * Math.sin(a), 0.11 * Math.cos(a), 0.008); o.rotation.x = Math.PI / 2 - a; g.add(o); }
      g.position.set(0.32, 0.92, -0.4); g.rotation.z = -0.45;
      return group(g);
    },
    radio() {
      const g = group(block(0.09, 0.2, 0.44, mat.blue, 0, 0, 0, 0.025), block(0.02, 0.075, 0.2, mat.screen, -0.044, 0.035, 0, 0.008));
      for (const s of [1, -1]) g.add(rod('x', 0.045, 0.05, mat.chrome, -0.06, 0.025, s * 0.158), rod('x', 0.016, 0.02, mat.red, -0.088, 0.025, s * 0.158));
      [mat.red, mat.yellow, mat.white, mat.yellow, mat.red].forEach((m, k) => g.add(block(0.025, 0.032, 0.045, m, -0.048, -0.055, -0.12 + k * 0.06, 0.008)));
      g.position.set(0.42, 0.85, 0.02); g.rotation.z = -0.3;
      return group(g);
    },
    seat: i => seat(0.46, 0, i ? -0.4 : 0.4),
    bench: () => seat(1.1, -0.64, 0, true),
    roof() {
      const g = group();
      for (const s of [1, -1]) {
        // the front edge runs down to the body and stops there: the doorway is open from sill to roof
        g.add(sided(s, [[0.77, 0.985, 0.02], [0.23, 1.55, 0.14], [-0.8, 1.56, 0.2], [-1.46, 0.985, 0.02], [-0.48, 0.985, 0.01], [-0.48, 1.475, 0.05], [0.17, 1.47, 0.07], [0.635, 0.985, 0.01]], 0.82, 0.915, mat.paint, 0.02, [
          [[-0.57, 1.035, 0.03], [-1.24, 1.035, 0.04], [-0.76, 1.47, 0.08], [-0.57, 1.475, 0.04]]]));
      }
      g.add(bent([[0.3, 1.47, 0.02], [0.22, 1.555, 0.05], [-0.3, 1.59, 0.5], [-0.8, 1.56, 0.08], [-0.89, 1.475, 0.02], [-0.8, 1.49, 0.05], [-0.3, 1.53, 0.5], [0.2, 1.495, 0.05]], -0.905, 0.905, mat.paint, 0.022));
      return g;
    },
    glass(a, b) {      // from the bottom edge to the top edge, with a rubber seal
      const w = 0.825, len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / len * 0.008, ny = (b[0] - a[0]) / len * 0.008, rim = [];
      const at = (t, z) => { const p = sculpt([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z]); return p; };
      for (let k = 0; k <= 8; k++) rim.push(at(0, -w + 2 * w * k / 8));
      for (let k = 1; k < 4; k++) rim.push(at(k / 4, w));
      for (let k = 0; k <= 8; k++) rim.push(at(1, w - 2 * w * k / 8));
      for (let k = 3; k > 0; k--) rim.push(at(k / 4, -w));
      return group(bent([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], -w, w, mat.glass, 0.002), tube(rim, 0.02, mat.rubber));
    },
    glassF: () => build.glass([0.735, 1.02], [0.29, 1.5]),
    glassR: () => build.glass([-1.41, 1.02], [-0.87, 1.5]),
    /* A flat side window with a rubber edge. */
    pane(i, pts, z) {
      const s = i ? -1 : 1, rim = [];
      pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; for (let t = 0; t < 5; t++) { const p = sculpt([a[0] + (b[0] - a[0]) * t / 5, a[1] + (b[1] - a[1]) * t / 5, z]); rim.push([p[0], p[1], p[2] * s]); } });
      return group(sided(s, pts, z - 0.006, z + 0.006, mat.glass, 0.002), tube(rim, 0.014, mat.rubber));
    },
    glassQ: i => build.pane(i, [[-0.565, 1.03], [-1.25, 1.03], [-0.765, 1.478], [-0.565, 1.48]], 0.872),
    glassS: i => build.pane(i, [[0.585, 0.995], [-0.465, 0.995], [-0.465, 1.46], [0.165, 1.455]], 0.872),
    mirror(i) {
      const s = i ? -1 : 1, M = sculpt([0.47, 1.0, 1.02]);
      const mirror = mesh(new T.SphereGeometry(0.095, 24, 16), mat.paint, M[0], M[1] + 0.05, (M[2] + 0.04) * s);
      mirror.scale.set(0.6, 0.8, 1);
      const face = rod('x', 0.066, 0.012, mat.chrome, M[0] - 0.052, M[1] + 0.05, (M[2] + 0.04) * s);
      face.scale.set(1, 0.85, 1.05);
      const arm = rod('z', 0.022, 0.16, mat.dark, M[0], M[1] + 0.01, (M[2] - 0.05) * s);
      return group(mirror, face, arm);
    },
    door(i) {
      const s = i ? -1 : 1, H = sculpt([-0.33, 0.82, 0.985]);
      return group(
        sided(s, [[-0.475, 0.425, 0.05], [0.655, 0.425, 0.05], [0.655, 0.978, 0.03], [-0.475, 0.978, 0.03]], 0.8, 0.982, mat.paint, 0.03),
        sided(s, [[-0.42, 0.48, 0.05], [0.6, 0.48, 0.05], [0.6, 0.92, 0.05], [-0.42, 0.92, 0.05]], 0.775, 0.82, mat.seat, 0.015),
        block(0.2, 0.045, 0.035, mat.chrome, H[0], H[1], (H[2] + 0.012) * s, 0.015));
    },
    grille() {
      const g = group();      // a frame with bars, open to the radiator
      const bar = (y0, y1, z0, z1, m) => g.add(bent([[1.965, y0, 0.01], [2.022, y0, 0.012], [2.02, y1, 0.012], [1.965, y1, 0.01]], z0, z1, m, 0.01));
      bar(0.535, 0.57, -0.39, 0.39, mat.chrome); bar(0.725, 0.76, -0.39, 0.39, mat.chrome);
      bar(0.56, 0.735, -0.39, -0.35, mat.chrome); bar(0.56, 0.735, 0.35, 0.39, mat.chrome);
      for (const y of [0.598, 0.636, 0.674]) bar(y, y + 0.02, -0.36, 0.36, mat.chrome);
      g.add(rod('x', 0.055, 0.03, mat.red, 2.025, 0.65, 0));
      return g;
    },
    bumper(i) {
      const e = i ? -1 : 1, pts = [[1.94, 0.33, 0.05], [2.09, 0.33, 0.06], [2.09, 0.47, 0.06], [1.94, 0.47, 0.05]].map(([x, y, r]) => [x * e, y, r]);
      return group(bent(e > 0 ? pts : pts.reverse(), -0.93, 0.93, mat.chrome, 0.05));
    },
    tail(i) {
      const R = sculpt([-1.975, 0.6, 0.6 * (i ? -1 : 1)]);
      return group(block(0.07, 0.18, 0.27, mat.tail, R[0] - 0.03, R[1], R[2], 0.03), block(0.02, 0.05, 0.2, mat.white, R[0] - 0.062, R[1] - 0.045, R[2], 0.008));
    },
    plate() {
      const face = mesh(new T.PlaneGeometry(0.386, 0.166).rotateY(-Math.PI / 2), mat.plate, -2.0165, 0.6, 0);
      face.castShadow = false;
      const g = group(block(0.022, 0.18, 0.4, mat.white, -2.004, 0.6, 0, 0.012), face);
      for (const z of [-0.13, 0.13]) g.add(rod('x', 0.008, 0.008, mat.steel, -2.018, 0.668, z));
      return g;
    },
    toolbox() {
      const x = -1.5, g = group(block(0.36, 0.2, 0.7, mat.red, x, 0.53, 0, 0.03), block(0.37, 0.07, 0.71, mat.yellow, x, 0.655, 0, 0.03));
      g.add(tube([[x, 0.68, -0.17], [x, 0.77, -0.14], [x, 0.77, 0.14], [x, 0.68, 0.17]], 0.02, mat.dark, false));
      for (const z of [-0.22, 0.22]) g.add(block(0.03, 0.09, 0.07, mat.chrome, x - 0.185, 0.625, z, 0.01));
      return g;
    },
    trunk() {
      return group(bent([[-1.445, 0.925], [-1.445, 0.98, 0.01], [-1.9, 0.98, 0.08], [-1.98, 0.86, 0.1], [-1.98, 0.738, 0.01], [-1.925, 0.738, 0.01], [-1.925, 0.85, 0.08], [-1.87, 0.925, 0.06]], -0.785, 0.785, mat.paint, 0.016),
        block(0.03, 0.03, 0.26, mat.chrome, -1.995, 0.78, 0, 0.01));
    },
    lamp(i) {
      const L = sculpt([1.95, 0.64, 0.6 * (i ? -1 : 1)]), g = group(rod('x', 0.165, 0.09, mat.chrome, 0, 0, 0, 0.155));
      const lens = mesh(new T.SphereGeometry(0.135, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2), mat.lens, 0.04, 0, 0);
      lens.scale.x = 0.45;
      g.add(lens);
      g.position.set(L[0] + 0.06, L[1], L[2]);
      return group(g);
    },
    wheel(i) {
      const [x, y, z] = own.wheels[i], s = Math.sign(z), g = group(), turn = o => o.rotateX(s * Math.PI / 2);
      const lathe = pts => turn(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 48));
      g.add(mesh(lathe([[0.26, -0.13], [0.34, -0.15], [0.39, -0.135], [0.415, -0.1], [0.42, -0.05], [0.42, 0.05], [0.415, 0.1], [0.39, 0.135], [0.34, 0.15], [0.26, 0.13]]), mat.rubber));
      g.add(mesh(lathe([[0.001, -0.02], [0.2, -0.02], [0.262, -0.13], [0.275, -0.13], [0.275, 0.13], [0.262, 0.14], [0.238, 0.11], [0.225, 0.03], [0.001, 0.03]]), mat.chrome));
      g.add(mesh(lathe([[0.226, 0.035], [0.001, 0.035]].reverse().concat([[0.226, 0.03]])), mat.dark));
      for (let k = 0; k < 5; k++) { const o = block(0.2, 0.075, 0.05, mat.chrome, 0.13 * Math.cos(k * 1.257), 0.13 * Math.sin(k * 1.257), s * 0.065, 0.02); o.rotation.z = k * 1.257; g.add(o); }
      g.add(rod('z', 0.065, 0.06, mat.red, 0, 0, s * 0.09));
      // tread
      for (let k = 0; k < 30; k++) { const o = block(0.03, 0.045, 0.21, mat.rubber, 0.412 * Math.cos(k * Math.PI / 15), 0.412 * Math.sin(k * Math.PI / 15), 0, 0); o.rotation.z = k * Math.PI / 15; g.add(o); }
      g.scale.set(own.tire[0], own.tire[0], own.tire[1]);      // a finger of air between the tire and the fender
      g.position.set(x, y, z);
      return group(g);
    },
  };

  /* One object per slot. root stands in the middle of the part; pivot turns it: a wheel around
     its axle, a door around its hinge. */
  const HINGE = { door: s => [0.65, 0.7, 0.88 * s], hood: () => [0.785, 0.96, 0], trunk: () => [-1.445, 0.95, 0] };
  const other = { truck: truckModel, bus: busModel, plane: planeModel }[model];
  const own = other ? other(T, kit, { mat, bent, sided, tube, rod, block, slant, sculpt, seat, build }) : {
    parts: CAR_PARTS, body: carBody, hinge: HINGE, radius: WHEEL_R, tire: [0.935, 1],
    wheels: [[AXLE, WHEEL_R, 0.8], [-AXLE, WHEEL_R, 0.8], [AXLE, WHEEL_R, -0.8], [-AXLE, WHEEL_R, -0.8]],
  };
  Object.assign(build, own.build);
  const slots = [];
  for (const part of own.parts) part.slots.forEach((o, i) => {
    // deep: a piece of the part that also moves by itself, around its own point
    const deep = build[part.id + 'Inner'] && merge(build[part.id + 'Inner'](i));
    const made = merge(build[part.id](i)), c = new T.Box3().setFromObject(deep ? new T.Group().add(made, deep) : made, true).getCenter(new T.Vector3());
    if (part.id === 'wheel') c.set(...own.wheels[i]);
    const hinge = own.hinge[part.swings || part.id], h = hinge ? new T.Vector3(...hinge(i ? -1 : 1, i)) : c, root = new T.Group(), pivot = new T.Group();
    made.position.copy(h).negate();
    pivot.position.copy(h).sub(c);
    pivot.add(made);
    let inner = null;
    if (deep) {
      const p = own.inner[part.id], at = new T.Vector3(...(typeof p === 'function' ? p(i) : p));
      inner = new T.Group(); inner.position.copy(at).sub(h); deep.position.copy(at).negate();
      inner.add(deep); pivot.add(inner);
    }
    root.add(pivot); root.position.copy(c);
    const slot = { ...o, id: part.id + i, part, index: i, pos: c, root, pivot, inner, innerAt: inner?.position.clone(), n: new T.Vector3(...o.n).normalize(), on: false };
    root.traverse(m => { m.userData.slot = slot.id; });
    slots.push(slot);
  });
  const all = name => own[name] && (a => own[name](slots, a));
  return { body: merge(own.body()), slots, mat, setPlate, radius: own.radius, tilt: all('tilt'), gear: all('gear'), roll: all('roll'), spin: all('spin'), flash: all('flash'), night: own.night, blink: own.blink, extra: own.extra };
}
