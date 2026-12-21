/**
 * Reference composition of one figure from baked sets, exactly in the order the renderer must use:
 *   weapons with behind = 1, upper back layer, lower, upper front (or the single FULL image), weapons with behind = 0.
 * The upper anchor is lower anchor + lower.waist - upper.waist. Weapons are drawn at the frame's grip transforms:
 * the right hand's weapon (`wR`) at the right hand (mount 0) when USE.melee is set, else at its holster (mount 2); the
 * left hand's (`wL`) at the left hand (mount 1) or its holster (mount 3); the trophy at mount 4 when USE.trophy is set.
 * Used by the contact sheets, the hangar doll fallback and the tests. Pure (Img in, Img out).
 */
import { Img } from './voxel';
import type { BakedSet, BodyFrame, FrameRec } from './bake';
import { USE } from './anims';

export interface FigureSets {
  lower?: BakedSet;
  upper?: BakedSet;
  full?: BakedSet;
  /** weapon images of the right and the left hand */
  wR?: BakedSet;
  wL?: BakedSet;
  trophy?: BakedSet;
}

/** Copy an image of a set onto dst with its anchor at (x, y), alpha-tested. */
export function blitFrame(dst: Img, set: BakedSet, f: FrameRec, x: number, y: number): void {
  const page = set.pixels[f.p], pw = set.pages[f.p].w;
  const px = new Uint32Array(page.buffer, page.byteOffset, page.byteLength >> 2);
  const ox = Math.round(x - f.ax), oy = Math.round(y - f.ay);
  for (let yy = 0; yy < f.h; yy++) for (let xx = 0; xx < f.w; xx++) {
    const c = px[(f.y + yy) * pw + f.x + xx];
    if (c >>> 24) dst.set(ox + xx, oy + yy, c);
  }
}

/** Weapon draws of a body frame: [set, mount index] for every weapon present, by the frame's use bits. */
function weaponDraws(f: BodyFrame, s: FigureSets, use = f.use ?? USE.melee): [BakedSet, number][] {
  const out: [BakedSet, number][] = [];
  if (s.wR) out.push([s.wR, use & USE.melee ? 0 : 2]);
  if (s.wL) out.push([s.wL, use & USE.ranged ? 1 : 3]);
  if (s.trophy && use & USE.trophy) out.push([s.trophy, 4]);
  return out;
}

function drawWeapons(dst: Img, f: BodyFrame, s: FigureSets, x: number, y: number, behind: 0 | 1, use?: number): void {
  if (!f.grip) return;
  for (const [ws, m] of weaponDraws(f, s, use)) {
    const g = f.grip.slice(m * 5, m * 5 + 5);
    if (g[4] !== behind) continue;
    const wf = ws.frames[`${g[2]}/${g[3]}`];
    if (wf) blitFrame(dst, ws, wf, x + g[0], y + g[1]);
  }
}

/** Split body: lower frame + upper frame (each by its own name), anchored at (x, y). */
export function composeSplit(dst: Img, x: number, y: number, s: FigureSets, lowerName: string, upperName: string, use?: number): void {
  const L = s.lower?.frames[lowerName], U = s.upper?.frames[upperName];
  if (!L || !U || !s.lower || !s.upper) return;
  const lw = L.waist ?? [0, 0], uw = U.waist ?? [0, 0];
  const ux = x + lw[0] - uw[0], uy = y + lw[1] - uw[1];
  drawWeapons(dst, U, s, ux, uy, 1, use);
  if (U.back) blitFrame(dst, s.upper, U.back, ux, uy);
  blitFrame(dst, s.lower, L, x, y);
  blitFrame(dst, s.upper, U, ux, uy);
  drawWeapons(dst, U, s, ux, uy, 0, use);
}

/** Whole-body frame. */
export function composeFull(dst: Img, x: number, y: number, s: FigureSets, name: string, use?: number): void {
  const F = s.full?.frames[name];
  if (!F || !s.full) return;
  drawWeapons(dst, F, s, x, y, 1, use);
  blitFrame(dst, s.full, F, x, y);
  drawWeapons(dst, F, s, x, y, 0, use);
}
