/* The jigsaw engine. The board is the 1600 x 1200 sheet; pieces keep their center in sheet
   units, so a resize or turn of the iPad only moves them on screen.
   A piece is in the 'tray' (the scrolling strip), 'loose' on the table, or 'set' in place. */

const LEVELS = [
  { cols: 4, rows: 3, turn: false, name: '12 pieces' },
  { cols: 8, rows: 6, turn: false, name: '48 pieces' },
  { cols: 4, rows: 3, turn: true, name: '12 turned pieces' },
  { cols: 8, rows: 6, turn: true, name: '48 turned pieces' },
];
const FIRST_LEVEL = 2;    // a new puzzle begins with it by itself (the owner's wish: the choice confused the child); the button changes it
const TURN_STEP = 5;      // degrees: a piece turns in small steps
const SPIN = 120;         // degrees a second while a round button is held
const HOLD_MS = 250;      // a shorter press is a tap: on to the next right angle
const QUARTER_MS = 500;   // how long a full quarter turn takes
const TURN_OK = 10;       // this much off still counts as straight
const NEAR = 0.28;        // how close to its place a piece must be let go, in piece widths
const PIECE_BOX = 1.8;    // piece canvas in piece widths, with room for the tabs and the shadow (see .slot .piece)
const RIM = 9;            // the white rim of a loose piece, in sheet units
const OUT = 40;           // pixels toward the board that take a piece out of the strip for good
const WHOLE_MS = 500;     // a new game: the finished picture is shown this long,
const CUT_MS = 1000;      // then cut into pieces but still together
const HINT_MS = 3000;     // the hint is shown this long
const RING_SPEED = 1000;  // sheet units a second: the ring of light from the last piece

const turnDiff = a => ((a % 360) + 540) % 360 - 180;   // -180..180

/* The cut depends only on the picture and the level, so a saved game fits again. */
function jigsaw(id, level) {
  const { cols, rows } = LEVELS[level], cell = SHEET_W / cols, out = [];
  let seed = cols;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, off = () => (rnd() - 0.5) * 0.07;

  /* An edge from corner (x, y), going right or down: ten points of three curves, with a tab. */
  const edge = (x, y, down, flat) => {
    const side = rnd() < 0.5 ? 1 : -1, t = 0.1, a = off(), b = off(), c = off(), d = off(), e = off();
    const pts = [[0, 0], [0.2, a], [0.5 + b + d, -t + c], [0.5 - t + b, t + c], [0.5 - 2 * t + b - d, 3 * t + c],
      [0.5 + 2 * t + b - d, 3 * t + c], [0.5 + t + b, t + c], [0.5 + b + d, -t + c], [0.8, e], [1, 0]];
    return pts.map(([u, v]) => { v = flat ? 0 : v * side; return down ? [x + v * cell, y + u * cell] : [x + u * cell, y + v * cell]; });
  };
  const across = [], along = [];
  for (let r = 0; r <= rows; r++) across.push([...Array(cols).keys()].map(c => edge(c * cell, r * cell, false, r === 0 || r === rows)));
  for (let r = 0; r < rows; r++) along.push([...Array(cols + 1).keys()].map(c => edge(c * cell, r * cell, true, c === 0 || c === cols)));

  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const path = new Path2D(), sides = [across[r][c], along[r][c + 1], [...across[r + 1][c]].reverse(), [...along[r][c]].reverse()];
    path.moveTo(...sides[0][0]);
    for (const s of sides) for (const k of [1, 4, 7]) path.bezierCurveTo(...s[k], ...s[k + 1], ...s[k + 2]);
    path.closePath();
    out.push({ path, hx: (c + 0.5) * cell, hy: (r + 0.5) * cell });
  }
  return out;
}

/* The choice of the level (the owner's wish): each picture falls apart into its real pieces and comes together again, over and over; where pieces are turned, they turn too.
   shows: [{ canvas, level }], image: the finished picture. Returns what ends it. */
