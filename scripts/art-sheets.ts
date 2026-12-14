/**
 * Contact sheets of the player body from parts (PNG, nearest-neighbour upscaled on a dark factory floor), composed
 * exactly like the renderer (src/art/compose.ts). Usage: tsx scripts/art-sheets.ts [outDir] [--only a,b]
 * Default outDir: media/art (the six sheets of MEDIA; --all for every sheet).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng } from './png';
import { Img, rgba } from '../src/art/voxel';
import { bakeSet, setKey, type BakedSet, type SetId } from '../src/art/bake';
import { composeFull, composeSplit, type FigureSets } from '../src/art/compose';
import { meleeClass, rangedClass, type BodyLook } from '../src/art/look';
import { SAMPLE_LOOKS, makerLook, weapon } from '../src/art/looks';
import { USE } from '../src/art/anims';
import { castSheets } from './art-cast';

const args = process.argv.slice(2);
const OUT = args.find((a) => !a.startsWith('--')) ?? 'media/art';
/** the sheets kept in media/art (all sheets with --all or another output folder) */
const MEDIA = ['a_looks_idle', 'a_game_size', 'b_blade_chain', 'b_hammer_chain', 'd_full', 'e_weapons', 'h_enemies', 'h_anims', 'h_tear', 'i_boss', 'j_items', 'k_room'];
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : OUT === 'media/art' && !args.includes('--all') ? MEDIA : null;
mkdirSync(OUT, { recursive: true });

const BG = 0x15181d, GRID = 0x1d2128, CW = 56, CH = 72, GY = 60;
type Cell = (dst: Img, x: number, y: number) => void;

function sheet(name: string, rows: Cell[][], scale = 2, cw = CW, ch = CH): void {
  if (only && !only.includes(name)) return;
  const cols = Math.max(...rows.map((r) => r.length));
  const img = new Img(cols * cw, rows.length * ch);
  img.px.fill(rgba(BG));
  rows.forEach((row, ri) => row.forEach((cell, ci) => {
    for (let x = 0; x < cw; x++) img.set(ci * cw + x, ri * ch, rgba(GRID));
    for (let y = 0; y < ch; y++) img.set(ci * cw, ri * ch + y, rgba(GRID));
    for (let d = -4; d <= 4; d++) img.set(ci * cw + cw / 2 + d, ri * ch + ch - (CH - GY), rgba(0x2a303a));
    cell(img, ci * cw + cw / 2, ri * ch + ch - (CH - GY));
  }));
  const out = new Img(img.w * scale, img.h * scale);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.px[y * out.w + x] = img.px[((y / scale) | 0) * img.w + ((x / scale) | 0)];
  writeFileSync(join(OUT, name + '.png'), encodePng(out.w, out.h, new Uint8Array(out.px.buffer)));
  console.log('wrote', name, out.w + 'x' + out.h);
}

const cache = new Map<string, BakedSet>();
function get(look: BodyLook, set: SetId): BakedSet {
  const k = setKey(look, set) + '@' + set;
  let s = cache.get(k);
  if (!s) { s = bakeSet(look, set); cache.set(k, s); }
  return s;
}
function setsOf(look: BodyLook, stance: 'melee' | 'ranged'): FigureSets {
  return {
    lower: get(look, 'lower'),
    upper: get(look, (stance === 'melee' ? `melee:${meleeClass(look.melee)}` : `ranged:${rangedClass(look.ranged)}`) as SetId),
    full: get(look, 'full'),
    melee: look.melee ? get(look, 'wpn:melee') : undefined,
    ranged: look.ranged ? get(look, 'wpn:ranged') : undefined,
    trophy: get(look, 'wpn:trophy'),
  };
}
const split = (look: BodyLook, stance: 'melee' | 'ranged', la: string, lf: number, ld: number, ua: string, uf: number, ud: number): Cell =>
  (dst, x, y) => composeSplit(dst, x, y, setsOf(look, stance), `${la}/${lf}/${ld}`, `${ua}/${uf}/${ud}`);
const full = (look: BodyLook, anim: string, f: number, d: number): Cell => (dst, x, y) => composeFull(dst, x, y, setsOf(look, 'melee'), `${anim}/${f}/${d}`);
const D8 = [0, 2, 4, 6, 8, 10, 12, 14];
const L = SAMPLE_LOOKS;

/** film strip of upper anims (lower idle under it) for some directions */
function strip(look: BodyLook, stance: 'melee' | 'ranged', anims: string[], dirs: number[]): Cell[][] {
  const up = setsOf(look, stance).upper!;
  return anims.flatMap((a) => dirs.map((d) => Array.from({ length: up.anims[a] }, (_, f) => split(look, stance, 'idle', 0, d, a, f, d))));
}

