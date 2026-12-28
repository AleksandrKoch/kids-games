/* The pictures of the game "Color by number" (the owner's idea): made of cubes, with a face, quite unlike the pictures for coloring.
   A picture is a grid of cells. `colors`: a letter for each color, in the order of the numbers 1, 2, 3 ... `draw` lays shapes on the grid, later ones over earlier ones.
   Cells of one color that touch at a side are one section. Sections are saved by their first cell: changing a picture loses only what was begun. */

const CUBE_COLORS = {
  R: '#f0332b', O: '#ff8a1c', Y: '#ffd11c', L: '#8fdc3a', G: '#25a244', S: '#62cbff', B: '#2a62e0', V: '#8a45d0', U: '#c79cf5', P: '#ff7db5', H: '#ffcb9e', N: '#8f5532', A: '#929cab', K: '#25252c', W: '#ffffff',
};

/* Tools to draw with: x to the right, y down, a cell is 1 wide. A dot in a pattern leaves what is there, a minus empties. */
function cubeGrid(pic) {
  const { w, h } = pic, a = new Array(w * h).fill('');
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] = c === '-' ? '' : c; };
  const each = (test, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (test(x + 0.5, y + 0.5)) put(x, y, c); };
  const g = {
    E: (cx, cy, rx, ry, c) => each((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c),
    R: (x, y, rw, rh, c) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) put(x + i, y + j, c); },
    P: (pts, c) => each((x, y) => { let inside = false; pts.forEach(([ax, ay], k) => { const [bx, by] = pts[(k + 1) % pts.length]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; }); return inside; }, c),
    S: (x, y, rows) => rows.split('/').forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') put(x + i, y + j, c); })),
    mirror: () => { for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) a[y * w + w - 1 - x] = a[y * w + x]; },
    eyes: (x1, x2, y) => { for (const x of [x1, x2]) g.S(x, y, 'KKK/WKK/KKK/KKK'); },
    smile: (x, y) => g.S(x, y, 'KKKK/KPPK'),
  };
  pic.draw(g);
  return a;
}

