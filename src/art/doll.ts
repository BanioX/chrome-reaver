/**
 * Hangar doll (design 3.7): the current look rendered at a free angle (32 steps) as one image, weapons included
 * (Teil 2.2: each hand holds its weapon, the empty hand shows its fist; the pose is the stand of the right hand). Cached per (look, stance, angle step); `clearDoll()` on equip.
 * The caller renders at most one new angle per frame (each call costs about one body image). Teil 1.2: baked at
 * DOLL_RES (Fassung D2 at k = 4, thick ink, soft light), so the doll stays sharp at its size in the hangar; `res`
 * says how many image pixels make one world pixel.
 */
import { Img } from './voxel';
import { renderBody } from './bake';
import { kLen, withRes, ART_RES } from './hires';
import { DOLL_RES } from './nullres';
import { mirrorPosed, poseInto, type FigPart } from './figure';
import { fullRig } from './rig';
import { LOWER, expand } from './anims';
import { animsOf, stanceOf, mirroredSet } from './bake';
import { lookKey, swapHands, type BodyLook } from './look';
import { weaponPieceOf } from './parts/registry';

export const DOLL_STEPS = 32;
export interface DollImage { img: Img; ax: number; ay: number; res: number; }

const cache = new Map<string, DollImage>();
const MAX = DOLL_STEPS * 2;

export function clearDoll(): void { cache.clear(); }

export function dollImage(look: BodyLook, step: number, stance: 0 | 1 = 0): DollImage {
  const s = ((step % DOLL_STEPS) + DOLL_STEPS) % DOLL_STEPS;
  const key = `${lookKey(look)}|${stance}|${s}`;
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
  const out = withRes(DOLL_RES, () => render(look, s, stance));
  cache.set(key, out);
  while (cache.size > MAX) cache.delete(cache.keys().next().value as string);
  return out;
}

function render(look: BodyLook, s: number, stance: 0 | 1): DollImage {
  // the stand of the acting hand; a mirrored set (the left hand acts) poses the swapped look and mirrors the angle
  const set = stanceOf(look, stance), mir = mirroredSet(set), pl = mir ? swapHands(look) : look;
  const rig = fullRig(pl);
  const show: Record<string, typeof look.handR> = { mR: pl.handR, mL: pl.handL };
  const parts: FigPart[] = rig.parts.map((p) => {
    const w = show[p.name];
    if (!w) return p;
    const wp = weaponPieceOf(w);
    return { ...p, vox: wp.vox, pivot: wp.sockets.grip ?? wp.pivot, sockets: { ...p.sockets, ...wp.sockets }, draw: true, layer: wp.layer };
  });
  const up = animsOf(set).idle;
  const lp = expand(LOWER.idle)[0], upp = expand(up)[0];
  const size = rig.size.map((v, i) => (i < 2 ? v + kLen(32) : v + kLen(16))) as [number, number, number];
  const frig = { parts, size, root: [size[0] / 2, size[1] / 2, rig.root[2]] as [number, number, number] };
  const p0 = poseInto(frig, { j: { ...lp.j, ...upp.j }, lift: lp.lift, lean: lp.lean });
  const posed = mir ? mirrorPosed(frig, p0) : p0;
  const r = renderBody(posed.vox, (s / DOLL_STEPS) * Math.PI * 2, posed.cols, 0.3);
  return { img: r.img, ax: r.ax, ay: r.ay, res: ART_RES.k };
}
