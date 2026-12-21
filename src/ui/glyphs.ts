/**
 * Kleine Pixel-Symbole aus Code (9×9): Währungen, Ergebnis, Ablauf. Keine Seltenheitsfarben (die sind reserviert).
 * Zeichen: . leer, w Chromweiss, s Chrom, d dunkles Chrom, k fast schwarz, c Kühlmittel-Cyan, C dunkles Cyan,
 * o Ofen-Orange, O dunkles Orange, h Warnocker.
 */
const PAL: Record<string, string> = { w: '#f4f8fc', s: '#c9d0da', d: '#8b939f', k: '#10141a', c: '#3fe0ff', C: '#1590b8', o: '#ff6a1f', O: '#8a2a08', h: '#c98f1c' };

const G: Record<string, string[]> = {
  /** Credits: Chip aus Chrom mit Kerbe */
  credits: ['..wwwww..', '.wsssssd.', 'ws.....sd', 'ws.ccc.sd', 'ws.cCc.sd', 'ws.ccc.sd', 'ws.....sd', '.wsssssd.', '..ddddd..'],
  /** Schrott: Mutter mit Loch */
  scrap: ['...www...', '.wwsssd..', 'wss...sd.', 'ws.....sd', 'ws..k..sd', 'ws.....sd', '.ss...sd.', '..ssddd..', '....d....'],
  lock: ['..ddddd..', '.d.....d.', '.d.....d.', 'sssssssss', 'skkkkkkks', 'skkkckkks', 'skkkckkks', 'skkkkkkks', 'sssssssss'],
  check: ['.........', '........c', '.......cc', '......cc.', 'c....cc..', 'cc..cc...', '.cccc....', '..cc.....', '.........'],
  cross: ['o.......o', '.o.....o.', '..o...o..', '...o.o...', '....o....', '...o.o...', '..o...o..', '.o.....o.', 'o.......o'],
  star: ['....w....', '....w....', '...wsw...', 'wwwsssddd', '.dssssd..', '..sssss..', '..sd.sd..', '.sd...sd.', 'd.......d'],
  waves: ['c.......c', '.c.....c.', '..c...c..', '...ccc...', '..cwwwc..', '...ccc...', '..c...c..', '.c.....c.', 'c.......c'],
  // abilities, one per kind (ABILITY_KINDS): chrome outline, coolant core
  'ab-thrust': ['.........', '....w....', '....ww...', 'wwwwwww..', 'wwwwcwww.', 'wwwwwww..', '....ww...', '....w....', '.........'],
  'ab-whirl': ['..wwwww..', '.w.....w.', 'w.......w', 'w...c...w', 'w..ccc..w', 'w...c...w', 'ww.....w.', 'www..ww..', 'w........'],
  'ab-leap': ['...www...', '..w...w..', '.w.....w.', '.w.....w.', 'w.......w', 'w.......w', '.........', 'c.c.c.c.c', '.ccccccc.'],
  'ab-shots': ['.........', 'ww.......', '..ww.ww..', '.........', 'ww..wwwc.', '.........', '..ww.ww..', 'ww.......', '.........'],
  'ab-blast': ['w...w...w', '.w..w..w.', '..w.w.w..', '...ccc...', 'wwwcwcwww', '...ccc...', '..w.w.w..', '.w..w..w.', 'w...w...w'],
  'ab-field': ['.........', '...ccc...', '.cc...cc.', 'c..w.w..c', 'c.w.w.w.c', 'c..w.w..c', 'c.......c', 'wwwwwwwww', '.........'],
  'ab-beam': ['.........', '.........', 'ww.......', 'wwwcccccc', 'wwwwwwwww', 'wwwcccccc', 'ww.......', '.........', '.........'],
  'ab-summon': ['.........', 'w.......w', '.w.....w.', '..wwwww..', '..wcccw..', '..wwwww..', '...w.w...', '..w...w..', '.........'],
  'ab-trap': ['....c....', '....c....', '..wwwww..', '.w.....w.', 'ww..c..ww', '.w.....w.', '..wwwww..', 'c...c...c', '.........'],
  'ab-move': ['....w....', '...www...', '..wwwww..', '....w....', '....w....', '...ccc...', '..c...c..', '.c.....c.', '.........'],
  /** melee button: blade */
  melee: ['........w', '.......ws', '......ws.', '.....ws..', '....ws...', '.c.ws....', '..cs.....', '.c.c.....', 'c........'],
  /** empty hand (Zielbild R2): a closed fist, knuckles up */
  fist: ['.........', '..w.w.w..', '.wswswsw.', '.wsssssw.', '.wsssssww', '.wsssscsw', '..wssssw.', '...wwww..', '...cccc..'],
  /** fire control: crosshair */
  fire: ['....c....', '....c....', '..w...w..', '.w.....w.', 'cc..w..cc', '.w.....w.', '..w...w..', '....c....', '....c....'],
  /** dash: double chevron */
  dash: ['.........', 'w...w....', '.w...w...', '..w...w..', '...c...c.', '..w...w..', '.w...w...', 'w...w....', '.........'],
  /** interact: hand grip / pick up */
  interact: ['....w....', '....w....', '..w.w.w..', '...www...', '....w....', '.........', 'w.......w', 'w.ccccc.w', 'wwwwwwwww'],
  // fields of the ring menu (Teil 3.2)
  'ring-guard': ['wwwwwwwww', 'w.......w', 'w...c...w', 'w..ccc..w', 'w...c...w', '.w.....w.', '.w.....w.', '..ww.ww..', '....w....'],
  'ring-move': ['......ww.', '......ww.', '..wwww...', '.w..www..', '....www.c', '...ww.w..', '.www..ww.', 'w......w.', 'c.c....ww'],
  'ring-program': ['.w.w.w.w.', 'wwwwwwwww', '.w.....w.', 'ww.c.c.ww', '.w..c..w.', 'ww.c.c.ww', '.w.....w.', 'wwwwwwwww', '.w.w.w.w.'],
  'ring-fuel': ['...www...', '.wwwwwww.', '.w.....w.', '.w..c..w.', '.w.cc..w.', '.w.ccc.w.', '.w..c..w.', '.w.....w.', '.wwwwwww.'],
  'ring-vial': ['..wwwww..', '...w.w...', '...w.w...', '..w...w..', '.w.....w.', '.wcccccw.', '.wcccccw.', '.wcccccw.', '..wwwww..'],
  'ring-gadget': ['...ww..c.', '...ww.c..', '..wwwww..', '.w.....w.', 'w..w.w..w', 'w.......w', 'w..w.w..w', '.w.....w.', '..wwwww..'],
  boss: ['o.o.o.o.o', 'ooooooooo', 'o.......o', 'o.ww.ww.o', 'o.......o', 'o..OOO..o', 'oo.....oo', '.ooooooo.', '.........'],
};
const cache: Record<string, string> = {};

function url(name: string): string {
  if (cache[name]) return cache[name];
  const rows = G[name] ?? G.lock;
  const c = document.createElement('canvas');
  c.width = 9; c.height = 9;
  const g = c.getContext('2d')!;
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  return (cache[name] = c.toDataURL());
}
export const hasGlyph = (name: string): boolean => name in G;
/** <img> mit Pixel-Symbol, size in px (Vielfaches von 9 bleibt scharf) */
export function glyph(name: string, size = 18): HTMLImageElement {
  const img = document.createElement('img');
  img.className = 'gl';
  img.src = url(name);
  img.width = size; img.height = size;
  img.alt = '';
  img.draggable = false;
  return img;
}

/**
 * Button glyph of the device in use (house style: steel plate, chrome letter; pad face buttons round,
 * shoulders and triggers as pills). `label` is the key or button text.
 */
export function keyCap(label: string, pad = false): HTMLElement {
  const e = document.createElement('span');
  const round = pad && (label === 'A' || label === 'B' || label === 'X' || label === 'Y');
  e.className = 'kc' + (pad ? ' pad' : '') + (round ? ' round' : '') + (label.length > 2 ? ' wide' : '');
  e.textContent = label;
  return e;
}
