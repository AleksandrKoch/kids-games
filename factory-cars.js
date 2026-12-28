/* The vehicles of the car factory: light models (about a twentieth of the car in the building game), all put together out of the same few parts.
   x points forward, z to the viewer, y up; the wheels stand on y = 0. A vehicle is only a list of choices: { body, paint, seats, wheels, side, top }.
   These ids are saved: do not rename them. What a choice is called is what the voice says. */

const FACTORY = {
  body: { car: 'Car', van: 'Van', fire: 'Truck', bus: 'Bus', sport: 'Sports car', jeep: 'Jeep', pickup: 'Pickup truck', double: 'Double-decker bus', dump: 'Dump truck', tanker: 'Tanker truck', garbage: 'Garbage truck', mixer: 'Cement mixer', tow: 'Tow truck', tractor: 'Tractor', open: 'Convertible' },
  paint: { red: ['#e3342f', 'Red'], orange: ['#ff8c1a', 'Orange'], yellow: ['#ffc81f', 'Yellow'], green: ['#2fa84a', 'Green'], blue: ['#2370dc', 'Blue'], purple: ['#8a5fd3', 'Purple'], pink: ['#ff7eb6', 'Pink'], white: ['#ffffff', 'White'], black: ['#2b2e38', 'Black'], sky: ['#6fd0f5', 'Light blue'], lime: ['#a6dd3c', 'Light green'], brown: ['#8a5630', 'Brown'] },
  seats: { red: ['#d93a35', 'Red'], orange: ['#ff9430', 'Orange'], yellow: ['#ffd23f', 'Yellow'], green: ['#3fae58', 'Green'], blue: ['#3a7fe0', 'Blue'], purple: ['#9168d6', 'Purple'], pink: ['#ff8fc0', 'Pink'], brown: ['#91603a', 'Brown'] },
  wheels: { plain: 'Wheels', star: 'Wheels', red: 'Wheels', yellow: 'Wheels', blue: 'Wheels', rough: 'Wheels', green: 'Wheels', gold: 'Wheels', white: 'Wheels', smile: 'Wheels' },
  side: { star: 'Star', cross: 'Medical cross', flame: 'Flames', bolt: 'Lightning', flower: 'Flower', stripe: 'Stripe', checks: 'Checkers', heart: 'Heart', paw: 'Paw', moon: 'Moon', crown: 'Crown', note: 'Music', seven: 'Seven' },
  top: { plain: 'Roof', lights: 'Emergency lights', beacon: 'Warning light', ladder: 'Ladder', rack: 'Luggage rack', sign: 'Taxi sign', cone: 'Ice cream', duck: 'Duck', surf: 'Surfboard', gift: 'Present', pizza: 'Pizza', hotdog: 'Hot dog', propeller: 'Propeller', rocket: 'Rocket', dish: 'Antenna', dino: 'Dinosaur' },
};
const choiceName = (step, id) => { const n = FACTORY[step][id]; return Array.isArray(n) ? n[1] : n; };

/* Vehicles that everybody knows: their orders come more often than those made only by chance. A list: one of these. */
const FACTORY_KINDS = [
  { name: 'Police car', body: ['car', 'van'], paint: ['white', 'blue'], side: ['star'], top: ['lights'] },
  { name: 'Ambulance', body: ['van'], paint: ['white'], side: ['cross'], top: ['lights'] },
  { name: 'Fire truck', body: ['fire'], paint: ['red'], side: ['flame', 'star', 'stripe'], top: ['ladder'] },
  { name: 'School bus', body: ['bus'], paint: ['yellow'], side: ['stripe'], top: ['plain', 'beacon'] },
  { name: 'Taxi', body: ['car'], paint: ['yellow'], side: ['checks'], top: ['sign'] },
  { name: 'Ice cream truck', body: ['van'], paint: ['pink', 'white', 'purple'], side: ['flower', 'checks', 'stripe'], top: ['cone'] },
  { name: 'Tour bus', body: ['bus', 'double'], paint: ['green', 'purple', 'orange', 'red'], side: ['flower', 'bolt', 'star'], top: ['rack'] },
  { name: 'City bus', body: ['bus'], paint: ['blue', 'green', 'white', 'red'], side: ['stripe'], top: ['plain'] },
  { name: 'Race car', body: ['sport'], paint: ['red', 'blue', 'orange', 'lime', 'black', 'yellow'], side: ['bolt', 'flame', 'seven', 'checks'], top: ['plain'] },
  { name: 'Safari jeep', body: ['jeep'], paint: ['green', 'lime', 'brown', 'orange'], side: ['paw'], top: ['rack', 'ladder'] },
  { name: 'Pizza van', body: ['van', 'car'], paint: ['red', 'green', 'white', 'yellow'], side: ['heart', 'checks', 'flame'], top: ['pizza'] },
  { name: 'Hot dog truck', body: ['van', 'pickup'], paint: ['orange', 'yellow', 'red', 'sky'], side: ['star', 'stripe', 'flame'], top: ['hotdog'] },
  { name: 'Garbage truck', body: ['garbage'], paint: ['green', 'white', 'lime', 'orange'], side: ['paw', 'stripe', 'flower'], top: ['beacon'] },
  { name: 'Cement mixer', body: ['mixer'], paint: ['orange', 'yellow', 'white', 'blue'], side: ['stripe', 'checks', 'star'], top: ['beacon'] },
  { name: 'Tow truck', body: ['tow'], paint: ['yellow', 'red', 'blue', 'sky'], side: ['bolt', 'checks', 'stripe'], top: ['beacon', 'lights'] },
  { name: 'Tractor', body: ['tractor'], paint: ['green', 'red', 'blue'], side: ['flower', 'star', 'paw'], top: ['plain', 'beacon'] },
  { name: 'Convertible', body: ['open'], paint: ['red', 'pink', 'sky', 'yellow', 'white'], side: ['heart', 'crown', 'stripe'], top: ['plain'] },
  { name: 'Beach car', body: ['jeep', 'pickup', 'van', 'open'], paint: ['sky', 'yellow', 'pink', 'lime'], side: ['flower', 'stripe'], top: ['surf'] },
  { name: 'Delivery van', body: ['van'], paint: ['brown', 'blue', 'purple'], side: ['stripe', 'heart'], top: ['gift'] },
  { name: 'News van', body: ['van'], paint: ['white', 'black', 'blue', 'sky'], side: ['bolt', 'note'], top: ['dish'] },
  { name: 'Music bus', body: ['bus', 'double'], paint: ['purple', 'pink', 'black', 'orange'], side: ['note'], top: ['dish', 'propeller', 'plain'] },
  { name: 'Double-decker bus', body: ['double'], paint: ['red', 'blue'], side: ['crown', 'stripe'], top: ['plain'] },
  { name: 'Dump truck', body: ['dump'], paint: ['yellow', 'orange', 'green'], side: ['stripe', 'checks', 'star'], top: ['beacon'] },
  { name: 'Tanker truck', body: ['tanker'], paint: ['red', 'blue', 'white', 'lime'], side: ['flame', 'stripe'], top: ['beacon'] },
];
const factoryName = v => FACTORY_KINDS.find(k => ['body', 'paint', 'side', 'top'].every(q => k[q].includes(v[q])))?.name || FACTORY.body[v.body];

/* wheels: where the axles are; r: their size; belt: the lower edge of the windows; roof: its height; from, to: how far the cabin with the roof reaches; seats: the rows;
   side: where the picture goes (x, y, size, length of a stripe); bar, deck: where things stand on the roof (x, y), and how long they may be. */
