/**
 * Runtime baker (design 3.5): pure functions from a BodyLook to baked frame sets. No DOM, no Phaser: runs in Node
 * (tests, build), in the module Worker and on the main thread (sliced fallback).
 *
 * A look is baked as independent SETS, each with its own pages (at most 1024 x 1024) and frame table:
 *  - `lower`            pelvis + legs: idle, run. Frame data: `waist`.
 *  - `melee:<class>`    upper body stance set per melee pose class (1h, fist): the right hand strikes.
 *  - `ranged:<class>`   upper body stance set per ranged pose class (gun1h, armgun): the left hand aims.
 *  - `melee:<class>@L`, `ranged:<class>@R`  the same sets for the other hand (Teil 2.2): the look with swapped hands
 *                       is posed and then mirrored at the body's middle plane before rasterising (never a flipped
 *                       image: the light keeps its direction).
 *  - `ranged:dual`      two guns: both arms aim together.
 *  - `full`             whole body: dash, hurt, death, launch, air1, air2, slam, finisher, cast.
 *  - `wpn:R`, `wpn:L`, `wpn:trophy`  rigid weapon images (yaw x pitch) of the right / left hand, anchored at the grip.
 * Upper and full frames export the grip transforms of the five mounts (MOUNTS order: right hand, left hand, melee
 * holster, ranged holster, trophy hand), each as [x, y, yaw index, pitch index, behind], plus default `use` bits.
 * Mirrored sets export them in the same order (right hand first), read from the mirrored pose.
 * Upper frames also export `waist` and may have a `back` layer (pixels below the waist behind the body axis).
 * Draw order of one figure: weapons with behind = 1, upper back, lower, upper front (or the full image), weapons
 * with behind = 0. Upper anchor = lower anchor + lower.waist - upper.waist.
 */
import { Img, type Pose, type V3 } from './voxel';
import { renderStackTrimmed, outlineTrim, inkTrim } from './raster';
import { ART_RES, kLen, withRes } from './hires';
import { NULL_RES } from './nullres';
import { mirrorPosed, poseInto, projectRel, type FigRig, type Posed } from './figure';
import { fullRig, lowerRig, upperRig, MOUNTS, SHADE } from './rig';
import { DUAL_SET, FULL, LOWER, MELEE_SETS, RANGED_SETS, USE, expand, type AnimDef } from './anims';
import { fullKey, isGun, lowerKey, meleeClass, rangedClass, swapHands, upperKey, weaponKey, type BodyLook, type LookPart } from './look';
import { weaponPieceOf, piece } from './parts/registry';
import { ShelfPacker } from './pack';

export const INK = 0x05060c;
export const DIRS = 16;
const AO = 0.3;
/** weapon images: yaw steps and pitch buckets (elevation in degrees, positive = up) */
export const WEAPON_YAWS = 32;
export const WEAPON_PITCHES = [-75, -45, -20, 0, 20, 45, 75] as const;
/** voxels further behind the body axis than this (px) and below the waist go to the upper back layer */
const BACK_DEPTH = 1.5;

/** Upper stance sets: `melee:1h` holds idle and run (the look switches as soon as these are baked), `melee:1h+` the rest. */
type MeleeSet = 'melee:1h' | 'melee:fist';
type RangedSet = 'ranged:gun1h' | 'ranged:armgun';
export type StanceSet = MeleeSet | `${MeleeSet}@L` | RangedSet | `${RangedSet}@R` | 'ranged:dual';
export type SetId = 'lower' | StanceSet | `${StanceSet}+` | 'full' | 'wpn:R' | 'wpn:L' | 'wpn:trophy';
/** Hand index: 0 right, 1 left */
export type Hand = 0 | 1;
/** Animations of the stance core set (Teil 1.2, Spar-Hebel: stand and run first). */
export const CORE_ANIMS: readonly string[] = ['idle', 'run'];
export type SetKind = 'lower' | 'upper' | 'full' | 'weapon';

