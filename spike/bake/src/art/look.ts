/**
 * Body look: which part model, maker and rarity sits in every visible slot. Pure data, importable by core and tests.
 * lookKey() is stable (fixed field order, no JSON key-order dependence) and split per half so that a weapon swap
 * only invalidates the upper half.
 */
export type Rarity = 'normal' | 'reinforced' | 'rare' | 'legendary' | 'signature' | 'set' | 'ancient';
export type FrameId = 'shade' | 'breaker' | 'visor' | 'ember' | 'weaver' | 'bastion';
export type Species = 'android' | 'cyborg';
export type BodySlot = 'head' | 'torso' | 'arms' | 'legs' | 'back';

export interface PartRef { model: string; maker: string; rarity: Rarity; }

export interface BodyLook {
  frame: FrameId;
  species: Species;
  paint?: string;
  parts: Record<BodySlot, PartRef>;
  melee: PartRef | null;
  ranged: PartRef | null;
}

const ref = (r: PartRef | null): string => (r ? `${r.model}:${r.maker}:${r.rarity}` : '-');

/** Art version: bump when part builders or poses change, so persisted caches are invalidated. */
export const ART_VERSION = 1;

/** Key of the lower half (pelvis and legs come from the legs part). */
export function lowerKey(l: BodyLook): string {
  return `L${ART_VERSION}|${l.frame}|${l.species}|${l.paint ?? ''}|${ref(l.parts.legs)}`;
}

/** Key of the upper half (everything above the waist plus weapons). */
export function upperKey(l: BodyLook): string {
  const p = l.parts;
  return `U${ART_VERSION}|${l.frame}|${l.species}|${l.paint ?? ''}|${ref(p.torso)}|${ref(p.head)}|${ref(p.arms)}|${ref(p.back)}|${ref(l.melee)}|${ref(l.ranged)}`;
}

/** Stable key of the whole look (short hash of both half keys). */
export function lookKey(l: BodyLook): string {
  return hash(lowerKey(l)) + hash(upperKey(l));
}

/** FNV-1a 32 bit, hex. */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