const DEMO = { whole: 0.9, apart: 0.8, lie: 0.7, join: 1.5, wait: 0.6 };      // seconds
function levelDemo(shows, image, id) {
  const K = 0.76, still = matchMedia('(prefers-reduced-motion: reduce)').matches, total = Object.values(DEMO).reduce((a, b) => a + b), soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const list = shows.map(({ canvas, level }) => {
    const L = LEVELS[level], w = canvas.width = Math.round((canvas.clientWidth || 300) * Math.min(2, devicePixelRatio || 1)), h = canvas.height = Math.round(w * SHEET_H / SHEET_W), s = w * K / SHEET_W, box = Math.ceil(SHEET_W / L.cols * PIECE_BOX * s), cuts = jigsaw(id, level), n = cuts.length;
    // every piece is drawn once, each on its own canvas: old Safari showed only the first one of a common sheet
    const pieces = cuts.map(({ path, hx, hy }, i) => {
const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = box; g.translate(box / 2 - hx * s, box / 2 - hy * s); g.scale(s, s);
      g.save(); g.clip(path); g.drawImage(image, 0, 0); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 1.6 / s * w / 600; g.lineJoin = 'round'; g.stroke(path);
      const x = hx - SHEET_W / 2, y = hy - SHEET_H / 2, a = i * 2.4, j = 0.07 * SHEET_W / L.cols;
      return { c, x, y, fx: x * 1.27 + j * Math.cos(a), fy: y * 1.27 + j * Math.sin(a), turn: L.turn ? [90, -90, 180][(i * 7 + (i >> 2)) % 3] * Math.PI / 180 : 0, late: (i * 5 % n) / n };
    });
    return { g: canvas.getContext('2d'), w, h, s, box, pieces };
  });
  const draw = t => {
    let gone, back = 0;      // how far apart; then, while they come back
    if ((t -= DEMO.whole) < 0) gone = 0; else if (t < DEMO.apart) gone = t / DEMO.apart; else { gone = 1; back = Math.max(0, t - DEMO.apart - DEMO.lie) / DEMO.join; }
    for (const { g, w, h, s, box, pieces } of list) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      for (const p of pieces) {
        const b = back * 1.35 - 0.35 * p.late, out = soft(gone) * (1 - soft(p.turn ? (b - 0.4) / 0.6 : b)), spin = p.turn * soft(gone) * (1 - soft(b / 0.55));      // a turned piece first turns the right way up, then it goes to its place
        g.setTransform(1, 0, 0, 1, w / 2 + (p.x + (p.fx - p.x) * out) * s, h / 2 + (p.y + (p.fy - p.y) * out) * s); g.rotate(spin); g.drawImage(p.c, -box / 2, -box / 2);
      }
    }
  };
  if (still) { draw(DEMO.whole + DEMO.apart + 0.1); return () => {}; }
  const t0 = performance.now(); let raf, end = false;
  const step = now => { if (end) return; draw(Math.max(0, now - t0) / 1000 % total); raf = requestAnimationFrame(step); }; step(t0);
  return () => { end = true; cancelAnimationFrame(raf); for (const l of list) for (const p of l.pieces) p.c.width = 0; };
}

/* A piece is in its place: rings run from it over the board as on water and for a moment show the finished picture (the owner's idea, the reward for a right piece).
   The canvas lies over the placed pieces (z-index 1) and under the loose ones (3 and up); its place is in index.html itself, because with an older app.css kept by the browser it lay in the corner. It draws the same picture as they have, only bent by the waves, so what is done waves too but never vanishes. */