/** Image rectangle on a page and the anchor inside it (ground point for bodies, grip point for weapons). */
export interface FrameRec { p: number; x: number; y: number; w: number; h: number; ax: number; ay: number; }
export interface BodyFrame extends FrameRec {
  /** upper: layer drawn below the lower half */
  back?: FrameRec;
  /** lower and upper: waist point relative to the anchor */
  waist?: [number, number];
  /** upper and full: 5 mounts x [x, y, yaw index, pitch index, behind 0/1], points relative to the anchor */
  grip?: number[];
  /** upper and full: USE bits (weapons in hand by default, trophy) */
  use?: number;
  /** weapons: tip or muzzle relative to the grip anchor */
  tip?: [number, number];
  /** KILN units (src/art/foebake.ts): named points relative to the anchor (top, hit, blink, tear<k>) */
  pt?: Record<string, [number, number]>;
}
export interface SetMeta {
  key: string;
  set: SetId;
  kind: SetKind;
  /** directions (bodies) or yaw steps (weapons) */
  dirs: number;
  /** frames per animation (weapons: pitch buckets under 'pitch') */
  anims: Record<string, number>;
  /** `<anim>/<frame>/<dir>`; weapons `<yaw>/<pitch>` */
  frames: Record<string, BodyFrame>;
  pages: { w: number; h: number }[];
  /** image pixels per screen pixel (Null in Fassung D2: 2); missing = 1 */
  res?: number;
}
export interface BakedSet extends SetMeta {
  /** RGBA bytes per page (w * h * 4), transferable */
  pixels: Uint8ClampedArray[];
}

export const frameName = (anim: string, frame: number, dir: number): string => `${anim}/${frame}/${dir}`;
export const angleOf = (dir: number, dirs = DIRS): number => (dir / dirs) * Math.PI * 2;

/**
 * Stance set of a hand (Teil 2.2): the set in which that hand acts. Two guns share `ranged:dual`; a melee weapon or
 * the empty hand (fist) strikes with the melee set of its class, mirrored for the left hand; a gun aims with the
 * ranged set of its class, mirrored for the right hand.
 */
export function stanceOf(look: BodyLook, hand: Hand): StanceSet {
  const w = hand ? look.handL : look.handR;
  if (isGun(look.handR) && isGun(look.handL)) return 'ranged:dual';
  if (isGun(w)) return (hand ? `ranged:${rangedClass(w)}` : `ranged:${rangedClass(w)}@R`) as StanceSet;
  return (hand ? `melee:${meleeClass(w)}@L` : `melee:${meleeClass(w)}`) as StanceSet;
}

/**
 * Default sets of a look in progressive order: lower, weapons, active stance core, other stance core (the look can
 * switch here), active stance actions, other stance actions, trophy, full.
 */
export function setsFor(look: BodyLook, active: Hand = 0): SetId[] {
  const a = stanceOf(look, active), b = stanceOf(look, active ? 0 : 1);
  const out: SetId[] = ['lower'];
  if (look.handR) out.push('wpn:R');
  if (look.handL) out.push('wpn:L');
  out.push(a);
  if (b !== a) out.push(b);
  out.push(`${a}+`);
  if (b !== a) out.push(`${b}+`);
  out.push('wpn:trophy', 'full');
  return out;
}

const TROPHY: LookPart = { model: 'trophy', maker: 'ferrox', rarity: 'normal' };
function weaponRef(look: BodyLook, set: SetId): LookPart | null {
  return set === 'wpn:R' ? look.handR : set === 'wpn:L' ? look.handL : set === 'wpn:trophy' ? TROPHY : null;
}

/** Mirrored stance set (the other hand acts): posed with swapped hands, mirrored before rasterising. */
export const mirroredSet = (set: SetId): boolean => set.includes('@');

/** Cache key of a set (body sets ignore weapons; weapon sets ignore the body). */
export function setKey(look: BodyLook, set: SetId): string {
  if (set === 'lower') return lowerKey(look);
  if (set === 'full') return fullKey(look);
  if (set.startsWith('wpn:')) { const w = weaponRef(look, set); return w ? weaponKey(w) : `W-|${set}`; }
  return `${upperKey(look)}#${set}`;
}

export function kindOf(set: SetId): SetKind {
  return set === 'lower' ? 'lower' : set === 'full' ? 'full' : set.startsWith('wpn:') ? 'weapon' : 'upper';
}

export function animsOf(set: SetId): Record<string, AnimDef> {
  if (set === 'lower') return LOWER;
  if (set === 'full') return FULL;
  const act = set.endsWith('+'), id = (act ? set.slice(0, -1) : set).replace(/@[LR]$/, '');
  const all = id === 'ranged:dual' ? DUAL_SET : id.startsWith('melee:') ? MELEE_SETS[id.slice(6) as keyof typeof MELEE_SETS] : id.startsWith('ranged:') ? RANGED_SETS[id.slice(7) as keyof typeof RANGED_SETS] : null;
  if (!all) return {};
  return Object.fromEntries(Object.entries(all).filter(([n]) => CORE_ANIMS.includes(n) !== act));
}

// ------------------------------------------------------------------------------------------- body frames
interface Layer { img: Img; ax: number; ay: number; }

function finish(img: Img, ax: number, ay: number): Layer {
  const t = outlineTrim(img, INK);
  return { img: t.img, ax: ax - t.ox, ay: ay - t.oy };
}

