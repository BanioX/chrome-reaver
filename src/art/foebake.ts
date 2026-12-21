/**
 * Runtime baker of the humanoid KILN units (E-083): the same technique as Null (src/art/bake.ts) - the same part
 * registry, rig and render path at NULL_RES (Fassung D2, res 2) and DIRS directions - for every combination of
 * kind, variant and torn parts. Every worn part is a real part in the image: tearing it removes exactly that part
 * (bit 1 << k of Enemy.partMask = part k of the kind's tear order), never another one (the prefix masks of the cast
 * atlas showed the weapon arm gone when the head was torn first, E-080).
 *
 * Sets of one unit (each its own pages, cached in IndexedDB like Null's sets):
 *  - `live` of a part mask: idle, move, windup, attack, hurt, stagger (frames `<anim>/<frame>/<dir>`),
 *  - `end`  of a part mask: death and the wreck (lights out, `wreck/0/<dir>`),
 *  - the worn weapon in team colours at the grip steps the set's frames use (`w/<yaw>/<pitch>`, anchored at the grip,
 *    as Null's weapon images), so a set draws its unit completely.
 * Body frames carry `grip` (5 mounts, as Null's), `use` and points `pt` (top, hit, blink, tear<k> per part).
 * Pure: no DOM, no Phaser; runs in the Worker, in Node (tests) and sliced on the main thread.
 */
import type { Img } from './voxel';
import { poseInto, projectRel } from './figure';
import { gripsOf, renderBody, weaponRig, poseWeapon, weaponShot, WEAPON_YAWS, angleOf, frameName, type BakedSet, type BodyFrame, type FrameRec } from './bake';
import { withRes, ART_RES } from './hires';
import { NULL_RES } from './nullres';
import { ART_VERSION } from './look';
import { weaponPieceOf } from './parts/registry';
import { weapon as lw } from './looks';
import { HUMANOIDS, tornOf, variantRigTorn, variantLook, type HumanoidKind } from './cast/enemies';
import { enemyPoses } from './cast/enemy-anims';
import { ShelfPacker } from './pack';
import { FOE_BAKE } from '../data/figures';

export const FOE_DIRS: number = FOE_BAKE.dirs;
/** Bump when the foe sets change (persisted caches are keyed by it together with the art signature). */
export const FOE_VERSION = 1;
const AO = 0.3;

export type FoePart = 'live' | 'end';
/** One set of one unit: kind, variant, torn parts (Enemy.partMask bits) */
export interface FoeReq { kind: string; variant: number; bits: number; part: FoePart }

export const FOE_LIVE = ['idle', 'move', 'windup', 'attack', 'hurt', 'stagger'] as const;
export const FOE_END = ['death'] as const;

export const isFoeKind = (kind: string): boolean => kind in HUMANOIDS;
/** every part bit a kind can lose */
export const fullBits = (kind: string): number => (1 << (HUMANOIDS[kind]?.tear.length ?? 0)) - 1;

const keyMemo: Record<string, Record<number, Record<number, string>>> = {};
/** Cache key of a set (persisted with the art signature); the strings are built once (drawn every frame). */
export function foeSetKey(r: FoeReq): string {
  const b = r.bits & fullBits(r.kind), slot = b * 2 + (r.part === 'end' ? 1 : 0);
  const vv = ((keyMemo[r.kind] ??= {})[r.variant] ??= {});
  return (vv[slot] ??= `E${ART_VERSION}.${FOE_VERSION}|${r.kind}|${r.variant}|${b}|${r.part}|${FOE_DIRS}`);
}

const r1 = (v: number): number => Math.round(v * 10) / 10;

/** Bake one set progressively at NULL_RES (yields after every image, like bakeSteps). */
export function* bakeFoeSteps(req: FoeReq): Generator<void, BakedSet> {
  const it = bakeFoeAt(req);
  for (;;) {
    const r = withRes(NULL_RES, () => it.next());
    if (r.done) return r.value;
    yield;
  }
}

/** Bake a whole set at once (Worker, Node). */
export function bakeFoe(req: FoeReq): BakedSet {
  const g = bakeFoeSteps(req);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}

