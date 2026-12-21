/**
 * Schatten-Bogen (Zielbild R8, Lesbarkeits-Pruefung, Teil 1.3): jede Figur einfarbig in den acht Hauptrichtungen,
 * daneben einmal in Farbe auf dem Boden der Halle. Man prueft von Hand, ob Kopf, beide Arme und die Waffen als
 * getrennte Formen stehen. Dazu der kleinste Kontrast am Umriss gegen die Bodenarten der Halle (der Test dazu:
 * tests/unit/art-legible.test.ts).
 * Dazu mahlwerk.png: der Boss in drei Zustaenden auf dem Boden der Halle (zweifach vergroessert).
 *   npm run art:legible [-- outDir]   (Standard media/art) -> schatten.png, mahlwerk.png
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng } from './png';
import { Img, rgba } from '../src/art/voxel';
import { bakeCast, packCast } from '../src/art/cast';
import { STARTER_LOOK, makerLook } from '../src/art/looks';
import { bossFigure, edgeContrast, edgeOf, floorTiles, meanLum, nullFigure, shadowOf, stamp, unitFigure, type Fig } from '../src/art/legible';

const OUT = process.argv[2] ?? 'media/art';
mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const { entries, manifest: m } = bakeCast();
const packed = packCast(entries);
const tiles = floorTiles();
const floorL = Object.values(tiles).map(meanLum);

interface Row { label: string; figs: Fig[]; colour: Fig; }
const rows: Row[] = [];
const cache = new Map();
/** LEG_ONLY=slasher,gunner: only these rows (quick look while posing) */
const only = process.env.LEG_ONLY?.split(',');
const want = (k: string): boolean => !only || only.includes(k);
const D16 = [0, 2, 4, 6, 8, 10, 12, 14], D8 = [0, 1, 2, 3, 4, 5, 6, 7];
if (want('null')) for (const [label, look, st] of [['Null Start', STARTER_LOOK, 'melee'], ['Null Eisen', makerLook('ferrox', 'blade', 'pulse'), 'melee'], ['Null Keramik', makerLook('nivex', 'blade', 'pulse'), 'ranged']] as const) {
  rows.push({ label, figs: D16.map((d) => nullFigure(look, st, d, cache)), colour: nullFigure(look, st, 3, cache) });
}
for (const [kind, k] of Object.entries(m.enemies)) {
  if (!want(kind)) continue;
  const vs = k.body === 'humanoid' ? [k.variants[0], k.variants[k.variants.length - 1]] : [k.variants[0]];
  for (const v of vs) {
    const ds = k.dirs === 16 ? D16 : D8;
    rows.push({ label: `${kind} ${v.maker} ${v.weapon ?? ''}`, figs: ds.map((d) => unitFigure(packed, m, kind, v.id, d)), colour: unitFigure(packed, m, kind, v.id, k.dirs === 16 ? 2 : 1) });
  }
}
if (want('boss')) rows.push({ label: 'Mahlwerk', figs: D16.map((d) => bossFigure(packed, m, d)), colour: bossFigure(packed, m, 3) });

// ------------------------------------------------------------------------------------------- sheet
const PAD = 8, LABEL = 14;
const cellW = Math.max(...rows.flatMap((r) => [...r.figs, r.colour].map((f) => f.img.w))) + PAD;
const rowUp = rows.map((r) => Math.ceil(Math.max(...[...r.figs, r.colour].map((f) => f.ay))));
const rowH = rows.map((r, i) => rowUp[i] + Math.ceil(Math.max(...[...r.figs, r.colour].map((f) => f.img.h - f.ay))) + PAD + LABEL);
const W = cellW * 9, H = rowH.reduce((a, b) => a + b, 0);
const img = new Img(W, H);
img.px.fill(rgba(0xe9e6df));
const BG = rgba(0xe9e6df), GRID = rgba(0xc9c4ba);
const put = (f: Fig, cx: number, base: number): void => {
  const ox = Math.round(cx - f.ax), oy = Math.round(base - f.ay);
  for (let y = 0; y < f.img.h; y++) for (let x = 0; x < f.img.w; x++) { const c = f.img.px[y * f.img.w + x]; if (c >>> 24) img.set(ox + x, oy + y, c); }
};
// tiny digits for the contrast value (3x5 font)
const DIG: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'], '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'], '.': ['000', '000', '000', '000', '010'],
};
const text = (s: string, x: number, y: number, c: number): void => { [...s].forEach((ch, i) => (DIG[ch] ?? []).forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') for (let a = 0; a < 2; a++) for (let q = 0; q < 2; q++) img.set(x + i * 8 + rx * 2 + a, y + ry * 2 + q, c); }))); };
let y0 = 0;
const lines: string[] = [];
rows.forEach((r, ri) => {
  const h = rowH[ri], base = y0 + PAD / 2 + rowUp[ri];
  for (let x = 0; x < W; x++) img.set(x, y0, GRID);
  // colour cell on the hall floor
  const T = tiles.plate;
  for (let y = y0 + 1; y < y0 + h; y++) for (let x = 0; x < cellW; x++) img.set(x, y, T.px[((y - y0) % T.h) * T.w + (x % T.w)]);
  put(r.colour, cellW / 2, base);
  const worst = Math.min(...r.figs.flatMap((f) => { const e = edgeOf(f.img, 3, 2); return floorL.map((l) => edgeContrast(e, l)); }));
  text(worst.toFixed(2), 4, y0 + h - LABEL + 2, rgba(0xffffff));
  r.figs.forEach((f, i) => put(shadowOf(f), cellW * (i + 1.5), base));
  lines.push(`${r.label}: Kontrast am Umriss gegen jeden Boden mindestens ${worst.toFixed(2)}:1`);
  y0 += h;
});
void BG;
// 1.5x for viewing (nearest)
const S = 1.5, o = new Img(Math.round(W * S), Math.round(H * S));
for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.px[y * o.w + x] = img.px[Math.floor(y / S) * W + Math.floor(x / S)];
writeFileSync(join(OUT, 'schatten.png'), encodePng(o.w, o.h, new Uint8Array(o.px.buffer)));
console.log(lines.join('\n'));

// ------------------------------------------------------------------------------------------- Mahlwerk
{
  const t = tiles.plate;
  const figs = [bossFigure(packed, m, 3), bossFigure(packed, m, 6, 'sweepWindup', 1), bossFigure(packed, m, 13, 'suction', 0)];
  const bw = figs.reduce((a, f) => a + f.img.w + 20, 20), bh = Math.max(...figs.map((f) => f.img.h)) + 40;
  const b = new Img(bw, bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) b.px[y * bw + x] = t.px[(y % t.h) * t.w + (x % t.w)];
  let x0 = 20;
  for (const f of figs) { stamp(b, f.img, x0, 20); x0 += f.img.w + 20; }
  const o2 = new Img(bw * 2, bh * 2);
  for (let y = 0; y < o2.h; y++) for (let x = 0; x < o2.w; x++) o2.px[y * o2.w + x] = b.px[(y >> 1) * bw + (x >> 1)];
  writeFileSync(join(OUT, 'mahlwerk.png'), encodePng(o2.w, o2.h, new Uint8Array(o2.px.buffer)));
}
console.log(`schatten.png ${o.w}x${o.h} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
