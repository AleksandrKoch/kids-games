/* Screens, buttons, saving and voice. Addresses: "" home, #coloring categories,
   #<category> its pictures, #<picture> coloring it. Puzzles: #puzzle, #puzzle-<category>,
   #puzzle-<picture>; a puzzle game is saved in the same store under that name.
   #water: water to splash with, no end, nothing is saved.
   #write: the writing game: words in a new random order every time, nothing is saved.
   #stickers: the groups of photos of the sticker game; #stickers-<group>: its photos; #stickers-<photo>: one of them, saved under this name.
   #drive: the driving game, saved as drive; #drive-car: the same from the parking lot of the factory (its car is saved as drive-car); #drive-tune: with sliders for the camera.
   #factory: the car factory, saved as factory;
   #city: the city game, saved as city; #city-full: a full district by chance, to try the speed, not saved.
   #railway: the train game, saved as railway (train is a picture).
   #build: which model to build; #build-car, #build-truck, #build-bus, #build-house, #build-apartment and #build-plane: the building game, saved under these names. */

const $ = id => document.getElementById(id);

const COLORS = Object.values(PALETTE);

const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: line('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  undo: line('<path d="M8 5L3 10l5 5"/><path d="M3 10h11a6 6 0 010 12h-3" transform="translate(0 -1.5)"/>'),
  clear: line('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
  help: 'help',      // the word itself (the owner's wish: the light bulb and the sign with the hand were not understood)
  prev: line('<path d="M15 5l-7 7 7 7"/>'), next: line('<path d="M9 5l7 7-7 7"/>'),
  /* How hard: steps going up. The round arrow (turn) always means: start over. */
  level: line('<path d="M3 20h18M5.500 20v-5h4.500v5M10 20v-9.500h4.500V20M14.500 20V5H19v15"/>'),
  turn: line('<path d="M19.500 12a7.500 7.500 0 11-2.200-5.300L20 9.500"/><path d="M20 4v5.500h-5.500"/>'),
  done: line('<path d="M4 13l5 5L20 6"/>'),
  mute: line('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'),
  low: line('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor"/><path d="M15.500 9.500a4 4 0 010 5"/>'),
  loud: line('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor"/><path d="M15.500 9.500a4 4 0 010 5M18 6.500a8 8 0 010 11"/>'),
};
const art = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const TOOL_ART = {
  marker: art('<path d="M17 20h14v22a4 4 0 01-4 4h-6a4 4 0 01-4-4z" fill="#22223b"/><path d="M17 27h14v8H17z" fill="var(--c)"/><path d="M18 20l2-9h8l2 9z" fill="#8d93a8"/><path d="M20 11l1-7 6-2 1 9z" fill="var(--c)" stroke="#22223b" stroke-width="1.5"/>'),
  pencil: art('<path d="M19 17h10v24H19z" fill="#ffb703"/><path d="M22.500 17h3v24h-3z" fill="#e09a00"/><path d="M19 39h10v5a2 2 0 01-2 2h-6a2 2 0 01-2-2z" fill="#ff7eb6"/><path d="M19 17l5-14 5 14z" fill="#f3d3ab"/><path d="M22 8.500L24 3l2 5.500z" fill="var(--c)" stroke="#22223b" stroke-width="1"/>'),
  eraser: art('<g transform="rotate(38 24 24)" stroke="#22223b" stroke-width="2" stroke-linejoin="round"><path d="M15 27h18v12a5 5 0 01-5 5h-8a5 5 0 01-5-5z" fill="#ff7eb6"/><path d="M15 6a3 3 0 013-3h12a3 3 0 013 3v21H15z" fill="#3d6fe0"/><path d="M15 11h18M15 20h18" stroke="#fff" stroke-width="3"/><path d="M15 27V6a3 3 0 013-3h12a3 3 0 013 3v21z" fill="none"/></g>'),
  free: art('<circle cx="24" cy="24" r="14" fill="#fff" stroke="#22223b" stroke-width="3"/><path d="M4 33C12 8 17 10 18 24s6 14 10 0 8-12 16-10" fill="none" stroke="var(--c)" stroke-width="7" stroke-linecap="round" opacity=".9"/>'),
  inside: art('<defs><clipPath id="ci"><circle cx="24" cy="24" r="17"/></clipPath></defs><circle cx="24" cy="24" r="17" fill="#fff"/><path d="M2 34C12 6 17 10 18 24s6 14 10 0 8-14 20-10" fill="none" stroke="var(--c)" stroke-width="8" clip-path="url(#ci)"/><circle cx="24" cy="24" r="17" fill="none" stroke="#22223b" stroke-width="3"/>'),
  fill: art('<path d="M9 23L23 9l15 15-13 13a4 4 0 01-6 0L9 27a3 3 0 010-4z" fill="#fff" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M11 25h25L24 36a3 3 0 01-4 0z" fill="var(--c)"/><path d="M17 15l-5-9" stroke="#22223b" stroke-width="3" stroke-linecap="round"/><path d="M41 29q5 8 0 11-6-3 0-11z" fill="var(--c)" stroke="#22223b" stroke-width="1.500"/>'),
};
const STAR = '<svg class="star" viewBox="0 0 48 48" aria-label="Done"><path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="#ffd23f" stroke="#22223b" stroke-width="2.500" stroke-linejoin="round"/></svg>';

/* ---------- saving: one record per picture, on this device ---------- */

const Store = {
  mem: new Map(), db: null,
  open() {
    return this.db ||= new Promise(ok => {
      try {
        const r = indexedDB.open('kids-game', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('coloring', { keyPath: 'id' });
        r.onsuccess = () => ok(r.result);
        r.onerror = r.onblocked = () => ok(null);
      } catch (e) { ok(null); }
    });
  },
  async run(mode, fn) {
    const db = await this.open();
    if (!db) return null;
    return new Promise(ok => {
      try {
        const tx = db.transaction('coloring', mode), rq = fn(tx.objectStore('coloring'));
        tx.oncomplete = () => ok(rq.result);
        tx.onerror = tx.onabort = () => ok(null);
      } catch (e) { ok(null); }
    });
  },
  async get(id) { return this.mem.get(id) || await this.run('readonly', s => s.get(id)) || null; },
  remove(id) { this.mem.delete(id); return this.run('readwrite', s => s.delete(id)); },
  put(rec) { this.mem.set(rec.id, rec); return this.run('readwrite', s => s.put(rec)); },
};

/* ---------- voice ---------- */

/* Recorded words, <folder of the voice>/<word>.mp3 (made with tools/record-voice.py). A new word cuts off the last
   one; with `after` it waits for it to end. Who speaks is chosen in the home menu and kept on the device. */
const FACE = (hair, more, shirt) => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#22223b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${hair}<path d="M9 63q2-15 23-15t23 15z" fill="${shirt}"/><path d="M26 42h12v9q-6 5-12 0z" fill="#ffd2ad"/>
  <path d="M17 24q0-14 15-14t15 14v6q0 16-15 16T17 30z" fill="#ffd2ad"/>${more}<path d="M26 37q6 5 12 0" fill="none"/></g><circle cx="26" cy="29" r="2.4"/><circle cx="38" cy="29" r="2.4"/></svg>`;
const VOICES = {
  michael: { name: 'Michael', folder: 'voice', art: FACE('', '<path d="M15 27Q11 5 32 5T49 27Q46 25 45 18Q32 21 22 16Q19 20 19 26Q17 28 15 27z" fill="#6f4024"/>', '#4dabf7') },
  heart: { name: 'Heart', folder: 'voice-heart', art: FACE('<path d="M32 4Q9 4 10 30Q10 44 6 52Q18 56 24 48H40Q46 56 58 52Q54 44 54 30Q55 4 32 4z" fill="#b5532a"/>', '<path d="M16 28Q15 8 32 8T48 28Q40 26 34 15Q28 25 16 28z" fill="#b5532a"/><path d="M42 9l-7-4v9zM42 9l7-4v9z" fill="#ff5d8f"/>', '#ff8fb1') },
};
let speaker = 'michael';
try { const v = localStorage.getItem('kids-game.voice'); if (Object.hasOwn(VOICES, v)) speaker = v; } catch (e) { /* private mode */ }
const voiceButtons = () => `<div class="voices" role="group" aria-label="Voice">${Object.entries(VOICES).map(([id, v]) => `<button data-voice="${id}" aria-pressed="${id === speaker}" aria-label="Voice: ${v.name}">${v.art}<span>${v.name}</span></button>`).join('')}</div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-voice]');
  if (!b) return;
  speaker = b.dataset.voice;
  try { localStorage.setItem('kids-game.voice', speaker); } catch (err) { /* private mode */ }
  document.querySelectorAll('[data-voice]').forEach(x => x.setAttribute('aria-pressed', x === b));
  say('Great job!');      // so it is heard who speaks now
});
const voiceFile = text => VOICES[speaker].folder + '/' + text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.mp3';
const say = (text, after = false) => Sound.speak(voiceFile(text), after);

/* Everything with a word on it says the word when it is touched. */
addEventListener('click', e => {
  const t = e.target.closest('a.tile, #tools button');
  if (t && !paint.cur) say((t.querySelector('.name span') || t).textContent.trim());
}, true);

/* ---------- volume ---------- */

/* The speaker button: a tap turns the sound off and on; holding it and sliding down onto the
   scale, or touching the scale while it is open, sets the volume. It remembers. */
const volume = { value: 0.7, muted: false };
try { Object.assign(volume, JSON.parse(localStorage.getItem('kids-game.volume'))); } catch (e) { /* first time */ }

const volIcon = () => !Sound.volume ? ICON.mute : Sound.volume < 0.5 ? ICON.low : ICON.loud;
const volButton = () => `<button class="btn vol" aria-label="Sound. Tap to turn it off or on, hold and slide to change it">${volIcon()}</button>`;

function setVolume(value, muted) {
  Object.assign(volume, { value, muted });
  Sound.setVolume(muted ? 0 : value);
  document.querySelectorAll('.vol').forEach(b => { b.innerHTML = volIcon(); });
  $('voltrack').style.setProperty('--v', Sound.volume);
  $('voltrack').setAttribute('aria-valuenow', Math.round(Sound.volume * 100));
  try { localStorage.setItem('kids-game.volume', JSON.stringify(volume)); } catch (e) { /* private mode */ }
}
setVolume(volume.value, volume.muted);
const toggleMute = () => setVolume(volume.value || 0.5, !!Sound.volume);

{
  const pop = $('volpop'), track = $('voltrack');
  let finger = null, moved = false, timer = 0;
  const close = () => { pop.hidden = true; clearTimeout(timer); };
  const later = () => { clearTimeout(timer); timer = setTimeout(close, 2500); };
  const slide = e => {
    const r = track.getBoundingClientRect(), v = Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height));
    moved = true;
    setVolume(v < 0.04 ? 0 : v, v < 0.04);
  };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('.vol'), on = e.target.closest?.('#volpop');
    if (finger !== null) return;
    if (!b && !on) { if (!pop.hidden) close(); return; }
    if (e.button || paint.cur) return;      // a palm next to the pencil
    finger = e.pointerId; moved = false;
    clearTimeout(timer);
    try { (b || pop).setPointerCapture(finger); } catch (err) { /* synthetic event */ }
    if (on) { slide(e); return; }
    const r = b.getBoundingClientRect();
    pop.hidden = false;
    pop.style.left = Math.max(6, Math.min(innerWidth - pop.offsetWidth - 6, r.left + r.width / 2 - pop.offsetWidth / 2)) + 'px';
    pop.style.top = r.bottom + 8 + 'px';
  });
  document.addEventListener('pointermove', e => {
    if (e.pointerId === finger && (moved || e.clientY > pop.getBoundingClientRect().top)) slide(e);
  });
  const end = e => {
    if (e.pointerId !== finger) return;
    finger = null;
    if (!moved && e.type === 'pointerup') toggleMute();
    Sound.unlock(); Sound.click();
    later();
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  document.addEventListener('click', e => { if (e.detail === 0 && e.target.closest('.vol')) toggleMute(); });   // keyboard
  track.addEventListener('keydown', e => {
    const d = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1 }[e.key];
    if (d) { const v = Math.max(0, Math.min(1, Sound.volume + d)); setVolume(v, v < 0.04); later(); }
  });
  addEventListener('hashchange', close);
}

