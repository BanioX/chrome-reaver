/**
 * Signature passives (ModDef kind 'sig'), referenced by BaseDef.sig.mod. Texts from describeMod.
 */
import type { ModDef } from '../core/types';

export const SIG_MODS: readonly ModDef[] = [
  // shredder_fist (boss mahlwerk): kills during a whirl drop double scrap
  { id: 'sig_shredder_fist', kind: 'sig', slot: 'melee', tags: ['whirl'], tagMods: [{ tag: 'whirl', flags: ['doubleScrap'] }] },
];