function* bakeFoeAt(req: FoeReq): Generator<void, BakedSet> {
  const kind: HumanoidKind | undefined = HUMANOIDS[req.kind];
  const v = kind?.variants[req.variant] ?? kind?.variants[0];
  // low pages (FOE_BAKE.pageH): each goes to the GPU in its own frame, a small upload instead of one big one
  const packer = new ShelfPacker(FOE_BAKE.pageW, FOE_BAKE.pageH);
  const frames: Record<string, BodyFrame> = {};
  const anims: Record<string, number> = {};
  const put = (img: Img, ax: number, ay: number): FrameRec => {
    const s = packer.add(img);
    return { p: s.page, x: s.x, y: s.y, w: img.w, h: img.h, ax: r1(ax), ay: r1(ay) };
  };
  const done = (): BakedSet => {
    const pg = packer.finish();
    return {
      key: foeSetKey(req), set: 'full', kind: 'full', dirs: FOE_DIRS, anims, frames,
      pages: pg.map((p) => ({ w: p.w, h: p.h })), pixels: pg.map((p) => p.data), res: ART_RES.k,
    };
  };
  if (!kind || !v) return done();
  const torn = tornOf(kind, req.bits);
  const poses = enemyPoses(v.cls);
  const list: readonly string[] = req.part === 'live' ? FOE_LIVE : FOE_END;
  const { rig, use } = variantRigTorn(kind, v, torn);
  // weapon steps in use: the hand that holds it (MOUNTS index 0 right / 1 left)
  const look = variantLook(kind, v), wref = look.handR ?? look.handL, mount = look.handR ? 0 : 1;
  const steps = new Set<string>();
  for (const a of list) {
    const ps = poses[a as keyof typeof poses];
    anims[a] = ps.length;
    for (let fi = 0; fi < ps.length; fi++) {
      const posed = poseInto(rig, ps[fi]);
      for (let d = 0; d < FOE_DIRS; d++) {
        const ang = angleOf(d, FOE_DIRS);
        const r = renderBody(posed.vox, ang, posed.cols, AO);
        const at = (name: string): [number, number] | undefined => {
          const p = posed.points[name];
          if (!p) return undefined;
          const q = projectRel(rig.size, ang, p);
          return [r1(q[0]), r1(q[1])];
        };
        const pt: Record<string, [number, number]> = { top: at('head.center') ?? at('torso.neck') ?? [0, -kLenSafe(26)], hit: at('torso.back') ?? [0, -kLenSafe(14)] };
        kind.tear.forEach((t, k) => { if (!(req.bits & (1 << k))) { const q = at(t.at); if (q) pt['tear' + k] = q; } });
        if (!torn.some((t) => t.id === 'charge')) { const b = at('charge.lamp'); if (b) pt.blink = b; }
        const grip = gripsOf(rig, posed, ang);
        frames[frameName(a, fi, d)] = { ...put(r.img, r.ax, r.ay), grip, use, pt };
        if (use) steps.add(`${grip[mount * 5 + 2]}/${grip[mount * 5 + 3]}`);
        yield;
      }
    }
  }
  if (req.part === 'end') {
    // wreck: the last death pose, lights out
    const wr = variantRigTorn(kind, v, torn, true).rig;
    const posed = poseInto(wr, poses.death[poses.death.length - 1]);
    anims.wreck = 1;
    for (let d = 0; d < FOE_DIRS; d++) {
      const r = renderBody(posed.vox, angleOf(d, FOE_DIRS), posed.cols, AO);
      frames[frameName('wreck', 0, d)] = put(r.img, r.ax, r.ay);
      yield;
    }
  }
  if (wref && steps.size) {
    const wp = weaponPieceOf(lw(wref.model, v.maker), true);
    const wr = weaponRig(wp);
    const tipName = wp.sockets.muzzle ? 'w.muzzle' : 'w.tip';
    const byPitch = new Map<number, number[]>();
    for (const st of [...steps].sort()) { const [y, p] = st.split('/').map(Number); if (!byPitch.has(p)) byPitch.set(p, []); byPitch.get(p)!.push(y); }
    let n = 0;
    for (const [pi, yaws] of byPitch) {
      const posed = poseWeapon(wr, pi);
      for (const yi of yaws) {
        const w = weaponShot(wr, posed, yi % WEAPON_YAWS, tipName);
        frames[`w/${yi}/${pi}`] = { ...put(w.img, w.ax, w.ay), tip: w.tip };
        n++;
        yield;
      }
    }
    anims.weapon = n;
  }
  return done();
}
const kLenSafe = (v: number): number => v * ART_RES.k;