/* Every button and tile clicks. */
addEventListener('click', e => {
  if (!paint.cur && e.target.closest('button:not(.vol, #bhorn, #bpedal), a[href], #pthumb')) Sound.click();
}, true);

/* ---------- menus ---------- */

const homeArt = {
  water: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round"><path d="M112 98q-34-8-38-44 26 6 40 28-2-34 26-62 20 26 18 62 14-26 44-30-4 38-38 48z" fill="#8be4ff"/><g fill="#4fc3f7"><path d="M60 24q10 13 10 20a10 10 0 01-20 0q0-7 10-20zM236 14q11 14 11 22a11 11 0 01-22 0q0-8 11-22z"/></g>
    <path d="M196 96q-2 34 32 34t36-28q0-10-9-12-7 9-20 9-8 0-16-10-18-4-23 7z" fill="#ffd23f"/><circle cx="214" cy="78" r="18" fill="#ffd23f"/><path d="M198 78l-16 3q0 8 9 8h9z" fill="#ff922b"/><circle cx="210" cy="74" r="2" fill="#22223b"/><path d="M14 118q22-20 45 0t45 0 45 0 45 0 45 0 47 0v62q0 12-12 12H26q-12 0-12-12z" fill="#38a3e8"/></g></svg>`,
  numbers: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round"><g transform="rotate(-5 110 100)"><path d="M22 34L8 48v120l14-14zM22 154L8 168h160l14-14zM182 154l-14 14" fill="#1b7a34"/><g font-family="Fredoka, Arial, sans-serif" font-weight="700" font-size="29" text-anchor="middle"><g><path d="M22 34h40v40h-40z" fill="#f0332b"/><path d="M62 34h40v40h-40z" fill="#25252c"/><path d="M102 34h40v40h-40z" fill="#f0332b"/><path d="M142 34h40v40h-40z" fill="#fff"/><path d="M22 74h40v40h-40z" fill="#f0332b"/><path d="M62 74h40v40h-40z" fill="#f0332b"/><path d="M102 74h40v40h-40z" fill="#fff"/><path d="M142 74h40v40h-40z" fill="#fff"/><path d="M22 114h40v40h-40z" fill="#25a244"/><path d="M62 114h40v40h-40z" fill="#25a244"/><path d="M102 114h40v40h-40z" fill="#fff"/><path d="M142 114h40v40h-40z" fill="#fff"/></g><g fill="#22223b" stroke="none"><text x="162" y="64">1</text><text x="122" y="104">1</text><text x="162" y="104">2</text><text x="122" y="144">3</text><text x="162" y="144">3</text></g></g></g>
    <circle cx="246" cy="42" r="25" fill="#f0332b"/><circle cx="246" cy="164" r="22" fill="#25a244"/><circle cx="240" cy="104" r="34" fill="#ffd11c"/></g><g font-family="Fredoka, Arial, sans-serif" font-weight="700" font-size="29" text-anchor="middle"><text x="246" y="52" fill="#fff">1</text><text x="240" y="119" font-size="44" fill="#22223b">2</text><text x="246" y="174" fill="#fff">3</text></g></svg>`,
  stickers: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round"><path d="M20 96L68 20l60 24-14 62z" fill="#ff9f43"/><path d="M128 44l44 40-22 60-36-38z" fill="#fff"/><path d="M20 96l94 10-34 72z" fill="#fff"/><path d="M114 106l36 38-20 40-50-6z" fill="#ff9f43"/></g>
    <g font-family="Fredoka, Arial, sans-serif" font-weight="700" font-size="34" fill="#22223b" text-anchor="middle"><text x="142" y="104">7</text><text x="72" y="134">3</text><text x="238" y="186">7</text></g>
    <g transform="translate(74 6) rotate(9 238 90)"><path d="M128 44l44 40-22 60-36-38z" fill="#fff" stroke="#22223b" stroke-width="17" stroke-linejoin="round"/><path d="M128 44l44 40-22 60-36-38z" fill="#4fc3f7" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></g></svg>`,
  write: `<svg viewBox="0 0 300 200" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 154h272" stroke="#9cc4e4" stroke-width="5"/><path d="M14 90h272" stroke="#9cc4e4" stroke-width="5" stroke-dasharray="10 12"/>
    <g stroke="#22223b" stroke-width="30"><path d="M94 104a30 32 0 10 0 36M96 90v64M134 26v128M134 122a30 32 0 1060 0 30 32 0 10-60 0M276 100a30 32 0 100 44"/></g>
    <g stroke="#fff" stroke-width="20"><path d="M276 100a30 32 0 100 44M134 122a30 32 0 1060 0 30 32 0 10-60 0M134 26v128"/></g><path d="M94 104a30 32 0 10 0 36M96 90v64" stroke="#ef3e36" stroke-width="20"/><path d="M134 26v84" stroke="#2f7de0" stroke-width="20"/></g>
    <g transform="translate(134 110) rotate(38)" stroke="#22223b" stroke-width="5" stroke-linejoin="round"><path d="M0 0l-13-30h26z" fill="#ffd2ad"/><path d="M-13-30v-66h26v66z" fill="#ffd23f"/><path d="M-13-96v-14h26v14z" fill="#ff9db5"/></g></svg>`,
  drive: `<svg viewBox="0 0 300 200" aria-hidden="true"><path d="M112 12h76l92 178H20z" fill="#5d6470" stroke="#22223b" stroke-width="5" stroke-linejoin="round"/><path d="M150 24v16M150 56v20" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M102 128l10-30q3-8 12-8h52q9 0 12 8l10 30q8 3 8 12v32H94v-32q0-9 8-12z" fill="#ef3e36"/><path d="M116 124l8-22h52l8 22z" fill="#c9ecff"/><path d="M100 172h22v14h-22zM178 172h22v14h-22z" fill="#3a3f4d"/><path d="M102 142h20v12h-20zM178 142h20v12h-20z" fill="#ffd23f"/><path d="M134 146h32v14h-32z" fill="#fff"/>
    <path d="M250 74v100" /><path d="M236 22h28l20 20v28l-20 20h-28l-20-20V42z" fill="#d6202a"/><path d="M50 84v90"/><path d="M34 14h32v72H34z" fill="#3a3f4d"/></g><circle cx="50" cy="28" r="8.500" fill="#ff4a3a"/><circle cx="50" cy="50" r="8.500" fill="#7a6420"/><circle cx="50" cy="72" r="8.500" fill="#1f6b34"/><path d="M233 56h34" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>`,
  factory: `<svg viewBox="0 0 300 200" aria-hidden="true"><path d="M10 158h280v26H10z" fill="#3a3f4d" stroke="#22223b" stroke-width="5" stroke-linejoin="round"/><path d="M10 158h280" stroke="#ffb81f" stroke-width="9"/><g fill="#c9d2dc" stroke="#22223b" stroke-width="4"><circle cx="42" cy="173" r="7"/><circle cx="96" cy="173" r="7"/><circle cx="150" cy="173" r="7"/><circle cx="204" cy="173" r="7"/><circle cx="258" cy="173" r="7"/></g><g transform="translate(-14 24)"><g transform="translate(28 34) scale(1.95)"><path d="M4 34V22q0-6 6-7l12-2 9-12q2-3 6-3h22q4 0 7 3l12 12 12 3q6 1 6 7v11z" fill="#ef3e36" stroke="#22223b" stroke-width="4" stroke-linejoin="round"/><path d="M28 13l7-9h11v9zM52 4h7l9 9H52z" fill="#c9ecff"/><circle cx="24" cy="35" r="9" fill="#3a3f4d"/><circle cx="24" cy="35" r="3.500" fill="#e8edf3"/><circle cx="74" cy="35" r="9" fill="#3a3f4d"/><circle cx="74" cy="35" r="3.500" fill="#e8edf3"/></g></g><g fill="none" stroke="#22223b" stroke-linecap="round" stroke-linejoin="round"><path d="M262 150V84L206 28l-60 14v14" stroke-width="24"/><path d="M262 150V84L206 28l-60 14" stroke="#ff8c1a" stroke-width="14"/></g><circle cx="206" cy="30" r="10" fill="#22223b"/><circle cx="262" cy="86" r="10" fill="#22223b"/><path d="M128 60h36v10h-36z" fill="#22223b"/></svg>`,
  city: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 188h280" stroke="#6abf4b" stroke-width="14"/><path d="M42 180V34M66 180V34M42 60l24 24-24 24 24 24-24 24 24 24" fill="none" stroke="#e59a00"/><path d="M14 46h232M14 46L54 12l150 34" fill="none" stroke="#e59a00" stroke-width="7"/><path d="M10 46h28v22H10z" fill="#aeb8c4"/><path d="M44 34h28v24H44z" fill="#ffd23f"/>
    <path d="M196 46v26M196 72l-20 16M196 72l20 16" fill="none"/><path d="M172 88h48v40h-48z" fill="#4fb3a5"/><path d="M186 98h20v20h-20z" fill="#c9ecff"/>
    <path d="M118 140h48v42h-48z" fill="#ef6a4c"/><path d="M166 140h48v42h-48z" fill="#ef6a4c"/><path d="M214 140h48v42h-48z" fill="#ef6a4c"/><path d="M118 98h48v42h-48z" fill="#ffd23f"/><path d="M132 109h20v20h-20zM132 151h20v20h-20zM228 151h20v20h-20z" fill="#c9ecff"/><path d="M180 152h20v30h-20z" fill="#7a4a2b"/></g></svg>`,
  train: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 176h280" stroke="#9a6238" stroke-width="12" stroke-dasharray="16 14" stroke-linecap="butt"/><path d="M8 166h284" stroke="#7d8794" stroke-width="6"/>
    <circle cx="236" cy="34" r="13" fill="#fff"/><circle cx="206" cy="20" r="17" fill="#fff"/><path d="M20 98h84v42H20z" fill="#2f7de0"/><path d="M34 98q8-24 22 0q10-26 24 0" fill="#ffd23f"/>
    <path d="M104 134h16" /><path d="M122 62h56v78h-56z" fill="#ef3e36"/><path d="M114 60h72" stroke-width="10"/><path d="M136 76h28v24h-28z" fill="#c9ecff"/><path d="M178 88h72q14 0 14 26t-14 26h-72z" fill="#ef3e36"/><path d="M200 88v52" stroke="#ffd23f" stroke-width="8"/>
    <path d="M226 88l-4-30h28l-4 30z" fill="#3a3f4d"/><path d="M264 140l20 20h-26z" fill="#ffd23f"/>
    <circle cx="42" cy="150" r="14" fill="#3a3f4d"/><circle cx="84" cy="150" r="14" fill="#3a3f4d"/><circle cx="150" cy="144" r="20" fill="#3a3f4d"/><circle cx="150" cy="144" r="8" fill="#ffd23f"/><circle cx="204" cy="150" r="14" fill="#3a3f4d"/><circle cx="242" cy="150" r="14" fill="#3a3f4d"/></g></svg>`,
  coloring: `<svg viewBox="0 0 300 200" aria-hidden="true"><g transform="rotate(-4 140 100)"><clipPath id="page"><rect x="40" y="22" width="200" height="150" rx="10"/></clipPath>
    <g clip-path="url(#page)"><g transform="translate(40 22) scale(.125)"><g fill="#fff" stroke="#22223b" stroke-width="26" stroke-linejoin="round">${shapes(PICTURES[0], true)}</g></g></g></g>
    <g transform="translate(222 40) rotate(28)"><rect width="34" height="120" rx="6" fill="#2457d6"/><path d="M0 30h34M0 95h34" stroke="#173a94" stroke-width="7"/><path d="M4 0L12-26h10L30 0z" fill="#2457d6"/></g></svg>`,
  puzzle: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round">
    <path d="M50 35h85v28c-26-12-26 40 0 28v29h-28c12 26-40 26-28 0H50z" fill="#4fc3f7"/>
    <path d="M135 35h85v85h-28c12-26-40-26-28 0h-29V91c-26 12-26-40 0-28z" fill="#ffd23f"/>
    <path d="M50 120h29c-12 26 40 26 28 0h28v65H50z" fill="#7ed348"/>
    <path d="M168 134h28c-12-26 40-26 28 0h29v58h-85z" fill="#ef3e36" transform="rotate(9 210 160)"/></g></svg>`,
  build: `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M32 138v-26q0-14 16-16l32-5 26-34q6-8 17-8h48q10 0 17 7l33 34 32 5q17 3 17 19v24z" fill="#ef3e36"/>
    <path d="M96 90l18-24q3-4 9-4h18v28zM153 62h16q6 0 10 4l24 24h-50z" fill="#c9ecff"/>
    <circle cx="82" cy="140" r="25" fill="#3a3f4d"/><circle cx="82" cy="140" r="10" fill="#e8edf3"/>
    <path d="M190 137a27 27 0 0154 0z" fill="#22223b"/>
    <path d="M217 192v-1" stroke="none"/><circle cx="246" cy="172" r="25" fill="#3a3f4d"/><circle cx="246" cy="172" r="10" fill="#e8edf3"/></g>
    <path d="M226 158q-10-6-10-16m-7 7l7-9 9 7" fill="none" stroke="#ffb703" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M52 20l10 10-8 8-10-10q-10 14 2 24 8 6 16 3l22 22 10-10-22-22q3-8-3-16-7-10-17-9z" fill="#ffd23f" stroke="#22223b" stroke-width="5" stroke-linejoin="round"/></svg>`,
};