function nearestPitch(elevDeg: number): number {
  let best = 0;
  for (let i = 1; i < WEAPON_PITCHES.length; i++) if (Math.abs(WEAPON_PITCHES[i] - elevDeg) < Math.abs(WEAPON_PITCHES[best] - elevDeg)) best = i;
  return best;
}

/**
 * Grip transforms of all mounts: [x, y, yaw index, pitch index, behind] x 5. `mirrored`: the pose was mirrored, so
 * the right-hand mount now sits at the left hand (and the holsters swap sides): the pairs are exported swapped,
 * right hand first as always.
 */
export function gripsOf(rig: FigRig, posed: Posed, angle: number, mirrored = false): number[] {
  const out: number[] = [];
  const W = rig.size[0], D = rig.size[1];
  const s = Math.sin(angle), c = Math.cos(angle);
  const depth = (p: V3) => (p[0] - W / 2) * s + (p[1] - D / 2) * c;
  const torso = posed.frames.torso?.T ?? rig.root;
  for (const m of MOUNTS) {
    const f = posed.frames[m];
    const [x, y] = projectRel(rig.size, angle, f.T);
    const R = f.R;
    const yaw = angle + Math.atan2(R[3], R[0]);
    const elev = (Math.asin(Math.max(-1, Math.min(1, R[6]))) * 180) / Math.PI;
    const yi = ((Math.round((yaw / (Math.PI * 2)) * WEAPON_YAWS) % WEAPON_YAWS) + WEAPON_YAWS) % WEAPON_YAWS;
    const mid = posed.points[m + '.mid'];
    const behind = depth(mid) - depth(torso) < -kLen(BACK_DEPTH) ? 1 : 0;
    out.push(round1(x), round1(y), yi, nearestPitch(elev), behind);
  }
  if (mirrored) { swap5(out, 0, 1); swap5(out, 2, 3); }
  return out;
}
function swap5(a: number[], i: number, j: number): void {
  for (let k = 0; k < 5; k++) { const t = a[i * 5 + k]; a[i * 5 + k] = a[j * 5 + k]; a[j * 5 + k] = t; }
}
const round1 = (v: number): number => Math.round(v * 10) / 10;

/** Bildprobe active: soft light or thick ink (ART_RES.stack); otherwise every path below is the original one. */
const probe = (): boolean => !!(ART_RES.stack.soft || (ART_RES.stack.ink ?? 1) > 1 || ART_RES.stack.crease);

/** Bildprobe: one image with the probe options (soft light, thick ink, creases); `cut` = no ink below this z. */
export function probeRender(vox: Posed['vox'], angle: number, cols: Posed['cols'], ao: number, cut = -1): Layer {
  const o = ART_RES.stack, t = o.ink ?? 1;
  const r = renderStackTrimmed(vox, angle, { ao, cols, soft: o.soft, wantDepth: true }, 1);
  const k = inkTrim(r.img, INK, t, r.depth, r.column, vox.w, cut, o.crease ?? 0, o.edge ?? 0);
  return { img: k.img, ax: r.ax - k.ox, ay: r.ay - k.oy };
}

/** One whole-figure image with the ink outline (cast units); the probe path when the Bildprobe is active. */
export function renderBody(vox: Posed['vox'], angle: number, cols: Posed['cols'], ao: number): Layer {
  if (probe()) return probeRender(vox, angle, cols, ao);
  const r = renderStackTrimmed(vox, angle, { outline: INK, ao, cols });
  return { img: r.img, ax: r.ax, ay: r.ay };
}

function renderSimple(posed: Posed, angle: number): Layer {
  if (probe()) return probeRender(posed.vox, angle, posed.cols, AO);
  const r = renderStackTrimmed(posed.vox, angle, { outline: INK, ao: AO, cols: posed.cols });
  return { img: r.img, ax: r.ax, ay: r.ay };
}

