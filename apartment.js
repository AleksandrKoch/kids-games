/* The apartment of the building game: the owner's own home, from his plan and photos. The walls, floors, doors and the rug are there
   from the start (fixed), the child puts in the furniture. The building is cut open: near walls are low, so one can look in.
   +x: the street with the windows and the balcony, -x: the front door, -z: office and first bathroom, +z: bedrooms and second bathroom.
   Slot ids are saved: do not rename them. Furniture is drawn facing +z with its back at z = 0, then `stand` puts it at its wall.
   No address and no names here: the game is public. */

const FLAT_VIEW = {      // angle, height, distance, what the camera looks at
  kitchen: [-76, 54, 7, [-4.6, 1.6, 0.3]], hall: [-35, 54, 7, [-5, 1.5, -1.2]], shoes: [66, 48, 5.6, [-1.3, 1.5, -2.1]], dining: [-60, 52, 6.6, [-1.9, 1.4, 0.4]], couch: [-74, 50, 7.6, [2.7, 1.3, 0.2]], tv: [72, 50, 7.6, [2.6, 1.4, -0.3]],
  desk: [70, 50, 7.2, [2.2, 1.5, -3]], guest: [-72, 52, 7.4, [3.4, 1.3, -2.6]], bedroom: [-58, 52, 7.6, [1.7, 1.3, 3]], bath: [62, 56, 6, [-4.8, 1.3, -3.3]], bath2: [-72, 56, 6.8, [-3.7, 1.3, 3.7]],
  cook: [-34, 44, 5, [-4.9, 1.75, 0.45]], meal: [-60, 48, 3.7, [-2.4, 1.6, 0.35]], drawer: [-164, 50, 3.4, [-4.1, 1.7, 1]], washup: [-138, 40, 3.8, [-3.5, 1.4, 0.6]], teeth: [66, 46, 2.5, [-3.72, 1.76, -3.86]],
  laundry: [78, 50, 5.4, [-2.45, 1.6, -3.6]], door: [0, 25, 8.5, [-7.6, 1.5, -1.8]], closet: [76, 56, 6.6, [-3.9, 1.4, 2.1]], balcony: [-28, 46, 6.4, [5.6, 1.3, 3]],
};

/* The rooms for the arrows at the edges of the picture and for the buttons of the finished apartment (in this order): the name said aloud, the middle of the room (x, z), the camera, and for a closet how much farther it counts (rooms come first). The camera hardly turns from room to room,
   so that left stays left; only what is behind the kitchen wall or in the hall closets has to be seen from the other side. */
const FLAT_WALK = [
  ['Living room', [3, 0.2], [-60, 52, 8.2, [3, 1.3, 0.1]]], ['Kitchen', [-4.7, 0.9], [-60, 54, 7, [-4.6, 1.6, 0.5]]], ['Dining room', [-1.7, 0.6], [-60, 52, 6.6, [-1.9, 1.4, 0.4]]], ['Bedroom', [1.4, 3], [-58, 52, 7.6, [1.7, 1.3, 3]]],
  ['Office', [2.6, -2.9], [-60, 54, 8.4, [2.6, 1.3, -2.7]]], ['Bathroom', [-4.8, -3.4], [-24, 60, 6.6, [-4.7, 1.3, -3.1]]], ['Bathroom', [-4.4, 3.9], [-60, 56, 6.8, [-3.9, 1.3, 3.6]]], ['Hallway', [-4.7, -1.4], [-40, 52, 7, [-5, 1.5, -1.3]]],
  ['Laundry', [-2, -3.4], FLAT_VIEW.laundry, 2.5], ['Closet', [-4, 2.6], FLAT_VIEW.closet, 1.7], ['Balcony', [5.7, 3], [-40, 48, 6.4, [5.6, 1.3, 3]]],
];

const FLAT_PARTS = (() => {
  const V = FLAT_VIEW, UP = [0, 1, 0], N = [-62, 26], S = [62, 26], E = [28, 26];      // from where the picture for the shelf is taken
  const part = (id, name, thumb, views, more = {}) => ({ id, name, needs: [], thumb, slots: [].concat(views).map(v => ({ view: V[v], n: UP })), ...more });
  const fixed = (id, name, views) => part(id, name, S, views, { fixed: true });
  return [
    fixed('floor', '', ['kitchen', 'couch', 'desk', 'bedroom', 'bath', 'bath2', 'closet', 'balcony', 'hall']), fixed('rug', 'Rug', 'couch'),
    fixed('fdoor', 'Front door', 'door'), fixed('door', 'Door', ['desk', 'bedroom', 'bath', 'bath2']), fixed('ldoor', 'Door', 'laundry'), fixed('bdoor', 'Balcony door', 'balcony'),
    fixed('towels', 'Closet', 'laundry'), fixed('slide', 'Closet', 'desk'),
    part('cabinet', 'Cabinet', N, ['kitchen', 'kitchen', 'kitchen'], { whole: 'together', pic: 2 }),
    part('fridge', 'Fridge', E, 'kitchen'), part('stove', 'Stove', N, 'kitchen'), part('sink', 'Kitchen sink', [-140, 30], 'kitchen'), part('dishwasher', 'Dishwasher', [-140, 26], 'kitchen'),
    part('cupboard', 'Cupboard', N, ['kitchen', 'kitchen', 'kitchen'], { whole: 'together', pic: 1 }), part('microwave', 'Microwave', N, 'kitchen'),
    part('mirror', 'Mirror', E, 'hall'), part('shoes', 'Shoe rack', S, 'shoes'),
    part('table', 'Dining table', [30, 28], 'dining'), part('chair', 'Chair', [40, 22], ['dining', 'dining']), part('highchair', 'High chair', [40, 22], 'dining'),
    part('couch', 'Couch', N, 'couch'), part('tvstand', 'TV stand', S, 'tv'), part('tv', 'TV', S, 'tv', { needs: ['tvstand'] }), part('ctable', 'Coffee table', [40, 28], 'couch'), part('lamp', 'Lamp', N, 'couch'), part('toys', 'Toys', [50, 32], 'tv'),
    part('desk', 'Desk', S, 'desk'), part('computer', 'Computer', S, 'desk', { needs: ['desk'] }), part('gchair', 'Gaming chair', [-40, 16], 'desk'), part('laptop', 'Laptop', S, 'desk'), part('vacuum', 'Vacuum cleaner', S, 'desk'), part('dumbbell', 'Dumbbells', S, 'desk'), part('bed', 'Bed', [-60, 32], 'guest'),
    part('bigbed', 'Bed', N, 'bedroom'), part('dresser', 'Dresser', E, 'bedroom'), part('lamp2', 'Lamp', N, 'bedroom'), part('iron', 'Ironing board', E, 'bedroom'),
    part('bathtub', 'Bathtub', E, ['bath', 'bath2']), part('toilet', 'Toilet', S, ['bath', 'bath2']), part('bsink', 'Bathroom sink', S, ['bath', 'bath2']), part('tbrush', 'Toothbrush', [70, 40], 'teeth', { needs: ['bsink'] }), part('tpaste', 'Toothpaste', [70, 40], 'teeth', { needs: ['bsink'] }),
    part('washer', 'Washing machine', S, 'laundry'), part('clothes', 'Clothes', S, 'closet'), part('shelf', 'Shelf', S, 'closet'),
    part('ac', 'Air conditioner', N, 'balcony'), part('grill', 'Grill', [-70, 24], 'balcony'), part('bike', 'Bicycle', [10, 14], 'balcony'),
    part('pot', 'Pot', N, 'kitchen', { needs: ['stove'] }), part('pasta', 'Pasta', N, 'kitchen', { needs: ['cabinet'] }), part('plate', 'Plate', [-62, 40], 'kitchen', { needs: ['cabinet', 'table'] }), part('glass', 'Glass', [-62, 24], 'kitchen', { needs: ['cabinet', 'table'] }),
  ];
})();
const FLAT_WORDS = ['Dining room', 'Laundry', 'Office', 'Living room', 'Kitchen', 'Bedroom', 'Bathroom', 'Closet', 'Balcony', 'Hallway', 'Freezer', 'Oven', 'Dryer', 'Trash can', 'Eating', 'Drinking', 'Drawer', 'Fork', 'Spoon', 'Cucumber', 'Juice'];      // said by things inside the parts

BUILD_MODELS.apartment = {
  title: 'Build an apartment', parts: FLAT_PARTS, words: FLAT_WORDS, zoom: 1, eye: 1, pad: 0, lift: 0, slide: 0.8, yard: true, flat: true, walk: FLAT_WALK, base: '#e6dcc9', steep: 78,
  views: { rest: [-31, 41, 29, [-1.2, 1.6, -0.6]], paint: [-31, 41, 29, [-1.2, 1.6, -0.6]], street: [16, 13, 29, [3, 4.6, -1.5]] },
  horn: BUILD_MODELS.car.horn, motor: 1,
};

/* Sounds that last: running water, a motor, a fan. Only noise, no tones. */
const FlatSound = {
  on: new Map(),
  start(id, kind) {
    if (this.on.has(id) || !Sound.ready()) return;
    const c = Sound.ctx, [type, hz, q, loud] = { water: ['bandpass', 2300, 0.5, 0.07], hum: ['lowpass', 150, 0.8, 0.5], fan: ['lowpass', 420, 0.5, 0.16], sizzle: ['highpass', 3400, 0.5, 0.018], vacuum: ['lowpass', 1000, 0.7, 0.2], wash: ['bandpass', 620, 0.6, 0.16] }[kind];
    if (!this.noise) { this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise; src.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0;
    src.connect(f).connect(g).connect(Sound.out); src.start(0, Math.random()); g.gain.setTargetAtTime(loud, c.currentTime, 0.12);
    this.on.set(id, { src, g });
  },
  stop(id) { const s = this.on.get(id); if (!s) return; this.on.delete(id); const t = Sound.ctx.currentTime; s.g.gain.setTargetAtTime(0, t, 0.08); s.src.stop(t + 0.6); },
  hush() { for (const id of [...this.on.keys()]) this.stop(id); },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) FlatSound.hush(); });