function showHome() {
  $('menu').innerHTML = `<div class="home">${voiceButtons()}${volButton()}<h1>What shall we play?</h1><div class="modes">
    <a class="tile" href="#coloring">${homeArt.coloring}Coloring</a>
    <a class="tile" href="#puzzle">${homeArt.puzzle}Puzzle</a>
    <a class="tile" href="#build">${homeArt.build}Build</a>
    <a class="tile" href="#railway">${homeArt.train}Train</a>
    <a class="tile" href="#city">${homeArt.city}City</a>
    <a class="tile" href="#factory">${homeArt.factory}Factory</a>
    <a class="tile" href="#drive">${homeArt.drive}Drive</a>
    <a class="tile" href="#write">${homeArt.write}Write</a>
    <a class="tile" href="#stickers">${homeArt.stickers}Stickers</a>
    <a class="tile" href="#numbers">${homeArt.numbers}Color by number</a>
    <a class="tile" href="#water">${homeArt.water}Water</a></div>
    <div class="about"><div class="kept-mark"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="4" width="30" height="40" rx="6"/><path d="M16 24l6 6 11-12"/></svg>Works without internet</div><div>Version: ${PUBLISHED ? new Date(PUBLISHED * 1000).toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'on this computer'}</div></div></div>`;
}

const TRUCK_ART = `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M24 146h236v12H24z" fill="#3a3f4d"/><path d="M58 66q12-22 30-14 14-20 34-6 22-10 28 16z" fill="#a69a89"/><path d="M14 66h152l22-26h18v10h-10l-8 90H34z" fill="#ffb703"/><path d="M58 70l10 66M96 70l5 66M134 70v66" fill="none"/>
    <path d="M196 148V76q0-10 10-10h30l18 34 24 6q10 3 10 13v29z" fill="#ef3e36"/><path d="M206 100V77h25l12 23z" fill="#c9ecff"/><path d="M222 100v44M210 114h6" fill="none"/>
    <circle cx="66" cy="160" r="22" fill="#3a3f4d"/><circle cx="66" cy="160" r="9" fill="#e8edf3"/><circle cx="118" cy="160" r="22" fill="#3a3f4d"/><circle cx="118" cy="160" r="9" fill="#e8edf3"/><circle cx="250" cy="160" r="22" fill="#3a3f4d"/><circle cx="250" cy="160" r="9" fill="#e8edf3"/></g></svg>`;
const CAR_ART = `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 150v-30q0-15 18-17l36-6 30-38q7-9 19-9h56q11 0 19 8l37 38 36 6q19 3 19 21v27z" fill="#4fc3f7"/><path d="M96 97l21-27q3-5 10-5h20v32zM160 65h18q7 0 11 4l27 28h-56z" fill="#fff"/><path d="M153 97v50M166 112h12" fill="none"/>
    <circle cx="80" cy="152" r="27" fill="#3a3f4d"/><circle cx="80" cy="152" r="11" fill="#e8edf3"/><circle cx="230" cy="152" r="27" fill="#3a3f4d"/><circle cx="230" cy="152" r="11" fill="#e8edf3"/></g></svg>`;

const BUS_ART = `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M14 152V54q0-16 16-16h172q12 0 14 12l8 48 48 8q14 3 14 16v30z" fill="#ffb300"/><path d="M14 54q0-16 16-16h172q12 0 14 12l1 6H14z" fill="#fff"/><path d="M14 112h154M14 128h154" fill="none"/>
    <path d="M26 66h30v28H26zM62 66h30v28H62zM98 66h30v28H98zM134 66h30v28h-30zM202 66h13l6 32h-19z" fill="#c9ecff"/><path d="M172 66h26v78h-26z" fill="#ffd45c"/><path d="M177 71h16v28h-16z" fill="#c9ecff"/>
    <path d="M136 100h16l11 11v16l-11 11h-16l-11-11v-16z" fill="#d6202a"/><path d="M133 119h22" stroke="#fff"/><path d="M276 118h10v14h-10z" fill="#fff"/>
    <circle cx="66" cy="156" r="23" fill="#3a3f4d"/><circle cx="66" cy="156" r="9" fill="#e8edf3"/><circle cx="242" cy="156" r="23" fill="#3a3f4d"/><circle cx="242" cy="156" r="9" fill="#e8edf3"/></g></svg>`;

const FLAT_ART = `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 118L150 62l130 56-130 62z" fill="#d3c0a2"/><path d="M20 118V70l130-56v48z" fill="#f3e9d6"/><path d="M150 62V14l130 56v48z" fill="#e6dcc9"/><path d="M20 118v14l130 62v-14zM280 118v14l-130 62v-14z" fill="#cbb994"/>
    <path d="M196 50l40 17v28l-40-17z" fill="#a5dcfa"/><path d="M216 59v27" fill="none"/><path d="M44 78l28-12v32l-28 12z" fill="#fff"/><path d="M92 72l28-12v36l-28 12z" fill="#c3c8ce"/>
    <path d="M150 116l54 23v-20q-2-8-10-10l-34-14q-8-2-10 6z" fill="#158068"/><path d="M150 116l-18 8v14l54 24 18-9v-14z" fill="#0f6a55"/><path d="M76 124l26-11 26 11-26 12z" fill="#fff"/><path d="M102 136v14" fill="none"/></g></svg>`;

const HOUSE_ART = `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 180h280" stroke="#2f9e44" stroke-width="10"/><path d="M132 62V26h22v52z" fill="#c4573f"/><path d="M34 92h140v86H34z" fill="#ffe3a6"/><path d="M18 96L104 30l86 66z" fill="#ef3e36"/>
    <path d="M186 116h88v62h-88z" fill="#ffe3a6"/><path d="M176 118l54-32 54 32z" fill="#ef3e36"/><path d="M200 132h60v46h-60z" fill="#fff"/><path d="M200 147h60M200 162h60" fill="none"/>
    <path d="M116 120h32v58h-32z" fill="#2f8f83"/><path d="M52 112h42v34H52z" fill="#c9ecff"/><path d="M73 112v34M52 129h42M139 150v1" fill="none"/></g></svg>`;

const PLANE_ART = `<svg viewBox="0 0 300 200" aria-hidden="true"><g stroke="#22223b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M52 92L22 30h28l44 52z" fill="#ef3e36"/><path d="M36 92q-14 14 8 26 20 10 52 10h130q48 0 52-20 0-20-46-36-14-4-34-4H92q-30 0-56 24z" fill="#fff"/>
    <path d="M221 70l31 14q6 3 3 8h-34z" fill="#c9ecff"/><path d="M104 88v8M126 88v8M148 88v8M170 88v8" stroke="#4fc3f7" stroke-width="13"/><path d="M104 88v8M126 88v8M148 88v8M170 88v8" stroke="#c9ecff" stroke-width="8"/>
    <path d="M192 82h18v36h-18z" fill="#ffd23f"/><path d="M42 104H14l12-14h30z" fill="#ef3e36"/><rect x="128" y="134" width="56" height="24" rx="11" fill="#ffd23f"/><path d="M172 112L104 172H78l34-60z" fill="#ef3e36"/>
    <path d="M232 128v22M104 128v0" fill="none"/><circle cx="232" cy="156" r="9" fill="#3a3f4d"/></g></svg>`;

function showModels() {
  $('menu').innerHTML = top_('#', 'What will you build?') + `<div class="modes five">
    <a class="tile" href="#build-car">${CAR_ART}Car</a><a class="tile" href="#build-truck">${TRUCK_ART}Dump truck</a><a class="tile" href="#build-bus">${BUS_ART}School bus</a>
    <a class="tile" href="#build-house">${HOUSE_ART}House</a><a class="tile" href="#build-apartment">${FLAT_ART}Apartment</a><a class="tile" href="#build-plane">${PLANE_ART}Airplane</a></div>`;
}

const top_ = (href, title) => `<div class="top"><a class="btn" href="${href}" aria-label="Back">${ICON.prev}</a><h1>${title}</h1>${volButton()}</div>`;

function showCategories(puzzle) {
  $('menu').innerHTML = top_('#', puzzle ? 'Pick a puzzle' : 'What will you color?') + '<div class="grid">' + CATEGORIES.map(c => {
    const inner = `<svg viewBox="0 0 100 100" aria-hidden="true">${c.icon}</svg>${c.name}`;
    return PICTURES.some(p => p.cat === c.id)
      ? `<a class="tile" style="background:${c.bg}" href="#${puzzle ? 'puzzle-' : ''}${c.id}">${inner}</a>`
      : `<div class="tile soon" style="background:${c.bg}">${inner}<small>Coming soon</small></div>`;
  }).join('') + '</div>';
}

/* The sheet to color: the newer drawing of the picture if there is one, but what was begun on the older one keeps it until it is erased. */
const lookOf = (p, rec) => p.look && !(rec?.ops?.length && rec.look !== 2) ? { ...p, art: p.look } : p;

