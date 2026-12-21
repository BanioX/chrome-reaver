/**
 * Skeleton of the frame "shade" (slim, fast android) and the rigs of the split body (design 3.3):
 *  - lower: pelvis (root) + legs, from the legs part,
 *  - upper: a virtual hip (not drawn, canonical height) + torso, back, head, arms,
 *  - full: the whole body in one grid (pelvis root, torso on the pelvis waist).
 * Weapons are NOT drawn into the body (design 3.4): every rig carries invisible mount parts whose world transform
 * becomes the per-frame grip transforms (right hand, left hand, two holsters at the back socket, trophy hand).
 * The upper half never depends on the legs part: at runtime it is glued by its `waist` point onto the lower
 * half's `waist` point.
 */
import { Vox, type V3 } from './voxel';
import type { FigPart, FigRig } from './figure';
import { forearmHidden, type BodyLook } from './look';
import { bodyPiece } from './parts/registry';
import { kLen } from './hires';
import type { BodyPiece, Piece, Side } from './parts/types';

/** Canonical hip height of the frame (root z) and waist height above it (upper half). */
export const SHADE = { rootZ: 13, waist: 2.5 };

/** Mount parts, in export order: right hand (melee), left hand (ranged), melee holster, ranged holster, trophy. */
export const MOUNTS = ['mR', 'mL', 'sM', 'sR', 'tL'] as const;
export type MountId = (typeof MOUNTS)[number];
/** Rest rotation of the two holsters on the back socket [yaw, pitch, roll] (pointing back and diagonally up/down). */
export const STOW_M: V3 = [215, -40, 0];
export const STOW_R: V3 = [150, 50, 0];
/** Canonical weapon reach per mount (voxels), used for the behind flag only (independent of the weapon model). */
const MOUNT_LEN: Record<MountId, number> = { mR: 16, mL: 10, sM: 14, sR: 10, tL: 8 };

const DOT = new Vox(1, 1, 1);
function mount(name: MountId, parent: string, socket: string, rest: V3 | undefined, joint: string): FigPart {
  return { name, vox: DOT, pivot: [0, 0, 0], parent, socket, rest, joint, draw: false, sockets: { grip: [0, 0, 0], mid: [kLen(MOUNT_LEN[name]) / 2, 0, 0] } };
}

function grid(radius: number, height: number, rootZ: number): { size: V3; root: V3 } {
  // quantised so that looks with similar reach share one grid size (and its cached rotation maps)
  const W = Math.ceil((2 * Math.ceil(radius) + 2) / 16) * 16;
  return { size: [W, W, Math.ceil(height / 8) * 8], root: [W / 2, W / 2, rootZ] };
}

const part = (name: string, p: Piece, parent?: string, socket?: string): FigPart =>
  ({ name, vox: p.vox, pivot: p.pivot, parent, socket, sockets: p.sockets, layer: p.layer });

interface Body { pel: Piece; legL: Piece; legR: Piece; torso: Piece; head: Piece; armL: Piece; armR: Piece; back: Piece; }

export function bodyOf(look: BodyLook, hostile = false, off = false): Body {
  const p = look.parts, f = forearmHidden(look);
  const b = (ref: BodyLook['parts'][keyof BodyLook['parts']], name: BodyPiece, side: Side = 'R') => bodyPiece(look.frame, ref, name, side, hostile, off);
  return {
    pel: b(p.legs, 'pelvis'), legL: b(p.legs, 'leg', 'L'), legR: b(p.legs, 'leg', 'R'),
    torso: b(p.torso, 'torso'), head: b(p.head, 'head'), back: b(p.back, 'back'),
    armL: b(p.arms, f.L ? 'armUpper' : 'arm', 'L'), armR: b(p.arms, f.R ? 'armUpper' : 'arm', 'R'),
  };
}

