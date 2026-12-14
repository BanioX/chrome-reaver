/**
 * Kit for world tests: the real starter kit (buildKit(kitCtxOf(fresh())): frame shade, blade with whirl_cut +
 * storm_thrust, pulse with burst_volley + stasis_mine, reactor_mk1, no body parts) with overrides for tests that
 * need odd kits (extra stats, other abilities, hand-made effect tables, no gun ...). Ability numbers come from the
 * data rows in src/data/abilities.ts.
 */
import type { Kit, Stats } from '../../../src/core/types';
import { starterKit } from '../../../src/core/starter';

export type KitOverrides = Partial<Omit<Kit, 'stats'>> & { stats?: Partial<Stats> };

export function testKit(o: KitOverrides = {}): Kit {
  const k = starterKit();
  const { stats: so, ...rest } = o;
  return { ...k, stats: { ...k.stats, ...so } as Stats, ...rest };
}
