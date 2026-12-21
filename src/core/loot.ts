/**
 * Loot (design 1.7, 4.4; Teil 3.1b, E-082): pure. A find is always one fixed unit (src/data/units.ts), never a roll of
 * rarity, quality or properties. Drop rolls of a room use `dropRng(runSeed, roomIdx, counter)` where the counter is
 * the per-room drop counter of the run state, so a reload reproduces the same finds. Numbers in balance.ts.
 * Build/event time only, never in the per-tick world step.
 *
 * Worn-gear rule (Leitsatz): when a spec names base and maker, the find is exactly the unit the enemy wears.
 */
import { Rng } from './rng';
import type { BaseDef, DropResult, DropSource, ItemSeed, ItemSpec, LootCtx } from './types';
import { CACHE_CREDITS, CURRENCY_GROWTH, CURRENCY_JITTER, DROP, ITEM_CHANCE, SIG_MISS_SCRAP, THREAT_HARD } from '../data/balance';
import { BASES, findBase } from '../data/bases';
import { zoneDef } from '../data/zones';
import { pickUnit, unitSeed } from './units';

// --- seeds and rng streams ---

/** 32-bit mix of two numbers (murmur3 finalizer) */
export function hash2(a: number, b: number): number {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b + 0x7f4a7c15), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
/** Deterministic seed of a room's drop stream */
export function roomLootSeed(runSeed: number, roomIdx: number): number {
  return hash2(runSeed, roomIdx);
}
/** Rng of one drop event: room seed plus the per-room drop counter (RunState.drops) */
export function dropRng(runSeed: number, roomIdx: number, counter: number): Rng {
  return new Rng(hash2(roomLootSeed(runSeed, roomIdx), counter + 1) || 1);
}
const STREAM_SALT = { world: 0x51ed270b, loot: 0x2c1b3c6d, mission: 0x6a09e667 } as const;
export type StreamId = keyof typeof STREAM_SALT;
/** Seed of an independent stream (world, loot, mission) derived from the run seed */
export const streamSeed = (runSeed: number, stream: StreamId): number => hash2(runSeed, STREAM_SALT[stream]) || 1;
/** The three independent rng streams of a run: a change in one never shifts the others */
export function runStreams(runSeed: number): Record<StreamId, Rng> {
  return { world: new Rng(streamSeed(runSeed, 'world')), loot: new Rng(streamSeed(runSeed, 'loot')), mission: new Rng(streamSeed(runSeed, 'mission')) };
}

// --- hardness ---

/** Hardness of a room: ZONES[z].hardBase + depth + THREAT_HARD * (threat - 1); never shown as a level */
export function roomHard(zone: string, depth: number, threat: number): number {
  return Math.max(1, Math.round(zoneDef(zone).hardBase + depth + THREAT_HARD * (Math.max(1, threat) - 1)));
}
/** LootCtx of a room (depth = room layer) */
export function lootCtx(zone: string, depth: number, threat: number, rules: string[] = []): LootCtx {
  return { zone, hard: roomHard(zone, depth, threat), threat, rules };
}

// --- items ---

/** One find: the unit the spec names (worn), else one from the zone's drop pool */
export function rollItem(spec: ItemSpec, ctx: LootCtx, rng: Rng): ItemSeed {
  return unitSeed(pickUnit(spec, ctx, rng));
}

// --- drops ---

const currencyMul = (hard: number): number => Math.pow(CURRENCY_GROWTH, Math.max(0, hard - 1));
function currency(v: number, hard: number, rng: Rng): number {
  return Math.max(0, Math.round(v * currencyMul(hard) * (1 + CURRENCY_JITTER * (2 * rng.next() - 1))));
}
/** Signature base of a boss (BaseDef.sig.from) */
export const sigBaseOf = (boss: string): BaseDef | undefined => BASES.find((b) => b.sig?.from === boss);
/** Miss counter key of a boss signature */
export const sigMissKey = (boss: string): string => `sig:${boss}`;

/**
 * Units and currencies of one drop event; signature-miss counters come in and go out (input untouched).
 * Sources: enemy (credits, scrap, ITEM_CHANCE unit preferring worn gear), tear (the worn unit always), eliteDeath
 * (1 worn unit), cache (DROP.cacheItems units from the pool), bossTear (the part's unit, or the signature: first
 * kill guaranteed, then DROP.sigChance, guaranteed after DROP.sigPity misses; a miss gives scrap), boss
 * (DROP.bossItems units from the pool).
 */
export function rollDrop(src: DropSource, ctx: LootCtx, sigMiss: Record<string, number>, rng: Rng): DropResult {
  const out: DropResult = { items: [], sigMiss: { ...sigMiss }, credits: 0, scrap: 0 };
  const cur = (cls: keyof typeof DROP.credits): void => {
    out.credits += currency(DROP.credits[cls], ctx.hard, rng);
    out.scrap += currency(DROP.scrap[cls], ctx.hard, rng);
  };
  switch (src.kind) {
    case 'enemy': {
      cur(src.ttk);
      if (!rng.chance(ITEM_CHANCE[src.ttk])) break;
      const g = src.gear.length && rng.chance(DROP.preferWorn) ? rng.pick(src.gear) : null;
      out.items.push(rollItem(g ? { base: g.base, maker: g.maker } : {}, ctx, rng));
      break;
    }
    case 'tear':
      out.items.push(rollItem({ base: src.gear.base, maker: src.gear.maker }, ctx, rng));
      break;
    case 'eliteDeath': {
      cur('elite');
      const g = src.gear.length ? rng.pick(src.gear) : null;
      out.items.push(rollItem(g ? { base: g.base, maker: g.maker } : {}, ctx, rng));
      break;
    }
    case 'cache':
      out.credits += currency(CACHE_CREDITS, ctx.hard, rng);
      for (let i = 0; i < DROP.cacheItems; i++) out.items.push(rollItem({}, ctx, rng));
      break;
    case 'bossTear': {
      if (!src.sig) {
        out.items.push(rollItem(src.gear ? { base: src.gear.base, maker: src.gear.maker } : {}, ctx, rng));
        break;
      }
      const key = sigMissKey(src.boss);
      const misses = out.sigMiss[key];
      const sigBase = src.gear && findBase(src.gear.base)?.sig ? findBase(src.gear.base) : sigBaseOf(src.boss);
      const hit = misses === undefined || misses >= DROP.sigPity || rng.chance(DROP.sigChance);
      if (hit && sigBase) {
        out.sigMiss[key] = 0;
        out.items.push(rollItem({ base: sigBase.id, maker: src.gear?.maker }, ctx, rng));
      } else {
        out.sigMiss[key] = (misses ?? 0) + 1;
        out.scrap += currency(SIG_MISS_SCRAP, ctx.hard, rng);
      }
      break;
    }
    case 'boss':
      cur('boss');
      for (let i = 0; i < DROP.bossItems; i++) out.items.push(rollItem({}, ctx, rng));
      break;
  }
  return out;
}
