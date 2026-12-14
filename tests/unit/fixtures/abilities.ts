/**
 * Compiled abilities from the real AbilityDef rows (src/data/abilities.ts) for executor tests, compiled with
 * chain B's compileAbility at a fixed reference hit (no tag mods unless given).
 */
import { compileAbility } from '../../../src/core/kit';
import { ABILITY_IDS, findAbility } from '../../../src/data/abilities';
import type { CompiledAbility, CompiledTagMod } from '../../../src/core/types';

export const REF = { dmg: 10, posture: 10 };
export function ab(id: string, slot = 0, tagMods: CompiledTagMod[] = []): CompiledAbility {
  const def = findAbility(id);
  if (!def) throw new Error('unknown ability ' + id);
  return compileAbility(def, slot, slot + 1, REF, tagMods);
}
export const ALL_IDS: readonly string[] = ABILITY_IDS;