async function showPictures(cat) {
  const pics = PICTURES.filter(p => p.cat === cat.id);
  const saved = await Promise.all(pics.map(p => Store.get(p.id)));
  if (route() !== cat.id) return;
  const colored = pics.filter((p, i) => saved[i]?.ops.length);
  const bin = (p, i) => saved[i]?.ops.length ? `<button class="btn bin" data-erase="${p.id}" aria-label="Erase ${p.name}">${ICON.clear}</button>` : '';
  $('menu').innerHTML = top_('#coloring', cat.name) + '<div class="grid">' +
    pics.map((p, i) => `<div class="cell"><a class="tile sheet" href="#${p.id}"><img src="${saved[i]?.thumb || artUrl(lookOf(p))}" alt=""><span class="name"><span>${p.name}</span>${saved[i]?.done ? STAR : ''}</span></a>${bin(p, i)}</div>`).join('') +
    '<div class="tile sheet soon">Soon</div>'.repeat(Math.max(0, PER_CATEGORY - pics.length)) + '</div>';
  if (colored.length) $('menu').querySelector('.vol').insertAdjacentHTML('beforebegin', `<button class="btn" id="eraseall">${ICON.clear}Erase all</button>`);
  $('menu').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.matches('.vol')) return;
    const list = b.id === 'eraseall' ? colored : colored.filter(p => p.id === b.dataset.erase);
    ask(list.length > 1 ? `Erase ${list.length} colored pictures?` : `Erase the coloring on “${list[0].name}”?`, async () => {
      await Promise.all(list.map(p => Store.remove(p.id)));
      if (route() === cat.id) showPictures(cat);
    });
  };
}

/* One question for everything that erases or starts over. */
let onYes = null;
function ask(text, yes, label = 'Erase') {
  $('askyes').textContent = label;
  $('asktext').textContent = text;
  onYes = yes;
  $('ask').showModal();
}

/* The button "start over" of a game: pale while there is nothing to take apart. The level and all earlier work stay. */
const again = (id, begun) => $(id).classList.toggle('ready', !!begun);
function onAgain(id, yes, can = () => true) {
  $(id).innerHTML = ICON.turn;
  $(id).onclick = () => { if ($(id).classList.contains('ready') && can()) ask('Start over?', yes, 'Start over'); };
}

/* ---------- coloring screen ---------- */

/* ---------- puzzles ---------- */

async function showPuzzles(cat) {
  const pics = PICTURES.filter(p => p.cat === cat.id);
  const saved = await Promise.all(pics.map(p => Store.get('puzzle-' + p.id)));
  if (route() !== 'puzzle-' + cat.id) return;
  const begun = pics.filter((p, i) => saved[i]?.state?.pieces.some(x => x[0] !== 'tray'));      // only opened is not begun
  const bin = p => begun.includes(p) ? `<button class="btn bin" data-reset="${p.id}" aria-label="Start ${p.name} over">${ICON.clear}</button>` : '';
  $('menu').innerHTML = top_('#puzzle', cat.name) + '<div class="grid">' +
    pics.map((p, i) => `<div class="cell"><a class="tile sheet" href="#puzzle-${p.id}"><img src="${paintedUrl(p, true)}" alt=""><span class="name"><span>${p.name}</span>${saved[i]?.wins.length ? STAR : ''}</span></a>${bin(p)}</div>`).join('') + '</div>';
  if (begun.length) $('menu').querySelector('.vol').insertAdjacentHTML('beforebegin', `<button class="btn" id="resetall">${ICON.clear}Reset all</button>`);
  $('menu').onclick = e => {
    const b = e.target.closest('#resetall, [data-reset]');
    if (!b) return;
    const list = b.id === 'resetall' ? begun : begun.filter(p => p.id === b.dataset.reset);
    ask(list.length > 1 ? `Start ${list.length} puzzles over?` : `Start the “${list[0].name}” puzzle over?`, async () => {
      await Promise.all(list.map(async p => {      // the star for a finished puzzle stays
        const id = 'puzzle-' + p.id, wins = (await Store.get(id))?.wins || [];
        return wins.length ? Store.put({ id, wins, state: null }) : Store.remove(id);
      }));
      if (route() === 'puzzle-' + cat.id) showPuzzles(cat);
    }, 'Start over');
  };
}

let game = null;   // { pic, wins }
const puzzle = new Puzzle({
  root: $('puzzle'), board: $('board'), cuts: $('pcuts'), strip: $('pstrip'), roll: $('proll'), tray: $('ptray'), layer: $('player'), full: $('pfull'), water: $('pwater'), knobs: [$('pleft'), $('pright')],
}, {
  save: state => { Store.put({ id: 'puzzle-' + game.pic.id, wins: game.wins, state }); showLevel(); showPuzzleAgain(); },
  won: level => {
    if (!game.wins.includes(level)) game.wins.push(level);
    Store.put({ id: 'puzzle-' + game.pic.id, wins: game.wins, state: null });
    again('pagain', true);
  },
  joy: () => { say('Great job!'); confetti(document.body); },      // no window here (the owner's wish): the finished picture stays, the buttons above lead on
});

async function openPuzzle(p) {
  const g = game = { pic: p, wins: [] }, all = PICTURES.filter(x => x.cat === p.cat), i = all.indexOf(p);
  $('pname').textContent = p.name;
  $('pback').href = '#puzzle-' + p.cat;
  $('pthumb').src = paintedUrl(p, true);
  $('pprev').disabled = !i; $('pnext').disabled = i === all.length - 1;
  $('pprev').onclick = () => { say(all[i - 1].name); location.hash = 'puzzle-' + all[i - 1].id; };
  $('pnext').onclick = () => { say(all[i + 1].name); location.hash = 'puzzle-' + all[i + 1].id; };
  puzzle.close(); showLevel(); again('pagain', false); Sound.voice('drop.mp3').catch(() => {}); Sound.voice(voiceFile('Great job!')).catch(() => {});
  const rec = await Store.get('puzzle-' + p.id);
  if (game !== g) return;
  g.wins = rec?.wins || [];
  await puzzle.open(p, rec?.state);
  if (game !== g) return;
  showLevel(); showPuzzleAgain();
  if (!rec?.state) { puzzle.start(FIRST_LEVEL); showLevel(); }
}

const showPuzzleAgain = () => again('pagain', puzzle.pieces.some(p => p.where !== 'tray'));
onAgain('pagain', () => { puzzle.start(puzzle.level); again('pagain', false); }, () => puzzle.level != null && (!puzzle.busy || puzzle.busy === 'won'));

function showLevel() {
  const l = LEVELS[puzzle.level];
  $('plevel').innerHTML = PIECE + (l ? `<span>${l.cols * l.rows}</span>` + (l.turn ? ICON.turn : '') : '');
}

function askLevel() {
  const playing = puzzle.level != null && !puzzle.busy; puzzle.endHelp();
  $('levellist').innerHTML = LEVELS.map((l, i) => `<button data-level="${i}" aria-pressed="${i === puzzle.level}"><canvas aria-hidden="true"></canvas><span>${l.name}</span>${l.turn ? `<b>${ICON.turn}</b>` : ''}${game.wins.includes(i) ? STAR : ''}</button>`).join('');
  $('levelback').textContent = playing ? 'Keep playing' : 'Back';
  $('levels').showModal();
  endDemo?.(); endDemo = levelDemo([...document.querySelectorAll('#levellist canvas')].map((canvas, level) => ({ canvas, level })), puzzle.image, game.pic.id);
}
let endDemo = null;
$('levels').addEventListener('close', () => { endDemo?.(); endDemo = null; });
$('levellist').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  $('levels').close();
  puzzle.start(+b.dataset.level); showLevel();
};
const leaveLevels = () => { $('levels').close(); if (puzzle.level == null) location.hash = 'puzzle-' + game.pic.cat; };
$('levelback').onclick = leaveLevels;
$('levels').addEventListener('cancel', e => { e.preventDefault(); leaveLevels(); });
const PIECE = line('<path d="M4 8h5c-1.800-4 5.800-4 4 0h5v5c4-1.800 4 5.800 0 4v4H4v-4.500c4 1.500 4-5.500 0-4z"/>');
$('plevel').onclick = () => { if (puzzle.image && (!puzzle.busy || puzzle.busy === 'won')) askLevel(); };
$('phint').innerHTML = ICON.help; $('phint').onclick = () => puzzle.help(); $('pthumb').onclick = () => puzzle.hint();
$('pleft').innerHTML = $('pright').innerHTML = ICON.turn; $('pback').innerHTML = ICON.back; $('pprev').innerHTML = ICON.prev; $('pnext').innerHTML = ICON.next;

/* ---------- building a car ---------- */

