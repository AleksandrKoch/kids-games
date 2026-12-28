/* All artwork is drawn by hand as SVG for this game, nothing is taken from the web.

   A coloring picture is SVG markup on a 1600 x 1200 sheet. Shapes get a white fill and a
   black outline from the wrapper in artSvg(), so a later shape hides what is behind it.
   Every closed outline becomes one area for "Fill" and "Stay inside": keep the outlines
   closed, and avoid areas smaller than a fingertip (about 60 units). */

const SHEET_W = 1600, SHEET_H = 1200;

/* The child's colors. In the artwork a color word before a shape, as in red + P(...), sets the
   hint color of that shape and of all shapes after it, until the next color word. */
const PALETTE = {
  red: ['Red', '#ef3e36'], orange: ['Orange', '#ff8c1a'], yellow: ['Yellow', '#ffd91a'], lime: ['Light green', '#7ed348'],
  green: ['Green', '#23964a'], sky: ['Light blue', '#4fc3f7'], blue: ['Blue', '#2457d6'], purple: ['Purple', '#8e44c9'],
  pink: ['Pink', '#ff7eb6'], peach: ['Peach', '#ffc79a'],
  brown: ['Brown', '#8a5230'], gray: ['Gray', '#9aa1aa'], black: ['Black', '#2b2b2b'], white: ['White', '#ffffff'],
};

