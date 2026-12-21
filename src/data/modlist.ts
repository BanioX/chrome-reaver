/** Registry of every ModDef (unit effects, signature passives, frame passives, mastery); build-time lookups only. */
import type { ModDef } from '../core/types';
import { UNIT_FX } from './units';
import { SIG_MODS } from './sigmods';
import { FRAME_MODS } from './frames';
import { MASTERY_MODS } from './mastery';

export const ALL_MODS: readonly ModDef[] = [...UNIT_FX, ...SIG_MODS, ...FRAME_MODS, ...MASTERY_MODS];
const BY_ID = new Map<string, ModDef>(ALL_MODS.map((m) => [m.id, m]));
export const findMod = (id: string): ModDef | undefined => BY_ID.get(id);