/** Upper half: FRONT and optional BACK layer (behind the body axis and below the waist). */
function renderUpper(rig: FigRig, posed: Posed, angle: number): { front: Layer; back?: Layer } {
  const pr = probe();
  const r = renderStackTrimmed(posed.vox, angle, { ao: AO, cols: posed.cols, wantDepth: true, soft: pr ? ART_RES.stack.soft : undefined }, 2);
  const W = rig.size[0], D = rig.size[1];
  const s = Math.sin(angle), c = Math.cos(angle);
  const waistZ = kLen(SHADE.rootZ + SHADE.waist);
  const depth = r.depth!, column = r.column!;
  let back: Img | null = null;
  for (let i = 0; i < depth.length; i++) {
    const z = depth[i];
    if (z < 0 || z >= waistZ) continue;
    const mc = column[i];
    const mx = mc % W, my = (mc - mx) / W;
    if ((mx + 0.5 - W / 2) * s + (my + 0.5 - D / 2) * c >= -kLen(BACK_DEPTH)) continue;
    if (!back) back = new Img(r.img.w, r.img.h);
    back.px[i] = r.img.px[i];
    r.img.px[i] = 0;
  }
  if (pr) {
    // Bildprobe: thick ink per layer, the hip seam (just above the waist) emits no ink
    const ink = (img: Img): Layer => {
      const k = inkTrim(img, INK, ART_RES.stack.ink ?? 1, depth, column, W, waistZ + kLen(1), ART_RES.stack.crease ?? 0, ART_RES.stack.edge ?? 0);
      return { img: k.img, ax: r.ax - k.ox, ay: r.ay - k.oy };
    };
    return { front: ink(r.img), back: back ? ink(back) : undefined };
  }
  return { front: finish(r.img, r.ax, r.ay), back: back ? finish(back, r.ax, r.ay) : undefined };
}

const pt = (rig: FigRig, posed: Posed, name: string, angle: number): [number, number] => {
  const p = projectRel(rig.size, angle, posed.points[name]);
  return [round1(p[0]), round1(p[1])];
};

// ------------------------------------------------------------------------------------------- weapon frames
/** Pose a weapon piece at pitch `elev` (degrees, up positive) in a grid centred on its grip. */
export function weaponRig(model: Piece): FigRig {
  const v = model.vox, g = model.sockets.grip ?? model.pivot;
  let r = 0;
  for (const [x, y, z] of [[0, 0, 0], [v.w, 0, 0], [0, v.d, 0], [0, 0, v.h], [v.w, v.d, v.h], [v.w, v.d, 0], [v.w, 0, v.h], [0, v.d, v.h]]) r = Math.max(r, Math.hypot(x - g[0], y - g[1], z - g[2]));
  const S = 2 * Math.ceil(r) + 4;
  return { parts: [{ name: 'w', vox: v, pivot: g, sockets: model.sockets, layer: model.layer }], size: [S, S, S], root: [S / 2, S / 2, S / 2] };
}
type Piece = ReturnType<typeof weaponPieceOf>;

/** Pose a weapon at pitch bucket `pi` (the posed grid is valid until the next poseInto of the same size). */
export function poseWeapon(rig: FigRig, pi: number): Posed {
  return poseInto(rig, { j: { w: [0, -WEAPON_PITCHES[pi], 0] } });
}
/** One weapon image at yaw step `yi` of a posed weapon: anchor = grip, tip relative to the grip. */
export function weaponShot(rig: FigRig, posed: Posed, yi: number, tipName = posed.points['w.muzzle'] ? 'w.muzzle' : 'w.tip'): { img: Img; ax: number; ay: number; tip: [number, number] } {
  const ang = angleOf(yi, WEAPON_YAWS);
  const r = probe() ? probeRender(posed.vox, ang, posed.cols, 0.15) : renderStackTrimmed(posed.vox, ang, { outline: INK, ao: 0.15, cols: posed.cols });
  const [gx, gy] = projectRel(rig.size, ang, rig.root);
  const [tx, ty] = projectRel(rig.size, ang, posed.points[tipName] ?? rig.root);
  return { img: r.img, ax: r.ax + gx, ay: r.ay + gy, tip: [round1(tx - gx), round1(ty - gy)] };
}

// ------------------------------------------------------------------------------------------- bake
const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Bake one set progressively: yields after every rendered image (slice it on the main thread), returns the set.
 * Pure: the same look and set always give the same bytes. Null is baked at NULL_RES (Fassung D2); every step sets
 * the resolution and restores it before yielding, so other art code between the steps keeps k = 1.
 */
export function* bakeSteps(look: BodyLook, set: SetId, dirs = DIRS): Generator<void, BakedSet> {
  const it = bakeAt(look, set, dirs);
  for (;;) {
    const r = withRes(NULL_RES, () => it.next());
    if (r.done) return r.value;
    yield;
  }
}