// 1. makers and rarities, idle, 8 directions
sheet('a_looks_idle', ['starter', 'bare', 'ferrox', 'nivex', 'ferroxLegendary', 'nivexRare', 'signature', 'mixed'].map((k) => D8.map((d) => split(L[k], 'melee', 'idle', 0, d, 'idle', 0, d))));
// 2. maker silhouettes at game size (scale 1) and ranged stance
sheet('a_game_size', [['ferrox', 'nivex', 'starter', 'mixed'].flatMap((k) => [2, 6, 10, 14].map((d) => split(L[k], 'ranged', 'run', 2, d, 'aim', 0, d)))], 1);
// 3. attack chains as film strips
sheet('b_blade_chain', strip(L.nivex, 'melee', ['atk1', 'atk2', 'atk3', 'atk4', 'atk5'], [2, 6]), 2);
sheet('b_hammer_chain', strip(L.ferrox, 'melee', ['atk1', 'atk2', 'atk3', 'atk4', 'atk5'], [2, 10]), 2);
sheet('b_fist_chain', strip(L.signature, 'melee', ['atk1', 'atk2', 'atk3', 'atk4', 'atk5'], [2]), 2);
sheet('b_heavies', [
  ...strip(L.nivex, 'melee', ['heavyCharge', 'heavy'], [2]),
  ...strip(L.ferrox, 'melee', ['heavyCharge', 'heavy'], [2]),
  ...strip(L.signature, 'melee', ['heavyCharge', 'heavy'], [2]),
], 2);
// 4. ranged pose classes
sheet('c_ranged', [
  ...[L.nivex, L.ferrox].map((lk) => [...D8.map((d) => split(lk, 'ranged', 'idle', 0, d, 'aim', 0, d)), ...[0, 1, 2].map((f) => split(lk, 'ranged', 'idle', 0, 2, 'shoot', f, 2))]),
  ...[L.nivex, L.ferrox].map((lk) => Array.from({ length: 8 }, (_, f) => split(lk, 'ranged', 'run', f, 2, 'run', f, 2))),
  Array.from({ length: 8 }, (_, f) => split(L.starter, 'melee', 'run', f, 6, 'run', f, 6)),
]);
// 5. full-body set
const fullAnims = ['dash', 'hurt', 'death', 'launch', 'air1', 'air2', 'slam', 'finisher', 'cast'];
sheet('d_full', fullAnims.map((a) => { const n = setsOf(L.starter, 'melee').full!.anims[a]; return Array.from({ length: n }, (_, f) => full(L.starter, a, f, 2)); }), 2, CW, 72);
// 6. weapons: five models, both makers, yaw 8 steps at pitch 0 and three pitches
const wcell = (model: string, maker: string, rarity: 'normal' | 'legendary' | 'signature', yaw: number, pitch: number): Cell => {
  const lk = { ...makerLook(maker, 'blade', 'pulse'), melee: weapon(model, maker, rarity) };
  return (dst, x, y) => {
    const s = get(lk, 'wpn:melee');
    const f = s.frames[`${yaw}/${pitch}`];
    const page = new Uint32Array(s.pixels[f.p].buffer);
    for (let yy = 0; yy < f.h; yy++) for (let xx = 0; xx < f.w; xx++) { const c = page[(f.y + yy) * s.pages[f.p].w + f.x + xx]; if (c >>> 24) dst.set(Math.round(x - f.ax) + xx, Math.round(y - 20 - f.ay) + yy, c); }
    dst.set(x, y - 20, rgba(0xff00ff));
  };
};
sheet('e_weapons', ['blade', 'hammer', 'pulse', 'scatter', 'shredder_fist'].flatMap((m) => ['ferrox', 'nivex'].map((mk) => [
  ...[0, 4, 8, 12, 16, 20, 24, 28].map((yw) => wcell(m, mk, m === 'shredder_fist' ? 'signature' : 'normal', yw, 3)),
  ...[0, 2, 5].map((p) => wcell(m, mk, 'legendary', 4, p)),
])), 2, 48, 48);
// 7. seam: lower runs in 4 directions, upper aims in 16
sheet('f_seam', [0, 4, 8, 12].flatMap((ld) => [1, 5].map((lf) => Array.from({ length: 16 }, (_, ud) => split(L.mixed, 'ranged', 'run', lf, ld, 'aim', 0, ud)))), 1);
void USE;
// 7b. the cast: KILN units, tear sequence, boss, item pictures, mock room (scripts/art-cast.ts)
castSheets(OUT, only);
// 8. hangar doll: 32 angles of the mixed look (melee) and the starter (ranged)
import('../src/art/doll').then(({ dollImage }) => {
  const dcell = (lk: BodyLook, st: 'melee' | 'ranged', step: number): Cell => (dst, x, y) => {
    const d = dollImage(lk, step, st);
    for (let yy = 0; yy < d.img.h; yy++) for (let xx = 0; xx < d.img.w; xx++) { const c = d.img.px[yy * d.img.w + xx]; if (c >>> 24) dst.set(Math.round(x - d.ax) + xx, Math.round(y - d.ay) + yy, c); }
  };
  sheet('g_doll', [0, 1].flatMap((h) => [[L.mixed, 'melee'], [L.starter, 'ranged']].map(([lk, st]) => Array.from({ length: 16 }, (_, i) => dcell(lk as BodyLook, st as 'melee', h * 16 + i)))), 1);
});
