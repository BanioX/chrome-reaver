/**
 * Loot (design 1.7, 4.4): pure. Drop rolls of a room use Rng(hash(runSeed, roomIdx)) plus the per-room drop
 * counter of the run state, so a reload reproduces the same finds. Drop tables are data; numbers in balance.ts.
 * Contract stage: signatures only, the loot chain implements them.
 */
import type { Rng } from './rng';
import type { DropResult, DropSource, ItemSeed, ItemSpec, LootCtx } from './types';

/** Items of one drop event; pity counters come in and go out (input untouched) */
export function rollDrop(src: DropSource, ctx: LootCtx, pity: Record<string, number>, rng: Rng): DropResult {
  void src; void ctx; void pity; void rng;
  throw new Error('rollDrop: not implemented');
}

/** One item: base+maker given = exactly that; rarity (or at least minRarity), gs, quality, props, abilities, legend */
export function rollItem(spec: ItemSpec, ctx: LootCtx, rng: Rng): ItemSeed {
  void spec; void ctx; void rng;
  throw new Error('rollItem: not implemented');
}

/** Deterministic seed of a room's drop stream */
export function roomLootSeed(runSeed: number, roomIdx: number): number {
  let h = (runSeed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (roomIdx + 0x7f4a7c15), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