const BUILD_ICON = {
  horn: art('<path d="M8 19h9l19-11v32L17 29H8z" fill="#ffd23f" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M13 29l3 11h6l-3-10" fill="#ef3e36" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M41 17q4 7 0 14" fill="none" stroke="#22223b" stroke-width="3" stroke-linecap="round"/>'),
  lights: art('<path d="M22 10q-14 0-14 14t14 14q5-14 0-28z" fill="#ffd23f" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M29 13l13-3M30 21h13M30 28h13M29 35l13 3" stroke="#22223b" stroke-width="3.500" stroke-linecap="round"/>'),
  radio: art('<path d="M12 15L34 5" stroke="#22223b" stroke-width="3" stroke-linecap="round"/><rect x="5" y="15" width="38" height="26" rx="5" fill="#4fc3f7" stroke="#22223b" stroke-width="3"/><circle cx="16" cy="28" r="7" fill="#fff" stroke="#22223b" stroke-width="3"/><path d="M29 23h8M29 29h8" stroke="#22223b" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="35" r="2" fill="#ef3e36"/>'),
  home: art('<path d="M5 21L24 7l19 14v21H5z" fill="#ff8c1a" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M12 42V25h24v17M12 31h24M12 37h24" fill="#fff" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/>'),
  roof: art('<path d="M10 28v15h28V28" fill="#ffe3a6" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M5 21L24 6l19 15z" fill="#ef3e36" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M24 38V27m-5 5l5-5 5 5" fill="none" stroke="#2f9e44" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  whole: art('<path d="M18 7H7v11M30 7h11v11M18 41H7V30M30 41h11V30" fill="none" stroke="#2f9e44" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 25l9-8 9 8v9H15z" fill="#ffd23f" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/>'),
  night: art('<path d="M30 6a19 19 0 1012 27A16 16 0 0130 6z" fill="#ffd23f" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><path d="M38 11v6M35 14h6" stroke="#22223b" stroke-width="3" stroke-linecap="round"/>'),
  go: art('<path d="M14 8l24 16-24 16z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>'),
  pedal: art('<path d="M24 6l15 17H29v19H19V23H9z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>'),
  hand: art('<path d="M17 24V7a4 4 0 018 0v13l11 2.500q5 1.500 4.500 6.500L39 40q-1 5-6 5H23q-4 0-6-3L8 30q-2-4 1-6t6 1z" fill="#fff" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/>'),
};
const car_ = (more, wheel) => `<svg viewBox="0 0 160 110" aria-hidden="true"><g stroke="#22223b" stroke-width="4" stroke-linejoin="round"><path d="M12 74V58q0-8 10-9l18-3 16-20q4-5 10-5h30q6 0 10 5l16 20 16 3q10 2 10 11v14z" fill="#ef3e36"/><path d="M52 46l11-14q2-3 6-3h10v17zM87 29h9q4 0 6 3l11 14H87z" fill="#c9ecff"/><circle cx="42" cy="76" r="15" fill="#3a3f4d"/>${wheel}</g>${more}</svg>`;
/* The buttons with the rooms of the apartment: the usual sign of each room. */
const ROOM_ICON = (() => {
  const k = 'stroke="#22223b" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"', S = (d, c) => `<path d="${d}" fill="${c}" ${k}/>`, L = d => S(d, 'none');
  const tub = S('M5 26h38v4q0 10-10 10H15Q5 40 5 30z', '#fff') + L('M13 40l-2 4M35 40l2 4M9 26V11q0-5 5-5t5 5') + S('M14 11h10l-2-3h-6z', '#aab3bf') + '<path d="M16 15v2M19 15v2M22 15v2M16 20v2M19 20v2M22 20v2" stroke="#2f9be0" stroke-width="2" stroke-linecap="round"/>';
  return {
    'Living room': S('M9 23v-8q0-5 5-5h20q5 0 5 5v8', '#25a27c') + S('M4 24q0-4 4-4t4 4v4h24v-4q0-4 4-4t4 4v13H4z', '#1f8f6d') + L('M24 11v17M9 37v4M39 37v4'),
    Kitchen: L('M17 5q-3 3 0 6M24 5q-3 3 0 6M31 5q-3 3 0 6') + S('M9 22h30v14q0 6-6 6H15q-6 0-6-6z', '#ef3e36') + S('M7 17h34v5H7z', '#aab3bf') + L('M9 28H4M39 28h5'),
    'Dining room': '<circle cx="24" cy="24" r="11" fill="#fff" ' + k + '/><circle cx="24" cy="24" r="6" fill="#ffd23f" ' + k + '/>' + L('M7 7v34M3.500 7v8q0 4 3.500 4t3.500-4V7') + S('M41 41V7q-5 4-5 17h5', '#aab3bf'),
    Bedroom: L('M5 9v32M43 41V28') + S('M5 27h38v9H5z', '#2f7de0') + S('M8 20h11q3 0 3 3v4H8z', '#fff') + S('M22 27v-5q0-3 3-3h12q6 0 6 6v2z', '#7db4f2'),
    Office: S('M10 7h28v19H10z', '#4fc3f7') + L('M24 26v6M17 32h14') + S('M4 33h40v4H4z', '#c98d4f') + L('M8 37v6M40 37v6M16 13h9M16 18h14'),
    Bathroom: tub, 'Bathroom 2': S('M10 5h12v15H10z', '#fff') + S('M10 21h28q0 11-11 13v9H14V34q-4-4-4-13z', '#fff') + S('M9 19h30v4H9z', '#cfe6f5') + L('M14 9h3'),
    Hallway: S('M11 5h26v38H11z', '#fff') + S('M16 9h16v34H16z', '#c98d4f') + '<circle cx="28" cy="27" r="1.800" fill="#22223b"/>' + L('M6 43h36'),
    Laundry: S('M8 5h32v38H8z', '#fff') + L('M8 13h32M13 9h6') + '<circle cx="34" cy="9" r="1.500" fill="#22223b"/><circle cx="24" cy="28" r="10" fill="#4fc3f7" ' + k + '/>' + L('M16 29q4-4 8 0t8 0'),
    Closet: L('M24 17v-3q5-1 5-5t-5-4q-4 0-5 4') + S('M24 17l19 12q2 4-2 4H7q-4 0-2-4z', '#ffd23f') + S('M12 33h24v10H12z', '#8a4fd3'),
    Balcony: '<circle cx="35" cy="11" r="6" fill="#ffd23f" ' + k + '/>' + S('M13 24q-7-4-5-11 6 1 6 7 1-8 7-9 2 9-6 13z', '#2f9e44') + L('M5 25h38M5 42h38M9 25v17M16.500 25v17M24 25v17M31.500 25v17M39 25v17'),
  };
})();
const LEVEL_ART = [
  car_('', '<circle cx="118" cy="76" r="24" fill="#ffd23f" stroke="none" opacity=".55"/><circle cx="118" cy="76" r="15" fill="#ffd23f" stroke="#ff9d00" stroke-dasharray="7 5"/>'),
  car_('', '<path d="M100 74a18 18 0 0136 0z" fill="#22223b" stroke="none"/>'),
  '<svg viewBox="0 0 160 110" aria-hidden="true"><g stroke="#22223b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="12" y="42" width="46" height="38" rx="6" fill="#aab3bf"/><path d="M16 42l5-13h28l5 13z" fill="#ef3e36"/><path d="M12 55H4v14h8M24 80v7M46 80v7" fill="none"/><path d="M72 58h18m-8-9l9 9-9 9" fill="none" stroke="#2f9e44" stroke-width="7"/><path d="M102 72q6-26 50-28v14q-32 0-38 20z" fill="#ef3e36"/></g></svg>',
];

let building = null;      // 'car', 'truck', 'bus', 'house', 'apartment' or 'plane'
const builder = new Builder({ root: $('build'), desk: $('bdesk'), shelf: $('bshelf'), canvas: $('bcanvas'), hand: $('bhand'), wait: $('bwait'), nav: $('bnav'), rooms: $('brooms') }, {
  save: state => { Store.put({ id: 'build-' + builder.id, state }); again('bagain', state.on.length); },
  said: name => say(name, true),
  built: () => { say('Great job!', true); confetti(document.body); },
  phase: p => { $('bhint').hidden = p !== 'build'; markColor(); },
});

async function openBuild(id) {
  building = id; again('bagain', false);
  $('bname').textContent = BUILD_MODELS[id].title;
  for (const n of new Set([...BUILD_MODELS[id].parts.map(p => p.name), ...BUILD_MODELS[id].words || []])) if (n) Sound.voice(voiceFile(n)).catch(() => {});      // so a part is named at once
  const rec = await Store.get('build-' + id);
  if (building !== id) return;
  try { await builder.open(rec?.state, id); if (building === id) again('bagain', builder.car?.slots.some(s => s.on && !s.part.fixed)); } catch (e) {      // say what is wrong instead of jumping back to the menu
    console.error(e);
    $('bwait').textContent = `The 3D game cannot start here. ${e?.message || e} (${navigator.userAgent.match(/Version\/[\d.]+|Chrome\/[\d.]+/)?.[0] || 'unknown browser'})`;
  }
}

const markColor = () => document.querySelectorAll('#bcolors button').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === builder.color));
$('bcolors').innerHTML = COLORS.map(([n, c]) => `<button data-color="${c}" style="--c:${c}" aria-label="${n}"></button>`).join('');
$('bcolors').onclick = e => { const b = e.target.closest('button'); if (b) { builder.setColor(b.dataset.color); markColor(); } };
$('bback').innerHTML = ICON.back; $('blevel').innerHTML = ICON.level; $('bhint').innerHTML = ICON.help;
for (const k of ['roof', 'whole', 'night', 'horn', 'lights', 'radio', 'home', 'go', 'pedal', 'hand']) $('b' + k).innerHTML = BUILD_ICON[k];
$('bhint').onclick = () => builder.hint();
onAgain('bagain', () => builder.start(builder.level), () => builder.phase && !builder.busy);
$('bgo').onclick = () => builder.drive();
$('bwhole').onclick = () => builder.whole();
{
  const seen = {};
  for (const w of FLAT_WALK) {
    const n = seen[w[0]] = (seen[w[0]] || 0) + 1, name = FLAT_WALK.filter(v => v[0] === w[0]).length > 1 ? w[0] + ' ' + n : w[0], b = document.createElement('button');
    b.innerHTML = art(ROOM_ICON[name] || ROOM_ICON[w[0]]) + `<span>${name}</span>`; b.onclick = () => builder.visit(w); $('brooms').append(b);
  }
}
for (const b of $('bnav').children) { b.innerHTML = art('<path d="M17 8l16 16-16 16" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'); b.onclick = () => builder.walk(b.dataset.way); }
$('broof').onclick = () => builder.roof();
$('bnight').onclick = () => builder.setNight(!builder.night);
$('bhome').onclick = () => builder.home();
$('blights').onclick = () => builder.setNight(!builder.night);
$('bradio').onclick = () => builder.music(!builder.playing);
/* A button that works as long as it is held. */
function hold(p, set) {
  let finger = null;
  const off = e => { if (e.pointerId === finger) { finger = null; p.classList.remove('held'); set(false); } };
  p.addEventListener('pointerdown', e => {
    if (finger !== null || e.button) return;
    finger = e.pointerId; p.classList.add('held'); Sound.unlock(); set(true);
    try { p.setPointerCapture(finger); } catch (err) { /* synthetic event */ }
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(t, off);
}
hold($('bpedal'), on => builder.pedal(on));
hold($('bhorn'), on => builder.horn(on));
$('blevellist').innerHTML = BUILD_LEVELS.map((l, i) => `<button data-level="${i}">${LEVEL_ART[i]}<span>${l.name}</span></button>`).join('');
$('blevel').onclick = () => {
  if (!builder.phase || builder.busy) return;
  document.querySelectorAll('#blevellist button').forEach((b, i) => b.setAttribute('aria-pressed', i === builder.level));
  $('blevelback').textContent = builder.phase === 'build' ? 'Keep building' : { house: 'Keep this house', apartment: 'Keep this apartment', plane: 'Keep this airplane', bus: 'Keep this bus' }[building] || 'Keep this car';
  $('blevels').showModal();
};
$('blevelback').onclick = () => $('blevels').close();
$('blevellist').onclick = e => {
  const b = e.target.closest('button');
  if (b) { $('blevels').close(); builder.start(+b.dataset.level); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { builder.pedal(false); builder.horn(false); builder.music(false); builder.motor(false); } });

/* ---------- coloring, one picture ---------- */

let pic = null, done = false, saveTimer = 0, look = 1;      // look: 2 for the newer drawing
const paint = new Paint($('stage'), changed => {
  // Undo is only dimmed: a button disabled under the finger never gets its pointerup on iPadOS
  $('undo').classList.toggle('off', !paint.ops.length); $('clear').disabled = !paint.ops.length;
  if (changed) { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }
});

function save() {
  if (!saveTimer) return;
  clearTimeout(saveTimer); saveTimer = 0;
  if (!pic || !paint.ready) return;
  if (!paint.ops.length) done = false;
  Store.put({ id: pic.id, ops: paint.ops.slice(), done, look, thumb: paint.ops.length ? paint.snapshot(480) : null });
}
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { paint.endRewind(); save(); } });

const siblings = () => PICTURES.filter(p => p.cat === pic.cat);

async function openPicture(p) {
  pic = p;
  $('picname').textContent = p.name;
  $('back').href = '#' + p.cat;
  $('hint').removeAttribute('src');
  if (paint.tool === 'eraser') choose({ tool: drawTool });
  const all = siblings(), i = all.indexOf(p);
  $('prev').disabled = i === 0; $('next').disabled = i === all.length - 1;
  $('undo').classList.add('off'); $('clear').disabled = true;
  paint.close();
  const rec = await Store.get(p.id);
  if (pic !== p) return;
  done = !!rec?.done;
  const sheet = lookOf(p, rec); look = sheet === p ? 1 : 2;
  $('hint').src = artUrl(sheet, true);
  await paint.load(sheet, rec?.ops);
}

function step(d) {
  const all = siblings(), p = all[all.indexOf(pic) + d];
  if (p) { say(p.name); location.hash = p.id; }
}

let drawMode = 'free', drawTool = 'marker';
function choose(change) {
  if (change.tool && change.tool !== 'eraser') drawTool = change.tool;
  if ((change.color || change.mode === 'fill') && paint.tool === 'eraser') paint.tool = drawTool;   // back to coloring
  if (change.tool) { paint.tool = change.tool; if (paint.mode === 'fill') paint.mode = drawMode; }
  if (change.mode) { paint.mode = change.mode; if (change.mode !== 'fill') drawMode = change.mode; }
  if (change.color) paint.color = change.color;
  document.querySelectorAll('#tools button').forEach(b => {
    const on = b.dataset.tool ? paint.mode !== 'fill' && b.dataset.tool === paint.tool : b.dataset.mode === paint.mode;
    b.setAttribute('aria-pressed', on);
  });
  document.querySelectorAll('#colors button').forEach(b => b.setAttribute('aria-pressed', paint.tool !== 'eraser' && b.dataset.color === paint.color));
  $('tools').style.setProperty('--c', paint.color);
}

$('tools').innerHTML =
  [['marker', 'Marker'], ['pencil', 'Pencil'], ['eraser', 'Eraser']].map(([k, n]) => `<button data-tool="${k}">${TOOL_ART[k]}${n}</button>`).join('') + '<hr>' +
  [['free', 'Free'], ['inside', 'Stay inside'], ['fill', 'Fill']].map(([k, n]) => `<button data-mode="${k}">${TOOL_ART[k]}${n}</button>`).join('');
