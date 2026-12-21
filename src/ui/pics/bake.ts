/**
 * Pictures of the workbench (Teil 3.2): the doll and one large picture per unit, rendered from the same voxel recipes
 * the figure wears, at twice the doll's old resolution (PIC_K image px per world px), so they stay sharp at the size
 * of the workbench. Pure (no DOM); runs in pics.worker.ts, or on the main thread when there is no worker.
 * Only uses src/art, never changes it: the finer resolution is a setting of this thread (withRes).
 */
import { Vox, type Img, type V3 } from '../../art/voxel';
import { dollImage, type DollImage } from '../../art/doll';
import { renderBody } from '../../art/bake';
import { poseInto, type FigPart, type FigRig } from '../../art/figure';
import { withRes } from '../../art/hires';
import { DOLL_RES } from '../../art/nullres';
import { piece } from '../../art/parts/registry';
import { paint } from '../../art/parts/style';
import { LAYER, type PartStyle, type Piece } from '../../art/parts/types';
import type { BodyLook } from '../../art/look';

/** image px per world px of the workbench pictures */
export const PIC_K = 8;
const RES = { ...DOLL_RES, k: PIC_K, stack: { soft: 16, ink: 6, crease: 20, edge: 6 }, tag: 'n8' };

/** The body as equipped, at angle step `step` (DOLL_STEPS) */
export const dollPic = (look: BodyLook, step: number): DollImage => withRes(RES, () => dollImage(look, step));

/** kinds of unit pictures: weapon models, body slots, the reactor and the bare fist */
export const PIC_KINDS = ['blade', 'hammer', 'pulse', 'scatter', 'shredder_fist', 'head', 'torso', 'arms', 'legs', 'back', 'core', 'fist'] as const;
const K = PIC_K;

/** the reactor is not visible on the body, so it has its own model (cage, coolant column, two flanges) */
function reactor(s: PartStyle): Piece {
  const { pal, C, G } = paint(s);
  const S = 11 * K, m = S / 2, v = new Vox(S, S, 13 * K);
  const band = (z0: number, z1: number, r: number, c: number): void => { v.cyl(m, m, r * K, Math.round(z0 * K), Math.round(z1 * K) - 1, c); };
  band(0, 1.6, 5.2, C(pal.baseD)); band(1.6, 2.6, 4.4, C(pal.base));
  band(2.6, 10.4, 2.5, G(pal.eye));
  for (const z of [4.4, 6.3, 8.2]) band(z, z + 0.7, 2.9, C(pal.dark));
  band(10.4, 11.4, 4.4, C(pal.base)); band(11.4, 13, 5.2, C(pal.baseD));
  band(12.4, 13, 2.6, C(pal.dark));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    v.cyl(m + Math.cos(a) * 4.1 * K, m + Math.sin(a) * 4.1 * K, 0.85 * K, Math.round(1.6 * K), Math.round(11.4 * K), C(pal.baseL));
  }
  return { vox: v, pivot: [m, m, 0], sockets: {}, layer: LAYER.prop };
}
const part = (name: string, p: Piece, parent?: string, socket?: string): FigPart =>
  ({ name, vox: p.vox, pivot: p.pivot, parent, socket, joint: name === 'root' ? 'root' : '_fix', sockets: p.sockets, layer: p.layer });

function partsOf(kind: string, s: PartStyle): FigPart[] {
  switch (kind) {
    case 'core': return [part('root', reactor(s))];
    case 'legs': return [part('root', piece('shade_legs', 'pelvis', s)), part('l', piece('shade_legs', 'leg', s, 'L'), 'root', 'hipL'), part('r', piece('shade_legs', 'leg', s, 'R'), 'root', 'hipR')];
    case 'arms': case 'fist': return [part('root', piece('shade_arms', 'arm', s, 'R'))];
    case 'head': case 'torso': case 'back': return [part('root', piece(`shade_${kind}`, kind, s))];
    default: return [part('root', piece(kind, 'weapon', s))];
  }
}
/** weapons lie in profile, everything else stands and turns its face to the viewer */
const PROFILE = { rot: [0, 0, 90] as V3, ang: -0.75 };
const POSE: Record<string, { rot: V3; ang: number }> = {
  blade: PROFILE, hammer: PROFILE, pulse: PROFILE, scatter: PROFILE, shredder_fist: PROFILE,
  back: { rot: [0, 0, 0], ang: Math.PI + 0.55 },
};

/** Picture of one unit (kind = weapon model, body slot, 'core' or 'fist'), cropped to its content */
export function unitPic(kind: string, maker: string, signature = false): Img {
  return withRes(RES, () => {
    const parts = partsOf(kind, { maker, rarity: signature ? 'signature' : 'normal' });
    let r = 0;
    for (const q of parts) r = Math.max(r, Math.hypot(q.vox.w, q.vox.d, q.vox.h));
    const S = Math.ceil((r * (parts.length > 1 ? 2.2 : 1.7)) / 8) * 8 + 16;
    const rig: FigRig = { parts, size: [S, S, S], root: [S / 2, S / 2, S / 2] };
    const p = POSE[kind] ?? { rot: [0, 0, 0] as V3, ang: 0.55 };
    const posed = poseInto(rig, { j: { root: p.rot } });
    return renderBody(posed.vox, p.ang, posed.cols, 0.25).img.trim(1).img;
  });
}
