/**
 * Drop tables (design 4.4) as data: one row per drop source. src/core/loot.ts reads them; the wiki and the codex
 * can invert them ("where does a legendary come from"). All numbers come from balance.ts.
 */
import type { DropSource, Rarity } from '../core/types';
import type { TtkClass } from './balance';
import { DROP, MIN_RARITY, RARITY_WEIGHTS } from './balance';

export type DropKind = DropSource['kind'];
export interface DropTableDef {
  kind: DropKind;
  /** rarity weights of the rolled items */
  weights: Partial<Record<Rarity, number>>;
  /** every item at least this rarity */
  minRarity: Rarity;
  /** items per event (enemy kills: chance per ITEM_CHANCE) */
  items: number;
  /** the item is what the enemy wore (base and maker exactly) */
  worn: boolean;
  /** currency class of the event (DROP.credits / DROP.scrap), null = none */
  currency: TtkClass | null;
}

export const DROP_TABLES: Record<DropKind, DropTableDef> = {
  enemy: { kind: 'enemy', weights: RARITY_WEIGHTS.enemy, minRarity: 'normal', items: 1, worn: true, currency: 'normal' },
  tear: { kind: 'tear', weights: RARITY_WEIGHTS.tear, minRarity: MIN_RARITY.tear, items: 1, worn: true, currency: null },
  eliteDeath: { kind: 'eliteDeath', weights: RARITY_WEIGHTS.elite, minRarity: MIN_RARITY.eliteDeath, items: 1, worn: true, currency: 'elite' },
  cache: { kind: 'cache', weights: RARITY_WEIGHTS.cache, minRarity: 'reinforced', items: DROP.cacheItems, worn: false, currency: null },
  bossTear: { kind: 'bossTear', weights: RARITY_WEIGHTS.boss, minRarity: MIN_RARITY.bossTear, items: 1, worn: true, currency: null },
  boss: { kind: 'boss', weights: RARITY_WEIGHTS.boss, minRarity: 'rare', items: DROP.bossLegendary + DROP.bossRare, worn: false, currency: 'boss' },
};
/** Minimum rarity of a tear by an elite */
export const ELITE_TEAR_MIN: Rarity = MIN_RARITY.eliteTear;