const CUBE_PICTURES = [
  { id: 'watermelon', name: 'Watermelon', w: 22, h: 11, bg: ['#ffe45c', '#ffb703'], colors: 'RWGKP', draw: ({ E, S, eyes, smile }) => {
    E(11, 0, 11, 11, 'G'); E(11, 0, 9.8, 9.8, 'W'); E(11, 0, 8.2, 8.2, 'R'); eyes(6, 13, 1); smile(9, 5); S(4, 1, 'K'); S(17, 1, 'K'); S(10, 1, 'K');
  } },
  { id: 'strawberry', name: 'Strawberry', w: 18, h: 19, bg: ['#c9f2ff', '#5cc3f2'], colors: 'RGLYKWP', draw: ({ P, S, R, eyes, smile }) => {
    P([[1, 5], [3, 3], [15, 3], [17, 5], [17, 9], [15, 14], [11, 18.6], [7, 18.6], [3, 14], [1, 9]], 'R');
    P([[2, 3], [16, 3], [13, 6], [11, 4.6], [9, 7.2], [7, 4.6], [5, 6]], 'G'); R(8, 0, 2, 3, 'L'); eyes(4, 11, 8); smile(7, 12);
    for (const [x, y] of [[2, 6], [15, 6], [8, 9], [2, 12], [15, 12], [5, 14], [12, 14], [8, 16]]) S(x, y, 'Y');
  } },
  { id: 'pineapple', name: 'Pineapple', w: 16, h: 23, bg: ['#ffd0e6', '#ff8fc0'], colors: 'YOGLKWP', draw: ({ E, P, R, S, eyes, smile }) => {
    P([[8, 0], [10, 4], [14, 1.4], [12.6, 5], [15, 6], [15, 7.4], [11, 9], [5, 9], [1, 7.4], [1, 6], [3.4, 5], [2, 1.4], [6, 4]], 'G'); P([[8, 3], [10, 8.6], [6, 8.6]], 'L');
    E(8, 15.5, 7.4, 7.5, 'Y'); for (const [x, y] of [[4, 9], [10, 9], [7, 20], [2, 18], [12, 18], [7, 10]]) R(x, y, 2, 2, 'O'); eyes(3, 10, 12); smile(6, 16);
  } },
  { id: 'mushroom', name: 'Mushroom', w: 20, h: 18, bg: ['#d8f5b0', '#7fcf5a'], colors: 'RWHKPG', draw: ({ E, R, P, S }) => {
    P([[0, 18], [0, 16.4], [2, 15.4], [4, 16.4], [16, 16.4], [18, 15.4], [20, 16.4], [20, 18]], 'G'); P([[5, 9], [15, 9], [16, 17], [4, 17]], 'H');
    E(10, 9, 10, 9, 'R'); R(0, 9, 20, 9, '-'); P([[0, 18], [0, 16.4], [2, 15.4], [4, 16.4], [16, 16.4], [18, 15.4], [20, 16.4], [20, 18]], 'G'); P([[5, 9], [15, 9], [16, 17], [4, 17]], 'H');
    E(10, 4, 2.6, 2.6, 'W'); E(3.5, 6.5, 1.7, 1.7, 'W'); E(16.5, 6.5, 1.7, 1.7, 'W'); S(6, 10, 'KK/WK/KK'); S(12, 10, 'KK/WK/KK'); S(8, 13, 'KKKK/KPPK');
  } },
  { id: 'apple', name: 'Apple', w: 20, h: 20, bg: ['#dff7c0', '#93d65c'], colors: 'RGNKWP', draw: ({ E, R, S, eyes, smile }) => {
    E(6.6, 12.6, 6.6, 7.3, 'R'); E(13.4, 12.6, 6.6, 7.3, 'R'); R(9, 2, 2, 5, 'N'); E(14.5, 2.6, 3.6, 2.2, 'G'); eyes(5, 12, 9); smile(8, 13); R(2, 14, 2, 1, 'P'); R(16, 14, 2, 1, 'P'); S(3, 8, 'WW/W');
  } },
  { id: 'cherry', name: 'Cherry', w: 24, h: 20, bg: ['#ffe9f2', '#ffa9cb'], colors: 'RGLNKW', draw: ({ E, P, R, S }) => {
    P([[5, 9.6], [7.4, 9.6], [13, 1], [11, 1]], 'G'); P([[16.6, 9.6], [19, 9.6], [13, 1], [11, 1]], 'G'); E(18, 3, 4.4, 2.2, 'L'); R(10, 0, 4, 1, 'N');
    for (const x of [0, 12]) { E(x + 6, 14.2, 5.7, 5.8, 'R'); S(x + 2, 11, 'KK/WK/KK'); S(x + 8, 11, 'KK/WK/KK'); S(x + 4, 15, 'K..K/KKKK'); }
  } },
  { id: 'grapes', name: 'Grapes', w: 20, h: 22, bg: ['#fff3b0', '#ffd23f'], colors: 'VUGNKWP', draw: ({ E, R, S, eyes, smile }) => {
    for (const [x, y] of [[3, 9], [7.7, 8.4], [12.3, 8.4], [17, 9], [4.6, 13], [10, 13], [15.4, 13], [7, 16.6], [13, 16.6], [10, 19.2]]) E(x, y, 3, 2.9, 'V');
    R(9, 0, 2, 4, 'N'); E(5.6, 3.6, 3.1, 1.8, 'G'); E(14.4, 3.6, 3.1, 1.8, 'G'); R(8, 4, 4, 2, 'G'); eyes(5, 12, 9); smile(8, 14); for (const [x, y] of [[1, 8], [17, 8], [9, 8], [6, 16], [12, 17], [9, 19]]) R(x, y, 2, 2, 'U');
  } },
  { id: 'avocado', name: 'Avocado', w: 17, h: 21, bg: ['#ffd9ea', '#ff9cc6'], colors: 'GLNKWP', draw: ({ E, S, R }) => {
    E(8.5, 13.6, 8.4, 7.4, 'G'); E(8.5, 6.6, 5.4, 6.6, 'G'); E(8.5, 13.6, 7, 6, 'L'); E(8.5, 7, 4, 5.4, 'L'); E(8.5, 15.6, 3.3, 3.2, 'N'); S(5, 5, 'KK/WK/KK'); S(10, 5, 'KK/WK/KK'); S(7, 9, 'K.K/KKK'); R(3, 10, 2, 1, 'P'); R(12, 10, 2, 1, 'P');
  } },
  { id: 'fox', name: 'Fox', w: 21, h: 18, bg: ['#cdeefd', '#7cc7ee'], colors: 'OWKNP', draw: ({ P, S, R, mirror }) => {
    P([[1, 0], [3, 0], [9, 5], [11, 5], [11, 17.6], [8.6, 17.6], [4, 13], [1, 9]], 'O'); P([[0, 0], [4, 0], [5.4, 2.4], [0, 4]], 'N'); P([[3, 0], [9, 5], [9, 0]], '-'); P([[2.6, 4.2], [4.6, 3.6], [6, 5.4], [3, 6.8]], 'P');
    P([[2, 11], [5, 11], [8, 10.4], [9, 12], [11, 12], [11, 17.6], [8.6, 17.6], [4, 13]], 'W'); S(5, 7, 'KKK/WKK/KKK'); mirror(); S(13, 7, 'KKK/WKK/KKK'); S(9, 13, 'KKK/.K.');
  } },
  { id: 'koala', name: 'Koala', w: 22, h: 18, bg: ['#d9f7c4', '#8fd672'], colors: 'APKWG', draw: ({ E, S, R, P, mirror }) => {
    E(4, 5, 4, 4.4, 'A'); E(4, 5, 2.3, 2.7, 'P'); mirror(); E(11, 9.6, 8, 8.3, 'A'); E(11, 14.6, 3.6, 2, 'W');
    S(5, 7, 'KKK/WKK/KKK/KKK'); S(14, 7, 'KKK/WKK/KKK/KKK'); E(11, 11, 2.1, 3, 'K'); P([[10, 2], [12, 0], [16, 0], [14, 3], [11, 3.6]], 'G');
  } },
  { id: 'crab', name: 'Crab', w: 24, h: 18, bg: ['#fff0b8', '#ffc65a'], colors: 'RWKOP', draw: ({ E, S, P, R, mirror, smile }) => {
    E(3.6, 4.4, 3.6, 4.4, 'R'); P([[2.4, 0], [5, 0], [4, 4]], '-'); P([[3, 8], [5, 8], [7, 11], [5, 12]], 'R'); S(2, 13, '.OOO/OO../O...'); S(5, 15, '.OO/OO./O..'); S(7, 3, '.RR/.RR/.RR'); mirror();
    E(12, 11.6, 8, 5.4, 'R'); E(8.5, 3, 2.5, 3, 'W'); E(15.5, 3, 2.5, 3, 'W'); R(8, 2, 2, 3, 'K'); R(14, 2, 2, 3, 'K'); smile(10, 10); R(6, 10, 2, 1, 'P'); R(16, 10, 2, 1, 'P'); P([[7, 15], [17, 15], [15, 17.6], [9, 17.6]], 'O');
  } },
  { id: 'dinosaur', name: 'Dinosaur', w: 24, h: 20, bg: ['#ffdcc2', '#ff9f6b'], colors: 'GLOKWVP', draw: ({ P, S, R, E }) => {
    S(10, 1, '..O/.OO/OOO/.OO'); S(7, 6, '..O/.OO/OOO/OOO'); S(3, 9, '..O/.OO/OOO'); R(13, 1, 10, 7, 'G'); R(14, 0, 8, 1, 'G');
    P([[12, 5], [18, 7], [19, 12], [18, 17], [8, 17], [5, 15.6], [0, 14], [0, 11.6], [5, 11.6], [9, 9]], 'G'); R(8, 16, 4, 4, 'G'); R(14, 16, 4, 4, 'G');
    P([[15, 8], [18, 8], [19, 12], [18, 16], [13, 16], [13, 12]], 'L'); S(18, 10, 'GGG/..G'); S(16, 2, 'KKK/WKK/KKK'); S(21, 3, 'K'); S(18, 6, 'KKKK/KPPK'); E(9.5, 13, 1.6, 1.6, 'V'); S(4, 13, 'VV');
  } },
  { id: 'penguin', name: 'Penguin', w: 20, h: 21, bg: ['#e2f6ff', '#8fd2f5'], colors: 'KWORP', draw: ({ E, R, S, P }) => {
    E(5, 20, 3.6, 1.6, 'O'); E(15, 20, 3.6, 1.6, 'O'); P([[3, 9], [0, 14], [1, 16], [4, 14]], 'K'); P([[17, 9], [20, 14], [19, 16], [16, 14]], 'K'); E(10, 10, 8.6, 10, 'K'); E(7, 6.6, 3.2, 3.3, 'W'); E(13, 6.6, 3.2, 3.3, 'W'); R(8, 6, 4, 4, 'W'); E(10, 14.6, 5, 4, 'W');
    R(3, 11, 14, 2, 'R'); R(12, 13, 2, 3, 'R'); S(6, 5, 'KK/KK/KK'); S(12, 5, 'KK/KK/KK'); S(8, 8, 'OOOO/.OO.'); R(4, 8, 2, 1, 'P'); R(14, 8, 2, 1, 'P');
  } },
  { id: 'panda', name: 'Panda', w: 22, h: 20, bg: ['#ddf6c6', '#9ad977'], colors: 'WKRPG', draw: ({ E, S, R, mirror }) => {
    E(4, 4, 3.8, 3.8, 'K'); mirror(); E(11, 10.4, 10, 8.3, 'W'); E(6, 9.6, 2.7, 3, 'K'); E(16, 9.6, 2.7, 3, 'K'); S(6, 8, 'W'); S(15, 8, 'W'); S(10, 11, 'KK'); S(9, 13, 'KKKK/KPPK'); R(3, 13, 2, 1, 'P'); R(17, 13, 2, 1, 'P');
    S(6, 17, 'RRR....RRR/RRRRRRRRRR/RRR....RRR'); S(11, 0, '.GGG/GGGG/GG..');
  } },
  { id: 'lion', name: 'Lion', w: 22, h: 21, bg: ['#d4f1ff', '#79c8f0'], colors: 'YONKWP', draw: ({ E, S, eyes }) => {
    E(11, 10.5, 10.6, 10.2, 'O'); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; E(11 + 9.7 * Math.cos(a), 10.5 + 9.3 * Math.sin(a), 1.8, 1.8, 'N'); }
    E(11, 11, 7.3, 7.2, 'Y'); eyes(6, 13, 7); E(11, 14.4, 3.7, 2.5, 'W'); S(9, 12, 'KKKK/.KK.'); S(10, 15, 'PP');
  } },
  { id: 'frog', name: 'Frog', w: 22, h: 18, bg: ['#ffe3f0', '#ffa3c9'], colors: 'GLWKPY', draw: ({ E, S, R }) => {
    E(5.5, 4.4, 4, 4.4, 'G'); E(16.5, 4.4, 4, 4.4, 'G'); E(11, 11.4, 10.9, 6.6, 'G'); E(11, 17, 6, 2.6, 'L'); E(5.5, 4.5, 2.7, 3, 'W'); E(16.5, 4.5, 2.7, 3, 'W'); R(5, 3, 2, 3, 'K'); R(15, 3, 2, 3, 'K');
    S(5, 10, 'K..........K/KKKKKKKKKKKK'); R(9, 12, 4, 2, 'P'); R(1, 11, 2, 1, 'P'); R(19, 11, 2, 1, 'P'); S(8, 2, 'Y.YY.Y/YYYYYY/YYYYYY');
  } },
  { id: 'taxi', name: 'Taxi', w: 25, h: 15, bg: ['#c5dcff', '#6fa4f5'], colors: 'YSKWAORP', draw: ({ P, R, S, E }) => {
    S(9, 0, 'OOOOOO/KKWWKK'); P([[1, 7], [5, 6.4], [8, 2], [17, 2], [20, 6.4], [24, 7], [25, 9], [25, 13], [0, 13], [0, 8]], 'Y'); P([[6.4, 7], [9, 3], [12, 3], [12, 7]], 'S'); P([[13, 7], [13, 3], [16, 3], [18.6, 7]], 'S');
    R(0, 8, 1, 2, 'R'); R(24, 8, 1, 2, 'O'); S(8, 8, 'KK/WK'); S(15, 8, 'KK/WK'); S(10, 10, 'KKKKK/.PPP.');
    for (const x of [5.5, 19.5]) { E(x, 12, 3, 3, 'K'); E(x, 12, 1.2, 1.2, 'A'); }
  } },
  { id: 'fire-truck', name: 'Fire truck', w: 26, h: 17, bg: ['#fff3c0', '#ffd257'], colors: 'RYSKWAB', draw: ({ R, S, E, P }) => {
    R(0, 3, 17, 2, 'A'); for (const x of [4, 11]) R(x, 3, 2, 2, 'Y'); R(19, 2, 3, 2, 'B'); R(0, 6, 16, 8, 'R'); R(1, 5, 2, 1, 'K'); R(13, 5, 2, 1, 'K'); P([[16, 14], [16, 4], [23, 4], [25, 9], [26, 10], [26, 14]], 'R');
    S(20, 5, 'SS./SS./SSS/SSS'); R(17, 5, 2, 4, 'S'); R(0, 10, 26, 1, 'W'); R(24, 11, 2, 1, 'Y'); S(3, 7, 'KK/WK'); S(9, 7, 'KK/WK'); S(6, 8, 'KK'); for (const x of [5.5, 20.5]) { E(x, 14, 3, 3, 'K'); E(x, 14, 1.2, 1.2, 'A'); }
  } },
  { id: 'rocket', name: 'Rocket', w: 18, h: 24, bg: ['#5a5fd6', '#2b2f8f'], colors: 'WRSKOYP', draw: ({ P, E, R, S }) => {
    P([[0, 19], [0, 15], [5, 10], [5, 18]], 'R'); P([[18, 19], [18, 15], [13, 10], [13, 18]], 'R'); P([[9, -1], [13, 4.6], [14.6, 11], [13, 18], [5, 18], [3.4, 11], [5, 4.6]], 'W'); P([[9, -2], [14, 4], [14, 5], [4, 5], [4, 4]], 'R'); P([[0, 0], [8, 0], [8, 1], [5, 4.6], [0, 9]], '-'); P([[18, 0], [10, 0], [10, 1], [13, 4.6], [18, 9]], '-'); R(4, 16, 10, 2, 'R');
    E(9, 9.6, 4.2, 4, 'S'); S(6, 8, 'KK/WK/KK'); S(10, 8, 'KK/WK/KK'); S(8, 11, 'PP'); P([[5, 18], [13, 18], [11.6, 21], [9, 24], [6.4, 21]], 'O'); P([[7, 18], [11, 18], [9, 22]], 'Y');
  } },
  { id: 'monster-truck', name: 'Monster truck', w: 26, h: 18, bg: ['#d6f7e6', '#6fd6a8'], colors: 'VLSKAWYP', draw: ({ P, R, S, E }) => {
    P([[0, 5], [7, 5], [9, 0], [17, 0], [20, 5], [25, 6], [26, 11], [0, 11]], 'V'); P([[9, 5], [10.4, 1], [13, 1], [13, 5]], 'S'); S(14, 1, 'SS./SSS/SSS/SSS');
    R(8, 9, 10, 2, 'L'); R(9, 0, 8, 1, 'L'); R(24, 7, 2, 2, 'Y'); S(9, 6, 'KK/WK'); S(15, 6, 'KK/WK'); S(11, 8, 'KKKK/KPPK'); R(8, 11, 10, 2, 'A');
    for (const x of [5.5, 20.5]) { E(x, 12.6, 5.4, 5.4, 'K'); E(x, 12.6, 2.6, 2.6, 'A'); E(x, 12.6, 1.2, 1.2, 'Y'); }
  } },
  { id: 'school-bus', name: 'School bus', w: 26, h: 17, bg: ['#cfeaff', '#7ab9f2'], colors: 'YSKARWP', draw: ({ R, S, E, P }) => {
    R(0, 2, 21, 12, 'Y'); R(21, 7, 4, 7, 'Y'); R(3, 1, 2, 1, 'R'); R(16, 1, 2, 1, 'R'); for (const x of [2, 6, 10, 14]) R(x, 4, 3, 3, 'S'); R(18, 4, 3, 4, 'S'); R(24, 9, 2, 2, 'W'); R(23, 12, 3, 2, 'A');
    S(8, 8, 'KK/WK'); S(15, 8, 'KK/WK'); S(10, 10, 'KKKKK/.PPP.'); for (const x of [5.5, 19.5]) { E(x, 14, 3, 3, 'K'); E(x, 14, 1.2, 1.2, 'A'); }
  } },
  { id: 'steam-train', name: 'Steam train', w: 26, h: 20, bg: ['#fff0c4', '#ffcf6b'], colors: 'GRKYSAWP', draw: ({ R, S, E, P }) => {
    R(1, 4, 8, 12, 'R'); R(0, 2, 10, 2, 'K'); R(3, 6, 4, 4, 'S'); R(9, 7, 14, 7, 'G'); R(17, 2, 3, 5, 'K'); R(16, 1, 5, 2, 'R'); R(11, 5, 4, 2, 'Y'); R(23, 8, 2, 4, 'Y'); R(9, 14, 14, 2, 'R'); P([[23, 13], [26, 19], [23, 19]], 'Y');
    S(11, 8, 'KK/WK'); S(18, 8, 'KK/WK'); S(13, 10, 'KKKKK/.PPP.'); for (const x of [4.5, 11.5, 18.5]) { E(x, 17, 3, 3, 'K'); E(x, 17, 1.2, 1.2, 'A'); }
  } },
  { id: 'helicopter', name: 'Helicopter', w: 27, h: 18, bg: ['#d8ecff', '#86b8f7'], colors: 'OSRAKWYP', draw: ({ R, S, E, P }) => {
    R(5, 0, 21, 1, 'A'); R(14, 1, 3, 3, 'K'); P([[1, 6], [10, 6], [10, 11], [1, 8.6]], 'O'); P([[0, 2], [3, 2], [4, 6], [4, 9], [1, 9]], 'R'); E(16.5, 9.4, 9, 6.2, 'O'); S(18, 5, 'SSSSS/SSSSSS/SSSSSSS/SSSSSSS'); R(24, 10, 2, 2, 'Y');
    S(9, 8, 'KK/WK'); S(15, 8, 'KK/WK'); S(11, 11, 'KKKK/KPPK'); R(11, 15, 2, 2, 'A'); R(20, 15, 2, 2, 'A'); R(8, 17, 17, 1, 'K');
  } },
  { id: 'tractor', name: 'Tractor', w: 25, h: 21, bg: ['#fff2b8', '#ffc94d'], colors: 'GRKYSAWP', draw: ({ R, S, E }) => {
    R(5, 0, 12, 2, 'R'); R(6, 2, 10, 8, 'G'); R(8, 3, 6, 4, 'S'); R(10, 8, 15, 8, 'G'); R(20, 3, 2, 5, 'A'); S(14, 9, 'KK/WK'); S(21, 9, 'KK/WK'); S(16, 11, 'KKKKK/.PPP.'); E(6.5, 14.4, 6.4, 6.4, 'K'); E(6.5, 14.4, 3.2, 3.2, 'Y'); E(6.5, 14.4, 1.2, 1.2, 'R'); E(20.5, 17.5, 3.4, 3.4, 'K'); E(20.5, 17.5, 1.3, 1.3, 'Y');
  } },
];