$('colors').innerHTML = COLORS.map(([n, c]) => `<button data-color="${c}" style="--c:${c}" aria-label="${n}"></button>`).join('');
for (const id of ['tools', 'colors']) $(id).addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) choose(b.dataset);
});
choose({});

for (const k of ['back', 'undo', 'clear', 'prev', 'next']) $(k).innerHTML = ICON[k];
$('hintbtn').innerHTML = ICON.help;
$('done').innerHTML = ICON.done + '<span>All done</span>';
/* Hint: the finished picture, very pale, under the child's own colors. Never saved with them. */
function showHint(on) {
  $('hint').hidden = !on;
  $('hintbtn').setAttribute('aria-pressed', on);
  try { localStorage.setItem('kids-game.hint', on ? 1 : 0); } catch (e) { /* private mode */ }
}
{ let on = false; try { on = localStorage.getItem('kids-game.hint') === '1'; } catch (e) { /* off */ } showHint(on); }
$('hintbtn').onclick = () => showHint($('hint').hidden);
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);

/* While a stroke is being drawn, a palm on the buttons does nothing. */
$('paint').addEventListener('click', e => { if (paint.cur) { e.preventDefault(); e.stopPropagation(); } }, true);

/* Undo: a tap plays the last step backwards, holding goes on through the earlier ones. */
{
  const u = $('undo');
  let timer = 0, held = false, finger = null;
  const release = tap => {
    if (finger === null) return;
    finger = null;
    clearTimeout(timer);
    u.classList.remove('held');
    if (held) paint.endRewind(); else if (tap) paint.undo();
  };
  u.addEventListener('pointerdown', e => {
    if (finger !== null || paint.cur || e.button) return;
    finger = e.pointerId; held = false;
    try { u.setPointerCapture(finger); } catch (err) { /* synthetic event */ }
    timer = setTimeout(() => { held = paint.startRewind(); u.classList.toggle('held', held); }, 380);
  });
  u.addEventListener('pointerup', e => { if (e.pointerId === finger) release(true); });
  u.addEventListener('pointercancel', e => { if (e.pointerId === finger) release(false); });
  u.addEventListener('lostpointercapture', e => { if (e.pointerId === finger) release(false); });
  u.addEventListener('click', e => { if (e.detail === 0) paint.undo(); });   // keyboard
}
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && pic && !document.querySelector('dialog[open]')) { e.preventDefault(); paint.undo(); }
});
document.addEventListener('contextmenu', e => e.preventDefault());

$('clear').onclick = () => { paint.finishUndo(); if (paint.ops.length) ask('Erase the whole picture?', () => { paint.clear(); if (look === 1 && pic.look) { save(); openPicture(pic); } }); };
$('askno').onclick = () => $('ask').close();
$('askyes').onclick = () => { $('ask').close(); onYes(); };

/* The celebration, for both games. */
let onMore = null, onPick = null;
function party(text, image, more, moreFn, pick, pickFn) {
  $('partytext').textContent = text; $('result').src = image;
  $('more').textContent = more; onMore = moreFn;
  $('pick').textContent = pick; onPick = pickFn;
  confetti($('party'));          // inside the dialog, or it would lie behind it
  $('party').showModal();
}
/* ---------- the train ---------- */

let trains = false;
const railway = new Railway({ root: $('train'), desk: $('tdesk'), shelf: $('tshelf'), canvas: $('tcanvas'), hand: $('thand'), wait: $('twait'), go: $('tgo'), more: $('tmore'), knobs: [$('tleft'), $('tright')], drag: $('tdrag'), help: $('thelp'), yard: { nav: $('tnav'), pair: $('tpair'), ways: $('tways'), reset: $('treset'), boom: $('tboom') } }, {
  save: state => { Store.put({ id: 'railway', state }); showTrainAgain(state); },
  say: word => say(word, true),
  joy: () => confetti(document.body),
  home: () => { location.hash = ''; },
});
const showTrainAgain = st => again('tagain', TRAIN_LEVELS[st.level].free ? st.yard?.pieces.length || st.yard?.trains.some(Boolean) : !st.ready ? st.train : st.pieces?.length);
onAgain('tagain', () => railway.restart(), () => { if (!['build', 'make'].includes(railway.phase)) return false; railway.letGo(); return true; });
async function openTrain() {
  trains = true; again('tagain', false);
  for (const w of ['Play more', 'Stop', 'Crash']) Sound.voice(voiceFile(w)).catch(() => {});
  const rec = await Store.get('railway');
  if (!trains) return;
  try { await railway.open(rec?.state); if (trains) showTrainAgain(railway.state); } catch (e) {
    console.error(e);
    $('twait').textContent = `The 3D game cannot start here. ${e?.message || e} (${navigator.userAgent.match(/Version\/[\d.]+|Chrome\/[\d.]+/)?.[0] || 'unknown browser'})`;
  }
}
$('tstep').innerHTML = art(`<path d="M7 41C7 22 20 9 39 9" fill="none" stroke="#9a6238" stroke-width="15" stroke-dasharray="4 4"/><path d="M7 41C7 22 20 9 39 9" fill="none" stroke="#5d6673" stroke-width="9"/><path d="M7 41C7 22 20 9 39 9" fill="none" stroke="#ffe9a8" stroke-width="5"/><g transform="translate(20 17) scale(.62)">${BUILD_ICON.hand.replace(/<\/?svg[^>]*>/g, '')}</g>`);
$('tleft').innerHTML = $('pleft').innerHTML; $('tright').innerHTML = $('pright').innerHTML;
$('tback').innerHTML = ICON.back; $('tlevel').innerHTML = ICON.level; $('thelp').innerHTML = ICON.help; $('thand').innerHTML = BUILD_ICON.hand;
$('tshed').innerHTML = art('<path d="M20 10h20v24H20zM8 20h13v14H8zM10 12h6v8h-6zM36 34l7 6h-9z" fill="currentColor"/><path d="M25 15h10v8H25z" fill="#fff"/><g fill="currentColor" stroke="#fff" stroke-width="2"><circle cx="14" cy="37" r="5.5"/><circle cx="29" cy="37" r="5.5"/></g>');
$('tshed').onclick = () => railway.shed();
for (const b of $('tnav').children) b.innerHTML = b.dataset.way === 'whole' ? BUILD_ICON.whole : /cw/.test(b.dataset.way) ? $(b.dataset.way === 'cw' ? 'pright' : 'pleft').innerHTML : art('<path d="M17 8l16 16-16 16" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>');
for (const d of $('tpair').children) {
  d.firstElementChild.insertAdjacentHTML('beforeend', BUILD_ICON.go.replace('<svg', '<svg class="play"') + art('<path d="M13 13h22v22H13z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>').replace('<svg', '<svg class="halt"') + art('<path d="M24 9v30M9 24h30" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>').replace('<svg', '<svg class="plus"'));
  d.lastElementChild.innerHTML = $('tshed').innerHTML;
}
$('treset').innerHTML = ICON.turn;
$('tgo').innerHTML = art('<path d="M10 26l10 10 19-23" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>').replace('<svg', '<svg class="done"') + BUILD_ICON.go.replace('<svg', '<svg class="play"') + BUILD_ICON.horn.replace('<svg', '<svg class="toot"') + art('<path d="M13 13h22v22H13z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>').replace('<svg', '<svg class="halt"');
{
  const [more, stop] = $('tmore').children;
  more.innerHTML = BUILD_ICON.go + '<span>Play more</span>';
  stop.innerHTML = art('<path d="M16 5h16l11 11v16L32 43H16L5 32V16z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M15 15h18v18H15z" fill="#e03131"/>') + '<span>Stop playing</span>';
  more.onclick = () => railway.answer(true); stop.onclick = () => railway.answer(false);
  const rail = d => `<path d="${d}" fill="none" stroke="#9a6238" stroke-width="22" stroke-dasharray="6 7"/><path d="${d}" fill="none" stroke="#7d8794" stroke-width="13"/><path d="${d}" fill="none" stroke="#8fd46a" stroke-width="7"/>`;
  const pic = inner => `<svg viewBox="0 0 200 110" aria-hidden="true"><rect x="3" y="3" width="194" height="104" rx="14" fill="#8fd46a"/>${inner}</svg>`;
  const flag = '<path d="M180 52V18l-22 9 22 9" fill="#ef3e36" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/>', loco = '<path d="M10 58h16v-9h9v20H10z" fill="#ef3e36" stroke="#22223b" stroke-width="3"/>';
  const PICS = [pic(rail('M10 70h40M150 70h42') + loco + flag), pic(rail('M10 70h26M168 70h24') + '<path d="M78 92l16-30 16 30z" fill="#9aa0a8" stroke="#22223b" stroke-width="3"/><circle cx="122" cy="34" r="13" fill="#3f9f4a" stroke="#22223b" stroke-width="3"/>' + loco + flag), pic(rail('M64 28h72a27 27 0 010 54H64a27 27 0 010-54z'))];
  $('tlevellist').innerHTML = TRAIN_LEVELS.slice(1).map((l, i) => `<button data-level="${i + 1}">${PICS[i]}<span>${l.name}</span></button>`).join('');
}
$('tgo').onclick = () => railway.go();
$('thelp').onclick = () => railway.help(); $('tstep').onclick = () => railway.step();
$('tlevel').onclick = () => {
  if (!['build', 'make'].includes(railway.phase)) return;
  railway.letGo();
  document.querySelectorAll('#tlevellist button').forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === railway.state.level));
  $('tlevels').showModal();
};
$('tlevelback').onclick = () => $('tlevels').close();
$('tlevellist').onclick = e => { const b = e.target.closest('button'); if (b) { $('tlevels').close(); railway.start(+b.dataset.level); } };

/* ---------- the city ---------- */