function lowerParts(b: Body): FigPart[] {
  return [part('pelvis', b.pel), part('legL', b.legL, 'pelvis', 'hipL'), part('legR', b.legR, 'pelvis', 'hipR')];
}

function upperParts(look: BodyLook, b: Body, parent: string, socket: string): FigPart[] {
  const f = forearmHidden(look);
  return [
    part('torso', b.torso, parent, socket),
    part('back', b.back, 'torso', 'back'),
    part('head', b.head, 'torso', 'neck'),
    part('armL', b.armL, 'torso', 'shoulderL'),
    part('armR', b.armR, 'torso', 'shoulderR'),
    f.R ? mount('mR', 'armR', 'elbow', [0, 90, 0], '_fix') : mount('mR', 'armR', 'hand', undefined, 'melee'),
    f.L ? mount('mL', 'armL', 'elbow', [0, 90, 0], '_fix') : mount('mL', 'armL', 'hand', [0, 90, 0], 'ranged'),
    mount('sM', 'torso', 'back', STOW_M, '_fix'),
    mount('sR', 'torso', 'back', STOW_R, '_fix'),
    mount('tL', 'armL', 'hand', [0, 90, 0], 'trophy'),
  ];
}

function rootZOf(b: Body): number {
  // feet on the ground: root z = leg pivot height - (hip socket z - pelvis pivot z)
  return b.legL.pivot[2] - (b.pel.sockets.hipL[2] - b.pel.pivot[2]);
}

export function lowerRig(look: BodyLook): FigRig {
  const b = bodyOf(look);
  const rootZ = rootZOf(b);
  const reach = Math.max(b.legL.vox.h, b.legL.vox.w) + Math.max(b.pel.vox.w, b.pel.vox.d) / 2 + 2;
  return { parts: lowerParts(b), ...grid(reach, rootZ + b.pel.vox.h + 4, rootZ) };
}

function upperReach(b: Body): { reach: number; top: number } {
  const shoulder = Math.max(Math.abs(b.torso.sockets.shoulderR[1] - b.torso.pivot[1]), Math.abs(b.torso.sockets.shoulderL[1] - b.torso.pivot[1]));
  const armLen = Math.max(b.armL.vox.h, b.armR.vox.h);
  return { reach: shoulder + armLen + 4, top: b.torso.vox.h - b.torso.pivot[2] + armLen + 2 };
}

export function upperRig(look: BodyLook): FigRig {
  const b = bodyOf(look);
  const hips: FigPart = { name: 'hips', vox: DOT, pivot: [0, 0, 0], sockets: { waist: [0, 0, kLen(SHADE.waist)] }, draw: false, joint: 'pelvis' };
  const { reach, top } = upperReach(b);
  return { parts: [hips, ...upperParts(look, b, 'hips', 'waist')], ...grid(reach, kLen(SHADE.rootZ + SHADE.waist) + top, kLen(SHADE.rootZ)) };
}

/** Options of the full rig for KILN units (cast): team colour, lights out, hidden parts, extra pieces. */
export interface FullRigOpts { hostile?: boolean; off?: boolean; hide?: readonly string[]; extra?: readonly FigPart[]; }

export function fullRig(look: BodyLook, o: FullRigOpts = {}): FigRig {
  const b = bodyOf(look, o.hostile, o.off);
  const rootZ = rootZOf(b);
  const { reach, top } = upperReach(b);
  // lying (death) needs the whole body length as radius
  const len = rootZ + b.torso.vox.h + b.head.vox.h + 4;
  let parts = [...lowerParts(b), ...upperParts(look, b, 'pelvis', 'waist'), ...(o.extra ?? [])];
  // hidden parts stay in the kinematics (their children and mounts still resolve) but are not drawn
  if (o.hide?.length) parts = parts.map((q) => (o.hide!.includes(q.name) ? { ...q, draw: false } : q));
  return { parts, ...grid(Math.max(reach, len), rootZ + kLen(SHADE.waist) + top + 4, rootZ) };
}