const WAVE = { speed: 850, stay: 1.6, long: 363, soft: 260, most: 4 };      // sheet units a second; how long a place stays open, in seconds; from ring to ring; how softly it closes; waves at the same time
class Ripple {
  constructor(canvas) {
    this.canvas = canvas; this.waves = []; canvas.hidden = true;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    const gl = this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;      // the game goes on without it
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); const done = this.ring?.done; this.stop(); done?.(); });
    canvas.addEventListener('webglcontextrestored', () => { this.setup(); if (this.cut) this.load(this.cut, this.whole); });
    this.setup();
  }
  setup() {
    const gl = this.gl;
    const make = text => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, `attribute vec2 p;varying vec2 at;void main(){at=vec2(p.x+1.,1.-p.y)*vec2(${SHEET_W / 2}.,${SHEET_H / 2}.);gl_Position=vec4(p,0,1);}`], [gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 at;uniform sampler2D map;' + text]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
      }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      return p;
    };
    this.water = make(`uniform vec3 wave[${WAVE.most}];uniform float bend;
        void main(){vec2 off=vec2(0);float open=0.,light=0.;
          for(int i=0;i<${WAVE.most};i++){vec3 w=wave[i];if(w.z<0.)continue;
            vec2 v=at-w.xy;float d=length(v),behind=w.z*${WAVE.speed}.-d;vec2 dir=v/max(d,1.);
            float a=smoothstep(0.,70.,behind)*(1.-smoothstep(0.,${WAVE.soft}.,behind-float(${WAVE.speed * WAVE.stay})));
            float high=a*exp(-max(behind,0.)/700.)*smoothstep(0.,140.,d),s=sin(behind*${(2 * Math.PI / WAVE.long).toFixed(5)});
            off+=dir*s*high*34.;light+=s*high*(.2-.16*dot(dir,vec2(.6,.8)))+.4*a*exp(-max(behind,0.)/70.);open=max(open,a);}
          if(open<=0.){gl_FragColor=vec4(0);return;}
          vec2 rim=min(at,vec2(${SHEET_W}.,${SHEET_H}.)-at);off*=smoothstep(vec2(0),vec2(150),rim);      // the outer edge stays still: bent, its dark line would smear
          vec3 q=texture2D(map,(at+off*bend)/vec2(${SHEET_W}.,${SHEET_H}.)).rgb;gl_FragColor=vec4(clamp(q+light*bend,0.,1.)*open,open);}`);
    // the last piece: no water, a ring of light; inside it the cuts are gone, and little stars glitter where it has just been
    this.light = make(`uniform vec3 ring;
        float some(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
        void main(){float d=length(at-ring.xy),behind=ring.z-d,inside=smoothstep(-6.,6.,behind);
          float glow=exp(-behind*behind/(behind>0.?4200.:700.)),star=0.;
          if(behind>0.&&behind<520.){vec2 c=floor(at/64.),o=(at-(c+.25+.5*vec2(some(c),some(c+7.)))*64.);float k=some(c+3.),on=step(.45,k)*sin(3.1416*clamp((behind-160.*k)/300.,0.,1.));
            vec2 q=abs(o);star=on*clamp(1.6*exp(-dot(o,o)/18.)+exp(-q.x*.16-q.y*.9)+exp(-q.y*.16-q.x*.9),0.,1.);}
          float lit=clamp(max(glow*.95,star),0.,1.);vec3 q=texture2D(map,at/vec2(${SHEET_W}.,${SHEET_H}.)).rgb;
          vec3 gold=mix(vec3(1.,.82,.3),vec3(1.,.99,.9),max(star,glow*glow));
          gl_FragColor=vec4(mix(q*inside,gold,lit),lit+inside*(1.-lit));}`);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.maps = [0, 1].map(() => {
      const map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return map;
    });
  }
  /* The finished picture with its cuts and without, given when the pieces are cut, so that nothing stops when a piece goes in. */
  load(cut, whole) {
    const gl = this.gl; this.cut = cut; this.whole = whole;
    if (gl) [cut, whole].forEach((image, i) => { gl.bindTexture(gl.TEXTURE_2D, this.maps[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image); });
  }
  far(x, y) { return Math.hypot(Math.max(x, SHEET_W - x), Math.max(y, SHEET_H - y)); }
  start(x, y) {
    if (!this.gl || this.gl.isContextLost()) return;
    this.waves.push({ x, y, t0: performance.now(), end: (this.far(x, y) + WAVE.soft) / WAVE.speed + WAVE.stay });
    if (this.waves.length > WAVE.most) this.waves.shift();
    if (this.canvas.hidden) { this.canvas.hidden = false; this.draw(); }
  }
  /* The last piece is in: the ring wipes the cuts away. done: when it has passed the farthest corner; the canvas stays a little longer, until the whole picture lies over it. */
  finish(x, y, done) {
    if (!this.gl || this.gl.isContextLost()) { done(); return; }
    this.ring = { x, y, t0: performance.now(), far: this.far(x, y) + 520, done };
    if (this.canvas.hidden) { this.canvas.hidden = false; this.draw(); }
  }
  draw() {
    const { gl, canvas } = this, now = performance.now(), age = w => (now - w.t0) / 1000;
    this.waves = this.waves.filter(w => age(w) < w.end);
    const ring = this.ring, wide = ring && age(ring) * RING_SPEED;
    if (ring?.done && wide > ring.far) { const done = ring.done; ring.done = null; done(); }
    if (!this.waves.length && (!ring || wide > ring.far + RING_SPEED * 0.5)) { this.stop(); return; }
    const w = Math.min(SHEET_W, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1))) || 1, h = Math.round(w * SHEET_H / SHEET_W) || 1;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const pass = (p, map, set) => { gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, map); set(n => gl.getUniformLocation(p, n)); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    if (this.waves.length) pass(this.water, this.maps[0], at => {
      gl.uniform3fv(at('wave[0]'), Array.from({ length: WAVE.most }, (_, i) => { const v = this.waves[i]; return v ? [v.x, v.y, age(v)] : [0, 0, -1]; }).flat());
      gl.uniform1f(at('bend'), this.still.matches ? 0 : 1);
    });
    if (ring) pass(this.light, this.maps[1], at => gl.uniform3f(at('ring'), ring.x, ring.y, wide));
    this.raf = requestAnimationFrame(() => this.draw());
  }
  stop() { cancelAnimationFrame(this.raf); this.waves = []; this.ring = null; this.canvas.hidden = true; }
}

class Puzzle {
  /* parts: root, board, cuts (canvas), strip, roll (its scroll bar), tray, layer, full (img), water (canvas of the waves), knobs (left, right); hooks: save, won (the last piece is in), joy (the ring has run over the picture) */
  constructor(parts, hooks) {
    Object.assign(this, parts);
    this.hooks = hooks; this.ripple = new Ripple(this.water);
    this.pieces = []; this.order = []; this.free = new Map();
    this.probe = document.createElement('canvas').getContext('2d');
    const r = this.root;
    r.addEventListener('pointerdown', e => this.down(e));
    r.addEventListener('pointermove', e => this.move(e));
    r.addEventListener('pointerup', e => this.up(e));
    r.addEventListener('pointercancel', e => this.up(e));
    r.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    r.addEventListener('gesturestart', e => e.preventDefault());
    this.strip.addEventListener('scroll', () => this.showRoll());
    this.tray.addEventListener('wheel', e => { this.strip[this.sideways() ? 'scrollLeft' : 'scrollTop'] += e.deltaY; }, { passive: true });
    this.watch = new ResizeObserver(() => this.layout());
    this.watch.observe(this.board);
  }

  /* ---------- opening, cutting ---------- */

  async open(pic, saved) {
    this.close();
    const token = this.token = {};
    this.pic = pic;
    this.full.className = '';
    this.full.src = paintedUrl(pic);
    this.layout();
    await this.full.decode().catch(() => {      // no internet and not on the device yet: the drawing is always there
      if (token !== this.token) return;
      this.full.src = artUrl(pic, true);
      return this.full.decode().catch(() => {});
    });
    if (token !== this.token) return;
    this.full.className = 'show';
    const c = this.image = document.createElement('canvas');
    c.width = SHEET_W; c.height = SHEET_H;
    c.getContext('2d').drawImage(this.full, 0, 0, SHEET_W, SHEET_H);
    if (!saved) return;
    this.build(saved.level);
    saved.pieces.forEach(([where, x, y, r], i) => Object.assign(this.pieces[i], { where, x, y, r, raw: r }));
    this.order = saved.order;
    this.full.className = '';
    this.deal();
  }

