/** Registry of every ModDef (legends, signature passives, frame passives); build-time lookups only. */
import type { ModDef } from '../core/types';
import { LEGENDS } from './legends';
import { SIG_MODS } from './sigmods';
import { FRAME_MODS } from './frames';

export const ALL_MODS: readonly ModDef[] = [...LEGENDS, ...SIG_MODS, ...FRAME_MODS];
const BY_ID = new Map<string, ModDef>(ALL_MODS.map((m) => [m.id, m]));
export const findMod = (id: string): ModDef | undefined => BY_ID.get(id);
