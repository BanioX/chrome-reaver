/**
 * The cast atlas (`cast`, baked by scripts/build-art.ts): KILN units, items on the ground, room props.
 * Frame names are built once here (no strings in the per-frame path), per-frame data comes from castmeta.json.
 */
import type { CastManifest } from '../art/cast';
import type { CastData } from '../art/cast/types';
import { TAU } from '../core/math';

export const CAST = 'cast';
let man: CastManifest | null = null;

/** names[kind][variant][mask][anim][frame][dir] */
type Names = Record<string, Record<number, Record<number, Record<string, string[][]>>>>;
const enemyNames: Names = {};
/** torn part flying: parts[kind][variant][i][dir] */
const partNames: Record<string, Record<number, string[][]>> = {};
const weaponNames: Record<string, string> = {};
const groundNames: Record<string, string[]> = {};

export function setCast(m: CastManifest): void {
  man = m;
  for (const [kind, k] of Object.entries(m.enemies)) {
    enemyNames[kind] = {}; partNames[kind] = {};
    for (const v of k.variants) {
      const vm: Record<number, Record<string, string[][]>> = (enemyNames[kind][v.id] = {});
      for (const [mask, anims] of Object.entries(k.masks)) {
        const am: Record<string, string[][]> = (vm[+mask] = {});
        for (const [a, n] of Object.entries(anims)) {
          am[a] = [];
          for (let f = 0; f < n; f++) { const row: string[] = []; for (let d = 0; d < k.dirs; d++) row.push(`e/${kind}/${v.id}/${mask}/${a}/${f}/${d}`); am[a].push(row); }
        }
      }
      partNames[kind][v.id] = k.tear.map((_t, i) => Array.from({ length: k.dirs }, (_x, d) => `e/${kind}/${v.id}/part/${i}/${d}`));
    }
  }
  for (const [key, steps] of Object.entries(m.weapons)) for (const s of steps) weaponNames[`${key}/${s}`] = `w/${key}/${s}`;
  for (const f of m.items.frames) if (f.startsWith('g/')) { const k = f.slice(2, f.lastIndexOf('/')); (groundNames[k] ??= []).push(f); }
}
export const castMeta = (): CastManifest | null => man;
/**
 * World pixels per image pixel of a cast frame (Teil 1.3: units, their weapons and the boss are baked at res 2 and
 * drawn at 1/2; items and props at 1). Per-frame data (points, grips, part offsets) is in image pixels: scale it
 * with the image scale.
 */
export function castInv(name: string): number {
  const r = man?.res?.[name[0]];
  return r ? 1 / r : 1;
}
export const castData = (name: string): CastData | undefined => man?.data[name];
export const hasCastKind = (kind: string): boolean => kind in enemyNames;

/** Direction index of a screen angle */
export const dirOf = (ang: number, n: number): number => ((Math.round((ang / TAU) * n) % n) + n) % n;

/** Anim frame count of a kind and mask (0 if missing) */
export function castAnimLen(kind: string, mask: number, anim: string): number {
  return man?.enemies[kind]?.masks[mask]?.[anim] ?? 0;
}
/** Frame name of a unit; falls back to the last mask with the anim and to idle */
export function castFrame(kind: string, variant: number, mask: number, anim: string, frame: number, dir: number): string | null {
  const vm = enemyNames[kind]?.[variant] ?? enemyNames[kind]?.[0];
  if (!vm) return null;
  const am = vm[mask] ?? vm[0];
  const a = am[anim] ?? am.death ?? am.idle;
  if (!a) return null;
  const row = a[Math.max(0, Math.min(a.length - 1, frame))];
  return row[((dir % row.length) + row.length) % row.length];
}
export function castPart(kind: string, variant: number, i: number, dir: number): string | null {
  const r = partNames[kind]?.[variant]?.[i];
  return r ? r[((dir % r.length) + r.length) % r.length] : null;
}
/** Hostile weapon image at a grip step (null if that step is not baked) */
export const castWeapon = (model: string, maker: string, yaw: number, pitch: number): string | null => weaponNames[`${model}/${maker}/${yaw}/${pitch}`] ?? null;
/** Ground form of an item base (rotating, 8 steps); falls back to the other maker */
export function groundFrame(base: string, maker: string, step: number): string | null {
  const a = groundNames[`${base}/${maker}`] ?? groundNames[`${base}/ferrox`] ?? groundNames[`${base}/nivex`];
  return a ? a[((step % a.length) + a.length) % a.length] : null;
}