function* bakeAt(look: BodyLook, set: SetId, dirs: number): Generator<void, BakedSet> {
  const kind = kindOf(set);
  const packer = new ShelfPacker();
  const frames: Record<string, BodyFrame> = {};
  const anims: Record<string, number> = {};
  const put = (img: Img, ax: number, ay: number): FrameRec => {
    const s = packer.add(img);
    return { p: s.page, x: s.x, y: s.y, w: img.w, h: img.h, ax: round1(ax), ay: round1(ay) };
  };
  if (kind === 'weapon') {
    const ref = weaponRef(look, set);
    if (ref) {
      const wp = set === 'wpn:trophy' ? piece('trophy', 'weapon', { maker: 'ferrox', rarity: 'normal' }) : weaponPieceOf(ref as LookPart & { poseClass?: string });
      const rig = weaponRig(wp);
      const tipName = wp.sockets.muzzle ? 'w.muzzle' : 'w.tip';
      anims.pitch = WEAPON_PITCHES.length;
      for (let pi = 0; pi < WEAPON_PITCHES.length; pi++) {
        const posed = poseWeapon(rig, pi);
        for (let yi = 0; yi < WEAPON_YAWS; yi++) {
          const w = weaponShot(rig, posed, yi, tipName);
          frames[`${yi}/${pi}`] = { ...put(w.img, w.ax, w.ay), tip: w.tip };
          yield;
        }
      }
    }
    return { key: setKey(look, set), set, kind, dirs: WEAPON_YAWS, anims, frames, ...pagesOf(packer), res: ART_RES.k };
  }
  const defs = animsOf(set);
  const mir = mirroredSet(set), pl = mir ? swapHands(look) : look;
  const rig = kind === 'lower' ? lowerRig(pl) : kind === 'upper' ? upperRig(pl) : fullRig(pl);
  const baseUse = useBits(look, set);
  for (const [anim, def] of Object.entries(defs)) {
    const poses: Pose[] = expand(def);
    anims[anim] = poses.length;
    for (let fi = 0; fi < poses.length; fi++) {
      const posed = mir ? mirrorPosed(rig, poseInto(rig, poses[fi])) : poseInto(rig, poses[fi]);
      const use = baseUse | (def.trophyFrom !== undefined && fi >= keyFrame(def, def.trophyFrom) ? USE.trophy : 0);
      for (let d = 0; d < dirs; d++) {
        const ang = angleOf(d, dirs);
        const name = frameName(anim, fi, d);
        if (kind === 'lower') {
          const l = renderSimple(posed, ang);
          frames[name] = { ...put(l.img, l.ax, l.ay), waist: pt(rig, posed, 'pelvis.waist', ang) };
        } else if (kind === 'upper') {
          const u = renderUpper(rig, posed, ang);
          const f: BodyFrame = { ...put(u.front.img, u.front.ax, u.front.ay), waist: pt(rig, posed, 'hips.waist', ang), grip: gripsOf(rig, posed, ang, mir), use };
          if (u.back) f.back = put(u.back.img, u.back.ax, u.back.ay);
          frames[name] = f;
        } else {
          const l = renderSimple(posed, ang);
          frames[name] = { ...put(l.img, l.ax, l.ay), grip: gripsOf(rig, posed, ang), use };
        }
        yield;
      }
    }
  }
  return { key: setKey(look, set), set, kind, dirs, anims, frames, ...pagesOf(packer), res: ART_RES.k };
}
const subOf = (def: AnimDef, i: number): number => (!def.sub ? 1 : typeof def.sub === 'number' ? def.sub : def.sub[i] ?? 1);
/** frame index of key k after expand() */
function keyFrame(def: AnimDef, k: number): number {
  let n = 0;
  for (let i = 0; i < k; i++) n += subOf(def, i);
  return n;
}

function pagesOf(packer: ShelfPacker): { pages: { w: number; h: number }[]; pixels: Uint8ClampedArray[] } {
  const pg = packer.finish();
  return { pages: pg.map((p) => ({ w: p.w, h: p.h })), pixels: pg.map((p) => p.data) };
}

/**
 * Default use bits of a body set (Teil 2.2): both hands hold their weapon (bit `melee` = right hand, `ranged` = left
 * hand); the trophy bit is added per frame during the finisher.
 */
function useBits(look: BodyLook, _set: SetId): number {
  return (look.handR ? USE.melee : 0) | (look.handL ? USE.ranged : 0);
}

/** Bake a whole set at once (Node, Worker). */
export function bakeSet(look: BodyLook, set: SetId, dirs = DIRS): BakedSet {
  const g = bakeSteps(look, set, dirs);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}

/** Bake every default set of a look; returns the sets and the time per set (ms). */
export function bakeLook(look: BodyLook, sets: SetId[] = setsFor(look)): { sets: BakedSet[]; ms: Record<string, number> } {
  const out: BakedSet[] = [], ms: Record<string, number> = {};
  for (const s of sets) { const t = now(); out.push(bakeSet(look, s)); ms[s] = now() - t; }
  return { sets: out, ms };
}

