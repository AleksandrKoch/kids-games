/* The house of the building game: a plot with a one-storey house, its furniture, a garage and a yard.
   The same scale as the car (which stands on the driveway): +x right, +y up, +z towards the street.
   Slot ids are saved: do not rename them. at: what the camera looks at. lid: goes up with the roof button.
   whole: the child puts one piece, the others follow by themselves, or with 'together' all go in at the same moment. pic: the place whose piece is on the shelf. */

const HOUSE_PARTS = (() => {
  const UP = [0, 1, 0], slot = (az, el, r, at, n = UP) => ({ view: [az, el, r, at], n });
  const LIVING = [112, 64, 8.6, [-1, 0.6, -0.2]], KITCHEN = [80, 64, 9, [-1.5, 0.6, -3]], BEDROOM = [100, 66, 8.6, [-5, 0.6, -0.2]], BATH = [100, 66, 8, [-5.6, 0.6, -3]];
  const inside = (id, name, room, thumb, more = {}) => ({ id, name, needs: ['inner'], thumb, slots: [slot(...room)], ...more });
  const floor = (id, name, at) => ({ id, name, needs: ['foundation'], thumb: [70, 40], slots: [slot(75, 48, 13, at)] });
  const furniture = [
    inside('sofa', 'Couch', LIVING, [-60, 28]), inside('tv', 'TV', LIVING, [70, 15]), inside('fireplace', 'Fireplace', LIVING, [160, 15]),
    inside('fridge', 'Fridge', KITCHEN, [65, 15]), inside('stove', 'Stove', KITCHEN, [65, 28]), inside('ksink', 'Kitchen sink', KITCHEN, [65, 35]), inside('table', 'Table', KITCHEN, [60, 28]),
    inside('chair', 'Chair', KITCHEN, [50, 25], { slots: [slot(...KITCHEN), slot(...KITCHEN)] }),
    inside('bed', 'Bed', BEDROOM, [40, 32]), inside('wardrobe', 'Wardrobe', BEDROOM, [65, 15]), inside('lamp', 'Lamp', BEDROOM, [60, 12]),
    inside('bathtub', 'Bathtub', BATH, [40, 35]), inside('toilet', 'Toilet', BATH, [50, 25]), inside('bsink', 'Bathroom sink', BATH, [60, 22]),
  ];
  const front = (x, y, z, r = 9) => slot(82, 18, r, [x, y, z], [0, 0, 1]);
  return [
    { id: 'foundation', name: 'Foundation', needs: [], thumb: [65, 35], slots: [slot(75, 42, 15, [-2.5, 0.3, -1])] },
    floor('living', 'Living room', [-1.5, 0.3, -1]), floor('kitchen', 'Kitchen', [-2, 0.3, -2]), floor('bedroom', 'Bedroom', [-4, 0.3, -1]), floor('bathroom', 'Bathroom', [-4.5, 0.3, -2]),
    { id: 'wall', name: 'Outside walls', whole: 'together', needs: ['living', 'kitchen', 'bedroom', 'bathroom'], thumb: [70, 18], slots: [0, 1, 2, 3].map(() => slot(68, 46, 15, [-3, 0.8, -1.6])) },
    { id: 'inner', name: 'Inside walls', whole: 'together', needs: ['wall'], thumb: [65, 20], slots: [0, 1, 2].map(() => slot(75, 56, 13, [-3, 0.8, -1.6])) },
    { id: 'window', name: 'Window', needs: ['wall'], thumb: [75, 10], slots: [front(-5.1, 1.4, 1.4), front(-0.1, 1.4, 1.4), slot(172, 18, 9, [-7.2, 1.4, 0.3], [-1, 0, 0]), slot(-98, 18, 9, [-1.3, 1.4, -4.6], [0, 0, -1]), slot(-98, 18, 9, [-5.6, 1.4, -4.6], [0, 0, -1])] },
    { id: 'fdoor', name: 'Front door', needs: ['wall'], thumb: [75, 10], slots: [front(-1.8, 1.2, 1.4)] },
    ...furniture,
    { id: 'ceiling', name: 'Ceiling', needs: furniture.map(p => p.id), lid: true, thumb: [65, 30], slots: [slot(70, 34, 16, [-3, 1.5, -1.6])] },
    { id: 'attic', name: 'Attic', needs: ['ceiling'], lid: true, thumb: [55, 25], slots: [slot(62, 28, 16, [-3, 2, -1.6])] },
    { id: 'roof', name: 'Roof', needs: ['attic'], lid: true, thumb: [60, 30], slots: [slot(66, 30, 16, [-3, 2.4, -1], [0, 0.88, 0.48]), slot(-66, 30, 16, [-3, 2.4, -2.2], [0, 0.88, -0.48])] },
    { id: 'chimney', name: 'Chimney', needs: ['roof'], lid: true, thumb: [55, 20], slots: [slot(62, 28, 12, [-0.5, 3, -0.8])] },
    { id: 'garage', name: 'Garage', needs: [], thumb: [60, 28], slots: [slot(72, 32, 13, [2.8, 0.9, -0.5])] },
    { id: 'groof', name: 'Garage roof', needs: ['garage'], lid: true, thumb: [60, 25], slots: [slot(70, 28, 13, [2.8, 1.6, -0.5])] },
    { id: 'gdoor', name: 'Garage door', needs: ['garage'], thumb: [75, 10], slots: [front(3.25, 1.1, 1.4, 10)] },
    { id: 'driveway', name: 'Driveway', needs: ['garage'], whole: true, thumb: [65, 40], slots: [0, 1, 2].map(() => slot(80, 40, 12, [3, 0, 4])) },
    { id: 'path', name: 'Path', needs: [], thumb: [65, 40], slots: [slot(80, 42, 12, [-1.8, 0, 4])] },
    { id: 'grass', name: 'Grass', needs: [], whole: true, thumb: [60, 35], slots: [
      ...[0, 1, 2, 3, 4].map(() => slot(84, 42, 14, [-4, 0, 3.6])), slot(70, 40, 14, [6, 0, 3]), slot(20, 40, 15, [6.5, 0, -1.5]), slot(165, 40, 15, [-7.6, 0, -1.5]), slot(-95, 40, 15, [-3, 0, -4.5]), slot(-95, 40, 15, [0, 0, -4.5])] },
    { id: 'fence', name: 'Picket fence', needs: ['grass'], whole: true, pic: 1, thumb: [60, 12], slots: [
      ...[-5, 0, 6.5].map(x => slot(84, 24, 16, [x, 0.4, 5.5])), slot(20, 28, 17, [9, 0.4, 0]), slot(160, 28, 17, [-9, 0.4, 0]), slot(-95, 28, 19, [0, 0.4, -6.5])] },
    { id: 'tree', name: 'Tree', needs: ['grass'], thumb: [60, 12], slots: [slot(72, 24, 14, [5.5, 1.4, 3])] },
    { id: 'flowers', name: 'Flowers', needs: ['grass'], thumb: [60, 30], slots: [slot(84, 28, 11, [-3.4, 0.4, 2.2]), slot(84, 28, 11, [-1.6, 0.4, 2.2])] },
    { id: 'mailbox', name: 'Mailbox', needs: ['path'], thumb: [40, 18], slots: [slot(75, 24, 9, [-0.8, 0.6, 5])] },
    { id: 'car', name: 'Car', needs: ['driveway', 'gdoor'], thumb: [50, 20], slots: [slot(68, 26, 13, [3, 0.6, 3.6])] },
  ];
})();

