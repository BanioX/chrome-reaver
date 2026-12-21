/**
 * Zones (design 1.5): item level base, enemies, what enemies wear (drop source of the worn-gear rule), makers, bosses.
 * Numbers (hardness base, wear weights) live in balance.ts. Phase 2 has one zone: Schrotthalde (scrap yard).
 */
import type { ZoneDef } from '../core/types';
import { ZONE_HARD_BASE, ZONE_WEAR } from './balance';

export const ZONES: readonly ZoneDef[] = [
  {
    id: 'scrapyard', hardBase: ZONE_HARD_BASE.scrapyard,
    enemies: ['slasher', 'gunner', 'ram_drone', 'shield_guard', 'kamikaze', 'repair_drone'],
    wear: ZONE_WEAR.scrapyard, makers: ['ferrox', 'nivex'], bosses: ['mahlwerk'], theme: 'scrapyard',
  },
];
export const DEFAULT_ZONE = 'scrapyard';
const BY_ID = new Map(ZONES.map((z) => [z.id, z]));
export const findZone = (id: string): ZoneDef | undefined => BY_ID.get(id);
/** Zone by id; unknown ids fall back to the first zone (old saves, tests) */
export const zoneDef = (id: string): ZoneDef => BY_ID.get(id) ?? ZONES[0];
