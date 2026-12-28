/* The train game. A toy railway on boards: some pieces of the track are missing, the child puts them
   in, the train drives to the station, and the next board docks to the edge: one long journey.
   A board is made by chance from a seed: first a whole track, then pieces are taken out of it, so there
   is always a way. Cells: c = 0..8 to the right, r = 0..5 towards the viewer. Sides: 0 right, 1 near, 2 left, 3 far. */

const TRAIN_LEVELS = [
  { gaps: [2, 3], length: [4, 8] },        // not offered any more: only the board behind the train is made this way
  { name: 'Some tracks', gaps: [4, 6], length: [5, 10], blind: [1, 2] },     // blind: how many blind valleys, and their longest way
  { name: 'Whole track', gaps: [99, 99], length: [6, 12], extra: 1, blind: [3, 3] },     // and there are pieces too many
  { name: 'Free play', free: true },
];
const RW = 9, RH = 6, RC = 1.7;                // cells of a board, and the size of a cell
const SIDE_C = [1, 0, -1, 0], SIDE_R = [0, 1, 0, -1];
const HILL = 0.42;                              // how high a step of the hills is
const BIGGER = { rock: 1.35, cactus: 1.3, bush: 1.3, snowman: 1.3, hay: 1.2, flowers: 1.05, cow: 1.2, pond: 1.05 };      // small things stand larger on the boards
const TRAIN_STOP = 3;                            // after so many boards the game asks: more, or stop?
const MAX_WAGONS = 5;
/* The trains to put together. first: from the engine to the first wagon, gap: from wagon to wagon. The ids are saved. Each word has its recording. */
const TRAINS = {
  steam: { name: 'Steam engine', first: 1.4, gap: 1.32, cars: { coach: 'Passenger car', logs: 'Log car', coal: 'Coal wagon', sheep: 'Sheep car', apples: 'Apple car' } },
  diesel: { name: 'Diesel engine', first: 1.5, gap: 1.36, cars: { coach: 'Passenger car', tank: 'Tank car', container: 'Container car', grain: 'Grain wagon', hopper: 'Coal wagon', boxcar: 'Boxcar' } },
};
const PIECE_NAME = { s: 'Track', c: 'Curve', b: 'Bridge', w: 'Switch' };
/* The places of the journey, in this order, again and again. things: what stands there, with its weight.
   flat: the light floor of the valley, where track can lie; hill: the top and the side of the high ground, where it cannot. */
const PLACES = [
  { id: 'meadow', ground: ['#79cb58', '#6fc24f'], flat: ['#b4e58f', '#a6dc80'], hill: ['#55a83c', '#a8764a'], things: { tree: 6, pine: 2, bush: 3, flowers: 4, house: 2, pond: 1, cow: 1 } },
  { id: 'city', ground: ['#a9c98a', '#9fc17f'], flat: ['#e9e4d3', '#dfd9c5'], hill: ['#7fae5f', '#9b958a'], things: { tower: 8, house: 3, tree: 3, bush: 2, flowers: 1 }, road: 1 },
  { id: 'mountains', ground: ['#8fbf6a', '#84b560'], flat: ['#c2dc9c', '#b5d18e'], hill: ['#6b9a4b', '#8d939b'], things: { mountain: 6, pine: 6, rock: 4, house: 1, bush: 1 } },
  { id: 'winter', ground: ['#f3f8fc', '#e6eff6'], flat: ['#c3d5e3', '#b6cbdb'], hill: ['#ffffff', '#7d98ae'], things: { snowpine: 7, snowman: 2, snowhouse: 2, rock: 1, mountain: 2 }, ice: true },
  { id: 'farm', ground: ['#9fcf55', '#d9c25c'], flat: ['#ecdf96', '#e3d485'], hill: ['#79b53c', '#a8764a'], things: { barn: 2, hay: 4, cow: 4, tree: 3, windmill: 1, flowers: 2, pond: 1 } },
  { id: 'desert', ground: ['#f0cf8b', '#eac57c'], flat: ['#f8e3b0', '#f2d99f'], hill: ['#dd9a56', '#b9623a'], things: { cactus: 7, rock: 4, redrock: 4, bush: 1, palm: 2 } },
];

function trainRandom(seed) {
  let s = (seed * 48271 + 11) % 2147483647 || 1;
  for (let i = 0; i < 4; i++) s = s * 16807 % 2147483647;
  const f = () => (s = s * 16807 % 2147483647) / 2147483647;
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = list => list[Math.floor(f() * list.length)];
  return f;
}
const cellKey = (c, r) => c + ',' + r;
/* The piece that joins two sides. */
function pieceFor(a, b) {
  if ((a + 2) % 4 === b) return { type: 's', rot: a % 2 };
  return { type: 'c', rot: (a + 1) % 4 === b ? a : b };
}
const pieceSides = p => p.type === 'c' ? [p.rot, (p.rot + 1) % 4] : p.type === 'b' ? [0, 2] : [p.rot % 2, p.rot % 2 + 2];
/* How a piece lies down by itself (the owner's wish). near(d): what is at that side: 2 a track that points here, 1 free ground, 0 nothing one can drive to.
   As many tracks as possible are joined, the one where the train comes from (`train`) first, and the rest leads to free ground. A curve that can go both ways turns right, always the same.
   A switch turns its stem to the track. keep: the piece lay on the map before and stays as it is if that is as good. */
const fitTurn = (type, rot, near, { train = -1, keep = false } = {}) => {
  const side = [0, 1, 2, 3].map(near);
  if (type === 'b' || !side.includes(2)) return rot;
  const score = q => (type === 'w' ? [(q + 2) % 4] : pieceSides({ type, rot: q })).reduce((n, d) => n + (side[d] === 2 ? (d === train ? 13 : 10) : side[d]), 0);
  const all = type === 's' ? [0, 1] : [0, 1, 2, 3], top = Math.max(...all.map(score)), good = all.filter(q => score(q) === top), now = type === 's' ? rot % 2 : rot;
  if (good.includes(now) && (keep || type !== 'c')) return rot;
  const right = q => side[(q + 1) % 4] === 2 && (train < 0 || (q + 1) % 4 === train || side[train] !== 2);
  return good.find(right) ?? good[0];
};
/* A curve beside a track turns only between the ways that join it: mostly just left and right (the owner's wish). */
const nextTurn = (p, way, near) => {
  if (p.type === 'c') for (let n = 1; n < 4; n++) { const q = (p.rot + n * way + 4) % 4; if (pieceSides({ type: 'c', rot: q }).some(d => near(d) === 2)) return q; }
  return (p.rot + way + 4) % 4;
};
/* By how many quarters it turns, the short way. */
const turnBy = (from, to, way) => { const n = ((to - from) * way + 8) % 4; return n === 3 ? -way : n * way; };
const samePiece = (p, q) => !!p && p.type === q.type && (p.type === 'b' || (p.type === 's' ? p.rot % 2 === q.rot % 2 : p.rot === q.rot));

/* The help button waves when nothing has happened for a while. */
const wave = b => { b.classList.remove('wave'); b.offsetWidth; b.classList.add('wave'); };

/* A plan of a board. rIn, rOut: the rows where the track comes in and goes out. */
function planBoard({ seed, level, rIn, n, rOut = null }) {
  const L = TRAIN_LEVELS[level], rnd = trainRandom(seed), place = PLACES[n % PLACES.length], plan = { seed, level, rIn, n, place, cells: new Map(), gaps: [], things: [], river: -1, road: -1 };
  const want = [];
  {
    const cols = [2, 3, 4, 5], take = () => cols.splice(Math.floor(rnd() * cols.length), 1)[0];
    if (place.road || rnd() < 0.4 || n % 6 === 4) plan.road = take();
    if (n > 0 && rnd() < 0.6 && !(place.id === 'desert' && rnd() < 0.5)) plan.river = take();
    const special = c => c === plan.river || c === plan.road;
    for (let tries = 0; ; tries++) {
      const out = rOut ?? rnd.int(1, RH - 1), [min, max] = tries < 300 ? L.length : [4, 24];
      const way = [{ c: 0, r: rIn, a: 2, b: 0 }, { c: 1, r: rIn, a: 2, b: 0 }], seen = new Set();
      let c = 2, r = rIn, from = 2, ok = false, bends = 0;
      for (;;) {
        if (c === 6) { ok = from === 2 && r === out; break; }
        if (c < 2 || r < 0 || r >= RH || seen.has(cellKey(c, r)) || (special(c) && (from !== 2 || way.some(w => w.c === c)))) break;
        seen.add(cellKey(c, r));
        const turn = special(c) ? 0 : rnd.pick(c === 5 && r === out ? [0] : [0, 0, 1, 1, 3, 3, ...(level === 2 ? [2] : [])]);
        if (turn === from) break;
        if (pieceFor(from, turn).type === 'c') bends++;
        way.push({ c, r, a: from, b: turn });
        c += SIDE_C[turn]; r += SIDE_R[turn]; from = (turn + 2) % 4;
      }
      const len = way.length - 2;
      if (!ok || len < min || len > max || bends < 2) continue;
      for (let x = 6; x < RW; x++) way.push({ c: x, r: out, a: 2, b: 0 });
      want.push(...way); plan.rOut = out; break;
    }
    plan.station = { c: 6, r: plan.rOut - 1 };
  }
  plan.way = want.map(w => ({ ...w, ...(w.c === plan.river ? { type: 'b', rot: 0 } : pieceFor(w.a, w.b)) }));
  for (const w of plan.way) plan.cells.set(cellKey(w.c, w.r), w);

  plan.stock = { s: 0, c: 0, b: 0 };
  {
    const open = plan.way.filter(w => w.c >= 2 && w.c <= 5 && w.c !== plan.road), many = Math.min(open.length, rnd.int(...L.gaps));
    let at = rnd.int(0, open.length - many);
    for (let t = 0; t < 12 && !open.slice(at, at + many).some(w => w.type === 'c'); t++) at = rnd.int(0, open.length - many);
    plan.gaps = open.slice(at, at + many);
    for (const w of plan.gaps) plan.stock[w.type]++;
    if (L.extra) { plan.stock.s += L.extra; plan.stock.c += L.extra; }
  }

  /* The land (the owner's wish: it must be plain to see where track can lie). The track runs through a flat valley, everything
     else is high ground with a cliff, and all things stand up there. Some valleys lead nowhere. A new chance is used from here on:
     so the track of a board that was begun before there were hills is still the same. */
  const some = trainRandom(plan.seed + 77), special = c => c === plan.river || c === plan.road;
  const flat = plan.flat = new Set([...plan.cells.keys(), ...[0, 1].map(k => cellKey(plan.station.c + k, plan.station.r))]), isLow = (c, r) => flat.has(cellKey(c, r)) || special(c);
  for (let n = L.blind?.[0] || 0, tries = 0; n > 0 && tries < 60; tries++) {
    const from = some.pick(plan.way.filter(w => w.c >= 2 && w.c <= 5 && !special(w.c)));
    let { c, r } = from, long = some.int(1, L.blind[1]), dug = 0;
    while (dug < long) {      // on, but never beside another valley: it stays a blind one
      const ways = [0, 1, 2, 3].map(d => [c + SIDE_C[d], r + SIDE_R[d]]).filter(([a, b]) => a >= 2 && a <= 5 && b >= 0 && b < RH && !isLow(a, b) && [0, 1, 2, 3].filter(d => flat.has(cellKey(a + SIDE_C[d], b + SIDE_R[d]))).length === 1);
      if (!ways.length) break;
      [c, r] = some.pick(ways); flat.add(cellKey(c, r)); dug++;
    }
    if (dug) n--;
  }
  plan.high = new Map();
  for (let c = 0; c < RW; c++) for (let r = 0; r < RH; r++) if (!isLow(c, r)) plan.high.set(cellKey(c, r), 1);
  for (const key of plan.high.keys()) {      // a second step in the middle of wide high ground
    const [c, r] = key.split(',').map(Number);
    if ([-1, 0, 1].every(a => [-1, 0, 1].every(b => c + a < 0 || c + a >= RW || r + b < 0 || r + b >= RH || plan.high.has(cellKey(c + a, r + b)))) && some() < 0.75) plan.high.set(key, 2);
  }

  // what stands up there; nothing tall right in front of a valley
  const tall = new Set(['tower', 'mountain', 'windmill', 'barn', 'redrock']), low = ['flowers', 'bush', 'rock', 'pond', 'hay', 'cow', 'cactus', 'snowman'].filter(k => place.things[k]);
  const bag = Object.entries(place.things).flatMap(([k, w]) => Array(w).fill(k));
  for (const key of plan.high.keys()) {
    const [c, r] = key.split(',').map(Number);
    if (some() > (place.road ? 0.95 : 0.85)) continue;
    let kind = some.pick(bag);
    if (tall.has(kind) ? flat.has(cellKey(c, r - 1)) || flat.has(cellKey(c, r - 2)) : flat.has(cellKey(c, r - 1)) && !low.includes(kind)) kind = some.pick(low);
    plan.things.push({ c, r, kind, seed: some.int(1, 1e6) });
  }
  plan.blocked = new Set(plan.high.keys());
  for (const c of [plan.station.c, plan.station.c + 1]) plan.blocked.add(cellKey(c, plan.station.r));
  return plan;
}

/* Help: things of the finished picture, half transparent, so they do not look as if they were already there. K keeps the materials. */
function seeThrough(K, o) {
  K.ghosts ||= new Map();
  o.traverse(m => {
    if (!m.isMesh) return;
    if (!K.ghosts.has(m.material)) { const g = m.material.clone(); g.transparent = true; g.opacity = 0.52; K.ghosts.set(m.material, g); }
    m.material = K.ghosts.get(m.material); m.castShadow = false;
  });
  return o;
}

/* ---------- the models ---------- */

