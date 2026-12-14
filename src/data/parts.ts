/**
 * Body part bases (head, torso, arms, legs, back) per maker: `<maker>_<slot>`. Stats from PART_STATS in
 * balance.ts (ferrox heavy armor and structure, nivex shield and speed). The maker of such an item is always
 * its base family. Texts: `w.<id>` and `w.<id>.desc`.
 */
import type { BaseDef, Stats } from '../core/types';
import { PART_STATS } from './balance';

export const BODY_SLOTS = ['head', 'torso', 'arms', 'legs', 'back'] as const;
export type BodySlot = (typeof BODY_SLOTS)[number];

function parts(maker: keyof typeof PART_STATS): BaseDef[] {
  return BODY_SLOTS.map((slot) => ({
    id: `${maker}_${slot}`, slot, family: maker, model: `${maker}_${slot}`,
    stats: { ...(PART_STATS[maker][slot] as Partial<Stats>) },
  }));
}

export const PART_BASES: readonly BaseDef[] = [...parts('ferrox'), ...parts('nivex')];