/* The sections of a picture: cells of one color joined at their sides, each with the places of its number, where there is most room. */
function cubeSections(pic) {
  if (pic.sections) return pic;
  const { w, h } = pic, cells = pic.cells = cubeGrid(pic), of = pic.of = new Array(w * h).fill(-1), list = pic.sections = [];
  cells.forEach((c, i) => {
    if (!c || of[i] >= 0) return;
    const s = { id: i, k: list.length, n: pic.colors.indexOf(c) + 1, color: CUBE_COLORS[c], cells: [i], set: false }; of[i] = s.k; list.push(s);
    for (let q = 0; q < s.cells.length; q++) { const j = s.cells[q], x = j % w; for (const [t, ok] of [[j - 1, x > 0], [j + 1, x < w - 1], [j - w, j >= w], [j + w, j < w * (h - 1)]]) if (ok && of[t] < 0 && cells[t] === c) { of[t] = s.k; s.cells.push(t); } }
  });
  for (const s of list) {
    // squares of free cells: the bigger, the better; of the same size the one nearest to the middle
    const mine = (x, y) => x >= 0 && y >= 0 && x < w && y < h && of[y * w + x] === s.k, mx = s.cells.reduce((a, i) => a + i % w, 0) / s.cells.length, my = s.cells.reduce((a, i) => a + Math.floor(i / w), 0) / s.cells.length, spots = [];
    for (const i of s.cells) { const x = i % w, y = Math.floor(i / w); let d = 1; for (;;) { let ok = true; for (let j = 0; j <= d && ok; j++) ok = mine(x + d, y + j) && mine(x + j, y + d); if (!ok) break; d++; } spots.push({ x: x + d / 2, y: y + d / 2, d, far: Math.hypot(x + d / 2 - 0.5 - mx, y + d / 2 - 0.5 - my) }); }
    spots.sort((a, b) => b.d - a.d || a.far - b.far); s.spots = [];
    for (const p of spots) if (s.spots.length < 1 + Math.min(2, Math.floor(s.cells.length / 28)) && p.d >= Math.min(2, spots[0].d) && s.spots.every(q => Math.hypot(p.x - q.x, p.y - q.y) > 7)) s.spots.push(p);
  }
  return pic;
}

