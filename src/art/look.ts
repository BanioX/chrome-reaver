/**
 * Body look of the player (and later of humanoid enemies): which part model, maker and rarity sits in every visible
 * slot. Pure data; the type lives in src/core/types/kit.ts and is re-exported here.
 *
 * Keys (stable strings, fixed field order):
 *  - lowerKey: pelvis and legs (legs part),
 *  - upperKey: torso, head, arms, back plus the forearm-hidden flags (a forearm-mounted weapon replaces that forearm),
 *  - weaponKey: one rigid weapon image set per (model, maker, rarity).
 * A weapon swap changes no body key unless it changes a forearm-hidden flag; a head swap changes only upperKey.
 */
import type { BodyLook, LookPart, LookWeapon } from '../core/types/kit';

export type { BodyLook, LookPart, LookWeapon };
export type BodySlot = keyof BodyLook['parts'];
export const BODY_SLOTS: readonly BodySlot[] = ['head', 'torso', 'arms', 'legs', 'back'];

/** Art version: bump when part builders, poses or the bake format change (persisted caches are keyed by it). */
export const ART_VERSION = 3;

const ref = (r: LookPart | null): string => (r ? `${r.model}:${r.maker}:${r.rarity}` : '-');

/** A forearm-mounted weapon replaces the forearm of its hand (Zielbild R1: any weapon in either hand). */
export function forearmHidden(l: BodyLook): { L: boolean; R: boolean } {
  return { L: l.handL?.mount === 'forearm', R: l.handR?.mount === 'forearm' };
}

/** The look with the two hands swapped: posed and then mirrored at bake time it shows the original look (Teil 2.2). */
export function swapHands(l: BodyLook): BodyLook {
  return { ...l, handR: l.handL, handL: l.handR };
}

/** Pose classes of guns (everything else, and the empty hand, is held or swung like a melee weapon). */
const GUN_CLASSES = new Set(['gun1h', 'gun2h', 'armgun', 'shoulder']);
export const isGun = (w: LookWeapon | null): boolean => !!w && GUN_CLASSES.has(w.poseClass);

export function lowerKey(l: BodyLook): string {
  return `L${ART_VERSION}|${l.frame}|${l.species}|${l.paint ?? ''}|${l.pattern ?? ''}|${ref(l.parts.legs)}`;
}

export function upperKey(l: BodyLook): string {
  const p = l.parts, f = forearmHidden(l);
  return `U${ART_VERSION}|${l.frame}|${l.species}|${l.paint ?? ''}|${l.pattern ?? ''}|${ref(p.torso)}|${ref(p.head)}|${ref(p.arms)}|${ref(p.back)}|${f.L ? 1 : 0}${f.R ? 1 : 0}`;
}

/** Key of the whole-body (FULL) set: both halves. */
export function fullKey(l: BodyLook): string {
  return `F|${lowerKey(l)}|${upperKey(l)}`;
}

export function weaponKey(w: LookPart): string {
  return `W${ART_VERSION}|${ref(w)}`;
}

/** Short stable hash of the whole look including weapons (FNV-1a based). */
export function lookKey(l: BodyLook): string {
  return hash(fullKey(l) + '|' + ref(l.handR) + '|' + ref(l.handL));
}

/** FNV-1a 32 bit, 8 hex digits. */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Melee and ranged pose classes that have their own animation sets; others map onto the closest one. Teil 2.2: the
 * hammer is held in one hand and swings with the one-hand set (its weight is in its moves: slower steps, more
 * posture); the empty hand punches with the fist set (the arm's own round fist shows).
 */
export const MELEE_CLASSES = ['1h', 'fist'] as const;
export const RANGED_CLASSES = ['gun1h', 'armgun'] as const;
export type MeleeClass = (typeof MELEE_CLASSES)[number];
export type RangedClass = (typeof RANGED_CLASSES)[number];

export function meleeClass(w: LookWeapon | null): MeleeClass {
  if (!w) return 'fist';
  return w.poseClass === 'fist' ? 'fist' : '1h';
}
export function rangedClass(w: LookWeapon | null): RangedClass {
  const c = w?.poseClass;
  return c === 'armgun' || c === 'shoulder' ? 'armgun' : 'gun1h';
}