function makeApartment(T, kit) {
  const { slab, box, mesh, group, std, merge } = kit;
  const mat = {
    paint: std('#e6dcc9', 0.9), stucco: std('#cbb994', 0.95), stucco2: std('#bba983', 0.95), coal: std('#4a4c4f', 0.9), brown: std('#8b7565', 0.9), roof: std('#a59b8f', 0.95), grass: std('#5fa83f', 1), grass2: std('#6bb548', 1), hedge: std('#3f8238', 1), paver: std('#cdb79c', 0.95), taupe: std('#857a6e', 0.95), section: std('#a79d90', 0.95), glass2: std('#7fa6bd', 0.15, 0.2, { emissive: '#ffcf5a', emissiveIntensity: 0 }), cut: std('#8f8377', 0.9), trim: std('#fbfaf6', 0.5), white: std('#fff', 0.45),
    plank: std('#cbb797', 0.6), plank2: std('#c2ad8c', 0.6), plank3: std('#d3c0a2', 0.6), carpet: std('#b9b0a2', 1), carpet2: std('#a99a86', 1), tile: std('#c4b8a6', 0.5), tile2: std('#bcb09e', 0.5), slate: std('#8a7a69', 0.5), slate2: std('#94846f', 0.5), concrete: std('#b5b2ac', 0.95), asphalt: std('#8f9298', 0.95),
    espresso: std('#3d2824', 0.45), espresso2: std('#4a322c', 0.45), counter: std('#978b7e', 0.35), steel: std('#c3c8ce', 0.28, 0.75), dark: std('#33363f', 0.6), black: std('#1d1f25', 0.35), inside: std('#f4f1ea', 0.6),
    green: std('#0f6a55', 0.85), green2: std('#158068', 0.85), rugB: std('#1f2126', 0.95), rugW: std('#efece4', 0.95), wood: std('#c89358', 0.6), wood2: std('#5a4034', 0.5), linen: std('#f6f2e8', 0.9), stripe: std('#cfc6b6', 0.9), plaid: std('#5d665f', 0.95), plaid2: std('#c9b45c', 0.95), grey: std('#8d949c', 0.8), cushion: std('#a9b0ab', 0.9),
    red: std('#dd4038', 0.6), blue: std('#2f62d8', 0.6), yellow: std('#ffc928', 0.5), orange: std('#f28a2e', 0.6), lime: std('#58c43a', 0.5), purple: std('#7b52c7', 0.7), pink: std('#f29bb8', 0.7), teal: std('#5fc0b4', 0.7), leaf: std('#3f9f4a', 0.85), trunk: std('#a08a6c', 0.95), noodle: std('#f3d36b', 0.55),
    water: std('#58bff0', 0.1, 0, { transparent: true, opacity: 0.7 }), mirror: std('#dcebf0', 0.06, 0.9), clear: std('#bfe3e0', 0.05, 0.1, { transparent: true, opacity: 0.28, depthWrite: false }),
    glass: std('#a5dcfa', 0.05, 0.1, { transparent: true, opacity: 0.4, depthWrite: false, emissive: '#ffcf5a', emissiveIntensity: 0 }), steam: new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false }),
    tumbler: std('#a4dcf5', 0.05, 0.1, { transparent: true, opacity: 0.55, depthWrite: false }), juice: std('#ffa21f', 0.35), cuke: std('#3c9a35', 0.6), cuke2: std('#cdeea0', 0.6), sauce: std('#b8431f', 0.7),
    lens: std('#fff'), tail: std('#f00'),
  };
  const glow = (color, light) => std(color, 0.5, 0, { emissive: light, emissiveIntensity: 0 });      // each thing that lights up has its own
  const at = (x0, x1, y0, y1, z0, z1, m, r = 0) => mesh(box(x1 - x0, y1 - y0, z1 - z0, Math.min(r, (x1 - x0) * 0.3, (y1 - y0) * 0.3, (z1 - z0) * 0.3)), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rod = (axis, r, len, m, x, y, z, r2 = r) => {
    const g = new T.CylinderGeometry(r2, r, len, r < 0.03 ? 8 : 24);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    return mesh(g, m, x, y, z);
  };
  const tube = (p, q, r, m) => {      // a rod from one point to another
    const a = new T.Vector3(...p), b = new T.Vector3(...q), o = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 10), m);
    o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
    return o;
  };
  const ball = (r, m, x, y, z) => mesh(new T.IcosahedronGeometry(r, r < 0.08 ? 1 : 2), m, x, y, z);
  const ring = (r, t, m, x, y, z, axis = 'y') => { const g = new T.TorusGeometry(r, t, 8, 28); if (axis === 'y') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateY(Math.PI / 2); return mesh(g, m, x, y, z); };
  const joint = (h, ...list) => { const g = group(...list), out = group(); for (const o of list) o.position.sub(new T.Vector3(...h)); merge(g); out.add(g); out.position.set(...h); return out; };
  /* Small things are easy to touch: a box around them that is not seen. */
  const unseen = new T.MeshBasicMaterial({ visible: false }), easy = (o, w, h, d, y = 0) => { const p = new T.Mesh(new T.BoxGeometry(w, h, d), unseen); p.position.y = y; o.add(p); return p; };
  const pour = o => k => { o.visible = k > 0.02; o.scale.y = Math.max(0.01, k); };

  /* The plan. F: the floor (the parking is below), LOW: where the near walls are cut, HIGH: the far walls. */
  const F = 0.9, LOW = 1.25, HIGH = 2.3, X0 = -6.5, X1 = 6.5, Z0 = -4.2, Z1 = 4.6, XM = -0.6, ZN = -2.4, ZO = -1.45, ZS = 1.6, ZB = 2.8, XB = 4.7;
  const NORTH = Math.PI, SOUTH = 0, EAST = Math.PI / 2, WEST = -Math.PI / 2;      // where a thing looks

  const body = group(), tops = { N: group(), S: group(), W: group(), E: group(), K: group() };
  /* A wall along x or z at c, from a to b. holes: [from, to, bottom, top]. side: which of the tops its upper half belongs to. out: where the street is. */
  const wall = (axis, c, a, b, holes = [], side = null, out = 0) => {
    const put = (to, u0, u1, y0, y1, t0, t1, m) => { if (u1 - u0 > 0.001 && y1 - y0 > 0.001) to.add(axis === 'x' ? at(u0, u1, F + y0, F + y1, c + t0, c + t1, m) : at(c + t0, c + t1, F + y0, F + y1, u0, u1, m)); };
    const layers = out ? (out > 0 ? [[-0.05, 0.03, mat.paint], [0.03, 0.12, mat.stucco]] : [[-0.03, 0.05, mat.paint], [-0.12, -0.03, mat.stucco]]) : [[-0.05, 0.05, mat.paint]];
    const solid = (u0, u1, y0, y1) => {
      for (const [t0, t1, m] of layers) { put(body, u0, u1, y0, Math.min(y1, LOW), t0, t1, m); if (side) put(tops[side], u0, u1, Math.max(y0, LOW), y1, t0, t1, m); }
      if (y0 < LOW && y1 >= LOW) put(body, u0, u1, LOW - 0.01, LOW + 0.012, layers[0][0] + (side ? 0.004 : 0), layers[layers.length - 1][1] - (side ? 0.004 : 0), mat.cut);
    };
    let u = a;
    for (const [p, q, y0, y1] of holes) {
      solid(u, p, 0, HIGH); solid(p, q, 0, y0); solid(p, q, y1, HIGH); u = q;
      const t = [-0.075 - (out < 0 ? 0.07 : 0), 0.075 + (out > 0 ? 0.07 : 0)], post = (v0, v1, w0, w1) => { put(body, v0, v1, w0, Math.min(w1, LOW + 0.012), ...t, mat.trim); if (side) put(tops[side], v0, v1, Math.max(w0, LOW), w1, ...t, mat.trim); };
      post(p, p + 0.04, y0, y1); post(q - 0.04, q, y0, y1); if (side) put(tops[side], p, q, y1 - 0.04, y1, ...t, mat.trim);
      if (y0) {      // a window
        put(body, p - 0.04, q + 0.04, y0 - 0.05, y0 + 0.012, t[0] - 0.03, t[1] + 0.03, mat.trim); put(body, p, q, y0, LOW, -0.01, 0.01, mat.glass);
        if (side) put(tops[side], p, q, LOW, y1, -0.01, 0.01, mat.glass);
        const n = q - p > 1.2 ? 3 : 2; for (let i = 1; i < n; i++) post(p + (q - p) * i / n - 0.02, p + (q - p) * i / n + 0.02, y0, y1);
        post(p, q, LOW - 0.04, LOW);
      }
    }
    solid(u, b, 0, HIGH);
  };
  wall('x', Z0, X0 - 0.12, X1 + 0.12, [], 'N', -1); wall('x', Z1, X0 - 0.12, XB, [], 'S', 1);
  wall('z', X0, Z0 + 0.05, Z1 - 0.05, [[-2.25, -1.35, 0, 2.05]], 'W', -1); wall('z', X1, Z0 + 0.05, ZS, [[-3.4, -2.4, 0.65, 1.95], [-0.8, 0.95, 0.55, 1.95]], 'E', 1);
  wall('x', ZN, X0 + 0.05, -2.95); wall('x', ZN, -1.95, XM - 0.05); wall('z', -3, Z0 + 0.05, ZN - 0.05, [[-3.3, -2.55, 0, 2.05]]); wall('z', -1.9, Z0 + 0.05, ZN - 0.05, [[-3.3, -2.55, 0, 2.05]]);
  wall('z', -1.25, Z0 + 0.05, ZN - 0.05); wall('x', -3.42, -2.95, -1.95, [[-2.9, -2, 0, 2.05]]);
  wall('z', XM, Z0 + 0.05, ZO + 0.05, [[-4.05, -2.55, 0, 2.05], [-2.3, -1.55, 0, 2.05]]); wall('x', ZO, XM + 0.05, X1 - 0.05);
  wall('x', ZS, X0 + 0.05, -2.9, [], 'K'); wall('x', ZS, -2.9, X1, [[-0.4, 0.45, 0, 2.05], [5.1, 5.95, 0, 2.05]]);
  wall('z', XM, ZS + 0.05, Z1 - 0.05, [[1.75, 2.65, 0, 2.05]]); wall('x', ZB, X0 + 0.05, XM - 0.05, [[-1.9, -1.15, 0, 2.05]]); wall('z', -3.5, ZS + 0.05, ZB - 0.05, [[1.82, 2.6, 0, 2.05]]);
  wall('z', XB, ZS + 0.05, Z1 + 0.05, [[2.3, 3.8, 0.6, 1.95]]);
  // the bar between the kitchen and the dining area, its column, the parapet of the balcony
  body.add(at(-3, -2.9, F, F + 1.08, -0.35, ZS - 0.05, mat.paint), at(-3.06, -2.76, F + 1.08, F + 1.13, -0.35, ZS - 0.05, mat.counter, 0.015), at(-3.06, -2.84, F, F + LOW, -0.72, -0.35, mat.paint), at(-3.06, -2.84, F + LOW, F + LOW + 0.012, -0.72, -0.35, mat.cut));
  for (const [a, b, c, d] of [[X1 - 0.05, X1 + 0.12, ZS, Z1 + 0.12], [XB, X1 - 0.05, Z1 - 0.05, Z1 + 0.12]]) body.add(at(a, b, F, F + 0.8, c, d, mat.stucco));
  tops.E.add(at(X1 - 0.05, X1 + 0.12, F + 0.8, F + HIGH, ZS, 1.95, mat.stucco), at(X1 - 0.05, X1 + 0.12, F + 0.8, F + HIGH, 4.25, Z1 + 0.12, mat.stucco), at(X1 - 0.05, X1 + 0.12, F + 1.95, F + HIGH, 1.95, 4.25, mat.stucco));

  /* The big building around: the apartment is a hole cut into it. wings: N0 to N2 and S along the street, L, B and R around the courtyard behind
     our front door. Each has a low part, cut at the height of our near walls, and a tall one (four floors and the roof), which is
     like clear glass (`ghosts`) as long as it stands before our rooms. */
  const FL = HIGH, W0 = X0 - 1.75, XF = X1 + 0.12, NE = -28.62, SE = 10, CX = -29, WE = CX - 5.4, CR = -23.2, cap = group(), wings = {}, wingBox = {}, ghosts = {};
  const wing = (id, x0, x1, z0, z1) => { wingBox[id] = [[x0, F, z0], [x1, F + 4 * HIGH + 1.2, z1]]; return wings[id] = [group(), group()]; };
  /* A box from height y0 to y1 (above our floor), shared between the low and the tall part. */
  const mass = ([low, tall], x0, x1, y0, y1, z0, z1, m) => { if (y0 < LOW) low.add(at(x0, x1, F + y0, F + Math.min(y1, LOW), z0, z1, m)); if (y1 > LOW) tall.add(at(x0, x1, F + Math.max(y0, LOW), F + y1, z0, z1, m)); };
  /* A window in the wall x = c (axis z) or z = c (axis x), looking out to side s. */
  const pane = (to, axis, c, s, a, b, y0, y1) => {
    const p = (u0, u1, v0, v1, d0, d1, m) => { const [e0, e1] = s > 0 ? [c + d0, c + d1] : [c - d1, c - d0]; if (axis === 'z') mass(to, e0, e1, v0, v1, u0, u1, m); else mass(to, u0, u1, v0, v1, e0, e1, m); }, m = (a + b) / 2, h = (y0 + y1) / 2;
    p(a, b, y0, y1, 0, 0.05, mat.trim); p(a + 0.06, m - 0.02, y0 + 0.06, y1 - 0.06, 0.03, 0.06, mat.glass2); p(m + 0.02, b - 0.06, y0 + 0.06, y1 - 0.06, 0.03, 0.06, mat.glass2);
    p(a, b, h - 0.02, h + 0.02, 0.05, 0.075, mat.trim); p(a - 0.05, b + 0.05, y0 - 0.06, y0, 0, 0.12, mat.trim);
  };
  const hip = (to, x0, x1, z0, z1, y, h) => {
    to.add(at(x0, x1, F + y, F + y + 0.12, z0, z1, mat.trim));
    const o = mesh(new T.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4), mat.roof, (x0 + x1) / 2, F + y + 0.12 + h / 2, (z0 + z1) / 2); o.scale.set(x1 - x0, h, z1 - z0); to.add(o);
  };
  const EAVES = 4 * FL;
  /* One strip of the front, from z0 to z1, floors f0 to 3: a balcony, a tower that stands out, or a plain wall with a window. */
  const strip = (to, kind, z0, z1, main, color, f0 = 0, back = W0) => {
    const m = (z0 + z1) / 2;
    for (let f = f0; f < 4; f++) {
      const y = f * FL, wallM = f === 3 && main === mat.stucco ? mat.brown : main;
      if (kind === 'balcony') {
        mass(to, back, XB, y, y + FL, z0, z1, wallM); mass(to, XB, XF, y - 0.02, y + 0.08, z0, z1, main); mass(to, X1 - 0.03, XF, y, y + 0.85, z0, z1, main); mass(to, X1 - 0.03, XF, y + 1.95, y + FL, z0, z1, wallM);
        for (const [a, b] of [[z0, z0 + 0.3], [z1 - 0.3, z1]]) mass(to, XB, XF, y, y + FL, a, b, main);
        pane(to, 'z', XB, 1, m - 0.55, m + 0.55, y + 0.4, y + 1.9);
      } else {
        mass(to, back, XF, y, y + FL, z0, z1, wallM);
        if (kind === 'tower' && f) { if (f === 1) to[1].add(at(X1 + 0.1, X1 + 0.55, F + FL - 0.12, F + EAVES + 0.25, z0 + 0.12, z1 - 0.12, color)); pane(to, 'z', X1 + 0.55, 1, m - 0.65, m + 0.65, y + 0.55, y + 1.95); }
        else if (kind === 'end') { pane(to, 'z', XF, 1, z0 + 0.9, z0 + 1.6, y + 0.95, y + 1.6); pane(to, 'z', XF, 1, z1 - 0.95, z1 - 0.5, y + 0.4, y + 2); }
        else if (kind === 'tower') pane(to, 'z', XF, 1, m - 0.8, m + 0.8, y + 0.55, y + 1.95);
        else { pane(to, 'z', XF, 1, m - 0.5, m + 0.5, y + 0.6, y + 1.9); if (f === 1) to[1].add(at(X1 + 0.1, X1 + 0.6, F + y + 1.98, F + y + 2.03, m - 0.7, m + 0.7, mat.coal)); }
      }
    }
  };

  // to the right of our windows: three more pieces of the same front
  const slabs = (to, x0, x1, z0, z1) => { for (let f = 1; f < 5; f++) to.add(at(x0, x1, F + f * FL - 0.16, F + f * FL - 0.02, z0, z1, mat.cut)); };      // the floors, as lines on the walls beside a hole
  const top = (to, x0, x1, z0, z1) => to.add(at(x0, x1, F + LOW, F + LOW + 0.012, z0, z1, mat.section)), line = (to, x0, x1, z0, z1) => to.add(at(x0, x1, F + LOW, F + LOW + 0.04, z0, z1, mat.cut));
  /* A side wall of a tall part, seen across the hole: windows on the upper floors. */
  const side = (to, c, s) => { slabs(to[1], W0, X1, s > 0 ? c : c - 0.02, s > 0 ? c + 0.02 : c); for (let f = 1; f < 4; f++) for (const x of [-6.3, -3.1, 0.1, 3.3]) pane(to, 'x', c, s, x - 0.55, x + 0.55, f * FL + 0.5, f * FL + 1.85); };
  let z = Z0 - 0.12;
  [[mat.stucco, mat.brown], [mat.taupe, mat.coal], [mat.stucco, mat.coal]].forEach(([main, color], i) => {
    const a = z - 2.7, b = a - 2.9, c = b - 2.5, N = wing('N' + i, W0, X1 + 0.6, c, z), L = N[0];
    strip(N, 'balcony', a, z, main); strip(N, 'tower', b, a, main, color); strip(N, 'window', c, b, main);
    hip(N[1], W0 - 0.1, X1 + 0.75, c - 0.05, z, EAVES, 1); hip(N[1], W0 - 0.1, X1 + 1.1, b - 0.35, a + 0.35, EAVES + 0.25, 1.25);
    side(N, z, 1); side(N, c, -1);
    if (i < 2) for (let f = 0; f < 4; f++) for (const q of [z - 1.4, z - 4.05, z - 6.7]) pane(N, 'z', W0, -1, q - 0.6, q + 0.6, f * FL + 0.55, f * FL + 1.9);
    top(L, W0, XB, a, z); top(L, W0, XF, c, a);
    line(L, X0 - 0.1, X0, c, z); line(L, W0, W0 + 0.1, c, z); line(L, XM - 0.05, XM + 0.05, c, z); line(L, XF - 0.12, XF, c, a); line(L, XB - 0.1, XB, a, z);
    for (const q of [c, a, z - 0.1]) line(L, W0, q === a ? XM : XF, q, q + 0.1); line(L, X0, XB, b, b + 0.1);
    z = c;
  });
  // to the left: the end of the building, at the corner
  wing('S', W0, X1 + 0.6, Z1 + 0.12, SE); side(wings.S, Z1 + 0.12, -1);
  strip(wings.S, 'end', Z1 + 0.12, SE, mat.stucco); hip(wings.S[1], W0 - 0.1, X1 + 0.75, Z1 + 0.12, SE + 0.4, EAVES, 1);
  for (let f = 0; f < 4; f++) for (const x of [-6.2, -2.4, 1.4, 4.8]) pane(wings.S, 'x', SE, 1, x - 0.5, x + 0.5, f * FL + 0.6, f * FL + 1.9);
  // around the courtyard: windows on the side of the garden and on the outer side
  const block = (id, x0, x1, z0, z1, faces, tint) => {
    const w = wing(id, x0, x1, z0, z1);
    for (let f = 0; f < 4; f++) {
      mass(w, x0, x1, f * FL, (f + 1) * FL, z0, z1, f === 3 && tint === mat.stucco ? mat.brown : tint);
      for (const [axis, c, s] of faces) { const [a, b] = axis === 'z' ? [z0, z1] : [x0, x1], n = Math.round((b - a) / 3), d = (b - a) / n; for (let k = 0; k < n; k++) pane(w, axis, c, s, a + (k + 0.5) * d - 0.6, a + (k + 0.5) * d + 0.6, f * FL + 0.55, f * FL + 1.9); }
    }
    hip(w[1], x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, EAVES, 1.3);
    top(w[0], x0, x1, z0, z1); line(w[0], x0, x1, z0, z0 + 0.1); line(w[0], x0, x1, z1 - 0.1, z1); line(w[0], x0, x0 + 0.1, z0, z1); line(w[0], x1 - 0.1, x1, z0, z1);
    if (x1 - x0 > z1 - z0) line(w[0], (x0 + x1) / 2, (x0 + x1) / 2 + 0.1, z0, z1); else line(w[0], x0, x1, (z0 + z1) / 2, (z0 + z1) / 2 + 0.1);
  };
  const CL = Z1 + 0.12, CM = (CX + W0) / 2;
  block('L0', CM, W0, CL, SE, [['x', CL, -1], ['x', SE, 1]], mat.stucco); block('L1', CX, CM, CL, SE, [['x', CL, -1], ['x', SE, 1]], mat.taupe);
  block('R0', CM, W0, NE, CR, [['x', CR, 1], ['x', NE, -1]], mat.stucco); block('R1', CX, CM, NE, CR, [['x', CR, 1], ['x', NE, -1]], mat.taupe);
  [[NE, CR, mat.stucco], [CR, -13.9, mat.taupe], [-13.9, -4.6, mat.stucco], [-4.6, CL, mat.taupe], [CL, SE, mat.stucco]].forEach(([a, b, m], i) => block('B' + i, WE, CX, a, b, i % 4 ? [['z', CX, 1], ['z', WE, -1]] : [['z', WE, -1]], m));
  top(wings.S[0], W0, XF, Z1 + 0.12, SE); for (const x of [W0, X0 - 0.1, XM, XF - 0.12]) line(wings.S[0], x, x + 0.1, Z1 + 0.12, SE); for (const q of [Z1 + 0.12, SE - 0.12]) line(wings.S[0], W0, XF, q, q + 0.1);
  // the way in beside our office: steps and rails
  for (let i = 0; i < 5; i++) body.add(at(XF, XF + 1.25 - i * 0.25, 0, 0.17 * (i + 1), Z0 - 2.1, Z0 - 0.95, mat.concrete));
  for (const q of [Z0 - 2.14, Z0 - 0.93]) { body.add(tube([XF, F + 0.75, q], [XF + 1.25, 0.95, q], 0.02, mat.black)); for (const [x, y] of [[XF + 0.05, F + 0.72], [XF + 1.22, 0.96]]) body.add(tube([x, 0, q], [x, y, q], 0.018, mat.black)); }

  // under everything the level of the parking with its black gates; the sidewalk with palm trees
  body.add(at(WE, XF, 0, F - 0.06, NE + 0.02, SE, mat.stucco2));
  for (let k = 0; k < 14; k++) { const a = SE - 2.1 - k * 2.7, b = a + 1.6; if (a < Z0 && a > Z0 - 3.2) continue; body.add(at(X1 + 0.1, X1 + 0.13, 0.12, 0.7, a, b, mat.black)); for (let q = a + 0.12; q < b; q += 0.16) body.add(at(X1 + 0.13, X1 + 0.15, 0.1, 0.72, q, q + 0.025, mat.dark)); }
  body.add(at(XF, 8.75, -0.02, 0.03, -42, 42, mat.concrete), at(8.62, 8.78, -0.02, 0.06, -42, 42, mat.red), at(WE, XF, -0.02, 0.028, SE, SE + 2.4, mat.concrete), at(WE - 1.6, WE, -0.02, 0.028, NE, SE, mat.concrete));
  for (let q = -41; q < 42; q += 1.4) body.add(at(X1 + 0.13, 8.6, 0.03, 0.033, q, q + 0.02, mat.asphalt));
  body.add(rod('y', 0.1, 0.34, mat.yellow, 8.1, 0.2, -0.6), ball(0.1, mat.yellow, 8.1, 0.38, -0.6), rod('z', 0.045, 0.32, mat.yellow, 8.1, 0.27, -0.6), rod('y', 0.13, 0.04, mat.yellow, 8.1, 0.05, -0.6));      // the hydrant
  for (const q of [7.4, -7.9, -15.4, -23]) {
    body.add(rod('y', 0.11, 4.4, mat.trunk, 7.9, 2.2, q, 0.08), ball(0.16, mat.trunk, 7.9, 4.4, q));
    for (let i = 0; i < 9; i++) { const a = i * 0.7, leaf = p => [7.9 + p * Math.cos(a), 4.45 + 0.42 * Math.sin(p * 2.3) - 0.12 * p * p, q + p * Math.sin(a)]; for (let k = 0; k < 4; k++) body.add(tube(leaf(k * 0.36), leaf(k * 0.36 + 0.38), 0.1 - k * 0.018, mat.leaf)); }
  }
  const tree = (x, y, z, k = 1) => body.add(rod('y', 0.1 * k, 1.3 * k, mat.trunk, x, y + 0.65 * k, z), ball(0.85 * k, mat.leaf, x, y + 1.75 * k, z), ball(0.6 * k, mat.hedge, x + 0.45 * k, y + 1.45 * k, z + 0.35 * k), ball(0.55 * k, mat.leaf, x - 0.45 * k, y + 1.4 * k, z - 0.3 * k));
  for (let i = 0; i < 6; i++) tree(WE - 3.4 - (i % 2) * 2, 0, NE + 3 + i * 6.2, 1.15);
  for (let i = 0; i < 6; i++) tree(-31 + i * 4.2, 0, SE + 1.6, 1.05);

  /* The courtyard behind our front door, as from the air: a lawn with a terrace, hedges in low white walls, trees along the houses, curved beds at both ends. It lies on the roof of the parking, level with our floor. */
  {
    const G = F - 0.06, LX = -18.6, LZ = -7.6;      // the ground; the middle of the lawn
    body.add(at(CX, X0 - 0.12, G, F - 0.03, CR, CL, mat.paver), at(W0 + 0.1, X0 - 0.12, F - 0.03, F - 0.015, Z0 - 0.12, CL, mat.concrete), at(X0 - 0.85, X0 - 0.2, F - 0.015, F + 0.005, -2.3, -1.3, mat.brown, 0.01));      // ..., the porch, the doormat
    const bed = (x0, x1, z0, z1, h = 0.3, m = mat.hedge) => body.add(at(x0, x1, G, F + 0.12, z0, z1, mat.trim), at(x0 + 0.08, x1 - 0.08, F, F + 0.12 + h, z0 + 0.08, z1 - 0.08, m, 0.06));
    const grass = (x0, x1, z0, z1) => body.add(at(x0 - 0.1, x1 + 0.1, G, F, z0 - 0.1, z1 + 0.1, mat.trim), at(x0, x1, G, F + 0.02, z0, z1, mat.grass));
    grass(LX - 5, LX + 5, LZ - 4.6, LZ + 4.6);
    for (let i = 0; i < 5; i++) body.add(at(LX - 5 + i * 2, LX - 4 + i * 2, F, F + 0.024, LZ - 4.6, LZ + 4.6, mat.grass2));      // mown in stripes
    grass(-12.4, W0 - 0.15, -11.5, CL - 0.5); for (let i = 0; i < 6; i++) body.add(at(W0 - 0.75 - i * 0.7, W0 - 0.2 - i * 0.7, F, F + 0.035, -2.4, -1.2, mat.concrete, 0.01));      // grass right behind our door, with a path of slabs
    bed(-12.4, -11.8, -0.4, CL - 0.5); bed(-12.4, -11.8, -11.5, -3.6);
    for (const s of [-1, 1]) for (const q of [-3.4, 0.2, 3.6]) bed(LX + q - 1.1, LX + q + 1.1, LZ + s * 5.2 - 0.4, LZ + s * 5.2 + 0.4, 0.35);
    for (let i = 0; i < 4; i++) { const x = -26 + i * 4; bed(x - 0.8, x + 0.8, 1.7, 3.3, 0.06, mat.grass); tree(x, F, 2.5, 0.95); bed(x - 1.1, x + 1.1, -17.2, -15, 0.1, mat.grass); tree(x, F, -16.1, 0.8); bed(x - 0.9, x + 0.9, -21.4, -20.2, 0.25); }
    for (let i = 0; i < 9; i++) { const t = (i - 4) / 4, x = CX + 1.1 + 1.5 * (1 - t * t), q = LZ + t * 9; body.add(ball(0.75, i % 2 ? mat.leaf : mat.hedge, x, F + 0.4, q), at(CX + 0.1, x + 0.75, G, F + 0.14, q - 1.15, q + 1.15, mat.trim)); }
    tree(-10.4, F, 2.6, 0.9); tree(-10.2, F, -9.4, 0.9);
    for (const q of [-3, 3]) body.add(at(-13.4, -13, F + 0.2, F + 0.27, LZ + q - 0.7, LZ + q + 0.7, mat.wood, 0.02), at(-13.32, -13.08, F - 0.03, F + 0.2, LZ + q - 0.6, LZ + q - 0.5, mat.black), at(-13.32, -13.08, F - 0.03, F + 0.2, LZ + q + 0.5, LZ + q + 0.6, mat.black));      // benches
  }

  /* The floors above ours and the roof: they come down with the roof button and close the hole. */
  {
    const to = [cap, cap], a = Z0 - 0.12, b = Z1 + 0.12;
    for (const q of [a, -0.2, b - 0.3]) mass(to, W0, W0 + 0.3, 0, FL, q, q + 0.3, mat.stucco);      // the porch at our front door
    for (let f = 1; f < 4; f++) for (const q of [-2.8, 0.2, 3.2]) pane(to, 'z', W0, -1, q - 0.6, q + 0.6, f * FL + 0.55, f * FL + 1.9);
    strip(to, 'window', a, -1.47, mat.stucco, null, 1); strip(to, 'tower', -1.47, ZS + 0.02, mat.stucco, mat.coal, 1); strip(to, 'balcony', ZS + 0.02, b, mat.stucco, null, 1);
    hip(cap, W0 - 0.1, X1 + 0.75, a, b, EAVES, 1); hip(cap, W0 - 0.1, X1 + 1.1, -1.75, 1.95, EAVES + 0.25, 1.25);
    merge(cap); cap.visible = false;
  }
  /* The clear copy of a tall part. First only its depth is drawn, then its colors: so just one thin layer lies over the rooms, however much of the house is before them. Fingers go through it. */
  const clear = new Map(), depth = new T.MeshBasicMaterial({ colorWrite: false, transparent: true });
  const glassy = m => { if (!clear.has(m)) { const c = m.clone(); Object.assign(c, { transparent: true, opacity: 0.13, depthWrite: false }); clear.set(m, c); } return clear.get(m); };
  for (const k in wings) {
    const [low, tall] = wings[k], g = ghosts[k] = group(); merge(low); merge(tall);
    tall.traverse(o => { if (!o.isMesh) return; o.castShadow = false;      // its shadow would lie over our rooms
      for (const [m, n] of [[depth, 5], [glassy(o.material), 6]]) { const c = new T.Mesh(o.geometry, m); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.renderOrder = n; c.raycast = () => {}; g.add(c); } });
    g.visible = false;
  }

  /* ---------- the furniture ---------- */

  /* Puts a piece at its place: where the middle of its back is, and where it looks. up: what hangs on the wall and goes with its upper half. */
  const stand = (x, z, ry, p, y = F) => {
    const put = list => { const g = group(...list); g.position.set(x, y, z); g.rotation.y = ry; return g; };
    return { ...p, still: p.still?.length ? [put(p.still)] : [], moves: p.moves?.length ? [put(p.moves)] : [], up: p.up?.length ? put(p.up) : null, more: (p.more || []).map(m => ({ ...m, moves: [put(m.moves)] })) };
  };
  const handle = (x, y, z, w = 0.2) => rod('x', 0.009, w, mat.steel, x, y, z + 0.025);
  const lower = (x0, x1, d = 0.6, open = -1) => {      // a kitchen cabinet with its counter
    const n = Math.max(1, Math.round((x1 - x0) / 0.45)), w = (x1 - x0) / n, g = [at(x0, x1, 0, 0.09, 0, d - 0.07, mat.black), at(x0, x1, 0.09, 0.88, 0, d - 0.02, mat.espresso), at(x0, x1, 0.88, 0.94, 0, d + 0.02, mat.counter, 0.012)];
    for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.012, b = a + w - 0.024; g.push(at(a, b, 0.1, 0.66, d - 0.02, d, mat.espresso2), handle((a + b) / 2, 0.6, d)); if (i === open) g.push(at(a, b, 0.68, 0.865, d - 0.021, d - 0.018, mat.black)); else g.push(at(a, b, 0.68, 0.865, d - 0.02, d, mat.espresso2), handle((a + b) / 2, 0.8, d)); }
    return g;
  };
  const upper = (w, what) => {      // a cupboard on the wall, two doors
    const a = -w / 2, b = w / 2, y0 = 1.38, y1 = 2.12, d = 0.32, S = mat.inside;
    const still = [at(-0.015, 0.015, y0, y1, d - 0.012, d - 0.002, mat.espresso), at(a, b, y0, y1, 0, 0.02, S), at(a, a + 0.02, y0, y1, 0, d, mat.espresso), at(b - 0.02, b, y0, y1, 0, d, mat.espresso), at(a, b, y1 - 0.02, y1 + 0.04, 0, d + 0.02, mat.espresso), at(a, b, y0, y0 + 0.02, 0, d, mat.espresso), at(a + 0.02, b - 0.02, y0 + 0.02, y0 + 0.03, 0.02, d, S), at(a + 0.02, b - 0.02, 1.73, 1.75, 0.02, d - 0.02, S)];
    const xs = Array.from({ length: Math.floor((w - 0.1) / 0.2) }, (_, i, l) => a + 0.16 + i * 0.2);
    xs.forEach((x, i) => {
      if (what === 'plates') { for (let k = 0; k < 4; k++) still.push(rod('y', 0.06, 0.012, mat.white, x, 1.42 + k * 0.022, 0.17, 0.085)); still.push(i % 2 ? rod('y', 0.04, 0.09, mat.teal, x, 1.8, 0.17, 0.05) : rod('y', 0.045, 0.06, mat.yellow, x, 1.785, 0.17, 0.08)); }
      else if (what === 'cookies') { still.push(i % 2 ? at(x - 0.06, x + 0.06, 1.41, 1.63, 0.1, 0.2, [mat.blue, mat.red][(i >> 1) % 2], 0.01) : rod('y', 0.065, 0.18, mat.clear, x, 1.5, 0.17)); if (i % 2 === 0) { for (let k = 0; k < 5; k++) still.push(rod('y', 0.045, 0.022, mat.wood, x, 1.425 + k * 0.027, 0.17)); still.push(rod('y', 0.06, 0.03, mat.red, x, 1.6, 0.17)); } still.push(at(x - 0.05, x + 0.05, 1.75, 1.75 + 0.14 + (i % 3) * 0.05, 0.1, 0.2, [mat.orange, mat.lime, mat.purple, mat.yellow][i % 4], 0.01)); }
      else still.push(rod('y', 0.04, 0.1, [mat.red, mat.blue, mat.yellow, mat.teal][i % 4], x, 1.46, 0.17), rod('y', 0.05, 0.12, mat.steel, x, 1.81, 0.17));
    });
    const leaf = s => joint([s * w / 2, 0, d], at(s < 0 ? a : 0.001, s < 0 ? -0.001 : b, y0 + 0.004, y1 - 0.004, d, d + 0.02, mat.espresso2), handle(s * w / 4, y0 + 0.07, d + 0.02)), L = leaf(-1), R = leaf(1);
    return { still: [], up: [merge2(still), L, R], act: k => { L.rotation.y = -1.85 * k; R.rotation.y = 1.85 * k; } };
  };
  const merge2 = list => { const g = group(...list); merge(g); return g; };
  const faucet = (x, y, z) => [rod('y', 0.014, 0.24, mat.steel, x, y + 0.12, z), rod('z', 0.013, 0.17, mat.steel, x, y + 0.24, z + 0.075), rod('y', 0.012, 0.05, mat.steel, x, y + 0.22, z + 0.155)];
  const stream = (x, y, z, len, r = 0.012) => joint([x, y, z], rod('y', r, len, mat.water, x, y - len / 2, z));
  const garment = (x, z, i, len) => { const m = [mat.purple, mat.linen, mat.blue, mat.pink, mat.grey, mat.lime, mat.red, mat.teal, mat.black, mat.yellow][i % 10]; return at(x - 0.03, x + 0.03, 1.12 - len, 1.1, z - 0.17, z + 0.17, m, 0.02); };
  const pile = (x, y, z, i, w = 0.28) => [0, 1, 2, 3].map(k => at(x - w / 2, x + w / 2 - (k % 2) * 0.02, y + k * 0.045, y + 0.042 + k * 0.045, z - 0.12, z + 0.12, [mat.red, mat.linen, mat.blue, mat.black, mat.teal, mat.pink, mat.grey, mat.purple][(i * 3 + k) % 8], 0.012));
  const door = (w, h, s, m = mat.white, glassy = false) => {      // hinge at x = 0
    const g = glassy ? [at(0, w, 0.01, 0.2, -0.02, 0.02, m), at(0, 0.1, 0.2, h, -0.02, 0.02, m), at(w - 0.1, w, 0.2, h, -0.02, 0.02, m), at(0.1, w - 0.1, 0.2, h, -0.008, 0.008, mat.glass)] : [at(0, w, 0.01, h, -0.02, 0.02, m), ...[1, -1].map(z => at(0.1, w - 0.1, 0.12, h - 0.1, Math.min(z * 0.02, z * 0.028), Math.max(z * 0.02, z * 0.028), mat.trim))];
    for (const z of [1, -1]) g.push(rod('x', 0.013, 0.12, mat.steel, w - 0.12, 0.98, z * 0.06), rod('z', 0.012, 0.05, mat.steel, w - 0.07, 0.98, z * 0.04));
    const leaf = joint([0, 0, 0], ...g);
    return { moves: [leaf], act: k => { leaf.rotation.y = s * 1.45 * k; } };
  };

  const planks = (x0, x1, z0, z1) => { const out = []; let r = 0; for (let z = z0; z < z1 - 0.01; z += 0.2, r++) for (let x = x0 - (r * 0.47 % 1.3), i = 0; x < x1; x += 1.3, i++) { const a = Math.max(x, x0), b = Math.min(x + 1.29, x1); if (b - a > 0.02) out.push(at(a, b, F - 0.06, F, z, Math.min(z + 0.192, z1), [mat.plank, mat.plank2, mat.plank3][(r * 2 + i) % 3])); } return out; };
  const tiles = (x0, x1, z0, z1) => { const out = []; let r = 0; for (let x = x0; x < x1 - 0.01; x += 0.32, r++) for (let z = z0 - (r % 2) * 0.3; z < z1; z += 0.6) { const a = Math.max(z, z0), b = Math.min(z + 0.59, z1); if (b - a > 0.02) out.push(at(x, Math.min(x + 0.31, x1), F - 0.06, F, a, b, (r + Math.round(z * 3)) % 3 ? mat.tile : mat.tile2)); } return out; };
  const soft = (x0, x1, z0, z1, m) => at(x0, x1, F - 0.06, F, z0, z1, m);
  const ROOMS = [      // name, camera, its floor
    ['Kitchen', () => planks(X0, -2.95, -1.1, ZS)], ['Living room', () => [...planks(-2.95, XM, -1.1, ZS), ...planks(XM, X1, ZO, ZS)]],
    ['Office', () => [soft(XM, X1, Z0, ZO, mat.carpet), soft(-1.25, XM, Z0, ZN, mat.carpet)]], ['Bedroom', () => [soft(XM, XB, ZS, Z1, mat.carpet2)]],
    ['Bathroom', () => tiles(X0, -3, Z0, ZN)], ['Bathroom', () => tiles(X0, XM, ZB, Z1)], ['Closet', () => [soft(X0, XM, ZS, ZB, mat.carpet2)]], ['Balcony', () => [soft(XB, X1, ZS, Z1, mat.concrete)]],
    ['Hallway', () => [...planks(X0, XM, ZN, -1.1), ...planks(-3, -1.25, Z0, ZN)]]];

  const lampLight = (x, y, z) => { const l = new T.PointLight('#ffd08a', 0, 5, 1.5); l.position.set(x, y, z); return l; };
  const lamps = [lampLight(4.72, F + 1.7, 1.2), lampLight(0.45, F + 1.8, 4.2)];
  const puffs = [], puffRoot = group();      // clouds of steam and smoke
  const puff = (x, y, z, size, rise = 0.45) => {
    let p = puffs.find(q => q.t >= 1);
    if (!p) { if (puffs.length > 30) return; p = { o: mesh(new T.IcosahedronGeometry(1, 2), mat.steam) }; p.o.castShadow = p.o.receiveShadow = false; p.o.raycast = () => {}; puffRoot.add(p.o); puffs.push(p); }
    Object.assign(p, { t: 0, x, y, z, size, rise, dx: (Math.random() - 0.5) * 0.14, dz: (Math.random() - 0.5) * 0.14 }); p.o.visible = true;
  };

  /* The kitchen game (by touches only). The stove boils the water, the pasta goes into the pot, from there onto the plate; the cucumber from the fridge lies beside it, before or after; the juice from the fridge goes into
     the glass; plate, glass, fork and spoon go to the table. Eaten and drunk up they are dirty: a touch takes them to the sink, or into the dishwasher when its door is open. Clean again they go back to their places by themselves. */
  const POT = [-4.66, F + 0.965, 1.12], BOX = [-4.2, F + 0.94, 1.34], DISH = [-3.86, F + 0.945, 1.2], TABLE = [-2.3, F + 0.76, 0.35], CUKE = [-6, F + 1.33, -0.035], JUICE = [-6.02, F + 1.066, -0.35], BRUSH = [-3.58, F + 0.862, -3.76], PASTE = [-3.58, F + 0.876, -3.94];
  const cook = { heat: 0, at: 'box', done: 0, busy: false, cuke: true };
  const thing = (home, table, sink, rack, more) => ({ o: null, home, table, sink, rack, at: 'home', dirty: false, wash: 0, ...more });
  const things = {
    plate: thing(DISH, TABLE, [-3.35, F + 0.965, 0.1], [-3.36, F + 0.465, 0.69], { pasta: false, cuke: false, tilt: Math.PI / 2 }), glass: thing([-3.48, F + 0.945, 1.2], [-2.5, F + 0.76, 0.06], [-3.35, F + 0.965, 0.33], [-3.44, F + 0.645, 0.56], { juice: 0 }),
    fork: thing([-4.21, F + 0.715, 1.18], [-2.28, F + 0.76, 0.57], [-3.36, F + 0.99, 0.06], [-3.42, F + 0.32, 0.49]), spoon: thing([-4.21, F + 0.715, 1.04], [-2.28, F + 0.76, 0.13], [-3.34, F + 0.99, 0.15], [-3.42, F + 0.32, 0.52]),
  };
  const ends = { rack: 0, drawer: 0 }, ws = { leaf: null, lamp: null, run: 0, ready: false }, teeth = { paste: false, busy: false };      // how far the rack and the drawer are out; the dishwasher; the toothbrush
  const place = (t, where) => { const [x, y, z] = t[where]; return where === 'rack' ? [x - ends.rack, y, z] : where === 'home' && (t === things.fork || t === things.spoon) ? [x, y, z - ends.drawer] : [x, y, z]; };
  const settle = () => { for (const t of Object.values(things)) if (t.o && t.at !== 'air') t.o.position.set(...place(t, t.at)); };
  let pot, potIn, bubbles, box1, falling, dish, meal, slices, smear, juice, dregs, cuke, carton, brush, paste, stripe;
  const nest = (r, n) => Array.from({ length: n }, (_, i) => ring(r * (0.45 + 0.5 * ((i * 7) % 5) / 5), 0.0085, mat.noodle, (i % 3 - 1) * r * 0.25, i * 0.007, ((i * 2) % 3 - 1) * r * 0.25));

  const build = {
    floor: i => ({ still: ROOMS[i][1](), name: ROOMS[i][0], room: true }),
    rug() {
      const x0 = 0.55, x1 = 4.35, z0 = -0.95, z1 = 0.95, out = [at(x0, x1, F, F + 0.015, z0, z1, mat.rugW)], n = 5, w = (x1 - x0 - 0.1) / n;
      for (let c = 0; c < n; c++) for (let z = z0 + 0.05, k = 0; z < z1 - 0.06; z += 0.135, k++) out.push(at(x0 + 0.08 + c * w, x0 + 0.02 + (c + 1) * w, F + 0.015, F + 0.02, z + (c % 2) * 0.02, z + 0.075 + (c % 2) * 0.02, mat.rugB));
      return { still: out };
    },
    fdoor: () => stand(X0, -2.25, WEST, door(0.9, 2.02, 1)),
    door: i => [() => stand(XM, -2.3, WEST, door(0.75, 1.22, -1)), () => stand(0.45, ZS, NORTH, door(0.85, 1.22, 1)), () => stand(-3, -2.55, EAST, door(0.75, 1.22, 1)), () => stand(-1.9, ZB, SOUTH, door(0.75, 1.22, -1))][i](),
    ldoor: () => ({ ...stand(-2.9, -3.42, SOUTH, door(0.9, 1.22, -1)), wide: true }),
    bdoor: () => stand(5.95, ZS, NORTH, door(0.85, 1.22, -1, mat.white, true)),
    towels() {
      const p = stand(-1.9, -2.55, EAST, door(0.75, 1.22, 1)), out = [];
      for (const y of [0.35, 0.8]) { out.push(at(-1.84, -1.31, F + y, F + y + 0.02, -4.1, -2.5, mat.trim)); for (let k = 0; k < 4; k++) out.push(...pile(-1.55, F + y + 0.02, -3.85 + k * 0.38, k + (y > 0.5 ? 3 : 0), 0.34)); }
      return { ...p, still: out };
    },
    slide() {
      const leaf = (z0, x) => joint([XM + x, F, z0], at(XM + x - 0.015, XM + x + 0.015, F + 0.02, F + 1.22, z0, z0 + 0.77, mat.white), at(XM + x + 0.012, XM + x + 0.022, F + 0.12, F + 1.12, z0 + 0.08, z0 + 0.69, mat.trim)), a = leaf(-4.05, -0.025), b = leaf(-3.32, 0.025), out = [rod('z', 0.012, 1.6, mat.steel, -0.92, F + 1.13, -3.3)];
      for (let k = 0; k < 15; k++) { const g = garment(0, 0, k * 3, 0.55 + (k % 3) * 0.12); g.rotation.y = Math.PI / 2; g.position.x = -0.92; g.position.z = -4 + k * 0.1; g.position.y += F; out.push(g); }
      return { still: out, moves: [a, b], act: k => { b.position.z = -3.32 - 0.7 * k; } };
    },

    cabinet: i => [() => stand(-6.42, 0.6, EAST, { still: lower(-0.35, 0.35) }), () => stand(-5.835, 1.53, NORTH, { still: lower(-0.585, 0.585) }), () => {      // the drawer beside the stove holds the fork and the spoon
      const a = 0.25, b = 0.703, d = 0.6, m = (a + b) / 2, box2 = joint([0, 0, 0], at(a, b, 0.68, 0.865, d - 0.02, d, mat.espresso2), handle(m, 0.8, d), at(a + 0.02, b - 0.02, 0.7, 0.71, d - 0.4, d - 0.02, mat.inside), at(a + 0.02, a + 0.035, 0.7, 0.8, d - 0.4, d - 0.02, mat.inside), at(b - 0.035, b - 0.02, 0.7, 0.8, d - 0.4, d - 0.02, mat.inside), at(a + 0.02, b - 0.02, 0.7, 0.8, d - 0.4, d - 0.385, mat.inside), at(a + 0.03, b - 0.03, 0.71, 0.75, d - 0.186, d - 0.178, mat.inside));
      const p = stand(-3.735, 1.53, NORTH, { still: lower(-0.715, 0.715, d, 2), more: [{ name: 'Drawer', moves: [box2], look: 'drawer', act: k => { box2.position.z = 0.36 * k; ends.drawer = 0.36 * k; settle(); } }] });
      const S = mat.steel, piece = (key, head) => { const [x, y, z] = things[key].home; return things[key].o = joint([x, y, z], at(x - 0.02, x + 0.11, y, y + 0.009, z - 0.008, z + 0.008, S), ...head(x, y, z)); };
      const fork = piece('fork', (x, y, z) => [at(x - 0.055, x - 0.02, y, y + 0.009, z - 0.023, z + 0.023, S), ...[-1, 0, 1].map(k => at(x - 0.11, x - 0.05, y, y + 0.009, z + k * 0.017 - 0.005, z + k * 0.017 + 0.005, S))]);
      const spoon = piece('spoon', (x, y, z) => { const o = mesh(new T.SphereGeometry(0.03, 16, 10).scale(1.5, 0.3, 1), S, x - 0.06, y + 0.006, z); return [o]; });
      easy(fork, 0.25, 0.05, 0.1); easy(spoon, 0.25, 0.05, 0.1);
      p.more.push({ name: 'Fork', moves: [fork], cook: 'fork' }, { name: 'Spoon', moves: [spoon], cook: 'spoon' });
      return p;
    }][i](),
    fridge() {
      const w = 0.4, d = 0.6, y0 = 0.62, y1 = 1.7, S = mat.steel, light = glow('#f7fbff', '#e9f6ff');
      const leaf = s => joint([s * w, 0, d], at(s < 0 ? -w : 0.004, s < 0 ? -0.004 : w, y0, y1, d, d + 0.07, S, 0.015), rod('y', 0.012, 0.75, mat.dark, s * 0.05, 1.15, d + 0.1), at(s < 0 ? -w + 0.05 : 0.05, s < 0 ? -0.05 : w - 0.05, y0 + 0.3, y0 + 0.42, d - 0.05, d, mat.trim), ...[0, 1, 2].map(k => rod('y', 0.028, 0.16, [mat.red, mat.yellow, mat.orange, mat.lime][(k + (s > 0 ? 1 : 0)) % 4], s * (0.1 + k * 0.1), y0 + 0.47, d - 0.035)),
        ...(s < 0 ? [at(-0.33, -0.2, 1.45, 1.56, d + 0.07, d + 0.078, mat.yellow), at(-0.3, -0.16, 1.05, 1.28, d + 0.07, d + 0.076, mat.white)] : [at(0.14, 0.32, 0.98, 1.3, d + 0.07, d + 0.076, mat.white), ball(0.035, mat.red, 0.2, 1.48, d + 0.075), ball(0.035, mat.red, 0.25, 1.48, d + 0.075)])), L = leaf(-1), R = leaf(1);
      const food = []; [mat.red, mat.lime, mat.yellow, mat.orange, mat.purple, mat.white].forEach((m, i) => { if (i !== 1 && i !== 2) food.push(ball(0.05, m, -0.28 + i * 0.11, 1.35, 0.4)); if (i < 4) food.push(i % 2 ? at(-0.31 + i * 0.11, -0.23 + i * 0.11, 0.96, 1.14, 0.35, 0.45, m, 0.01) : rod('y', 0.04, 0.14, m, -0.27 + i * 0.11, 1.03, 0.4)); });
      const still = [at(-w, w, 0, 0.06, 0, d - 0.02, mat.dark), at(-w, w, 0.06, 0.6, 0, 0.12, mat.dark), at(-w, w, 0.58, y0 + 0.02, 0, d, mat.dark), at(-w, w, y1 - 0.02, y1 + 0.02, 0, d + 0.04, mat.dark), at(-w, -w + 0.03, 0.06, y1, 0, d, mat.dark), at(w - 0.03, w, 0.06, y1, 0, d, mat.dark), at(-w + 0.03, w - 0.03, y0, y1, 0, 0.05, light), at(-w + 0.03, w - 0.03, 0.94, 0.955, 0.05, d - 0.08, mat.trim), at(-w + 0.03, w - 0.03, 1.28, 1.295, 0.05, d - 0.08, mat.trim), at(-0.35, 0.35, y0 + 0.02, y0 + 0.2, 0.15, d - 0.08, mat.clear), at(-0.3, 0, y0 + 0.04, y0 + 0.16, 0.2, 0.45, mat.lime, 0.03), ...food];
      const box2 = joint([0, 0, 0], at(-w + 0.005, w - 0.005, 0.07, 0.57, d, d + 0.07, S, 0.015), rod('x', 0.014, 0.6, S, 0, 0.5, d + 0.11), at(-w + 0.05, w - 0.05, 0.12, 0.14, 0.15, d, mat.trim), at(-w + 0.05, -w + 0.065, 0.14, 0.4, 0.15, d, mat.trim), at(w - 0.065, w - 0.05, 0.14, 0.4, 0.15, d, mat.trim), at(-0.28, -0.05, 0.14, 0.42, 0.3, 0.42, mat.red, 0.01), at(0, 0.25, 0.14, 0.36, 0.28, 0.45, mat.pink, 0.02), at(-0.2, 0.15, 0.14, 0.3, 0.47, 0.56, mat.blue, 0.01));
      const p = stand(-6.42, -0.15, EAST, { still, moves: [L, R], look: 'cook', act: k => { L.rotation.y = -1.8 * k; R.rotation.y = 1.8 * k; light.emissiveIntensity = 0.7 * k; }, more: [{ name: 'Freezer', moves: [box2], act: k => { box2.position.z = 0.38 * k; } }] });
      { const [x, y, z] = CUKE; cuke = joint(CUKE, rod('z', 0.032, 0.17, mat.cuke, x, y, z), ball(0.032, mat.cuke, x, y, z - 0.085), ball(0.03, mat.cuke, x, y, z + 0.085), rod('z', 0.008, 0.03, mat.lime, x, y, z + 0.125)); }
      { const [x, y, z] = JUICE; carton = joint(JUICE, at(x - 0.045, x + 0.045, y - 0.11, y + 0.07, z - 0.045, z + 0.045, mat.juice, 0.004), at(x - 0.03, x + 0.03, y + 0.07, y + 0.1, z - 0.045, z + 0.045, mat.white, 0.004), at(x - 0.006, x + 0.006, y + 0.1, y + 0.125, z - 0.045, z + 0.045, mat.white), rod('x', 0.016, 0.02, mat.red, x + 0.04, y + 0.085, z), ...[-1, 1].flatMap(k => [at(x - 0.032, x + 0.032, y - 0.06, y + 0.04, z + k * 0.0455 - 0.002, z + k * 0.0455 + 0.002, mat.white)]), at(x + 0.044, x + 0.047, y - 0.06, y + 0.04, z - 0.032, z + 0.032, mat.white), rod('x', 0.024, 0.004, mat.orange, x + 0.047, y - 0.01, z)); }
      easy(cuke, 0.12, 0.13, 0.27); easy(carton, 0.13, 0.26, 0.13);
      p.more.push({ name: 'Cucumber', moves: [cuke], cook: 'cuke' }, { name: 'Juice', moves: [carton], cook: 'juice' });
      return p;
    },
    stove() {
      const w = 0.4, d = 0.6, hot = glow('#2b2d35', '#ff3a14'), oven = glow('#3a2a22', '#ff8a2a'), rings = [[-0.19, 0.17, 0.09], [0.19, 0.17, 0.11], [-0.19, 0.43, 0.12], [0.19, 0.43, 0.09]].flatMap(([x, z, r]) => [ring(r, 0.007, hot, x, 0.951, z), ring(r * 0.62, 0.007, hot, x, 0.951, z), ring(r * 0.28, 0.007, hot, x, 0.951, z)]);
      const leaf = joint([0, 0.26, d], at(-w + 0.02, w - 0.02, 0.26, 0.78, d, d + 0.035, mat.steel), at(-0.27, 0.27, 0.36, 0.64, d + 0.03, d + 0.04, mat.black), rod('x', 0.014, 0.62, mat.steel, 0, 0.72, d + 0.08));
      return stand(-4.85, 1.53, NORTH, { still: [at(-w, w, 0, 0.24, 0, d, mat.steel), at(-w, w, 0.24, 0.92, 0, 0.05, mat.dark), at(-w, -w + 0.05, 0.24, 0.92, 0, d, mat.dark), at(w - 0.05, w, 0.24, 0.92, 0, d, mat.dark), at(-w, w, 0.8, 0.92, 0, d + 0.02, mat.steel), at(-w, w, 0.92, 0.948, 0, d + 0.02, mat.black, 0.01), at(-w + 0.05, w - 0.05, 0.25, 0.27, 0.05, d - 0.02, oven), at(-w + 0.05, w - 0.05, 0.27, 0.78, 0.05, 0.07, oven), at(-w + 0.05, w - 0.05, 0.48, 0.49, 0.06, d - 0.04, mat.steel),
        at(-w, w, 0.94, 1.14, 0, 0.06, mat.black, 0.01), at(-0.09, 0.09, 1.02, 1.08, 0.06, 0.065, mat.blue), ...[-0.32, -0.21, 0.21, 0.32].map(x => rod('z', 0.028, 0.03, mat.steel, x, 1.05, 0.075)), ...rings],
      act: k => { hot.emissiveIntensity = 1.5 * k; }, run() {}, more: [{ name: 'Oven', moves: [leaf], act: k => { leaf.rotation.x = 1.45 * k; oven.emissiveIntensity = 0.8 * k; } }] });
    },
    sink() {
      const d = 0.6, water = stream(0.12, 1.16, 0.255, 0.26);
      const lid = joint([-0.02, 0, d - 0.01], at(-0.39, -0.02, 0.1, 0.86, d - 0.02, d, mat.espresso2), handle(-0.2, 0.8, d));
      return stand(-3.02, 0.05, WEST, { still: [at(-0.4, 0.4, 0, 0.09, 0, d - 0.07, mat.black), at(-0.4, 0.4, 0.09, 0.11, 0, d - 0.02, mat.inside), at(-0.4, 0.4, 0.09, 0.88, 0, 0.02, mat.inside), at(-0.4, -0.38, 0.09, 0.88, 0, d - 0.02, mat.espresso), at(0, 0.4, 0.09, 0.88, 0.02, d - 0.02, mat.espresso), at(0.01, 0.39, 0.1, 0.86, d - 0.02, d, mat.espresso2), handle(0.2, 0.8, d), at(-0.4, 0.4, 0.88, 0.94, 0, d + 0.02, mat.counter, 0.012), at(-0.13, 0.36, 0.936, 0.95, 0.14, 0.52, mat.steel, 0.006), at(-0.1, 0.33, 0.946, 0.953, 0.17, 0.49, mat.dark),
        ...faucet(0.12, 0.94, 0.1)], moves: [water], act: pour(water), snd: 'water',
      more: [{ name: 'Trash can', moves: [lid, merge2([rod('y', 0.11, 0.4, mat.grey, -0.2, 0.31, 0.32, 0.14), rod('y', 0.15, 0.05, mat.white, -0.2, 0.52, 0.32)])], act: k => { lid.rotation.y = 1.7 * k; } }] });
    },
    dishwasher() {
      const w = 0.24, d = 0.6, inn = [at(-w + 0.02, w - 0.02, 0.3, 0.31, 0.06, d - 0.05, mat.steel), at(-w + 0.02, w - 0.02, 0.63, 0.64, 0.06, d - 0.05, mat.steel)];
      for (let i = 0; i < 2; i++) { inn.push(rod('z', 0.09, 0.012, mat.white, -0.05, 0.4, 0.11 + i * 0.05)); inn.push(rod('y', 0.028, 0.1, [mat.blue, mat.red][i], i % 2 ? 0.1 : -0.1, 0.7, 0.12)); }
      const basket = joint([0, 0, 0], ...inn), leaf = joint([0, 0.11, d], at(-w + 0.008, w - 0.008, 0.11, 0.86, d - 0.02, d + 0.015, mat.steel), at(-w + 0.03, w - 0.03, 0.15, 0.8, d - 0.035, d - 0.02, mat.inside), rod('x', 0.012, 0.34, mat.steel, 0, 0.7, d + 0.045), at(-w + 0.02, w - 0.02, 0.76, 0.85, d + 0.014, d + 0.018, mat.dark));
      ws.lamp = glow('#2f9e44', '#6bff86'); const button = rod('z', 0.028, 0.016, ws.lamp, 0, 0.695, 0.025); leaf.add(button); button.userData.sub = 1; { const q = easy(leaf, 0.14, 0.1, 0.03, 0.695); q.position.z = 0.03; q.userData.sub = 1; } ws.leaf = leaf;      // the button that starts it, on the door
      return stand(-3.02, 0.69, WEST, { still: [at(-w, w, 0, 0.1, 0, d - 0.07, mat.black), at(-w, w, 0.1, 0.12, 0, d - 0.03, mat.inside), at(-w, w, 0.1, 0.88, 0, 0.03, mat.inside), at(-w, -w + 0.015, 0.1, 0.88, 0, d - 0.03, mat.inside), at(w - 0.015, w, 0.1, 0.88, 0, d - 0.03, mat.inside), at(-w, w, 0.88, 0.94, 0, d + 0.02, mat.counter, 0.012)], moves: [leaf, basket], cook: 'washer', act: k => { leaf.rotation.x = 1.5 * k; ends.rack = basket.position.z = 0.22 * Math.max(0, k * 2 - 1); settle(); }, more: [{ name: 'Dishwasher', moves: [], cook: 'start' }] });
    },
    cupboard: i => [() => ({ ...stand(-5.835, 1.54, NORTH, upper(1.17, 'plates')), side: 'K' }), () => ({ ...stand(-3.735, 1.54, NORTH, upper(1.43, 'cookies')), side: 'K' }), () => ({ ...stand(-6.44, 0.72, EAST, upper(0.94, 'cups')), side: 'W' })][i](),
    microwave() {
      const light = glow('#4a4038', '#ffb84a'), plate = joint([-0.08, 1.52, 0.2], rod('y', 0.12, 0.01, mat.white, -0.08, 1.52, 0.2), rod('y', 0.045, 0.08, mat.red, -0.05, 1.565, 0.22), rod('x', 0.01, 0.05, mat.red, 0.005, 1.565, 0.22));
      const still = merge2([at(-0.4, 0.4, 1.44, 1.48, 0, 0.36, mat.steel), at(-0.4, 0.4, 1.8, 1.84, 0, 0.36, mat.steel), at(-0.4, 0.4, 1.44, 1.84, 0, 0.03, light), at(-0.4, -0.34, 1.44, 1.84, 0, 0.38, mat.steel), at(0.2, 0.4, 1.44, 1.84, 0, 0.38, mat.steel), at(0.24, 0.37, 1.72, 1.78, 0.38, 0.385, mat.blue), ...[0, 1, 2].flatMap(r => [0, 1, 2].map(c => at(0.245 + c * 0.043, 0.275 + c * 0.043, 1.5 + r * 0.06, 1.535 + r * 0.06, 0.38, 0.387, mat.dark))), at(-0.34, 0.2, 1.48, 1.8, 0.365, 0.375, mat.clear), rod('y', 0.011, 0.3, mat.steel, 0.17, 1.64, 0.41), at(-0.4, 0.4, 1.86, 2.16, 0, 0.34, mat.espresso2), handle(-0.2, 1.92, 0.34), handle(0.2, 1.92, 0.34)]);
      return { ...stand(-4.85, 1.54, NORTH, { still: [], up: [still, plate], act: k => { light.emissiveIntensity = 1.1 * k; }, run: dt => { plate.rotation.y += dt * 1.6; }, snd: 'hum' }), side: 'K' };
    },

    mirror() {
      const g = group(at(-0.26, 0.26, 0, 1.6, 0, 0.03, mat.trim, 0.01), at(-0.18, 0.18, 0.09, 1.51, 0.03, 0.035, mat.mirror));
      g.position.z = 0.17; g.rotation.x = -0.1;
      return stand(-6.44, -0.94, EAST, { still: [g] });
    },
    shoes() {
      const out = [-0.42, 0.42].flatMap(x => [0.04, 0.26].map(z => rod('y', 0.011, 1.3, mat.steel, x, 0.65, z)));
      for (let r = 0; r < 6; r++) { const y = 0.1 + r * 0.22; for (const z of [0.05, 0.12, 0.19, 0.25]) out.push(rod('x', 0.006, 0.84, mat.steel, 0, y, z)); for (let i = 0; i < 6; i++) { const x = -0.34 + i * 0.136, m = [mat.white, mat.black, mat.red, mat.grey, mat.blue, mat.pink, mat.wood][((i >> 1) + r * 2) % 7]; out.push(at(x - 0.036, x + 0.036, y + 0.008, y + 0.05, 0.05, 0.27, m, 0.012), at(x - 0.034, x + 0.034, y + 0.03, y + 0.1, 0.05, 0.14, m, 0.012)); } }
      return stand(-1.25, -2.33, SOUTH, { still: out });
    },
    table: () => ({ still: [rod('y', 0.52, 0.035, mat.white, TABLE[0], F + 0.74, TABLE[2]), ...[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z]) => at(TABLE[0] + x - 0.025, TABLE[0] + x + 0.025, F, F + 0.73, TABLE[2] + z - 0.025, TABLE[2] + z + 0.025, mat.white))] }),
    chair(i) {
      const still = [at(-0.2, 0.2, 0.42, 0.46, -0.2, 0.2, mat.white, 0.01), at(-0.18, 0.18, 0.46, 0.5, -0.17, 0.19, mat.cushion, 0.018), ...[-0.18, 0.18].flatMap(x => [at(x - 0.018, x + 0.018, 0, 0.95, -0.2, -0.165, mat.white), at(x - 0.018, x + 0.018, 0, 0.42, 0.165, 0.2, mat.white)]), ...[0.6, 0.69, 0.78, 0.88].map(y => at(-0.17, 0.17, y, y + 0.045, -0.195, -0.17, mat.white)), at(-0.17, 0.17, 0.2, 0.225, -0.19, -0.17, mat.white)];
      return i ? stand(TABLE[0], TABLE[2] + 0.75, NORTH, { still }) : stand(TABLE[0], TABLE[2] - 0.75, SOUTH, { still });
    },
    highchair: () => stand(-1.42, TABLE[2], WEST, { still: [...[-0.2, 0.2].flatMap(x => [tube([x, 0, 0.2], [x, 0.82, -0.12], 0.02, mat.wood), tube([x, 0.015, -0.25], [x, 0.015, 0.22], 0.02, mat.wood)]), at(-0.19, 0.19, 0.5, 0.525, -0.12, 0.16, mat.wood, 0.008), at(-0.19, 0.19, 0.24, 0.265, 0, 0.3, mat.wood, 0.008), at(-0.19, 0.19, 0.66, 0.72, -0.12, -0.09, mat.wood), at(-0.19, 0.19, 0.76, 0.82, -0.14, -0.11, mat.wood)] }),

    couch: () => stand(2.7, 1.53, NORTH, { still: [at(-1.55, 1.55, 0.1, 0.36, 0.1, 0.85, mat.green, 0.05), at(-1.6, 1.6, 0.2, 0.8, 0, 0.22, mat.green, 0.07), at(1.42, 1.64, 0.1, 0.56, 0, 0.86, mat.green, 0.06), at(-1.64, -1.42, 0.1, 0.56, 0, 0.86, mat.green, 0.06), at(-1.42, -0.55, 0.1, 0.36, 0.8, 1.45, mat.green, 0.05), at(-1.41, -0.56, 0.34, 0.47, 0.2, 1.44, mat.green2, 0.05), at(-0.53, 0.43, 0.34, 0.47, 0.2, 0.86, mat.green2, 0.05), at(0.45, 1.41, 0.34, 0.47, 0.2, 0.86, mat.green2, 0.05),
      ball(0.17, mat.orange, 1.12, 0.64, 0.36), at(-1.3, -0.95, 0.46, 0.76, 0.2, 0.32, mat.linen, 0.05), ...[-1.5, 1.5].flatMap(x => [0.1, 0.78].map(z => rod('y', 0.025, 0.1, mat.wood2, x, 0.05, z)))] }),
    tvstand() {
      const out = [at(-0.95, 0.95, 0, 0.02, 0, 0.38, mat.white), at(-0.95, 0.95, 0.42, 0.45, 0, 0.38, mat.white), at(-0.95, 0.95, 0, 0.44, 0, 0.015, mat.white)];
      for (let i = 0; i < 6; i++) out.push(at(-0.95 + i * 0.374, -0.92 + i * 0.374, 0, 0.43, 0, 0.38, mat.white));
      [mat.pink, mat.teal, mat.wood].forEach((m, i) => out.push(at(-0.9 + i * 0.748, -0.62 + i * 0.748, 0.03, 0.32, 0.04, 0.37, m, 0.02)));
      for (const c of [1, 3]) for (let k = 0; k < 6; k++) out.push(at(-0.9 + c * 0.374 + k * 0.048, -0.86 + c * 0.374 + k * 0.048, 0.02, 0.27 + (k % 3) * 0.04, 0.08, 0.32, [mat.red, mat.blue, mat.yellow, mat.lime, mat.purple, mat.orange][k]));
      return stand(2.4, -1.39, SOUTH, { still: out });
    },
    tv() {
      const screen = glow('#14171f', '#5ec8ff'), z = 0.232;
      const hill = joint([0, 0.9, z], at(-0.58, 0.58, 0.55, 0.72, z, z + 0.002, mat.lime)), sun = joint([0.38, 1.1, z], rod('z', 0.07, 0.004, mat.yellow, 0.38, 1.1, z + 0.002)), car = joint([0, 0.75, z], at(-0.13, 0.13, 0.75, 0.83, z + 0.004, z + 0.008, mat.red), at(-0.07, 0.07, 0.83, 0.9, z + 0.004, z + 0.008, mat.red), rod('z', 0.032, 0.006, mat.black, -0.07, 0.75, z + 0.01), rod('z', 0.032, 0.006, mat.black, 0.07, 0.75, z + 0.01));
      let t = 0; const show = [hill, sun, car];
      return stand(2.4, -1.39, SOUTH, { still: [at(-0.62, 0.62, 0.5, 1.22, 0.2, 0.225, mat.black), at(-0.59, 0.59, 0.53, 1.19, 0.224, 0.23, screen), at(-0.42, -0.38, 0.45, 0.52, 0.14, 0.29, mat.black), at(0.38, 0.42, 0.45, 0.52, 0.14, 0.29, mat.black)], moves: show, act: k => { screen.emissiveIntensity = 0.9 * k; for (const o of show) o.visible = k > 0.5; }, run: dt => { t += dt; car.position.x = 0.42 * Math.sin(t * 0.9); car.rotation.y = Math.cos(t * 0.9) > 0 ? 0 : Math.PI; car.position.z = z + (car.rotation.y ? 0.014 : 0); car.position.y = 0.75 + 0.01 * Math.abs(Math.sin(t * 9)); } });
    },
    ctable: () => ({ still: [at(1.75, 2.85, F + 0.4, F + 0.44, -0.3, 0.25, mat.wood2, 0.015), ...[1.85, 2.75].flatMap(x => [-0.22, 0.17].map(z => rod('y', 0.018, 0.39, mat.wood2, x, F + 0.215, z, 0.025))), at(2, 2.22, F + 0.44, F + 0.455, -0.15, 0.1, mat.white), at(2.4, 2.6, F + 0.44, F + 0.47, -0.1, 0.12, mat.blue)] }),
    lamp() {
      const bulb = glow('#f4efff', '#ffd98a'), out = [rod('y', 0.15, 0.03, mat.steel, 0, 0.015, 0.2), rod('y', 0.014, 1.2, mat.steel, 0, 0.62, 0.2)];
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5, x = Math.cos(a), z = Math.sin(a); out.push(tube([0, 1.2, 0.2], [x * 0.1, 1.42, 0.2 + z * 0.1], 0.01, mat.steel), rod('y', 0.035, 0.14, bulb, x * 0.11, 1.5, 0.2 + z * 0.11, 0.085)); }
      return stand(4.72, 1.53, NORTH, { still: out, act: k => { bulb.emissiveIntensity = 1.3 * k; lamps[0].intensity = 6 * k; } });
    },
    toys() {
      const x = 3.7, z = -0.55, lid = joint([x, F + 0.32, z - 0.2], at(x - 0.27, x + 0.27, F + 0.31, F + 0.34, z - 0.2, z + 0.2, mat.blue, 0.01)), inn = joint([x, F + 0.2, z], ball(0.08, mat.red, x - 0.12, F + 0.22, z), ball(0.075, mat.yellow, x + 0.05, F + 0.22, z - 0.05), at(x + 0.09, x + 0.2, F + 0.16, F + 0.27, z, z + 0.11, mat.lime, 0.01), ball(0.06, mat.purple, x - 0.02, F + 0.23, z + 0.09));
      const train = [];      // a small wooden train on the rug
      [mat.red, mat.blue, mat.yellow].forEach((m, i) => { const a = 2.95 - i * 0.2; train.push(at(a - 0.08, a + 0.08, F + 0.05, F + (i ? 0.12 : 0.1), 0.5, 0.59, m, 0.01), ...[-0.05, 0.05].flatMap(o => [0.495, 0.595].map(q => rod('z', 0.026, 0.015, mat.black, a + o, F + 0.046, q)))); });
      train.push(at(2.87, 2.95, F + 0.1, F + 0.2, 0.5, 0.59, mat.red, 0.01), rod('y', 0.016, 0.07, mat.black, 3, F + 0.13, 0.545, 0.024));
      const loco = joint([2.75, F, 0.545], ...train);
      return { still: [at(x - 0.27, x + 0.27, F + 0.02, F + 0.05, z - 0.2, z + 0.2, mat.teal), at(x - 0.27, x - 0.25, F + 0.02, F + 0.31, z - 0.2, z + 0.2, mat.teal), at(x + 0.25, x + 0.27, F + 0.02, F + 0.31, z - 0.2, z + 0.2, mat.teal), at(x - 0.27, x + 0.27, F + 0.02, F + 0.31, z - 0.2, z - 0.18, mat.teal), at(x - 0.27, x + 0.27, F + 0.02, F + 0.31, z + 0.18, z + 0.2, mat.teal)], moves: [lid, inn, loco], act: k => { lid.rotation.x = -1.9 * k; inn.position.y = F + 0.2 + 0.14 * k; loco.position.x = 2.75 - 0.9 * k; } };
    },

    desk: () => stand(1.2, -4.12, SOUTH, { still: [at(-0.85, 0.85, 0.7, 0.74, 0.02, 0.68, mat.black, 0.01), ...[-0.72, 0.72].flatMap(x => [at(x - 0.035, x + 0.035, 0.03, 0.7, 0.28, 0.4, mat.dark), at(x - 0.035, x + 0.035, 0, 0.04, 0.05, 0.65, mat.dark)])] }),
    computer() {
      const a = glow('#14171f', '#4fb0ff'), b = glow('#14171f', '#8dffb0'), led = glow('#22252e', '#ff4fd0'), fans = [0, 1].map(i => joint([1.02, 0.16 + i * 0.22, 0.555], ...[0, 1, 2, 3].map(k => { const o = at(-0.015, 0.015, -0.075, 0.075, 0, 0.006, led); o.rotation.z = k * Math.PI / 4; o.position.set(1.02, 0.16 + i * 0.22, 0.555); return o; })));
      const mon = (x, w, ry, m) => { const g = group(at(-w / 2, w / 2, 0.86, 1.2, -0.012, 0.012, mat.black), at(-w / 2 + 0.015, w / 2 - 0.015, 0.875, 1.185, 0.012, 0.016, m), at(-0.02, 0.02, 0.74, 0.9, -0.03, -0.012, mat.dark), at(-0.1, 0.1, 0.74, 0.75, -0.08, 0.05, mat.dark)); g.position.set(x, 0, 0.24); g.rotation.y = ry; return g; };
      const lines = Array.from({ length: 6 }, (_, i) => at(-0.6, -0.6 + 0.12 + (i * 5 % 4) * 0.07, 1.13 - i * 0.04, 1.145 - i * 0.04, 0.262, 0.264, [mat.white, mat.yellow, mat.lime][i % 3])), text = joint([-0.38, 0.9, 0.26], ...lines);
      return stand(1.2, -4.12, SOUTH, { still: [mon(-0.38, 0.68, 0.12, a), mon(0.36, 0.68, -0.12, b), at(-0.55, -0.1, 0.74, 0.757, 0.42, 0.55, mat.dark, 0.005), rod('y', 0.03, 0.02, mat.dark, 0.08, 0.75, 0.48), at(0.91, 1.13, 0, 0.5, 0.1, 0.55, mat.black, 0.01)], moves: [text, ...fans], act: k => { a.emissiveIntensity = 0.55 * k; b.emissiveIntensity = 0.45 * k; led.emissiveIntensity = 1.4 * k; text.visible = k > 0.5; }, run: dt => { for (const f of fans) f.rotation.z += dt * 7; }, snd: 'fan' });
    },
    gchair() {
      const x = 1.1, z = -2.95, B = mat.black, out = [at(x - 0.24, x + 0.24, F + 0.44, F + 0.54, z - 0.24, z + 0.24, B, 0.04), at(x - 0.22, x + 0.22, F + 0.52, F + 1.22, z + 0.17, z + 0.28, B, 0.05), at(x - 0.19, x - 0.14, F + 0.58, F + 1.12, z + 0.155, z + 0.29, mat.blue, 0.01), at(x + 0.14, x + 0.19, F + 0.58, F + 1.12, z + 0.155, z + 0.29, mat.blue, 0.01), ...[-0.28, 0.28].flatMap(o => [at(x + o - 0.03, x + o + 0.03, F + 0.68, F + 0.71, z - 0.15, z + 0.15, B, 0.01), at(x + o - 0.015, x + o + 0.015, F + 0.48, F + 0.69, z - 0.02, z + 0.03, B)]), rod('y', 0.03, 0.34, mat.steel, x, F + 0.28, z)];
      for (let i = 0; i < 5; i++) { const a = i * 1.257; out.push(tube([x, F + 0.12, z], [x + 0.27 * Math.cos(a), F + 0.07, z + 0.27 * Math.sin(a)], 0.022, B), ball(0.035, mat.blue, x + 0.27 * Math.cos(a), F + 0.035, z + 0.27 * Math.sin(a))); }
      const all = joint([x, F, z], ...out);
      return { moves: [all], once: 1.6, act: t => { all.rotation.y = 0.5 + Math.PI * 4 * (1 - (1 - t) ** 3); } };
    },
    laptop() {
      const s = glow('#14171f', '#7fd0ff'), lid = joint([0, 0.745, 0.2], at(-0.2, 0.2, 0.745, 1.0, 0.19, 0.2, mat.steel), at(-0.185, 0.185, 0.765, 0.985, 0.2, 0.203, s));
      return stand(5.4, -4.12, SOUTH, { still: [at(-0.55, 0.55, 0.69, 0.73, 0, 0.55, mat.white, 0.01), ...[-0.5, 0.5].flatMap(x => [0.05, 0.5].map(z => rod('y', 0.018, 0.69, mat.dark, x, 0.345, z))), at(-0.2, 0.2, 0.73, 0.745, 0.2, 0.46, mat.steel), at(-0.17, 0.17, 0.745, 0.749, 0.23, 0.36, mat.dark)], moves: [lid], act: k => { lid.rotation.x = 1.5 * (1 - k) - 0.25 * k; s.emissiveIntensity = 0.7 * k; } });
    },
    bed() {
      const out = [at(-0.47, 0.47, 0.24, 0.28, 0, 2, mat.black), at(-0.47, 0.47, 0.28, 0.46, 0.01, 1.99, mat.linen, 0.05), at(-0.485, 0.485, 0.3, 0.485, 0.5, 2.0, mat.plaid, 0.04), at(-0.3, 0.3, 0.45, 0.56, 0.08, 0.42, mat.white, 0.05), ...[-0.43, 0.43].flatMap(x => [0.06, 1.94].map(z => at(x - 0.02, x + 0.02, 0, 0.25, z - 0.02, z + 0.02, mat.black)))];
      for (let i = 0; i < 5; i++) out.push(at(-0.36 + i * 0.17, -0.34 + i * 0.17, 0.484, 0.488, 0.54, 1.96, mat.plaid2)); for (let i = 0; i < 7; i++) out.push(at(-0.44, 0.44, 0.484, 0.489, 0.62 + i * 0.2, 0.635 + i * 0.2, i % 2 ? mat.plaid2 : mat.linen));
      return stand(5.5, -1.99, WEST, { still: out });
    },
    bigbed() {
      const out = [at(-0.84, 0.84, 0.05, 0.92, 0, 0.1, mat.black, 0.04), at(-0.78, 0.78, 0.22, 0.27, 0.1, 2.05, mat.dark), at(-0.78, 0.78, 0.27, 0.52, 0.1, 2.05, mat.linen, 0.06), at(-0.8, 0.8, 0.36, 0.56, 0.62, 2.07, mat.white, 0.06), ...[-0.7, 0.7].flatMap(x => [0.2, 1.95].map(z => at(x - 0.02, x + 0.02, 0, 0.23, z - 0.02, z + 0.02, mat.dark)))];
      for (const s of [-1, 1]) out.push(at(s * 0.4 - 0.31, s * 0.4 + 0.31, 0.5, 0.65, 0.16, 0.52, mat.linen, 0.06)); for (let i = 0; i < 9; i++) out.push(at(-0.76, 0.76, 0.556, 0.562, 0.72 + i * 0.145, 0.75 + i * 0.145, mat.stripe));
      return stand(2.3, 4.52, NORTH, { still: out });
    },
    dresser() {
      const w = 0.6, d = 0.42, front = (x0, x1, y0, y1) => [at(x0 + 0.01, x1 - 0.01, y0, y1, d, d + 0.018, mat.trim, 0.006), ...(x1 - x0 > 0.8 ? [-0.3, 0.3] : [0]).map(o => ball(0.018, mat.wood, (x0 + x1) / 2 + o, (y0 + y1) / 2, d + 0.03))];
      const open = joint([0, 0, 0], ...front(-w, w, 0.38, 0.57), at(-w + 0.03, w - 0.03, 0.39, 0.4, 0.03, d, mat.trim), at(-w + 0.03, -w + 0.04, 0.39, 0.53, 0.03, d, mat.trim), at(w - 0.04, w - 0.03, 0.39, 0.53, 0.03, d, mat.trim), ...[0, 1, 2, 3].map(i => at(-0.53 + i * 0.27, -0.29 + i * 0.27, 0.4, 0.51, 0.08, d - 0.04, [mat.blue, mat.linen, mat.red, mat.teal][i], 0.02)));
      return stand(-0.54, 3.78, EAST, { still: [at(-w, w, 0.76, 0.8, 0, d + 0.03, mat.white, 0.01), at(-w, -w + 0.02, 0.12, 0.76, 0, d, mat.white), at(w - 0.02, w, 0.12, 0.76, 0, d, mat.white), at(-w, w, 0.12, 0.76, 0, 0.02, mat.white), at(-w, w, 0.12, 0.38, 0.02, d, mat.white), at(-w, w, 0.57, 0.76, 0.02, d, mat.white), ...front(-w, w, 0.16, 0.36), ...front(-w, 0, 0.59, 0.75), ...front(0, w, 0.59, 0.75), ...[-0.55, 0.55].flatMap(x => [0.04, d - 0.04].map(z => at(x - 0.02, x + 0.02, 0, 0.13, z - 0.02, z + 0.02, mat.white)))], moves: [open], act: k => { open.position.z = 0.27 * k; } });
    },
    lamp2() {
      const bulb = glow('#fff6df', '#ffd98a');
      return stand(0.45, 4.52, NORTH, { still: [rod('y', 0.14, 0.025, mat.black, 0, 0.012, 0.2), rod('y', 0.013, 1.5, mat.black, 0, 0.77, 0.2), rod('y', 0.03, 0.13, mat.black, 0, 1.56, 0.2, 0.17), rod('y', 0.15, 0.01, bulb, 0, 1.628, 0.2)], act: k => { bulb.emissiveIntensity = 1.6 * k; lamps[1].intensity = 6 * k; } });
    },
    iron() {
      const g = group(mesh(slab([[-0.17, 0.1, 0.05], [0.17, 0.1, 0.05], [0.17, 0.8, 0.12], [0.05, 1.18, 0.05], [-0.05, 1.18, 0.05], [-0.17, 0.8, 0.12]], 0, 0.04, 0.01), mat.linen), ...[-1, 1].map(s => tube([s * 0.06, 0.12, -0.02], [s * 0.14, 1.4, -0.02], 0.01, mat.white)), ...[0, 1, 2, 3, 4].map(i => at(-0.13, 0.13, 0.22 + i * 0.14, 0.235 + i * 0.14, 0.04, 0.043, mat.stripe)));
      g.position.z = 0.17; g.rotation.x = -0.1;
      return stand(-0.54, 2.93, EAST, { still: [g] });
    },

    bathtub(i) {
      const w = 0.8, d = 0.72, W = mat.white, still = [at(-w, w, 0, 0.12, 0, d, W), at(-w, w, 0.1, 0.52, d - 0.09, d, W, 0.02), at(-w, w, 0.1, 0.52, 0, 0.07, W, 0.02), at(-w, -w + 0.09, 0.1, 0.52, 0, d, W, 0.02), at(w - 0.09, w, 0.1, 0.52, 0, d, W, 0.02), rod('x', 0.02, 2 * w, mat.steel, 0, 1.72, d - 0.03), at(-0.02, w - 0.02, 0.54, 1.7, d - 0.04, d - 0.025, mat.clear), at(-0.03, -0.015, 0.53, 1.7, d - 0.05, d - 0.015, mat.steel), at(w - 0.02, w, 0.52, 1.72, d - 0.05, d - 0.01, mat.steel), at(-w, -w + 0.02, 0.52, 1.72, d - 0.05, d - 0.01, mat.steel)];
      const sx = i ? 0.62 : -0.62;
      still.push(rod('y', 0.012, 1.2, mat.steel, sx, 1.12, 0.03), rod('z', 0.012, 0.2, mat.steel, sx, 1.72, 0.12), rod('y', 0.075, 0.03, mat.steel, sx, 1.69, 0.24, 0.03), rod('z', 0.018, 0.12, mat.steel, sx, 0.66, 0.08));
      const tilesUp = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const a = -w + c * 0.4 - (r % 2) * 0.2, y = 0.52 + r * 0.182; tilesUp.push(at(Math.max(-w, a), Math.min(w, a + 0.395), y, y + 0.177, 0, 0.015, (r + c) % 3 ? mat.slate : mat.slate2)); } still.push(...tilesUp);
      const drops = joint([sx, 1.67, 0.24], ...Array.from({ length: 9 }, (_, k) => rod('y', 0.006, 1.3, mat.water, sx + (k % 3 - 1) * 0.045, 1.02, 0.24 + ((k / 3 | 0) - 1) * 0.045))), pool = joint([0, 0.12, d / 2], at(-w + 0.09, w - 0.09, 0.12, 0.42, 0.07, d - 0.09, mat.water), ball(0.05, mat.yellow, 0.1, 0.46, 0.33), ball(0.034, mat.yellow, 0.13, 0.52, 0.33));
      const p = { still, moves: [drops, pool], act: k => { drops.visible = k > 0.02; drops.scale.y = Math.max(0.01, Math.min(1, k * 2)); pool.visible = k > 0.05; pool.scale.y = Math.max(0.05, k); }, snd: 'water' };
      return i ? stand(-4.1, 4.54, NORTH, p) : stand(-6.44, -3.3, EAST, p);
    },
    toilet(i) {
      const W = mat.white, lid = joint([0, 0.44, 0.24], mesh(new T.CylinderGeometry(0.17, 0.17, 0.03, 26).scale(1, 1, 1.25), W, 0, 0.455, 0.44)), water = joint([0, 0.4, 0.44], mesh(new T.CylinderGeometry(0.11, 0.11, 0.01, 22).scale(1, 1, 1.25), mat.water, 0, 0.44, 0.44), at(-0.09, 0.09, 0.444, 0.448, 0.43, 0.45, mat.white));
      const p = { still: [at(-0.2, 0.2, 0.38, 0.76, 0, 0.19, W, 0.03), at(-0.21, 0.21, 0.75, 0.79, 0, 0.2, W, 0.012), rod('x', 0.01, 0.08, mat.steel, -0.13, 0.7, 0.21), mesh(new T.CylinderGeometry(0.18, 0.11, 0.42, 26).scale(1, 1, 1.25), W, 0, 0.215, 0.43), at(-0.1, 0.1, 0, 0.38, 0.05, 0.35, W, 0.03)], moves: [lid, water], once: 2.4, snd: 'flush', act: t => { const k = Math.min(1, t * 5, (1 - t) * 5); lid.rotation.x = -1.6 * k; water.rotation.y = 14 * t; water.scale.setScalar(Math.max(0.2, 1 - 0.75 * Math.sin(Math.PI * t))); } };
      return i ? stand(-6.44, 3.7, EAST, p) : stand(-5.25, -4.14, SOUTH, p);
    },
    bsink(i) {
      const w = 0.6, d = 0.5, bulb = glow('#fff6e6', '#ffdf9a'), water = stream(0, 1.06, 0.215, 0.2);
      const still = [at(-w, w, 0, 0.08, 0, d - 0.06, mat.black), at(-w, w, 0.08, 0.8, 0, d - 0.02, mat.espresso), at(-w + 0.01, -0.005, 0.1, 0.78, d - 0.02, d, mat.espresso2), at(0.005, w - 0.01, 0.1, 0.78, d - 0.02, d, mat.espresso2), handle(-0.3, 0.72, d), handle(0.3, 0.72, d), at(-w, w, 0.8, 0.85, 0, d + 0.02, mat.counter, 0.01), at(-0.23, 0.23, 0.846, 0.862, 0.13, 0.45, mat.white, 0.006), at(-0.19, 0.19, 0.858, 0.865, 0.16, 0.42, mat.trim), ...faucet(0, 0.85, 0.06)];
      const p = { still, moves: [water], act: k => { pour(water)(k); bulb.emissiveIntensity = 1.2 * k; }, snd: 'water', up: [merge2([at(-w, w, 0.95, 1.78, 0, 0.012, mat.mirror), rod('x', 0.035, 0.7, bulb, 0, 1.86, 0.07), at(-0.05, 0.05, 1.82, 1.9, 0, 0.05, mat.steel)])] };
      return i ? { ...stand(-2, 4.54, NORTH, p), side: 'S' } : { ...stand(-4, -4.14, SOUTH, p), side: 'N' };
    },
    washer() {
      const w = 0.33, d = 0.56, W = mat.white, one = (y, name) => {
        const light = glow('#5d6b78', '#bfe9ff'), drum = joint([0, y + 0.4, d - 0.04], ...[mat.red, mat.blue, mat.yellow, mat.linen, mat.lime].map((m, i) => { const o = ball(0.055, m, 0.09 * Math.cos(i * 1.257), y + 0.4 + 0.09 * Math.sin(i * 1.257), d - 0.03); o.scale.z = 0.4; return o; }));
        const rim = [ring(0.18, 0.022, mat.steel, 0, y + 0.4, d + 0.01, 'z'), rod('z', 0.17, 0.02, light, 0, y + 0.4, d - 0.045), rod('z', 0.17, 0.008, mat.clear, 0, y + 0.4, d + 0.012)];
        return { name, drum, light, shell: [at(-w, w, y, y + 0.84, 0, d - 0.06, W, 0.015), at(-w, w, y + 0.64, y + 0.84, d - 0.08, d, W, 0.01), at(-w, w, y, y + 0.18, d - 0.08, d, W, 0.01), at(-w, -0.19, y + 0.17, y + 0.65, d - 0.08, d, W), at(0.19, w, y + 0.17, y + 0.65, d - 0.08, d, W), rod('z', 0.035, 0.03, mat.steel, 0.2, y + 0.74, d + 0.01), at(-0.25, -0.05, y + 0.71, y + 0.77, d, d + 0.004, mat.dark), ...rim], act: k => { light.emissiveIntensity = 0.9 * k; }, run: dt => { drum.rotation.z += dt * 5; } };
      }, a = one(0, 'Washing machine'), b = one(0.86, 'Dryer');
      return stand(-2.45, -4.14, SOUTH, { still: a.shell, moves: [a.drum], act: a.act, run: a.run, snd: 'hum', more: [{ name: 'Dryer', moves: [merge2(b.shell), b.drum], act: b.act, run: b.run, snd: 'fan' }] });
    },
    clothes() {
      const out = [rod('x', 0.014, 2.5, mat.steel, 0, 1.14, 0.25), at(-1.3, 1.3, 1.2, 1.22, 0.02, 0.42, mat.trim), at(-1.3, -1.28, 0, 1.2, 0.02, 0.42, mat.trim), at(1.28, 1.3, 0, 1.2, 0.02, 0.42, mat.trim)];
      for (let i = 0; i < 22; i++) out.push(garment(-1.18 + i * 0.112, 0.23, i * 7 + (i / 5 | 0), 0.5 + (i * 5 % 4) * 0.12)); for (let i = 0; i < 7; i++) out.push(...pile(-1.05 + i * 0.35, 1.22, 0.22, i));
      return stand(-5, 1.67, SOUTH, { still: out });
    },
    shelf() {
      const out = []; for (const x of [-0.6, 0.6]) out.push(at(x - 0.015, x + 0.015, 0, 1.45, 0.02, 0.38, mat.trim)); for (const y of [0.08, 0.42, 0.76, 1.1, 1.43]) out.push(at(-0.6, 0.6, y, y + 0.02, 0.02, 0.38, mat.wood));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) out.push(...pile(-0.38 + i * 0.38, 0.1 + r * 0.34, 0.2, r * 3 + i + 1, 0.3)); out.push(at(-0.5, -0.2, 1.12, 1.32, 0.08, 0.3, mat.linen, 0.02), rod('y', 0.12, 0.1, mat.wood, 0.25, 1.17, 0.2, 0.09), rod('y', 0.2, 0.012, mat.wood, 0.25, 1.125, 0.2));
      return stand(-2.72, 1.67, SOUTH, { still: out });
    },

    ac() {
      const fan = joint([0.1, 0.42, 0.29], ...[0, 1, 2, 3].map(k => { const o = at(-0.03, 0.03, 0, 0.2, 0, 0.012, mat.dark); o.geometry.translate(0, 0.1, 0); o.position.set(0.1, 0.42, 0.29); o.rotation.z = k * Math.PI / 2; return o; }));
      const out = [at(-0.45, 0.45, 0.08, 0.8, 0, 0.26, mat.grey, 0.02), rod('z', 0.24, 0.02, mat.black, 0.1, 0.42, 0.262), at(-0.45, -0.2, 0.08, 0.8, 0.2, 0.34, mat.grey, 0.02), at(-0.36, -0.27, 0.6, 0.64, 0.34, 0.345, mat.red), at(-0.35, -0.25, 0, 0.09, 0.05, 0.25, mat.dark), at(0.25, 0.35, 0, 0.09, 0.05, 0.25, mat.dark)]; for (let i = 0; i < 6; i++) out.push(ring(0.05 + i * 0.038, 0.004, mat.steel, 0.1, 0.42, 0.325, 'z'));
      return stand(5.75, 4.5, NORTH, { still: out, moves: [fan], act() {}, run: dt => { fan.rotation.z -= dt * 11; }, snd: 'fan' });
    },
    grill() {
      const x = 6.12, z = 2.35, coal = glow('#3a2a26', '#ff5a1a'), dome = mesh(new T.SphereGeometry(0.24, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat.red, x, F + 0.7, z), lid = joint([x + 0.24, F + 0.7, z], dome, rod('z', 0.015, 0.12, mat.black, x, F + 0.97, z));
      const out = [mesh(new T.SphereGeometry(0.24, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat.black, x, F + 0.69, z), rod('y', 0.21, 0.02, coal, x, F + 0.665, z), ...[0, 1, 2].map(i => tube([x + 0.12 * Math.cos(i * 2.1), F + 0.52, z + 0.12 * Math.sin(i * 2.1)], [x + 0.26 * Math.cos(i * 2.1), F, z + 0.26 * Math.sin(i * 2.1)], 0.012, mat.steel))]; for (let i = -4; i < 5; i++) out.push(rod('z', 0.004, 2 * Math.sqrt(0.05 - (i * 0.045) ** 2), mat.steel, x + i * 0.045, F + 0.695, z));
      for (const [a, b] of [[-0.07, -0.06], [0.06, 0.03], [-0.02, 0.1]]) out.push(rod('x', 0.02, 0.15, mat.orange, x + a, F + 0.72, z + b));
      let t = 0; return { still: out, moves: [lid], act: k => { lid.rotation.z = -1.7 * k; coal.emissiveIntensity = 1.3 * k; }, run: dt => { t += dt; if (t > 0.35) { t = 0; puff(x + (Math.random() - 0.5) * 0.2, F + 0.76, z, 0.05); } }, snd: 'sizzle' };
    },
    bike() {
      const x = 5.1, G = mat.lime, B = mat.black, z0 = 2.75, z1 = 3.45, y = F + 0.19, P = (a, b) => [x, F + a, b], wheel = z => { const s = [ring(0.165, 0.024, B, x, y, z, 'x')]; for (let i = 0; i < 4; i++) { const o = rod('y', 0.004, 0.32, mat.steel, x, y, z); o.rotation.x = i * Math.PI / 4; s.push(o); } return joint([x, y, z], ...s); }, a = wheel(z0), b = wheel(z1);
      return { still: [tube(P(0.19, z1), P(0.24, 3.13), 0.013, G), tube(P(0.24, 3.13), P(0.52, 2.86), 0.018, G), tube(P(0.24, 3.13), P(0.5, 3.22), 0.016, G), tube(P(0.5, 3.22), P(0.52, 2.86), 0.016, G), tube(P(0.5, 3.22), P(0.19, z1), 0.012, G), tube(P(0.19, z0), P(0.66, 2.84), 0.015, G), at(x - 0.045, x + 0.045, F + 0.52, F + 0.56, 3.13, 3.33, B, 0.015), rod('x', 0.011, 0.36, B, x, F + 0.67, 2.86), rod('x', 0.016, 0.08, G, x - 0.15, F + 0.67, 2.86), rod('x', 0.016, 0.08, G, x + 0.15, F + 0.67, 2.86), rod('x', 0.008, 0.24, mat.steel, x, F + 0.22, 3.13),
        ...[-0.13, 0.13].flatMap(o => [tube(P(0.19, z1), [x + o, F + 0.065, z1 + 0.03], 0.007, mat.steel), rod('x', 0.06, 0.02, B, x + o, F + 0.06, z1 + 0.03)])], moves: [a, b], act() {}, run: dt => { a.rotation.x -= dt * 6; b.rotation.x -= dt * 6; } };
    },

    pot() {
      const [x, y, z] = POT, S = mat.steel;
      potIn = joint([x, y + 0.12, z], ...nest(0.1, 9).map(o => { o.position.add(new T.Vector3(x, y + 0.095, z)); return o; }));
      bubbles = joint([x, y + 0.13, z], ...Array.from({ length: 8 }, (_, i) => ball(0.013 + (i % 3) * 0.004, mat.white, x + 0.075 * Math.cos(i * 2.4) * (0.4 + (i % 3) * 0.3), y + 0.135, z + 0.075 * Math.sin(i * 2.4) * (0.4 + (i % 3) * 0.3))));
      const shell = joint([x, y, z], rod('y', 0.12, 0.01, S, x, y + 0.005, z), mesh(new T.CylinderGeometry(0.125, 0.12, 0.17, 30, 1, true), S, x, y + 0.085, z), mesh(new T.CylinderGeometry(0.113, 0.11, 0.165, 30, 1, true).scale(-1, 1, 1), S, x, y + 0.087, z), ring(0.12, 0.007, S, x, y + 0.17, z), rod('y', 0.112, 0.012, mat.water, x, y + 0.128, z), ...[-1, 1].map(s => rod('x', 0.012, 0.06, mat.black, x + s * 0.15, y + 0.14, z)));
      potIn.position.sub(new T.Vector3(...POT)); bubbles.position.sub(new T.Vector3(...POT)); pot = shell; shell.add(potIn, bubbles); potIn.visible = bubbles.visible = false;
      return { moves: [shell], cook: 'pot' };
    },
    pasta() {
      const [x, y, z] = BOX, sticks = Array.from({ length: 12 }, (_, i) => rod('y', 0.004, 0.2, mat.noodle, x - 0.045 + (i % 6) * 0.018, y + 0.16, z - 0.012 + (i / 6 | 0) * 0.024));
      falling = joint([x, y + 0.16, z], ...sticks);
      box1 = joint([x, y + 0.12, z], at(x - 0.06, x + 0.06, y, y + 0.22, z - 0.034, z - 0.03, mat.blue), at(x - 0.06, x + 0.06, y, y + 0.17, z - 0.034, z + 0.034, mat.blue), at(x - 0.035, x + 0.035, y + 0.05, y + 0.13, z - 0.037, z + 0.037, mat.noodle));
      return { moves: [box1, falling], cook: 'pasta' };
    },
    plate() {
      const [x, y, z] = DISH, onto = o => { o.position.sub(new T.Vector3(...DISH)); dish.add(o); o.visible = false; return o; };
      dish = things.plate.o = joint([x, y, z], rod('y', 0.1, 0.012, mat.white, x, y + 0.006, z, 0.15), ring(0.15, 0.007, mat.teal, x, y + 0.014, z));
      meal = onto(joint([x, y + 0.012, z + 0.035], ...nest(0.085, 12).map(o => { o.position.add(new T.Vector3(x, y + 0.02, z + 0.035)); return o; }), ball(0.026, mat.red, x, y + 0.112, z + 0.035)));
      slices = onto(joint([x, y + 0.012, z - 0.09], ...[-0.075, -0.037, 0, 0.037, 0.075].flatMap((d, i) => [rod('y', 0.028, 0.012, mat.cuke, x + d, y + 0.02 + (i % 2) * 0.01, z - 0.088 + Math.abs(d) * 0.35), rod('y', 0.023, 0.013, mat.cuke2, x + d, y + 0.021 + (i % 2) * 0.01, z - 0.088 + Math.abs(d) * 0.35)])));
      smear = onto(joint([x, y + 0.012, z], ...[[0.02, 0.03, 0.045], [-0.05, 0.05, 0.025], [0.07, -0.02, 0.022], [-0.03, -0.06, 0.03], [0.05, 0.08, 0.018], [-0.09, -0.01, 0.016]].map(([a, b, q]) => rod('y', q, 0.003, mat.sauce, x + a, y + 0.0135, z + b)), ring(0.03, 0.005, mat.noodle, x - 0.05, y + 0.016, z + 0.01)));
      return { moves: [dish], cook: 'plate' };
    },
    glass() {
      const [x, y, z] = things.glass.home, G = things.glass.home, o = things.glass.o = joint(G, mesh(new T.CylinderGeometry(0.046, 0.036, 0.14, 24, 1, true), mat.tumbler, x, y + 0.07, z), rod('y', 0.036, 0.008, mat.tumbler, x, y + 0.004, z), ring(0.046, 0.003, mat.trim, x, y + 0.14, z), ring(0.036, 0.003, mat.trim, x, y + 0.004, z));
      const into = q => { q.position.sub(new T.Vector3(...G)); o.add(q); q.visible = false; return q; };
      juice = into(joint([x, y + 0.009, z], rod('y', 0.034, 0.108, mat.juice, x, y + 0.063, z, 0.041)));
      dregs = into(joint([x, y + 0.009, z], rod('y', 0.034, 0.008, mat.juice, x, y + 0.013, z), ...[0, 1, 2, 3, 4].map(i => { const d = ball(0.009, mat.juice, x + 0.04 * Math.cos(i * 1.26), y + 0.05 + (i * 3 % 5) * 0.015, z + 0.04 * Math.sin(i * 1.26)); d.scale.y = 1.8; return d; })));
      easy(o, 0.13, 0.18, 0.13, 0.08);
      return { moves: [o], cook: 'glass' };
    },
    tbrush() {
      const [x, y, z] = BRUSH; brush = joint(BRUSH, rod('x', 0.008, 0.17, mat.blue, x + 0.035, y, z), at(x - 0.105, x - 0.045, y - 0.006, y + 0.006, z - 0.012, z + 0.012, mat.blue, 0.004), at(x - 0.1, x - 0.052, y + 0.006, y + 0.026, z - 0.01, z + 0.01, mat.trim));
      stripe = joint([x - 0.076, y + 0.026, z], ...[0, 1, 2, 3].map(i => ball(0.011, i % 2 ? mat.teal : mat.white, x - 0.095 + i * 0.0125, y + 0.032, z))); stripe.position.sub(new T.Vector3(...BRUSH)); brush.add(stripe); stripe.visible = false;
      easy(brush, 0.27, 0.06, 0.07);
      return { moves: [brush], cook: 'tbrush' };
    },
    tpaste() {
      const [x, y, z] = PASTE; paste = joint(PASTE, rod('x', 0.024, 0.13, mat.white, x + 0.01, y, z, 0.022), at(x + 0.07, x + 0.1, y - 0.004, y + 0.004, z - 0.028, z + 0.028, mat.white), rod('x', 0.0247, 0.035, mat.red, x - 0.01, y, z, 0.0245), rod('x', 0.0244, 0.018, mat.teal, x + 0.03, y, z, 0.0238), rod('x', 0.014, 0.03, mat.red, x - 0.07, y, z));
      easy(paste, 0.24, 0.08, 0.1);
      return { moves: [paste], cook: 'tpaste' };
    },
    vacuum() {      // grey and orange, with its hose, in the corner beside the desk
      const x = -0.08, z = -3.62, G = mat.grey, y = F, o = joint([x, y, z], ball(0.125, mat.orange, x, y + 0.16, z), rod('x', 0.13, 0.045, G, x - 0.125, y + 0.135, z), rod('x', 0.13, 0.045, G, x + 0.125, y + 0.135, z), rod('x', 0.06, 0.05, mat.orange, x - 0.128, y + 0.135, z), rod('x', 0.06, 0.05, mat.orange, x + 0.128, y + 0.135, z), tube([x, y + 0.2, z + 0.02], [x, y + 0.34, z + 0.15], 0.07, mat.tumbler), tube([x, y + 0.19, z + 0.01], [x, y + 0.27, z + 0.085], 0.066, G), tube([x, y + 0.335, z + 0.145], [x, y + 0.37, z + 0.18], 0.074, mat.orange), rod('x', 0.014, 0.18, mat.dark, x, y + 0.36, z - 0.02),
        ring(0.15, 0.02, mat.dark, x + 0.02, y + 0.03, z + 0.3), tube([x, y + 0.08, z + 0.12], [x + 0.02, y + 0.03, z + 0.16], 0.02, mat.dark), tube([x - 0.13, y + 0.03, z + 0.3], [x - 0.24, y + 0.3, z + 0.1], 0.02, mat.dark), tube([x - 0.24, y + 0.3, z + 0.1], [x - 0.27, y + 0.62, z - 0.1], 0.02, mat.dark), tube([x - 0.27, y + 0.95, z - 0.2], [x - 0.27, y + 0.06, z - 0.12], 0.015, mat.steel), tube([x - 0.27, y + 0.6, z - 0.17], [x - 0.27, y + 0.96, z - 0.2], 0.022, mat.orange), at(x - 0.38, x - 0.16, y, y + 0.05, z - 0.17, z - 0.07, mat.dark, 0.015));
      let t = 0, k0 = 0; const set = () => { o.position.z = z + k0 * 0.42 * (1 - Math.cos(t * 1.7)); o.position.y = y + k0 * 0.004 * Math.sin(t * 60); };
      return { moves: [o], act: k => { if (!k) t = 0; k0 = k; set(); }, run: dt => { t += dt; set(); }, snd: 'vacuum' };
    },
    dumbbell() {      // black and red, on the floor between the two desks
      const one = (x, z, a) => { const y = F + 0.1, o = joint([x, y, z], rod('x', 0.014, 0.36, mat.steel, x, y, z), ...[-1, 1].flatMap(k => [rod('x', 0.1, 0.035, mat.black, x + k * 0.1, y, z), rod('x', 0.045, 0.037, mat.red, x + k * 0.1, y, z), rod('x', 0.082, 0.03, mat.black, x + k * 0.136, y, z), rod('x', 0.04, 0.034, mat.red, x + k * 0.137, y, z), rod('x', 0.024, 0.02, mat.red, x + k * 0.165, y, z)])); o.rotation.y = a; return o; }, a = one(3.05, -3.62, 0.5), b = one(3.6, -3.45, -0.25), lift = t => Math.max(0, Math.sin(t)) * 0.5;
      return { moves: [a, b], once: 2.8, act: t => { a.position.y = F + 0.1 + lift(t * Math.PI * 4); b.position.y = F + 0.1 + lift(t * Math.PI * 4 - Math.PI); } };
    },
  };

  /* ---------- the slots ---------- */

  const slots = [];
  for (const part of FLAT_PARTS) part.slots.forEach((o, i) => {
    const p = build[part.id](i), root = new T.Group(), pivot = new T.Group(), more = p.more || [];
    if (p.still?.length) pivot.add(merge(group(...p.still)));
    if (p.moves?.length) pivot.add(...p.moves);
    if (p.up) pivot.add(p.up);
    more.forEach((m, k) => { for (const g of m.moves) { g.traverse(x => { x.userData.sub = k + 1; }); pivot.add(g); } });
    const c = new T.Box3().setFromObject(pivot).getCenter(new T.Vector3());
    pivot.position.copy(c).negate(); root.add(pivot); root.position.copy(c);
    const acts = [{ name: p.name || part.name, act: p.act, run: p.run, snd: p.snd, once: p.once, cook: p.cook, look: p.look }, ...more].map((a, k) => ({ ...a, id: part.id + i + '-' + k, on: false }));
    for (const a of acts) a.act?.(0);
    const slot = { ...o, id: part.id + i, part, index: i, pos: c, root, pivot: new T.Group(), n: new T.Vector3(...o.n).normalize(), on: false, acts, up: p.up || null, side: p.side, cook: p.cook, room: !!p.room, wide: !!p.wide };
    root.traverse(m => { m.userData.slot = slot.id; });
    slots.push(slot);
  });

  // the stream of juice and the soap bubbles in the sink; fingers go through them
  const flow = joint([0, 0, 0], rod('y', 0.008, 1, mat.juice, 0, -0.5, 0)), suds = joint([-3.35, F + 0.97, 0.18], ...Array.from({ length: 16 }, (_, i) => ball(0.018 + (i * 7 % 4) * 0.007, mat.white, -3.35 + 0.13 * Math.cos(i * 2.4) * (0.4 + (i % 3) * 0.3), F + 0.985 + (i % 4) * 0.012, 0.18 + 0.18 * Math.sin(i * 2.4) * (0.4 + (i % 3) * 0.3))));
  for (const o of [flow, suds]) { o.visible = false; o.traverse(q => { q.raycast = () => {}; }); puffRoot.add(o); }
  merge(body); for (const g of Object.values(tops)) merge(g);
  const lights = [[-4.7, 0], [2.5, 0], [2.5, -3], [1.8, 3.2], [-4, 3.2]].map(([x, z]) => { const l = new T.PointLight('#ffc978', 0, 6, 1.6); l.position.set(x, F + 2, z); return l; });
  const all = group(body, ...Object.values(tops), ...Object.values(wings).flat(), ...Object.values(ghosts), cap, puffRoot, ...lights, ...lamps);

  /* ---------- what happens when it is touched ---------- */

  let host = null;      // the building game, for what goes on by itself
  const soil = (t, dirty) => { t.dirty = dirty; t.wash = 0; if (t === things.plate) smear.visible = dirty; if (t === things.glass) dregs.visible = dirty; };
  const refill = () => { falling.visible = true; falling.scale.setScalar(1); falling.rotation.set(0, 0, 0); falling.position.set(BOX[0], BOX[1] + 0.16, BOX[2]); };
  const stopAct = a => { a.on = false; a.moving = false; FlatSound.stop(a.id); };
  const reset = () => {
    FlatSound.hush();
    for (const s of slots) for (const a of s.acts) { stopAct(a); a.act?.(s.wide ? 1 : 0); a.on = s.wide; }
    Object.assign(cook, { heat: 0, at: 'box', done: 0, busy: false, cuke: true }); Object.assign(ws, { run: 0, ready: false }); Object.assign(teeth, { paste: false, busy: false });
    for (const t of Object.values(things)) { t.at = 'home'; t.wash = 0; soil(t, false); t.o.rotation.set(0, 0, 0); t.o.hopping = false; }
    Object.assign(things.plate, { pasta: false, cuke: false }); things.glass.juice = 0; settle();
    for (const [o, p] of [[pot, POT], [box1, [BOX[0], BOX[1] + 0.12, BOX[2]]], [cuke, CUKE], [carton, JUICE], [brush, BRUSH], [paste, PASTE]]) { o.position.set(...p); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.visible = true; o.hopping = false; }
    refill(); potIn.visible = bubbles.visible = meal.visible = slices.visible = juice.visible = stripe.visible = flow.visible = suds.visible = false; ws.leaf.position.x = 0; ws.lamp.emissiveIntensity = 0;
    for (const p of puffs) { p.t = 1; p.o.visible = false; }
    cap.visible = false;
  };
  reset();

  const hop = (o, b) => { if (o.hopping) return; o.hopping = true; const y = o.position.y; b.tween(0.35, t => { o.position.y = y + 0.06 * Math.sin(Math.PI * t); }, () => { o.position.y = y; o.hopping = false; }); };
  /* From a to b in an arc. */
  const fly = (b, o, from, to, sec, up, end, also) => b.tween(sec, t => { const k = ease(t); o.position.set(...from.map((v, i) => v + (to[i] - v) * k)); o.position.y += up * Math.sin(Math.PI * k); also?.(k); }, end);
  const actOf = (id, k = 0) => slots.find(s => s.id === id).acts[k];
  const swing = (a, open, b, end) => { a.moving = true; a.on = open; if (open) Sound.pick(); else Sound.click(); b.tween(0.7, t => a.act(ease(open ? t : 1 - t)), () => { a.moving = false; end?.(); }); };
  /* A thing goes to its place: home, table, sink or rack (of the dishwasher, where the plate stands upright). */
  const bring = (b, t, where, end, sec = 1.1) => {
    const from = t.o.position.toArray(), a = t.o.rotation.z, z = where === 'rack' ? t.tilt || 0 : 0;
    t.at = 'air'; fly(b, t.o, from, place(t, where), sec, 0.5, () => { t.at = where; t.o.rotation.z = z; settle(); Sound.click(); end?.(); }, k => { t.o.rotation.z = a + (z - a) * k; });
  };
  const all4 = Object.values(things), { plate: P, glass: G } = things, near = t => t.at === 'home' || t.at === 'table', eats = c => c === 'plate' ? P.at === 'table' && !P.dirty && (P.pasta || P.cuke) : c === 'glass' && G.at === 'table' && !G.dirty && G.juice > 0;
  /* What is clean goes home, one after the other; the drawer opens for the fork and the spoon. */
  const sendHome = (list, b) => {
    cook.busy = true;
    const d = actOf('cabinet2', 1), own = !d.on && list.some(t => t !== P && t !== G), next = () => { const t = list.shift(); if (t) bring(b, t, 'home', next, 0.9); else if (own) swing(d, false, b, () => { cook.busy = false; }); else cook.busy = false; };
    b.look(FLAT_VIEW.kitchen); if (own) swing(d, true, b, next); else next();
  };
  const startWash = () => { ws.run = 7; ws.ready = false; FlatSound.start('dw-hum', 'hum'); FlatSound.start('dw-wash', 'wash'); };
  const toWash = (t, b) => {
    const door = actOf('dishwasher0'), where = door.on && !door.moving ? 'rack' : 'sink';
    if (t.at === where) return false;
    const list = [t, ...(t === P ? [things.fork, things.spoon].filter(q => q.dirty && q.at === t.at) : [])];
    cook.busy = true; Sound.pick(); b.look(where === 'rack' ? FLAT_VIEW.washup : FLAT_VIEW.cook);
    let n = list.length; for (const q of list) bring(b, q, where, () => { if (!--n) cook.busy = false; }, 1.3);
    return true;
  };
  const eat = b => {
    cook.busy = true; b.on.said('Eating');
    const F1 = things.fork, S1 = things.spoon, y = TABLE[1];
    b.tween(2.2, t => {
      for (const o of [meal, slices]) o.scale.setScalar(Math.max(0.01, 1 - t));
      [F1, S1].forEach((q, i) => { if (q.at === 'table') { const k = Math.max(0, Math.sin(t * Math.PI * 6 + i * Math.PI)); q.o.position.set(q.table[0] + 0.03 * k, y + 0.16 * k, q.table[2] + (P.table[2] - q.table[2]) * 0.5 * k); } });
    }, () => { meal.visible = slices.visible = false; P.pasta = P.cuke = false; cook.cuke = cuke.visible = true; soil(P, true); for (const q of [F1, S1]) if (q.at === 'table') soil(q, true); settle(); cook.busy = false; });
  };
  const drink = b => {
    cook.busy = true; b.on.said('Drinking');
    const [x, y, z] = G.table;
    b.tween(1.8, t => { const k = Math.sin(Math.PI * t); G.o.position.set(x, y + 0.2 * k, z); G.o.rotation.z = 0.7 * k; juice.scale.y = Math.max(0.01, 1 - t); }, () => { G.o.rotation.z = 0; G.juice = 0; juice.visible = false; soil(G, true); settle(); cook.busy = false; });
  };
  const kitchen = (what, b, a) => {
    const o = { pot, pasta: box1, plate: dish, glass: G.o, cuke, juice: carton, fork: things.fork.o, spoon: things.spoon.o }[what], free = !P.dirty && near(P);
    if (cook.busy || (o && o.hopping)) return;
    if (what === 'washer') {
      if (a.moving || ws.run > 0) return;
      if (a.on) { swing(a, false, b, () => { if (all4.some(t => t.at === 'rack' && t.dirty)) startWash(); }); return; }      // with something dirty inside it starts by itself
      ws.ready = false; b.look(FLAT_VIEW.washup); swing(a, true, b, () => { const list = all4.filter(t => t.at === 'rack' && !t.dirty); if (list.length && !cook.busy) sendHome(list, b); }); return;
    }
    if (what === 'start') {
      const d = actOf('dishwasher0'); if (d.moving || ws.run > 0) return;
      Sound.click(); if (d.on) swing(d, false, b, startWash); else startWash(); return;
    }
    if (what === 'pasta' && cook.at === 'box' && cook.heat > 0.9) {
      cook.busy = true; Sound.pick();
      const up = [POT[0] + 0.16, POT[1] + 0.42, POT[2]], start = [BOX[0], BOX[1] + 0.12, BOX[2]];
      fly(b, box1, start, up, 0.7, 0.1, () => {
        falling.rotation.z = 0;
        b.tween(0.7, t => { falling.position.set(POT[0], up[1] - 0.05 - 0.26 * ease(t), POT[2]); falling.scale.setScalar(1 - 0.45 * t); }, () => {
          falling.visible = false; potIn.visible = true; cook.at = 'pot'; cook.done = 0; Sound.tone('sine', 300, 140, 0, 0.14, 0.2);
          fly(b, box1, up, start, 0.6, 0.05, () => { cook.busy = false; }, k => { box1.rotation.z = 2.2 * (1 - k); });
        });
      }, k => { box1.rotation.z = 2.2 * k; falling.position.copy(box1.position); falling.rotation.z = box1.rotation.z; });
      return;
    }
    if (what === 'pot' && cook.at === 'pot' && cook.done >= 1 && free && !P.pasta) {
      cook.busy = true; Sound.pick();
      const [x, y, z] = place(P, P.at), up = [x - 0.2, y + 0.27, z + 0.035], far = P.at === 'table', sec = far ? 1.3 : 0.8, h = far ? 0.5 : 0.12;
      if (far) b.look(FLAT_VIEW.meal);
      fly(b, pot, POT, up, sec, h, () => b.tween(0.6, t => { pot.rotation.z = -1.5 * ease(t); if (t > 0.6 && !P.pasta) { P.pasta = meal.visible = true; potIn.visible = false; cook.at = 'box'; Sound.snap(); } meal.scale.setScalar(Math.max(0.01, (t - 0.6) / 0.4)); }, () => { meal.scale.setScalar(1); refill(); fly(b, pot, up, POT, sec, h, () => { cook.busy = false; }, k => { pot.rotation.z = -1.5 * (1 - k); }); }));
      return;
    }
    if (what === 'cuke' && free && !P.cuke && cook.cuke) {      // out of the fridge, over the plate, and there it is in slices
      cook.busy = true; Sound.pick(); if (P.at === 'table') b.look(FLAT_VIEW.meal);
      const [x, y, z] = place(P, P.at), out = [CUKE[0] + 0.75, CUKE[1] + 0.06, CUKE[2]], up = [x, y + 0.2, z - 0.09];
      fly(b, cuke, CUKE, out, 0.45, 0, () => fly(b, cuke, out, up, 1, 0.3, () => { slices.visible = P.cuke = true; b.tween(0.4, t => { cuke.scale.setScalar(Math.max(0.01, 1 - t)); cuke.position.y = up[1] - 0.17 * t; slices.scale.setScalar(Math.max(0.01, t)); }, () => { slices.scale.setScalar(1); cuke.visible = cook.cuke = false; cuke.scale.setScalar(1); cuke.rotation.y = 0; cuke.position.set(...CUKE); Sound.snap(); cook.busy = false; }); }, k => { cuke.rotation.y = Math.PI / 2 * k; }));
      return;
    }
    if (what === 'juice' && near(G) && !G.dirty && !G.juice) {
      cook.busy = true; Sound.pick(); if (G.at === 'table') b.look(FLAT_VIEW.meal);
      const [x, y, z] = place(G, G.at), out = [JUICE[0] + 0.75, JUICE[1] + 0.06, JUICE[2]], up = [x - 0.13, y + 0.33, z];
      fly(b, carton, JUICE, out, 0.45, 0, () => fly(b, carton, out, up, 1, 0.3, () => b.tween(0.4, t => { carton.rotation.z = -1.9 * ease(t); }, () => {
        juice.visible = flow.visible = true; flow.position.set(x, y + 0.28, z); FlatSound.start('juice', 'water');
        b.tween(1.4, t => { juice.scale.y = Math.max(0.01, t); flow.scale.y = 0.27 - 0.1 * t; }, () => { flow.visible = false; FlatSound.stop('juice'); G.juice = 1; juice.scale.y = 1; b.tween(0.35, t => { carton.rotation.z = -1.9 * (1 - ease(t)); }, () => fly(b, carton, up, out, 1, 0.3, () => fly(b, carton, out, JUICE, 0.45, 0, () => { cook.busy = false; }))); });
      })));
      return;
    }
    if (what === 'fork' || what === 'spoon') {
      const t = things[what];
      if (t.dirty) { if (toWash(t, b)) return; } else if (near(t)) {
        cook.busy = true; Sound.pick(); const home = t.at === 'table';
        const both = [things.fork, things.spoon].filter(q => q.at === t.at && !q.dirty); let n = both.length;      // one touch takes both
        if (home) { sendHome(both, b); return; }
        b.look(FLAT_VIEW.meal); both.forEach((q, i) => bring(b, q, 'table', () => { if (!--n) cook.busy = false; }, 1.3 + i * 0.25)); return;
      }
    }
    if (what === 'plate' || what === 'glass') {
      const t = things[what], full = what === 'plate' ? P.pasta || P.cuke : G.juice > 0;
      if (t.dirty) { if (toWash(t, b)) return; }
      else if (eats(what)) { if (what === 'plate') eat(b); else drink(b); return; }
      else if (t.at === 'table') { sendHome([t], b); return; }
      else if (t.at === 'home' && full) { cook.busy = true; Sound.pick(); b.look(FLAT_VIEW.meal); bring(b, t, 'table', () => { cook.busy = false; }, 1.4); return; }
    }
    if (o) hop(o, b);
  };

  /* The toothpaste goes onto the brush, then the brush brushes. */
  const wash = (what, b) => {
    if (teeth.busy || paste.hopping || brush.hopping) return;
    if (what === 'tpaste' && !teeth.paste) {
      teeth.busy = true; Sound.pick();
      const up = [BRUSH[0] - 0.076 + 0.085, BRUSH[1] + 0.095, BRUSH[2]];
      fly(b, paste, PASTE, up, 0.7, 0.08, () => { stripe.visible = true; b.tween(0.8, t => { stripe.scale.set(Math.max(0.01, t), 1, 1); paste.scale.y = 1 - 0.25 * Math.sin(Math.PI * t); }, () => { paste.scale.y = 1; stripe.scale.setScalar(1); teeth.paste = true; Sound.snap(); fly(b, paste, up, PASTE, 0.7, 0.08, () => { teeth.busy = false; }, k => { paste.rotation.z = 0.6 * (1 - k); }); }); }, k => { paste.rotation.z = 0.6 * k; });
      return;
    }
    if (what === 'tbrush' && teeth.paste) {
      teeth.busy = true; Sound.pick(); FlatSound.start('teeth', 'sizzle'); let n = 0;
      const [x, y, z] = BRUSH;
      b.tween(2.6, t => { const k = Math.min(1, t * 6, (1 - t) * 6); brush.position.set(x + 0.05 * k * Math.sin(t * 60), y + 0.16 * k, z); stripe.scale.setScalar(Math.max(0.01, 1 - t)); if (t * 14 > n) { n++; puff(brush.position.x - 0.076, brush.position.y + 0.04, z, 0.016, 0.1); } }, () => { FlatSound.stop('teeth'); stripe.visible = teeth.paste = teeth.busy = false; brush.position.set(x, y, z); });
      return;
    }
    hop(what === 'tpaste' ? paste : brush, b);
  };

  /* Everything says its name; the camera comes near, or turns to its front; then it opens, lights up or runs. */
  const tap = (slot, sub, b) => {
    const a = slot.acts[sub || 0], c = a.cook, there = things[c]?.at === 'table', v = there ? FLAT_VIEW.meal : slot.view, g = b.goal, turn = Math.abs(((v[0] - g.az + 540) % 360 + 360) % 360 - 180);
    host = b;
    if (!eats(c) || cook.busy) b.on.said(a.name);
    if (slot.room || g.r > v[2] + 3 || turn > 85) b.look(v);
    if (c === 'tpaste' || c === 'tbrush') { wash(c, b); return; }
    if (c) { kitchen(c, b, a); return; }
    if (slot.room || a.moving) return;
    if (!a.act) { a.moving = true; b.tween(0.3, t => slot.root.scale.setScalar(1 + 0.04 * Math.sin(Math.PI * t)), () => { a.moving = false; }); return; }
    a.moving = true;
    if (a.once) { if (a.snd === 'flush') Sound.rush(1.8); else Sound.pick(); b.tween(a.once, t => a.act(t), () => { a.act(0); a.moving = false; }); return; }
    const open = !a.on;
    if (a.snd) { if (open) FlatSound.start(a.id, a.snd); else FlatSound.stop(a.id); }
    if (a.look && open) b.look(FLAT_VIEW[a.look]);
    swing(a, open, b);
  };

  /* Every frame. true: something moves, draw again. */
  const stove = slots.find(s => s.part.id === 'stove'), faucetOn = actOf('sink0'), dwDoor = actOf('dishwasher0');
  let clock = 0, next = 0;
  const live = (dt, done) => {
    let busy = false;
    clock += dt;
    for (const s of slots) for (const a of s.acts) if (a.on && a.run && done) { a.run(dt); busy = true; }
    const hot = done && stove.acts[0].on;
    if (hot || cook.heat > 0) {
      cook.heat = Math.max(0, Math.min(1, cook.heat + (hot ? dt / 3 : -dt / 2)));
      const boil = cook.heat > 0.6; busy = true; bubbles.visible = boil;
      if (boil && !cook.busy) {
        bubbles.rotation.y += dt * 2; bubbles.scale.set(1, 1 + 0.8 * Math.sin(clock * 17), 1);
        if (potIn.visible) { potIn.rotation.y += dt * 0.9; if (cook.heat > 0.9) cook.done = Math.min(1, cook.done + dt / 5); }
        if ((next -= dt) < 0) { next = 0.12 + Math.random() * 0.1; puff(POT[0] + (Math.random() - 0.5) * 0.12, POT[1] + 0.18, POT[2] + (Math.random() - 0.5) * 0.12, 0.028 + 0.02 * Math.random()); if (Math.random() < 0.6) { const f = 180 + 160 * Math.random(); Sound.tone('sine', f, f * 1.7, 0, 0.05, 0.05); } }
      }
    }
    // the dishwasher at work: the door trembles, the button blinks
    if (ws.run > 0) {
      ws.run -= dt; busy = true; ws.leaf.position.x = 0.005 * Math.sin(clock * 70); ws.lamp.emissiveIntensity = 0.7 + 0.7 * Math.sin(clock * 8);
      if (ws.run <= 0) { ws.run = 0; ws.ready = true; ws.leaf.position.x = 0; ws.lamp.emissiveIntensity = 1; FlatSound.stop('dw-hum'); FlatSound.stop('dw-wash'); for (const t of all4) if (t.at === 'rack') soil(t, false); Sound.tone('sine', 620, 625, 0, 0.2, 0.12); Sound.tone('sine', 830, 835, 0.22, 0.3, 0.12); }
    }
    // running water washes what lies in the sink
    const inSink = all4.filter(t => t.at === 'sink'), scrub = done && faucetOn.on && inSink.some(t => t.dirty);
    if (suds.visible !== scrub) { suds.visible = scrub; busy = true; }
    if (scrub) { busy = true; suds.rotation.y += dt * 2; suds.scale.setScalar(1 + 0.12 * Math.sin(clock * 9)); for (const t of inSink) if (t.dirty && (t.wash += dt) > 2.5) { soil(t, false); Sound.drop(); } }
    else if (done && host && !cook.busy && inSink.length && inSink.every(t => !t.dirty)) sendHome(inSink, host);
    // what comes next in the kitchen sways a little
    const ready = new Set(), free = !P.dirty && near(P);
    if (done && !cook.busy) {
      if (cook.at === 'box' && cook.heat > 0.9 && free && !P.pasta) ready.add(box1);
      if (cook.at === 'pot' && cook.done >= 1 && free && !P.pasta) ready.add(pot);
      if (near(P) && (P.dirty || P.pasta || P.cuke)) ready.add(dish);
      if (near(G) && (G.dirty || G.juice)) ready.add(G.o);
    }
    for (const o of [box1, pot, ...near(P) ? [dish] : [], ...near(G) ? [G.o] : []]) if (!cook.busy) { const r = ready.has(o) ? 0.09 * Math.sin(clock * 9) * Math.max(0, Math.sin(clock * 2.2)) : 0; if (o.rotation.z !== r) { o.rotation.z = r; busy = true; } }
    if (ready.size) busy = true;
    if (ws.ready && !dwDoor.on && !dwDoor.moving && all4.some(t => t.at === 'rack')) { ws.leaf.rotation.x = 0.05 * Math.max(0, Math.sin(clock * 5)); busy = true; }
    for (const p of puffs) if (p.t < 1) {
      p.t = Math.min(1, p.t + dt / 1.6); busy = true;
      p.o.position.set(p.x + p.dx * p.t, p.y + p.rise * p.t, p.z + p.dz * p.t); p.o.scale.setScalar(p.size * (0.5 + 1.6 * p.t) * Math.min(1, (1 - p.t) * 3) + 0.0001); p.o.visible = p.t < 1;
    }
    return busy;
  };

  /* The far walls are high, the near ones low, wherever the camera is; what hangs on a wall goes with it. */
  const crosses = (p, q, [lo, hi]) => {      // does the line of sight from p to q go through the box?
    let a = 0, b = 1;
    for (let i = 0; i < 3; i++) {
      const d = q[i] - p[i];
      if (Math.abs(d) < 1e-6) { if (p[i] < lo[i] || p[i] > hi[i]) return false; continue; }
      const u = (lo[i] - p[i]) / d, v = (hi[i] - p[i]) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    }
    return a < b - 1e-6;
  };
  const face = (c, at_) => {
    const from = [c.x, c.y, c.z], to = [[at_.x, at_.y, at_.z]];
    for (const x of [W0 + 0.3, -3, 1, X1 - 0.2]) for (const z of [Z0 + 0.1, 0, Z1 - 0.1]) to.push([x, F + 0.1, z]);
    for (const k in wings) {      // what stands before the rooms turns clear at once, and is away when the camera is in it (the owner's wish: no movement)
      const [lo, hi] = wingBox[k], solid = cap.visible || !to.some(p => crosses(from, p, wingBox[k]));
      wings[k][1].visible = solid; ghosts[k].visible = !solid && !from.every((v, i) => v > lo[i] - 0.5 && v < hi[i] + 0.5);
    }
    const w = cap.visible, high = { N: w || c.z > Z0, S: w || c.z < Z1, W: w || c.x > X0, E: w || c.x < X1, K: c.z < ZS };
    for (const k in tops) tops[k].visible = high[k];
    for (const s of slots) if (s.up) s.up.visible = !s.on || high[s.side];
  };

  return {
    body: all, slots, mat, cap, tap, live, face, reset, cook, setPlate() {},
    peek: () => ({ busy: cook.busy, plate: P.at, glass: G.at, fork: things.fork.at, spoon: things.spoon.at, pasta: P.pasta, cuke: P.cuke, juice: G.juice, plateDirty: P.dirty, glassDirty: G.dirty, run: ws.run, ready: ws.ready, fridge: actOf('fridge0').on }),      // for the tests
    night(k) { mat.glass.emissiveIntensity = 0.85 * k; mat.glass2.emissiveIntensity = glassy(mat.glass2).emissiveIntensity = 0.7 * k; mat.glass.opacity = 0.4 + 0.25 * k; for (const l of lights) l.intensity = 5 * k; },
  };
}