function trainModels(T, kit) {
  const { box, slab, mesh, group, std, merge } = kit;
  const M = {
    earth: std('#b98a5a', 1), water: std('#4db8f0', 0.12), ice: std('#7cc6e8', 0.1), bank: std('#e8d39a', 1), rail: std('#aeb8c4', 0.3, 0.8), wood: std('#9a6238', 0.8), red: std('#e53935', 0.35), dark: std('#2f3340', 0.5), yellow: std('#ffc928', 0.4), blue: std('#2f7de0', 0.4),
    white: std('#fff', 0.5), leaf: std('#3f9f4a', 0.85), leaf2: std('#5fb84a', 0.85), pine: std('#2f8a57', 0.85), rock: std('#9aa0a8', 0.95), redrock: std('#c9713f', 0.95), redrock2: std('#dd8a52', 0.95), snow: std('#fff', 0.8), roof: std('#d94f3d', 0.7), wall: std('#ffe3a6', 0.8), glass: std('#a5dcfa', 0.1), stone: std('#c9cdd4', 0.9),
    green: std('#35a853', 0.5), purple: std('#8e6fd1', 0.5), orange: std('#ff8c2e', 0.5), pink: std('#ff7eb6', 0.7), skin: std('#f4c79a', 0.7), brown: std('#7a4a2b', 0.8), asphalt: std('#5d6470', 0.95), line: std('#fff', 0.8), cream: std('#fff1d6', 0.85), teal: std('#4fb3a5', 0.8), brick: std('#c9694f', 0.9), hay: std('#e8c25a', 0.95), coal: std('#30323a', 0.9), smoke: std('#fff', 1, 0, { transparent: true, opacity: 0.85 }), soot: std('#26262a', 1, 0, { transparent: true, opacity: 0.72 }),
    alarm: std('#7a1512', 0.4, 0, { emissive: '#ff2010', emissiveIntensity: 0 }), alarm2: std('#7a1512', 0.4, 0, { emissive: '#ff2010', emissiveIntensity: 0 }),
    rust: std('#8a5f49', 0.9, 0.1),
    glow: new T.MeshBasicMaterial({ color: '#ffc400', transparent: true, opacity: 0.42, depthWrite: false }),
  };
  const grounds = {};
  const ground = c => grounds[c] ||= std(c, 0.95);
  const B = (w, h, d, m, x, y, z, q = 0.03) => mesh(box(w, h, d, Math.min(w, h, d) < 0.07 ? 0 : Math.min(q, w * 0.3, h * 0.3, d * 0.3)), m, x, y, z);
  const rod = (r1, r2, h, m, x, y, z, axis) => { const g = new T.CylinderGeometry(r1, r2, h, 20); if (axis === 'x') g.rotateZ(-Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return mesh(g, m, x, y, z); };
  const ball = (r, m, x, y, z) => mesh(new T.IcosahedronGeometry(r, r < 0.1 ? 1 : 2), m, x, y, z);
  const cone = (r, h, m, x, y, z, n = 16) => mesh(new T.ConeGeometry(r, h, n), m, x, y + h / 2, z);

  /* A straight piece lies along x; a curve joins the right side with the near one. */
  const track = type => {
    const g = group(), G = 0.24, H = RC / 2, curve = type === 'c';
    const at = t => { if (!curve) return [-H + RC * t, 0, 0]; const a = Math.PI + t * Math.PI / 2; return [H + H * Math.cos(a), H + H * Math.sin(a), a + Math.PI / 2]; };      // x, z, direction
    const n = curve ? 5 : 6;
    for (let i = 0; i < n; i++) { const [x, z, a] = at((i + 0.5) / n), o = B(0.15, 0.06, 0.78, M.wood, x, 0.05, z); o.rotation.y = -a; g.add(o); }
    for (const s of [G, -G]) { const q = []; for (let i = 0; i <= 10; i++) { const [x, z, a] = at(i / 10); q.push(new T.Vector3(x - Math.sin(a) * s, 0.115, z + Math.cos(a) * s)); } g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q), curve ? 14 : 2, 0.034, 6), M.rail)); }
    if (type === 'b') { g.add(B(RC + 0.1, 0.07, 1, M.stone, 0, -0.005, 0)); for (const s of [1, -1]) { g.add(B(RC + 0.1, 0.07, 0.07, M.red, 0, 0.42, s * 0.5)); for (let i = 0; i < 5; i++) g.add(B(0.06, 0.42, 0.06, M.red, -0.75 + i * 0.375, 0.22, s * 0.5)); } }
    return merge(g);
  };
  /* A switch: comes in from the left, goes out far (left of the train), straight on, or near. The rails themselves show the way (the owner's wish, no arrows), as in an old stub switch:
     the first half of the rails bends over to one of three fixed tracks (`bend`: -1 left, 0 straight on, 1 right), the other two end in a gap and are rusty. A lever beside it leans to the same side. */
  const junction = () => {
    const H = RC / 2, G = 0.24, A = Math.acos(1 - 0.373 / H), S0 = A * H, still = group(B(RC - 0.06, 0.02, RC - 0.06, M.stone, 0, 0.006, 0, 0)), fixed = [];
    // where the way with this bend is after the length s: x, z, direction
    const at = (bend, s) => { const k = bend / H; return Math.abs(k) < 1e-3 ? [-H + s, 0, 0] : [-H + Math.sin(k * s) / k, (1 - Math.cos(k * s)) / k, k * s]; };
    const rail = (bend, s0, s1, n, side) => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => { const [x, z, a] = at(bend, s0 + (s1 - s0) * i / n); return new T.Vector3(x - Math.sin(a) * side * G, 0.118, z + Math.cos(a) * side * G); })), 10, 0.036, 6);
    // sleepers as close as on the other tracks (the owner's wish): the 6 of a straight piece, the first 3 longer, because the rails slide on them, and the last 2 of the 5 of each curve; the gap in the rails lies between two
    for (let i = 0; i < 6; i++) { const s = (i + 0.5) / 6 * RC; still.add(B(0.15, 0.06, [0.8, 0.98, 0.84][i] || 0.78, M.wood, -H + s, 0.05, 0)); }
    for (const way of [-1, 0, 1]) {
      const end = way ? H * Math.PI / 2 : RC;
      if (way) for (const i of [3, 4]) { const [x, z, a] = at(way, end * (i + 0.5) / 5), o = B(0.15, 0.06, 0.78, M.wood, x, 0.046, z); o.rotation.y = -a; still.add(o); }
      const o = group(); for (const side of [1, -1]) o.add(mesh(rail(way, S0 + 0.035, end, 8, side), M.rust)); fixed.push(merge(o));
    }
    still.add(B(0.26, 0.09, 0.3, M.dark, -H + 0.15, 0.05, 0.8), B(0.05, 0.16, 0.2, M.stone, -H + 0.07, 0.16, 0.8), B(0.05, 0.16, 0.2, M.stone, -H + 0.23, 0.16, 0.8), B(0.05, 0.03, 0.5, M.dark, -H + 0.15, 0.07, 0.5));
    const lever = merge(group(rod(0.032, 0.036, 0.5, M.white, 0, 0.27, 0), ball(0.11, M.red, 0, 0.56, 0), rod(0.06, 0.06, 0.12, M.dark, 0, 0, 0, 'x'))); lever.position.set(-H + 0.15, 0.17, 0.8);
    const blades = [1, -1].map(side => mesh(rail(0, 0, S0, 8, side), M.rail)), g = group(group(merge(still)), ...fixed, ...blades, lever);
    g.userData.switch = true; return g;
  };
  /* Bends the rails of a switch; between two ways it is on the move. alone: the first time for this one, its rails get a shape of their own. */
  const bendSwitch = (g, bend, alone) => {
    const [, l, on, r, a, b, lever] = g.children, H = RC / 2, S0 = Math.acos(1 - 0.373 / H) * H, k = bend / H;
    [l, on, r].forEach((o, i) => o.traverse(m => { if (m.isMesh) m.material = Math.abs(bend - (i - 1)) < 0.02 ? M.rail : M.rust; }));
    [a, b].forEach(m => {
      if (alone) { m.geometry = m.geometry.clone(); m.geometry.userData.flat = m.geometry.attributes.position.array.slice(); }
      const flat = m.geometry.userData.flat, p = m.geometry.attributes.position;      // the straight shape: how far along, how far aside
      for (let i = 0; i < p.count; i++) { const s = flat[3 * i] + H, d = flat[3 * i + 2], w = k * s, x = Math.abs(k) < 1e-3 ? s : Math.sin(w) / k, z = Math.abs(k) < 1e-3 ? 0 : (1 - Math.cos(w)) / k; p.setXYZ(i, -H + x - Math.sin(w) * d, flat[3 * i + 1], z + Math.cos(w) * d); }
      p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    });
    lever.rotation.x = bend * 0.62;
  };
  const tracks = { s: track('s'), c: track('c'), b: track('b'), w: junction() }; bendSwitch(tracks.w, 0, true);

  /* A car of the train looks to +x; axles are what turns. */
  const rolling = (still, axles) => {
    const g = group(merge(still)), list = axles.map(([x, r]) => { const w = group(); for (const s of [1, -1]) { w.add(rod(r, r, 0.07, M.dark, 0, 0, s * 0.27, 'z'), rod(r * 0.55, r * 0.55, 0.09, M.yellow, 0, 0, s * 0.27, 'z'), B(r * 1.5, 0.07, 0.1, M.dark, 0, 0, s * 0.275)); } merge(w); w.position.set(x, r + 0.13, 0); w.userData.r = r; g.add(w); return w; });
    g.userData.axles = list;
    return g;
  };
  const engine = alt => {      // alt: the colors of the second train in the free play
    const red = alt ? M.blue : M.red, trim = alt ? M.white : M.yellow;
    const g = group(B(1.35, 0.12, 0.56, M.dark, 0, 0.36, 0), rod(0.27, 0.27, 0.78, red, 0.24, 0.68, 0, 'x'), rod(0.285, 0.285, 0.06, trim, 0.42, 0.68, 0, 'x'), rod(0.285, 0.285, 0.06, trim, 0.1, 0.68, 0, 'x'), rod(0.24, 0.24, 0.05, M.dark, 0.65, 0.68, 0, 'x'), B(0.5, 0.72, 0.62, red, -0.4, 0.76, 0, 0.05), B(0.64, 0.07, 0.76, M.dark, -0.4, 1.16, 0),
      rod(0.12, 0.08, 0.3, M.dark, 0.45, 1.08, 0), rod(0.09, 0.09, 0.12, trim, 0.08, 0.99, 0), ball(0.085, trim, 0.68, 0.86, 0), B(0.16, 0.16, 0.5, trim, 0.72, 0.28, 0));
    for (const s of [1, -1]) g.add(B(0.26, 0.26, 0.02, M.glass, -0.4, 0.92, s * 0.31));
    return rolling(g, [[0.45, 0.17], [0.05, 0.17], [-0.42, 0.22]]);
  };
  const person = (m, hair, x, y, z) => group(rod(0.09, 0.13, 0.27, m, x, y + 0.135, z), ball(0.115, hair, x, y + 0.36, z));
  /* look: the number of the clothes + 8 for the darker head. */
  const passenger = look => merge(person([M.yellow, M.pink, M.red, M.green, M.purple, M.white, M.orange, M.teal][look % 8], look < 8 ? M.skin : M.brown, 0, 0, 0));
  const wagon = i => {
    const g = group(B(1.2, 0.1, 0.54, M.dark, 0, 0.36, 0), B(1.15, 0.36, 0.6, [M.blue, M.green, M.yellow, M.purple, M.orange][i % 5], 0, 0.58, 0, 0.04), B(0.16, 0.05, 0.08, M.dark, 0.66, 0.36, 0));
    const load = group();
    if (i % 5 === 1) for (const [y, z] of [[0.82, -0.15], [0.82, 0.15], [1.03, 0]]) load.add(rod(0.13, 0.13, 1.1, M.wood, 0, y, z, 'x'));
    else if (i % 5 === 2) for (let k = 0; k < 9; k++) load.add(ball(0.15, M.coal, -0.42 + k % 5 * 0.21, 0.78 + (k > 4 ? 0.1 : 0), k % 2 ? 0.13 : -0.13));
    else if (i % 5 === 3) for (const x of [-0.3, 0.28]) load.add(ball(0.21, M.white, x, 0.88, 0), ball(0.12, M.dark, x + 0.2, 1, 0));
    else if (i % 5 === 4) for (let k = 0; k < 10; k++) load.add(ball(0.12, k % 3 ? M.red : M.leaf2, -0.42 + k % 5 * 0.21, 0.8 + (k % 3) * 0.04, k > 4 ? 0.14 : -0.14));
    const o = rolling(g, [[0.36, 0.17], [-0.36, 0.17]]);
    if (load.children.length) { o.add(merge(load)); o.userData.load = load; }      // what the crane can take off
    return o;
  };

  /* The modern train: longer things on bogies, which turn with the track. Length along x, the rails are at the height 0.13. */
  const steel = std('#59616d', 0.45, 0.5), frame = std('#3a3f49', 0.7), tint = std('#24384a', 0.08, 0.2), lit = std('#cfe9f7', 0.15), silver = std('#e3e8ee', 0.35, 0.25), golden = std('#fdb913', 0.4), hood = std('#7b828c', 0.6), tankBlue = std('#1f6fd0', 0.25, 0.1), ore = std('#8b8676', 0.7), brownCar = std('#9a5a2c', 0.75), lamp = std('#fff', 0.3, 0, { emissive: '#ffe9a8', emissiveIntensity: 0.9 });
  const long = (pts, l, m, q = 0.02) => mesh(slab(pts, -l / 2, l / 2, q).rotateY(Math.PI / 2), m);      // an outline seen from the front ([z, y]), drawn out along x
  const bogie = (x, axles, r) => {
    const g = group(), list = axles.map(a => { const w = merge(group(rod(r, r, 0.05, steel, 0, 0, 0.23, 'z'), rod(r, r, 0.05, steel, 0, 0, -0.23, 'z'), rod(0.03, 0.03, 0.46, steel, 0, 0, 0, 'z'), B(r * 1.3, 0.035, 0.53, steel, 0, 0, 0), B(0.035, r * 1.3, 0.53, steel, 0, 0, 0))); w.position.set(a, r + 0.13, 0); w.userData.r = r; return w; });
    const l = axles[axles.length - 1] - axles[0], still = group(B(0.12, 0.08, 0.4, frame, 0, r + 0.17, 0));
    for (const s of [1, -1]) { still.add(B(l + 0.12, 0.07, 0.04, hood, 0, r + 0.15, s * 0.285)); for (const a of axles) still.add(B(0.07, 0.09, 0.05, hood, a, r + 0.13, s * 0.295)); }
    g.add(merge(still), ...list); g.position.x = x; g.userData.axles = list;
    return g;
  };
  const onBogies = (body, reach, axles, r, l) => {
    for (const s of [1, -1]) body.add(B(0.12, 0.05, 0.07, steel, s * (l / 2 + 0.05), 0.33, 0));
    const both = [reach, -reach].map(x => bogie(x, axles, r)), load = body.userData.load, g = group(merge(body), ...both);
    if (load) { g.add(merge(load)); g.userData.load = load; }
    g.userData.bogies = both; g.userData.axles = both.flatMap(t => t.userData.axles); g.userData.reach = reach;
    return g;
  };
  const rail = (g, x0, x1, y, n, m = M.white) => { for (const s of [1, -1]) { g.add(rod(0.011, 0.011, x1 - x0, m, (x0 + x1) / 2, y, s * 0.262, 'x')); for (let i = 0; i <= n; i++) g.add(rod(0.01, 0.01, 0.22, m, x0 + (x1 - x0) * i / n, y - 0.11, s * 0.262)); } };
  const ladder = (g, x, y0, y1, z, m = M.white) => { for (const k of [-0.05, 0.05]) g.add(B(0.014, y1 - y0, 0.014, m, x + k, (y0 + y1) / 2, z, 0)); for (let y = y0 + 0.05; y < y1; y += 0.08) g.add(B(0.1, 0.012, 0.012, m, x, y, z, 0)); };
  const diesel = alt => {
    const gold = alt ? M.green : golden, red = alt ? M.blue : M.red;
    const g = group(B(1.5, 0.08, 0.54, frame, 0, 0.36, 0), B(0.42, 0.15, 0.42, hood, -0.02, 0.25, 0, 0.05), B(1.5, 0.05, 0.55, red, 0, 0.405, 0, 0));
    g.add(B(1.02, 0.42, 0.36, gold, -0.21, 0.63, 0, 0.02), long([[-0.19, 0.83], [0.19, 0.83], [0.15, 0.91, 0.03], [-0.15, 0.91, 0.03]], 1.03, hood).translateX(-0.21));
    for (const s of [1, -1]) {      // red line, air grilles, doors in the hood
      g.add(B(1.02, 0.035, 0.012, red, -0.21, 0.79, s * 0.183, 0), B(0.2, 0.18, 0.012, frame, -0.58, 0.66, s * 0.183, 0), B(0.24, 0.1, 0.012, frame, 0.12, 0.7, s * 0.183, 0));
      for (let i = 0; i < 5; i++) g.add(B(0.01, 0.24, 0.012, hood, -0.42 + i * 0.1, 0.58, s * 0.182, 0));
      g.add(B(0.13, 0.15, 0.015, tint, 0.4, 0.86, s * 0.246, 0), B(0.05, 0.025, 0.02, red, 0.37, 0.64, s * 0.248, 0), B(0.05, 0.025, 0.02, red, 0.43, 0.64, s * 0.248, 0));
      for (const x of [0.74, -0.74]) for (const y of [0.15, 0.25]) g.add(B(0.07, 0.02, 0.12, steel, x, y, s * 0.2, 0));
      g.add(B(0.02, 0.15, 0.11, tint, 0.525, 0.88, s * 0.09, 0));
      g.add(rod(0.025, 0.025, 0.02, lamp, 0.725, 0.52, s * 0.12, 'x'), rod(0.025, 0.025, 0.02, M.red, -0.725, 0.5, s * 0.12, 'x'));
    }
    g.add(B(0.24, 0.56, 0.48, gold, 0.4, 0.7, 0, 0.03), B(0.3, 0.05, 0.52, hood, 0.41, 0.995, 0, 0.02), B(0.2, 0.3, 0.34, gold, 0.61, 0.57, 0, 0.04), B(0.21, 0.03, 0.345, hood, 0.61, 0.73, 0, 0.01));
    for (const z of [-0.035, 0.035]) g.add(rod(0.028, 0.028, 0.03, lamp, 0.535, 0.975, z, 'x'));
    for (const x of [-0.6, -0.36, -0.12]) g.add(rod(0.105, 0.105, 0.03, frame, x, 0.92, 0), rod(0.05, 0.05, 0.035, hood, x, 0.925, 0));
    g.add(B(0.12, 0.05, 0.12, frame, 0.09, 0.93, 0)); for (const z of [-0.05, 0, 0.05]) g.add(rod(0.014, 0.022, 0.13, M.yellow, 0.33, 1.04, z, 'x'));      // the pipe and the horn
    rail(g, -0.72, 0.24, 0.6, 6);
    return onBogies(g, 0.46, [-0.17, 0, 0.17], 0.1, 1.5);
  };
  const W = 1.22, deck = () => group(B(W, 0.07, 0.5, frame, 0, 0.36, 0, 0)), ribs = (g, n, h, y, z, m, l = W) => { for (let i = 0; i <= n; i++) for (const s of [1, -1]) g.add(B(0.03, h, 0.025, m, (i / n - 0.5) * (l - 0.05), y, s * z, 0)); };
  const modern = {
    coach: () => {
      const g = deck(); g.add(B(W, 0.42, 0.5, silver, 0, 0.58, 0), long([[-0.25, 0.78], [0.25, 0.78], [0.24, 0.88, 0.06], [0.12, 0.95, 0.06], [-0.12, 0.95, 0.06], [-0.24, 0.88, 0.06]], W, hood), B(0.3, 0.05, 0.22, steel, 0.1, 0.96, 0));
      for (const s of [1, -1]) {
        g.add(B(W + 0.004, 0.1, 0.012, M.blue, 0, 0.47, s * 0.251, 0), B(W + 0.004, 0.025, 0.012, M.red, 0, 0.545, s * 0.251, 0));
        for (const x of [-0.5, 0.5]) g.add(B(0.15, 0.4, 0.014, M.blue, x, 0.59, s * 0.253, 0), B(0.08, 0.16, 0.018, tint, x, 0.68, s * 0.254, 0));
        for (let i = 0; i < 5; i++) {      // bright windows, somebody sits behind most of them
          const x = -0.32 + i * 0.16; g.add(B(0.13, 0.17, 0.014, tint, x, 0.67, s * 0.251, 0), B(0.11, 0.15, 0.018, lit, x, 0.67, s * 0.251, 0));
          if ((i + (s > 0 ? 0 : 1)) % 4 !== 2) g.add(rod(0.026, 0.026, 0.008, i % 2 ? M.brown : M.skin, x, 0.69, s * 0.262, 'z'), B(0.07, 0.04, 0.008, [M.red, M.green, M.yellow, M.purple, M.orange][i], x, 0.62, s * 0.262, 0));
        }
      }
      return g;
    },
    tank: () => {
      const g = deck(); g.add(rod(0.245, 0.245, 0.94, tankBlue, 0, 0.66, 0, 'x'));
      for (const s of [1, -1]) { const e = ball(0.245, tankBlue, s * 0.47, 0.66, 0); e.scale.x = 0.4; g.add(e, rod(0.251, 0.251, 0.03, frame, s * 0.36, 0.66, 0, 'x'), B(0.1, 0.12, 0.4, frame, s * 0.36, 0.43, 0), B(0.62, 0.012, 0.012, M.white, 0, 1, s * 0.15, 0)); for (const x of [-0.31, 0, 0.31]) g.add(B(0.012, 0.1, 0.012, M.white, x, 0.95, s * 0.15, 0)); ladder(g, 0.14, 0.38, 0.92, s * 0.255); g.add(B(0.2, 0.12, 0.012, M.white, -0.14, 0.66, s * 0.246, 0)); const d = ball(0.035, tankBlue, -0.14, 0.65, s * 0.253); d.scale.z = 0.2; g.add(d, mesh(new T.ConeGeometry(0.028, 0.06, 12).scale(1, 1, 0.25), tankBlue, -0.14, 0.69, s * 0.253)); }
      g.add(B(0.62, 0.015, 0.32, steel, 0, 0.91, 0, 0), rod(0.1, 0.1, 0.12, tankBlue, 0, 0.95, 0), rod(0.11, 0.11, 0.025, steel, 0, 1.01, 0));
      return g;
    },
    container: i => {
      const m = [M.red, M.green, M.orange, M.blue, M.purple][i % 5], g = deck(), c = g.userData.load = group(); c.add(B(W - 0.1, 0.52, 0.44, m, 0, 0.67, 0, 0)); ribs(c, 15, 0.42, 0.67, 0.222, m, W - 0.16);
      for (const s of [1, -1]) { for (const y of [0.42, 0.92]) c.add(B(W - 0.08, 0.04, 0.03, m, 0, y, s * 0.222, 0)); for (const x of [1, -1]) { c.add(B(0.04, 0.54, 0.04, m, x * (W / 2 - 0.06), 0.67, s * 0.215, 0)); for (const y of [0.42, 0.93]) c.add(B(0.05, 0.045, 0.05, steel, x * (W / 2 - 0.06), y, s * 0.217, 0)); } c.add(B(0.015, 0.46, 0.015, M.white, -W / 2 + 0.045, 0.67, s * 0.08, 0)); }
      return g;
    },
    grain: () => {
      const g = deck(); g.add(long([[-0.2, 0.44, 0.03], [0.2, 0.44, 0.03], [0.25, 0.52, 0.05], [0.25, 0.8, 0.08], [0.15, 0.94, 0.05], [-0.15, 0.94, 0.05], [-0.25, 0.8, 0.08], [-0.25, 0.52, 0.05]], W - 0.08, silver));
      for (const x of [-0.2, 0.2]) g.add(mesh(slab([[-0.12, 0.42], [0.12, 0.42], [0.05, 0.2], [-0.05, 0.2]], -0.15, 0.15, 0.01), silver, x, 0, 0));
      for (const x of [-0.42, -0.14, 0.14, 0.42]) g.add(rod(0.075, 0.075, 0.035, steel, x, 0.955, 0), rod(0.03, 0.03, 0.05, frame, x, 0.965, 0));
      for (const s of [1, -1]) {
        for (const x of [-0.5, -0.3, 0.3, 0.5]) g.add(B(0.02, 0.3, 0.014, hood, x, 0.66, s * 0.252, 0));
        g.add(B(W - 0.1, 0.02, 0.05, steel, 0, 0.955, s * 0.12, 0)); ladder(g, 0.4, 0.38, 0.86, s * 0.262, frame);
        g.add(B(0.012, 0.28, 0.01, M.hay, 0, 0.64, s * 0.254, 0)); for (let i = 0; i < 4; i++) for (const k of [1, -1]) { const o = ball(0.032, golden, k * 0.032, 0.66 + i * 0.045, s * 0.256); o.scale.set(0.6, 1.1, 0.35); o.rotation.z = -k * 0.5; g.add(o); }      // an ear of wheat
      }
      return g;
    },
    hopper: () => {
      const g = deck(), side = [[-0.57, 0.86], [0.57, 0.86], [0.57, 0.6], [0.4, 0.42], [0.28, 0.24], [0.1, 0.24], [0, 0.4], [-0.1, 0.24], [-0.28, 0.24], [-0.4, 0.42], [-0.57, 0.6]].reverse();
      g.add(mesh(slab(side, -0.24, 0.24, 0.01), ore)); ribs(g, 8, 0.3, 0.7, 0.245, hood, W - 0.1);
      for (const s of [1, -1]) { g.add(B(W - 0.04, 0.045, 0.045, hood, 0, 0.87, s * 0.235, 0), B(0.045, 0.045, 0.5, hood, s * (W / 2 - 0.04), 0.87, 0, 0)); for (const x of [1, -1]) g.add(B(0.03, 0.5, 0.03, hood, x * (W / 2 - 0.03), 0.62, s * 0.22, 0)); }
      g.add(B(W - 0.1, 0.012, 0.42, M.coal, 0, 0.862, 0, 0)); const load = g.userData.load = group();
      for (let i = 0; i < 26; i++) { const o = mesh(new T.IcosahedronGeometry(0.075 + (i * 7 % 5) * 0.009, 0), M.coal, -0.48 + (i % 9) * 0.12, 0.87 + (i / 9 | 0) % 2 * 0.045 + 0.03 * Math.sin(i * 2.1), [-0.13, 0, 0.13][i / 9 | 0]); o.rotation.set(i, i * 2, 0); load.add(o); }
      return g;
    },
    boxcar: i => {
      const m = i % 2 ? M.teal : brownCar, g = deck(); g.add(B(W, 0.52, 0.46, m, 0, 0.65, 0, 0), long([[-0.255, 0.9], [0.255, 0.9], [0, 0.98]], W + 0.03, hood, 0.005));
      ribs(g, 12, 0.48, 0.65, 0.232, m);
      for (const s of [1, -1]) { g.add(B(0.36, 0.46, 0.035, i % 2 ? M.cream : M.wood, 0, 0.64, s * 0.24, 0), B(0.62, 0.025, 0.045, steel, 0.08, 0.885, s * 0.245, 0), B(0.62, 0.025, 0.045, steel, 0.08, 0.41, s * 0.245, 0), B(0.02, 0.12, 0.02, steel, -0.12, 0.62, s * 0.262, 0), B(0.32, 0.02, 0.012, m, 0, 0.55, s * 0.259, 0), B(0.32, 0.02, 0.012, m, 0, 0.74, s * 0.259, 0)); ladder(g, 0.52, 0.38, 0.88, s * 0.25); }
      return g;
    },
  };
  /* The first car of a train, and one that follows it. i: the place in the train, for the color. */
  const head = (kind, alt = false) => kind === 'diesel' ? diesel(alt) : engine(alt);
  const carriage = (kind, id, i) => kind === 'diesel' ? onBogies(modern[id](i), 0.38, [-0.1, 0.1], 0.085, W) : wagon(['coach', 'logs', 'coal', 'sheep', 'apples'].indexOf(id));

  /* What stands on the boards: [name to say, height, things]. */
  const tower = rnd => {
    const n = rnd.int(3, 7), w = 0.95 + rnd() * 0.35, d = 0.8 + rnd() * 0.25, f = 0.36, m = rnd.pick([M.cream, M.teal, M.brick, M.wall, M.stone, M.pink]), trim = rnd.pick([M.white, M.roof, M.blue]), h = n * f + 0.12, k = rnd.int(2, 4), g = group(B(w, h, d, m, 0, h / 2, 0), B(w + 0.08, 0.08, d + 0.08, trim, 0, h, 0));
    for (let y = 0; y < n; y++) for (let i = 0; i < k; i++) { const x = (i + 0.5) / k * w - w / 2; if (y || i !== (k >> 1)) g.add(B(w / k * 0.55, 0.2, 0.03, (y * 5 + i * 3 + n) % 4 ? M.glass : M.yellow, x, 0.27 + y * f, d / 2)); else g.add(B(w / k * 0.6, 0.3, 0.03, M.brown, x, 0.15, d / 2)); }
    for (let y = 0; y < n; y++) g.add(B(0.03, 0.2, d * 0.5, M.glass, w / 2, 0.27 + y * f, 0));
    if (n > 4 && k > 2) for (let y = 1; y < n; y++) g.add(B(w / k * 0.8, 0.05, 0.14, trim, -w / 2 + w / k / 2, 0.13 + y * f, d / 2 + 0.06));      // balconies
    const top = rnd.int(0, 3);
    if (top === 0) g.add(rod(0.15, 0.15, 0.26, M.wood, -0.15, h + 0.24, 0), cone(0.19, 0.14, M.roof, -0.15, h + 0.37, 0)); else if (top === 1) g.add(B(0.3, 0.2, 0.3, M.stone, 0.12, h + 0.12, 0), rod(0.015, 0.015, 0.5, M.dark, -0.2, h + 0.27, 0)); else if (top === 2) g.add(B(w * 0.6, 0.3, d * 0.6, m, 0, h + 0.16, 0), B(w * 0.66, 0.06, d * 0.66, trim, 0, h + 0.33, 0));
    return ['Building', h, g];
  };
  const house = (rnd, snow) => {
    const h = 0.55, m = rnd.pick([M.cream, M.wall, M.white, M.teal]), g = group(B(0.9, h, 0.75, m, 0, h / 2, 0), mesh(slab([[-0.52, 0], [0.52, 0], [0, 0.45]], -0.5, 0.5, 0.02).rotateY(rnd() < 0.5 ? Math.PI / 2 : 0), snow ? M.snow : rnd.pick([M.roof, M.blue, M.brick, M.purple]), 0, h - 0.01, 0), B(0.2, 0.34, 0.03, M.brown, 0, 0.17, 0.375), B(0.17, 0.17, 0.03, M.glass, -0.28, 0.3, 0.375), B(0.17, 0.17, 0.03, M.glass, 0.28, 0.3, 0.375), B(0.13, 0.35, 0.13, M.brick, 0.27, h + 0.3, -0.1));
    return ['House', 1, g];
  };
  const pine = (m, top) => rnd => { const g = group(); for (let i = rnd.int(1, 3); i > 0; i--) { const s = 0.75 + rnd() * 0.45, x = (rnd() - 0.5) * 0.8, z = (rnd() - 0.5) * 0.8; g.add(rod(0.07 * s, 0.09 * s, 0.3, M.wood, x, 0.15, z)); [[0.4, 0.28], [0.31, 0.6], [0.21, 0.9]].forEach(([r, y], k) => g.add(cone(r * s, 0.52 * s, k && top ? top : m, x, y * s, z))); } return ['Tree', 1.1, g]; };
  const make = {
    tree: rnd => { const g = group(); for (let i = rnd.int(1, 2); i > 0; i--) { const s = 0.8 + rnd() * 0.35, x = (rnd() - 0.5) * 0.7, z = (rnd() - 0.5) * 0.7, m = rnd.pick([M.leaf, M.leaf2]); g.add(rod(0.06 * s, 0.09 * s, 0.6 * s, M.wood, x, 0.3 * s, z), ball(0.4 * s, m, x, 0.88 * s, z), ball(0.27 * s, m, x + 0.27 * s, 0.74 * s, z + 0.08), ball(0.26 * s, m, x - 0.27 * s, 0.77 * s, z - 0.05)); } return ['Tree', 1.1, g]; },
    pine: pine(M.pine), snowpine: pine(M.pine, M.snow), tower, house: rnd => house(rnd), snowhouse: rnd => house(rnd, true),
    bush: rnd => { const g = group(); for (let i = 0; i < 4; i++) g.add(ball(0.17 + rnd() * 0.1, i % 2 ? M.leaf : M.leaf2, (i - 1.5) * 0.26, 0.15, (rnd() - 0.5) * 0.5)); return ['Bush', 0.4, g]; },
    flowers: rnd => { const g = group(); for (let i = 0; i < 11; i++) { const x = (rnd() - 0.5) * 1.3, z = (rnd() - 0.5) * 1.3; g.add(rod(0.012, 0.012, 0.18, M.leaf, x, 0.09, z), ball(0.065, [M.pink, M.yellow, M.white, M.red][i % 4], x, 0.2, z)); } return ['Flowers', 0.3, g]; },
    rock: rnd => { const g = group(); for (let i = 0; i < 3; i++) { const o = mesh(new T.IcosahedronGeometry(0.16 + rnd() * 0.18, 0), M.rock, (rnd() - 0.5) * 0.9, 0.12, (rnd() - 0.5) * 0.9); o.rotation.set(rnd() * 3, rnd() * 3, 0); g.add(o); } return ['Rock', 0.4, g]; },
    mountain: rnd => { const h = 1.5 + rnd() * 1.1, r = 0.74, x = (rnd() - 0.5) * 0.2, g = group(cone(r, h, M.rock, x, -0.02, 0, 7), cone(r * 0.38, h * 0.38, M.snow, x, h * 0.625, 0, 7), cone(0.42, h * 0.5, M.rock, x + 0.42, -0.02, 0.3, 6)); return ['Mountain', h, g]; },
    redrock: rnd => { const h = 0.8 + rnd() * 0.8, g = group(); for (let i = 0; i < 4; i++) g.add(mesh(new T.CylinderGeometry(0.5 - i * 0.05, 0.56 - i * 0.05, h / 4, 7), i % 2 ? M.redrock2 : M.redrock, 0, h / 4 * (i + 0.5), 0)); return ['Rock', h, g]; },
    pond: () => { const w = mesh(new T.CylinderGeometry(0.62, 0.62, 0.03, 28).scale(1, 1, 0.8), M.water, 0, 0.02, 0), e = mesh(new T.CylinderGeometry(0.72, 0.72, 0.02, 28).scale(1, 1, 0.82), M.bank, 0, 0.012, 0); return ['Pond', 0.3, group(e, w, ball(0.12, M.yellow, 0.1, 0.1, 0), ball(0.075, M.yellow, 0.2, 0.22, 0), B(0.06, 0.03, 0.05, M.orange, 0.29, 0.21, 0))]; },
    cow: rnd => { const g = group(B(0.6, 0.32, 0.3, M.white, 0, 0.42, 0, 0.09), B(0.2, 0.2, 0.31, M.dark, -0.1, 0.46, 0, 0.06), B(0.22, 0.22, 0.22, M.white, 0.38, 0.56, 0, 0.07), B(0.08, 0.12, 0.18, M.pink, 0.49, 0.52, 0, 0.03)); for (const x of [-0.2, 0.2]) for (const z of [-0.09, 0.09]) g.add(rod(0.035, 0.035, 0.28, M.dark, x, 0.14, z)); for (const z of [-0.09, 0.09]) g.add(cone(0.03, 0.09, M.cream, 0.36, 0.66, z, 6)); g.rotation.y = rnd() * 6; return ['Cow', 0.7, group(g)]; },
    hay: rnd => { const g = group(); for (let i = rnd.int(1, 3); i > 0; i--) { const o = rod(0.24, 0.24, 0.42, M.hay, (i - 2) * 0.5, 0.24, (rnd() - 0.5) * 0.7, 'x'); o.rotation.y = rnd() * 3; g.add(o); } return ['Hay', 0.5, g]; },
    barn: () => { const s = [[-0.6, 0], [0.6, 0], [0.6, 0.6], [0.38, 0.95], [0, 1.12], [-0.38, 0.95], [-0.6, 0.6]]; const g = group(mesh(slab(s, -0.5, 0.45, 0.02), M.red), B(0.44, 0.5, 0.03, M.white, 0, 0.25, 0.45), B(0.36, 0.42, 0.04, M.brown, 0, 0.21, 0.455), B(0.2, 0.18, 0.03, M.white, 0, 0.76, 0.45)); for (const k of [1, -1]) { const a = B(0.46, 0.05, 1.08, M.stone, k * 0.51, 0.79, -0.02), b = B(0.46, 0.05, 1.08, M.stone, k * 0.2, 1.06, -0.02); a.rotation.z = -k * 1.0; b.rotation.z = -k * 0.42; g.add(a, b); } return ['Barn', 1.1, g]; },
    windmill: () => { const g = group(rod(0.22, 0.36, 1.2, M.cream, 0, 0.6, 0), cone(0.3, 0.3, M.roof, 0, 1.2, 0), B(0.18, 0.3, 0.05, M.brown, 0, 0.15, 0.33)); for (let i = 0; i < 4; i++) { const o = B(0.13, 0.62, 0.03, M.white, 0, 0, 0), p = group(o); o.position.y = 0.37; p.position.set(0, 1.12, 0.33); p.rotation.z = 0.4 + i * Math.PI / 2; g.add(p); } return ['Windmill', 1.5, g]; },
    cactus: rnd => { const g = group(); for (let i = rnd.int(1, 2); i > 0; i--) { const s = 0.75 + rnd() * 0.4, x = (i - 1.5) * 0.7, z = (rnd() - 0.5) * 0.7; g.add(rod(0.1 * s, 0.11 * s, 0.85 * s, M.pine, x, 0.42 * s, z), ball(0.1 * s, M.pine, x, 0.85 * s, z)); for (const k of [1, -1]) g.add(rod(0.06 * s, 0.06 * s, 0.22 * s, M.pine, x + k * 0.17 * s, (0.4 + k * 0.08) * s, z, 'x'), rod(0.06 * s, 0.06 * s, 0.26 * s, M.pine, x + k * 0.26 * s, (0.52 + k * 0.08) * s, z), ball(0.06 * s, M.pine, x + k * 0.26 * s, (0.65 + k * 0.08) * s, z)); } return ['Cactus', 0.8, g]; },
    palm: () => { const g = group(rod(0.05, 0.08, 1, M.wood, 0, 0.5, 0)); for (let i = 0; i < 7; i++) { const a = i * 0.9, o = B(0.5, 0.03, 0.15, M.leaf2, 0.22, -0.04, 0), p = group(o); o.rotation.z = -0.45; p.position.set(0, 1.04, 0); p.rotation.y = a; g.add(p); } g.add(ball(0.07, M.brown, 0.07, 0.95, 0.05), ball(0.07, M.brown, -0.06, 0.94, 0.05)); return ['Palm tree', 1.1, g]; },
    snowman: () => ['Snowman', 0.9, group(ball(0.27, M.snow, 0, 0.22, 0), ball(0.2, M.snow, 0, 0.56, 0), ball(0.145, M.snow, 0, 0.82, 0), rod(0.005, 0.03, 0.15, M.orange, 0, 0.82, 0.2, 'z'), rod(0.13, 0.13, 0.03, M.dark, 0, 0.93, 0), rod(0.09, 0.09, 0.15, M.dark, 0, 1.01, 0), ball(0.022, M.dark, -0.05, 0.86, 0.13), ball(0.022, M.dark, 0.05, 0.86, 0.13), ball(0.022, M.dark, 0, 0.6, 0.195), B(0.3, 0.06, 0.26, M.red, 0, 0.7, 0))],
  };
  const station = () => {
    const g = group(B(2.9, 0.2, 0.62, M.stone, 0, 0.1, 0.42), B(2.9, 0.03, 0.08, M.yellow, 0, 0.205, 0.66), B(1.5, 0.9, 0.7, M.wall, 0.1, 0.5, -0.25), B(0.32, 0.6, 0.04, M.blue, 0.1, 0.45, 0.11), B(0.3, 0.3, 0.04, M.glass, 0.55, 0.62, 0.11), B(0.3, 0.3, 0.04, M.glass, -0.35, 0.62, 0.11), mesh(slab([[-0.5, 0], [0.55, 0], [0, 0.45]], -0.95, 0.95, 0.02).rotateY(Math.PI / 2), M.roof, 0.1, 0.94, -0.2), rod(0.17, 0.17, 0.06, M.white, 0.1, 1.17, 0.18, 'z'), B(0.02, 0.1, 0.02, M.dark, 0.1, 1.2, 0.22), B(0.08, 0.02, 0.02, M.dark, 0.13, 1.17, 0.22), rod(0.025, 0.025, 1.5, M.white, 1.2, 0.85, 0.35), B(0.45, 0.28, 0.03, M.red, 0.97, 1.45, 0.35));
    return g;
  };
  const auto = i => {      // a car for the road, looking to +z
    const m = [M.blue, M.yellow, M.white, M.purple, M.orange, M.teal][i % 6], bus = i % 5 === 4, g = group(B(0.42, bus ? 0.4 : 0.18, bus ? 1.05 : 0.8, bus ? M.red : m, 0, bus ? 0.32 : 0.2, 0, 0.05));
    if (bus) g.add(B(0.44, 0.15, 0.9, M.glass, 0, 0.4, 0, 0.02)); else g.add(B(0.36, 0.17, 0.42, M.glass, 0, 0.36, -0.05, 0.05), B(0.34, 0.03, 0.34, m, 0, 0.45, -0.05));
    for (const z of [-0.26, 0.26]) for (const x of [-0.2, 0.2]) g.add(rod(0.09, 0.09, 0.06, M.dark, x, 0.09, z, 'x'));
    for (const x of [-0.13, 0.13]) g.add(B(0.08, 0.06, 0.03, M.yellow, x, 0.2, bus ? 0.53 : 0.4));
    return merge(g);
  };
  const barrier = i => {      // stands left of its lane, the arm reaches to +x
    const arm = group(); for (let k = 0; k < 5; k++) arm.add(B(0.17, 0.06, 0.05, k % 2 ? M.white : M.red, 0.1 + k * 0.17, 0, 0)); merge(arm); arm.position.set(0, 0.42, 0);
    const g = group(merge(group(rod(0.035, 0.05, 0.75, M.white, 0, 0.37, 0), B(0.14, 0.2, 0.14, M.dark, 0, 0.42, 0), B(0.34, 0.14, 0.05, M.dark, 0, 0.78, 0), mesh(new T.SphereGeometry(0.052, 10, 8), M.alarm, -0.09, 0.78, i ? -0.03 : 0.03), mesh(new T.SphereGeometry(0.052, 10, 8), M.alarm2, 0.09, 0.78, i ? -0.03 : 0.03))), arm);
    arm.rotation.z = 1.4;
    return { g, arm };
  };
  return { M, B, ball, rod, cone, ground, tracks, bendSwitch, head, carriage, passenger, make, station, auto, barrier, merge, group, mesh };
}