  close() {
    this.endHelp(); this.ripple.stop();
    this.token = null; this.busy = false;
    clearTimeout(this.timer); clearTimeout(this.hintTimer); cancelAnimationFrame(this.raf);
    this.drag = this.rolling = this.turning = this.quarter = this.sel = null; this.free.clear();
    for (const p of this.pieces) { p.c.remove(); p.c.width = 0; }
    this.pieces = []; this.order = []; this.level = null;
    this.strip.innerHTML = ''; for (const k of this.knobs) k.hidden = true; this.full.className = '';
    this.cuts.getContext('2d').clearRect(0, 0, SHEET_W, SHEET_H);
  }

  build(level) {
    this.cell = SHEET_W / LEVELS[level].cols;
    this.level = level;
    for (const p of this.pieces) { p.c.remove(); p.c.width = 0; }
    this.pieces = [];
    for (const { path, hx, hy } of jigsaw(this.pic.id, level)) {
      const p = { i: this.pieces.length, path, hx, hy, x: hx, y: hy, r: 0, raw: 0, k: 1, where: 'set', c: document.createElement('canvas') };
      p.c.className = 'piece';
      this.drawPiece(p, false);
      this.pieces.push(p);
    }
    const g = this.cuts.getContext('2d');
    g.clearRect(0, 0, SHEET_W, SHEET_H);
    g.strokeStyle = '#b4cfe2'; g.lineWidth = 4;
    for (const p of this.pieces) g.stroke(p.path);
    const all = this.mosaic = this.mosaic || document.createElement('canvas'), m = all.getContext('2d');      // what the waves show: the finished picture with all its cuts (the owner's wish)
    all.width = SHEET_W; all.height = SHEET_H; m.lineJoin = 'round';
    for (const p of this.pieces) this.face(m, p.path);
    this.ripple.load(all, this.image);
  }

  /* A loose piece has a thick white rim and a shadow all around, so it looks laid on top;
     in its place (and in the strip) it is flat. */
  drawPiece(p, loose) {
    const { path, hx, hy } = p, c = p.c, size = c.width = c.height = this.cell * PIECE_BOX, g = c.getContext('2d');
    p.high = loose;
    g.lineJoin = 'round';
    g.translate(size / 2 - hx, size / 2 - hy);
    if (loose) {
      g.save();
      g.shadowColor = 'rgba(8,24,50,.9)'; g.shadowBlur = 16;
      g.strokeStyle = '#fff'; g.lineWidth = 2 * RIM;
      g.stroke(path); g.stroke(path);
      g.restore();
    }
    this.face(g, path);
  }

  /* The picture of one piece with its edges. */
  face(g, path) {
    g.save();
    g.clip(path);
    g.drawImage(this.image, 0, 0);
    for (const [d, color] of [[2.5, 'rgba(255,255,255,.55)'], [-2.5, 'rgba(0,0,0,.3)']]) {   // light and shade on the rim
      g.save(); g.translate(d, d); g.strokeStyle = color; g.lineWidth = 5; g.stroke(path); g.restore();
    }
    g.restore();
    g.strokeStyle = 'rgba(20,30,50,.75)'; g.lineWidth = 2.5; g.stroke(path);
  }

  /* ---------- a new game: look at the picture, then it falls apart ---------- */

  start(level) {
    if (!this.image) return;
    this.endHelp(); this.ripple.stop();
    const token = this.token;
    this.drag = this.rolling = this.turning = this.sel = this.quarter = null; for (const k of this.knobs) k.hidden = true; this.strip.innerHTML = '';
    clearTimeout(this.timer); clearTimeout(this.hintTimer);
    this.build(level);
    this.order = this.pieces.map(p => p.i);
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.random() * (i + 1) | 0;
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.full.className = 'show';
    for (const p of this.pieces) this.toLayer(p);
    this.layout();
    this.busy = 'look';
    this.timer = setTimeout(() => {
      if (token !== this.token) return;
      this.full.className = '';      // the pieces lie under it, in place
      this.timer = setTimeout(() => { if (token === this.token) this.scatter(); }, CUT_MS);
    }, WHOLE_MS);
  }

  scatter() {
    clearTimeout(this.timer);
    this.busy = 'fall';
    this.full.className = '';
    const token = this.token, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { bx, by, s } = this.geo, t = this.rect(this.strip), turn = LEVELS[this.level].turn;
    this.order.forEach((i, n) => {
      const p = this.pieces[i];
      if (turn) p.r = p.raw = 90 * (1 + (Math.random() * 3 | 0));
      p.c.style.transition = `transform .7s ${n * 500 / this.order.length + 250}ms cubic-bezier(.5,0,.7,1), opacity .2s ${n * 500 / this.order.length + 750}ms`;
      p.x = (t.x + t.w * (0.2 + Math.random() * 0.6) - bx) / s;
      p.y = (t.y + t.h * (0.1 + Math.random() * 0.8) - by) / s;
      p.k = 0.4;
    });
    requestAnimationFrame(() => {
      if (token !== this.token) return;
      for (const p of this.pieces) { this.show(p); p.c.style.opacity = 0; }
    });
    this.timer = setTimeout(() => {
      if (token !== this.token) return;
      for (const p of this.pieces) { p.where = 'tray'; p.k = 1; }
      this.busy = false;
      this.deal();
      this.save();
    }, still ? 0 : 1500);
  }

