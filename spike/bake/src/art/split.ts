/**
 * Split body bake. Both halves share the ground anchor (root xy at z = 0).
 * Lower: one image (pelvis + legs) and the point `waist`.
 * Upper: a FRONT image and an optional BACK image. Back pixels are upper-half voxels that lie behind the body axis
 * (view depth < -BACK_DEPTH) and below the waist, i.e. where legs or pelvis must cover them (a weapon hanging behind
 * the legs). Draw order in the game: back, lower, front.
 * Points (anchor-relative pixels): lower `waist`; upper `waist`, `muzzle`, `tip`, `hand`, `handL`, `head`.
 * Runtime composition: upperAnchor = lowerAnchor + lower.waist - upper.waist (glues the torso to the pelvis bob).
 */
import { Img, type Pose, type V3 } from './voxel';
import { renderStackTrimmed, outlineTrim } from './raster';
import { poseInto, projectRel, type FigRig, type Posed } from './figure';
import { lowerRig, upperRig, SHADE } from './skeleton';
import { LOWER_ANIMS, expand, upperAnims } from './anims';
import type { BodyLook } from './look';
import { weaponClassOf } from './parts/registry';

export const INK = 0x05060c;
export const DIRS = 16;
const AO = 0.3;
/** voxels further behind the body axis than this (px) and below the waist go to the back layer */
const BACK_DEPTH = 1.5;

export interface Layer { img: Img; anchorX: number; anchorY: number; }
export interface HalfFrame extends Layer {
  points: Record<string, [number, number]>;
  /** upper only: pixels that must be drawn below the lower half */
  back?: Layer;
}

const LOWER_POINTS: Record<string, string> = { waist: 'pelvis.waist' };
const UPPER_POINTS: Record<string, string> = { waist: 'hips.waist', muzzle: 'ranged.muzzle', tip: 'melee.tip', hand: 'armR.hand', handL: 'armL.hand', head: 'head.center' };

function exportPoints(rig: FigRig, posed: Posed, names: Record<string, string>, angle: number): Record<string, [number, number]> {
  const out: Record<string, [number, number]> = {};
  for (const [k, src] of Object.entries(names)) {
    const p = posed.points[src] as V3 | undefined;
    if (p) out[k] = projectRel(rig.size, angle, p);
  }
  return out;
}

export const angleOf = (dir: number, dirs = DIRS): number => (dir / dirs) * Math.PI * 2;

/** Render one direction of an already posed lower half. */
export function renderLower(rig: FigRig, posed: Posed, dir: number, dirs = DIRS): HalfFrame {
  const ang = angleOf(dir, dirs);
  const r = renderStackTrimmed(posed.vox, ang, { outline: INK, ao: AO, cols: posed.cols });
  return { img: r.img, anchorX: r.ax, anchorY: r.ay, points: exportPoints(rig, posed, LOWER_POINTS, ang) };
}

/** Render one direction of an already posed upper half, separated into front and back layers. */
export function renderUpper(rig: FigRig, posed: Posed, dir: number, dirs = DIRS): HalfFrame {
  const ang = angleOf(dir, dirs);
  const r = renderStackTrimmed(posed.vox, ang, { ao: AO, cols: posed.cols, wantDepth: true }, 2);
  const W = rig.size[0], D = rig.size[1];
  const s = Math.sin(ang), c = Math.cos(ang);
  const waistZ = SHADE.rootZ + SHADE.waist;
  const depth = r.depth!, column = r.column!;
  let back: Img | null = null;
  for (let i = 0; i < depth.length; i++) {
    const z = depth[i];
    if (z < 0 || z >= waistZ) continue;
    const mc = column[i];
    const mx = mc % W, my = (mc - mx) / W;
    const ry = (mx + 0.5 - W / 2) * s + (my + 0.5 - D / 2) * c;
    if (ry >= -BACK_DEPTH) continue;
    if (!back) back = new Img(r.img.w, r.img.h);
    back.px[i] = r.img.px[i];
    r.img.px[i] = 0;
  }
  const points = exportPoints(rig, posed, UPPER_POINTS, ang);
  const front = finish(r.img, r.ax, r.ay);
  return { ...front, points, back: back ? finish(back, r.ax, r.ay) : undefined };
}

function finish(img: Img, ax: number, ay: number): Layer {
  const t = outlineTrim(img, INK);
  return { img: t.img, anchorX: ax - t.ox, anchorY: ay - t.oy };
}

// ------------------------------------------------------------------ convenience API (one frame, one direction)
const lowerFrames = (anim: string): Pose[] => {
  const def = LOWER_ANIMS[anim];
  if (!def) throw new Error(`unknown lower anim ${anim}`);
  return expand(def);
};
export function upperDef(look: BodyLook, anim: string) {
  const set = upperAnims(look.melee ? weaponClassOf(look.melee.model) : null);
  const def = set[anim];
  if (!def) throw new Error(`unknown upper anim ${anim}`);
  return def;
}

export function bakeLower(look: BodyLook, anim: string, frame: number, dir: number): HalfFrame {
  const rig = lowerRig(look);
  return renderLower(rig, poseInto(rig, lowerFrames(anim)[frame]), dir);
}

export function bakeUpper(look: BodyLook, anim: string, frame: number, dir: number): HalfFrame {
  const def = upperDef(look, anim);
  const rig = upperRig(look, def);
  return renderUpper(rig, poseInto(rig, expand(def)[frame]), dir);
}

/**
 * Compose lower + upper exactly as the game renderer would (back, lower, front), into a canvas Img at (x, y) =
 * ground anchor of the lower half. Pixel positions are rounded like a renderer with roundPixels.
 */
export function compose(dst: Img, x: number, y: number, lower: HalfFrame, upper: HalfFrame): void {
  const lw = lower.points.waist, uw = upper.points.waist;
  const ux = x + (lw && uw ? lw[0] - uw[0] : 0), uy = y + (lw && uw ? lw[1] - uw[1] : 0);
  if (upper.back) blit(dst, upper.back, ux, uy);
  blit(dst, lower, x, y);
  blit(dst, upper, ux, uy);
}

export function blit(dst: Img, l: Layer, x: number, y: number): void {
  const ox = Math.round(x - l.anchorX), oy = Math.round(y - l.anchorY);
  for (let yy = 0; yy < l.img.h; yy++) for (let xx = 0; xx < l.img.w; xx++) {
    const c = l.img.px[yy * l.img.w + xx];
    if (c >>> 24) dst.set(ox + xx, oy + yy, c);
  }
}