// cab: the hollow inside, from its rear end to its front end, and where the windscreen begins; floor: how high it is; head: how far the seats stand out above the belt; tall: the size of a seat.
const FA_SEAT = 0.34;      // how far the seats are from the middle
const FACTORY_BODY = {
  car: { long: 4.2, half: 0.85, wheels: [-1.3, 1.3], r: 0.42, belt: 0.98, roof: 1.62, seats: [0.17, -0.47], cab: [-0.79, 0.79, 0.98], side: [-0.02, 0.68, 0.46, 1.5], bar: [-0.25, 1.7], deck: [-0.27, 1.7, 1.2] },
  van: { long: 4.6, half: 0.9, wheels: [-1.45, 1.45], r: 0.44, belt: 1.05, roof: 2.1, seats: [0.42, -0.26], cab: [-2.18, 0.92, 1.42], head: 0.52, side: [-1.32, 1.52, 0.72, 1.7], bar: [0.5, 2.19], deck: [-0.75, 2.19, 2.2] },
  fire: { long: 6, half: 0.95, wheels: [-1.75, 1.95], r: 0.52, belt: 1.12, roof: 2.12, seats: [2.18, 1.62], cab: [1.28, 2.72, 2.9], floor: 0.6, side: [-0.93, 1.42, 0.72, 1.1], bar: [2.1, 2.22], deck: [-0.9, 1.94, 3.7] },
  sport: { long: 4.4, half: 0.92, wheels: [-1.4, 1.4], r: 0.42, belt: 0.92, roof: 1.38, seats: [-0.08], cab: [-0.72, 0.72, 0.92], head: 0.33, tall: 0.68, side: [0.02, 0.62, 0.44, 1.5], bar: [-0.3, 1.46], deck: [-0.3, 1.46, 1.1] },
  jeep: { long: 4, half: 0.9, wheels: [-1.26, 1.26], r: 0.52, belt: 1.24, roof: 2.02, y0: 0.46, seats: [0.08, -0.68], cab: [-1.86, 0.62, 0.74], side: [0, 0.86, 0.5, 1.2], bar: [0.2, 2.13], deck: [-0.65, 2.13, 1.9] },
  pickup: { long: 5, half: 0.9, wheels: [-1.55, 1.5], r: 0.48, belt: 1.1, roof: 1.88, y0: 0.38, seats: [0.25], cab: [-0.4, 0.93, 1.22], side: [0, 0.76, 0.52, 1.7], bar: [0.14, 1.98], deck: [0.12, 1.98, 1.1] },
  double: { long: 6.4, half: 0.95, wheels: [-2, 2], r: 0.48, belt: 1.12, roof: 3, seats: [1.9, 1.05, 0.2, -0.65, -1.5, -2.35], cab: [-3.04, 2.86, 3.1], floor: 0.5, upper: 2.02, side: [0, 0.76, 0.52, 2.6], bar: [2.3, 3.1], deck: [-0.5, 3.1, 3.4] },
  dump: { long: 5.6, half: 0.95, wheels: [-1.55, 1.8], r: 0.58, belt: 1.3, roof: 2.3, y0: 0.5, seats: [1.72], cab: [1.16, 2.5, 2.7], floor: 0.72, side: [-1, 1.76, 0.56, 1.8], bar: [1.85, 2.4], deck: [1.82, 2.4, 1.2] },
  tanker: { long: 6.2, half: 0.95, wheels: [-1.9, 2.05], r: 0.54, belt: 1.2, roof: 2.2, y0: 0.46, seats: [2.05], cab: [1.5, 2.8, 3], floor: 0.66, side: [-1, 1.82, 0.56, 1.8], bar: [2.12, 2.3], deck: [2.12, 2.3, 1.2] },
  garbage: { long: 6.2, half: 0.95, wheels: [-1.75, 2.05], r: 0.54, belt: 1.2, roof: 2.2, y0: 0.46, seats: [2.05], cab: [1.5, 2.8, 3], floor: 0.66, side: [-0.5, 1.86, 0.76, 2.4], bar: [2.12, 2.3], deck: [2.12, 2.3, 1.2] },
  mixer: { long: 6.2, half: 0.95, wheels: [-1.9, 2.05], r: 0.54, belt: 1.2, roof: 2.2, y0: 0.46, seats: [2.05], cab: [1.5, 2.8, 3], floor: 0.66, side: [0.08, 0.82, 0.5, 2.1], bar: [2.12, 2.3], deck: [2.12, 2.3, 1.2] },
  tow: { long: 6.2, half: 0.95, wheels: [-1.9, 2.05], r: 0.54, belt: 1.2, roof: 2.2, y0: 0.46, seats: [2.05], cab: [1.5, 2.8, 3], floor: 0.66, side: [0.08, 0.82, 0.5, 2.1], bar: [2.12, 2.3], deck: [2.12, 2.3, 1.2] },
  // big: the size of the rear wheels; face: how far out the picture on the side is; lid: half the width of the roof
  tractor: { long: 3.9, half: 1, wheels: [-0.85, 1.35], r: 0.46, big: 0.82, belt: 1.24, roof: 2.42, seats: [-0.5], floor: 1.23, head: 0.76, tall: 0.68, side: [0.78, 1.14, 0.44, 1.0], face: 0.47, lid: 0.76, bar: [-0.55, 2.55], deck: [-0.55, 2.55, 1.4] },
  open: { long: 4.3, half: 0.87, wheels: [-1.35, 1.35], r: 0.42, belt: 0.98, roof: 1.46, seats: [0.2, -0.46], cab: [-0.8, 0.8, 1], side: [0, 0.66, 0.46, 1.5], bar: [-1.62, 1.03], deck: [-1.62, 1.03, 0.9] },
  bus: { long: 6.6, half: 0.95, wheels: [-2.05, 2.05], r: 0.48, belt: 1.12, roof: 2.3, seats: [1.9, 1.05, 0.2, -0.65, -1.5, -2.35], cab: [-3.14, 2.96, 3.2], floor: 0.5, side: [0, 0.76, 0.52, 2.7], bar: [2.4, 2.4], deck: [-0.6, 2.4, 3.6] },
};