let cities = null;
const city = new City({ root: $('city'), desk: $('cdesk'), colors: $('ccolors'), canvas: $('ccanvas'), card: $('ccard'), hand: $('chand'), wait: $('cwait'), go: $('cgo'), more: $('cmore'), prev: $('cprev'), next: $('cnext'), fps: $('cfps'), help: $('chelp') }, {
  save: state => { Store.put({ id: 'city', state }); again('cagain', state.put.length); },
  say: word => say(word, true),
  joy: () => confetti(document.body),
  home: () => { location.hash = ''; },
});
onAgain('cagain', () => city.restart(), () => { if (city.phase === 'build') city.letGo(); return city.phase === 'build'; });
async function openCity(name) {
  cities = name; again('cagain', false); $('cfps').textContent = '';
  for (const w of ['Play more', 'Stop']) Sound.voice(voiceFile(w)).catch(() => {});
  const demo = name === 'city-full', rec = demo ? { state: cityDemo() } : await Store.get('city');
  if (cities !== name) return;
  try { await city.open(rec?.state, demo); if (cities === name) again('cagain', city.state.put.length); } catch (e) {
    console.error(e);
    $('cwait').textContent = `The 3D game cannot start here. ${e?.message || e} (${navigator.userAgent.match(/Version\/[\d.]+|Chrome\/[\d.]+/)?.[0] || 'unknown browser'})`;
  }
}
$('cback').innerHTML = ICON.back; $('clevel').innerHTML = ICON.level; $('chelp').innerHTML = ICON.help; $('chand').innerHTML = BUILD_ICON.hand; $('cprev').innerHTML = ICON.prev; $('cnext').innerHTML = ICON.next; $('cgo').innerHTML = ICON.done;
$('clook').innerHTML = line('<path d="M3 20.500h18M5 20V9l5-4 5 4v11M15 12h5v8M8.500 11h3M8.500 15h3"/>');
$('cbuild').innerHTML = art('<path d="M12 43V9M20 43V9M12 16l8 7-8 7 8 7M4 13h40M4 13l12-8 20 8M36 13v9" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 23h14v13H29z" fill="#fff"/>');
$('cstep').innerHTML = art(`<path d="M9 44V6M4 11h38M9 6l28 5M31 11v7" fill="none" stroke="#22223b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 18h18v15H22z" fill="#ef6a4c" stroke="#22223b" stroke-width="3" stroke-linejoin="round"/><g transform="translate(20 17) scale(.62)">${BUILD_ICON.hand.replace(/<\/?svg[^>]*>/g, '')}</g>`);
[...$('cmore').children].forEach((b, i) => { b.innerHTML = $('tmore').children[i].innerHTML; b.onclick = () => city.answer(!i); });
{
  const cell = (x, y, c, win = true) => `<path d="M${x} ${y}h24v22h-24z" fill="${c}" stroke="#22223b" stroke-width="3"/>${win ? `<path d="M${x + 7} ${y + 6}h10v10h-10z" fill="#c9ecff"/>` : ''}`;
  const pic = inner => `<svg viewBox="0 0 200 110" aria-hidden="true"><rect x="3" y="3" width="194" height="104" rx="14" fill="#8fd46a"/>${inner}</svg>`, R = '#ef6a4c', Y = '#ffd98a', G = '#4fb3a5';
  const PICS = [pic(cell(52, 74, R) + cell(76, 74, R) + cell(100, 74, R) + cell(52, 52, Y) + cell(130, 22, Y)), pic([0, 1, 2, 3].map(y => [0, 1, 2].map(x => cell(64 + x * 24, 80 - y * 22, [R, Y, G][(x + y) % 3])).join('')).join('')),
    pic(['#ef3e36', '#ff8c1a', '#ffd23f', '#35a853', '#2f7de0', '#8e6fd1'].map((c, i) => cell(28 + i * 24, [74, 74, 52, 74, 52, 74][i], c)).join('') + cell(76, 74, G) + cell(124, 74, Y))];
  $('clevellist').innerHTML = CITY_LEVELS.slice(1).map((l, i) => `<button data-level="${i + 1}">${PICS[i]}<span>${l.name}</span></button>`).join('');
}
$('clook').onclick = () => city.look(); $('cbuild').onclick = () => city.next(); $('cprev').onclick = () => city.visit(-1); $('cnext').onclick = () => city.visit(1); $('cgo').onclick = () => city.go();
$('chelp').onclick = () => city.help(); $('cstep').onclick = () => city.step(); $('ccard').onclick = () => $('ccard').classList.toggle('large');
$('ccolors').onclick = e => { const b = e.target.closest('button'); if (b) city.paint(b.dataset.color); };
$('clevel').onclick = () => {
  if (city.phase !== 'build') return;
  city.letGo();
  document.querySelectorAll('#clevellist button').forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === city.state.level));
  $('clevels').showModal();
};
$('clevelback').onclick = () => $('clevels').close();
$('clevellist').onclick = e => { const b = e.target.closest('button'); if (b) { $('clevels').close(); city.start(+b.dataset.level); } };

/* ---------- the car factory ---------- */

