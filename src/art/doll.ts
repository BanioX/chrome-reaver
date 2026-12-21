/**
 * Hangar doll (design 3.7): the current look rendered at a free angle (32 steps) as one image, weapons included
 * (the stance weapon in hand, the other one holstered). Cached per (look, stance, angle step); `clearDoll()` on equip.
 * The caller renders at most one new angle per frame (each call costs about one body image). Teil 1.2: baked at
 * DOLL_RES (Fassung D2 at k = 4, thick ink, soft light), so the doll stays sharp at its size in the hangar; `res`
 * says how many image pixels make one world pixel.
 */
import { Img } from './voxel';
import { renderBody } from './bake';
import { kLen, withRes, ART_RES } from './hires';
import { DOLL_RES } from './nullres';
import { poseInto, type FigPart } from './figure';
import { fullRig } from './rig';
import { LOWER, MELEE_SETS, RANGED_SETS, expand } from './anims';
import { lookKey, meleeClass, rangedClass, type BodyLook } from './look';
import { weaponPieceOf } from './parts/registry';

export const DOLL_STEPS = 32;
export interface DollImage { img: Img; ax: number; ay: number; res: number; }

const cache = new Map<string, DollImage>();
const MAX = DOLL_STEPS * 2;

export function clearDoll(): void { cache.clear(); }

export function dollImage(look: BodyLook, step: number, stance: 'melee' | 'ranged' = 'melee'): DollImage {
  const s = ((step % DOLL_STEPS) + DOLL_STEPS) % DOLL_STEPS;
  const key = `${lookKey(look)}|${stance}|${s}`;
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
  const out = withRes(DOLL_RES, () => render(look, s, stance));
  cache.set(key, out);
  while (cache.size > MAX) cache.delete(cache.keys().next().value as string);
  return out;
}

function render(look: BodyLook, s: number, stance: 'melee' | 'ranged'): DollImage {
  const rig = fullRig(look);
  const inHand = { mR: stance === 'melee' || look.melee?.mount === 'forearm', mL: stance === 'ranged' || look.ranged?.mount === 'forearm' };
  const show: Record<string, typeof look.melee> = {
    mR: inHand.mR ? look.melee : null, sM: inHand.mR ? null : look.melee,
    mL: inHand.mL ? look.ranged : null, sR: inHand.mL ? null : look.ranged,
  };
  const parts: FigPart[] = rig.parts.map((p) => {
    const w = show[p.name];
    if (!w) return p;
    const wp = weaponPieceOf(w);
    return { ...p, vox: wp.vox, pivot: wp.sockets.grip ?? wp.pivot, sockets: { ...p.sockets, ...wp.sockets }, draw: true, layer: wp.layer };
  });
  const up = stance === 'melee' ? MELEE_SETS[meleeClass(look.melee)].idle : RANGED_SETS[rangedClass(look.ranged)].idle;
  const lp = expand(LOWER.idle)[0], upp = expand(up)[0];
  const size = rig.size.map((v, i) => (i < 2 ? v + kLen(32) : v + kLen(16))) as [number, number, number];
  const posed = poseInto({ parts, size, root: [size[0] / 2, size[1] / 2, rig.root[2]] }, { j: { ...lp.j, ...upp.j }, lift: lp.lift, lean: lp.lean });
  const r = renderBody(posed.vox, (s / DOLL_STEPS) * Math.PI * 2, posed.cols, 0.3);
  return { img: r.img, ax: r.ax, ay: r.ay, res: ART_RES.k };
}