function factoryModels(T, kit) {
  const K = trainModels(T, kit), { slab, mesh, group, std } = kit, { M, B, rod, ball } = K;
  /* Parts that move when a parked vehicle is touched: in a holder of their own, which stays when everything else is melted together. The inner group is what moves. */
  const mover = (name, x, y, z, ...parts) => { const inside = kit.merge(group(...parts)), o = group(inside); o.position.set(x, y, z); o.userData.move = name; return o; };
  const merge = g => {
    const list = []; g.updateMatrixWorld(true); g.traverse(o => { if (o.userData.move) list.push(o); });
    const back = g.matrixWorld.clone().invert(); for (const o of list) { const m = back.clone().multiply(o.matrixWorld); o.removeFromParent(); m.decompose(o.position, o.quaternion, o.scale); }
    kit.merge(g); if (list.length) g.add(...list); return g;
  };
  const X = {
    primer: std('#aeb7c4', 0.75), tyre: std('#23252d', 0.85), steel: std('#c4cbd4', 0.28, 0.75), black: std('#262a35', 0.55), grey: std('#7f8894', 0.5, 0.3), pane: std('#bfe6fb', 0.06, 0, { transparent: true, opacity: 0.32, depthWrite: false }),
    lamp: std('#fff6d6', 0.2, 0, { emissive: '#ffe9a0', emissiveIntensity: 0.25 }), tail: std('#c81e1e', 0.3, 0, { emissive: '#ff2010', emissiveIntensity: 0.2 }), tan: std('#e0a458', 0.85), cream: std('#fff3df', 0.6), suede: std('#8a5a34', 0.8), gold: std('#ffc928', 0.4),
    red: std('#e3342f', 0.4), blue: std('#2370dc', 0.4), leaf: std('#2fa84a', 0.6), pink: std('#ff8fc0', 0.6), white: std('#ffffff', 0.45), orange: std('#ff8c1a', 0.45),
    flashR: std('#ff3b30', 0.25, 0, { emissive: '#ff1a10', emissiveIntensity: 0.25 }), flashB: std('#2f7bff', 0.25, 0, { emissive: '#1a5cff', emissiveIntensity: 0.25 }), flashO: std('#ffa21f', 0.25, 0, { emissive: '#ff8a00', emissiveIntensity: 0.25 }),
  };
  const colors = {}, color = (step, id) => colors[step + id] ||= std(FACTORY[step][id][0], step === 'paint' ? 0.28 : 0.7);
  /* A flat shape seen from the side, from z0 to z1. */
  const plate = (pts, z0, z1, m, bevel = 0.02, holes = []) => mesh(slab(pts, z0, z1, bevel, holes), m);
  const cut = (x, y0, y, R) => Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return [x + R * Math.cos(a), i === 0 || i === 10 ? y0 : Math.max(y0, y + R * Math.sin(a))]; });      // the opening above a wheel
  const twice = (g, f) => { for (const s of [1, -1]) f(s, g); };
  /* A leaning pane or bar between two points of the side view. */
  const lean = ([x0, y0], [x1, y1], wide, thick, m) => { const o = B(Math.hypot(x1 - x0, y1 - y0), thick, wide, m, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); return o; };

  /* The hollow inside of a vehicle (the owner's wish: the seats stand on a floor, not on a lid): opens the flat top of the shell at the height y, and gives it walls inside, in the paint of the vehicle. */
  const hollow = (geo, y, x0, x1, w, floor) => {
    const src = geo.index ? geo.toNonIndexed() : geo, p = src.attributes.position.array, n = src.attributes.normal.array, P = [], N = []; let a = 1e9, b = -1e9, d = 0;
    for (let i = 0; i < p.length; i += 9) {
      if ([1, 4, 7].every(k => Math.abs(p[i + k] - y) < 1e-4) && n[i + 1] > 0.9) { for (const k of [0, 3, 6]) { a = Math.min(a, p[i + k]); b = Math.max(b, p[i + k]); d = Math.max(d, Math.abs(p[i + k + 2])); } continue; }
      for (let k = 0; k < 9; k++) { P.push(p[i + k]); N.push(n[i + k]); }
    }
    const quad = (q, v) => { for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); N.push(...v); } }, flat = (u0, u1, v0, v1) => u1 - u0 > 1e-3 && quad([[u0, y, v0], [u0, y, v1], [u1, y, v1], [u1, y, v0]], [0, 1, 0]);
    flat(a, b, w, d); flat(a, b, -d, -w); flat(a, x0, -w, w); flat(x1, b, -w, w);
    quad([[x0, floor, w], [x0, y, w], [x1, y, w], [x1, floor, w]], [0, 0, -1]); quad([[x0, floor, -w], [x1, floor, -w], [x1, y, -w], [x0, y, -w]], [0, 0, 1]);
    quad([[x0, floor, -w], [x0, y, -w], [x0, y, w], [x0, floor, w]], [1, 0, 0]); quad([[x1, floor, -w], [x1, floor, w], [x1, y, w], [x1, y, -w]], [-1, 0, 0]);
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return out;
  };
  /* The body without its roof: so the seats can be put in from above. m: the paint. */
  const body = (kind, m) => {
    const S = FACTORY_BODY[kind], g = group(), h = S.half, L = S.long / 2, R = S.r + 0.09, y0 = S.y0 || 0.32, under = [...cut(S.wheels[0], y0, S.r, R), ...cut(S.wheels[1], y0, S.r, R)], w = h - 0.1, floor = S.floor || y0 + 0.12;
    const shell = (top, bev = 0.05) => {
      const o = plate([[-L, y0, 0.08], ...under, [L, y0, 0.08], ...top], -h, h, m, bev), [c0, c1, front] = S.cab, y = S.belt + ({ van: 0.08, open: -0.01 }[kind] || 0); g.add(o);
      o.geometry = hollow(o.geometry, y, c0, c1, w, floor); g.add(B(c1 - c0, 0.02, 2 * w, X.grey, (c0 + c1) / 2, floor - 0.01, 0, 0));
      // where a wheel reaches into the cabin it has a housing
      for (const x of S.wheels) {
        const arc = cut(x, floor, S.r, R + 0.025).filter(q => q[0] > c0 && q[0] < c1); if (arc.length < 3) continue;
        const P = [], N = [], put = (a, b, c, v) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(...v); };
        const pts = [[Math.max(c0, arc[0][0]), floor], ...arc, [Math.min(c1, arc.at(-1)[0]), floor]];
        for (const s of [1, -1]) for (let i = 1; i < pts.length; i++) {
          const [xa, ya] = pts[i - 1], [xb, yb] = pts[i], l = Math.hypot(xb - xa, yb - ya); if (l < 1e-4) continue;
          const v = [-(yb - ya) / l, (xb - xa) / l, 0], A = [xa, ya, s * 0.585], C = [xb, yb, s * 0.585], D = [xa, ya, s * w], E = [xb, yb, s * w], mid = [x, floor, s * 0.585];
          if (s > 0) { put(A, D, E, v); put(A, E, C, v); put(mid, A, C, [0, 0, -1]); } else { put(A, E, D, v); put(A, C, E, v); put(mid, C, A, [0, 0, 1]); }
        }
        const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.add(mesh(q, X.grey));
        // from outside one does not look past the wheel into the cabin: a black disc, only seen from there
        const cap = new T.CircleGeometry(R, 20, 0, Math.PI); for (const s of [1, -1]) { const o = mesh(cap.clone(), X.black, x, S.r, s * 0.58); if (s < 0) o.rotation.y = Math.PI; g.add(o); }
      }
      panel(c1, front, y);
    };
    /* The black panel under the windscreen, with the steering wheel on its column, on the left as in America (the owner's wish). */
    const panel = (x, front, y, wide = w) => {
      g.add(plate([[x - 0.12, y - 0.24, 0.03], [x + 0.02, y - 0.24], [x + 0.02, y + 0.004], [front, y + 0.004], [Math.max(x, front - 0.12), y + 0.07, 0.03], [x - 0.12, y + 0.09, 0.05]], -wide + 0.004, wide - 0.004, X.black, 0));
      const rim = mesh(new T.TorusGeometry(0.15, 0.022, 6, 16), X.black, x - 0.27, y + 0.1, -FA_SEAT), spoke = B(0.02, 0.03, 0.29, X.black, x - 0.27, y + 0.1, -FA_SEAT, 0); rim.rotation.set(0, Math.PI / 2, 0); rim.rotateX(-0.45); spoke.rotation.z = -0.45;
      g.add(rim, spoke, lean([x - 0.27, y + 0.1], [x - 0.08, y + 0.01], 0.05, 0.05, X.black).translateZ(-FA_SEAT));
    };
    const glass = (pts, z) => { const o = plate(pts, -0.012, 0.012, X.pane, 0); o.position.z = z; o.castShadow = false; g.add(o); };
    const walls = (pts, holes, all) => twice(g, s => { g.add(plate(pts, s > 0 ? h - 0.1 : -h + 0.02, s > 0 ? h - 0.02 : -h + 0.1, m, 0.012, holes)); glass(all, s * (h - 0.06)); });
    const rect = (x0, y1, x1, y2, r = 0.05) => [[x0, y1, r], [x1, y1, r], [x1, y2, r], [x0, y2, r]];
    const screen = (a, b) => { const o = lean(a, b, 2 * h - 0.22, 0.02, X.pane); o.castShadow = false; g.add(o); };
    const door = (x, y1, y2) => twice(g, s => g.add(B(0.018, y2 - y1, 0.012, X.black, x, (y1 + y2) / 2, s * (h + 0.003), 0)));
    const lights = (y, x = L, w = 0.26) => twice(g, s => g.add(B(0.07, 0.17, w, X.lamp, x, y, s * (h - 0.24)), B(0.06, 0.2, 0.17, X.tail, -L, y + 0.02, s * (h - 0.17))));
    const bumper = () => twice(g, s => g.add(B(0.16, 0.16, 2 * h + 0.02, X.grey, s * (L - 0.01), 0.42, 0, 0.05)));
    g.add(B(S.long - 0.5, 0.1, 2 * h - 0.5, X.black, 0, y0 + 0.02, 0, 0));
    if (kind === 'car') {
      shell([[L + 0.02, 0.8, 0.14], [1.02, S.belt, 0.1], [-1.42, S.belt, 0.05], [-L + 0.03, 0.93, 0.13]]);
      walls([[-1.42, 0.94], [1.06, 0.94], [0.42, 1.62, 0.1], [-1.02, 1.62, 0.12]], [[[-0.02, 1.03, 0.03], [0.8, 1.03, 0.04], [0.32, 1.53, 0.06], [-0.02, 1.53, 0.03]], [[-1.2, 1.03, 0.04], [-0.14, 1.03, 0.03], [-0.14, 1.53, 0.03], [-0.92, 1.53, 0.07]]], [[-1.3, 0.98], [0.95, 0.98], [0.38, 1.57], [-0.98, 1.57]]);
      screen([1.0, 1.0], [0.4, 1.6]); screen([-1.36, 1.0], [-1.0, 1.6]);
      door(0.8, 0.5, 0.92); door(-0.08, 0.5, 0.92); door(-0.78, 0.7, 0.92);
      g.add(B(0.05, 0.14, 0.8, X.black, L + 0.02, 0.62, 0, 0)); lights(0.72);
      twice(g, s => g.add(B(0.16, 0.12, 0.16, m, 0.78, 1.1, s * (h + 0.07)), B(0.13, 0.03, 0.03, X.steel, 0.1, 0.87, s * (h + 0.012), 0)));
    }
    if (kind === 'van') {
      shell([[L, 0.95, 0.16], [1.42, S.belt + 0.08, 0.12], [-L, S.belt + 0.08]]);
      walls([[-L, 1.08], [1.5, 1.08], [0.98, S.roof, 0.12], [-L, S.roof, 0.04]], [[[0.3, 1.22, 0.04], [1.26, 1.22, 0.05], [0.88, 1.92, 0.08], [0.3, 1.92, 0.04]], rect(-0.52, 1.3, 0.12, 1.92)], [[-0.56, 1.15], [1.38, 1.15], [0.94, 1.98], [-0.56, 1.98]]);
      screen([1.46, 1.13], [1.0, 2.06]);
      g.add(B(0.08, S.roof - 1.1, 2 * h - 0.2, m, -L + 0.05, (S.roof + 1.1) / 2, 0, 0)); twice(g, s => g.add(B(0.02, 0.5, 0.56, X.glassy ||= std('#5c7f96', 0.15), -L - 0.0, 1.6, s * 0.36, 0)));
      door(1.3, 0.5, 1.12); door(0.21, 0.5, 2.0); door(-0.62, 0.5, 2.0);
      g.add(B(0.05, 0.16, 0.9, X.black, L + 0.01, 0.68, 0, 0)); lights(0.76);
      twice(g, s => g.add(B(0.14, 0.24, 0.14, m, 1.2, 1.3, s * (h + 0.08)), B(0.14, 0.03, 0.03, X.steel, 0.42, 1.02, s * (h + 0.012), 0)));
    }
    if (kind === 'fire') {
      shell([[L, 1.12, 0.1], [-L, 1.12, 0.03]]);
      g.add(plate([[-L, 1.08, 0.02], [1.1, 1.08, 0.02], [1.1, 1.92, 0.06], [-L, 1.92, 0.06]], -h, h, m, 0.03));
      twice(g, s => { for (const x of [-2.2, 0.36]) { g.add(B(1.16, 0.62, 0.02, X.steel, x, 1.48, s * (h + 0.004), 0)); for (let i = 0; i < 6; i++) g.add(B(1.12, 0.02, 0.014, X.grey, x, 1.24 + i * 0.1, s * (h + 0.018), 0)); g.add(B(0.3, 0.04, 0.03, X.black, x, 1.2, s * (h + 0.03), 0)); } g.add(B(S.long - 0.02, 0.07, 0.02, X.white, 0, 0.98, s * (h + 0.004), 0)); });
      walls([[1.2, 1.08], [L - 0.02, 1.08], [L - 0.14, S.roof, 0.1], [1.2, S.roof, 0.04]], [rect(2.14, 1.24, 2.74, 1.96), rect(1.34, 1.24, 2.0, 1.96)], [[1.26, 1.15], [2.86, 1.15], [2.8, 2.03], [1.26, 2.03]]);
      screen([L - 0.07, 1.15], [L - 0.17, 2.08]); g.add(B(0.06, S.roof - 1.1, 2 * h - 0.2, m, 1.23, (S.roof + 1.1) / 2, 0, 0));
      door(2.07, 0.62, 2.05); g.add(B(0.06, 0.2, 1.0, X.black, L + 0.0, 0.74, 0, 0)); lights(0.84);
      twice(g, s => g.add(B(0.1, 0.3, 0.14, X.black, L - 0.02, 1.6, s * (h + 0.09)), rod(0.16, 0.16, 0.06, X.gold, -2.95, 0.72, s * 0.45, 'x')));
    }
    if (kind === 'bus') {
      shell([[L, S.belt, 0.1], [-L, S.belt, 0.06]]);
      const wins = [-2.78, -1.9, -1.02, -0.14, 0.74].map(x => rect(x, 1.26, x + 0.76, 2.04, 0.07));
      walls([[-L + 0.01, 1.08], [L - 0.02, 1.08], [L - 0.12, S.roof, 0.16], [-L + 0.01, S.roof, 0.14]], [...wins, rect(1.64, 1.18, 2.24, 2.12), rect(2.36, 1.26, 3.02, 2.04, 0.07)], [[-2.9, 1.15], [3.1, 1.15], [3.05, 2.16], [-2.9, 2.16]]);
      screen([L - 0.07, 1.15], [L - 0.16, 2.24]);
      g.add(B(0.08, S.roof - 1.1, 2 * h - 0.2, m, -L + 0.06, (S.roof + 1.1) / 2, 0, 0), B(0.02, 0.62, 1.2, X.glassy ||= std('#5c7f96', 0.15), -L + 0.01, 1.72, 0, 0), B(0.05, 0.22, 1.1, X.black, L + 0.01, 0.72, 0, 0)); lights(0.82);
      door(1.6, 0.42, 2.16); door(2.29, 0.42, 2.16); door(1.94, 0.42, 1.14);
      twice(g, s => g.add(B(0.08, 0.36, 0.14, X.black, L - 0.02, 1.86, s * (h + 0.1))));
    }
    if (kind === 'double') {
      shell([[L, S.belt, 0.1], [-L, S.belt, 0.06]]);
      const low = [-2.7, -1.84, -0.98, -0.12, 0.74].map(x => rect(x, 1.24, x + 0.74, 1.84, 0.07)), high = [-2.7, -1.84, -0.98, -0.12, 0.74, 1.6].map(x => rect(x, 2.14, x + 0.74, 2.76, 0.07));
      walls([[-L + 0.01, 1.08], [L - 0.02, 1.08], [L - 0.16, S.roof, 0.18], [-L + 0.01, S.roof, 0.14]], [...low, ...high, rect(1.6, 1.18, 2.18, 1.88), rect(2.3, 1.24, 2.96, 1.84, 0.07), rect(2.46, 2.14, 2.92, 2.76, 0.07)], [[-2.82, 1.15], [3.02, 1.15], [2.94, 2.88], [-2.82, 2.88]]);
      screen([L - 0.07, 1.15], [L - 0.12, 1.94]); screen([L - 0.12, 2.1], [L - 0.18, 2.94]); g.add(B(0.1, 0.2, 2 * h - 0.18, m, L - 0.1, 2.0, 0, 0.03));
      twice(g, s => g.add(B(S.long - 0.3, 0.06, 0.02, X.white, -0.05, 2.0, s * (h - 0.012), 0)));
      g.add(B(0.08, S.roof - 1.1, 2 * h - 0.2, m, -L + 0.06, (S.roof + 1.1) / 2, 0, 0), B(0.02, 0.56, 1.2, X.glassy ||= std('#5c7f96', 0.15), -L + 0.01, 2.44, 0, 0), B(0.02, 0.5, 1.2, X.glassy, -L + 0.01, 1.52, 0, 0), B(0.05, 0.22, 1.1, X.black, L + 0.01, 0.72, 0, 0)); lights(0.82);
      door(1.56, 0.42, 1.92); door(2.24, 0.42, 1.92); door(1.9, 0.42, 1.14);
    }
    if (kind === 'sport') {
      shell([[L, 0.6, 0.14], [1.9, 0.86, 0.2], [1.4, 1.03, 0.25], [0.84, 0.92, 0.1], [-0.86, 0.92, 0.1], [-1.4, 1.07, 0.25], [-L + 0.02, 0.96, 0.08]], 0.045);
      walls([[-1.4, 0.88], [0.98, 0.88], [0.2, S.roof, 0.14], [-0.72, S.roof, 0.16]], [[[-0.6, 0.98, 0.04], [0.66, 0.98, 0.04], [0.14, 1.3, 0.06], [-0.6, 1.3, 0.06]]], [[-1.2, 0.92], [0.88, 0.92], [0.17, 1.34], [-0.7, 1.34]]);
      screen([0.94, 0.92], [0.2, 1.36]); screen([-1.34, 0.94], [-0.72, 1.36]);
      door(0.76, 0.46, 0.88); door(-0.7, 0.46, 0.88);
      g.add(B(0.42, 0.05, 1.76, m, -2.0, 1.34, 0, 0.02), B(0.05, 0.12, 1.3, X.black, L - 0.0, 0.52, 0, 0), B(0.5, 0.03, 0.5, X.black, 1.32, 1.03, 0, 0)); twice(g, s => g.add(B(0.16, 0.36, 0.06, X.black, -1.98, 1.15, s * 0.6, 0), B(0.3, 0.12, 0.02, X.black, -0.74, 0.72, s * (h + 0.003), 0), rod(0.07, 0.07, 0.16, X.steel, -L - 0.04, 0.4, s * 0.3, 'x'), B(0.13, 0.1, 0.15, m, 0.64, 1.02, s * (h + 0.06)))); lights(0.7, L - 0.02, 0.34);
    }
    if (kind === 'jeep') {
      shell([[L, 1.2, 0.06], [0.76, S.belt, 0.03], [-L, S.belt, 0.04]]);
      walls([[-L + 0.01, 1.2], [0.8, 1.2], [0.6, S.roof, 0.05], [-L + 0.01, S.roof, 0.05]], [[[-0.14, 1.32, 0.04], [0.64, 1.32, 0.04], [0.5, 1.9, 0.05], [-0.14, 1.9, 0.04]], rect(-1.0, 1.32, -0.26, 1.9), rect(-1.86, 1.32, -1.12, 1.9)], [[-1.92, 1.26], [0.7, 1.26], [0.56, 1.95], [-1.92, 1.95]]);
      screen([0.77, 1.26], [0.6, 1.98]); g.add(B(0.08, S.roof - 1.22, 2 * h - 0.2, m, -L + 0.05, (S.roof + 1.22) / 2, 0, 0), B(0.02, 0.42, 1.1, X.glassy ||= std('#5c7f96', 0.15), -L, 1.7, 0, 0));
      g.add(rod(0.46, 0.46, 0.2, X.black, -L - 0.13, 1.08, 0, 'x'), rod(0.3, 0.3, 0.23, m, -L - 0.13, 1.08, 0, 'x'), B(0.04, 0.42, 1.02, X.black, L + 0.01, 0.9, 0, 0)); for (let i = -2; i <= 2; i++) g.add(B(0.05, 0.4, 0.08, m, L + 0.02, 0.9, i * 0.19, 0));
      twice(g, s => { g.add(rod(0.15, 0.15, 0.08, X.lamp, L + 0.02, 0.96, s * 0.7, 'x'), B(0.06, 0.2, 0.17, X.tail, -L, 0.96, s * (h - 0.17)), B(0.12, 0.2, 0.14, X.black, 0.62, 1.42, s * (h + 0.07)), B(1.2, 0.07, 0.16, X.black, 0, 0.44, s * (h + 0.04)));
        for (const x of S.wheels) { const o = mesh(new T.TorusGeometry(R, 0.05, 6, 18, Math.PI), X.black, x, S.r, s * h); g.add(o); } });
      door(0.72, 0.56, 1.22); door(-0.2, 0.56, 1.95); door(-1.06, 0.9, 1.95);
    }
    if (kind === 'pickup') {
      shell([[L, 1.0, 0.14], [1.3, S.belt, 0.1], [-L, S.belt, 0.03]]);
      walls([[-0.52, 1.06], [1.28, 1.06], [0.78, S.roof, 0.12], [-0.52, S.roof, 0.05]], [[[-0.36, 1.18, 0.04], [1.02, 1.18, 0.05], [0.68, 1.76, 0.07], [-0.36, 1.76, 0.04]]], [[-0.44, 1.12], [1.16, 1.12], [0.74, 1.82], [-0.44, 1.82]]);
      screen([1.24, 1.1], [0.8, 1.86]); g.add(B(0.08, S.roof - 1.1, 2 * h - 0.2, m, -0.47, (S.roof + 1.1) / 2, 0, 0), B(0.02, 0.4, 1.2, X.glassy ||= std('#5c7f96', 0.15), -0.52, 1.62, 0, 0));
      twice(g, s => g.add(B(1.95, 0.42, 0.1, m, -1.51, 1.27, s * (h - 0.06), 0.03), B(1.95, 0.05, 0.13, X.black, -1.51, 1.49, s * (h - 0.06), 0.02))); g.add(B(0.1, 0.42, 2 * h - 0.06, m, -L + 0.06, 1.27, 0, 0.03), B(1.85, 0.03, 1.56, X.black, -1.5, 1.12, 0, 0));
      g.add(B(0.05, 0.2, 1.0, X.black, L + 0.01, 0.76, 0, 0)); lights(0.8); door(1.08, 0.5, 1.1); door(-0.44, 0.5, 1.1);
      twice(g, s => g.add(B(0.14, 0.22, 0.14, m, 0.98, 1.28, s * (h + 0.08)), B(0.14, 0.03, 0.03, X.steel, -0.24, 1.0, s * (h + 0.012), 0)));
    }
    if (kind === 'open') {
      shell([[L + 0.02, 0.78, 0.14], [1.04, 0.97, 0.1], [-0.95, 0.97, 0.03], [-1.4, 1.03, 0.12], [-L + 0.03, 0.92, 0.13]]);
      screen([1.02, 0.98], [0.56, 1.44]); twice(g, s => g.add(lean([1.04, 0.96], [0.56, 1.46], 0.07, 0.07, X.steel).translateZ(s * (h - 0.1)), B(1.95, 0.12, 0.09, m, 0.02, 1.0, s * (h - 0.06), 0.03))); g.add(B(0.07, 0.06, 2 * h - 0.14, X.steel, 0.56, 1.46, 0, 0.02));
      door(0.8, 0.5, 0.96); door(-0.12, 0.5, 0.96); g.add(B(0.05, 0.14, 0.8, X.black, L + 0.02, 0.6, 0, 0)); lights(0.7);
      twice(g, s => g.add(B(0.14, 0.12, 0.15, m, 0.84, 1.12, s * (h + 0.07)), B(0.13, 0.03, 0.03, X.steel, 0.02, 0.88, s * (h + 0.012), 0)));
    }
    if (kind === 'tractor') {
      g.add(plate([[0.1, 0.74, 0.04], [1.86, 0.74, 0.06], [1.9, 1.36, 0.16], [0.1, 1.5, 0.05]], -0.46, 0.46, m, 0.04), B(1.5, 0.42, 1.24, m, -0.62, 1.02, 0, 0.04), B(1.5, 0.3, 0.5, X.black, -0.7, 0.72, 0), B(0.3, 0.16, 1.5, X.black, 1.35, 0.5, 0, 0.03), B(0.3, 0.16, 1.5, X.black, -0.85, 0.8, 0, 0.03));
      g.add(B(0.04, 0.42, 0.66, X.black, 1.9, 1.04, 0, 0)); for (let i = 0; i < 4; i++) g.add(B(0.05, 0.03, 0.62, X.steel, 1.92, 0.9 + i * 0.1, 0, 0));
      twice(g, s => { g.add(rod(0.09, 0.09, 0.06, X.lamp, 1.9, 1.24, s * 0.2, 'x'), B(0.05, 0.14, 0.12, X.tail, -1.38, 1.1, s * 0.5));
        for (const x of [-1.3, 0.14]) g.add(B(0.08, 1.24, 0.08, m, x, 1.82, s * 0.62, 0.02)); const pane = B(1.36, 1.1, 0.02, X.pane, -0.58, 1.82, s * 0.62, 0); pane.castShadow = false; g.add(pane);
        const arc = (q, n) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.94 - 0.8 * i / (n - 1)); return [-0.85 + q * Math.cos(a), 0.82 + q * Math.sin(a)]; }); g.add(plate([...arc(0.98, 12), ...arc(0.89, 12).reverse()], s > 0 ? 0.62 : -1.04, s > 0 ? 1.04 : -0.62, m, 0)); });
      const pane = B(0.02, 1.1, 1.2, X.pane, 0.14, 1.82, 0, 0); pane.castShadow = false; g.add(pane, rod(0.06, 0.07, 0.62, X.black, 1.25, 1.68, 0.26), rod(0.08, 0.08, 0.18, X.steel, 1.25, 1.56, 0.26)); panel(0.12, 0.13, 1.34, 0.6);
      return merge(g);
    }
    if (['garbage', 'mixer', 'tow'].includes(kind)) {
      const c = 1.42, b = S.belt, top = S.roof;
      shell([[L, b, 0.1], [c, b, 0.02], [c - 0.02, b - 0.06, 0.02], [-L + (kind === 'garbage' ? 0.6 : 0), b - 0.06, 0.03], ...(kind === 'garbage' ? [[-L + 0.6, 0.8], [-L, 0.8]] : [])]);
      walls([[c, b - 0.04], [L - 0.02, b - 0.04], [L - 0.14, top, 0.1], [c, top, 0.04]], [rect(c + 0.22, b + 0.1, L - 0.3, top - 0.14, 0.07)], [[c + 0.06, b + 0.03], [L - 0.12, b + 0.03], [L - 0.2, top - 0.08], [c + 0.06, top - 0.08]]);
      screen([L - 0.07, b + 0.03], [L - 0.17, top - 0.04]); g.add(B(0.06, top - b, 2 * h - 0.2, m, c + 0.03, (top + b) / 2, 0, 0), B(0.06, 0.3, 1.1, X.black, L, 0.92, 0, 0)); lights(0.94); door(c + 0.1, 0.7, top - 0.08); door(L - 0.18, 0.95, b);
      twice(g, s => g.add(B(0.1, 0.32, 0.14, X.black, L - 0.02, b + 0.5, s * (h + 0.09))));
      if (kind === 'garbage') {
        g.add(plate([[-2.18, 1.1, 0.03], [1.26, 1.1, 0.03], [1.26, 2.5, 0.16], [-2.18, 2.6, 0.06]], -h, h, m, 0.03), B(0.05, 1.2, 1.6, X.black, -2.2, 1.86, 0, 0));
        twice(g, s => { for (const x of [-1.95, 1.05]) g.add(B(0.1, 1.24, 0.05, m, x, 1.82, s * (h + 0.02), 0.02)); });
        for (const [x, y, z, q, c1] of [[-2.42, 1.2, -0.4, 0.27, X.black], [-2.45, 1.18, 0.12, 0.25, X.leaf], [-2.4, 1.2, 0.55, 0.23, X.black], [-2.36, 1.5, -0.1, 0.22, X.blue]]) g.add(ball(q, c1, x, y, z));
        g.add(mover('hatch', -2.2, 2.56, 0, plate([[0, 0.02], [-0.5, -0.12, 0.1], [-0.86, -0.75, 0.1], [-0.86, -1.42, 0.03], [-0.7, -1.42], [-0.62, -0.75, 0.08], [-0.4, -0.3, 0.06], [0, -0.2]], -h + 0.02, h - 0.02, X.grey, 0.01), ...[1, -1].map(s => plate([[0, 0], [-0.5, -0.14], [-0.84, -0.75], [-0.84, -1.4], [-0.1, -1.4], [0, -0.4]], s * (h - 0.05) - 0.03, s * (h - 0.05) + 0.03, m, 0))));
      } else if (kind === 'mixer') {
        const shape = [[0.01, -1.42], [0.5, -1.38], [0.8, -0.55], [0.8, 0.2], [0.44, 1.3], [0.44, 1.46], [0.34, 1.46], [0.3, 1.2]], at = u => { for (let i = 1; i < 6; i++) if (u <= shape[i][1]) { const [r0, u0] = shape[i - 1], [r1, u1] = shape[i]; return r0 + (r1 - r0) * (u - u0) / (u1 - u0); } return 0.44; };
        const helix = p => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const u = -1.2 + i * 2.4 / 21, a = p + i * 0.42, q = at(u) + 0.01; return new T.Vector3(q * Math.cos(a), u, q * Math.sin(a)); })), 50, 0.05, 5);
        const drum = mover('drum', -0.92, 2.06, 0, mesh(new T.LatheGeometry(shape.map(([r, y]) => new T.Vector2(r, y)), 26), X.drum ||= std('#eef2f6', 0.4, 0, { side: T.DoubleSide })), mesh(helix(0), X.orange), mesh(helix(Math.PI), X.orange)); drum.rotation.z = 70 * Math.PI / 180; g.add(drum);
        twice(g, s => g.add(lean([-2.2, 1.12], [-2.2, 2.3], 0.1, 0.12, X.grey).translateZ(s * 0.5), B(0.14, 0.5, 0.12, X.grey, 0.62, 1.36, s * 0.42, 0.02))); g.add(B(0.14, 0.1, 1.1, X.grey, -2.2, 2.0, 0, 0.02), B(3.6, 0.06, 1.7, X.grey, -0.9, 1.15, 0, 0)); const chute = lean([-2.45, 2.2], [-3.2, 1.35], 0.4, 0.06, X.steel); g.add(chute);
      } else {
        g.add(B(4.2, 0.05, 1.7, X.black, -0.85, 1.17, 0, 0), B(0.1, 0.9, 1.8, m, 1.18, 1.6, 0, 0.03)); twice(g, s => g.add(B(4.2, 0.2, 0.1, m, -0.9, 1.26, s * (h - 0.05), 0.03), B(0.9, 0.42, 0.42, X.steel, 0.55, 1.42, s * 0.66, 0.04)));
        g.add(rod(0.34, 0.4, 0.3, X.black, -0.35, 1.34, 0), mover('crane', -0.35, 1.5, 0, ...[1, -1].map(s => lean([0, 0], [-2.3, 1.0], 0.12, 0.17, X.gold).translateZ(s * 0.2)), lean([-0.1, 0.0], [-1.5, 0.4], 0.12, 0.1, X.steel), B(0.16, 0.16, 0.6, X.black, -2.3, 1.0, 0, 0.03), rod(0.14, 0.14, 0.32, X.black, -2.3, 1.02, 0, 'z'), rod(0.02, 0.02, 0.62, X.black, -2.42, 0.7, 0), B(0.16, 0.14, 0.12, X.red, -2.42, 0.4, 0, 0.03), (() => { const o = mesh(new T.TorusGeometry(0.11, 0.035, 6, 14, Math.PI * 1.4), X.steel, -2.42, 0.23, 0); o.rotation.z = Math.PI * 0.8; return o; })()));
      }
    }
    if (kind === 'dump' || kind === 'tanker') {
      const c = kind === 'dump' ? 1.08 : 1.42, b = S.belt, top = S.roof;      // c: where the cab begins
      shell([[L, b, 0.1], [c, b, 0.02], [c - 0.02, b - 0.06, 0.02], [-L, b - 0.06, 0.03]]);
      walls([[c, b - 0.04], [L - 0.02, b - 0.04], [L - 0.14, top, 0.1], [c, top, 0.04]], [rect(c + 0.22, b + 0.1, L - 0.3, top - 0.14, 0.07)], [[c + 0.06, b + 0.03], [L - 0.12, b + 0.03], [L - 0.2, top - 0.08], [c + 0.06, top - 0.08]]);
      screen([L - 0.07, b + 0.03], [L - 0.17, top - 0.04]); g.add(B(0.06, top - b, 2 * h - 0.2, m, c + 0.03, (top + b) / 2, 0, 0), B(0.06, 0.3, 1.1, X.black, L, 0.92, 0, 0)); lights(0.94); door(c + 0.1, 0.7, top - 0.08); door(L - 0.18, 0.95, b);
      twice(g, s => g.add(B(0.1, 0.32, 0.14, X.black, L - 0.02, b + 0.5, s * (h + 0.09)), rod(0.06, 0.06, 1.25, X.steel, c - 0.1, b + 0.62, s * (h - 0.14))));
      if (kind === 'dump') {
        const bed = group(), all = g; { const g = bed;
        const side = [[-L + 0.1, 1.32], [0.72, 1.32], [0.84, 2.2, 0.04], [-L - 0.06, 2.2, 0.04]]; twice(g, s => { g.add(plate(side, s > 0 ? h - 0.1 : -h, s > 0 ? h : -h + 0.1, m, 0.015), B(3.66, 0.1, 0.16, m, -1.01, 2.2, s * (h - 0.04), 0.03)); for (const x of [-2.5, 0.52]) g.add(B(0.1, 0.8, 0.06, m, x, 1.76, s * (h + 0.02), 0.02)); });
        g.add(B(3.5, 0.08, 2 * h - 0.12, X.grey, -1.0, 1.34, 0, 0), B(0.1, 0.9, 2 * h - 0.1, m, 0.78, 1.76, 0, 0.02), B(0.1, 0.84, 2 * h - 0.1, m, -L + 0.02, 1.74, 0, 0.02), B(3.3, 0.4, 1.6, X.suede, -1.0, 1.66, 0, 0.1));
        for (const [x, z, q] of [[-2.2, 0.25, 0.4], [-1.5, -0.3, 0.48], [-0.8, 0.28, 0.5], [-0.1, -0.2, 0.44], [0.28, 0.4, 0.3], [-1.6, 0.5, 0.3], [-0.6, -0.55, 0.3], [-2.3, -0.5, 0.3]]) { const o = mesh(new T.IcosahedronGeometry(q, 0), x < -1 || z > 0.3 ? X.grey : X.primer, x, 1.96, z); o.rotation.set(x, z * 3, x); g.add(o); }
        }
        bed.position.set(L - 0.15, -1.3, 0); all.add(mover('bed', -L + 0.15, 1.3, 0, bed));      // it tips around its rear edge
      } else {
        const tank = mesh(new T.CylinderGeometry(1, 1, 4.1, 28).rotateZ(Math.PI / 2), m, -1.0, 1.82, 0); tank.scale.set(1, 0.62, 0.92); g.add(tank);
        for (const x of [-3.02, -2.3, 0.3, 1.02]) { const o = mesh(new T.CylinderGeometry(1, 1, 0.1, 28).rotateZ(Math.PI / 2), X.steel, x, 1.82, 0); o.scale.set(1, 0.65, 0.94); g.add(o); }
        twice(g, s => g.add(B(1.95, 0.68, 0.06, X.steel, -1.0, 1.82, s * (h - 0.03), 0.02))); g.add(B(3.3, 0.04, 0.4, X.grey, -1.0, 2.46, 0, 0)); for (const x of [-2, -0.2]) g.add(rod(0.2, 0.22, 0.14, X.grey, x, 2.52, 0));
      }
    }
    bumper();
    return merge(g);
  };
  /* A seat: tall: up to the top of the headrest; leg: its foot, down to the floor. */
  const chair = (m, q = 0.04, tall = 0.7, leg = 0) => { const b = tall - 0.25, o = B(0.13, b + 0.04, 0.46, m, -0.2, 0.12 + b / 2, 0, q), g = group(B(0.42, 0.14, 0.46, m, 0.02, 0.07, 0, q), o, B(0.09, 0.12, 0.26, m, -0.21 - 0.06 * b, tall - 0.06, 0, q)); o.rotation.z = 0.12; if (leg > 0.02) g.add(B(0.3, leg, 0.34, X.black, 0, -leg / 2, 0, 0)); return g; };
  /* Where the seats stand, on the floor: y: the lower edge of the cushion; head: where the headrest is; up: on the upper floor. */
  const seatPlaces = kind => {
    const S = FACTORY_BODY[kind], tall = S.tall || 0.8, low = S.belt + (S.head || 0.44) - tall, floor = S.floor || (S.y0 || 0.32) + 0.12;
    return (S.upper ? [[low, floor], [S.upper + 0.14, S.upper]] : [[low, floor]]).flatMap(([y, f], up) => S.seats.flatMap(x => [-FA_SEAT, FA_SEAT].map(z => ({ x, y, z, up, tall: up ? 0.6 : tall, leg: y - f, head: -0.21 - 0.06 * ((up ? 0.6 : tall) - 0.25) }))));
  };
  /* All seats, or only these. The upper floor of the double-decker comes with its seats, a piece with each group: before that the lower ones can be put in from above. */
  const seats = (kind, id, list = seatPlaces(kind)) => {
    const g = group(), S = FACTORY_BODY[kind];
    for (const q of list) { const c = chair(color('seats', id), S.upper ? 0 : 0.04, q.tall, q.leg); c.position.set(q.x, q.y, q.z); g.add(c); }      // the many seats of the double-decker have plain edges, that keeps it light
    for (const s of [-1, 1]) for (const f of [-1, 1]) if (list.some(q => q.up && q.z * s > 0 && (q.x > 0 ? 1 : -1) === f)) g.add(B(2.85, 0.05, 0.8, X.grey, f * 1.43 - 0.13, S.upper - 0.01, s * 0.405, 0));
    return merge(g);
  };

  /* One wheel around its middle, the outer side to +z. */
  const wheel = (id, r) => {
    const g = group(), rough = id === 'rough', w = rough ? 0.34 : 0.28, hub = { red: X.red, yellow: X.gold, blue: X.blue, green: X.leaf }[id] || X.steel;
    g.add(mesh(new T.CylinderGeometry(1, 1, w / r, rough ? 14 : 28).rotateX(Math.PI / 2), X.tyre));
    g.add(mesh(new T.TorusGeometry(0.8, 0.2, 8, rough ? 14 : 28).translate(0, 0, w / r / 2 - 0.1), X.tyre));
    if (rough) for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, o = mesh(new T.BoxGeometry(0.2, 0.16, w / r + 0.06), X.tyre, Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0); o.rotation.z = a + Math.PI / 2; g.add(o); }
    const face = w / r / 2, disc = (rad, deep, m, z) => mesh(new T.CylinderGeometry(rad, rad, deep, 24).rotateX(Math.PI / 2), m, 0, 0, z);
    if (id === 'star') { g.add(disc(0.62, 0.06, X.black, face - 0.02)); for (let i = 0; i < 5; i++) { const o = mesh(new T.BoxGeometry(0.17, 0.62, 0.1).translate(0, 0.3, 0), X.steel, 0, 0, face + 0.03); o.rotation.z = i * Math.PI * 0.4; g.add(o); } g.add(disc(0.18, 0.14, X.steel, face + 0.04), mesh(new T.TorusGeometry(0.62, 0.06, 6, 24), X.steel, 0, 0, face + 0.02)); }
    else if (id === 'gold') { g.add(disc(0.62, 0.06, X.black, face - 0.02)); for (let i = 0; i < 10; i++) { const o = mesh(new T.BoxGeometry(0.07, 0.6, 0.1).translate(0, 0.3, 0), X.gold, 0, 0, face + 0.03); o.rotation.z = i * Math.PI / 5; g.add(o); } g.add(disc(0.2, 0.14, X.gold, face + 0.04), mesh(new T.TorusGeometry(0.62, 0.07, 6, 24), X.gold, 0, 0, face + 0.02)); }
    else if (id === 'smile') { g.add(disc(0.66, 0.08, X.gold, face)); for (const s of [1, -1]) g.add(disc(0.09, 0.05, X.black, face + 0.04).translateX(s * 0.23).translateY(0.17)); const o = mesh(new T.TorusGeometry(0.36, 0.05, 6, 14, Math.PI * 0.8), X.black, 0, 0.02, face + 0.04); o.rotation.z = Math.PI * 1.1; g.add(o); }
    else if (id === 'white') g.add(mesh(new T.TorusGeometry(0.74, 0.09, 6, 28), X.white, 0, 0, face + 0.05), disc(0.62, 0.06, X.steel, face), disc(0.3, 0.16, X.steel, face + 0.03), disc(0.13, 0.2, X.red, face + 0.04));
    else if (rough) { g.add(disc(0.56, 0.08, X.orange, face), disc(0.2, 0.18, X.black, face + 0.03)); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(mesh(new T.CylinderGeometry(0.06, 0.06, 0.08, 6).rotateX(Math.PI / 2), X.black, 0.37 * Math.cos(a), 0.37 * Math.sin(a), face + 0.05)); } }
    else { g.add(disc(0.62, 0.08, hub, face), disc(0.2, 0.16, id === 'plain' ? X.grey : X.white, face + 0.03)); if (id === 'plain') for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(mesh(new T.CylinderGeometry(0.08, 0.08, 0.05, 10).rotateX(Math.PI / 2), X.black, 0.41 * Math.cos(a), 0.41 * Math.sin(a), face + 0.03)); } }
    merge(g); g.children.forEach(m => m.geometry.scale(r, r, r)); return g;
  };
  /* All four, each on its own turning point: { g, list }. */
  const wheels = (kind, id) => {
    const S = FACTORY_BODY[kind], g = group(), list = [], front = wheel(id, S.r), rear = S.big ? wheel(id, S.big) : front;
    for (const x of S.wheels) for (const s of [1, -1]) { const back = x === S.wheels[0], o = (back ? rear : front).clone(), turn = group(o); if (s < 0) o.rotation.y = Math.PI; turn.position.set(x, back && S.big || S.r, s * (S.half - 0.12)); g.add(turn); list.push(turn); }
    return { g, list };
  };

  /* The picture for the side, about 1 large around its middle, flat, to +z. long: how long a stripe is, in the same measure. */
  const sticker = (id, long = 3) => {
    const g = group(), flat = (pts, m, z, deep = 0.03) => g.add(plate(pts, z, z + deep, m, 0)), round = (r, m, z) => g.add(mesh(new T.CylinderGeometry(r, r, 0.03, 28).rotateX(Math.PI / 2), m, 0, 0, z + 0.015));
    const ring = (n, r, q, turn = 0) => Array.from({ length: 2 * n }, (_, i) => { const a = turn + i * Math.PI / n, k = i % 2 ? q : r; return [k * Math.sin(a), k * Math.cos(a)]; });
    if (id === 'stripe') { g.add(B(long, 0.2, 0.03, X.white, 0, 0, 0.015, 0), B(long, 0.12, 0.03, X.black, 0, 0, 0.03, 0)); return merge(g); }
    if (id === 'checks') { g.add(B(long, 0.44, 0.03, X.white, 0, 0, 0.015, 0)); const n = Math.round(long / 0.2), w = long / n; for (let i = 0; i < n; i++) g.add(B(w, 0.2, 0.03, X.black, -long / 2 + (i + 0.5) * w, i % 2 ? 0.1 : -0.1, 0.03, 0)); return merge(g); }
    const [rim, back] = { star: [X.blue, X.white], bolt: [X.black, X.gold], moon: [X.white, X.blue], crown: [X.gold, X.red], seven: [X.black, X.white], note: [X.white, X.orange], paw: [X.suede, X.cream] }[id] || [X.white, X.cream];
    round(0.52, rim, 0); round(0.47, back, 0.012);
    const dot = (rad, m, x, y, k = 1) => { const o = mesh(new T.CylinderGeometry(rad, rad, 0.03, 18).rotateX(Math.PI / 2), m, x, y, 0.045); o.scale.y = k; g.add(o); };
    if (id === 'heart') flat(Array.from({ length: 28 }, (_, i) => { const a = i * Math.PI / 14; return [0.0225 * 16 * Math.sin(a) ** 3, 0.0225 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + 0.04]; }), X.red, 0.03);
    if (id === 'paw') { dot(0.19, X.suede, 0, -0.13, 0.85); for (const [x, y] of [[-0.28, 0.05], [-0.1, 0.22], [0.1, 0.22], [0.28, 0.05]]) dot(0.085, X.suede, x, y, 1.25); }
    if (id === 'moon') { const arc = (cx, q, a, b) => Array.from({ length: 13 }, (_, i) => { const t = a + (b - a) * i / 12; return [cx + q * Math.cos(t), q * Math.sin(t)]; }), a = 0.9, x = 0.34 * Math.cos(a), y = 0.34 * Math.sin(a), q = Math.hypot(x - 0.16, y), t = Math.atan2(y, x - 0.16); flat([...arc(-0.02, 0.36, a, 2 * Math.PI - a), ...arc(0.14, q, 2 * Math.PI - t, t).slice(1, -1)], X.gold, 0.03); dot(0.05, X.white, 0.22, 0.1); dot(0.035, X.white, 0.12, -0.12); }
    if (id === 'crown') { flat([[-0.29, -0.24], [0.29, -0.24], [0.34, 0.2], [0.15, 0.0], [0, 0.31], [-0.15, 0.0], [-0.34, 0.2]], X.gold, 0.03); for (const x of [-0.16, 0, 0.16]) g.add(mesh(new T.CylinderGeometry(0.04, 0.04, 0.03, 12).rotateX(Math.PI / 2), X.blue, x, -0.14, 0.07)); }
    if (id === 'note') { dot(0.11, X.black, -0.19, -0.2, 0.8); dot(0.11, X.black, 0.15, -0.14, 0.8); flat([[-0.14, -0.2], [-0.08, -0.2], [-0.08, 0.14], [0.2, 0.2], [0.2, -0.14], [0.26, -0.14], [0.26, 0.34], [-0.14, 0.26]], X.black, 0.03); }
    if (id === 'seven') flat([[-0.23, 0.33], [0.24, 0.33], [0.24, 0.2], [0.0, -0.34], [-0.16, -0.34], [0.07, 0.19], [-0.23, 0.19]], X.black, 0.03);
    if (id === 'star') flat(ring(5, 0.42, 0.18), X.gold, 0.03);
    if (id === 'cross') { const a = 0.13, b = 0.36; flat([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]], X.blue, 0.03); }
    if (id === 'bolt') flat([[0.1, 0.42], [-0.26, -0.05], [-0.03, -0.05], [-0.12, -0.42], [0.27, 0.1], [0.04, 0.1]], X.black, 0.03);
    if (id === 'flame') { flat([[0, -0.38, 0.1], [0.27, -0.24, 0.12], [0.28, 0.06, 0.1], [0.15, 0.0, 0.03], [0.07, 0.41], [-0.1, 0.12, 0.05], [-0.18, 0.2, 0.02], [-0.3, -0.12, 0.12], [-0.22, -0.32, 0.12]], X.red, 0.03); flat([[0, -0.32, 0.08], [0.15, -0.2, 0.08], [0.04, 0.12, 0.02], [-0.06, -0.04, 0.04], [-0.15, -0.18, 0.08]], X.gold, 0.045); }
    if (id === 'flower') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(mesh(new T.CylinderGeometry(0.15, 0.15, 0.03, 16).rotateX(Math.PI / 2), X.pink, 0.23 * Math.sin(a), 0.23 * Math.cos(a), 0.045)); } g.add(mesh(new T.CylinderGeometry(0.13, 0.13, 0.03, 18).rotateX(Math.PI / 2), X.gold, 0, 0, 0.065)); }
    return merge(g);
  };
  /* On both sides of the vehicle. */
  const side = (kind, id) => { const S = FACTORY_BODY[kind], [x, y, size, long] = S.side, k = ['stripe', 'checks'].includes(id) ? Math.min(size, 0.62) : size, g = group(); twice(g, s => { const o = sticker(id, long / k); o.scale.setScalar(k); o.position.set(x, y, s * ((S.face || S.half) + 0.008)); if (s < 0) o.rotation.y = Math.PI; g.add(o); }); return g; };

  /* What stands on the roof, around its foot. */
  const thing = (id, long = 1.4) => {
    const g = group(), bar = (l, m, x, y, z, a) => { const o = rod(0.03, 0.03, l, m, x, y, z, a); return o; };
    if (id === 'lights') g.add(B(0.3, 0.07, 1.2, X.black, 0, 0.035, 0), B(0.24, 0.16, 0.5, X.flashR, 0, 0.15, 0.31, 0.06), B(0.24, 0.16, 0.5, X.flashB, 0, 0.15, -0.31, 0.06), B(0.24, 0.14, 0.1, X.white, 0, 0.14, 0));
    if (id === 'beacon') g.add(rod(0.2, 0.22, 0.08, X.black, 0, 0.04, 0), rod(0.15, 0.17, 0.2, X.flashO, 0, 0.18, 0), ball(0.15, X.flashO, 0, 0.28, 0));
    if (id === 'ladder') { const base = g, x0 = -long / 2 + 0.2; { const g = group(); const n = Math.round(long / 0.3); twice(g, s => g.add(B(long, 0.09, 0.06, X.steel, 0, 0.24, s * 0.27, 0), B(0.08, 0.2, 0.5, X.black, s * long * 0.36, 0.1, 0, 0))); for (let i = 0; i < n; i++) g.add(bar(0.5, X.steel, -long / 2 + (i + 0.5) * long / n, 0.24, 0, 'z')); g.position.set(-x0, -0.2, 0); base.add(mover('ladder', x0, 0.2, 0, g)); } base.rotation.z = 0.03; return merge(group(base)); }
    if (id === 'rack') { const l = Math.min(long, 2.2); twice(g, s => g.add(bar(l, X.black, 0, 0.13, s * 0.5, 'x'), bar(1.0, X.black, s * l / 2, 0.13, 0, 'z'), rod(0.025, 0.025, 0.13, X.black, l / 2 - 0.05, 0.065, s * 0.5), rod(0.025, 0.025, 0.13, X.black, -l / 2 + 0.05, 0.065, s * 0.5))); g.add(B(l * 0.42, 0.3, 0.62, X.suede, -l * 0.22, 0.22, 0.08, 0.05), B(0.05, 0.31, 0.64, X.gold, -l * 0.3, 0.22, 0.08, 0), B(l * 0.36, 0.24, 0.5, X.leaf, l * 0.24, 0.19, -0.12, 0.05), B(l * 0.28, 0.2, 0.42, X.red, l * 0.2, 0.41, -0.05, 0.05)); }
    if (id === 'sign') g.add(B(0.3, 0.06, 0.8, X.black, 0, 0.03, 0), B(0.22, 0.28, 0.78, X.gold, 0, 0.19, 0, 0.05), ...[0, 1, 2, 3, 4, 5].flatMap(i => [1, -1].map(s => B(0.012, 0.07, 0.065, X.black, s * 0.116, i % 2 ? 0.2 : 0.13, -0.2 + i * 0.08, 0))), ...[1, -1].map(s => B(0.13, 0.13, 0.012, X.black, 0, 0.19, s * 0.396, 0)));
    if (id === 'cone') { const c = mesh(new T.ConeGeometry(0.26, 0.62, 18).rotateX(Math.PI), X.tan, 0, 0.4, 0); g.add(rod(0.2, 0.24, 0.1, X.white, 0, 0.05, 0), c, mesh(new T.TorusGeometry(0.25, 0.04, 6, 20).rotateX(Math.PI / 2), X.tan, 0, 0.7, 0), ball(0.29, X.pink, 0, 0.84, 0), ball(0.22, X.cream, 0, 1.12, 0), ball(0.08, X.red, 0, 1.36, 0)); }
    if (id === 'duck') { const b = ball(0.32, X.gold, 0, 0.28, 0); b.scale.set(1.25, 0.85, 1); const tail = mesh(new T.ConeGeometry(0.12, 0.26, 10), X.gold, -0.4, 0.4, 0); tail.rotation.z = 0.9; g.add(b, ball(0.22, X.gold, 0.24, 0.65, 0), B(0.2, 0.06, 0.18, X.orange, 0.47, 0.62, 0, 0.02), tail); twice(g, s => g.add(ball(0.035, X.black, 0.38, 0.72, s * 0.13))); }
    if (id === 'surf') { const l = Math.min(Math.max(long, 1.7), 2.5), o = plate(Array.from({ length: 28 }, (_, i) => { const a = i * Math.PI / 14; return [l / 2 * Math.cos(a), 0.31 * Math.sin(a) * (1 - 0.18 * Math.cos(a))]; }), -0.03, 0.03, X.gold, 0.02); o.rotation.x = -Math.PI / 2; o.position.y = 0.21; for (const x of [-0.36, 0.36]) g.add(B(0.07, 0.17, 0.84, X.black, x, 0.085, 0, 0.02)); g.add(o, B(l * 0.92, 0.015, 0.07, X.red, 0, 0.262, 0, 0), B(l * 0.7, 0.015, 0.05, X.blue, 0, 0.262, 0.12, 0), B(l * 0.7, 0.015, 0.05, X.blue, 0, 0.262, -0.12, 0)); }
    if (id === 'gift') { g.add(B(0.72, 0.6, 0.72, X.red, 0, 0.3, 0, 0.03), B(0.15, 0.58, 0.8, X.gold, 0, 0.29, 0, 0), B(0.8, 0.58, 0.15, X.gold, 0, 0.29, 0, 0), ball(0.24, X.gold, 0, 0.42, 0)); const lid = [B(0.78, 0.13, 0.78, X.red, 0, 0.62, 0, 0.03), B(0.15, 0.14, 0.81, X.gold, 0, 0.63, 0, 0), B(0.81, 0.14, 0.15, X.gold, 0, 0.63, 0, 0)]; for (const s of [1, -1]) { const o = mesh(new T.TorusGeometry(0.13, 0.045, 6, 16), X.gold, s * 0.14, 0.8, 0); o.scale.y = 0.75; o.rotation.z = s * 0.5; lid.push(o); } g.add(mover('gift', 0, 0, 0, ...lid, ball(0.07, X.gold, 0, 0.74, 0))); }
    if (id === 'pizza') { g.add(B(0.3, 0.12, 0.4, X.black, 0, 0.06, 0), rod(0.5, 0.5, 0.09, X.gold, 0, 0.6, 0, 'z'), mesh(new T.TorusGeometry(0.5, 0.075, 8, 28), X.tan, 0, 0.6, 0)); twice(g, s => { for (const [x, y] of [[-0.2, 0.18], [0.16, 0.24], [0.27, -0.08], [0.02, -0.03], [-0.27, -0.12], [0.06, -0.3]]) g.add(rod(0.085, 0.085, 0.03, X.red, x, 0.6 + y, s * 0.05, 'z')); for (const [x, y] of [[-0.03, 0.33], [-0.1, -0.2], [0.24, 0.1], [-0.35, 0.04]]) g.add(rod(0.035, 0.035, 0.03, X.leaf, x, 0.6 + y, s * 0.05, 'z')); }); }
    if (id === 'hotdog') { const pill = (q, l, m, y, z) => { const o = mesh(new T.CapsuleGeometry(q, l, 5, 14).rotateZ(Math.PI / 2), m, 0, y, z); g.add(o); }; g.add(B(0.7, 0.1, 0.5, X.black, 0, 0.05, 0)); pill(0.19, 0.95, X.tan, 0.28, 0.17); pill(0.19, 0.95, X.tan, 0.28, -0.17); pill(0.15, 1.2, X.red, 0.42, 0); for (let i = 0; i < 8; i++) { const o = B(0.2, 0.04, 0.05, X.gold, -0.56 + i * 0.16, 0.575, 0, 0.01); o.rotation.y = i % 2 ? 0.8 : -0.8; g.add(o); } }
    if (id === 'propeller') { g.add(rod(0.24, 0.3, 0.12, X.blue, 0, 0.06, 0), rod(0.05, 0.05, 0.5, X.steel, 0, 0.35, 0), ball(0.1, X.red, 0, 0.64, 0)); const wings = []; [X.red, X.gold, X.leaf].forEach((m, i) => { const o = B(0.6, 0.04, 0.2, m, 0.36, 0, 0, 0.02), a = group(o); o.rotation.x = 0.35; a.position.y = 0.6; a.rotation.y = i * Math.PI * 2 / 3 + 0.3; wings.push(a); }); g.add(mover('propeller', 0, 0, 0, ...wings)); }
    if (id === 'rocket') { const o = group(rod(0.19, 0.21, 0.7, X.white, 0, 0, 0), mesh(new T.ConeGeometry(0.19, 0.38, 18), X.red, 0, 0.54, 0), rod(0.13, 0.17, 0.12, X.black, 0, -0.4, 0), rod(0.09, 0.09, 0.42, X.blue, 0, 0.12, 0, 'z')); for (let i = 0; i < 4; i++) { const a = group(B(0.2, 0.3, 0.04, X.red, 0.26, -0.24, 0, 0.01)); a.rotation.y = i * Math.PI / 2 + Math.PI / 4; o.add(a); } o.position.set(0, 0.6, 0); o.rotation.z = -0.6; g.add(B(0.5, 0.1, 0.5, X.black, 0, 0.05, 0), rod(0.05, 0.05, 0.4, X.grey, -0.04, 0.26, 0), mover('rocket', 0, 0, 0, o)); }
    if (id === 'dish') { const o = group(mesh(new T.SphereGeometry(0.62, 22, 8, 0, Math.PI * 2, 0, 0.85).rotateX(Math.PI), X.dish ||= std('#9fb4cc', 0.4, 0, { side: T.DoubleSide }), 0, 0.62, 0), rod(0.02, 0.02, 0.5, X.grey, 0, 0.25, 0), ball(0.07, X.red, 0, 0.5, 0)); o.position.set(0, 0.42, 0); o.rotation.set(0.75, 0, -0.35); g.add(rod(0.2, 0.26, 0.1, X.black, 0, 0.05, 0), rod(0.06, 0.06, 0.4, X.grey, 0, 0.25, 0), mover('dish', 0, 0, 0, o)); }
    if (id === 'dino') { const b = ball(0.3, X.leaf, 0, 0.42, 0); b.scale.set(1.35, 0.9, 0.85); const neck = rod(0.1, 0.16, 0.5, X.leaf, 0.42, 0.72, 0), head = ball(0.16, X.leaf, 0.6, 1.0, 0), tail = mesh(new T.ConeGeometry(0.17, 0.62, 12), X.leaf, -0.56, 0.42, 0); neck.rotation.z = -0.4; head.scale.set(1.3, 0.9, 0.9); tail.rotation.z = 1.35; g.add(b, neck, head, tail); twice(g, s => { g.add(ball(0.035, X.black, 0.68, 1.06, s * 0.12)); for (const x of [-0.2, 0.2]) g.add(rod(0.085, 0.1, 0.26, X.leaf, x, 0.13, s * 0.14)); }); [[-0.42, 0.62], [-0.2, 0.72], [0.03, 0.76], [0.24, 0.8], [0.38, 0.98]].forEach(([x, y]) => g.add(mesh(new T.ConeGeometry(0.08, 0.17, 8), X.orange, x, y, 0))); }
    if (['duck', 'dino', 'cone', 'pizza', 'hotdog', 'surf'].includes(id)) return group(mover(id, 0, 0, 0, g));      // these move as a whole
    return merge(g);
  };
  /* The roof in the paint of the vehicle, with what stands on it. */
  const top = (kind, id, m) => {
    const S = FACTORY_BODY[kind], g = group(), h = S.half - 0.02, y = S.roof, low = id === 'lights' || id === 'sign' || id === 'beacon', [x, base] = low ? S.bar : S.deck;
    const roof = { car: [[-1.05, 1.6, 0.04], [0.47, 1.6, 0.04], [0.36, 1.71, 0.08], [-0.94, 1.71, 0.08]], van: [[-2.3, 2.08, 0.04], [1.04, 2.08, 0.04], [0.9, 2.2, 0.08], [-2.26, 2.2, 0.08]], fire: [[1.18, 2.1, 0.04], [2.9, 2.1, 0.04], [2.78, 2.23, 0.08], [1.22, 2.23, 0.08]], bus: [[-3.3, 2.28, 0.04], [3.18, 2.28, 0.04], [3.04, 2.41, 0.08], [-3.22, 2.41, 0.08]],
      sport: [[-0.78, 1.36, 0.03], [0.24, 1.36, 0.03], [0.14, 1.46, 0.07], [-0.66, 1.46, 0.07]], jeep: [[-2.02, 2.0, 0.03], [0.66, 2.0, 0.03], [0.62, 2.13, 0.05], [-1.98, 2.13, 0.05]], pickup: [[-0.56, 1.86, 0.03], [0.84, 1.86, 0.03], [0.7, 1.98, 0.08], [-0.5, 1.98, 0.08]],
      double: [[-3.2, 2.98, 0.04], [3.04, 2.98, 0.04], [2.9, 3.11, 0.08], [-3.12, 3.11, 0.08]], dump: [[1.06, 2.28, 0.03], [2.7, 2.28, 0.03], [2.6, 2.4, 0.08], [1.1, 2.4, 0.08]], tractor: [[-1.46, 2.42, 0.03], [0.34, 2.42, 0.03], [0.26, 2.55, 0.06], [-1.38, 2.55, 0.06]] }[kind] || [[1.4, 2.18, 0.03], [3.0, 2.18, 0.03], [2.9, 2.3, 0.08], [1.44, 2.3, 0.08]], z = S.lid || h;
    if (kind === 'open') [[-1.0, 1.12, 0.1], [-1.16, 1.14, 0.11], [-1.3, 1.11, 0.1]].forEach(([x, y, q], i) => g.add(rod(q, q, 1.5, i === 1 ? X.black : m, x, y, 0, 'z')));      // the open car: its soft roof lies folded behind the seats
    else g.add(plate(roof, -z, z, m, 0.03));
    if (kind === 'fire') twice(g, s => { g.add(rod(0.025, 0.025, 3.9, X.steel, -0.95, 2.08, s * 0.86, 'x')); for (let i = 0; i < 5; i++) g.add(rod(0.02, 0.02, 0.2, X.steel, -2.8 + i * 0.93, 1.98, s * 0.86)); });
    if (kind === 'bus') g.add(B(0.7, 0.05, 0.7, X.grey, -2.5, 2.42, 0, 0.02));
    if (id !== 'plain') { const o = thing(id, S.deck[2]); o.position.set(x, base, 0); if (['car', 'sport'].includes(kind) && id === 'lights') o.scale.setScalar(0.92); g.add(o); }
    return merge(g);
  };
  /* The whole vehicle: { g, wheels }. What is not chosen yet is left out. whole: as few meshes as possible, for one that only stands there. */
  const vehicle = (v, whole = false) => {
    const m = v.paint ? color('paint', v.paint) : X.primer, g = group(); let list = [];
    if (v.body) { g.add(body(v.body, m)); if (v.seats) g.add(seats(v.body, v.seats)); if (v.wheels) { const w = wheels(v.body, v.wheels); g.add(w.g); list = w.list; } if (v.side) g.add(side(v.body, v.side)); if (v.top) g.add(top(v.body, v.top, m)); }
    if (whole) { merge(g); list = []; }
    return { g, wheels: list };
  };
  return { ...K, merge, X, color, plate, body, seats, seatPlaces, wheel, wheels, sticker, side, thing, top, vehicle, chair };
}