BUILD_MODELS.house = {
  title: 'Build a house', parts: HOUSE_PARTS, zoom: 1, eye: 1, pad: 0, lift: 0, slide: 0.8, yard: true, base: '#ffe3a6', steep: 72,
  views: { rest: [72, 38, 21, [-0.5, 0.3, 0]], paint: [66, 24, 22, [-0.3, 1.2, 0.4]], open: [80, 58, 18, [-1.6, 0.6, -0.6]] },
  horn: BUILD_MODELS.car.horn, motor: 1,
};

function makeHouse(T, kit) {
  const { slab, box, mesh, group, std, merge } = kit;
  const mat = {
    paint: std('#ffe3a6', 0.8), inside: std('#fff6e6', 0.9), white: std('#fff', 0.5), stone: std('#b9bec6', 0.9), stone2: std('#a3a9b3', 0.9), concrete: std('#d3d6da', 0.9),
    wood: std('#c98d52', 0.7), wood2: std('#b97a41', 0.7), wood3: std('#d59d63', 0.7), dark: std('#3a3f4d', 0.7), steel: std('#c3ccd6', 0.28, 0.75), black: std('#22242c', 0.35),
    tile: std('#bfe6ee', 0.35), tile2: std('#f4fbfd', 0.35), check: std('#ffd98a', 0.45), check2: std('#fff7e4', 0.45), rug: std('#e98ba0', 0.95), rug2: std('#ffd9a0', 0.95),
    red: std('#e2473d', 0.6), brick: std('#c4573f', 0.9), brick2: std('#ab4733', 0.9), roof: std('#b8483a', 0.8), roof2: std('#a53c30', 0.8), door: std('#2f8f83', 0.5), yellow: std('#ffc928', 0.45),
    sofa: std('#4a90d9', 0.85), sofa2: std('#6fabe8', 0.85), quilt: std('#8e6fd1', 0.9), quilt2: std('#c7b3f2', 0.9), cloth: std('#fdfdfd', 0.9), blind: std('#ff9a5c', 0.7),
    grass: std('#63bd4b', 0.95), grass2: std('#7bd05c', 0.95), leaf: std('#3f9f4a', 0.85), trunk: std('#96643a', 0.9), asphalt: std('#8a8f99', 0.95), dirt: std('#b98a5a', 1), dirt2: std('#a87a4c', 1), pink: std('#ff7eb6', 0.7),
    water: std('#58bff0', 0.1, 0, { transparent: true, opacity: 0.75 }), mirror: std('#dff2fb', 0.05, 0.9),
    glass: std('#a5dcfa', 0.05, 0.1, { transparent: true, opacity: 0.4, depthWrite: false, emissive: '#ffcf5a', emissiveIntensity: 0 }),
    shade: std('#ffe9b0', 0.8, 0, { emissive: '#ffc95a', emissiveIntensity: 0 }), screen: std('#181c28', 0.25, 0, { emissive: '#3fb6ff', emissiveIntensity: 0 }),
    hot: std('#3a3c46', 0.4, 0, { emissive: '#ff4a1c', emissiveIntensity: 0 }), flame: std('#ff8a1c', 0.6, 0, { emissive: '#ff7a10', emissiveIntensity: 1.1 }), flame2: std('#ffd23f', 0.6, 0, { emissive: '#ffc21f', emissiveIntensity: 1.1 }),
  };
  /* A box given by its sides. */
  const at = (x0, x1, y0, y1, z0, z1, m, r = 0.025) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    // small things get plain edges: nobody sees the difference, and there are hundreds of them
    return mesh(box(w, h, d, Math.min(w, h, d) < 0.065 ? 0 : Math.min(r, w * 0.3, h * 0.3, d * 0.3)), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  };
  const rod = (axis, r, len, m, x, y, z, r2 = r) => {
    const g = new T.CylinderGeometry(r2, r, len, 20);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    return mesh(g, m, x, y, z);
  };
  const ball = (r, m, x, y, z, sy = 1) => { const o = mesh(new T.IcosahedronGeometry(r, r < 0.12 ? 1 : 3), m, x, y, z); o.scale.y = sy; return o; };
  /* A polygon in (z, y) stretched along x. */
  const alongX = (pts, x0, x1, m, bevel = 0.012) => mesh(slab(pts, -x1, -x0, bevel).rotateY(-Math.PI / 2), m);
  /* A piece that moves around the point h: its things are given in the coordinates of the whole. */
  const joint = (h, ...list) => {
    const g = group(...list), out = group();
    for (const o of list) o.position.sub(new T.Vector3(...h));
    merge(g); out.add(g); out.position.set(...h);
    return out;
  };
  let seed = 5;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  /* The house: outer sides, inner sides, heights of floor, walls and ceiling. */
  const X0 = -7.2, X1 = 1.2, Z0 = -4.6, Z1 = 1.4, BASE = 0.2, F = 0.26, TOP = 2.4, MID = -1.6;

  /* A wall from u0 to u1, its outside at z = 0 and looking to +z. doors: [from, to, top], windows: [from, to, bottom, top]. */
  const panel = (u0, u1, y0, y1, doors, windows, layers) => {
    const pts = [[u0, y0]];
    for (const [a, b, t] of doors) pts.push([a, y0], [a, t], [b, t], [b, y0]);
    pts.push([u1, y0], [u1, y1], [u0, y1]);
    const holes = windows.map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]);
    return group(...layers.map(([a, b, m]) => mesh(slab(pts, a, b, 0.008, holes), m)));
  };
  const turned = (g, ry, x, z) => { g.rotation.y = ry; g.position.set(x, 0, z); return g; };
  const OUTER = [[-0.1, 0, mat.paint], [-0.15, -0.1, mat.inside]], INNER = [[-0.05, 0.05, mat.inside]];
  const WIN = [      // side of the house, from, to, bottom, top (along the wall, seen from outside)
    ['front', -5.8, -4.4, 1.05, 1.95], ['front', -0.75, 0.55, 1.05, 1.95], ['left', -0.35, 0.95, 1.05, 1.95], ['back', 0.6, 2, 1.15, 1.95], ['back', 5.2, 6, 1.4, 2]];
  const SIDE = { front: g => turned(g, 0, 0, Z1), back: g => turned(g, Math.PI, 0, Z0), left: g => turned(g, -Math.PI / 2, X0, 0), right: g => turned(g, Math.PI / 2, X1, 0) };
  const holes = s => WIN.filter(w => w[0] === s).map(w => w.slice(1));

  const planks = (x0, x1, z0, z1) => { const n = Math.round((z1 - z0) / 0.32), d = (z1 - z0) / n; return Array.from({ length: n }, (_, i) => at(x0, x1, BASE, F, z0 + i * d + 0.006, z0 + (i + 1) * d - 0.006, [mat.wood, mat.wood3, mat.wood2, mat.wood3][i % 4], 0.008)); };
  const tiles = (x0, x1, z0, z1, size, a, b) => {
    const nx = Math.round((x1 - x0) / size), nz = Math.round((z1 - z0) / size), w = (x1 - x0) / nx, d = (z1 - z0) / nz, out = [];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out.push(at(x0 + i * w + 0.006, x0 + (i + 1) * w - 0.006, BASE, F, z0 + k * d + 0.006, z0 + (k + 1) * d - 0.006, (i + k) % 2 ? a : b, 0));
    return out;
  };
  const LAWN = [[-9.2, -5.8, 1.5, 4.2], [-5.8, -2.45, 1.5, 4.2], [-9.2, -5.8, 4.2, 6.9], [-5.8, -2.45, 4.2, 6.9], [-1.15, 1.35, 1.5, 6.9], [5.25, 9.2, 1.5, 6.9], [5.25, 9.2, -6.8, 1.5], [-9.2, -7.25, -6.8, 1.5], [-7.25, -1, -6.8, -4.65], [-1, 5.25, -6.8, -4.65]];
  const FENCE = [['x', -9.15, -2.5, 6.8], ['x', -1.1, 1.3, 6.8], ['x', 5.3, 9.15, 6.8], ['z', -6.75, 6.8, 9.15], ['z', -6.75, 6.8, -9.15], ['x', -9.15, 9.15, -6.75]];
  const cupboard = (x0, x1, z0, z1, top) => {
    const g = [at(x0, x1, F, F + 0.08, z0, z1 - 0.05, mat.dark), at(x0, x1, F + 0.08, 0.98, z0, z1, mat.white), at(x0 - 0.01, x1 + 0.01, 0.98, 1.04, z0, z1 + 0.03, top)];
    const m = (x0 + x1) / 2;
    for (const [a, b] of [[x0, m], [m, x1]]) g.push(at(a + 0.03, b - 0.03, F + 0.12, 0.94, z1, z1 + 0.025, mat.tile), rod('y', 0.014, 0.16, mat.steel, a === x0 ? b - 0.08 : a + 0.08, 0.8, z1 + 0.05));
    return g;
  };
  const tap = (x, y, z) => [rod('y', 0.022, 0.24, mat.steel, x, y + 0.12, z), rod('z', 0.022, 0.2, mat.steel, x, y + 0.24, z + 0.09), rod('y', 0.022, 0.06, mat.steel, x, y + 0.22, z + 0.18), ball(0.032, mat.red, x - 0.09, y + 0.03, z), ball(0.032, mat.sofa, x + 0.09, y + 0.03, z)];
  const stream = (x, y, z, len) => joint([x, y, z], rod('y', 0.02, len, mat.water, x, y - len / 2, z));
  const pour = o => k => { o.visible = k > 0.02; o.scale.y = Math.max(0.01, k); };

  /* Every part: { still: things that never move, moves: things that do, act(k): k from 0 to 1 when touched }. */
  const build = {
    foundation: () => ({ still: [at(X0 - 0.08, X1, 0, BASE, Z0 - 0.08, Z1 + 0.05, mat.stone, 0.03), at(-2.45, -1.15, 0, 0.12, Z1 + 0.05, 1.95, mat.stone2, 0.03),
      ...Array.from({ length: 14 }, (_, i) => at(X0 + i * 0.6, X0 + i * 0.6 + 0.02, 0.01, BASE - 0.02, Z1 + 0.045, Z1 + 0.056, mat.stone2, 0))] }),
    living: () => ({ still: [...planks(-2.95, 1.05, -1.55, 1.25), at(-1.6, 0.3, F, F + 0.02, -0.95, 0.2, mat.rug, 0.008), at(-1.45, 0.15, F + 0.02, F + 0.03, -0.8, 0.05, mat.rug2, 0.004)] }),
    kitchen: () => ({ still: tiles(-4.15, 1.05, -4.45, -1.65, 0.47, mat.check, mat.check2) }),
    bedroom: () => ({ still: [...planks(-7.05, -3.05, -1.55, 1.25), mesh(new T.CylinderGeometry(0.62, 0.62, 0.025, 36), mat.quilt2, -4.2, F + 0.012, 0.25)] }),
    bathroom: () => ({ still: tiles(-7.05, -4.25, -4.45, -1.65, 0.4, mat.tile, mat.tile2) }),
    wall: i => ({ still: [SIDE_OF[i]()] }),
    inner: i => ({ still: [[
      () => turned(panel(-7.05, 1.05, F, TOP, [[-6.9, -6, 2.05], [-2.7, -1.8, 2.05]], [], INNER), 0, 0, MID),
      () => turned(panel(-1.25, 1.55, F, TOP, [[0.5, 1.4, 2.05]], [], INNER), Math.PI / 2, -3, 0),
      () => turned(panel(1.65, 4.45, F, TOP, [], [], INNER), Math.PI / 2, -4.2, 0)][i]()] }),
    window(i) {
      const [side, a, b, c, d] = WIN[i], m = (a + b) / 2, h = (c + d) / 2, W = mat.white;
      const still = SIDE[side](group(at(a - 0.07, b + 0.07, d - 0.03, d + 0.07, -0.17, 0.035, W), at(a - 0.07, a + 0.03, c, d, -0.17, 0.035, W), at(b - 0.03, b + 0.07, c, d, -0.17, 0.035, W), at(a - 0.12, b + 0.12, c - 0.07, c + 0.03, -0.18, 0.09, W),
        at(m - 0.02, m + 0.02, c, d, -0.08, -0.02, W), at(a, b, h - 0.02, h + 0.02, -0.08, -0.02, W), at(a, b, c, d, -0.055, -0.045, mat.glass, 0)));
      const n = Math.round((d - c) / 0.09), slats = [];
      for (let k = 0; k < n; k++) slats.push(at(a + 0.04, b - 0.04, d - 0.03 - (k + 0.86) * (d - c - 0.06) / n, d - 0.03 - k * (d - c - 0.06) / n, -0.125, -0.105, mat.blind, 0.004));
      const blind = joint([m, d - 0.03, -0.115], ...slats), holder = SIDE[side](group(blind));
      return { still: [still], moves: [holder], act: k => { blind.scale.y = 0.1 + 0.9 * k; } };
    },
    fdoor() {
      const leaf = joint([-2.24, 0, 1.3], at(-2.24, -1.36, BASE + 0.02, 1.99, 1.27, 1.33, mat.door), ...[[0.4, 0.95], [1.05, 1.35]].map(([a, b]) => at(-2.1, -1.5, a, b, 1.325, 1.345, mat.door)),
        at(-2.1, -1.5, 1.45, 1.85, 1.32, 1.34, mat.tile, 0.01), ball(0.045, mat.yellow, -1.46, 1.08, 1.37), ball(0.045, mat.yellow, -1.46, 1.08, 1.23));
      return { still: [at(-2.36, -2.24, BASE, 2.05, 1.23, 1.44, mat.white), at(-1.36, -1.24, BASE, 2.05, 1.23, 1.44, mat.white), at(-2.36, -1.24, 1.99, 2.11, 1.23, 1.44, mat.white)], moves: [leaf], act: k => { leaf.rotation.y = 1.45 * k; } };
    },
    sofa: () => ({ still: [at(-1.5, 0.2, F + 0.08, F + 0.32, 0.12, 0.85, mat.sofa, 0.06), at(-1.5, 0.2, F + 0.2, F + 0.8, 0.68, 0.92, mat.sofa, 0.08), ...[[-1.62, -1.42], [0.12, 0.32]].map(([a, b]) => at(a, b, F + 0.06, F + 0.52, 0.1, 0.9, mat.sofa, 0.07)),
      ...[[-1.4, -0.66], [-0.64, 0.1]].map(([a, b]) => at(a, b, F + 0.3, F + 0.44, 0.08, 0.7, mat.sofa2, 0.05)), at(-1.36, -1, F + 0.42, F + 0.76, 0.52, 0.66, mat.yellow, 0.06), ...[-1.5, 0.2].flatMap(x => [0.2, 0.82].map(z => rod('y', 0.03, 0.08, mat.wood2, x, F + 0.04, z)))] }),
    tv() {
      const pic = joint([-0.65, F + 0.92, -1.375], at(-0.98, -0.8, F + 0.68, F + 0.95, -1.378, -1.372, mat.flame2, 0), at(-0.62, -0.28, F + 0.62, F + 0.84, -1.378, -1.372, mat.red, 0), at(-1.2, -0.1, F + 0.56, F + 0.62, -1.378, -1.372, mat.grass2, 0));
      pic.traverse(o => { o.castShadow = false; });
      return { still: [at(-1.4, 0.1, F + 0.08, F + 0.42, -1.53, -1.15, mat.wood2), at(-1.36, -0.68, F + 0.13, F + 0.37, -1.15, -1.135, mat.wood3), at(-0.62, 0.06, F + 0.13, F + 0.37, -1.15, -1.135, mat.wood3), at(-0.85, -0.45, F + 0.42, F + 0.5, -1.45, -1.32, mat.black),
        at(-1.3, 0, F + 0.48, F + 1.25, -1.43, -1.39, mat.black), at(-1.25, -0.05, F + 0.53, F + 1.2, -1.392, -1.382, mat.screen, 0)], moves: [pic], act: k => { mat.screen.emissiveIntensity = 0.75 * k; pic.visible = k > 0.5; } };
    },
    fireplace() {
      const still = [at(0.62, 1.05, F, F + 0.95, -0.75, -0.45, mat.brick), at(0.62, 1.05, F, F + 0.95, 0.05, 0.35, mat.brick), at(0.62, 1.05, F + 0.62, F + 0.95, -0.46, 0.06, mat.brick), at(0.92, 1.05, F, F + 0.7, -0.46, 0.06, mat.black), at(0.5, 1.05, F, F + 0.06, -0.8, 0.4, mat.stone2), at(0.52, 1.05, F + 0.95, F + 1.04, -0.85, 0.45, mat.wood), at(0.72, 1.05, F + 1.04, TOP - 0.01, -0.5, 0.1, mat.brick)];
      for (let y = 0; y < 5; y++) for (const [a, b] of [[-0.75, -0.45], [0.05, 0.35]]) still.push(at(0.606, 0.63, F + 0.1 + y * 0.17, F + 0.2 + y * 0.17, a + 0.03 + (y % 2) * 0.05, b - 0.08 + (y % 2) * 0.05, mat.brick2, 0.006));
      for (const z of [-0.3, -0.1]) { const l = rod('z', 0.05, 0.4, mat.trunk, 0.78 + (z + 0.3) * 0.3, F + 0.11, -0.2); still.push(l); }
      const cone = (r, h, m, x, z) => mesh(new T.ConeGeometry(r, h, 10), m, x, F + 0.13 + h / 2, z), fire = joint([0.78, F + 0.13, -0.2], cone(0.11, 0.38, mat.flame, 0.78, -0.2), cone(0.08, 0.27, mat.flame, 0.77, -0.33), cone(0.08, 0.25, mat.flame, 0.77, -0.07), cone(0.055, 0.2, mat.flame2, 0.73, -0.2), cone(0.045, 0.15, mat.flame2, 0.72, -0.32));
      return { still, moves: [fire], act: pour(fire) };
    },
    fridge() {
      const x0 = -3.95, x1 = -3.15, z1 = -3.72, leaf = joint([x1, 0, z1], at(x0, x1, F + 0.72, F + 1.68, z1, z1 + 0.07, mat.steel, 0.03), rod('y', 0.02, 0.5, mat.dark, x0 + 0.09, F + 1.1, z1 + 0.1), at(x0 + 0.4, x0 + 0.55, F + 1.3, F + 1.42, z1 + 0.07, z1 + 0.085, mat.red), at(x0 + 0.3, x0 + 0.4, F + 1.05, F + 1.15, z1 + 0.07, z1 + 0.085, mat.yellow));
      const food = [at(x0 + 0.12, x0 + 0.3, F + 1.24, F + 1.5, z1 - 0.3, z1 - 0.12, mat.white), ball(0.08, mat.red, x0 + 0.42, F + 1.32, z1 - 0.2), ball(0.08, mat.grass2, x0 + 0.6, F + 1.32, z1 - 0.2), at(x0 + 0.15, x0 + 0.4, F + 0.84, F + 1, z1 - 0.35, z1 - 0.12, mat.yellow), ball(0.09, mat.blind, x0 + 0.58, F + 0.93, z1 - 0.2)];
      return { still: [at(x0, x1, F, F + 0.7, -4.42, z1, mat.steel), at(x0, x1, F + 0.05, F + 0.68, z1, z1 + 0.07, mat.steel, 0.03), rod('y', 0.02, 0.3, mat.dark, x0 + 0.09, F + 0.5, z1 + 0.1), at(x0, x0 + 0.05, F + 0.7, F + 1.68, -4.42, z1, mat.steel), at(x1 - 0.05, x1, F + 0.7, F + 1.68, -4.42, z1, mat.steel), at(x0, x1, F + 1.63, F + 1.7, -4.42, z1, mat.steel),
        at(x0, x1, F + 0.7, F + 1.68, -4.42, -4.37, mat.white), at(x0 + 0.05, x1 - 0.05, F + 1.2, F + 1.23, -4.38, z1 - 0.04, mat.tile2), at(x0 + 0.05, x1 - 0.05, F + 0.7, F + 0.76, -4.38, z1 - 0.04, mat.tile2), ...food], moves: [leaf], act: k => { leaf.rotation.y = 1.9 * k; } };
    },
    stove() {
      const x0 = -2.95, x1 = -2.15, z1 = -3.8, m = (x0 + x1) / 2, leaf = joint([m, F + 0.16, z1], at(x0 + 0.05, x1 - 0.05, F + 0.16, F + 0.56, z1, z1 + 0.05, mat.black), rod('x', 0.02, 0.5, mat.steel, m, F + 0.5, z1 + 0.08));
      const rings = [[-0.19, -4.24], [0.19, -4.24], [-0.19, -3.98], [0.19, -3.98]].map(([x, z]) => mesh(new T.CylinderGeometry(0.1, 0.1, 0.025, 24), mat.hot, m + x, 1.052, z));
      return { still: [at(x0, x1, F, F + 0.14, -4.42, z1, mat.white), at(x0, x0 + 0.05, F + 0.1, 1.02, -4.42, z1, mat.white), at(x1 - 0.05, x1, F + 0.1, 1.02, -4.42, z1, mat.white), at(x0, x1, F + 0.58, 1.02, -4.42, z1, mat.white), at(x0 + 0.05, x1 - 0.05, F + 0.14, F + 0.6, -4.4, -4.3, mat.hot), at(x0, x1, 1, 1.045, -4.42, z1 + 0.02, mat.black), at(x0, x1, 1.04, 1.22, -4.45, -4.39, mat.white),
        at(x0 + 0.06, x1 - 0.06, F + 0.32, F + 0.34, -4.38, z1 - 0.02, mat.steel), at(m - 0.2, m + 0.2, F + 0.34, F + 0.44, -4.2, -3.92, mat.wood, 0.04), ...rings, ...[-0.27, -0.09, 0.09, 0.27].map(x => rod('z', 0.032, 0.04, mat.dark, m + x, F + 0.67, z1 + 0.02))], moves: [leaf], act: k => { leaf.rotation.x = 1.4 * k; mat.hot.emissiveIntensity = 0.9 * k; } };
    },
    ksink() {
      const water = stream(-1.3, 1.26, -4.13, 0.24);
      return { still: [...cupboard(-1.95, -0.65, -4.42, -3.82, mat.wood3), at(-1.6, -1, 1.035, 1.055, -4.28, -3.92, mat.steel), at(-1.55, -1.05, 1.052, 1.06, -4.24, -3.96, mat.dark, 0), ...tap(-1.3, 1.04, -4.31)], moves: [water], act: pour(water) };
    },
    table: () => ({ still: [at(-1.6, -0.3, F + 0.68, F + 0.74, -3.1, -2.3, mat.wood3, 0.03), ...[-1.5, -0.4].flatMap(x => [-3, -2.4].map(z => at(x - 0.04, x + 0.04, F, F + 0.69, z - 0.04, z + 0.04, mat.wood2))), mesh(new T.CylinderGeometry(0.2, 0.12, 0.1, 24), mat.white, -0.95, F + 0.79, -2.7), ball(0.075, mat.red, -1, F + 0.87, -2.68), ball(0.075, mat.yellow, -0.88, F + 0.87, -2.72), ball(0.075, mat.grass2, -0.95, F + 0.88, -2.8)] }),
    chair(i) {
      const x = i ? -0.02 : -1.88, s = i ? 1 : -1, b = x + s * 0.18;
      return { still: [at(x - 0.21, x + 0.21, F + 0.4, F + 0.46, -2.91, -2.49, mat.red, 0.03), at(b - 0.025, b + 0.025, F + 0.6, F + 0.95, -2.9, -2.5, mat.red, 0.02), ...[-2.86, -2.54].flatMap(z => [at(b - 0.02, b + 0.02, F, F + 0.9, z - 0.02, z + 0.02, mat.wood2), at(x - s * 0.18 - 0.02, x - s * 0.18 + 0.02, F, F + 0.4, z - 0.02, z + 0.02, mat.wood2)])] };
    },
    bed: () => ({ still: [at(-7, -6.92, F, F + 0.95, -0.35, 1.12, mat.wood2, 0.03), at(-6.95, -5.05, F + 0.1, F + 0.32, -0.32, 1.09, mat.wood, 0.03), at(-5.08, -5, F, F + 0.5, -0.35, 1.12, mat.wood2, 0.03), at(-6.9, -5.1, F + 0.3, F + 0.5, -0.28, 1.05, mat.cloth, 0.07), at(-6.3, -5.09, F + 0.32, F + 0.56, -0.31, 1.08, mat.quilt, 0.07), at(-6.42, -6.2, F + 0.36, F + 0.58, -0.31, 1.08, mat.quilt2, 0.05),
      ...[[-0.22, 0.34], [0.42, 0.98]].map(([a, b]) => at(-6.86, -6.5, F + 0.48, F + 0.62, a, b, mat.white, 0.06)), ...[-6.9, -5.05].flatMap(x => [-0.28, 1.05].map(z => at(x - 0.04, x + 0.04, F, F + 0.12, z - 0.04, z + 0.04, mat.wood2)))] }),
    wardrobe() {
      const z = -1.08, leaf = (h, a, b) => joint([h, 0, z], at(a, b, F + 0.1, F + 1.72, z, z + 0.05, mat.wood3), ball(0.035, mat.steel, h < -5 ? b - 0.08 : a + 0.08, F + 0.9, z + 0.07)), L = leaf(-5.65, -5.64, -4.985), R = leaf(-4.3, -4.965, -4.31);
      return { still: [at(-5.65, -4.3, F, F + 0.1, -1.53, z, mat.wood2), at(-5.65, -5.6, F + 0.08, F + 1.74, -1.53, z, mat.wood2), at(-4.35, -4.3, F + 0.08, F + 1.74, -1.53, z, mat.wood2), at(-5.7, -4.25, F + 1.72, F + 1.8, -1.54, z + 0.08, mat.wood2), at(-5.63, -4.32, F + 0.08, F + 1.74, -1.54, -1.5, mat.wood), rod('x', 0.018, 1.25, mat.steel, -4.975, F + 1.55, -1.3),
        ...[mat.sofa, mat.yellow, mat.red, mat.grass2, mat.quilt2].map((m, i) => at(-5.45 + i * 0.22, -5.33 + i * 0.22, F + 0.75 - (i % 2) * 0.15, F + 1.5, -1.42, -1.16, m, 0.04))], moves: [L, R], act: k => { L.rotation.y = -1.7 * k; R.rotation.y = 1.7 * k; } };
    },
    lamp: () => ({ still: [rod('y', 0.17, 0.04, mat.wood2, -3.3, F + 0.02, -0.2), rod('y', 0.02, 1.3, mat.wood2, -3.3, F + 0.67, -0.2), rod('y', 0.22, 0.3, mat.shade, -3.3, F + 1.38, -0.2, 0.13)], act: k => { mat.shade.emissiveIntensity = 1.3 * k; } }),
    bathtub() {
      const water = joint([-6.6, F + 0.12, -3.55], at(-6.88, -6.32, F + 0.12, F + 0.47, -4.22, -2.88, mat.water, 0.02), ball(0.06, mat.yellow, -6.65, F + 0.51, -3.4), ball(0.042, mat.yellow, -6.65, F + 0.585, -3.35));
      return { still: [at(-7, -6.88, F + 0.05, F + 0.58, -4.4, -2.7, mat.white, 0.04), at(-6.32, -6.2, F + 0.05, F + 0.58, -4.4, -2.7, mat.white, 0.04), at(-7, -6.2, F + 0.05, F + 0.58, -4.4, -4.22, mat.white, 0.04), at(-7, -6.2, F + 0.05, F + 0.58, -2.88, -2.7, mat.white, 0.04), at(-6.95, -6.25, F + 0.04, F + 0.12, -4.35, -2.75, mat.white), ...tap(-6.6, F + 0.57, -4.34)], moves: [water], act: k => { water.visible = k > 0.02; water.scale.y = Math.max(0.05, k); } };
    },
    toilet() {
      const lid = joint([-5.6, F + 0.44, -4.13], mesh(new T.CylinderGeometry(0.2, 0.2, 0.035, 28).scale(1, 1, 1.25), mat.tile, -5.6, F + 0.46, -3.88));
      return { still: [at(-5.83, -5.37, F + 0.36, F + 0.82, -4.42, -4.2, mat.white, 0.04), at(-5.85, -5.35, F + 0.81, F + 0.86, -4.43, -4.18, mat.white, 0.02), at(-5.64, -5.56, F + 0.86, F + 0.885, -4.34, -4.27, mat.steel), mesh(new T.CylinderGeometry(0.21, 0.13, 0.42, 28).scale(1, 1, 1.25), mat.white, -5.6, F + 0.21, -3.9), at(-5.72, -5.48, F, F + 0.38, -4.3, -3.95, mat.white, 0.04), mesh(new T.CylinderGeometry(0.13, 0.13, 0.01, 24).scale(1, 1, 1.25), mat.water, -5.6, F + 0.425, -3.88)], moves: [lid], act: k => { lid.rotation.x = -1.65 * k; } };
    },
    bsink() {
      const water = stream(-4.72, F + 0.96, -4.12, 0.2);
      return { still: [mesh(new T.CylinderGeometry(0.29, 0.17, 0.18, 30).scale(1, 1, 0.85), mat.white, -4.72, F + 0.72, -4.17), mesh(new T.CylinderGeometry(0.22, 0.22, 0.01, 30).scale(1, 1, 0.8), mat.tile, -4.72, F + 0.812, -4.14), rod('y', 0.1, 0.65, mat.white, -4.72, F + 0.32, -4.22, 0.07), ...tap(-4.72, F + 0.78, -4.36).slice(0, 3), at(-5.02, -4.42, F + 1.15, F + 1.85, -4.44, -4.41, mat.wood3), at(-4.98, -4.46, F + 1.19, F + 1.81, -4.412, -4.402, mat.mirror, 0)], moves: [water], act: pour(water) };
    },
    ceiling: () => ({ still: [at(X0, X1, TOP, TOP + 0.1, Z0, Z1, mat.white, 0.02), ...[-6.5, -5.2, -3.9, -2.6, -1.3, 0].map(x => at(x, x + 0.12, TOP + 0.1, TOP + 0.15, Z0 + 0.1, Z1 - 0.1, mat.wood, 0.01))] }),
    attic() {
      const y = TOP + 0.1, g = x => alongX([[Z0, y], [Z1, y], [MID, y + 1.75]], x, x + 0.14, mat.paint), out = [g(X0), g(X1 - 0.14)];
      out.push(at(-6.4, 0.4, y + 0.05, y + 0.1, -3.2, 0, mat.wood3), rod('x', 0.27, 0.05, mat.white, X0 - 0.01, y + 0.75, MID), rod('x', 0.2, 0.07, mat.glass, X0 - 0.01, y + 0.75, MID));
      for (const x of [-5.6, -3.7, -1.8, 0]) for (const s of [1, -1]) { const b = at(-0.05, 0.05, -0.06, 0.06, -1.62, 1.62, mat.wood2); b.position.set(x, y + 0.79, MID + s * 1.41); b.rotation.x = s * 0.527; out.push(b); }
      out.push(at(-5, -4.4, y + 0.1, y + 0.5, -1.9, -1.4, mat.wood), at(-5.05, -4.35, y + 0.48, y + 0.56, -1.95, -1.35, mat.red), at(-2.9, -2.4, y + 0.1, y + 0.45, -1.8, -1.35, mat.check), at(-1.3, -0.95, y + 0.1, y + 0.4, -1.75, -1.4, mat.sofa2));
      return { still: out };
    },
    roof(i) {
      const s = i ? -1 : 1, ridge = TOP + 1.95, k = 0.583, out = [], n = 7, L = 3.5;      // rows of shingles, each over the one below
      const p = (d, up) => [MID + s * d, ridge - k * d + up];
      const row = (a, b, up0, up1, m, x0, x1) => { const q = [p(a, -0.02), p(b, -0.02), p(b, up1), p(a, up0)]; out.push(alongX(s > 0 ? q.reverse() : q, x0, x1, m, 0.008)); };
      for (let r = 0; r < n; r++) row(L * r / n, L * (r + 1) / n + 0.03, 0.05, 0.1, r % 2 ? mat.roof2 : mat.roof, X0 - 0.3, X1 + 0.08);
      out.push(at(X0 - 0.31, X1 + 0.09, ridge - k * L - 0.08, ridge - k * L + 0.03, s > 0 ? MID + L + 0.02 : MID - L - 0.09, s > 0 ? MID + L + 0.09 : MID - L - 0.02, mat.white, 0.02));
      if (!i) out.push(at(X0 - 0.31, X1 + 0.09, ridge + 0.03, ridge + 0.12, MID - 0.11, MID + 0.11, mat.roof2, 0.03));
      return { still: out };
    },
    chimney() {
      const out = [at(0.5, 1.02, 3.15, 4.75, -0.5, 0.05, mat.brick), at(0.44, 1.08, 4.72, 4.86, -0.56, 0.11, mat.stone), rod('y', 0.12, 0.16, mat.dark, 0.76, 4.92, -0.22)];
      for (let y = 0; y < 7; y++) for (let k = 0; k < 2; k++) out.push(at(0.53 + k * 0.24, 0.72 + k * 0.24, 3.65 + y * 0.15, 3.74 + y * 0.15, 0.045, 0.06, mat.brick2, 0.005), at(0.488, 0.505, 3.8 + y * 0.13, 3.88 + y * 0.13, -0.47 + k * 0.26, -0.27 + k * 0.26, mat.brick2, 0.005));
      return { still: out };
    },
    garage: () => ({ still: [at(1.28, 5.2, 0, 0.08, -4.6, 1.45, mat.concrete), turned(panel(1.28, 5.2, 0.08, 2.1, [[1.7, 4.8, 1.85]], [], OUTER), 0, 0, 1.4), turned(panel(-5.2, -1.28, 0.08, 2.1, [], [], OUTER), Math.PI, 0, -4.6), turned(panel(-1.25, 4.45, 0.08, 2.1, [], [[0.2, 1.6, 1.1, 1.7]], OUTER), Math.PI / 2, 5.2, 0), at(1.28, 1.36, 0.08, 2.1, -4.45, 1.25, mat.inside),
      at(5.12, 5.14, 1.1, 1.7, -1.6, -0.2, mat.glass, 0), at(5.1, 5.24, 1.04, 1.1, -1.7, -0.1, mat.white), at(5.1, 5.24, 1.7, 1.76, -1.7, -0.1, mat.white), at(1.5, 2, 0.08, 1.3, -4.42, -4.1, mat.red), at(3.4, 4.8, 0.85, 0.92, -4.44, -4, mat.wood), at(3.5, 3.57, 0.08, 0.86, -4.4, -4.05, mat.wood2), at(4.65, 4.72, 0.08, 0.86, -4.4, -4.05, mat.wood2)] }),
    groof() {
      const c = 3.25, y = 2.1, out = [], tri = z => mesh(slab([[1.3, y], [5.2, y], [c, y + 0.86]], z, z + 0.12, 0.01), mat.paint);
      out.push(tri(1.27), tri(-4.59), rod('z', 0.2, 0.04, mat.white, c, y + 0.38, 1.4), rod('z', 0.14, 0.06, mat.glass, c, y + 0.38, 1.4));
      for (const s of [1, -1]) for (let r = 0; r < 4; r++) {
        const L = s > 0 ? 2.2 : 1.93, a = L * r / 4, b = L * (r + 1) / 4 + 0.02, k = 0.44, p = (d, up) => [c + s * d, y + 0.87 - k * d + up], q = [p(a, 0), p(b, 0), p(b, 0.12), p(a, 0.07)];
        out.push(mesh(slab(s > 0 ? q.reverse() : q, -4.8, 1.7, 0.008), r % 2 ? mat.roof2 : mat.roof));
      }
      out.push(at(c - 0.09, c + 0.09, y + 0.92, y + 0.99, -4.81, 1.71, mat.roof2));
      return { still: out };
    },
    gdoor() {
      const list = [];
      for (let k = 0; k < 5; k++) { const y0 = 0.09 + k * 0.352; list.push(at(1.71, 4.79, y0, y0 + 0.342, 1.27, 1.33, mat.white)); for (let c = 0; c < 4; c++) list.push(at(1.82 + c * 0.76, 2.4 + c * 0.76, y0 + 0.07, y0 + 0.27, 1.32, 1.345, k === 3 ? mat.glass : mat.tile2, 0.01)); }
      list.push(at(3.1, 3.4, 0.36, 0.42, 1.33, 1.38, mat.dark));
      const leaf = joint([3.25, 1.85, 1.3], ...list);
      return { still: [at(1.62, 1.72, 0.08, 1.95, 1.38, 1.43, mat.white), at(4.78, 4.88, 0.08, 1.95, 1.38, 1.43, mat.white), at(1.62, 4.88, 1.84, 1.95, 1.38, 1.43, mat.white)], moves: [leaf], act: k => { leaf.scale.y = 1 - 0.93 * k; } };
    },
    driveway(i) { const z = 1.47 + i * 1.84; return { still: [at(1.4, 5.2, 0, 0.055, z, z + 1.81, mat.asphalt, 0.015), at(1.4, 1.5, 0.05, 0.075, z, z + 1.81, mat.concrete, 0.01), at(5.1, 5.2, 0.05, 0.075, z, z + 1.81, mat.concrete, 0.01)] }; },
    path: () => ({ still: Array.from({ length: 8 }, (_, i) => at(-2.38 + (i % 2) * 0.06, -1.26 + (i % 2) * 0.04, 0, 0.07, 1.99 + i * 0.625, 2.55 + i * 0.625, i % 2 ? mat.stone : mat.stone2, 0.03)) }),
    grass(i) {
      const [x0, x1, z0, z1] = LAWN[i], out = [at(x0 + 0.01, x1 - 0.01, 0, 0.06, z0 + 0.01, z1 - 0.01, mat.grass, 0.02)], n = Math.round((x1 - x0) * (z1 - z0) * 9);
      seed = 31 + i;
      for (let k = 0; k < n; k++) { const h = 0.09 + rnd() * 0.09, o = mesh(new T.ConeGeometry(0.022, h, 4, 1, true), k % 3 ? mat.grass2 : mat.leaf, x0 + 0.08 + rnd() * (x1 - x0 - 0.16), 0.055 + h / 2, z0 + 0.08 + rnd() * (z1 - z0 - 0.16)); o.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5); o.castShadow = false; out.push(o); }
      for (let k = 0; k < n / 28; k++) { const o = ball(0.04, k % 2 ? mat.white : mat.yellow, x0 + 0.3 + rnd() * (x1 - x0 - 0.6), 0.14, z0 + 0.3 + rnd() * (z1 - z0 - 0.6)); o.castShadow = false; out.push(o); }
      return { still: out };
    },
    fence(i) {
      const [axis, a, b, c] = FENCE[i], n = Math.round((b - a) / 0.3), d = (b - a) / n, g = group(at(a, b, 0.28, 0.35, -0.045, -0.015, mat.white, 0.01), at(a, b, 0.6, 0.67, -0.045, -0.015, mat.white, 0.01));
      for (let k = 0; k <= n; k++) { const x = a + k * d, w = k && k < n ? 0.055 : 0.07, h = k && k < n ? 0.82 : 0.94; g.add(mesh(slab([[x - w, 0.05], [x + w, 0.05], [x + w, h - 0.08], [x, h], [x - w, h - 0.08]], -0.018, 0.018, 0), mat.white)); }
      if (axis === 'x') g.position.z = c; else { g.rotation.y = -Math.PI / 2; g.position.x = c; }
      return { still: [g] };
    },
    tree() {
      const x = 7.3, z = 4, top = joint([x, 1.2, z], ball(0.95, mat.leaf, x, 2.5, z), ball(0.7, mat.leaf, x + 0.65, 2.15, z + 0.15), ball(0.68, mat.leaf, x - 0.65, 2.2, z - 0.1), ball(0.6, mat.grass, x + 0.1, 2.95, z + 0.25), ball(0.55, mat.grass, x - 0.1, 2.1, z + 0.55), ...[[0.5, 2.5, 0.85], [-0.45, 2.35, 0.72], [0.1, 2.9, 0.85], [0.95, 2.1, 0.8], [-1.1, 2.1, 0.4], [0.05, 2.05, 1.1], [1.2, 2.4, 0.35]].map(([a, b, c]) => ball(0.09, mat.red, x + a, b, z + c)));
      return { still: [rod('y', 0.2, 1.7, mat.trunk, x, 0.85, z, 0.13)], moves: [top], act: k => { top.rotation.z = 0.12 * Math.sin(k * Math.PI * 4) * (1 - k); } };
    },
    flowers(i) {
      const x0 = i ? -0.95 : -5.7, x1 = i ? 0.75 : -4.5, n = Math.round((x1 - x0) / 0.2), out = [at(x0, x1, 0.03, 0.16, 1.62, 2.02, mat.dirt2, 0.04)];
      for (let k = 0; k < n; k++) for (const z of [1.73, 1.91]) { const x = x0 + (k + 0.5) * (x1 - x0) / n + (z > 1.8 ? 0.05 : -0.03), h = 0.34 + (k * 7 % 3) * 0.06 + (z < 1.8 ? 0.08 : 0); out.push(rod('y', 0.012, h, mat.leaf, x, h / 2 + 0.1, z), ball(0.05, mat.yellow, x, h + 0.13, z + 0.03)); for (let p = 0; p < 5; p++) out.push(mesh(new T.IcosahedronGeometry(0.036, 0), [mat.pink, mat.red, mat.white, mat.quilt2][(k + (z > 1.8 ? 1 : 0)) % 4], x + 0.06 * Math.cos(p * 1.257), h + 0.13 + 0.06 * Math.sin(p * 1.257), z)); }
      return { still: out };
    },
    mailbox() {
      const x = -0.85, z = 6.35, flag = joint([x + 0.17, 0.98, z - 0.05], at(x + 0.16, x + 0.185, 0.96, 1.26, z - 0.07, z - 0.03, mat.red, 0.005), at(x + 0.16, x + 0.185, 1.16, 1.28, z - 0.05, z + 0.12, mat.red, 0.005));
      const shape = mesh(slab([[-0.15, 0], [0.15, 0], [0.15, 0.17], [0.1, 0.27, 0.06], [-0.1, 0.27, 0.06], [-0.15, 0.17]], -0.26, 0.26, 0.02), mat.sofa, x, 0.86, z);
      return { still: [at(x - 0.05, x + 0.05, 0.05, 0.87, z - 0.05, z + 0.05, mat.wood2), shape, at(x - 0.06, x + 0.06, 0.95, 0.98, z + 0.255, z + 0.275, mat.steel)], moves: [flag], act: k => { flag.rotation.x = -1.5 + 1.5 * k; } };
    },
  };
  const SIDE_OF = [
    () => SIDE.front(panel(X0, X1, BASE, TOP, [[-2.3, -1.3, 2.05]], holes('front'), OUTER)), () => SIDE.back(panel(-X1, -X0, BASE, TOP, [], holes('back'), OUTER)),
    () => SIDE.left(panel(Z0 + 0.15, Z1 - 0.15, BASE, TOP, [], holes('left'), OUTER)), () => SIDE.right(panel(-Z1 + 0.15, -Z0 - 0.15, BASE, TOP, [], [], OUTER))];

  /* The car is the real one, put together and red; its doors, hood and trunk open here too. */
  const auto = makeCar(T, kit, 'car');
  auto.mat.paint.color.set('#ef3e36');
  build.car = () => {
    const g = group(auto.body);
    for (const s of auto.slots) { s.root.traverse(o => { o.userData.sub = s.id; }); s.root.position.copy(s.pos); g.add(s.root); }
    g.rotation.y = -Math.PI / 2; g.position.set(3.3, 0.06, 4.2);
    return { still: [], moves: [g] };
  };

  const slots = [];
  for (const part of HOUSE_PARTS) part.slots.forEach((o, i) => {
    const { still, moves = [], act = null } = build[part.id](i), root = new T.Group(), pivot = new T.Group();
    if (still.length) pivot.add(merge(group(...still)));
    if (moves.length) pivot.add(...moves);
    const c = new T.Box3().setFromObject(pivot).getCenter(new T.Vector3());
    pivot.position.copy(c).negate();
    root.add(pivot); root.position.copy(c);
    act?.(0);
    const slot = { ...o, id: part.id + i, part, index: i, pos: c, root, pivot: new T.Group(), act, n: new T.Vector3(...o.n).normalize(), on: false };
    root.traverse(m => { m.userData.slot = slot.id; });
    slots.push(slot);
  });

  // the empty plot: earth, and pegs with a string where the house will stand
  const body = group(at(-9.25, 9.25, -0.2, 0.004, -6.85, 6.98, mat.dirt, 0.01));
  for (let i = 0; i < 26; i++) { const o = ball(0.07 + rnd() * 0.08, mat.dirt2, -8.8 + rnd() * 17.6, 0, -6.4 + rnd() * 12.8, 0.35); body.add(o); }
  const lights = [[-1, 1.9, -0.2], [-1.6, 1.9, -3], [-5.2, 1.9, -1.2]].map(p => { const l = new T.PointLight('#ffc978', 0, 6, 1.6); l.position.set(...p); return l; });
  const all = group(merge(body), ...lights);
  mat.lens = auto.mat.lens; mat.tail = auto.mat.tail;
  return {
    body: all, slots, mat, auto, setPlate: auto.setPlate,
    night(k) { mat.glass.emissiveIntensity = 0.85 * k; mat.glass.opacity = 0.4 + 0.25 * k; for (const l of lights) { l.visible = k > 0.02; l.intensity = 7 * k; } },
  };
}