/* The two buttons Play more and Stop: they sway and say their words in turn. Gives back what ends it. */
function swayInTurn(panel, say) {
  const [more, stop] = panel.querySelectorAll('button'), show = (b, word) => { more.classList.remove('sway'); stop.classList.remove('sway'); void b.offsetWidth; b.classList.add('sway'); if (word) say(word); };
  let timers;
  // three times aloud; after that the buttons go on swaying in turn without a sound
  const round = n => { timers = [setTimeout(() => show(more, n <= 3 && 'Play more'), 700), setTimeout(() => show(stop, n <= 3 && 'Stop'), 3000), setTimeout(() => round(n + 1), 5200)]; };
  panel.hidden = false; round(1);
  return () => { timers.forEach(clearTimeout); panel.hidden = true; more.classList.remove('sway'); stop.classList.remove('sway'); };
}

/* ---------- the game ---------- */

/* The free play has its own big map and its own rules: `yard` (yard.js) is set while it is played, and does everything instead. */
class Railway {
  /* el: { root, desk, shelf, canvas, hand, wait, go, more, knobs, drag }; on: { save, say, home, joy } */
  constructor(el, on) {
    this.el = el; this.on = on; this.phase = null; this.finger = null; this.tweens = new Set();
    el.shelf.addEventListener('pointerdown', e => this.shelfDown(e));
    el.desk.addEventListener('pointerdown', e => this.deskDown(e));
    addEventListener('pointermove', e => { if (this.yard) this.yard.move(e); else if (e.pointerId === this.finger) this.move(e); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (this.yard) this.yard.up(e); else if (e.pointerId === this.finger) this.up(e); });
    new ResizeObserver(() => this.resize()).observe(el.desk);
    el.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    el.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.renderer = null; if (this.isOpen) { this.make(); this.load(this.state); } });
  }

  async open(state) {
    const turn = this.turn = (this.turn || 0) + 1;
    this.isOpen = true; this.el.wait.hidden = false;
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
    this.letGo(); this.stopAsking(); this.tweens.clear(); this.v = 0; Freight.hush(); this.yard?.leave(); this.yard = null; Steam.stop();
    cancelAnimationFrame(this.loop); this.loop = 0;
  }

  make() {
    const T = this.T, kit = this.kit = modelKit(T), r = this.renderer = new T.WebGLRenderer({ canvas: this.el.canvas, antialias: true, alpha: true });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.03;
    const studio = new T.Scene(), flat = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
    studio.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), flat('#b4c8da', 0.8)));
    for (const [x, y, z, k] of [[0, 14, 0, 4.5], [13, 7, 6, 3], [-13, 7, -6, 2.5]]) { const m = new T.Mesh(new T.PlaneGeometry(11, 7), flat('#fff', k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); }
    const pm = new T.PMREMGenerator(r), env = pm.fromScene(studio, 0.03).texture; pm.dispose();
    const s = this.scene = new T.Scene(), sun = this.sun = new T.DirectionalLight('#fff4e2', 2.1);
    s.background = new T.Color('#a9dcf7'); s.environment = env; s.environmentIntensity = 0.6;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 2, far: 45 });
    s.add(sun, sun.target, new T.HemisphereLight('#fff', '#b9c4d0', 0.8));
    this.camera = new T.PerspectiveCamera(30, 1, 0.5, 140);
    this.K = trainModels(T, kit); this.ray = new T.Raycaster(); this.cam = null;
    this.boards = {}; this.cars = [];
    this.frame = this.K.mesh(kit.slab([[-0.78, -0.78, 0.16], [0.78, -0.78, 0.16], [0.78, 0.78, 0.16], [-0.78, 0.78, 0.16]], 0, 0.03, 0).rotateX(-Math.PI / 2), this.K.M.glow, 0, 0.02, 0);
    this.frame.castShadow = this.frame.receiveShadow = false;
    this.chosen = this.frame.clone();      // under the piece that the buttons turn
    const cloud = new T.IcosahedronGeometry(1, 2);
    this.puffs = Array.from({ length: 44 }, () => { const o = this.K.mesh(cloud, this.K.M.smoke); o.castShadow = o.receiveShadow = false; o.visible = false; s.add(o); return { o, age: 9, life: 1.6, size: 0.42, x: -0.25, z: 0 }; });
    this.thumbs = this.takeThumbs(); Steam.make();
  }

  /* From the same side as the board is seen, so the shelf shows a piece as it will lie. */
  takeThumbs() {
    const T = this.T, r = this.renderer, s = new T.Scene(), sun = new T.DirectionalLight('#fff', 2), k = new T.PerspectiveCamera(17, 1, 0.1, 50), out = {};
    s.environment = this.scene.environment; sun.position.set(-3, 6, 4); s.add(sun);
    k.position.set(0.3, 5, 3.8); k.lookAt(0, 0.05, 0);
    r.setPixelRatio(1); r.setSize(256, 256, false); r.setClearColor(0, 0);
    for (const t of ['s', 'c', 'b', 'w']) { const o = this.K.tracks[t].clone(); s.add(o); r.render(s, k); const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(this.el.canvas, 0, 0); out[t] = c.toDataURL(); s.remove(o); }
    k.position.set(1.7, 2.6, 6.2);
    for (const [kind, set] of Object.entries(TRAINS)) for (const key of ['', '*', ...Object.keys(set.cars)]) {      // *: the engine in the colors of the second train
      const id = key === '*' ? '' : key, o = id ? this.K.carriage(kind, id, 0) : this.K.head(kind, !!key); s.add(o);
      if (kind === 'steam' && id === 'coach') [0, 9, 2].forEach((look, i) => { const p = this.K.passenger(look); p.position.copy(this.seat(i)); o.add(p); });
      k.fov = !id ? 15 : kind === 'steam' ? 13.6 : 12.2; k.updateProjectionMatrix(); k.lookAt(0, id ? 0.58 : 0.6, 0); r.render(s, k); const c = document.createElement('canvas'), cut = !id ? 0 : kind === 'steam' ? 22 : 34; c.width = 256; c.height = 256 - 2 * cut; c.getContext('2d').drawImage(this.el.canvas, 0, -cut); out[kind + key] = c.toDataURL();
      s.remove(o); o.traverse(m => m.isMesh && m.geometry.dispose());
    }
    return out;
  }

  /* ---------- the boards ---------- */

  spot(c, r) { return new this.T.Vector3((c - (RW - 1) / 2) * RC, 0, (r - (RH - 1) / 2) * RC); }

  addBoard(plan, x) {
    const T = this.T, K = this.K, { M, B } = K, root = new T.Group(), still = new T.Group(), b = { plan, root, x, pieces: new Map(), things: [], cars: [], fixed: new Map() };
    still.add(B(RW * RC, 0.5, RH * RC + 0.5, M.earth, 0, -0.37, 0, 0));
    const g = plan.place.flat.map(K.ground), [top, side] = plan.place.hill.map(K.ground), icy = plan.place.ice;
    for (let c = 0; c < RW; c++) {
      const p = this.spot(c, 0).x;
      if (c === plan.river) {
        still.add(B(RC, 0.06, RH * RC, icy ? M.ice : M.water, p, -0.11, 0, 0));
        for (const s of [1, -1]) still.add(B(0.12, 0.13, RH * RC, icy ? M.snow : M.bank, p + s * (RC / 2 - 0.06), -0.06, 0, 0));
        b.things.push(...Array.from({ length: RH }, (_, r) => ({ c, r, at: this.spot(c, r), h: 0, name: 'River' })));
        const duck = plan.way.some(w => w.c === c && w.r === 4) ? 1 : 4, z = this.spot(c, duck).z;
        if (!icy) still.add(K.ball(0.13, M.yellow, p, 0, z), K.ball(0.085, M.yellow, p + 0.1, 0.13, z), B(0.08, 0.075, 0.075, M.orange, p + 0.2, 0.12, z));
        continue;
      }
      for (let r = 0; r < RH; r++) still.add(B(RC, 0.12, RC, g[(c + r + plan.n % 2) % 2], p, -0.06, this.spot(c, r).z, 0));
      for (let r = 0; r < RH; r++) {      // the high ground: a cliff with a green, white or sandy top, one or two steps
        const n = plan.high.get(cellKey(c, r)) || 0;
        for (let k = 1; k <= n; k++) still.add(this.hill(plan, c, r, k, (k - 1) * HILL, k * HILL - 0.1, 0.07, side), this.hill(plan, c, r, k, k * HILL - 0.1, k * HILL, 0.03, top));
      }
      if (c === plan.road) {
        still.add(B(1.3, 0.02, RH * RC, M.asphalt, p, 0.008, 0, 0));
        const zc = this.spot(c, plan.way.find(w => w.c === c).r).z;
        for (let z = -RH * RC / 2 + 0.3; z < RH * RC / 2; z += 0.62) if (Math.abs(z - zc) > 0.95) still.add(B(0.06, 0.012, 0.32, M.line, p, 0.022, z, 0));
        still.add(B(1.3, 0.05, 0.36, M.stone, p, 0.075, zc, 0));
        for (const s of [1, -1]) still.add(B(1.3, 0.05, 0.16, M.stone, p, 0.075, zc + s * 0.4, 0), B(0.56, 0.012, 0.08, M.line, p - s * 0.32, 0.022, zc - s * 0.84, 0));
        b.gates = [0, 1].map(i => { const q = K.barrier(i); q.g.position.set(p + (i ? 0.78 : -0.78), 0, zc + (i ? 0.72 : -0.72)); if (i) q.g.rotation.y = Math.PI; root.add(q.g); return q; });
        b.cross = { x: p, z: zc }; b.shut = 0;
        const rnd = trainRandom(plan.seed + 5);
        for (const d of [1, -1]) for (let i = rnd.int(1, 2); i > 0; i--) { const o = K.auto(rnd.int(0, 29)); o.rotation.y = d > 0 ? 0 : Math.PI; o.position.set(p - d * 0.32, 0.02, 0); root.add(o); b.cars.push({ o, d, q: -2.2 - i * 2.6 + rnd() }); }
        b.things.push({ c, r: 0, at: new T.Vector3(p, 0.4, zc), h: 0.8, name: 'Railroad crossing' });
      }
    }
    for (const w of plan.way) {
      const key = cellKey(w.c, w.r);
      if (plan.gaps.includes(w)) continue;
      const o = this.track(w); o.position.copy(this.spot(w.c, w.r)); still.add(o); b.fixed.set(key, w);
    }
    for (const t of plan.things) {
      const [name, h, o] = K.make[t.kind](trainRandom(t.seed)), at = this.spot(t.c, t.r);
      const up = plan.high.get(cellKey(t.c, t.r)) * HILL, k = BIGGER[t.kind] || 1;
      o.scale.multiplyScalar(k); o.position.multiplyScalar(k).add(at).setY(up); still.add(o); b.things.push({ ...t, at, h: h * k + up, name });
    }
    for (const key of plan.high.keys()) { const [c, r] = key.split(',').map(Number); if (!plan.things.some(t => t.c === c && t.r === r)) b.things.push({ c, r, at: this.spot(c, r), h: 0, name: 'Hill' }); }
    const sp = this.spot(plan.station.c, plan.station.r).add(new T.Vector3(RC / 2, 0, 0.05)), freight = this.freightAt(plan);
    still.add(B(2 * RC - 0.1, 0.04, RC - 0.1, M.stone, sp.x, 0.01, this.spot(0, plan.station.r).z, 0));
    if (freight) b.depot = new Freight(this, { root, still, x: sp.x, z: this.spot(0, plan.station.r).z, wide: 2 * RC - 0.1, tank: sp.x - 1.02, crane: sp.x + 0.15, heap: 1.1 });
    else { const st = K.station(); st.position.copy(sp); still.add(st); }
    b.things.push({ at: sp, h: 1.2, name: freight ? 'Freight station' : 'Station' });
    // who waits: one to three, in clothes that nobody in the train wears
    b.stand = sp; b.people = [];
    if (!plan.passed && !freight) {
      const rnd = trainRandom(plan.seed + 9), worn = this.state.riders.filter(l => l !== null).map(l => l % 8), free = [0, 1, 2, 3, 4, 5, 6, 7].filter(k => !worn.includes(k));
      for (let i = 0, n = rnd.int(1, 3); i < n; i++) {
        const look = (free.length ? free.splice(Math.floor(rnd() * free.length), 1)[0] : rnd.int(0, 7)) + 8 * rnd.int(0, 1), o = K.passenger(look);
        o.position.copy(sp).add(new T.Vector3(-0.95 + i * 0.32, 0.2, 0.42)); root.add(o); b.people.push({ o, look });
      }
    }
    root.add(K.merge(still));
    root.position.x = x;
    this.scene.add(root);
    return b;
  }
  /* About every second board has the freight station (the owner's wish), but not for a train that is ready and has only the passenger car. */
  freightAt(plan) { const { train, ready } = this.state; return trainRandom(plan.seed + 31)() < 0.5 && !(ready && train.cars.every(id => id === 'coach')); }
  /* One cell of the high ground between two heights. Its sides towards lower ground stand back a little and have round corners. */
  hill(plan, c, r, step, y0, y1, back, m) {
    const same = (a, b) => a < 0 || a >= RW || (plan.high.get(cellKey(a, b)) || 0) >= step, H = RC / 2, open = [0, 1, 2, 3].map(d => !same(c + SIDE_C[d], r + SIDE_R[d]));
    const x1 = H - (open[0] ? back : 0), z1 = H - (open[1] ? back : 0), x0 = -H + (open[2] ? back : 0), z0 = -H + (open[3] ? back : 0), q = (i, j) => open[i] && open[j] ? 0.3 : 0, at = this.spot(c, r);
    return this.K.mesh(this.kit.slab([[x0, -z1, q(1, 2)], [x1, -z1, q(0, 1)], [x1, -z0, q(3, 0)], [x0, -z0, q(2, 3)]], 0, y1 - y0, 0).rotateX(-Math.PI / 2), m, at.x, y0, at.z);
  }
  dropBoard(b) {
    if (!b) return;
    b.root.removeFromParent();
    const own = new Set(Object.values(this.K.tracks).flatMap(t => t.children.map(m => m.geometry)).concat(this.frame.geometry));
    b.root.traverse(o => { if (o.isMesh && !own.has(o.geometry)) o.geometry.dispose(); });
  }
  track(p) { const o = this.K.tracks[p.type].clone(); if (p.type !== 'b') o.rotation.y = -p.rot * Math.PI / 2; return o; }

  pieceAt(b, c, r) { return b.fixed.get(cellKey(c, r)) || b.pieces.get(cellKey(c, r)); }

  /* Follows the track from the entry. done: out of the board at the right place. */
  trace(b) {
    const { plan } = b, list = [];
    let c = plan.way[0].c, r = plan.way[0].r, from = 2, done = false;
    for (let i = 0; i < 80; i++) {
      if (c < 0 || r < 0 || r >= RH || c >= RW) { done = c === RW && r === plan.rOut; break; }
      const p = this.pieceAt(b, c, r), sides = p && pieceSides(p);
      if (!sides || !sides.includes(from)) break;
      const to = sides[0] === from ? sides[1] : sides[0];
      list.push({ c, r, a: from, b: to, len: (from + 2) % 4 === to ? RC : Math.PI * RC / 4 });
      c += SIDE_C[to]; r += SIDE_R[to]; from = (to + 2) % 4;
    }
    return { list, done, next: { c, r } };
  }
  /* The line the train drives on: pieces one after another, each with the board it lies on. */
  setLine(parts) {
    this.line = [];
    let at = 0;
    for (const [b, list] of parts) for (const p of list) { this.line.push({ ...p, board: b, at }); at += p.len; }
    this.lineLength = at;
  }
  along(s) {
    const L = this.line;
    let i = 0; while (i < L.length - 1 && L[i + 1].at <= s) i++;
    const p = L[i], t = (s - p.at) / p.len, m = this.spot(p.c, p.r), H = RC / 2, bx = p.board.x;
    const ax = SIDE_C[p.a] * H, az = SIDE_R[p.a] * H, ex = SIDE_C[p.b] * H, ez = SIDE_R[p.b] * H;
    if ((p.a + 2) % 4 === p.b) return { x: m.x + bx + ax + (ex - ax) * t, z: m.z + az + (ez - az) * t, dx: (ex - ax) / RC, dz: (ez - az) / RC };
    const k = t * Math.PI / 2, cx = ax + ex, cz = az + ez, c = Math.cos(k), n = Math.sin(k);
    return { x: m.x + bx + cx - ex * c - ax * n, z: m.z + cz - ez * c - az * n, dx: (ex * n - ax * c) / H, dz: (ez * n - az * c) / H };
  }

  /* ---------- the train ---------- */

  /* Makes the train as it is in the state: { kind, cars }, or none. */
  setTrain() {
    for (const c of this.cars) { c.o.removeFromParent(); c.o.traverse(m => m.isMesh && m.geometry.dispose()); }
    this.cars = []; this.seats = []; this.coaches = [];
    const t = this.state.train;
    if (!t) return;
    this.addCar(this.K.head(t.kind));
    for (const id of t.cars) this.addWagon(id);
  }
  /* How far behind the engine the n-th car runs. */
  behind(n) { const t = TRAINS[this.state.train?.kind || 'steam']; return n ? t.first + (n - 1) * t.gap : 0; }
  addCar(o) { this.scene.add(o); this.cars.push({ o, back: this.behind(this.cars.length), reach: o.userData.reach || 0.36 }); return o; }
  addWagon(id) {
    const { kind } = this.state.train, n = this.cars.length - 1, o = this.addCar(this.K.carriage(kind, id, n)), full = !this.state.empty.includes(n);
    Object.assign(this.cars[n + 1], { id, use: freightUse(id), full }); if (o.userData.load) o.userData.load.visible = full;
    if (id !== 'coach') return o;
    const riders = this.state.riders, at = this.seats.length;
    this.coaches.push(o);
    for (let k = at; k < at + 3; k++) {
      if (riders[k] === undefined) riders[k] = this.someone(k);
      const look = riders[k], p = look === null ? null : this.K.passenger(look);
      if (p) { p.position.copy(this.seat(k)); p.visible = kind !== 'diesel'; o.add(p); }
      this.seats.push(p && { o: p, look });
    }
    return o;
  }
  /* The first passengers do not wear what the people at the station wear. */
  someone(k) { const wait = (this.boards.now?.people || []).map(p => p.look % 8), list = [0, 9, 2, 11, 4, 13, 6, 15].filter(l => !wait.includes(l % 8)); return list[k % list.length]; }
  /* A place in a wagon: on the red train one sees who sits there, on the diesel train it is a door, and they are inside. */
  seat(k) { return this.state?.train?.kind === 'diesel' ? new this.T.Vector3(k % 2 ? 0.5 : -0.5, 0.36, -0.12) : new this.T.Vector3(-0.36 + k % 3 * 0.36, 0.66, 0); }
  placeTrain(ds = 0) {
    for (const c of this.cars) {
      const f = this.along(this.s - c.back + c.reach), b = this.along(this.s - c.back - c.reach), turn = Math.atan2(b.z - f.z, f.x - b.x);
      c.o.position.set((f.x + b.x) / 2, 0.02, (f.z + b.z) / 2);
      c.o.rotation.y = turn;
      c.o.userData.bogies?.forEach((g, i) => { const p = i ? b : f; g.rotation.y = Math.atan2(-p.dz, p.dx) - turn; });
      if (ds) for (const w of c.o.userData.axles) w.rotation.z -= ds / w.userData.r;
    }
  }
  /* Drives to s = to; the speed rises and falls softly. */
  drive(to, end, top = 3.6) { this.trip = { to, end, top }; this.v = 0; }
  get diesel() { return this.state.train?.kind === 'diesel'; }
  whistle() {
    const horn = this.diesel ? 'horn' : 'whistle';
    Steam.stop(horn); Steam.play(horn);
    // with the sound comes what makes it: white clouds of steam, or black smoke (the owner's idea)
    this.tweens.delete(this.blowing);
    let n = 0;
    this.blowing = this.tween(1.7, t => { for (; n < t * 24; n++) this.puff(true); });
  }
  /* A cloud out of the chimney. big: with the whistle or the horn. */
  puff(big = false) {
    const e = this.cars[0]?.o, p = this.puffs.reduce((a, b) => a.age / a.life > b.age / b.life ? a : b), any = k => (Math.random() - 0.5) * k;
    if (!e) return;
    if (this.diesel) p.o.position.set(0.09, 1.02, 0); else p.o.position.set(0.45, 1.3, 0);
    p.o.position.applyMatrix4(e.matrixWorld); p.o.material = this.diesel ? this.K.M.soot : this.K.M.smoke;
    Object.assign(p, big ? { life: 1.8 + any(0.6), size: 0.5 + any(0.24), x: -0.35 + any(0.7), z: any(0.7) } : { life: 1.6, size: 0.42, x: -0.25, z: 0 });
    p.age = 0; p.o.visible = true;
  }

  /* ---------- state ---------- */

  fresh(level, old) { return { level, seed: 1 + Math.floor(Math.random() * 1e8), n: old?.n ?? 0, row: old?.row ?? 3, train: old?.train || null, ready: !!old?.ready, riders: old?.riders || [], empty: old?.empty || [], done: old?.done ?? 0, pieces: [], free: old?.free || [], yard: old?.yard || null }; }
  save() {
    const b = this.boards.now, list = [...b.pieces.values()].map(p => [p.c, p.r, p.type, p.rot]);
    this.state.pieces = list;
    this.on.save({ ...this.state });
  }
  load(state) {
    this.letGo(); this.stopAsking(); this.tweens.clear(); this.trip = this.focus = null; this.v = 0; Freight.hush();
    const st = this.state = state?.seed ? { ...state } : this.fresh(1);
    if (!st.level) Object.assign(st, { level: 1, pieces: [] });      // saved in the level with light, which is gone
    if (!st.train) Object.assign(st, { train: null, ready: false, riders: [] });      // also a journey begun when every train was the same
    else st.train = { kind: st.train.kind, cars: st.train.cars.length ? ['coach', ...st.train.cars.filter(id => id !== 'coach')].slice(0, MAX_WAGONS) : [] };
    if (!st.train?.cars.length) st.ready = false;
    st.riders = st.riders.slice(0, 3); st.empty = st.train && st.empty || [];
    for (const b of Object.values(this.boards)) this.dropBoard(b);
    this.yard?.leave(); this.yard = null;
    if (TRAIN_LEVELS[st.level].free) {
      this.boards = {}; for (const c of this.cars) c.o.removeFromParent(); this.cars = [];
      this.yard = this.yards ||= new Yard(this); this.yard.load(st);
      return;
    }
    const plan = planBoard({ seed: st.seed, level: st.level, rIn: st.row, n: st.n });
    this.boards = { now: this.addBoard(plan, 0) };
    this.boards.before = this.addBoard({ ...planBoard({ seed: st.seed + 7, level: 0, rIn: 3, rOut: st.row, n: st.n + PLACES.length - 1 }), gaps: [], passed: true }, -RW * RC);
    for (const [c, r, type, rot] of st.pieces || []) if (!this.refused(type, c, r)) this.lay(type, rot, c, r);
    this.setTrain();
    this.begin();
    this.resize(); this.cam = { ...this.goal };
    if (!state?.seed) this.save();
  }
  start(level) { this.on.save(this.state = { ...this.fresh(level, this.state), train: null, ready: false, riders: [], empty: [] }); this.load(this.state); }

  /* Only this board from the beginning: the laid pieces go back to the shelf, the journey so far stays. */
  restart() {
    if (this.yard) { this.yard.restart(); return; }
    this.letGo();
    if (this.phase === 'make') { this.remake(null); return; }
    if (this.phase !== 'build') return;
    for (const key of [...this.boards.now.pieces.keys()]) this.lift(key);
    this.begin(); this.save();
  }

  /* The train waits at the beginning of the board. */
  begin() {
    const { now, before } = this.boards;
    const old = before ? (before.list ||= this.trace(before).list) : [];
    this.setLine([[before, old], [now, this.trace(now).list]]);
    this.home = old.reduce((n, p) => n + p.len, 0) + 1.45 * RC;
    this.s = this.home; this.placeTrain();
    this.setPhase(this.state.ready ? 'build' : 'make');
    this.idle = 0; this.leaveSoon(1.4);
  }
  /* The track is whole: after a moment the train starts by itself (the owner's wish). In the free play only the button lets it go:
     there the child goes on building. */
  leaveSoon(wait = 0.8) {
    this.tweens.delete(this.leaving);
    const whole = () => this.phase === 'build' && this.trace(this.boards.now).done;
    if (whole()) this.leaving = this.tween(wait, () => {}, () => { if (whole() && !this.held && !this.helping && !document.querySelector('dialog[open]')) this.ride(); });
  }

  /* ---------- putting the train together (the owner's idea) ---------- */

  /* First there is only the track at the station: the shelf holds the engines, then only the passenger car, then the other wagons that belong to the engine.
     The passenger car is always the first and the only one (the owner's wish): so it stops at the platform, and nobody has to jump far. It cannot be pulled away.
     Drag one to the train or only touch it. A car pulled away from the train is gone, the engine with all its wagons. */
  get most() { return MAX_WAGONS; }
  get room() { return !this.state.train || this.state.train.cars.length < this.most; }
  /* Back to the shed, with the train as it is. */
  shed() {
    if (this.phase !== 'build' || this.yard) return;
    this.letGo(); this.state.ready = false; this.begin(); this.save();
  }
  remake(train) {
    this.state.train = train; this.state.empty = [];
    this.state.riders.length = Math.min(this.state.riders.length, 3 * (train?.cars.filter(id => id === 'coach').length || 0));
    this.setTrain(); this.placeTrain(); this.showPlace(); this.fillShelf(); this.save();
  }
  /* The glowing place where the next car goes. */
  slot() { const a = this.along(this.home - this.behind(this.cars.length)); return new this.T.Vector3(a.x, 0.02, a.z); }
  showPlace() {
    if (this.phase === 'make' && this.room) { this.frame.position.copy(this.slot()).setY(0.17); this.K.M.glow.opacity = 0.62; this.frame.scale.set(0.84, 1, 0.62); this.scene.add(this.frame); }
    else { this.K.M.glow.opacity = 0.42; this.frame.scale.set(1, 1, 1); this.frame.removeFromParent(); }
    this.dirty = true;
  }
  carName(tile) { const { kind, id } = tile; return id ? TRAINS[kind].cars[id] : TRAINS[kind].name; }
  /* was: the train before this car was pulled out of it. */
  takeCar(car, e, was = null) {
    const o = car.id ? this.K.carriage(car.kind, car.id, was ? car.at : this.state.train.cars.length) : this.K.head(car.kind);
    o.visible = false; this.scene.add(o);
    this.held = { car, o, was, lift: e.pointerType === 'touch' ? 46 : 0, ...this.point(e), from: null, begin: this.point(e) };
    this.el.drag.src = this.thumbs[car.kind + (car.id || '')];
    Sound.pick(); this.fillShelf(); this.hover();
  }
  hoverCar(v) {
    const h = this.held, at = this.slot(), far = v ? Math.hypot(v.x - at.x, v.z - at.z) : 9;
    // from the shelf the whole picture is the place; what was pulled out must come near the train again
    h.to = v && (h.was ? Math.abs(v.z - at.z) < 1.1 : true) && this.room ? at : null;
    if (v) { h.o.position.copy(v).setY(0.45); if (far < 1.5) h.o.position.lerp(at.clone().setY(0.35), 0.75); }
  }
  dropCar(over) {
    const h = this.held, tap = !h.was && Math.hypot(h.x - h.begin.x, h.y - h.begin.y) < 12, from = h.o.visible ? h.o.position.clone() : null, to = h.to || (tap && this.room);
    this.endHold();
    if (h.o) h.o.traverse(m => m.isMesh && m.geometry.dispose());
    if (!to) { if (h.was) Sound.click(); else if (over) Sound.bump(); this.fillShelf(); this.showPlace(); this.save(); return; }
    if (h.was && !h.car.id) { this.remake(h.was); Sound.snap(); return; }
    this.remake(h.car.id ? { kind: h.car.kind, cars: [...this.state.train.cars, h.car.id] } : { kind: h.car.kind, cars: [] });
    const c = this.cars[this.cars.length - 1].o, end = c.position.clone(), start = from || end.clone().add(new this.T.Vector3(0, 1.3, 0));
    this.tween(from ? 0.22 : 0.4, t => { if (c.parent) c.position.lerpVectors(start, end, ease(t)); }, () => Sound.snap());
    this.on.say(this.carName(h.car));
  }
  carAt(p) {
    const v = this.toGround(p.x, p.y, 0.55);
    let best = -1, near = 0.8;
    if (v) this.cars.forEach((c, i) => { const d = Math.hypot(c.o.position.x - v.x, c.o.position.z - v.z); if (d < near) { near = d; best = i; } });
    return best;
  }
  /* The train is ready: on to the track. */
  depart() {
    if (this.cars.length < 2) { this.pointCar(); return; }
    this.letGo(); this.tweens.clear(); this.state.ready = true;
    const b = this.boards.now;
    if (this.freightAt(b.plan) !== !!b.depot) {      // another train needs the other station
      const list = [...b.pieces.values()]; this.dropBoard(b); this.boards.now = this.addBoard(b.plan, 0);
      for (const p of list) this.lay(p.type, p.rot, p.c, p.r);
    }
    this.begin(); this.whistle(); this.save();
  }
  /* Help: the hand leads one car from the shelf to its place, or shows the button. */
  pointCar() {
    this.endHelp(); this.idle = 0;
    if (!this.room) { this.pointGo(); return; }
    const tile = this.el.shelf.querySelector('.part'), from = this.inRoot(tile), a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect(), m = this.toScreen(this.slot().setY(0.4)), to = { x: m.x + a.left - z.left, y: m.y + a.top - z.top };
    this.setHelp('go'); this.el.drag.src = tile.querySelector('img').src;
    this.hinting = this.tween(3, t => {
      const k = ease(Math.max(0, Math.min(1, (t - 0.12) / 0.6))), x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k;
      this.hand(x, y, t > 0.08 && t < 0.78); this.el.drag.hidden = t < 0.08 || t > 0.9; this.el.drag.style.transform = `translate(${x - 60}px, ${y - 60}px)`;
    }, () => this.endHelp());
  }
  setPhase(p) {
    this.endHelp(); this.phase = p; this.el.root.dataset.phase = p; this.choose(null);
    this.el.root.dataset.free = '';
    this.fillShelf(); this.showPlace();
  }

  left(type) { const b = this.boards.now; return b.plan.stock[type] - [...b.pieces.values()].filter(p => p.type === type).length - (this.held?.type === type ? 1 : 0); }
  fillShelf() {
    this.el.shelf.classList.toggle('many', this.phase === 'make' && !!this.state.train?.cars.length);
    if (this.phase === 'make') {
      const t = this.state.train, list = t ? Object.keys(TRAINS[t.kind].cars).filter(id => (id === 'coach') === !t.cars.length).map(id => ({ kind: t.kind, id })) : Object.keys(TRAINS).map(kind => ({ kind, id: '' })), key = c => c.kind + c.id;
      if ([...this.el.shelf.children].map(d => d.dataset.car).join() !== list.map(key).join()) this.el.shelf.innerHTML = list.map(c => `<div class="part" data-car="${key(c)}" data-kind="${c.kind}" data-id="${c.id}" role="img" aria-label="${this.carName(c)}"><img src="${this.thumbs[key(c)]}" alt="" draggable="false"></div>`).join('');
      for (const d of this.el.shelf.children) d.classList.toggle('none', !this.room);
      this.el.go.classList.toggle('ready', t?.cars.length > 1 && !this.held);
      this.el.go.classList.toggle('none', !t?.cars.length);
      return;
    }
    this.el.go.classList.remove('none');
    const b = this.boards.now;
    // the tiles stay while a finger holds one: Safari may lose a finger whose tile is taken out of the page
    const types = ['s', 'c', 'b'].filter(t => b.plan.stock[t]), tiles = () => [...this.el.shelf.children];
    if (tiles().map(d => d.dataset.piece).join() !== types.join()) this.el.shelf.innerHTML = types.map(t => `<div class="part" data-piece="${t}" role="img" aria-label="${PIECE_NAME[t]}"><img src="${this.thumbs[t]}" alt="" draggable="false"><span></span></div>`).join('');
    for (const d of tiles()) {
      const n = Math.max(0, this.left(d.dataset.piece));
      d.classList.toggle('none', !n); d.lastChild.innerHTML = '<i></i>'.repeat(n);
    }
    this.el.go.classList.toggle('ready', this.phase === 'build' && this.trace(b).done);
  }

  /* ---------- putting pieces ---------- */

  /* Why a piece cannot lie here, or false. */
  refused(type, c, r) {
    const { plan, fixed } = this.boards.now, key = cellKey(c, r);
    if (c < 0 || r < 0 || c >= RW || r >= RH || fixed.has(key) || plan.blocked.has(key) || c === plan.road) return true;
    return (c === plan.river) !== (type === 'b');
  }
  /* What is at a side of a cell, for `fitTurn`. skip: a piece that is about to go away. */
  around(c, r, skip) {
    const b = this.boards.now;
    return d => {
      const x = c + SIDE_C[d], y = r + SIDE_R[d], q = this.pieceAt(b, x, y);
      return q && q !== skip ? (pieceSides(q).includes((d + 2) % 4) ? 2 : 0) : this.refused('s', x, y) && this.refused('b', x, y) ? 0 : 1;
    };
  }
  fit(type, rot, c, r, keep, skip) {
    const { list, next } = this.trace(this.boards.now), last = list[list.length - 1];
    return fitTurn(type, rot, this.around(c, r, skip), { keep, train: last && next.c === c && next.r === r ? (last.b + 2) % 4 : -1 });
  }
  lay(type, rot, c, r) {
    const b = this.boards.now, key = cellKey(c, r), p = { type, rot, c, r, o: this.track({ type, rot }) };
    this.lift(key);
    p.o.position.copy(this.spot(c, r)); b.root.add(p.o); b.pieces.set(key, p);
    return p;
  }
  lift(key) {
    const b = this.boards.now, p = b.pieces.get(key);
    if (!p) return null;
    p.o.removeFromParent(); b.pieces.delete(key);
    return p;
  }

  point(e) { const a = this.el.desk.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top }; }
  aimRay(x, y) { this.ray.setFromCamera(new this.T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera); return this.ray.ray; }
  toGround(x, y, h = 0) { const r = this.aimRay(x, y), k = (h - r.origin.y) / r.direction.y; return k > 0 ? r.origin.clone().addScaledVector(r.direction, k) : null; }
  cellAt(v) { return { c: Math.round(v.x / RC + (RW - 1) / 2), r: Math.round(v.z / RC + (RH - 1) / 2) }; }
  toScreen(v) { const p = v.clone().project(this.camera); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }

  shelfDown(e) {
    if (this.yard) { this.yard.shelfDown(e); return; }
    this.idle = 0;
    if (!['build', 'make'].includes(this.phase) || e.button) return;
    this.endHelp();
    const tile = e.target.closest('.part');
    if (this.finger !== null || !tile) return;
    e.preventDefault();
    if (this.phase === 'make') { if (this.room) { this.finger = e.pointerId; this.takeCar({ kind: tile.dataset.kind, id: tile.dataset.id }, e); } return; }
    if (this.left(tile.dataset.piece) < 1) return;
    this.finger = e.pointerId;
    this.take(tile.dataset.piece, 0, e);
  }
  take(type, rot, e, from = null) {
    const o = this.track({ type, rot });
    o.visible = false; this.scene.add(o); this.choose(null);
    this.held = { type, rot, o, from, lift: e.pointerType === 'touch' ? 46 : 0, ...this.point(e) };
    this.el.drag.src = this.thumbs[type];
    Sound.pick(); this.fillShelf(); this.hover();
  }
  deskDown(e) {
    if (e.target.closest('button')) return;
    if (this.yard) { this.yard.deskDown(e); return; }
    this.idle = 0; this.endHelp();
    if (this.finger !== null || e.button || !this.phase) return;
    const knob = this.el.knobs.indexOf(e.target.closest('.knob'));
    if (knob >= 0) { if (this.sel) this.turnPiece(this.sel, knob ? 1 : -1); return; }
    this.finger = e.pointerId;
    this.press = { ...this.point(e), key: null };
    if (this.phase === 'make') this.press.car = this.carAt(this.press);
    if (this.phase !== 'build') return;
    const v = this.toGround(this.press.x, this.press.y, 0.1), k = v && this.cellAt(v);
    if (k && this.boards.now.pieces.has(cellKey(k.c, k.r))) this.press.key = cellKey(k.c, k.r);
  }
  move(e) {
    const p = this.point(e), d = this.press;
    this.idle = 0;
    if (this.held) { Object.assign(this.held, p); this.hover(); return; }
    if (d?.car >= 0 && d.car !== 1 && this.phase === 'make' && Math.hypot(p.x - d.x, p.y - d.y) > 10) {
      const was = this.state.train, i = d.car - 1; this.press = null; this.tweens.clear();
      this.remake(i < 0 ? null : { kind: was.kind, cars: was.cars.filter((_, k) => k !== i) });
      this.takeCar({ kind: was.kind, id: i < 0 ? '' : was.cars[i], at: i }, e, was);
      return;
    }
    if (d?.key && this.phase === 'build' && Math.hypot(p.x - d.x, p.y - d.y) > 10) {
      const q = this.lift(d.key); this.press = null;
      this.take(q.type, q.rot, e, q);
    }
  }
  /* Where the piece in the hand would lie. */
  target() {
    const h = this.held;
    if (h.x < -10 || h.x > this.w + 10 || h.y < -10) return null;
    const v = this.toGround(h.x, h.y - h.lift), k = v && this.cellAt(v);
    if (!k || this.refused(h.type, k.c, k.r)) return null;
    return { ...k, rot: h.from?.c === k.c && h.from.r === k.r ? h.rot : this.fit(h.type, h.rot, k.c, k.r, !!h.from) };
  }
  hover() {
    const h = this.held, inside = h.x > 0 && h.x < this.w && h.y > 0 && h.y < this.h, v = inside && this.toGround(h.x, h.y - h.lift, 0.35);
    h.o.visible = !!v; this.el.drag.hidden = !!v;
    const a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect();
    this.el.drag.style.transform = `translate(${h.x + a.left - z.left - 60}px, ${h.y + a.top - z.top - 60 - h.lift}px)`;
    if (h.car) { this.hoverCar(v); this.dirty = true; return; }
    h.to = this.target();
    if (v) {
      const k = this.cellAt(v);
      h.o.position.copy(v).setY(0.35 + (this.boards.now.plan.high.get(cellKey(k.c, k.r)) || 0) * HILL);      // over the hills, not through them
      if (h.to) { h.o.position.lerp(this.spot(h.to.c, h.to.r).setY(0.35), 0.7); if (h.type !== 'b') h.o.rotation.y = -h.to.rot * Math.PI / 2; }
    }
    if (h.to) { this.frame.position.copy(this.spot(h.to.c, h.to.r)).setY(0.02); this.scene.add(this.frame); } else this.frame.removeFromParent();
    this.dirty = true;
  }
  up(e) {
    this.finger = null;
    if (this.held) {
      if (e.type === 'pointerup') { Object.assign(this.held, this.point(e)); this.hover(); } else this.held.to = null;
      this.drop(); return;
    }
    const d = this.press; this.press = null;
    if (d && e.type === 'pointerup') this.tap(d);
  }
  drop() {
    if (this.held.car) { this.dropCar(this.held.x > 0 && this.held.x < this.w); return; }
    const h = this.held, to = h.to || (h.from && h.x > 0 && h.x < this.w && h.y > 0 && h.y < this.h ? h.from : null), over = h.x > 0 && h.x < this.w;
    this.endHold();
    if (!to) { if (over) Sound.bump(); this.fillShelf(); this.save(); this.leaveSoon(); return; }
    const p = this.lay(h.type, to.rot ?? h.rot, to.c, to.r);
    this.tween(0.16, t => { p.o.position.y = 0.35 * (1 - t); }, () => Sound.snap());
    this.choose(p); this.fillShelf(); this.save(); this.leaveSoon();
  }
  endHold() { this.held.o.removeFromParent(); this.held = null; this.frame.removeFromParent(); this.el.drag.hidden = true; this.dirty = true; }
  letGo() {
    if (this.yard) { this.yard.letGo(); return; }
    this.finger = null; this.press = null; this.endHelp();
    if (!this.held) return;
    const f = this.held.from, { car, was } = this.held;
    this.endHold();
    if (car) { if (was) this.remake(was); else this.showPlace(); return; }
    if (f) this.lay(f.type, f.rot, f.c, f.r);
  }

  /* Two round buttons at the bottom, off the track, turn the last piece: left counterclockwise, right clockwise.
     A light under the piece shows which one. A bridge has only one way to lie. */
  choose(p) {
    this.sel = p && p.type !== 'b' ? p : null;
    for (const k of this.el.knobs) k.hidden = !this.sel;
    if (this.sel) { this.chosen.position.copy(this.spot(p.c, p.r)).setY(0.02); this.scene.add(this.chosen); } else this.chosen.removeFromParent();
    this.dirty = true;
  }
  turnPiece(p, way) {
    const full = 2 * Math.PI, from = p.o.rotation.y, next = nextTurn(p, way, this.around(p.c, p.r));
    way = Math.sign(turnBy(p.rot, next, way)); p.rot = next;
    const to = -p.rot * Math.PI / 2, turn = from - way * (((from - to) * way % full + full) % full);
    Sound.pick(); p.spin && this.tweens.delete(p.spin);
    p.spin = this.tween(0.18, t => { p.o.rotation.y = from + (turn - from) * t; }, () => { p.o.rotation.y = to; });
    this.fillShelf(); this.save(); this.leaveSoon();
  }

  /* A touch: the train whistles, a piece turns, everything else says its name. */
  tap(p) {
    const T = this.T, a = this.aimRay(p.x, p.y), hit = new T.Vector3();
    if (this.cars.some(c => a.intersectSphere(new T.Sphere(c.o.position.clone().setY(0.65), 0.62), hit))) { const i = this.phase === 'make' ? this.carAt(p) : 0; if (i > 0) { Sound.click(); this.on.say(this.carName({ kind: this.state.train.kind, id: this.state.train.cars[i - 1] })); } else this.whistle(); return; }
    const b = this.boards.now, q = p.key && b.pieces.get(p.key);
    if (q && this.phase === 'build') {
      if (q.type === 'b') { this.tween(0.25, t => { q.o.position.y = 0.12 * Math.sin(Math.PI * t); }); Sound.click(); return; }
      this.choose(q); this.turnPiece(q, 1); return;
    }
    this.choose(null);
    let best = null, near = 1e9;
    for (const t of b.things) if (t.h && a.intersectSphere(new T.Sphere(t.at.clone().setY(t.h / 2).add(b.root.position), Math.max(0.5, t.h * 0.5)), hit)) { const d = hit.distanceTo(a.origin); if (d < near) { near = d; best = t; } }
    const v = this.toGround(p.x, p.y), k = v && this.cellAt(v);
    best ||= k && b.things.find(t => !t.h && t.c === k.c && t.r === k.r);
    if (best) this.on.say(best.name);
  }

  /* ---------- driving ---------- */

  go() {
    if (this.yard) { this.yard.go(); return; }
    if (this.phase === 'make') { this.depart(); return; }
    if (this.phase === 'build') this.ride();
    else if (this.phase !== 'ask') this.whistle();
  }
  ride() {
    const { now, before } = this.boards, way = this.trace(now);
    this.letGo(); this.tweens.clear();
    for (const p of now.pieces.values()) { p.o.position.y = 0; if (p.type !== 'b') p.o.rotation.y = -p.rot * Math.PI / 2; }
    this.setLine([[before, before?.list || []], [now, way.list]]);
    this.setPhase('ride'); this.whistle();
    if (way.done) { now.list = way.list; const first = this.line.findIndex(p => p.board === now && p.c === 7 && p.r === now.plan.rOut); this.drive(this.line[first].at + 0.75 * RC, () => this.arrive()); return; }
    // the track is not ready: up to its end, a wait, and back again
    this.drive(Math.max(this.home, this.lineLength - 0.82), () => {
      this.whistle();
      const { c, r } = way.next;
      if (c >= 0 && c < RW && r >= 0 && r < RH) { this.frame.position.copy(this.spot(c, r)).setY(0.02 + (now.plan.high.get(cellKey(c, r)) || 0) * HILL); this.scene.add(this.frame); }
      this.tween(1.5, () => {}, () => { this.frame.removeFromParent(); this.drive(this.home, () => this.begin(), 3); });
    });
  }
  arrive() {
    const b = this.boards.now, st = this.state;
    this.setPhase('station');
    Steam.play('release');
    Sound.snap(); this.on.joy();
    if (b.depot) { this.unload(b); return; }
    const seats = this.seats, all = seats.map((_, k) => k), inside = this.diesel;
    let at = 0.5;
    // some get off, by chance how many, three at most, but at least so many that everybody who waits finds a place
    const taken = all.filter(k => seats[k]), least = Math.max(0, b.people.length - (seats.length - taken.length)), off = [];
    for (let n = least + Math.floor(Math.random() * (Math.min(3, taken.length) - least + 1)); n > 0; n--) off.push(...taken.splice(Math.floor(Math.random() * taken.length), 1));
    off.sort((p, q) => p - q);
    off.forEach((k, i) => { at += this.hop(seats[k].o, b.root, b.stand.clone().add(new this.T.Vector3(0.52 - i * 0.28, 0.2, 0.42)), at); seats[k] = null; });
    if (off.length) at += 0.35;
    for (const p of b.people) { const k = all.filter(q => !seats[q]).sort((p, q) => q % 3 - p % 3 || p - q)[0]; seats[k] = p; at += this.hop(p.o, this.coaches[Math.floor(k / 3)], this.seat(k), at, inside); }
    b.people = [];
    const riders = seats.map(p => p && p.look);
    this.tween(at + 0.8, () => {}, () => {
      // from here on the next board is what is saved
      this.state = { ...this.fresh(st.level, st), n: st.n + 1, row: b.plan.rOut, riders, done: st.done + 1 };
      this.on.save({ ...this.state });
      this.tween(0.9, () => {}, () => this.goOn());
    });
  }
  goOn() { this.focus = null; if (this.state.done % TRAIN_STOP === 0) this.ask(); else this.travel(); }
  /* At the freight station: one wagon for the hose and one for the crane, by chance which (the owner's wish: not all, that takes too long).
     The engine needs room in front of it, so the next board comes first. */
  unload(b) {
    const st = this.state;
    this.state = { ...this.fresh(st.level, st), n: st.n + 1, row: b.plan.rOut, done: st.done + 1 };
    this.on.save({ ...this.state });
    this.focus = b.stand.x;
    this.dock(() => {
      const cell = this.line.find(p => p.board === b && p.c === 6 && p.r === b.plan.rOut), zero = cell.at + RC / 2 - this.spot(6, 0).x, stops = [];
      for (const use of ['hose', 'crane']) {
        const list = this.cars.filter(c => c.use === use).map(car => ({ car, to: zero + b.depot.places[use] + car.back })).filter(q => q.to <= this.lineLength - 0.82);
        if (list.length) stops.push(list[Math.floor(Math.random() * list.length)]);
      }
      stops.sort((p, q) => p.to - q.to);
      const next = () => {
        const q = stops.shift();
        if (q) { this.drive(q.to, () => b.depot.serve(q.car, next), 2.4); return; }
        this.state.empty = this.cars.flatMap((c, i) => i && !c.full ? [i - 1] : []);
        this.on.save({ ...this.state }); this.goOn();
      };
      next();
    });
  }
  /* A passenger jumps, after a wait, to a place in the wagon or on the platform; a farther jump goes higher, over hills and trees.
     inside: to the door of a closed wagon, and in. Gives back when the next one may jump. */
  hop(o, parent, to, wait, inside = false) {
    const far = o.getWorldPosition(new this.T.Vector3()).distanceTo(parent.localToWorld(to.clone())), sec = 0.55 + 0.07 * far, high = 0.7 + 0.22 * Math.max(0, far - 1.5), end = to.clone();
    if (inside) end.z = -0.34;
    this.tween(wait, () => {}, () => {
      Sound.pick(); parent.attach(o); o.visible = true;
      const from = o.position.clone();
      this.tween(sec, t => { o.position.lerpVectors(from, end, ease(t)); o.position.y += high * Math.sin(Math.PI * t); }, () => {
        Sound.click();
        if (inside) this.tween(0.25, t => { o.position.lerpVectors(end, to, t); }, () => { o.visible = false; });
      });
    });
    return 0.45;
  }
  /* The next board comes to the edge. */
  dock(end) {
    const { now, before } = this.boards, st = this.state, W = RW * RC;
    const next = this.boards.next = this.addBoard(planBoard({ seed: st.seed, level: st.level, rIn: st.row, n: st.n }), W);
    this.setLine([[before, before.list], [now, now.list], [next, next.plan.way.slice(0, 2).map(w => ({ ...w, len: RC }))]]);
    this.tween(1.1, t => { const k = 1 - ease(t); next.root.position.set(W + 7 * k, -4 * k, 0); }, () => { next.root.position.set(W, 0, 0); Sound.snap(); end(); });
  }
  /* The train drives on to the next board, which then lies in the middle. */
  travel() {
    const { now, before } = this.boards, W = RW * RC;
    this.setPhase('travel');
    const all = [...before.list, ...now.list].reduce((n, p) => n + p.len, 0), go = () => {
      const next = this.boards.next;
      this.whistle();
      this.drive(all + 1.45 * RC, () => {
        this.dropBoard(before);
        now.x = -W; now.root.position.x = -W; next.x = 0; next.root.position.x = 0;
        this.cam.x -= W; for (const p of this.puffs) p.o.position.x -= W;
        this.boards = { now: next, before: now };
        this.begin();
      });
    };
    if (this.boards.next) go(); else this.dock(go);
  }

  /* ---------- more, or stop? ---------- */

  ask() {
    this.setPhase('ask');
    this.stopSway = swayInTurn(this.el.more, this.on.say);
  }
  stopAsking() { this.stopSway?.(); this.stopSway = null; }
  answer(more) {
    if (this.phase !== 'ask') return;
    this.stopAsking();
    if (more) this.travel(); else this.on.home();
  }

  /* ---------- help ---------- */

  /* The help button shows the finished track, half transparent, until the next touch. With it comes a second button:
     one step is done by itself, slowly, and taken back, so that the child does it. Nothing of this is saved. */
  help() {
    if (this.yard) return;
    if (this.phase === 'make') { if (!this.held && this.finger === null) this.pointCar(); return; }
    if (this.phase !== 'build' || this.held || this.finger !== null) return;
    const on = this.helping === 'show', b = this.boards.now;
    this.endHelp(); this.idle = 0;
    if (on) return;
    this.choose(null);
    if (this.trace(b).done) { this.pointGo(); return; }
    this.setHelp('show');
    this.ghost = new this.T.Group(); b.root.add(this.ghost);
    for (const p of b.pieces.values()) if (!samePiece(b.plan.gaps.find(g => g.c === p.c && g.r === p.r), p)) p.o.visible = false;
    for (const g of b.plan.gaps) if (!samePiece(b.pieces.get(cellKey(g.c, g.r)), g)) { const o = seeThrough(this.K, this.track(g)); o.position.copy(this.spot(g.c, g.r)); this.ghost.add(o); }
  }
  setHelp(s) { this.helping = s; this.el.root.dataset.help = s; this.el.help.setAttribute('aria-pressed', s === 'show'); this.dirty = true; }
  endHelp() {
    if (!this.helping) return;
    this.setHelp(''); this.stopStep(); this.tweens.delete(this.hinting); this.hinting = null;
    this.ghost?.removeFromParent(); this.ghost = null;
    for (const p of this.boards.now.pieces.values()) p.o.visible = true;
    this.el.hand.hidden = true; if (!this.held) this.el.drag.hidden = true;
  }
  /* Takes everything back that a step has shown. */
  stopStep() {
    const d = this.demo;
    if (!d) return;
    this.demo = null; this.tweens.delete(this.hinting); this.hinting = null;
    d.o?.removeFromParent();
    for (const p of this.boards.now.pieces.values()) { p.o.visible = true; if (p.type !== 'b') p.o.rotation.y = -p.rot * Math.PI / 2; }
    this.el.hand.hidden = this.el.drag.hidden = true; this.frame.removeFromParent();
    for (const k of this.el.knobs) k.hidden = !this.sel;
    this.dirty = true;
  }
  hand(x, y, press) { this.el.hand.hidden = false; this.el.hand.style.opacity = 1; this.el.hand.style.transform = `translate(${x}px, ${y}px) scale(${press ? 0.86 : 1})`; }
  inRoot(el) { const a = el.getBoundingClientRect(), z = this.el.root.getBoundingClientRect(); return { x: a.left - z.left + a.width / 2, y: a.top - z.top + a.height / 2 }; }
  /* The track is ready: the hand shows the button that lets the train go. */
  pointGo() {
    const g = this.inRoot(this.el.go);
    this.setHelp('go');
    this.hinting = this.tween(2.6, t => this.hand(g.x - 90 * (1 - ease(Math.min(1, t * 2))), g.y, t > 0.6 && t < 0.78), () => this.endHelp());
  }
  step() {
    if (this.phase !== 'build' || this.held || this.demo || !this.helping) return;
    this.endHelp(); this.idle = 0;
    const b = this.boards.now, w = b.plan.gaps.find(g => !samePiece(b.pieces.get(cellKey(g.c, g.r)), g));
    if (!w || this.trace(b).done) { this.pointGo(); return; }
    this.setHelp('step');
    const d = this.demo = {}, here = b.pieces.get(cellKey(w.c, w.r)), a = this.el.desk.getBoundingClientRect(), z = this.el.root.getBoundingClientRect(), off = { x: a.left - z.left, y: a.top - z.top };
    const cell = p => { const m = this.toScreen(this.spot(p.c, p.r)); return { x: m.x + off.x, y: m.y + off.y }; }, to = cell(w), place = this.spot(w.c, w.r), moves = [];
    let o = here?.o, rot = here?.rot || 0;
    this.frame.position.copy(place).setY(0.02); this.scene.add(this.frame);
    if (here?.type !== w.type) {      // the piece comes from the shelf, or from a place where it does not belong
      const wrong = this.left(w.type) > 0 ? null : [...b.pieces.values()].find(p => p.type === w.type && !samePiece(b.plan.gaps.find(g => g.c === p.c && g.r === p.r), p));
      const from = wrong ? cell(wrong) : this.inRoot(this.el.shelf.querySelector(`[data-piece=${w.type}]`));
      const was = wrong?.rot || 0; rot = this.fit(w.type, was, w.c, w.r, !!wrong, wrong);
      if (here) here.o.visible = false;
      if (wrong) wrong.o.visible = false;
      o = d.o = this.track({ type: w.type, rot }); o.visible = false; b.root.add(o); this.el.drag.src = this.thumbs[w.type];
      const go = k => {
        const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, dx = x - off.x, dy = y - off.y, v = dx > 0 && dx < this.w && dy > 0 && dy < this.h && this.toGround(dx, dy, 0.35);
        this.hand(x, y, k > 0 && k < 1);
        o.rotation.y = -(k > 0.75 ? rot : was) * Math.PI / 2;      // near its place it turns to the track, as in the hand of the child
        o.visible = !!v; this.el.drag.hidden = !!v; this.el.drag.style.transform = `translate(${x - 60}px, ${y - 60}px)`;
        if (v) o.position.copy(v).lerp(place, k ** 16).setY(0.35 * Math.min(1, (1 - k) * 6));
      };
      moves.push([0.45, () => go(0), () => Sound.pick()], [1.5, t => go(ease(t))]);
      d.back = [0.8, t => go(1 - ease(t)), () => Sound.pick()];
    }
    // how often to turn it, and with which button; turns: where it lies after each touch, in quarters
    const side = this.around(w.c, w.r), tries = [1, -1].map(way => {
      const turns = [rot];
      for (let p = { type: w.type, rot }; !samePiece(p, w) && turns.length < 5;) { const q = nextTurn(p, way, side); turns.push(turns[turns.length - 1] + turnBy(p.rot, q, way)); p = { type: w.type, rot: q }; }
      return { way, turns };
    }), { way, turns } = tries[1].turns.length < tries[0].turns.length ? tries[1] : tries[0], times = turns.length - 1;
    moves.push([0.35, () => {}, () => { Sound.snap(); o.position.y = 0; }]);
    for (let i = 0; i < times; i++) {
      let p;
      moves.push([0.8, t => { this.hand(p.x, p.y, t > 0.35 && t < 0.65); const k = ease(Math.max(0, Math.min(1, (t - 0.45) / 0.4))); if (k && !d.heard) { d.heard = true; Sound.pick(); } o.rotation.y = -(turns[i] + (turns[i + 1] - turns[i]) * k) * Math.PI / 2; },
        () => { d.heard = false; for (const k of this.el.knobs) k.hidden = false; p = this.inRoot(this.el.knobs[way > 0 ? 1 : 0]); }]);
    }
    moves.push([1.3, () => {}, () => { this.el.hand.hidden = true; for (const k of this.el.knobs) k.hidden = true; }]);
    if (times) moves.push([0.5, t => { o.rotation.y = -(rot + (turns[times] - rot) * (1 - ease(t))) * Math.PI / 2; }]);
    if (d.back) moves.push(d.back);
    const next = () => {
      const m = moves.shift();
      if (!m) { this.stopStep(); this.setHelp('done'); return; }
      m[2]?.(); this.hinting = this.tween(m[0], m[1], next);
    };
    next();
  }

  /* ---------- every frame ---------- */

  tween(sec, step, end) { const t = { sec, step, end, at: 0 }; this.tweens.add(t); this.dirty = true; return t; }
  resize() {
    if (!this.renderer || !this.isOpen) return;
    if (this.yard) { this.yard.resize(); return; }
    const w = this.el.desk.clientWidth, h = this.el.desk.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    // as near as the whole board fits
    const X = RW * RC / 2, Z = RH * RC / 2 + 0.25, at = [[-X, 0, Z], [X, 0, Z], [-X, 1.3, -Z], [X, 1.3, -Z]].map(p => new this.T.Vector3(...p));
    let lo = 8, hi = 90;
    for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; this.look({ x: 0, z: 0.1, d }); if (at.every(p => { const q = p.clone().project(this.camera); return Math.abs(q.x) < 0.98 && Math.abs(q.y) < 0.95; })) hi = d; else lo = d; }
    this.whole = hi;
    this.goal = { x: 0, z: 0.1, d: hi }; if (this.cam) this.cam.d = Math.min(this.cam.d, hi); else this.cam = { ...this.goal };
    this.dirty = true;
  }
  /* While the train is put together: near enough to see it well, the whole of it in the picture. */
  get shedView() {
    const long = this.behind(this.most) + 1.6, a = this.along(this.home - long / 2 + 0.8);
    return { x: a.x + 0.1, z: a.z * 0.95, d: Math.min(this.whole, this.whole * (long + 1.2) / (RW * RC)) };
  }
  look({ x, z, d }) { this.camera.position.set(x + 0.04 * d, 0.8 * d, z + 0.6 * d); this.camera.lookAt(x, 0, z); this.camera.updateMatrixWorld(); }

  tick(now) {
    this.loop = requestAnimationFrame(t => this.tick(t));
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    if (this.lost || !this.w || !this.phase) { this.last = now; return; }
    if (this.yard) { this.last = now; this.yard.tick(dt, now); return; }
    const quiet = ['build', 'make'].includes(this.phase) && !this.held && !this.tweens.size && !this.dirty;
    if (quiet && now - this.last < 31) return;      // only the cars on the road move: 30 pictures a second are enough
    this.last = now;
    for (const t of [...this.tweens]) {
      if (!this.tweens.has(t)) continue;
      t.at = Math.min(1, t.at + dt / t.sec); t.step(t.at);
      if (t.at >= 1) { this.tweens.delete(t); t.end?.(); }
      this.dirty = true;
    }
    if (this.trip) {
      const p = this.trip, way = p.to - this.s, dir = Math.sign(way) || 1;
      this.v = Math.min(this.v + 2.6 * dt, p.top, Math.sqrt(2 * 2.4 * Math.abs(way)) + 0.12);
      const ds = Math.min(Math.abs(way), this.v * dt) * dir;
      this.s += ds; this.placeTrain(ds);
      this.chuff = this.diesel ? 0 : (this.chuff || 0) + Math.abs(ds);
      if (this.chuff > 0.62) {      // it works hard when it starts, and runs lightly later
        this.chuff = 0; this.beat = ((this.beat || 0) + 1) % 4;
        Steam.play('chuff' + this.beat, (1 - 0.4 * this.v / p.top) * (0.9 + 0.2 * Math.random()), 0.96 + 0.08 * Math.random());
        if (this.beat % 2) this.puff();
      }
      this.joint = (this.joint || 0) + Math.abs(ds);
      if (this.joint > RC) { this.joint -= RC; Steam.play('clack', 0.5 + 0.5 * this.v / p.top, 0.95 + 0.1 * Math.random()); }
      if (Math.abs(p.to - this.s) < 0.002) { this.trip = null; this.v = 0; p.end(); }
      this.dirty = true;
    }
    if (this.trip && this.diesel) {      // the engine growls deeper and louder while it pulls
      if (!Steam.playing.has(this.motor)) this.motor = Steam.play('motor', 0.05, 0.8, true);
      if (this.motor) Steam.set(this.motor, 0.55 + 0.45 * Math.min(1, this.v / 2), 0.8 + 0.5 * this.v / this.trip.top);
    } else if (this.motor) { Steam.stop('motor', 0.25); this.motor = null; }
    for (const p of this.puffs) if (p.age < p.life) {
      p.age += dt; const k = p.age / p.life, at = p.o.position;
      at.y += dt * 0.9; at.x += dt * p.x; at.z += dt * p.z;
      p.o.scale.setScalar(Math.max(0.001, 0.1 + (p.size - 0.1) * k) * (k > 0.7 ? (1 - k) / 0.3 : 1)); p.o.visible = k < 1; this.dirty = true;
    }
    for (const b of Object.values(this.boards)) if (b.cross) this.crossing(b, dt, now);

    const making = this.phase === 'make', e = this.cars[0]?.o.position || this.slot(), moving = ['ride', 'station', 'travel'].includes(this.phase);
    this.goal = making ? { ...this.shedView } : moving ? { x: (this.focus ?? e.x) + 0.6, z: e.z * 0.55, d: this.whole * 0.66 } : { x: 0, z: this.phase === 'ask' ? 0.9 : 0.1, d: this.whole };
    const k = 1 - Math.exp(-dt * (moving ? 2.2 : 3));
    for (const q in this.goal) { const d = this.goal[q] - this.cam[q]; if (Math.abs(d) > 2e-3) { this.cam[q] += d * k; this.dirty = true; } }

    if (['build', 'make'].includes(this.phase) && !this.held && !this.helping && !document.querySelector('dialog[open]')) { this.idle += dt; if (this.idle > 45) { this.idle = 0; wave(this.el.help); } }
    if (this.held || this.demo) { this.K.M.glow.opacity = 0.6 + 0.2 * Math.sin(now / 320); this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false;
    this.look(this.cam);
    this.sun.position.set(this.cam.x - 7, 15, this.cam.z + 9); this.sun.target.position.set(this.cam.x, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }
  /* The gates close before the train and open behind it; the cars wait. */
  crossing(b, dt, now) {
    const x = b.x + b.cross.x, near = this.cars.some(({ o }) => Math.hypot(o.position.x - x, o.position.z - b.cross.z) < 1.5), first = this.line.find(p => p.board === b && p.c === b.plan.road);
    const d = first ? first.at + RC / 2 - this.s : 1e9, back = this.cars[this.cars.length - 1]?.back || 0, coming = !!this.trip && (this.trip.to > this.s ? d > 0 && d < 6.5 && this.trip.to > first.at - 1.5 : d < 0 && -d < 6.5 + back && -d > back);
    const shut = near || coming || (d <= 0 && d > -back - 1);
    if (shut !== !!b.closed) { b.closed = shut; b.ding = 0; }
    b.shut += Math.sign((shut ? 1 : 0) - b.shut) * Math.min(dt * 1.6, Math.abs((shut ? 1 : 0) - b.shut));
    for (const g of b.gates) g.arm.rotation.z = 1.4 * (1 - ease(b.shut));
    if (b === this.boards.now || shut) {
      const on = shut && Math.floor(now / 400) % 2; this.K.M.alarm.emissiveIntensity = shut ? (on ? 2 : 0) : 0; this.K.M.alarm2.emissiveIntensity = shut ? (on ? 0 : 2) : 0;
      if (shut && this.trip && (b.ding -= dt) <= 0) { b.ding = 0.8; Sound.tone('sine', 988, 980, 0, 0.3, 0.05); }
    }
    const R = RH * RC / 2 + 0.1;
    for (const lane of [1, -1]) {
      const list = b.cars.filter(c => c.d === lane).sort((p, q) => q.q - p.q), start = -(R + b.cross.z * lane), end = R - b.cross.z * lane;
      list.forEach((c, i) => {
        let max = i ? list[i - 1].q - 1.25 : 1e9;
        if (shut && c.q <= -1.27) max = Math.min(max, -1.28);
        c.q = Math.max(c.q, Math.min(c.q + 1.5 * dt, max));
        if (c.q > end && list.every(o => o === c || o.q > start + 1.3)) c.q = start;
        c.o.position.z = b.cross.z + c.q * lane;
        c.o.scale.setScalar(Math.max(0.001, Math.min(1, (end - c.q) / 0.5, (c.q - start) / 0.5)));
      });
    }
    this.dirty = true;
  }
}
