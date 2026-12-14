/**
 * Skeleton of the frame "shade" (slim android) and the two rigs of the split body:
 *  - lower: pelvis (root) + legs, the real pelvis of the legs part,
 *  - upper: a virtual hip (not drawn, canonical height) + torso, head, arms, back module, weapons.
 * The upper half never depends on the legs part: at runtime it is aligned by its `hips.waist` point onto the
 * lower half's `pelvis.waist` point. So a legs swap rebakes only the lower half and a weapon swap only the upper.
 */
import { Vox, type V3 } from './voxel';
import type { FigPart, FigRig } from './figure';
import type { BodyLook } from './look';
import { piece, weaponClassOf } from './parts/registry';
import type { PartStyle } from './parts/types';

/** Canonical hip height of the frame (root z) and waist height above it, used by the upper half. */
export const SHADE = { rootZ: 13, waist: 2.5 };

const style = (r: { maker: string; rarity: BodyLook['parts']['legs']['rarity'] }): PartStyle => ({ maker: r.maker, rarity: r.rarity });

function grid(radius: number, height: number, rootZ: number): { size: V3; root: V3 } {
  // quantised so that looks with similar reach share one grid size (and its cached rotation maps)
  const W = Math.ceil((2 * Math.ceil(radius) + 2) / 16) * 16;
  return { size: [W, W, Math.ceil(height / 8) * 8], root: [W / 2, W / 2, rootZ] };
}

export function lowerRig(look: BodyLook): FigRig {
  const legs = look.parts.legs;
  const pel = piece(legs.model, 'pelvis', style(legs));
  const legL = piece(legs.model, 'leg', style(legs), 'L');
  const legR = piece(legs.model, 'leg', style(legs), 'R');
  // feet on the ground: root z = leg pivot height - (hip socket z - pelvis pivot z)
  const hz = pel.sockets.hipL[2] - pel.pivot[2];
  const rootZ = legL.pivot[2] - hz;
  const reach = Math.max(legL.vox.h, legL.vox.w) + Math.max(pel.vox.w, pel.vox.d) / 2 + 2;
  const g = grid(reach, rootZ + pel.vox.h + 4, rootZ);
  const parts: FigPart[] = [
    { name: 'pelvis', vox: pel.vox, pivot: pel.pivot, sockets: pel.sockets },
    { name: 'legL', vox: legL.vox, pivot: legL.pivot, parent: 'pelvis', socket: 'hipL' },
    { name: 'legR', vox: legR.vox, pivot: legR.pivot, parent: 'pelvis', socket: 'hipR' },
  ];
  return { parts, ...g };
}

export interface UpperOpts {
  /** weapons not held in this animation are stowed on the back */
  stow?: readonly ('ranged' | 'melee')[];
  /** extra props for this animation, e.g. the torn-off trophy of the finisher */
  extras?: readonly string[];
}

/** Trophy: a generic torn-off limb chunk held in the finisher (stand-in for the enemy's part model). */
let trophyVox: Vox | null = null;
function trophy(): Vox {
  if (trophyVox) return trophyVox;
  const v = new Vox(4, 4, 7);
  v.box(0, 0, 2, 3, 3, 6, (x, y, z) => (0x01000000 | ((x + y + z) % 3 ? 0x6b7078 : 0x8a9098)));
  v.box(1, 1, 0, 2, 2, 1, 0x01000000 | 0x30333a);
  v.set(1, 2, 0, 0x03000000 | 0x8ff7ff).set(2, 1, 1, 0x03000000 | 0xffe08a); // sparking wires
  trophyVox = v;
  return v;
}

export function upperRig(look: BodyLook, o: UpperOpts = {}): FigRig {
  const p = look.parts;
  const torso = piece(p.torso.model, 'torso', style(p.torso));
  const head = piece(p.head.model, 'head', style(p.head));
  const armL = piece(p.arms.model, 'arm', style(p.arms), 'L');
  const armR = piece(p.arms.model, 'arm', style(p.arms), 'R');
  const back = piece(p.back.model, 'back', style(p.back));
  const hips: FigPart = { name: 'hips', vox: new Vox(1, 1, 1), pivot: [0, 0, 0], sockets: { waist: [0, 0, SHADE.waist] }, draw: false, joint: 'pelvis' };
  const parts: FigPart[] = [
    hips,
    { name: 'torso', vox: torso.vox, pivot: torso.pivot, parent: 'hips', socket: 'waist', sockets: torso.sockets },
    { name: 'back', vox: back.vox, pivot: back.pivot, parent: 'torso', socket: 'back' },
    { name: 'head', vox: head.vox, pivot: head.pivot, parent: 'torso', socket: 'neck', sockets: head.sockets },
    { name: 'armL', vox: armL.vox, pivot: armL.pivot, parent: 'torso', socket: 'shoulderL', sockets: armL.sockets },
    { name: 'armR', vox: armR.vox, pivot: armR.pivot, parent: 'torso', socket: 'shoulderR', sockets: armR.sockets },
  ];
  let weaponReach = 0;
  if (look.melee) {
    const w = piece(look.melee.model, 'weapon', style(look.melee));
    weaponReach = Math.max(weaponReach, w.vox.w);
    if (o.stow?.includes('melee')) parts.push({ name: 'melee', vox: w.vox, pivot: w.pivot, parent: 'torso', socket: 'back', rest: [0, -70, 90], joint: '_stow', sockets: w.sockets });
    else parts.push({ name: 'melee', vox: w.vox, pivot: w.pivot, parent: 'armR', socket: 'hand', sockets: w.sockets });
  }
  if (look.ranged) {
    const w = piece(look.ranged.model, 'weapon', style(look.ranged));
    weaponReach = Math.max(weaponReach, w.vox.w);
    const forearm = weaponClassOf(look.ranged.model) === 'scatter'; // part of the arm, never stowed
    if (!forearm && o.stow?.includes('ranged')) parts.push({ name: 'ranged', vox: w.vox, pivot: w.pivot, parent: 'torso', socket: 'back', rest: [90, 60, 0], joint: '_stow', sockets: w.sockets });
    else parts.push({ name: 'ranged', vox: w.vox, pivot: w.pivot, parent: 'armL', socket: 'hand', rest: [0, 90, 0], sockets: w.sockets });
  }
  if (o.extras?.includes('trophy')) parts.push({ name: 'trophy', vox: trophy(), pivot: [2, 2, 6], parent: 'armL', socket: 'hand', joint: '_none' });
  // later parts win voxel overlaps: weapons and arms over torso, as in the base rig order
  const shoulder = Math.max(Math.abs(torso.sockets.shoulderR[1] - torso.pivot[1]), Math.abs(torso.sockets.shoulderL[1] - torso.pivot[1]));
  const armLen = Math.max(armL.vox.h, armR.vox.h);
  const reach = shoulder + armLen + weaponReach + 3;
  const top = SHADE.rootZ + SHADE.waist + (torso.vox.h - torso.pivot[2]) + armLen + weaponReach + 2;
  return { parts, ...grid(reach, top, SHADE.rootZ) };
}
