/** Registry of every item base (weapons, body parts, cores). Lookups are build time only (never in the step). */
import type { BaseDef } from '../core/types';
import { MELEE_BASES, RANGED_BASES } from './weapons';
import { PART_BASES } from './parts';
import { CORE_BASES } from './cores';

export const BASES: readonly BaseDef[] = [...MELEE_BASES, ...RANGED_BASES, ...PART_BASES, ...CORE_BASES];
const BY_ID = new Map<string, BaseDef>(BASES.map((b) => [b.id, b]));
/** Base by id or undefined */
export const findBase = (id: string): BaseDef | undefined => BY_ID.get(id);
/** Base by id; throws on unknown ids */
export function baseDef(id: string): BaseDef {
  const b = BY_ID.get(id);
  if (!b) throw new Error('unknown base: ' + id);
  return b;
}