  /* Put every piece where its state says. */
  deal() {
    this.strip.classList.toggle('many', this.pieces.length > 20);
    this.strip.innerHTML = '';
    for (const p of this.pieces) if (p.where !== 'tray') this.toLayer(p);
    for (const i of this.order) this.strip.append(this.slot(this.pieces[i]));
    this.strip.scrollTop = this.strip.scrollLeft = 0;
    this.layout();
  }

  slot(p) {
    const d = document.createElement('div');
    d.className = 'slot'; d.dataset.i = p.i;
    this.fill(d, p);
    return d;
  }

  fill(d, p) {
    if (p.high) this.drawPiece(p, false);
    p.c.style.cssText = `transform:rotate(${p.r}deg)`;
    d.append(p.c);
  }

  toLayer(p) {
    if (p.where === 'loose' && !p.high) this.drawPiece(p, true);
    p.c.style.cssText = `width:${this.cell * PIECE_BOX}px;z-index:${p.where === 'set' ? 1 : this.top()}`;
    this.layer.append(p.c);
  }
  top() { return this.z = (this.z || 2) + 1; }

  /* ---------- screen geometry ---------- */

  rect(el) {
    const a = el.getBoundingClientRect(), b = this.root.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }

  layout() {
    const b = this.rect(this.board);
    if (!b.w) return;
    this.endHelp();
    this.geo = { bx: b.x, by: b.y, s: b.w / SHEET_W };
    for (const el of [this.full, this.water]) Object.assign(el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    for (const p of this.pieces) if (p.where !== 'tray') this.show(p);
    this.showKnobs(); this.showRoll();
  }

  show(p) {
    const { bx, by, s } = this.geo, half = this.cell * PIECE_BOX / 2;
    p.c.style.transform = `translate(${bx + p.x * s - half}px,${by + p.y * s - half}px) rotate(${p.r}deg) scale(${s * p.k})`;
  }

  /* Two round buttons beside the last piece: left turns it counterclockwise, right clockwise.
     Tap to turn to the next right angle, hold to keep turning, or pull it around the piece. */
  showKnobs() {
    const p = this.sel, on = !!p && p.where === 'loose' && LEVELS[this.level].turn && !this.drag;
    for (const k of this.knobs) k.hidden = !on;
    if (!on) return;
    const { bx, by, s } = this.geo, far = this.cell * 0.78 * s + 30, px = bx + p.x * s, py = by + p.y * s;
    const t = this.rect(this.tray), side = this.sideways();      // the buttons stay off the strip
    const right = (side ? this.root.clientWidth : t.x) - 32, bottom = (side ? t.y : this.root.clientHeight) - 32;
    let y = Math.max(100, Math.min(bottom, py)), l = Math.max(32, px - far), r = Math.min(right, px + far);
    if (px - l < 60 || r - px < 60) {      // no room beside it: both go under or over the piece
      y = py + far < bottom ? py + far : py - far;
      l = Math.max(32, Math.min(right - 68, px - 34)); r = l + 68;
    }
    [l, r].forEach((x, i) => { this.knobs[i].style.transform = `translate(${x - 26}px,${y - 26}px)`; });
  }

  at(e) {
    const r = this.root.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    return { px, py, x: (px - this.geo.bx) / this.geo.s, y: (py - this.geo.by) / this.geo.s };
  }

  sideways() { return this.strip.clientWidth > this.strip.clientHeight; }

  hit(q) {
    const loose = this.pieces.filter(p => p.where === 'loose').sort((a, b) => b.c.style.zIndex - a.c.style.zIndex);
    return loose.find(p => {
      const a = -p.r * Math.PI / 180, dx = q.x - p.x, dy = q.y - p.y;
      return this.probe.isPointInPath(p.path, p.hx + dx * Math.cos(a) - dy * Math.sin(a), p.hy + dx * Math.sin(a) + dy * Math.cos(a));
    }) || this.nearest(q, 0.55);
  }

  nearest(q, reach) {
    let best = null, d = reach * this.cell;
    for (const p of this.pieces) {
      const k = Math.hypot(p.x - q.x, p.y - q.y);
      if (p.where === 'loose' && k < d) { best = p; d = k; }
    }
    return best;
  }

  /* ---------- fingers ---------- */

  down(e) {
    if (e.target.closest('header, #pthumb') || (e.pointerType === 'mouse' && e.button) || this.level == null) return;
    e.preventDefault(); this.endHelp();
    if (this.busy) { if (this.busy === 'look') this.scatter(); return; }
    if (this.full.className) { this.hint(false); return; }
    try { this.root.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    const q = this.at(e), pen = e.pointerType === 'pen', turn = LEVELS[this.level].turn;
    if (this.drag) {   // a second finger turns the piece; next to a pencil it is only the palm
      if (turn && !this.drag.pen && !pen && this.drag.at.size < 2) { this.drag.at.set(e.pointerId, q); this.rebase(); }
      return;
    }
    if (this.turning || this.rolling) return;
    if (this.knobs.includes(e.target)) {
      const p = this.sel;
      this.turning = { id: e.pointerId, p, q, way: e.target === this.knobs[0] ? -1 : 1, last: Math.atan2(q.y - p.y, q.x - p.x) };
      this.spin();
      return;
    }
    if (this.quarter) { this.endQuarter(); if (this.busy) return; }
    if (e.target.closest('#ptray')) {
      const slot = e.target.closest('.slot');
      if (e.target.closest('#proll')) { this.rolling = { id: e.pointerId }; this.rollTo(q); }
      else if (slot && slot.firstChild) this.lift(this.pieces[slot.dataset.i], e.pointerId, q, pen);
      return;
    }
    const p = this.hit(q);
    if (p) { this.grab(p, [[e.pointerId, q]], pen); return; }
    this.free.set(e.pointerId, q);
    if (turn && this.free.size === 2) {   // two fingers around a small piece
      const [a, b] = [...this.free.values()], near = this.nearest({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 1);
      if (near) { this.grab(near, [...this.free], false); this.free.clear(); }
    }
  }

  move(e) {
    if (!this.geo) return;
    const q = this.at(e);
    if (this.rolling && this.rolling.id === e.pointerId) { this.rollTo(q); return; }
    if (this.drag && this.drag.at.has(e.pointerId)) { this.drag.at.set(e.pointerId, q); this.dragged(); return; }
    if (this.turning && this.turning.id === e.pointerId) {
      const { p, q: from } = this.turning;
      if (!this.turning.led) {   // pulled aside: from here on the hand leads, not the clock
        if (Math.hypot(q.px - from.px, q.py - from.py) < 16) return;
        this.turning.led = true;
        if (this.quarter) this.endQuarter();
        this.turning.last = Math.atan2(q.y - p.y, q.x - p.x);
      }
      const last = this.turning.last, a = this.turning.last = Math.atan2(q.y - p.y, q.x - p.x);
      this.turn(p, (a - last) * 180 / Math.PI);
      this.show(p);
      return;
    }
    if (this.free.has(e.pointerId)) this.free.set(e.pointerId, q);
  }

  up(e) {
    this.free.delete(e.pointerId);
    if (this.rolling && this.rolling.id === e.pointerId) this.rolling = null;
    else if (this.turning && this.turning.id === e.pointerId) {
      const t = this.turning;
      this.turning = null;
      if (!t.led && !t.held && e.type === 'pointerup') this.tapTurn(t.p, t.way);
      else if (!this.quarter) this.settle(t.p);
    } else if (this.drag && this.drag.at.has(e.pointerId)) {
      const d = this.drag, q = d.at.get(e.pointerId);
      d.at.delete(e.pointerId);
      if (d.at.size) this.rebase(); else this.drop(d.p, q);
    }
  }

  /* The strip moves only by its scroll bar. The bar's handle follows the finger;
     a press beside the handle brings it there. */
  rollTo(q) {
    const side = this.sideways(), b = this.rect(this.roll), h = this.rect(this.roll.firstElementChild), s = this.strip;
    const at = side ? q.px - b.x : q.py - b.y, size = side ? h.w : h.h, room = (side ? b.w : b.h) - size;
    if (this.rolling.grip == null) {
      const from = side ? h.x - b.x : h.y - b.y;
      this.rolling.grip = at >= from && at <= from + size ? at - from : size / 2;
    }
    const k = room > 0 ? Math.max(0, Math.min(1, (at - this.rolling.grip) / room)) : 0;
    if (side) s.scrollLeft = k * (s.scrollWidth - s.clientWidth); else s.scrollTop = k * (s.scrollHeight - s.clientHeight);
    this.showRoll();
  }

  showRoll() {
    const s = this.strip, side = this.sideways(), all = side ? s.scrollWidth : s.scrollHeight, seen = side ? s.clientWidth : s.clientHeight;
    const len = Math.max(0.22, seen / all), k = all - seen > 1 ? (side ? s.scrollLeft : s.scrollTop) / (all - seen) : 0;
    this.roll.classList.toggle('off', all - seen <= 1);
    const from = k * (1 - len) * 100 + '%', size = len * 100 + '%';
    Object.assign(this.roll.firstElementChild.style, side ? { left: from, width: size, top: '', height: '' } : { top: from, height: size, left: '', width: '' });
  }

  /* A piece is taken out at the first touch. Its slot stays, empty, until the piece is let go
     on the table: the other pieces do not move under the finger, and it can go back. */
  lift(p, id, q, pen) {
    const small = p.c.getBoundingClientRect().width / (this.cell * PIECE_BOX * this.geo.s), slot = p.c.parentNode;
    p.where = 'loose'; p.x = q.x; p.y = q.y; p.k = Math.min(1, small);
    this.toLayer(p);
    this.grab(p, [[id, q]], pen);
    Object.assign(this.drag, { slot, from: q });
    const grow = () => { p.k = Math.min(1, p.k + 0.08); this.show(p); if (p.k < 1) this.raf = requestAnimationFrame(grow); };
    grow();
  }

  grab(p, fingers, pen) {
    this.sel = p;
    this.drag = { p, pen, at: new Map(fingers) };
    p.c.style.transition = ''; p.c.style.zIndex = 800;
    p.c.classList.add('up');
    this.rebase(); this.showKnobs(); this.show(p);
  }

  /* Fingers were added or lifted: go on from the piece's present position. */
  middle() {
    const f = [...this.drag.at.values()], b = f[1] || f[0];
    return { x: (f[0].x + b.x) / 2, y: (f[0].y + b.y) / 2, a: f[1] ? Math.atan2(b.y - f[0].y, b.x - f[0].x) * 180 / Math.PI : null };
  }
  rebase() { const d = this.drag, m = this.middle(); d.dx = d.p.x - m.x; d.dy = d.p.y - m.y; d.a = m.a; }

  dragged() {
    const d = this.drag, p = d.p, m = this.middle();
    p.x = m.x + d.dx; p.y = m.y + d.dy;
    if (m.a != null) { this.turn(p, m.a - d.a); d.a = m.a; }
    this.show(p);
  }

  turn(p, by) {
    p.raw += turnDiff(by);
    p.r = Math.round(p.raw / TURN_STEP) * TURN_STEP;
  }

  /* A round button is held still: the piece keeps turning.
     It rests a moment at every right angle, so that letting go in time is easy. */
  spin() {
    const t = this.turning, p = t.p, start = performance.now();
    let last = start, rest = start + HOLD_MS;
    const go = now => {
      if (this.turning !== t || t.led) return;
      const dt = Math.min(40, Math.max(0, now - last)); last = now;
      if (now > rest && !this.quarter) {
        if (!t.held) { t.held = true; p.raw = p.r; }
        const was = p.r;
        this.turn(p, t.way * SPIN * dt / 1000);
        if (p.r !== was) { this.show(p); if (p.r % 90 === 0) { p.raw = p.r; rest = now + 400; } }
      }
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }

  /* A round button was tapped: a smooth turn to the next right angle that way, so a tilted
     piece straightens. Quick taps add up. */
  tapTurn(p, way) {
    Sound.click();
    const from = p.r, base = (this.quarter ? this.quarter.to : from) / 90, start = performance.now();
    const to = 90 * (way > 0 ? Math.floor(base) + 1 : Math.ceil(base) - 1);
    const ms = QUARTER_MS * Math.max(0.3, Math.min(1, Math.abs(to - from) / 90));
    const q = this.quarter = { p, to };
    p.r = to; this.save(); p.r = from;      // leaving the game now must not lose the turn
    const go = now => {
      if (this.quarter !== q) return;
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      if (k === 1) { this.endQuarter(); return; }
      p.r = from + (to - from) * k * k * (3 - 2 * k);
      this.show(p);
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }

  endQuarter() {
    const { p, to } = this.quarter;
    this.quarter = null;
    p.r = p.raw = to;
    if (this.turning) this.show(p); else this.settle(p);   // pressed again: it settles on release
  }

  drop(p, q) {
    const { slot, from } = this.drag;
    this.drag = null;
    cancelAnimationFrame(this.raf); p.k = 1;
    p.c.classList.remove('up');
    const t = this.rect(this.tray), root = this.rect(this.root), { bx, by, s } = this.geo;
    const inTray = q.px > t.x && q.py > t.y && q.px < t.x + t.w && q.py < t.y + t.h;
    if (slot) {
      const side = this.sideways(), out = side ? from.py - q.py : from.px - q.px;
      if (inTray && out < OUT) { this.toTray(p, q, slot); return; }
      if (inTray) {      // pulled toward the board but let go too early: it lands beside the strip
        const gap = this.cell * 0.6;
        if (side) p.y = Math.min(p.y, (t.y - by) / s - gap); else p.x = Math.min(p.x, (t.x - bx) / s - gap);
      }
      slot.remove();
      this.order = this.order.filter(i => i !== p.i);
      this.showRoll();
    } else if (inTray) { this.toTray(p, q); return; }
    p.x = (Math.max(20, Math.min(root.w - 20, bx + p.x * s)) - bx) / s;
    p.y = (Math.max(80, Math.min(root.h - 20, by + p.y * s)) - by) / s;
    p.c.style.zIndex = this.top();
    this.settle(p);
  }

  toTray(p, q, own) {
    p.where = 'tray'; p.raw = p.r; this.sel = null;
    if (own) { this.fill(own, p); this.showKnobs(); this.save(); return; }
    const slots = [...this.strip.children], next = slots.findIndex(d => {
      const b = this.rect(d), mx = b.x + b.w / 2, my = b.y + b.h / 2;
      return this.sideways() ? q.px < mx && q.py < b.y + b.h : q.py < b.y + b.h && (q.px < mx || q.py < b.y) || q.py < my - b.h / 2;
    });
    const n = next < 0 ? slots.length : next;
    this.order.splice(n, 0, p.i);
    this.strip.insertBefore(this.slot(p), slots[n] || null);
    this.showKnobs(); this.showRoll(); this.save();
  }

  /* A piece was let go on the table: does it fit here? */
  settle(p) {
    p.raw = p.r;
    const fits = Math.hypot(p.x - p.hx, p.y - p.hy) < NEAR * this.cell && Math.abs(turnDiff(p.r)) <= TURN_OK;
    if (fits) {
      p.c.style.transition = 'transform .14s ease-out';
      p.r = p.raw = p.r - turnDiff(p.r);      // the nearest full turn, so it does not spin
      p.where = 'set'; p.x = p.hx; p.y = p.hy; p.c.style.zIndex = 1;
      this.drawPiece(p, false);
      p.c.classList.add('snap');
      setTimeout(() => p.c.classList.remove('snap'), 500);
      this.sel = null;
      Sound.plink();
    }
    this.show(p); this.showKnobs();
    const won = this.pieces.every(x => x.where === 'set');
    if (won) {
      const token = this.token;
      this.busy = 'won'; this.hooks.won(this.level);      // kept at once: the child may leave during the ring
      this.ripple.finish(p.hx, p.hy, () => { if (token === this.token && this.busy === 'won') { this.full.className = 'show'; this.hooks.joy(); } });      // from now on the whole picture without cuts
    } else { if (fits) this.ripple.start(p.hx, p.hy); this.save(); }
  }

  save() {
    this.hooks.save({ level: this.level, order: [...this.order], pieces: this.pieces.map(p => [p.where, p.x, p.y, turnDiff(p.r)]) });
  }

  /* The help button (the owner's wish): the first piece on the strip that can be seen shows by itself where it belongs: it flies over its place, which glows, turns the right way up, goes in,
     and flies back. The child does it then. Only a copy moves, nothing is saved; any touch ends it. With an empty strip it is a piece from the table. */
  help() {
    if (this.busy || this.level == null || this.helping || this.drag || this.turning || this.quarter) return;
    this.hint(false);
    const t = this.rect(this.strip), seen = d => { const b = this.rect(d), x = b.x + b.w / 2, y = b.y + b.h / 2; return d.firstChild && x > t.x && y > t.y && x < t.x + t.w && y < t.y + t.h; };
    const slot = [...this.strip.children].find(seen), p = slot ? this.pieces[slot.dataset.i] : this.pieces.find(x => x.where === 'loose'); if (!p) return;
    const { bx, by, s } = this.geo, make = (name, z) => { const c = document.createElement('canvas'); c.className = name; c.style.cssText = `width:${this.cell * PIECE_BOX}px;z-index:${z}`; this.layer.append(c); return { path: p.path, hx: p.hx, hy: p.hy, x: p.hx, y: p.hy, r: 0, k: 1, c }; };
    const spot = make('piece spot', 860), g = make('piece up', 870), size = spot.c.width = spot.c.height = this.cell * PIECE_BOX, q = spot.c.getContext('2d');
    q.translate(size / 2 - p.hx, size / 2 - p.hy); q.lineJoin = 'round'; q.fillStyle = 'rgba(255,210,63,.55)'; q.fill(p.path); q.strokeStyle = '#ffb300'; q.lineWidth = 12; q.stroke(p.path); this.show(spot);
    this.drawPiece(g, true);
    let from = { x: p.x, y: p.y, k: 1 };
    if (slot) { const b = this.rect(slot); from = { x: (b.x + b.w / 2 - bx) / s, y: (b.y + b.h / 2 - by) / s, k: p.c.offsetWidth / (size * s) }; }
    p.c.style.visibility = 'hidden';
    const r = turnDiff(p.r), steps = [['go', 1000], ['turn', r ? 350 + 4 * Math.abs(r) : 0], ['in', 250], ['stay', 1100], ['back', 1000]], soft = k => k * k * (3 - 2 * k), t0 = performance.now();
    const h = this.helping = { p, spot, g }; Sound.pick?.();
    const go = now => {
      if (this.helping !== h) return;
      let ms = Math.max(0, now - t0), i = 0; while (i < steps.length && ms >= steps[i][1]) ms -= steps[i++][1];
      if (i === steps.length) { this.endHelp(); return; }
      const [name, len] = steps[i], k = soft(ms / len), fly = name === 'go' ? k : name === 'back' ? 1 - k : 1;
      g.x = from.x + (p.hx - from.x) * fly; g.y = from.y + (p.hy - from.y) * fly - 0.25 * this.cell * Math.sin(Math.PI * fly);
      g.r = name === 'go' ? r : name === 'turn' ? r * (1 - k) : name === 'back' ? r * k : 0;
      const high = name === 'in' ? 1.12 - 0.12 * k : name === 'stay' ? 1 : 1.12; g.k = name === 'back' ? 1 + (from.k - 1) * k : from.k + (high - from.k) * fly;
      if (name === 'stay' && !h.set) { h.set = true; g.c.classList.remove('up'); Sound.click(); }
      this.show(g); requestAnimationFrame(go);
    };
    go(t0);
  }
  endHelp() { const h = this.helping; if (!h) return; this.helping = null; h.p.c.style.visibility = ''; for (const o of [h.spot, h.g]) { o.c.remove(); o.c.width = 0; } }

  /* The finished picture over the board for a few seconds. */
  hint(on = !this.full.className) {
    if (this.busy || this.level == null) return;
    this.endHelp();
    clearTimeout(this.hintTimer);
    this.full.className = on ? 'show' : '';
    if (on) this.hintTimer = setTimeout(() => { this.full.className = ''; }, HINT_MS);
  }
}