const CATEGORIES = [
  { id: 'vehicles', name: 'Vehicles', bg: '#ffd23f', icon: `
    <path d="M10 66V52q0-6 7-7l9-2q8-19 25-19h9q14 0 23 19 9 1 9 11v12z" fill="#ef3e36"/>
    <path d="M34 43q6-11 16-11v11zM56 32q12 0 18 11H56z" fill="#d9f1ff"/>
    <circle cx="29" cy="67" r="10" fill="#22223b"/><circle cx="72" cy="67" r="10" fill="#22223b"/>
    <circle cx="29" cy="67" r="4" fill="#fff"/><circle cx="72" cy="67" r="4" fill="#fff"/>` },
  { id: 'animals', name: 'Animals', bg: '#ffb4a2', icon: `
    <path d="M20 14l22 14H58l22-14 3 34H17z" fill="#e8872b"/>
    <ellipse cx="50" cy="54" rx="34" ry="30" fill="#f59f3a"/>
    <ellipse cx="50" cy="66" rx="17" ry="13" fill="#fff1dc"/>
    <circle cx="36" cy="48" r="5" fill="#22223b"/><circle cx="64" cy="48" r="5" fill="#22223b"/>
    <path d="M44 59h12l-6 7z" fill="#22223b"/><path d="M50 66q-5 8-10 3M50 66q5 8 10 3" fill="none" stroke="#22223b" stroke-width="3" stroke-linecap="round"/>` },
  { id: 'people', name: 'People', bg: '#a9def9', icon: `
    <path d="M16 90q2-28 34-28t34 28z" fill="#2b59c3"/><path d="M42 58h16v10q-8 8-16 0z" fill="#d99a6c"/>
    <circle cx="50" cy="44" r="21" fill="#eab083"/>
    <path d="M24 36q2-24 26-24t26 24z" fill="#ef3e36"/><path d="M17 34h66q0 8-6 8H23q-6 0-6-8z" fill="#c92a24"/>
    <path d="M43 17h14v13q-7 6-14 0z" fill="#ffd23f"/>
    <circle cx="42" cy="48" r="3" fill="#22223b"/><circle cx="58" cy="48" r="3" fill="#22223b"/>
    <path d="M42 55q8 7 16 0" fill="none" stroke="#22223b" stroke-width="3" stroke-linecap="round"/>` },
  { id: 'food', name: 'Fruits and veggies', bg: '#d8f3a6', icon: `
    <path d="M50 32q-32-14-34 18 2 34 24 38 5 0 10-3 5 3 10 3 22-4 24-38-2-32-34-18z" fill="#ef3e36"/>
    <path d="M50 32q-1-12 5-20" fill="none" stroke="#7a4a21" stroke-width="5" stroke-linecap="round"/>
    <path d="M55 22q8-14 25-10-6 15-25 10z" fill="#3fa34d"/>
    <path d="M26 48q1-10 9-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'plants', name: 'Flowers and trees', bg: '#f9c6e0', icon: `
    <path d="M50 52v40" stroke="#2f8f46" stroke-width="6" stroke-linecap="round"/>
    <path d="M50 82q-20 2-24-15 20-2 24 15zM50 76q18 0 23-16-20-1-23 16z" fill="#3fa34d"/>
    <g fill="#d6368f"><circle cx="50" cy="18" r="12"/><circle cx="67" cy="30" r="12"/><circle cx="61" cy="49" r="12"/><circle cx="39" cy="49" r="12"/><circle cx="33" cy="30" r="12"/></g>
    <circle cx="50" cy="35" r="11" fill="#ffd23f"/>` },
  { id: 'buildings', name: 'Buildings', bg: '#ffcf99', icon: `
    <path d="M66 18h10v20H66z" fill="#8a4b2a"/><path d="M20 46h60v42H20z" fill="#fff6e5"/>
    <path d="M50 12L10 48h80z" fill="#ef3e36"/>
    <path d="M42 62h16v26H42z" fill="#2b59c3"/><path d="M26 56h11v12H26zM63 56h11v12H63z" fill="#6cc5f5"/>` },
  { id: 'landscapes', name: 'Places outside', bg: '#bfe9ff', icon: `
    <circle cx="74" cy="24" r="11" fill="#ffb703"/>
    <path d="M4 80l30-54 30 54z" fill="#6f7fb5"/><path d="M34 26l10 18-10-5-10 5z" fill="#fff"/>
    <path d="M40 80l24-38 30 38z" fill="#8c9ad0"/>
    <path d="M4 74q24-14 46 0t46-2v18H4z" fill="#3fa34d"/>` },
];

const PER_CATEGORY = 10;   // planned pictures in each category; missing ones show as "Soon"

const PICTURES = [
  { id: 'car', cat: 'vehicles', name: 'Car', art: `
    <!-- body, with both wheel arches cut out --><!red>
    <path d="M215 800C185 800 170 780 172 745L180 625C183 578 205 555 250 547C300 538 345 532 385 520
      C440 400 520 330 640 316C740 305 850 308 920 326C1010 350 1080 430 1140 520
      C1250 530 1350 550 1400 590C1435 618 1447 660 1447 720L1447 750C1447 785 1430 800 1400 800
      L1302 800A165 165 0 0 0 978 800L622 800A165 165 0 0 0 298 800Z"/>
    <!-- windows --><!sky>
    <path d="M462 515C500 435 560 388 655 379L728 374L728 515Z"/>
    <path d="M784 372C880 368 935 380 975 412C1015 445 1040 480 1062 515L784 515Z"/>
    <!-- door --><!red>
    <path d="M756 560L1085 560C1085 610 1070 628 1035 645C985 670 950 705 940 755L756 755Z"/>
    <!black><rect x="792" y="596" width="104" height="34" rx="17"/>
    <!-- mirror --><!red>
    <path d="M1010 470C1050 462 1082 478 1084 505C1085 527 1070 535 1045 535L1020 535C1000 535 990 475 1010 470Z"/>
    <!-- lights --><!yellow>
    <path d="M1318 592C1378 588 1428 618 1437 680C1375 690 1325 655 1318 592Z"/>
    <!red><path d="M178 612L222 612Q242 612 242 632L242 672Q242 692 222 692L174 692Z"/>
    <!-- bumpers --><!black>
    <rect x="1328" y="722" width="150" height="76" rx="34"/>
    <rect x="140" y="722" width="142" height="76" rx="34"/>
    <!-- wheels -->
    <circle cx="460" cy="830" r="134"/><!white><circle cx="460" cy="830" r="80"/><!black><circle cx="460" cy="830" r="30"/>
    <circle cx="1140" cy="830" r="134"/><!white><circle cx="1140" cy="830" r="80"/><!black><circle cx="1140" cy="830" r="30"/>` },
];

/* Resolves the color words. colored: the finished picture for the hint; otherwise white shapes. */
function shapes(pic, colored) {
  let color = 'white';
  return pic.art.replace(/<!(\w+)>|<(path|circle|ellipse|rect)\b([^>]*)/g, (all, word, tag, rest) => {
    if (word) { color = word; return ''; }
    if (rest.includes('stroke="@"')) return all.replace('@', colored ? PALETTE[color][1] : '#fff');      // a letter
    return !colored || rest.includes('fill=') ? all : `<${tag} fill="${PALETTE[color][1]}"${rest}`;
  });
}

function artSvg(pic, colored) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}" height="${SHEET_H}" viewBox="0 0 ${SHEET_W} ${SHEET_H}">` +
    `<g fill="#fff" stroke="#000" stroke-width="13" stroke-linejoin="round" stroke-linecap="round">${shapes(pic, colored)}</g></svg>`;
}
const artUrl = (pic, colored = false) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artSvg(pic, colored));
/* the painted picture of the puzzle (tools/painter): 1600 x 1200, the small one 480 x 360 */
const paintedUrl = (pic, small = false) => `puzzles/${pic.id}${small ? '-small' : ''}.webp`;

/* ---------- helpers for the art-*.js files ---------- */