let working = false, backToLot = null;      // the parking lot from which one drove away
const factory = new Factory({ root: $('factory'), desk: $('fadesk'), canvas: $('facanvas'), shelf: $('fashelf'), card: $('facard'), wait: $('fawait'), drag: $('fadrag'), park: $('fapark'), ride: $('faride'), count: $('fapark').firstElementChild, prev: $('faprev'), next: $('fanext'), help: $('fahelp') }, {
  save: state => { Store.put({ id: 'factory', state }); again('faagain', state.at); },
  say: word => say(word, true),
  joy: () => confetti(document.body),
  ride: async (v, lot) => { backToLot = lot; await Store.put({ id: 'drive-car', state: v }); location.hash = '#drive-car'; },
});
onAgain('faagain', () => factory.restart(), () => factory.phase === 'line' && !factory.busy);
async function openFactory() {
  working = true; again('faagain', false);
  const rec = await Store.get('factory');
  if (!working) return;
  try { await factory.open(rec?.state); if (working) { again('faagain', factory.state.at); if (backToLot !== null) factory.toPark(backToLot); backToLot = null; } } catch (e) {
    console.error(e);
    $('fawait').textContent = `The 3D game cannot start here. ${e?.message || e} (${navigator.userAgent.match(/Version\/[\d.]+|Chrome\/[\d.]+/)?.[0] || 'unknown browser'})`;
  }
}
$('faback').innerHTML = ICON.back; $('falevel').innerHTML = ICON.level; $('fahelp').innerHTML = ICON.help; $('faprev').innerHTML = ICON.prev; $('fanext').innerHTML = ICON.next;
$('fapark').insertAdjacentHTML('afterbegin', art('<path d="M7 5h34v38H7z" fill="#2370dc" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M19 36V13h8a7 7 0 010 14h-8" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>'));
$('faride').innerHTML = art('<g fill="none" stroke="#22223b" stroke-width="5" stroke-linecap="round"><circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="4" fill="#22223b"/><path d="M7 21h34M24 26v16"/></g>'); $('faride').onclick = () => factory.ride();
$('faline').innerHTML = art('<path d="M4 34h40" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/><g fill="#fff"><circle cx="11" cy="41" r="3.500"/><circle cx="24" cy="41" r="3.500"/><circle cx="37" cy="41" r="3.500"/></g><path d="M38 28V17L27 8l-11 4v7M11 21h10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
{
  const dots = (n, c) => Array.from({ length: n }, (_, i) => `<circle cx="${100 + (i - (n - 1) / 2) * 26}" cy="88" r="9" fill="${c}" stroke="#22223b" stroke-width="3"/>`).join(''), pic = inner => `<svg viewBox="0 0 200 110" aria-hidden="true"><rect x="3" y="3" width="194" height="104" rx="14" fill="#cfdde8"/>${inner}</svg>`, car = c => `<g transform="translate(52 20) scale(1.05)"><path d="M4 34V22q0-6 6-7l12-2 9-12q2-3 6-3h22q4 0 7 3l12 12 12 3q6 1 6 7v11z" fill="${c}" stroke="#22223b" stroke-width="4" stroke-linejoin="round"/><path d="M28 13l7-9h11v9zM52 4h7l9 9H52z" fill="#c9ecff"/><circle cx="24" cy="35" r="9" fill="#3a3f4d"/><circle cx="24" cy="35" r="3.500" fill="#e8edf3"/><circle cx="74" cy="35" r="9" fill="#3a3f4d"/><circle cx="74" cy="35" r="3.500" fill="#e8edf3"/></g>`;
  const PICS = [pic(car('#2370dc') + dots(6, '#ffd23f')), pic(car('#8fd46a') + ['#ef3e36', '#ff8c1a', '#ffd23f', '#35a853', '#2f7de0', '#8e6fd1'].map((c, i) => `<circle cx="${35 + i * 26}" cy="88" r="9" fill="${c}" stroke="#22223b" stroke-width="3"/>`).join(''))];
  $('falevellist').innerHTML = Object.entries(FACTORY_LEVELS).map(([n, l], i) => `<button data-level="${n}">${PICS[i]}<span>${l.name}</span></button>`).join('');
}
$('facard').onclick = () => factory.look(); $('fapark').onclick = () => factory.toPark(); $('faline').onclick = () => { Sound.click(); factory.toLine(); }; $('faprev').onclick = () => factory.visit(-1); $('fanext').onclick = () => factory.visit(1); $('fahelp').onclick = () => factory.help();
$('falevel').onclick = () => {
  if (factory.phase !== 'line' || factory.busy) return;
  factory.letGo();
  document.querySelectorAll('#falevellist button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.level === factory.state.level));
  $('falevels').showModal();
};
$('falevelback').onclick = () => $('falevels').close();
$('falevellist').onclick = e => { const b = e.target.closest('button'); if (b) { $('falevels').close(); factory.start(+b.dataset.level); } };

function confetti(where) {
  where.append($('confetti'));
  $('confetti').innerHTML = Array.from({ length: 60 }, () => {
    const r = Math.random;
    return `<i style="left:${r() * 100}%;background:${COLORS[r() * 9 | 0][1]};--dx:${r() * 160 - 80}px;--r:${r() * 1400 - 700}deg;animation-delay:${r()}s"></i>`;
  }).join('');
}

$('done').onclick = () => {
  paint.finishUndo();
  if (!paint.ready || paint.rw) return;
  say('All done!');
  if (paint.ops.length) { done = true; saveTimer ||= 1; save(); }
  party('All done!', paint.snapshot(900), 'Keep coloring', () => {}, 'More pictures', () => { location.hash = pic.cat; });
};
$('party').addEventListener('close', () => { $('confetti').innerHTML = ''; });
$('more').onclick = () => { $('party').close(); onMore(); };
$('pick').onclick = () => { $('party').close(); onPick(); };

/* ---------- driving ---------- */

let roads = null;
const driving = new Drive({ root: $('drive'), desk: $('ddesk'), canvas: $('dcanvas'), wait: $('dwait'), go: $('dgo'), stop: $('dstop'), boom: $('dboom'), again: $('dagain'), more: $('dmore'), auto: $('dauto') }, {
  save: state => Store.put({ id: 'drive', state }),
  say: word => say(word, true),
  home: () => { location.hash = $('dback').getAttribute('href'); },
});
async function openDrive(name) {
  $('dback').href = name === 'drive-car' ? '#factory' : '#';      // from the parking lot, and back to it
  roads = name; $('dtune').hidden = name !== 'drive-tune';
  for (const w of ['Play more', 'Stop', 'Go', 'Red light, stop', 'Green light, go', 'Stop sign, stop', 'No cars, go', 'Turn left', 'Turn right', 'Crash', 'Start again']) Sound.voice(voiceFile(w)).catch(() => {});
  const [rec, car, mine] = await Promise.all([Store.get('drive'), Store.get('build-car'), Store.get('drive-car')]);
  if (roads !== name) return;
  try { await driving.open(rec?.state, mine?.state ? { factory: mine.state } : car?.state); } catch (e) {
    console.error(e);
    $('dwait').textContent = `The 3D game cannot start here. ${e?.message || e} (${navigator.userAgent.match(/Version\/[\d.]+|Chrome\/[\d.]+/)?.[0] || 'unknown browser'})`;
  }
}
$('dback').innerHTML = ICON.back;
$('dauto').innerHTML = art('<circle cx="24" cy="24" r="20" fill="none" stroke="#22223b" stroke-width="5"/><g class="man" fill="none" stroke="#22223b" stroke-width="5" stroke-linecap="round"><circle cx="24" cy="24" r="4" fill="#22223b"/><path d="M6 21h36M24 26v17"/></g><g class="bot" stroke="#22223b" stroke-width="2.500" stroke-linejoin="round"><path d="M24 14V9" stroke-linecap="round"/><circle cx="24" cy="9" r="2.500" fill="#e3342f"/><rect x="12" y="15" width="24" height="18" rx="5" fill="#fff"/><circle cx="19" cy="22" r="2.500" fill="#2370dc"/><circle cx="29" cy="22" r="2.500" fill="#2370dc"/><path d="M19 28h10" stroke-linecap="round"/></g>');
$('dauto').onclick = () => driving.setAuto(!driving.auto);
$('dgo').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#2fa84a" stroke="#fff" stroke-width="6"/><path d="M50 16l24 27H60v13H40V43H26z" fill="#fff"/><text x="50" y="80" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-weight="700" font-size="25" fill="#fff">GO</text></svg>';
$('dstop').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M31 4h38l27 27v38L69 96H31L4 69V31z" fill="#d6202a" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><text x="50" y="61" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-weight="700" font-size="31" fill="#fff">STOP</text></svg>';
$('dboom').innerHTML = (() => {
  const star = (r, q, n) => 'M' + Array.from({ length: 2 * n }, (_, i) => { const a = i * Math.PI / n + 0.1, k = i % 2 ? q : r * (i % 4 ? 0.9 : 1); return `${(150 + k * Math.cos(a) * 1.25).toFixed(1)} ${(110 + k * Math.sin(a) * 0.9).toFixed(1)}`; }).join('L') + 'z';
  return `<svg viewBox="0 0 300 220" aria-hidden="true"><g stroke="#22223b" stroke-linejoin="round"><path d="${star(112, 74, 12)}" fill="#ff8c1a" stroke-width="5"/><path d="${star(88, 60, 12)}" fill="#ffd23f" stroke-width="4"/></g><text x="150" y="127" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-weight="700" font-size="50" fill="#e3242b" stroke="#fff" stroke-width="9" paint-order="stroke" stroke-linejoin="round" transform="rotate(-7 150 110)">CRASH!</text></svg>`;
})();
$('tboom').innerHTML = $('dboom').innerHTML;
$('dagain').innerHTML = ICON.turn + '<span>Start again</span>';
$('dagain').onclick = () => driving.again();
[...$('dmore').children].forEach((b, i) => { b.innerHTML = $('tmore').children[i].innerHTML; b.onclick = () => driving.answer(!i); });
/* #drive-tune: sliders for the camera. What is set there is kept on this device and holds for the game too. */
{
  const KEY = 'drive.view', DIALS = [['up', 'Camera height', 3, 30, 0.5], ['back', 'Behind the car', 3, 30, 0.5], ['ahead', 'Looks ahead', 0, 40, 1], ['lens', 'Lens angle', 20, 75, 1], ['far', 'How far you see', 35, 130, 1], ['speed', 'Speed', 4, 18, 0.5]];
  try { driving.setView(JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* as it is */ }
  const box = $('dtune'), show = () => { for (const [k] of DIALS) { box.querySelector(`[data-k=${k}]`).value = driving.view[k]; box.querySelector(`[data-v=${k}]`).textContent = driving.view[k]; } };
  box.innerHTML = DIALS.map(([k, name, min, max, by]) => `<label>${name}<b data-v="${k}"></b><input type="range" data-k="${k}" min="${min}" max="${max}" step="${by}"></label>`).join('') + '<p><button>Reset</button><span></span></p>';
  box.oninput = e => { driving.setView({ [e.target.dataset.k]: +e.target.value }); localStorage.setItem(KEY, JSON.stringify(driving.view)); show(); };
  box.querySelector('button').onclick = () => { driving.setView(DRIVE_VIEW); localStorage.removeItem(KEY); show(); };
  setInterval(() => { if (roads === 'drive-tune') box.querySelector('span').textContent = (driving.fps || '') + ' fps'; }, 1000);
  show();
}

/* ---------- writing ---------- */

let words = false;
const writing = new Write({ root: $('write'), desk: $('wdesk'), svg: $('wword'), art: $('wart'), next: $('wnext'), help: $('whelp') }, {
  say: text => say(text, true),
  load: text => Sound.voice(voiceFile(text)).catch(() => {}),
  done: () => Sound.snap(),
});
$('wback').innerHTML = ICON.back; $('whelp').innerHTML = ICON.help; $('wnext').innerHTML = ICON.next;

/* ---------- stickers ---------- */

let sheet = null;   // { photo, wins }
const sticking = new Stickers({ root: $('stickers'), board: $('sboard'), photo: $('sphoto'), tray: $('stray'), layer: $('slayer') }, {
  say: word => say(word),
  save: state => { Store.put({ id: 'stickers-' + sheet.photo.id, wins: sheet.wins, state }); again('sagain', state.set.length); },
  win: () => {
    sheet.wins++;
    Store.put({ id: 'stickers-' + sheet.photo.id, wins: sheet.wins, state: null });
    say(sheet.photo.name);
    party('Great job!', photoUrl(sheet.photo), 'Play again', () => { sticking.start(); again('sagain', false); }, 'More stickers', () => { location.hash = 'stickers-' + sheet.photo.group; });
  },
});
function showGroups() {
  $('menu').innerHTML = top_('#', 'Pick stickers') + '<div class="grid groups">' + PHOTO_GROUPS.map(g =>
    `<a class="tile sheet" href="#stickers-${g.id}"><img src="${thumbUrl(PHOTOS.find(p => p.group === g.id))}" alt=""><span class="name"><span>${g.name}</span></span></a>`).join('') + '</div>';
}
async function showPhotos(group) {
  const all = PHOTOS.filter(p => p.group === group.id), saved = await Promise.all(all.map(p => Store.get('stickers-' + p.id)));
  if (route() !== 'stickers-' + group.id) return;
  $('menu').innerHTML = top_('#stickers', group.name) + '<div class="grid">' + all.map((p, i) =>
    `<div class="cell"><a class="tile sheet" href="#stickers-${p.id}"><img src="${thumbUrl(p)}" alt=""><span class="name"><span>${p.name}</span>${saved[i]?.wins ? STAR : ''}</span></a></div>`).join('') + '</div>';
}
async function openStickers(photo) {
  const g = sheet = { photo, wins: 0 }; again('sagain', false);
  $('sname').textContent = photo.name; $('sback').href = '#stickers-' + photo.group;
  photo.pieces.forEach((_, i) => Sound.voice(voiceFile(numberWord(i + 1))).catch(() => {}));
  const rec = await Store.get('stickers-' + photo.id);
  if (sheet !== g) return;
  g.wins = rec?.wins || 0;
  await sticking.open(photo, rec?.state);
  if (sheet === g) again('sagain', sticking.pieces.some(p => p.set));
}
$('sback').innerHTML = ICON.back; $('shelp').innerHTML = ICON.help; $('shelp').onclick = () => sticking.help();
onAgain('sagain', () => { sticking.start(); sticking.save(); }, () => !sticking.over);

/* ---------- color by number ---------- */

let cubes = null;   // { pic, wins }
const numbering = new Numbers({ root: $('numbers'), desk: $('ndesk'), canvas: $('ncanvas'), bar: $('nbar'), layer: $('nlayer'), wait: $('nwait') }, {
  say: word => say(word),
  save: state => { Store.put({ id: 'numbers-' + cubes.pic.id, wins: cubes.wins, state }); again('nagain', state.set.length); },
  win: image => {
    cubes.wins++; Store.put({ id: 'numbers-' + cubes.pic.id, wins: cubes.wins, state: null });
    party('Great job!', image, 'Play again', () => { numbering.load(null); again('nagain', false); }, 'More pictures', () => { location.hash = 'numbers'; });
  },
});
async function showCubes() {
  const saved = await Promise.all(CUBE_PICTURES.map(p => Store.get('numbers-' + p.id)));
  if (route() !== 'numbers') return;
  $('menu').innerHTML = top_('#', 'Color by number') + '<div class="grid">' + CUBE_PICTURES.map((p, i) =>
    `<div class="cell"><a class="tile sheet" href="#numbers-${p.id}"><img src="${cubeThumb(p)}" alt=""><span class="name"><span>${p.name}</span>${saved[i]?.wins ? STAR : ''}</span></a></div>`).join('') + '</div>';
}
async function openCubes(pic) {
  const g = cubes = { pic, wins: 0 }; again('nagain', false); $('nname').textContent = pic.name;
  for (const w of [pic.name, ...[...pic.colors].map((_, i) => numberWord(i + 1))]) Sound.voice(voiceFile(w)).catch(() => {});
  const rec = await Store.get('numbers-' + pic.id);
  if (cubes !== g) return;
  g.wins = rec?.wins || 0;
  try { await numbering.open(pic, rec?.state); if (cubes === g) again('nagain', rec?.state?.set.length); } catch (e) {
    console.error(e); $('nwait').hidden = false; $('nwait').textContent = `The 3D game cannot start here. ${e?.message || e}`;
  }
}
$('nback').innerHTML = ICON.back; $('nhelp').innerHTML = ICON.help; $('nhelp').onclick = () => numbering.help();
onAgain('nagain', () => numbering.restart(), () => !numbering.busy);

/* ---------- water ---------- */

let wet = false;
const splashing = new Water({ desk: $('adesk'), canvas: $('acanvas'), toys: $('atoys'), front: $('afront'), color: $('acolor') });
$('aback').innerHTML = ICON.back;
$('acolor').innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="#22223b" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5C16 8 19 11.4 19 15a7 7 0 01-14 0c0-3.600 3-7 7-12.500z"/></svg>';

/* ---------- router ---------- */

const route = () => location.hash.slice(1);
function go() {
  paint.endRewind();
  save();
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const jig = /^puzzle\b/.test(route()), r = route().replace(/^puzzle-?/, '');
  const p = PICTURES.find(x => x.id === r), c = CATEGORIES.find(x => x.id === r);
  const make = /^build-(car|truck|bus|house|apartment|plane)$/.exec(r)?.[1];
  $('paint').hidden = !p || jig; $('puzzle').hidden = !p || !jig; $('build').hidden = !make; $('train').hidden = r !== 'railway'; $('water').hidden = r !== 'water'; const town = /^city(-full)?$/.test(r); $('city').hidden = !town; const road = /^drive(-tune|-car)?$/.test(r); $('drive').hidden = !road; $('factory').hidden = r !== 'factory'; $('write').hidden = r !== 'write'; const photo = PHOTOS.find(x => 'stickers-' + x.id === r), cube = CUBE_PICTURES.find(x => 'numbers-' + x.id === r); $('numbers').hidden = !cube; $('stickers').hidden = !photo; $('menu').hidden = !!photo || r === 'write' || !!p || !!make || r === 'railway' || r === 'factory' || town || road || !!cube;
  if (building && building !== make) { building = null; builder.close(); }
  if (game) { game = null; puzzle.close(); }
  if (pic && jig) { pic = null; paint.close(); }
  if (p && jig) { openPuzzle(p); return; }
  if (p) { openPicture(p); return; }
  if (pic) { pic = null; paint.close(); }
  if (trains && r !== 'railway') { trains = false; railway.close(); }
  if (make) { if (!building) openBuild(make); return; }
  if (cities && cities !== r) { cities = null; city.close(); }
  if (working && r !== 'factory') { working = false; factory.close(); }
  if (roads && roads !== r) { roads = null; driving.close(); }
  if (wet && r !== 'water') { wet = false; splashing.close(); }
  if (words && r !== 'write') { words = false; writing.close(); Sound.hush(); }
  if (sheet && sheet.photo !== photo) { sheet = null; sticking.close(); Sound.hush(); }
  if (cubes && cubes.pic !== cube) { cubes = null; numbering.close(); Sound.hush(); }
  if (photo) { if (!sheet) openStickers(photo); return; }
  if (cube) { if (!cubes) openCubes(cube); return; }
  if (r === 'water') { if (!wet) { wet = true; splashing.open(); } return; }
  if (r === 'write') { if (!words) { words = true; writing.open(); } return; }
  if (road) { if (!roads) openDrive(r); return; }
  if (r === 'railway') { if (!trains) openTrain(); return; }
  if (town) { if (!cities) openCity(r); return; }
  if (r === 'factory') { if (!working) openFactory(); return; }
  $('menu').classList.toggle('jig', jig);
  $('menu').scrollTop = 0; $('menu').onclick = null;
  if (c) (jig ? showPuzzles : showPictures)(c);
  else if (jig || r === 'coloring') showCategories(jig);
  else if (r === 'build') showModels();
  else if (r === 'stickers') showGroups();
  else if (r === 'numbers') showCubes();
  else if (PHOTO_GROUPS.some(g => 'stickers-' + g.id === r)) showPhotos(PHOTO_GROUPS.find(g => 'stickers-' + g.id === r));
  else showHome();
}
addEventListener('hashchange', go);
go();
