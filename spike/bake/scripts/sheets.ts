/**
 * Contact sheets (PNG, nearest-neighbour upscaled) of the split body, composed exactly like the game renderer
 * (upper back layer, lower, upper front; upper glued by the waist points). Output: out/*.png
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { encodePng } from './png';
import { Img, rgba } from '../src/art/voxel';
import { bakeLower, bakeUpper, compose, upperDef } from '../src/art/split';
import { LOWER_ANIMS, expand } from '../src/art/anims';
import { SAMPLE_LOOKS, look } from '../src/art/looks';
import type { BodyLook } from '../src/art/look';

const OUT = new URL('../out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const BG = 0x1b1e25, GRID = 0x252933;
const CW = 64, CH = 78; // cell size before scaling
const GROUND_Y = 64; // anchor y inside a cell

function sheet(name: string, rows: ((dst: Img, x: number, y: number) => void)[][], scale = 3): void {
  const cols = Math.max(...rows.map((r) => r.length));
  const img = new Img(cols * CW, rows.length * CH);
  img.px.fill(rgba(BG));
  rows.forEach((row, ri) => row.forEach((cell, ci) => {
    // faint cell border and ground cross
    for (let x = 0; x < CW; x++) img.set(ci * CW + x, ri * CH, rgba(GRID));
    for (let y = 0; y < CH; y++) img.set(ci * CW, ri * CH + y, rgba(GRID));
    for (let d = -3; d <= 3; d++) { img.set(ci * CW + CW / 2 + d, ri * CH + GROUND_Y, rgba(0x343a48)); }
    cell(img, ci * CW + CW / 2, ri * CH + GROUND_Y);
  }));
  const out = new Img(img.w * scale, img.h * scale);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.px[y * out.w + x] = img.px[((y / scale) | 0) * img.w + ((x / scale) | 0)];
  writeFileSync(OUT + name + '.png', encodePng(out.w, out.h, new Uint8Array(out.px.buffer)));
  console.log('wrote', name, out.w + 'x' + out.h);
}

const both = (l: BodyLook, la: string, lf: number, ld: number, ua: string, uf: number, ud: number) =>
  (dst: Img, x: number, y: number) => compose(dst, x, y, bakeLower(l, la, lf, ld), bakeUpper(l, ua, uf, ud));
const dirs16 = Array.from({ length: 16 }, (_, i) => i);

// (a) every maker / rarity, idle, 16 directions
sheet('a_makers_idle', ['ferrox', 'ferroxLegendary', 'nivex', 'nivexRare'].map((k) => dirs16.map((d) => both(SAMPLE_LOOKS[k], 'idle', 0, d, 'idle', 0, d))));

// (b) seam test: lower runs in direction 0, 4, 8, 12 (run frame 1 and 5), upper in all 16 aim directions
for (const [name, l, ua] of [
  ['b_seam_blade', look('nivex', 'blade', 'pulse'), 'idle'],
  ['b_seam_hammer', look('ferrox', 'hammer', 'scatter'), 'idle'],
  ['b_seam_rifle', look('ferrox', 'blade', 'pulse'), 'aim'],
] as const) {
  const rows = [];
  for (const ld of [0, 4, 8, 12]) for (const lf of [1, 5]) rows.push(dirs16.map((ud) => both(l, 'run', lf, ld, ua, 0, ud)));
  sheet(name, rows);
}

// (c) attack frames: blade chain atk1..atk5 in four directions, hammer swing, charge, heavy, finisher, shoot, hurt, dash
const frames = (l: BodyLook, anims: string[], dir: number) => anims.flatMap((a) => {
  const def = upperDef(l, a);
  const lower = def.lower ?? 'idle';
  const nl = expand(LOWER_ANIMS[lower]).length;
  return expand(def).map((_, f) => both(l, lower, Math.min(f, nl - 1), dir, a, f, dir));
});
const blade = SAMPLE_LOOKS.nivex, hammer = SAMPLE_LOOKS.ferrox;
sheet('c_blade_chain', [2, 6, 10, 14].map((d) => frames(blade, ['atk1', 'atk2', 'atk3', 'atk4', 'atk5'], d)));
sheet('c_moves', [
  ...[2, 10].map((d) => frames(hammer, ['atk1', 'heavyCharge', 'heavy', 'finisher'], d)),
  ...[2, 10].map((d) => frames(blade, ['heavyCharge', 'heavy', 'finisher', 'shoot', 'hurt', 'dash'], d)),
]);

// (d) mixed looks, 8 directions, idle
sheet('d_mixed', ['mixA', 'mixB', 'mixC', 'mixD'].map((k) => [0, 2, 4, 6, 8, 10, 12, 14].map((d) => both(SAMPLE_LOOKS[k], 'idle', 0, d, 'idle', 0, d))));

// zoomed seam detail: lower run dir 0 and 8, upper aim 0, 4, 8, 12 for each weapon
sheet('b_seam_zoom', [look('nivex', 'blade', 'pulse'), look('ferrox', 'hammer', 'scatter')].flatMap((l) =>
  [0, 6].map((ld) => [0, 3, 4, 8, 11, 12].map((ud) => both(l, 'run', 1, ld, ud % 2 ? 'aim' : 'idle', 0, ud)))), 6);