const draw = {
  add: (cat, id, name, art) => PICTURES.push({ id, cat, name, art }),
  P: (d, more = '') => `<path d="${d}" ${more}/>`,                       // closed shape
  L: d => `<path d="${d}" fill="none"/>`,                                // open line
  B: d => `<path d="${d}" fill="#000"/>`,                                // solid black shape
  C: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`,
  D: (x, y, r = 20) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000" stroke="none"/>`,   // black dot
  E: (x, y, rx, ry, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})"/>`,
  R: (x, y, w, h, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`,
  /* move, scale and turn a group, keeping the outline width */
  at: (x, y, s, art, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" stroke-width="${13 / Math.abs(s)}">${art}</g>`,
  /* the same shapes on both sides of the sheet's middle */
  both: art => art + `<g transform="translate(1600 0) scale(-1 1)">${art}</g>`,
  /* n copies of a shape turned around a point */
  ring: (n, x, y, art, start = 0) => Array.from({ length: n }, (_, i) => `<g transform="translate(${x} ${y}) rotate(${start + i * 360 / n})">${art}</g>`).join(''),
  each: (list, fn) => list.map(fn).join(''),
};
for (const c in PALETTE) draw[c] = `<!${c}>`;
Object.assign(draw, {
  back: color => color + draw.R(-30, -30, 1660, 1260),   // hint color of the background
  wheel: (x, y, r) => draw.black + draw.C(x, y, r) + draw.white + draw.C(x, y, r * 0.58) + draw.black + draw.C(x, y, r * 0.22),
  cloud: (x, y, s = 1) => draw.at(x, y, s, draw.white + draw.P('M-130 50q-70 0-70-60q0-60 65-62q20-78 105-78q75 0 100 62q90-8 90 70q0 68-75 68Z')),
  star: (x, y, r, color = draw.yellow) => color + draw.P('M' + Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * (i / 5 - 0.5), k = i % 2 ? r * 0.48 : r;
    return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`;
  }).join('L') + 'Z'),
  sun: (x, y, r) => draw.yellow + draw.ring(8, x, y, draw.P(`M${-r * 0.42} ${-r * 1.24}L0 ${-r * 1.95}L${r * 0.42} ${-r * 1.24}Z`)) + draw.C(x, y, r),
  snowflake: (x, y) => draw.ring(3, x, y, draw.L('M0-75V75M-24-72L0-46L24-72M-24 72L0 46L24 72')),
  /* trees stand on (x, y) */
  pine: (x, y, s = 1) => draw.at(x, y, s, draw.brown + draw.R(-28, -90, 56, 90) + draw.green + draw.P('M0-330L170-80H-170Z') + draw.P('M0-450L140-220H-140Z') + draw.P('M0-560L105-350H-105Z')),
  tree: (x, y, s = 1) => draw.at(x, y, s, draw.brown + draw.P('M-40 0L-28-220H28L40 0Z') +
    draw.green + draw.P('M-90-180Q-210-180-210-290Q-210-380-130-400Q-130-530 0-530Q130-530 130-400Q210-380 210-290Q210-180 90-180Z')),
  flower: (x, y, s = 1, n = 6, color = draw.pink) => draw.at(x, y, s, color + draw.ring(n, 0, 0, draw.E(0, -95, 48, 62)) + draw.yellow + draw.C(0, 0, 52)),
});

/* Simple backgrounds. They come first in a picture and reach past the edges of the sheet. */
const scene = {
  ground: (y, color) => color + draw.P(`M-30 ${y}H1630V1230H-30Z`),
  hills: (y, color) => color + draw.P(`M-30 ${y}Q400 ${y - 80} 800 ${y}T1630 ${y}V1230H-30Z`),
  stripes: y => draw.white + draw.each([0, 1, 2, 3, 4], i => draw.R(50 + i * 330, y, 180, 38, 6)),
  air: () => draw.back(draw.sky) + draw.sun(185, 185, 82) + draw.cloud(1390, 180, 0.75),
  meadow: (y = 880, color = draw.lime) => scene.air() + scene.hills(y, color),
  road: () => draw.back(draw.sky) + draw.sun(1420, 180, 82) + draw.cloud(210, 140, 0.65) + scene.ground(700, draw.lime) + scene.ground(890, draw.gray) + scene.stripes(1060),
  room: (wall, floor, y = 980) => draw.back(wall) + scene.ground(y - 45, draw.white) + scene.ground(y, floor),
  rug: (color, y = 1090) => color + draw.E(800, y, 600, 85),
  table: (wall, cloth, y = 900) => draw.back(wall) + scene.ground(y, draw.white) + scene.ground(y + 70, cloth),
  house: (x, color) => color + draw.R(x, 400, 330, 600) + draw.yellow + draw.each([0, 1, 2, 3], i => draw.R(x + 50 + (i % 2) * 135, 460 + (i >> 1) * 170, 95, 110, 6)),
  street: () => draw.back(draw.sky) + scene.house(50, draw.pink) + scene.house(1220, draw.purple) + scene.ground(900, draw.lime) + scene.ground(1010, draw.gray),
};
