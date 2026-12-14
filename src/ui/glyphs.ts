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