/* A small flat picture of the cubes for the menu. */
function cubeThumb(pic) {
  if (pic.thumb) return pic.thumb;
  const { w, h, cells, bg } = cubeSections(pic), u = Math.min(300 / (w + 1), 215 / (h + 1)), D = 5, each = fn => cells.map((c, i) => c ? fn(i % w, Math.floor(i / w), CUBE_COLORS[c]) : '').join('');
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, b = a + Math.PI / 12; return `<path d="M200 150L${200 + 400 * Math.cos(a)} ${150 + 400 * Math.sin(a)}L${200 + 400 * Math.cos(b)} ${150 + 400 * Math.sin(b)}Z"/>`; }).join('');
  const behind = Array.from({ length: D }, (_, k) => D - k).map(d => `<g transform="translate(${-d * 0.24} ${d * 0.2})">${each((x, y, c) => `<path d="M${x} ${y}h1v1h-1z" fill="${c}" stroke="${c}" stroke-width=".04"/>`)}<g fill="#0a1030" opacity="${d % 2 ? 0.3 : 0.24}">${each((x, y) => `<path d="M${x} ${y}h1.02v1.02h-1.02z"/>`)}</g></g>`).join('');
  const front = each((x, y, c) => `<rect x="${x + 0.03}" y="${y + 0.03}" width=".94" height=".94" rx=".14" fill="${c}"/><path d="M${x + 0.12} ${y + 0.13}h.76" stroke="#fff" stroke-width=".09" stroke-linecap="round" opacity=".4"/>`);
  return pic.thumb = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 400 300"><defs><radialGradient id="g"><stop stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient></defs><path d="M0 0h400v300H0z" fill="url(#g)"/><g fill="#fff" opacity=".16">${rays}</g><ellipse cx="200" cy="278" rx="120" ry="10" fill="#0a1030" opacity=".18"/><g transform="translate(204 146) rotate(-5) scale(${u}) translate(${-w / 2} ${-h / 2})">${behind}<g fill="#0a1030">${each((x, y, c) => `<path d="M${x} ${y}h1v1h-1z" fill="${c}"/>`)}</g><g opacity=".3">${each((x, y) => `<path d="M${x} ${y}h1v1h-1z" fill="#0a1030"/>`)}</g>${front}</g></svg>`);
}
