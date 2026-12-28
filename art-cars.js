/* The vehicles of the coloring game, seen half from the front as in a coloring book for trucks (the owner's wish).
   An earlier try to draw this view by eye looked wrong, so here each vehicle is built from solid parts in space
   and seen by a camera: x is forward, y to the near side, z up. A part hides what was added before it, so parts
   go from far to near. Like art-cute.js this makes `look` of the pictures in PICTURES. */
{
  const { red, orange, yellow, lime, green, sky, blue, purple, pink, peach, brown, gray, black, white, word, lettersOf } = draw;
  const LINE = 11, THIN = 8, RAD = Math.PI / 180;
  let V, out, box, parts = [];
  const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / Math.hypot(...a));
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  /* ---------- the camera ---------- */
  const see = p => {
    const z = p[2] - V.zc, x = (-p[0] * V.ca + p[1] * V.sa) * V.flip, t = p[0] * V.sa + p[1] * V.ca, k = V.far / (V.far - t * V.cp - z * V.sp);
    const X = x * k, Y = -(z * V.cp - t * V.sp) * k;
    box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Y);
    return [X * V.s + V.x, Y * V.s + V.y];
  };
  const faces = (p, n) => dot(n, sub(V.cam, p)) > 0;
  const f1 = v => v.toFixed(1), d2 = (pts, close = true) => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + (close ? 'Z' : ''), d3 = (pts, close) => d2(pts.map(see), close);
  const put = (d, c = '', w = LINE) => out.push(`${c}<path d="${d}" stroke-width="${w}"/>`), thin = (d, w = THIN) => out.push(`<path d="${d}" fill="none" stroke-width="${w}"/>`);
  const line = (pts, w) => thin(d3(pts, false), w);
  /* several outlines as one shape */
  const melt = (list, c) => { const d = list.join(''); out.push(`<path d="${d}" fill="#000" stroke-width="${LINE * 2}"/>${c}<path d="${d}" stroke="none"/>`); };
  const hull = pts => {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = l => { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return [...half(p), ...half(p.reverse())];
  };

  /* where each part is, for tools/check-cars.html: it finds a part drawn over one that stands nearer */
  const note = pts => { const m = f => [0, 1, 2].map(i => f(...pts.map(q => q[i]))); parts.push({ lo: m(Math.min), hi: m(Math.max), hull: hull(pts.map(see)), at: out.length, who: V.tell ? new Error().stack.split('\n').slice(2, 6).map(l => (l.match(/:(\d+):(\d+)\)?$/) || []).slice(1).join(':')).join(' < ') : '' }); };

  /* ---------- flat shapes: [u, v, radius of the corner]; a radius below 0 is round without an edge ---------- */
  const round = list => list.flatMap((p, i) => {
    const r = Math.abs(p[2] || 0), a = list[(i + list.length - 1) % list.length], b = list[(i + 1) % list.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const bend = Math.abs(Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]))) / RAD, edge = bend > 28 && !(p[2] < 0);
    if (!r) return [[p[0], p[1], edge]];
    const ra = Math.min(r, la / 2.02) / la, rb = Math.min(r, lb / 2.02) / lb, A = [p[0] + (a[0] - p[0]) * ra, p[1] + (a[1] - p[1]) * ra], B = [p[0] + (b[0] - p[0]) * rb, p[1] + (b[1] - p[1]) * rb];
    return range(9, k => { const t = k / 8, u = 1 - t; return [u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1], edge && k === 4]; });
  });
  const rect = (u, v, w, h, r = 6) => [[u, v, r], [u + w, v, r], [u + w, v + h, r], [u, v + h, r]];
  const disc = (u, v, r, rv = r, a = 0, b = 360) => range(b - a === 360 ? 40 : 21, i => { const t = (a + (b - a) * i / (b - a === 360 ? 40 : 20)) * RAD; return [u + r * Math.cos(t), v + rv * Math.sin(t)]; });

  /* ---------- places in space: (u, v, w) -> point ---------- */
  const frame = (o, U, W, N) => (u, v, w = 0) => add(o, add(mul(U, u), add(mul(W, v), mul(N, w))));
  const SIDE = frame([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]), PLAN = frame([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), FRONT = frame([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]);
  const tilted = (x, z, a) => frame([x, 0, z], [Math.cos(a * RAD), 0, Math.sin(a * RAD)], [-Math.sin(a * RAD), 0, Math.cos(a * RAD)], [0, 1, 0]);
  const side = y => (u, v) => SIDE(u, v, y);
  /* a flat place on the front, along the line from A to B (each [x, z]); u is y, v the way up */
  const front = (A, B, out_ = 0) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]); return (u, v) => [A[0] + (B[0] - A[0]) * v / l + out_, u, A[1] + (B[1] - A[1]) * v / l]; };
  const on = (at, shape, c, w = THIN) => put(d3(round(shape).map(p => at(p[0], p[1]))), c, w);
  const wrap = (at, shape, c, w = THIN) => { const p = round(shape); put(d3(p.flatMap((q, i) => { const e = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(e[0] - q[0], e[1] - q[1]) / 5); return range(n, k => at(q[0] + (e[0] - q[0]) * k / n, q[1] + (e[1] - q[1]) * k / n)); })), c, w); };
  const mark = (at, pts, w) => line(pts.map(p => at(p[0], p[1])), w);
  /* words on a vehicle, plain black: on the near side they run from the front to the back, or the other way when it looks right */
  const text = (at, s, u, v, h, w = 9, dir = -V.flip) => {
    const k = h / 130, l = lettersOf(s), all = l.reduce((t, a) => t + a.w + 44, -44); let x = -all / 2;
    for (const a of l) { for (const p of a.lines) mark(at, p.map(q => [u + dir * (x + q[0]) * k, v + (130 - q[1]) * k]), w); x += a.w + 44; }
  };

  /* ---------- solid parts ---------- */
  /* an outline pushed through from w = a to b. inset(u, v): how much narrower it is there; one: only its outer line;
     wheels: [their x, radius, width, looks]: they stand inside, seen through round holes in the near side */
  const solid = (shape, a, b, c, { at = SIDE, inset = () => 0, one = 0, top, skip, wheels } = {}) => {
    let p = round(shape); const area = p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - q[1] * r[0]; }, 0); if (area < 0) p = p.reverse();
    const n = p.length, near = p.map(q => at(q[0], q[1], b - inset(q[0], q[1]))), far = p.map(q => at(q[0], q[1], a + inset(q[0], q[1]))), o = at(0, 0, 0); note([...near, ...far]);
    const seen = p.map((q, i) => { const r = p[(i + 1) % n], N = sub(at(r[1] - q[1], q[0] - r[0], 0), o); return faces(lerp(near[i], far[(i + 1) % n], 0.5), N) && !skip?.(q, r); });
    const caps = [[near, 1], [far, -1]].filter(([q, s]) => faces(q[0], mul(sub(at(0, 0, 1), o), s)));
    if (one) { melt([...range(n, i => d2(hull([near[i], near[(i + 1) % n], far[i], far[(i + 1) % n]].map(see)))), ...caps.map(([q]) => { const s = q.map(see), t = s.reduce((k, e, i) => { const r = s[(i + 1) % n]; return k + e[0] * r[1] - e[1] * r[0]; }, 0); return d2(t < 0 ? s.reverse() : s); })], c); return near; }
    if (wheels) {
      const [xs, R, wide, look] = wheels, r = R * 1.17, hole = (x, z0) => { const a = Math.asin(Math.max(-1, Math.min(1, (z0 - R) / r))) / RAD; return disc(x, R, r, r, a, 180 - a); };
      const i = p.findIndex((q, k) => { const e = p[(k + 1) % n]; return q[0] < e[0] && q[0] <= Math.min(...xs) && e[0] >= Math.max(...xs); }), z0 = (p[i][1] + p[(i + 1) % n][1]) / 2, y = (u, v) => at(u, v, b - inset(u, v));
      for (const x of xs) put(d3(hole(x, z0).map(q => y(q[0], q[1]))), black);
      nearWheels(xs, R, b - 1, wide, look);
      const cut = xs.slice().sort((a, b) => a - b).flatMap(x => hole(x, z0).reverse());
      near.cut = [...near.slice(0, i + 1), ...cut.map(q => y(q[0], q[1])), ...near.slice(i + 1)];
    }
    let start = seen.findIndex((s, i) => s && (!seen[(i + n - 1) % n] || p[i][2])); if (start < 0) start = 0;
    let run = [];
    const flush = () => { if (run.length) put(d3([...run.map(i => near[i]), near[(run[run.length - 1] + 1) % n], far[(run[run.length - 1] + 1) % n], ...run.slice().reverse().map(i => far[i])]), top || c); run = []; };
    for (let k = 0; k < n; k++) { const i = (start + k) % n; if (run.length && (p[i][2] || !seen[i])) flush(); if (seen[i]) run.push(i); }
    flush();
    for (const [q] of caps) put(d3(q.cut || q), c);
    return near;
  };
  const brick = (x0, x1, y0, y1, z0, z1, c, r = 5, o) => solid(rect(x0, z0, x1 - x0, z1 - z0, r), y0, y1, c, o);
  const ringOf = (o, axis, r) => { const a = unit(axis), u = unit(cross(a, Math.abs(a[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(a, u); return t => add(o, add(mul(u, r * Math.cos(t * RAD)), mul(v, r * Math.sin(t * RAD)))); };
  /* turned on a lathe: rings of [way along the axis, radius]; gives places on its skin and lines around it */
  const lathe = (o, axis, rings, c, { bands = [], ends = 1 } = {}) => {
    const A = unit(axis), at = t => add(o, mul(A, t)), circle = ([t, r]) => { const q = ringOf(at(t), A, Math.max(r, 0.01)); return range(48, i => q(i * 7.5)); }, cs = rings.map(circle); note(cs.flat());
    melt(cs.slice(1).map((q, i) => d2(hull([...cs[i], ...q].map(see)))), c);
    const rad = t => { for (let i = 1; i < rings.length; i++) if (t <= rings[i][0]) { const [a, b] = [rings[i - 1], rings[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); } return rings[rings.length - 1][1]; };
    const zero = ringOf([0, 0, 0], A, 1), U = zero(0), W = zero(90), skin = (t, a) => { const k = Math.max(0.01, rad(t)), c = Math.cos(a * RAD) * k, q = Math.sin(a * RAD) * k; return [o[0] + A[0] * t + U[0] * c + W[0] * q, o[1] + A[1] * t + U[1] * c + W[1] * q, o[2] + A[2] * t + U[2] * c + W[2] * q]; };
    const shown = (t, a) => { const e = 1, p = skin(t, a), N = cross(sub(skin(t, a + 1), p), sub(skin(t + e, a), skin(t - e, a))), m = sub(p, at(t)); return faces(p, dot(N, m) < 0 ? mul(N, -1) : N); };
    const path = list => { let run = []; const end = () => { if (run.length > 1) line(run); run = []; }; for (const [t, a] of list) shown(t, a) ? run.push(skin(t, a)) : end(); end(); };
    const around = t => { let s = range(72, i => i * 5); const see_ = s.map(a => shown(t, a)), k = see_.findIndex((v, i) => v && !see_[(i + 71) % 72]); if (k > 0) s = [...s.slice(k), ...s.slice(0, k + 1)]; path(s.map(a => [t, a])); };
    bands.forEach(around);
    if (ends) for (const [i, s] of [[0, -1], [rings.length - 1, 1]]) if (rings[i][1] > 3 && faces(at(rings[i][0]), mul(A, s))) put(d3(cs[i]), c);
    return { skin, path, around, patch: (list, col, w) => on(skin, list, col, w), shown };
  };
  /* the angle at which the skin of a turned part looks most into a direction */
  const aim = (l, t, to) => { const m = mul(add(l.skin(t, 0), l.skin(t, 180)), 0.5); return range(180, i => i * 2).reduce((b, a) => { const d = dot(sub(l.skin(t, a), m), to); return d > b[1] ? [a, d] : b; }, [0, -1e9])[0]; };
  const rod = (a, b, r, c, r2 = r) => lathe(a, sub(b, a), [[0, r], [Math.hypot(...sub(b, a)), r2]], c);
  /* a bent pipe */
  const pipe = (pts, r, c) => { const d = pts.map(q => { const x = unit([V.ca, -V.sa, 0]), y = cross(x, unit(V.cam)); return range(24, i => add(q, add(mul(x, r * Math.cos(i * 15 * RAD)), mul(y, r * Math.sin(i * 15 * RAD))))); }); note(d.flat()); melt(d.slice(1).map((q, i) => d2(hull([...d[i], ...q].map(see)))), c); };
  /* a hydraulic cylinder from a to b: the bright rod slides in the thicker barrel, a pin at each end */
  const piston = (a, b, r) => { pipe([lerp(a, b, 0.5), b], r * 0.45, white); pipe([a, lerp(a, b, 0.58)], r, gray); for (const q of [a, b]) pipe([q, add(q, [0, 4, 0])], r * 0.8, gray); };
  const heap = (x, y, k) => lathe([x, y, 0], [0, 0, 1], range(13, i => [i * 4.8 * k, 4 + 62 * k * Math.pow(1 - i / 12, 0.62)]), brown, { ends: 0 });      // of earth
  const ball = (o, r, c) => lathe(add(o, [0, 0, -r]), [0, 0, 1], range(17, i => [r - r * Math.cos(i * 11.25 * RAD), r * Math.sin(i * 11.25 * RAD)]), c, { ends: 0 });

  /* ---------- parts of vehicles ---------- */
  const wheel = (x, y, r, w, { rim = gray, plain, tread = 0, z = r } = {}) => {
    const o = [x, y, z], disk = (q, dy = 0) => range(48, i => [x + q * Math.cos(i * 7.5 * RAD), y + dy, z + q * Math.sin(i * 7.5 * RAD)]);
    note([...disk(r), ...disk(r, -w)]); put(d2(hull([...disk(r), ...disk(r, -w)].map(see))), black);
    if (tread) for (let i = 0; i < tread; i++) { const a = i * 360 / tread * RAD, n = [Math.cos(a), 0, Math.sin(a)], p = add([x, y - w / 2, z], mul(n, r)); if (faces(p, n)) line([[p[0], y, p[2]], [p[0] - n[2] * r * 0.12, y - w, p[2] + n[0] * r * 0.12]]); }
    put(d3(disk(r)), black);
    if (plain) return;
    put(d3(disk(r * 0.62)), rim); put(d3(disk(r * 0.24)), white, THIN);
    if (r > 26) for (let i = 0; i < 5; i++) { const a = (i * 72 + 18) * RAD; out.push(`<path d="${d3(disc(x + r * 0.43 * Math.cos(a), z + r * 0.43 * Math.sin(a), r * 0.05).map(q => SIDE(q[0], q[1], y)))}" fill="#000" stroke-width="3"/>`); }
  };
  const farWheels = (xs, r, W, w, o) => xs.slice().sort((a, b) => a - b).forEach(x => wheel(x, -W + w, r, w, { ...o, plain: 1 }));
  const nearWheels = (xs, r, W, w, o) => xs.slice().sort((a, b) => a - b).forEach(x => wheel(x, W, r, w, o));
  const lamp = (at, u, v, r, c = yellow) => { on(at, disc(u, v, r), white, THIN); on(at, disc(u, v, r * 0.62), c, 6); };
  const grille = (at, u, v, w, h, n = 3, c = gray) => { on(at, rect(u, v, w, h, 6), c, THIN); for (let i = 1; i <= n; i++) mark(at, [[u + 5, v + h * i / (n + 1)], [u + w - 5, v + h * i / (n + 1)]], 6); };
  const mirror = (x, y, z, s = 1, c = black) => { line([[x - 3, y - 8, z - 12 * s], [x, y + 5, z - 12 * s]], 9); solid(rect(x - 6 * s, z - 19 * s, 13 * s, 40 * s, 5), y, y + 19 * s, c); };
  const beacon = (x, z, W, c1 = red, c2 = blue) => { brick(x - 9, x + 9, -W, W, z, z + 6, gray, 2); brick(x - 8, x + 8, -W + 2, -4, z + 6, z + 24, c1, 7); brick(x - 8, x + 8, 4, W - 2, z + 6, z + 24, c2, 7); };
  const cone = (x, y, s = 1) => { brick(x - 20 * s, x + 20 * s, y - 20 * s, y + 20 * s, 0, 6 * s, orange, 2); const l = lathe([x, y, 6 * s], [0, 0, 1], [[0, 15 * s], [50 * s, 4 * s]], orange); for (const [a, b] of [[14, 28]]) { const e = range(31, i => -20 + i * 7.5); l.around(a * s); l.around(b * s); } };
  const stone = (x, y, r) => solid([[x - r, 0, 2], [x - r * 0.8, r * 0.7, 6], [x + r * 0.1, r * 1.05, 6], [x + r * 0.9, r * 0.6, 6], [x + r, 0, 2]], y - r * 0.6, y + r * 0.6, gray, { inset: (u, v) => v * 0.3 });
  /* the ground: a line behind the wheels, broken by what stands on it */
  const ground = (x0, x1, y = 0) => line([[x0, y, 0], [x1, y, 0]], THIN);

  /* a truck cab with a flat face */
  const flatCab = (x1, len, W, z0, z1, c, o = {}) => {
    const x0 = x1 - len, zm = z0 + (z1 - z0) * 0.5, A = [x1, z0 + 4], M = [x1, zm], B = [x1 - 16, z1 - 6];
    solid([[x1, z0, 5], [x1, zm, -10], [x1 - 17, z1, 16], [x0, z1, 8], [x0, z0, 3]], -W, W, c, { wheels: o.wheels });
    const up = front(M, B), low = front(A, M), h = Math.hypot(16, z1 - 6 - zm), l = zm - z0 - 4, S = side(W);
    on(up, rect(-W + 9, 5, 2 * W - 18, h - 18, 11), sky, LINE); mark(up, [[-10, 7], [-34, 26]]); mark(up, [[28, 7], [4, 26]]);
    grille(low, -W * 0.5, l * 0.34, W, l * 0.5, 3); for (const s of [-1, 1]) lamp(low, s * W * 0.76, l * 0.55, W * 0.17);
    const wx = x1 - 22, wl = len - 34;
    on(S, [[wx, zm + 4, 6], [wx - 11, z1 - 16, 9], [wx - wl, z1 - 16, 7], [wx - wl, zm + 4, 6]], sky, LINE);
    mark(S, [[wx - wl - 6, z1 - 8], [wx - wl - 6, z0 + 6]]); on(S, rect(wx - wl + 2, zm - 16, 16, 7, 3), gray, 6);
    solid(rect(x1 - 12, z0 - 14, 24, 26, 6), -W - 3, W + 3, gray); const bf = front([x1 + 12, z0 - 14], [x1 + 12, z0 + 12]); for (const s of [-1, 1]) on(bf, rect(s * W * 0.72 - 9, 8, 18, 10, 4), orange, 6);
    mirror(x1 - 6, W + 2, zm + 24, 1);
  };
  /* a car: s0 the shape of its lower half, s1 of the cabin */
  const sedan = (c, o = {}) => {
    const W = 88, R = 39, xs = [118, -122], tuck = u => u > 130 ? ((u - 130) / 70) ** 2 * 17 : u < -160 ? ((-160 - u) / 45) ** 2 * 12 : 0;
    farWheels(xs, R, W, 30);
    solid([[196, 28, 8], [203, 62, -16], [186, 90, -26], [92, 108, -20], [-150, 112, -10], [-204, 104, -18], [-204, 28, 10]], -W, W, c, { inset: u => tuck(u), wheels: [xs, R, 28, { rim: o.rim }] });
    const slope = 0.3, zb = 107, A = [92, zb], B = [32, 170], top = u => (u - zb) * slope;
    solid([[92, zb, -4], [32, 172, -20], [-88, 174, -26], [-152, zb, -4]], -W + 6, W - 6, o.roof || c, { inset: (u, v) => top(v) });
    const F = front(A, B), l = Math.hypot(60, 63); on(F, [[-71, 6, 9], [71, 6, 9], [58, l - 10, 9], [-58, l - 10, 9]], sky, LINE); mark(F, [[-6, 9], [-34, 26]]); mark(F, [[36, 9], [8, 26]]);
    const S = (u, v) => SIDE(u, v, W - 6 - top(v)); on(S, [[74, 113, 7], [26, 162, 9], [-20, 163, 5], [-20, 113, 5]], sky, LINE); on(S, [[-31, 113, 5], [-31, 163, 5], [-82, 163, 11], [-132, 113, 7]], sky, LINE);
    const D = (u, v) => SIDE(u, v, W - tuck(u)); 
    mark(D, [[-25, 110], [-25, 36]]); mark(D, [[66, 107], [66, 36], [-72, 36]]); on(D, rect(-16, 88, 20, 8, 4), white, 6); on(D, rect(-68, 88, 20, 8, 4), white, 6);
    const N = front([199, 32], [202, 74]); grille(N, -36, 14, 72, 24, 2); for (const s of [-1, 1]) lamp(N, s * 53, 30, 14);
    solid([[192, 18, 5], [214, 20, 6], [214, 40, 6], [192, 42, 5]], -W + 10, W - 10, gray); if (o.plate !== 0) on(front([214, 20], [214, 40]), rect(-17, 3, 34, 14, 3), white, 6);
    mark((u, v) => [198 - v * 2.6, u, 88 + v * 0.46], [[-44, 8], [-52, 38]]); mark((u, v) => [198 - v * 2.6, u, 88 + v * 0.46], [[44, 8], [52, 38]]);
    mirror(60, W - 4, 122, 0.8, c);
    o.more?.(D, S);
  };

  const PICS = {
    'car': () => { ground(330, -330); sedan(red); },
    'police-car': () => { ground(330, -330); sedan(white, { more: D => { on(D, [[60, 104, 3], [60, 42, 3], [-68, 42, 3], [-68, 106, 3]], blue); text(D, 'POLICE', -4, 60, 26, 8); beacon(-28, 173, 50); } }); cone(270, 150, 0.9); },
    'dump-truck': () => {
      const W = 84, R = 46, xs = [150, -98, -204]; ground(330, -360); farWheels(xs, R, W, 36, { tread: 16 }); brick(-270, 200, -44, 44, 50, 78, gray);
      brick(20, 60, 30, W - 6, 34, 76, gray, 10);
      /* the bed, its load and the shield over the cab */
      solid([[-262, 176, 40], [-190, 236, 60], [-90, 262, 70], [10, 214, 50], [30, 170, 10]], -W + 6, W - 6, brown, { one: 1, inset: (u, v) => Math.max(0, v - 172) * 0.62 });
      nearWheels([-98, -204], R, W + 4, 38, { rim: yellow, tread: 16 }); 
      const bed = [[44, 88, 4], [48, 186, 4], [-280, 186, 4], [-262, 88, 8]]; solid(bed, -W - 6, W + 6, yellow, { skip: (q, r) => q[1] > 180 && r[1] > 180 });
      solid([[-262, 180, 40], [-190, 236, 60], [-90, 262, 70], [-10, 214, 50], [24, 180, 10]], -W + 4, W - 4, brown, { one: 1, inset: (u, v) => Math.max(0, v - 178) * 0.6 });
      
      const S = side(W + 6); solid([[46, 178, 4], [48, 194, 4], [-288, 194, 4], [-286, 178, 4]], W - 2, W + 10, yellow); for (const x of [-222, -160, -98, -36]) solid(rect(x, 92, 16, 86, 2), W + 6, W + 13, yellow); 
      solid([[26, 186, 3], [26, 232, 3], [50, 232, 3], [50, 186, 3]], -W - 8, W + 10, yellow);
      /* the cab with its hood */
      const cw = W - 6; solid([[128, 60, 3], [128, 132, 3], [106, 200, 14], [54, 200, 10], [54, 60, 3]], -cw, cw, yellow);
      const F = front([128, 132], [107, 198]); on(F, rect(-cw + 9, 5, 2 * cw - 18, 52, 9), sky, LINE); mark(F, [[-8, 8], [-32, 26]]); mark(F, [[30, 8], [6, 26]]);
      const C = side(cw); on(C, [[116, 134, 5], [100, 188, 8], [64, 188, 6], [64, 134, 5]], sky, LINE); on(C, rect(66, 114, 18, 8, 4), gray, 6);
      solid([[26, 214, 3], [150, 214, 4], [150, 230, 4], [26, 232, 3]], -W - 8, W + 10, yellow);
      solid([[232, 54, 6], [232, 88, 10], [206, 106, 20], [120, 106, 16], [96, 60, 6]], -W - 4, -cw + 26, yellow);
      solid([[226, 62, 5], [228, 122, 12], [126, 138, 3], [126, 62, 3]], -cw + 8, cw - 8, yellow, { inset: u => Math.max(0, u - 120) * 0.05 }); const G = front([226, 64], [228, 122]); grille(G, -42, 8, 84, 44, 4);
      
      solid([[232, 54, 6], [232, 88, 10], [206, 108, 20], [120, 108, 20], [96, 60, 6]], cw - 26, W + 4, yellow, { wheels: [[150], R, 34, { rim: yellow, tread: 16 }] });
      const L = front([232, 56], [232, 90]); lamp(L, W - 14, 18, 11); lamp(L, -W + 14, 18, 11);
      solid(rect(222, 34, 24, 26, 5), -W - 6, W + 6, gray); for (const y of [-40, 40]) on(front([246, 34], [246, 60]), rect(y - 12, 7, 24, 12, 4), white, 6); mirror(120, cw + 4, 152, 1.1);
      cone(320, 170, 1); cone(-250, 190, 0.9);
    },
    'fire-truck': () => {
      const W = 80, R = 40, xs = [152, -96, -190]; ground(340, -360); farWheels(xs, R, W, 32);
      brick(-262, 100, -W, W, 40, 184, red, 4, { wheels: [[-96, -190], R, 28] }); const S = side(W);
      for (const x of [-250, -176, -102]) { on(S, rect(x, 100, 64, 64, 4), white); for (const z of [116, 132, 148]) mark(S, [[x + 6, z], [x + 58, z]], 6); }
      on(S, rect(-28, 58, 116, 106, 4), gray); for (const [u, v] of [[-4, 144], [30, 144], [64, 144]]) on(S, disc(u, v, 11), white, 6); for (const [u, v] of [[8, 104], [54, 104]]) { on(S, disc(u, v, 17), yellow, 7); on(S, disc(u, v, 6), white, 6); } on(S, rect(-16, 64, 92, 16, 4), white, 6);
      mark(S, [[-254, 92], [-34, 92]]);
      /* the ladder */
      for (const y of [8, 60]) { rod([-240, y, 192], [-240, y, 206], 4, gray); if (y === 8) solid(rect(-280, 204, 420, 13, 5), y - 5, y + 5, gray); } for (let i = 0; i < 7; i++) solid(rect(-256 + i * 60, 207, 16, 7, 3), 13, 55, gray); solid(rect(-280, 204, 420, 13, 5), 55, 65, gray);
      flatCab(204, 108, W, 44, 188, red, { wheels: [[152], R, 28] }); beacon(150, 188, 58, red, red); 
      /* a hydrant and the hose */
      lathe([310, 160, 0], [0, 0, 1], [[0, 22], [8, 22], [8.1, 15], [46, 15], [46.1, 20], [52, 20], [60, 15], [68, 5]], yellow, { bands: [8, 46, 52] }); rod([310, 172, 32], [310, 186, 32], 9, yellow);
    },
    'garbage-truck': () => {
      const W = 82, R = 41, xs = [160, -70, -164]; ground(340, -360); farWheels(xs, R, W, 32); brick(-230, 120, -60, 60, 44, 70, gray);
      solid([[-222, 60, 6], [-300, 74, 14], [-306, 168, 20], [-262, 224, 14], [-214, 228, 3], [-214, 60, 2]], -W - 2, W + 2, green); const T = side(W + 2); on(T, [[-236, 92, 8], [-284, 98, 14], [-286, 160, 14], [-250, 200, 10], [-236, 200, 8]], lime); 
      solid([[96, 66, 3], [96, 210, 16], [70, 230, 16], [-218, 230, 6], [-218, 66, 3]], -W, W, green, { wheels: [[-70, -164], R, 28] }); const S = side(W);
      for (const x of [-206, -144, -82, -20, 42]) solid(rect(x, 98, 15, 124, 2), W, W + 7, green); { const n = 0; on(side(W + 1), disc(-54 + 0, 150, 40), white, THIN); for (let i = 0; i < 3; i++) { const a = i * 120 + 90, p = (r, b) => [-54 + r * Math.cos((a + b) * RAD), 150 + r * Math.sin((a + b) * RAD)]; on(side(W + 1), [p(27, 38), p(27, -4), p(33, -4), p(20, -34), p(9, -4), p(15, -4), p(15, 38)], green, 6); } }
      flatCab(210, 104, W, 46, 196, orange, { wheels: [[160], R, 28] }); beacon(158, 196, 26, orange, orange);
      for (const [x, y, c] of [[-262, 164, blue], [-186, 176, blue]]) { solid([[x - 26, 6, 4], [x - 32, 78, 3], [x + 32, 78, 3], [x + 26, 6, 4]], y - 26, y + 26, c, { inset: (u, v) => (78 - v) * 0.08 }); solid([[x - 38, 78, 3], [x - 36, 92, 6], [x + 36, 92, 6], [x + 38, 78, 3]], y - 32, y + 32, c); for (const k of [-12, 0, 12]) mark(side(y + 24), [[x + k * 0.9, 18], [x + k, 66]], 6); wheel(x + 20, y + 28, 9, 8, { plain: 1 }); }
    },
    'cement-mixer': () => {
      const W = 80, R = 42, xs = [164, -84, -180]; ground(340, -380); farWheels(xs, R, W, 32, { tread: 14 }); brick(-262, 210, -48, 48, 52, 82, gray);
      rod([-262, 0, 126], [-340, 0, 60], 13, gray, 17); brick(-250, -214, -40, 40, 80, 170, gray); solid([[-268, 236, 6], [-222, 226, 6], [-236, 176, 6], [-262, 176, 6]], -40, 40, gray);
      const a = [Math.cos(12 * RAD), 0, -Math.sin(12 * RAD)], d = lathe([-246, 0, 206], a, [[0, 34], [8, 40], [110, 86], [128, 91], [196, 91], [214, 86], [306, 44], [314, 36]], white, { bands: [112, 212] });
      for (const k of [0, 120, 240]) for (const s of [0, 44]) d.path(range(100, i => [112 + i, k + s + i * 1.25]));
      brick(58, 92, -36, 36, 80, 150, gray); rod([20, 52, 104], [76, 52, 104], 17, sky);
      for (const x of [-216, -118]) solid([[x - 14, 80, 2], [x - 5, 130, 4], [x + 5, 130, 4], [x + 14, 80, 2]], 40, 52, gray); solid([[-52, 76, 4], [-52, 94, 14], [-216, 94, 14], [-216, 76, 4]], 48, W + 2, gray);
      flatCab(214, 108, W, 46, 192, blue, { wheels: [[164], R, 28, { rim: orange, tread: 14 }] }); nearWheels([-84, -180], R, W + 2, 32, { rim: orange, tread: 14 }); cone(330, 150, 1); cone(250, 200, 1); for (const [x, z] of [[-202, 0], [-160, 0], [-181, 20]]) brick(x - 19, x + 19, 160, 196, z, z + 20, red, 2);
    },
    'ambulance': () => {
      const W = 80, R = 38, xs = [136, -134]; ground(320, -320); farWheels(xs, R, W, 30); brick(-222, 70, -W - 2, W + 2, 40, 200, white, 8, { wheels: [[-134], R, 26] }); const S = side(W + 2);
      on(S, rect(-214, 82, 270, 20, 2), red); text(S, 'AMBULANCE', -10, 56, 17, 7); { const x = -40, z = 150, a = 11, b = 34; on(S, disc(x, z, 42), white, THIN); on(S, [[x - a, z - b], [x + a, z - b], [x + a, z - a], [x + b, z - a], [x + b, z + a], [x + a, z + a], [x + a, z + b], [x - a, z + b], [x - a, z + a], [x - b, z + a], [x - b, z - a], [x - a, z - a]], blue); }
      on(S, rect(-198, 122, 78, 50, 8), sky, LINE); mark(S, [[-104, 194], [-104, 106]]);
      beacon(50, 200, 66, red, red);
      solid([[204, 38, 8], [208, 84, -14], [190, 106, -20], [126, 118, -4], [92, 180, -16], [60, 182, 3], [60, 38, 2]], -W + 2, W - 2, white, { inset: u => u > 150 ? ((u - 150) / 58) ** 2 * 11 : 0, wheels: [[136], R, 26] });
      const F = front([124, 121], [94, 176]); on(F, rect(-W + 12, 3, 2 * W - 24, 54, 10), sky, LINE); mark(F, [[-6, 7], [-32, 24]]); mark(F, [[36, 7], [10, 24]]); const C = side(W - 2); on(C, [[118, 120, 6], [88, 168, 8], [70, 168, 5], [70, 120, 5]], sky, LINE); mark(C, [[122, 112], [122, 88]]); on(C, rect(76, 100, 18, 7, 3), gray, 6);
      const N = front([204, 44], [208, 84]); grille(N, -30, 10, 60, 26, 2); for (const s of [-1, 1]) lamp(N, s * 50, 24, 13); solid(rect(196, 24, 24, 24, 6), -W + 6, W - 6, gray); mirror(112, W, 132, 0.9, white);
    },
    'bus': () => {
      const W = 82, R = 42, xs = [178, -150]; ground(360, -380); farWheels(xs, R, W, 32); 
      solid([[132, 44, 3], [132, 140, 4], [118, 214, 18], [-286, 214, 18], [-290, 44, 8]], -W, W, yellow, { wheels: [[-150], R, 28] }); const S = side(W);
      for (let i = 0; i < 6; i++) on(S, rect(-270 + i * 56, 146, 45, 48, 6), sky, LINE); on(S, [[72, 58, 4], [72, 194, 6], [112, 194, 9], [122, 146, 4], [122, 58, 4]], yellow); on(S, [[80, 132, 4], [80, 186, 5], [108, 186, 6], [114, 132, 4]], sky, LINE);
      on(S, rect(-284, 124, 348, 11, 1), black, 6); on(S, rect(-284, 78, 348, 11, 1), black, 6); text(S, 'SCHOOL BUS', -100, 93, 25, 8);
      const F = front([132, 142], [119, 210]); on(F, rect(-W + 10, 4, 2 * W - 20, 46, 9), sky, LINE); mark(F, [[0, 5], [0, 49]]); for (const y of [-58, -34, 34, 58]) on(F, disc(y, 60, 6), y < 0 ? red : orange, 6);
      const fender = (a, b) => solid([[240, 46, 6], [240, 78, 12], [214, 100, 24], [142, 100, 24], [122, 48, 6]], a, b, yellow, b > 0 ? { wheels: [[178], R, 24] } : {}); fender(-W - 2, -W + 24);
      solid([[246, 48, 6], [248, 106, -18], [226, 122, -16], [130, 136, 3], [130, 48, 3]], -W + 14, W - 14, yellow, { inset: u => Math.max(0, u - 130) * 0.06 });
      fender(W - 24, W + 2);
      const N = front([246, 50], [248, 106]); grille(N, -36, 6, 72, 42, 3); for (const s of [-1, 1]) lamp(front([240, 46], [240, 80]), s * (W - 11), 16, 11); solid(rect(236, 26, 22, 26, 5), -W - 3, W + 3, black);
      { const o = [44, W + 3, 112], p = range(8, i => { const a = (i * 45 + 22.5) * RAD; return [44 + 23 * Math.cos(a), 110 + 23 * Math.sin(a)]; }); on(side(W + 8), p, red); text(side(W + 8), 'STOP', 44, 104, 11, 5); }
      mirror(138, W + 4, 158, 1.1);
    },
    'ice-cream-truck': () => {
      const W = 80, R = 38, xs = [130, -136]; ground(320, -330); farWheels(xs, R, W, 30); solid([[196, 42, 8], [198, 104, -10], [178, 200, 20], [-216, 200, 16], [-216, 42, 6]], -W, W, white, { wheels: [xs, R, 26, { rim: pink }] }); const S = side(W);
      const F = front([197, 108], [179, 196]); on(F, rect(-W + 10, 6, 2 * W - 20, 62, 11), sky, LINE); mark(F, [[-6, 9], [-34, 30]]); mark(F, [[36, 9], [8, 30]]); on(S, [[178, 112, 6], [164, 178, 9], [118, 178, 6], [118, 112, 6]], sky, LINE); mark(S, [[108, 192], [108, 84]]); on(S, rect(114, 88, 18, 8, 4), gray, 6);
      on(S, rect(-84, 52, 162, 26, 3), pink); on(S, rect(-176, 104, 240, 66, 4), sky, LINE);
      for (const x of [-128, -56, 16]) { on(S, [[x - 12, 128, 1], [x + 12, 128, 1], [x, 107, 2]], orange, 7); on(S, disc(x, 135, 14, 13), x < -100 ? pink : x < 0 ? brown : yellow, 7); }
      solid(rect(-184, 94, 256, 10, 3), W, W + 22, orange);
      /* the awning */
      const n = 8, l = 264 / n; for (let i = 0; i < n; i++) { const x = -188 + i * l; put(d3([[x, W, 194], [x + l, W, 194], [x + l, W + 34, 180], ...range(9, k => [x + l / 2 + l / 2 * Math.cos(k * 22.5 * RAD), W + 35, 178 - 12 * Math.sin(k * 22.5 * RAD)]), [x, W + 34, 180]]), i % 2 ? white : pink); }
      const N = front([196, 46], [198, 104]); grille(N, -32, 18, 64, 26, 2); for (const s of [-1, 1]) lamp(N, s * 54, 32, 14); solid(rect(188, 26, 24, 24, 6), -W - 3, W + 3, gray); mirror(190, W + 2, 128, 0.95, white);
      { const o = [-20, 0, 202], a = [0, 0, 1], q = lathe(o, a, [[0, 7], [92, 44]], orange, { ends: 0 }); { const m = aim(q, 40, V.cam); for (const w of [-1, 1]) for (const k of [-58, -8]) q.path(range(20, i => [10 + i * 3.4, m + w * (k + i * 3.4)])); } const c = add(o, mul(unit(a), 108)); ball(c, 52, pink); ball(add(c, [0, 0, 58]), 15, red); }
    },
    'tractor': () => {
      const guard = (a, b) => { const c = (r, k) => [-90 + r * Math.cos(k * RAD), 88 + r * Math.sin(k * RAD)]; solid([...range(25, i => c(106, 8 + i * 6.4)), ...range(25, i => c(96, 161.6 - i * 6.4))], a, b, red, { skip: (q, e) => Math.hypot((q[0] + e[0]) / 2 + 90, (q[1] + e[1]) / 2 - 88) < 100 }); };
      ground(270, -400); { const x = -330, y = -10, r = 52; lathe([x, y, r], [0, 1, 0], [[0, r], [84, r]], yellow, { bands: [27, 57] }); mark(side(y + 85), range(66, i => [x + (r - 9) * (1 - i / 74) * Math.cos(i * 16 * RAD), r + (r - 9) * (1 - i / 74) * Math.sin(i * 16 * RAD)]), 6); }
      wheel(-90, -52, 88, 44, { plain: 1, tread: 20 }); guard(-104, -46); wheel(120, -46, 46, 28, { plain: 1, tread: 14 }); brick(-110, 140, -30, 30, 50, 92, gray);
      solid([[-6, 92, 4], [0, 150, 4], [-22, 256, 8], [-112, 256, 10], [-122, 150, 6], [-110, 92, 4]], -46, 46, sky); const F = front([0, 150], [-20, 250]), S = side(46); on(F, rect(-37, 4, 74, 92, 8), sky, LINE); on(S, [[-14, 154, 5], [-31, 246, 7], [-102, 246, 7], [-110, 154, 5]], sky, LINE); mark(S, [[-64, 152], [-64, 248]]);
      solid(rect(-128, 254, 122, 14, 6), -56, 56, red);
      solid([[158, 76, 8], [164, 140, -24], [130, 160, -20], [-8, 172, 3], [-8, 76, 3]], -34, 34, red); const N = front([158, 78], [163, 140]); grille(N, -24, 6, 48, 40, 4); for (const s of [-1, 1]) lamp(N, s * 24, 52, 8); const H = side(34); for (const x of [20, 46, 72]) on(H, rect(x, 104, 13, 36, 4), black, 7); mark(H, [[8, 158], [130, 146]]);
      rod([52, 20, 164], [52, 20, 240], 7, gray); rod([52, 20, 240], [46, 20, 254], 9, gray); wheel(120, 76, 46, 30, { rim: yellow, tread: 14 });
      wheel(-90, 100, 88, 50, { rim: yellow, tread: 20 }); guard(46, 106);
    },
    'excavator': () => {
      const track = y => { solid([[122, 8, 26], [138, 34, 24], [118, 62, 26], [-122, 62, 26], [-138, 34, 24], [-118, 8, 26]], y - 24, y + 24, black); const S = side(y + 24); on(S, [[110, 16, 20], [124, 35, 18], [108, 53, 20], [-108, 53, 20], [-124, 35, 18], [-110, 16, 20]], gray); for (const x of [-94, 94]) { on(S, disc(x, 35, 15), yellow, 7); } for (const x of [-48, 0, 48]) on(S, disc(x, 32, 10), white, 7); for (let i = 0; i < 9; i++) line([[-112 + i * 28, y - 24, 62], [-112 + i * 28, y + 24, 62]], 6); };
      ground(420, -240); track(-62); brick(-70, 70, -40, 40, 26, 58, gray); track(62); lathe([0, 0, 58], [0, 0, 1], [[0, 48], [16, 48]], gray);
      solid([[66, 74, 5], [66, 104, 5], [-60, 104, 3], [-66, 158, 14], [-142, 154, 22], [-146, 84, 12]], -70, 70, orange); const S = side(70); for (const z of [106, 120, 134]) mark(S, [[-126, z], [-84, z]], 9); 
      solid([[40, 104, 3], [40, 150, 3], [-58, 158, 3], [-58, 104, 3]], -70, -20, orange);
      /* the arm: boom, stick, bucket */
      const P = [[36, 104], [96, 262], [214, 304], [318, 190], [336, 92]];
      solid([[18, 104, 4], [60, 238, 60], [208, 322, 14], [226, 292, 14], [104, 226, 50], [66, 104, 4]], -14, 14, orange); const A = side(14); on(A, disc(212, 304, 8), white, 7); brick(60, 100, 12, 30, 88, 108, gray, 4); piston([88, 22, 108], [104, 22, 236], 9); piston([122, 0, 270], [204, 0, 334], 8);
      solid([[186, 316, 10], [214, 330, 12], [340, 172, 10], [322, 154, 10], [206, 288, 10]], -11, 11, orange); on(side(11), disc(212, 306, 8), white, 7); on(side(11), disc(328, 170, 8), white, 7); piston([242, 0, 316], [352, 0, 178], 8);
      solid([[318, 182, 8], [350, 164, 10], [374, 96, 36], [334, 54, 30], [282, 62, 5], [252, 76, 2], [288, 88, 4], [298, 112, 8]], -34, 34, yellow); on(side(34), disc(326, 160, 8), white, 7);
      /* the cab */
      solid([[66, 90, 4], [70, 152, 6], [44, 222, 14], [-44, 222, 14], [-48, 90, 4]], 16, 70, orange); const F = front([70, 152], [46, 218]); on(F, rect(23, 2, 40, 62, 7), sky, LINE); const G = front([66, 92], [70, 152]); on(G, rect(23, 10, 40, 42, 6), sky, LINE); on(S, [[58, 136, 5], [36, 210, 8], [-6, 210, 6], [-6, 136, 5]], sky, LINE); on(S, [[-16, 136, 5], [-16, 210, 6], [-36, 210, 8], [-38, 136, 5]], sky, LINE); mark(S, [[-11, 216], [-11, 98]]); on(S, rect(4, 114, 20, 8, 4), gray, 6);
      heap(300, 20, 0.7); heap(345, 60, 1); stone(400, 130, 16);
    },
    'bulldozer': () => {
      const track = y => { solid([[118, 6, 26], [142, 40, 26], [110, 78, 26], [-112, 78, 28], [-146, 42, 26], [-120, 6, 26]], y - 28, y + 28, black); const S = side(y + 28); on(S, [[106, 16, 20], [126, 40, 18], [100, 66, 20], [-102, 66, 20], [-130, 42, 18], [-108, 16, 20]], gray); for (const [x, r] of [[-96, 20], [92, 20]]) { on(S, disc(x, 40, r), yellow, 8); on(S, disc(x, 40, 7), white, 6); } for (const x of [-46, -2, 42]) on(S, disc(x, 32, 13), white, 7); for (let i = 0; i < 9; i++) line([[-106 + i * 26, y - 28, 78], [-106 + i * 26, y + 28, 78]], 6); };
      ground(330, -260); track(-68); brick(-110, 110, -40, 40, 34, 90, gray); 
      solid([[-18, 88, 3], [-14, 150, 4], [-32, 232, 6], [-114, 232, 8], [-122, 88, 3]], -58, 58, yellow); const F = front([-14, 150], [-31, 228]), S = side(58); on(F, rect(-48, 4, 96, 66, 8), sky, LINE); on(S, [[-28, 152, 5], [-42, 222, 7], [-104, 222, 7], [-108, 152, 5]], sky, LINE); mark(S, [[-74, 150], [-74, 224]]); on(S, rect(-58, 126, 20, 8, 4), gray, 6); solid(rect(-126, 230, 106, 13, 6), -66, 66, yellow);
      solid([[122, 70, 6], [126, 148, -20], [96, 160, -14], [-20, 166, 3], [-20, 70, 3]], -46, 46, yellow); const N = front([122, 74], [126, 148]); grille(N, -30, 10, 60, 48, 4); for (const s of [-1, 1]) lamp(N, s * 32, 66, 8); const H = side(46); for (const x of [30, 52, 74]) on(H, rect(x, 104, 12, 36, 4), black, 7);
      rod([64, 14, 160], [64, 14, 222], 8, gray);
      track(68); for (const y of [-34, 34]) rod([110, y, 120], [186, y, 92], 9, gray); solid([[-20, 40, 6], [-20, 58, 6], [186, 52, 4], [186, 34, 4]], 98, 112, yellow);
      solid([[176, 10, 4], [196, 4, 4], [212, 4, 2], [192, 34, -40], [190, 92, -40], [214, 138, 3], [200, 142, 5], [176, 110, 30], [170, 50, 30]], -126, 126, yellow); { const f = (u, v) => { const t = v / 134, x = 212 - 26 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ; return [x, u, 4 + v]; }; for (const y of [-64, 64]) mark(f, range(12, i => [y, 4 + i * 11])); mark(f, [[-122, 16], [122, 16]]); }
      heap(262, -76, 0.8); heap(258, 76, 0.75); heap(268, 0, 0.95); stone(290, 118, 18);
    },
    'race-car': () => {
      ground(330, -330); const R = 42; wheel(-150, -58, 48, 46, { plain: 1 }); wheel(142, -58, 40, 38, { plain: 1 }); rod([142, -70, 40], [142, 0, 44], 5, gray);
      const pod = (a, b) => solid([[36, 22, 8], [30, 70, -14], [-60, 76, -20], [-130, 60, -10], [-134, 22, 6]], a, b, red, { inset: u => 0 });
      solid([[-186, 104, 3], [-186, 158, 5], [-248, 166, 5], [-244, 104, 3]], -72, -66, yellow); pod(-82, -38); 
      solid([[202, 12, 3], [258, 12, 3], [256, 44, 6], [204, 44, 6]], -90, -85, yellow); solid([[206, 14, 3], [252, 14, 3], [252, 24, 3], [206, 26, 3]], -90, 90, blue);
      solid([[236, 26, 6], [226, 46, -14], [120, 74, -40], [40, 92, 6], [-60, 92, 4], [-216, 76, 8], [-222, 28, 8]], -38, 38, red, { inset: u => u > 60 ? (u - 60) * 0.1 : u < -100 ? (-100 - u) * 0.1 : 0 });
      pod(38, 82); on(side(82), rect(-46, 32, 62, 30, 6), yellow); on(front([36, 24], [31, 68]), rect(46, 6, 28, 28, 7), black);
      for (const y of [-20, 12]) solid([[-168, 74, 2], [-200, 146, 2], [-226, 146, 2], [-212, 72, 2]], y, y + 8, gray); solid([[-190, 140, 3], [-190, 152, 3], [-242, 160, 3], [-242, 146, 3]], -66, 66, blue); solid([[-186, 104, 3], [-186, 158, 5], [-248, 166, 5], [-244, 104, 3]], 66, 72, yellow);
      solid([[-52, 88, 3], [-58, 136, 14], [-90, 134, 20], [-170, 80, 4]], -20, 20, red); on(front([-52, 92], [-57, 132]), rect(-13, 6, 26, 24, 8), black);
      on((u, v) => PLAN(u, v, 92), [[34, -22, 14], [34, 22, 14], [-46, 24, 10], [-46, -24, 10]], black); { const l = lathe([-20, 0, 90], [0, 0, 1], [[0, 22], [10, 25], [20, 25], [30, 21], [38, 14], [43, 4]], white, { ends: 0 }), a = aim(l, 18, [1, 0.35, 0]); on(l.skin, rect(11, a - 62, 15, 124, 5), sky, THIN); }
      on((u, v) => [206 - v * 1.6, u, 54 + v * 0.45], disc(0, 24, 17, 20), white, 7);
      solid([[202, 12, 3], [258, 12, 3], [256, 44, 6], [204, 44, 6]], 86, 91, yellow);
      rod([142, 0, 44], [142, 74, 40], 5, gray); rod([110, 24, 46], [142, 74, 40], 4, gray);

      wheel(-150, 104, 48, 48, { rim: yellow }); wheel(142, 98, 40, 40, { rim: yellow });
      { const S = side(82); text(S, '7', -12, 35, 22, 8); }
    },
    'motorcycle': () => {
      const R = 58, tyre = (x) => { wheel(x, 14, R, 28, { rim: white }); const S = side(14); for (let i = 0; i < 10; i++) { const a = (i * 36 + 10) * RAD; mark(S, [[x + 14 * Math.cos(a), R + 14 * Math.sin(a)], [x + 34 * Math.cos(a), R + 34 * Math.sin(a)]], 6); } };
      ground(260, -260); tyre(-122); { const c = (q, k) => [-122 + q * Math.cos(k * RAD), R + q * Math.sin(k * RAD)];      // the rear wheel goes up into its fender
        solid([...range(25, i => c(72, 60 + i * 4.54)), ...range(25, i => c(48, 169 - i * 4.54))], -21, 21, red, { skip: (q, e) => Math.hypot((q[0] + e[0]) / 2 + 122, (q[1] + e[1]) / 2 - R) < 60 }); }
      rod([-122, 20, 58], [-90, 20, 118], 7, gray); solid([[-122, 50, 8], [-122, 66, 8], [-20, 66, 8], [-20, 50, 8]], 14, 22, gray);
      solid([[-24, 112, 6], [-34, 78, 10], [-92, 88, 12], [-104, 116, 6]], -17, 17, red); solid([[-20, 120, 8], [-24, 136, 10], [-84, 128, 24], [-146, 144, 14], [-158, 132, 8], [-90, 106, 16]], -21, 21, brown);
      /* fork behind the front wheel, then the wheel */
      rod([136, -22, 58], [84, -22, 168], 7, gray); 
      solid([[40, 48, 14], [44, 104, 10], [-52, 104, 10], [-56, 48, 14]], -24, 24, gray); const E = side(24); on(E, disc(-24, 68, 20), white); on(E, disc(-24, 68, 8), gray, 7); solid([[-4, 58, 5], [16, 112, 6], [48, 104, 6], [34, 50, 5]], -14, 28, gray); for (const k of [0, 1, 2, 3]) mark(side(28), [[2 + k * 4, 68 + k * 10], [34 + k * 3, 60 + k * 10]], 7);
      solid([[64, 128, 12], [48, 160, 20], [4, 162, 24], [-46, 126, 8], [-40, 112, 8], [44, 112, 8]], -24, 24, red, { inset: (u, v) => Math.max(0, v - 128) * 0.35 }); on(side(24), [[40, 122, 6], [30, 136, 10], [-6, 134, 10], [-24, 122, 6]], yellow);
      lathe([-62, 30, 34], [-1, 0, 0.09], [[0, 8], [16, 14], [128, 15], [136, 11]], white, { bands: [16, 128] }); pipe([[24, 27, 74], [34, 31, 48], [14, 31, 34], [-62, 30, 34]], 8, gray);
      tyre(136); solid([[196, 72, 6], [182, 118, 40], [120, 134, 40], [84, 104, 10], [94, 98, 6], [124, 122, 34], [172, 108, 34], [186, 72, 6]], -19, 19, red); rod([136, 22, 58], [84, 22, 168], 7, gray); on(side(29), disc(136, 58, 8), gray, 7);
      rod([80, -22, 172], [44, -74, 186], 6, gray); solid([[96, 150, 6], [92, 176, 6], [76, 178, 6], [76, 146, 6]], -30, 30, gray); lathe([84, 0, 160], [1, 0, 0], [[0, 12], [10, 24], [26, 27], [32, 27]], white); { const o = [116, 0, 160]; on((u, v) => [116, u, 160 + v], disc(0, 0, 19), yellow, 7); }
      rod([80, 22, 172], [44, 74, 186], 6, gray); rod([46, 72, 186], [26, 92, 184], 9, black); rod([46, -72, 186], [30, -90, 184], 9, black); rod([62, 48, 180], [70, 62, 212], 4, gray); lathe([66, 62, 222], [1, 0, 0], [[0, 15], [6, 15]], sky);
    },
    'train': () => {
      const W = 60; for (let i = 0; i < 8; i++) solid(rect(-322 + i * 84, -18, 36, 12, 2), -84, 84, brown); for (const y of [-52, 52]) solid(rect(-330, -6, 640, 8, 2), y - 5, y + 5, gray);
      wheel(120, -46, 26, 10, { plain: 1 }); wheel(180, -46, 26, 10, { plain: 1 }); for (const x of [-130, -36, 54]) wheel(x, -46, 42, 10, { plain: 1 });
      brick(-236, 226, -W + 8, W - 8, 56, 80, gray, 3);
      solid([[-66, 72, 3], [-66, 236, 4], [-222, 236, 4], [-222, 72, 3]], -W - 6, W + 6, red); const S = side(W + 6); for (const y of [-52, 14]) on(front([-66, 194], [-66, 230]), rect(y, 0, 38, 30, 6), sky); for (const x of [-208, -140]) on(S, rect(x, 152, 58, 60, 8), sky, LINE); on(S, rect(-206, 92, 126, 40, 5), yellow); solid([[-52, 234, 4], [-60, 252, 12], [-228, 252, 12], [-236, 234, 4]], -W - 18, W + 18, black);
      const b = lathe([-70, 0, 134], [1, 0, 0], [[0, 56], [258, 56], [258.1, 60], [282, 60], [282.1, 50], [288, 46]], green, { bands: [52, 62, 140, 150, 258] }); on((u, v) => [218, u, 134 + v], disc(0, 0, 40), gray); on((u, v) => [219, u, 134 + v], disc(0, 0, 13), yellow, 7);
      lathe([164, 0, 186], [0, 0, 1], [[0, 22], [10, 17], [52, 17], [66, 32], [76, 32], [80, 26]], black, { bands: [52, 66, 76] }); lathe([84, 0, 186], [0, 0, 1], [[0, 20], [22, 20], [34, 14], [40, 4]], yellow, { bands: [22] }); lathe([20, 0, 186], [0, 0, 1], [[0, 24], [20, 24], [38, 14], [44, 4]], yellow, { bands: [20] });
      lathe([200, 0, 206], [1, 0, 0], [[0, 16], [20, 18]], gray); on((u, v) => [221, u, 206 + v], disc(0, 0, 12), yellow, 7);

      solid(rect(216, 48, 18, 34, 3), -W - 8, W + 8, red); for (const y of [-30, 30]) lamp(front([234, 48], [234, 82]), y, 17, 9);
      solid([[234, 52, 2], [292, 4, 3], [234, 4, 2]], -W, W, red, { inset: u => (u - 234) * 0.45 }); { const f = (u, v) => [234 + v * 58, u * (1 - v * 0.42), 52 - v * 48]; for (const y of [-40, -20, 0, 20, 40]) mark(f, [[y, 0.06], [y, 0.94]], 7); }
      brick(140, 200, W - 16, W + 8, 50, 82, yellow, 8); for (const x of [120, 180]) wheel(x, 58, 26, 10, { rim: red }); for (const x of [-130, -36, 54]) { wheel(x, 58, 42, 10, { rim: red }); } solid([[-140, 22, 6], [-140, 36, 6], [64, 36, 6], [64, 22, 6]], 58, 66, yellow); solid([[50, 24, 5], [50, 36, 5], [150, 70, 5], [150, 58, 5]], 64, 70, white);
      for (const [x, z, r] of [[150, 296, 26], [110, 326, 36], [44, 350, 46]]) ball([x, 0, z], r, white);
    },
    'airplane': () => {
      const o = [-250, 0, 100]; solid([[70, -40, 8], [-40, -250, 20], [-84, -250, 14], [-50, -40, 8]], 78, 86, white, { at: PLAN });
      for (const s of [-1]) lathe([-6, -118, 58], [1, 0, 0], [[0, 12], [20, 20], [56, 22], [62, 18]], blue); solid([[-172, -30, 4], [-226, -104, 14], [-254, -104, 10], [-240, -4, 4]], 112, 119, blue, { at: PLAN });
      const f = lathe(o, [1, 0, 0], [[0, 8], [24, 18], [70, 34], [120, 44], [160, 47], [390, 47], [420, 44], [446, 37], [468, 27], [484, 14], [490, 3]], white);
      const a0 = [0, 90, 180, 270].map(a => [a, f.skin(200, a)]), near = a0.find(q => q[1][1] > 40)[0], up = a0.find(q => q[1][2] > 140)[0], dir = Math.sign(((up - near + 540) % 360) - 180), ang = a => near + dir * a;
      const G = (t, a) => f.skin(t, ang(a)); for (let i = 0; i < 10; i++) if (i !== 9) on(G, disc(128 + i * 26, 14, 7, 11), sky, 7); on(G, rect(384, -26, 24, 54, 4), white, 7); mark(G, range(30, i => [40 + i * 14, -14 - (i < 4 ? (4 - i) * 5 : 0)])); 
      for (const [a, b] of [[24, 52], [56, 88], [92, 124]]) on(G, [[440, a, 1], [440, b, 1], [461, b - 1, 1], [461, a + 2, 1]], sky, 8);
      solid([[-248, 106, 2], [-286, 232, 10], [-246, 232, 12], [-172, 152, 24], [-112, 144, 2], [-150, 139, -4], [-180, 131, -4], [-216, 118, -4]], -5, 5, blue); on(side(5), [[-263, 172, 3], [-272, 202, 3], [-226, 202, 3], [-200, 172, 3]], red);
      solid([[-172, 31, 2], [-226, 104, 14], [-254, 104, 10], [-240, 5, 2]], 112, 119, blue, { at: PLAN });
      const e = lathe([-20, 122, 50], [1, 0, 0], [[0, 12], [20, 21], [60, 25], [68, 21]], blue, { bands: [58] }); on((u, v) => [48.5, 122 + u, 50 + v], disc(0, 0, 15), black, 7);
      solid([[70, 40, 8], [-40, 250, 20], [-84, 250, 14], [-50, 40, 8]], 78, 86, white, { at: PLAN }); mark((u, v) => PLAN(u, v, 86), [[-34, 60], [-62, 230]]);
    },
    'helicopter': () => {
      /* the tail: the fin goes into the boom, the boom goes into the body */
      solid([[-206, 148, 2], [-254, 232, 10], [-296, 232, 10], [-272, 150, 2]], -5, 5, red);
      lathe([-50, 0, 130], [-1, 0, 0.14], [[0, 34], [60, 25], [222, 10]], orange); solid([[-196, 150, 4], [-196, 158, 4], [-232, 163, 4], [-232, 155, 4]], 8, 44, orange);
      /* both skids turn up in front; the legs end under the belly */
      for (const y of [-42, 42]) { for (const x of [-46, 56]) rod([x, y, 18], [x * 0.8, y * 0.55, 66], 5, gray); pipe([[-100, y, 16], ...range(9, i => [96 + 34 * Math.sin(i * 8.5 * RAD), y, 16 + 34 * (1 - Math.cos(i * 8.5 * RAD))])], 6, gray); }
      const f = lathe([-110, 0, 120], [1, 0, 0], range(41, i => { const t = (1 - Math.cos(Math.PI * i / 40)) / 2, x = t * 250; return [x, 72 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.62) + 0.5]; }), orange, { ends: 0 });
      const a0 = [0, 90, 180, 270].map(a => [a, f.skin(125, a)]), near = a0.find(q => q[1][1] > 30)[0], up = a0.find(q => q[1][2] > 160)[0], dir = Math.sign(((up - near + 540) % 360) - 180), G = (t, a) => f.skin(t, near + dir * a);
      wrap(G, [[180, -20, 6], [180, 52, 6], [224, 52, 8], [224, -20, 8]], sky, LINE); wrap(G, [[180, 70, 5], [180, 112, 5], [220, 112, 5], [220, 70, 5]], sky, LINE); wrap(G, [[98, -36, 8], [98, 42, 9], [170, 42, 9], [170, -36, 8]], yellow, LINE); wrap(G, [[108, -2, 6], [108, 33, 8], [160, 33, 8], [160, -2, 6]], sky, LINE); wrap(G, rect(146, -20, 14, 9, 3), gray, 6); wrap(G, [[48, -2, 6], [48, 33, 8], [88, 33, 8], [88, -2, 6]], sky, LINE); mark(G, range(17, i => [22 + i * 4.4, -26]));
      solid([[-60, 178, 10], [-46, 206, 14], [30, 206, 16], [54, 182, 10]], -24, 24, red); rod([0, 0, 204], [0, 0, 236], 7, gray);
      for (const [a, b] of [[260, 1], [170, 1], [350, 1], [80, 1]]) { const F = frame([0, 0, 236], [Math.cos(a * RAD), Math.sin(a * RAD), 0], [-Math.sin(a * RAD), Math.cos(a * RAD), 0], [0, 0, 1]); solid([[14, -6, 2], [60, -13, 6], [232, -13, 8], [232, 13, 8], [60, 13, 6], [14, 6, 2]], 0, 6, gray, { at: F }); } lathe([0, 0, 230], [0, 0, 1], [[0, 17], [14, 17], [22, 8]], red, { bands: [14] });
      const T = [-268, 9, 202]; for (const a of [30, 120, 210, 300]) solid([[4, -5, 2], [38, -7, 4], [38, 7, 4], [4, 5, 2]], 0, 4, gray, { at: frame(T, [Math.cos(a * RAD), 0, Math.sin(a * RAD)], [-Math.sin(a * RAD), 0, Math.cos(a * RAD)], [0, 1, 0]) }); on(side(14), disc(-268, 202, 8), red, 7);
    },
    'rocket': () => {
      const A = unit([0.34, -0.1, 1]), o = [-90, 0, 0], T = t => add(o, mul(A, t)), fin = (a, f) => { const r = ringOf([0, 0, 0], A, 1)(a), q = cross(A, r); solid(f || [[60, 130, 8], [128, 50, 40], [138, -46, 10], [80, 14, 20], [52, 14, 4]], -9, 9, red, { at: frame(o, r, A, q) }); };
      const fire = (k, c) => { const p = range(13, i => [i * 14 * k, [30, 44, 50, 52, 50, 46, 40, 34, 27, 20, 13, 6, 1][i] * k]); lathe(T(-2), mul(A, -1), p, c, { ends: 0 }); }; fire(1, red); fire(0.72, orange); fire(0.42, yellow);
      const rings = [[0, 48], [40, 68], [100, 80], [160, 84], [220, 80], [280, 66], [330, 45], [366, 21], [384, 3]], front_ = aim({ skin: (t, a) => ringOf([0, 0, 0], A, 1)(a) }, 0, V.cam);
      fin(front_ + 90); fin(front_ - 90); lathe(T(-20), A, [[0, 46], [24, 34]], gray);
      const b = lathe(o, A, rings, white, { bands: [14, 284] }); lathe(T(284), A, [[0, 65], [46, 45], [82, 21], [100, 3]], red);
      for (const [r, c, w] of [[40, gray, LINE], [28, sky, THIN]]) b.patch(disc(206, front_, r, r * 0.7), c, w); fin(front_, [[76, 112, 6], [104, 60, 20], [110, 8, 8], [66, 26, 4]]);
    },
    'boat': () => {
      const W = 62, bow = u => u > -20 ? ((u + 20) / 250) ** 2 * W : ((-20 - u) / 180) ** 2 * 12, keel = v => (Math.max(0, 104 - v) / 100) ** 1.6 * 26;
      const hull_ = [[232, 116, 2], [190, 40, -60], [120, 4, -40], [-150, 4, -20], [-198, 92, 4]], ins = (u, v) => Math.min(W - 0.5, bow(u) + keel(v)); solid(hull_, -W, W, red, { inset: ins });
      put(d3([...range(24, i => { const u = 232 - i * 18.7; return [u, W - bow(u), 116 - i]; }), ...range(24, i => { const u = -198 + i * 18.7; return [u, -(W - bow(u)), 93 + i]; })]), orange); 
      const S = (u, v) => SIDE(u, v, W - ins(u, v)); mark(S, range(24, i => [218 - i * 17.6, 98 - i])); for (const x of [90, 20, -50]) on(S, disc(x, 66, 11), sky, 7);
      solid([[-14, 98, 4], [-30, 136, 10], [-140, 136, 10], [-140, 94, 4]], -30, 30, white); for (const x of [-124, -82]) on(side(30), rect(x, 110, 28, 16, 6), sky, 7);
      rod([50, 0, 100], [50, 0, 110], 13, brown); rod([50, 0, 108], [50, 0, 470], 6, brown); { const sail = (p, c, bulge) => { const q = round(p); put(d3(q.map(([u, v]) => SIDE(u, v, bulge(u, v)))), c); }; const b1 = (u, v) => 22 * Math.sin(Math.PI * Math.min(1, Math.max(0, (40 - u) / 230))); 
        put(d3([...range(20, i => { const t = i / 19; return SIDE(40, 160 + 296 * t, 0); }), ...range(20, i => { const t = i / 19; return SIDE(40 - 226 * t, 456 - 292 * t, 26 * Math.sin(Math.PI * t)); }), ...range(12, i => { const t = i / 11; return SIDE(-186 + 226 * t, 164 - 4 * t - 10 * Math.sin(Math.PI * t), 10 * Math.sin(Math.PI * t)); })]), white);
        for (const k of [0.28, 0.52, 0.74]) mark((u, v) => SIDE(u, v, 12 * Math.sin(Math.PI * Math.min(1, (40 - u) / 230))), range(12, i => [40 - 226 * (1 - k) * i / 11, 160 + 296 * k + 2])); 
        put(d3([...range(20, i => { const t = i / 19; return SIDE(224 - 160 * t, 128 + 312 * t, 0); }), ...range(20, i => { const t = i / 19; return SIDE(64 + 6 * t, 440 - 290 * t, 22 * Math.sin(Math.PI * t)); }), ...range(10, i => { const t = i / 9; return SIDE(70 + 154 * t, 150 - 22 * t, 0); })]), yellow); put(d3([[50, 0, 470], [50, 0, 502], [-4, 6, 486]]), red); }
      rod([50, 0, 152], [-196, 8, 156], 5, brown);
    },
    'hot-air-balloon': () => {
      const o = [0, 0, 150], p = range(33, i => { const t = i / 32; return [t * 330, t < 0.62 ? 34 + (146 - 34) * Math.sin(Math.PI / 2 * t / 0.62) : 146 * Math.sqrt(Math.max(0.0001, 1 - ((t - 0.62) / 0.38) ** 2))]; });
      for (const [x, y] of [[-34, -34], [34, -34]]) line([[x, y, 62], [x * 0.7, y * 0.7, 152]], 7);
      const b = lathe(o, [0, 0, 1], p, white, { ends: 0 }), n = 12, cs = [red, orange, yellow, green, blue, purple]; const segs = range(n, i => { const a = i * 360 / n + 6; return a; });
      /* the strips from bottom to top: at each height the side that is seen reaches from mid - h to mid + h */
      const mid = aim(b, 200, V.cam), seen = range(48, k => { const t = (k + 1) * 330 / 49; let lo = 0, hi = 178; if (!b.shown(t, mid)) return [t, 0]; for (let q = 0; q < 9; q++) { const m = (lo + hi) / 2; b.shown(t, mid + m) ? lo = m : hi = m; } return [t, lo]; });
      for (let i = 0; i < n; i++) {
        const a = ((segs[i] - mid + 540) % 360) - 180, l = [], r = [];
        for (const [t, h] of seen) { const x = Math.max(a, -h), y = Math.min(a + 360 / n, h); if (x < y) { l.push(b.skin(t, mid + x)); r.push(b.skin(t, mid + y)); } }
        if (l.length > 6) put(d3([...l, ...r.reverse()]), cs[i % 6], THIN);
      }
      lathe(o, [0, 0, 1], [[-10, 34], [2, 36]], gray); solid([[-38, 0, 8], [-42, 58, 3], [42, 58, 3], [38, 0, 8]], -40, 40, brown, { inset: (u, v) => (58 - v) * 0.06 }); for (const z of [18, 36]) { mark(side(38), [[-39, z], [39, z]]); mark((u, v) => [40, u, v], [[-37, z], [37, z]]); } solid(rect(-47, 56, 94, 12, 5), -47, 47, orange);
      for (const [x, y] of [[-34, 38], [36, 38]]) line([[x, y, 68], [x * 0.7, y * 0.7, 142]], 7);
    },
  };
  /* where the camera stands: yaw 0 looks at the side, 90 at the front; flip: the vehicle looks to the right */
  const LOOK = { 'dump-truck': { flip: 1, yaw: 40 }, 'police-car': { flip: 1 }, 'cement-mixer': { yaw: 36 }, 'garbage-truck': { yaw: 34, flip: 1 }, bus: { yaw: 38 }, excavator: { yaw: 30, z: 150 }, bulldozer: { yaw: 42, flip: 1 }, motorcycle: { yaw: 32 }, train: { yaw: 40, z: 120, flip: 1 }, airplane: { yaw: 40, pitch: 27, flip: 1 }, helicopter: { yaw: 28, pitch: 9, z: 120 }, rocket: { yaw: 20, pitch: 6, z: 150, flip: 1 }, boat: { yaw: 34, z: 180, pitch: 13 }, 'hot-air-balloon': { yaw: 40, pitch: 3, z: 240 }, 'race-car': { yaw: 40, pitch: 17 }, tractor: { yaw: 40 }, ambulance: { flip: 1 } };
  const cloud = (x, y, s) => draw.cloud(x, y, s), EXTRA = {
    airplane: [cloud(1330, 170, 0.8), ''], helicopter: [cloud(1370, 860, 0.7) + cloud(230, 860, 0.6), ''], 'hot-air-balloon': [cloud(280, 300, 0.9) + cloud(1330, 560, 1), ''], train: ['', ''],
    rocket: [draw.star(300, 220, 70) + draw.star(1380, 640, 60) + draw.star(420, 560, 44) + draw.star(1180, 190, 44) + orange + draw.C(240, 830, 100) + yellow + draw.at(240, 830, 1, draw.P('M-96-14C-190 10-190 50-100 40C0 30 100 0 150-40C190-76 160-90 92-50C110-40 60-10 0 0C-50 10-90 10-96-14Z')), ''],
    boat: ['', blue + draw.P('M60 930Q110 890 160 930T260 930T360 930T460 930T560 930T660 930T760 930T860 930T960 930T1060 930T1160 930T1260 930T1360 930T1460 930T1540 930V984H60Z') + draw.sun(230, 210, 74) + cloud(1340, 200, 0.8)],
  };
  /* all parts of a picture in their order, with what is needed to see which one is nearer */
  draw.carParts = id => { const p = PICTURES.find(q => q.id === id); draw.tellParts = 1; p.rebuild(); draw.tellParts = 0; return { parts, cam: V.cam }; };
  for (const id in PICS) {
    const p = PICTURES.find(q => q.id === id), o = { yaw: 38, pitch: 12, z: 100, far: 1250, flip: 0, ...LOOK[id] };
    const build = () => {
      const a = o.yaw * RAD, b = o.pitch * RAD; V = { ca: Math.cos(a), sa: Math.sin(a), cp: Math.cos(b), sp: Math.sin(b), zc: o.z, far: o.far, flip: o.flip ? -1 : 1, s: 1, x: 0, y: 0, tell: draw.tellParts };
      V.cam = add([0, 0, o.z], mul([V.sa * V.cp, V.ca * V.cp, V.sp], o.far));
      out = []; box = [1e9, 1e9, -1e9, -1e9]; PICS[id]();
      const [x0, y0, x1, y1] = box, s = Math.min(1440 / (x1 - x0), (id === 'boat' ? 930 : 910) / (y1 - y0)); V.s = s; V.x = 800 - s * (x0 + x1) / 2; V.y = 505 - s * (y0 + y1) / 2;
      out = []; parts = []; PICS[id]();
      return white + draw.R(-30, -30, 1660, 1260) + (EXTRA[id]?.[0] || '') + out.join('') + (EXTRA[id]?.[1] || '') + word(p.name);
    };
    Object.defineProperty(p, 'rebuild', { value: build });
    Object.defineProperty(p, 'look', { configurable: true, enumerable: true, get() { const look = build(); Object.defineProperty(p, 'look', { value: look, enumerable: true }); return look; } });      // built when first needed
  }
}
