/**
 * Kleine Pixel-Symbole aus Code (9×9): Währungen, Zustände, Ablauf.
 * Zeichen: . leer, c Cyan, C dunkles Cyan, y Gelb, Y dunkles Gelb, w Weiss, r Rot, v Violett, g Grau, b Blau, o Orange, k fast schwarz.
 */
const PAL: Record<string, string> = { c: '#3ff0ff', C: '#18a8d8', y: '#ffd23f', Y: '#c8961a', w: '#e8f4ff', r: '#ff3355', v: '#9b5cff', g: '#8b93a8', b: '#3a6cff', o: '#ff8a2a', k: '#14182a', p: '#ff2f6e', G: '#5ee08a' };

const G: Record<string, string[]> = {
  credits: ['..yyyyy..', '.yYYYYYy.', 'yYy.y.yYy', 'yY.yyy.Yy', 'yYy.y.yYy', 'yY.yyy.Yy', 'yYy.y.yYy', '.yYYYYYy.', '..yyyyy..'],
  scrap: ['....c....', '...cwc...', '..cCwCc..', '.cC.w.Cc.', 'cwwwwwwwc', '.cC.w.Cc.', '..cCwCc..', '...cwc...', '....c....'],
  lock: ['..ggggg..', '.g.....g.', '.g.....g.', 'ggggggggg', 'gkkkkkkkg', 'gkkkykkkg', 'gkkkykkkg', 'gkkkkkkkg', 'ggggggggg'],
  check: ['.........', '........G', '.......GG', '......GG.', 'G....GG..', 'GG..GG...', '.GGGG....', '..GG.....', '.........'],
  cross: ['r.......r', '.r.....r.', '..r...r..', '...r.r...', '....r....', '...r.r...', '..r...r..', '.r.....r.', 'r.......r'],
  star: ['....y....', '....y....', '...yyy...', 'yyyywyyyy', '.yywwwyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', 'y.......y'],
  waves: ['c.......c', '.c.....c.', '..c...c..', '...ccc...', '..cwwwc..', '...ccc...', '..c...c..', '.c.....c.', 'c.......c'],
  boss: ['p.p.p.p.p', 'ppppppppp', 'p.......p', 'p.ww.ww.p', 'p.......p', 'p..ppp..p', 'pp.....pp', '.ppppppp.', '.........'],
  blade: ['........w', '.......wc', '......wc.', '.....wc..', '....wc...', '.y.wc....', '..yc.....', '.y.y.....', 'y........'],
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
