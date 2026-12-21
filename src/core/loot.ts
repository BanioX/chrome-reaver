/**
 * Loot (design 1.7, 4.4): pure. Drop rolls of a room use `dropRng(runSeed, roomIdx, counter)` where the counter is
 * the per-room drop counter of the run state, so a reload reproduces the same finds. Drop tables are data
 * (src/data/drops.ts); numbers in balance.ts. Build/event time only, never in the per-tick world step.
 *
 * Worn-gear rule: when a spec names base and maker, the item ALWAYS has exactly that base and maker.
 */
import { Rng } from './rng';
import type { BaseDef, DropResult, DropSource, GearRef, ItemSeed, ItemSpec, LootCtx, Rarity, SlotId } from './types';
import { RARITIES } from './types';
import {
  ABILITIES_PER_WEAPON, ANCIENT_TIER, CACHE_CREDITS, CURRENCY_GROWTH, CURRENCY_JITTER, DROP, ITEM_CHANCE,
  LEGEND_PITY, LEGEND_TIER_WEIGHTS, PROP_COUNT, RARITY_WEIGHTS, SIG_MISS, THREAT_GS, qualityRoll,
} from '../data/balance';
import { BASES, findBase } from '../data/bases';
import { propsFor } from '../data/props';
import { LEGENDS } from '../data/legends';
import { isMaker } from '../data/makers';
import { zoneDef } from '../data/zones';
import { DROP_TABLES, ELITE_TEAR_MIN } from '../data/drops';
import { rarityRank } from './items';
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

// --- item level ---

/** gs = ZONES[z].gsBase + depth + THREAT_GS * (threat - 1) */
export function lootGs(zone: string, depth: number, threat: number): number {
  return Math.max(1, Math.round(zoneDef(zone).gsBase + depth + THREAT_GS * (Math.max(1, threat) - 1)));
}
/** LootCtx of a room (depth = room layer) */
export function lootCtx(zone: string, depth: number, threat: number, rules: string[] = []): LootCtx {
  return { zone, gs: lootGs(zone, depth, threat), threat, rules };
}

// --- rarity ---

const atLeast = (r: Rarity, min: Rarity): Rarity => (rarityRank(r) < rarityRank(min) ? min : r);

/** Weighted rarity from a table, restricted to >= min (min itself when nothing in the table qualifies) */
export function rollRarity(weights: Partial<Record<Rarity, number>>, min: Rarity, rng: Rng): Rarity {
  let sum = 0;
  const mr = rarityRank(min);
  for (const r of RARITIES) if (rarityRank(r) >= mr) sum += weights[r] ?? 0;
  if (sum <= 0) { rng.next(); return min; }
  let u = rng.next() * sum;
  for (const r of RARITIES) {
    if (rarityRank(r) < mr) continue;
    const w = weights[r] ?? 0;
    if (w <= 0) continue;
    u -= w;
    if (u < 0) return r;
  }
  return min;
}
/** Legend pity 'legendRare': after LEGEND_PITY rare-or-better drops without a legendary the next one is legendary */
function applyLegendPity(r: Rarity, pity: Record<string, number>): Rarity {
  if (r === 'legendary') { pity.legendRare = 0; return r; }
  if (rarityRank(r) < rarityRank('rare') || rarityRank(r) > rarityRank('legendary')) return r;
  const n = (pity.legendRare ?? 0) + 1;
  if (n >= LEGEND_PITY) { pity.legendRare = 0; return 'legendary'; }
  pity.legendRare = n;
  return r;
}

// --- item ---

const legendsOf = (slot: SlotId) => LEGENDS.filter((l) => l.slot === slot);
const rollable = (b: BaseDef): boolean => !b.sig;

/** Base choice from the zone wear table (weights), filtered */
function pickBase(zone: string, rng: Rng, ok: (b: BaseDef) => boolean): BaseDef {
  const wear = zoneDef(zone).wear;
  const list: [BaseDef, number][] = [];
  for (const id of Object.keys(wear)) {
    const b = findBase(id);
    if (b && ok(b) && wear[id] > 0) list.push([b, wear[id]]);
  }
  if (!list.length) for (const b of BASES) if (ok(b)) list.push([b, 1]);
  if (!list.length) for (const b of BASES) if (rollable(b)) list.push([b, 1]);
  return rng.weighted(list);
}
function pickMaker(base: BaseDef, zone: string, rng: Rng): string {
  if (base.family && isMaker(base.family)) { rng.next(); return base.family; }
  const ms = zoneDef(zone).makers.filter(isMaker);
  return ms.length ? rng.pick(ms) : 'ferrox';
}
function pickAbilities(pool: readonly string[], rng: Rng): string[] {
  const left = pool.slice();
  const out: string[] = [];
  while (out.length < ABILITIES_PER_WEAPON && left.length) out.push(left.splice(rng.int(left.length), 1)[0]);
  return out;
}
function pickProps(slot: SlotId, n: number, rng: Rng): { id: string; roll: number }[] {
  const left = propsFor(slot).map((p) => [p, p.weight] as const);
  const out: { id: string; roll: number }[] = [];
  while (out.length < n && left.length) {
    let sum = 0;
    for (const e of left) sum += e[1];
    let u = rng.next() * sum;
    let i = 0;
    for (; i < left.length - 1; i++) { u -= left[i][1]; if (u < 0) break; }
    out.push({ id: left[i][0].id, roll: rng.next() });
    left.splice(i, 1);
  }
  return out;
}
const tierWeights: [number, number][] = LEGEND_TIER_WEIGHTS.map((w, i) => [i + 1, w]);

/**
 * One item. Order: base (given, or from the zone wear table; legendary prefers slots with legends), maker (given,
 * the part's maker, or a zone maker), rarity (given or at least minRarity; signature bases are always signature),
 * gs, quality (skewed), properties (PROP_COUNT, weighted, no duplicates, slot rules), abilities (2 from the pool
 * without duplicates; signature: the fixed ones), legend (legendary: potency 1..5; ancient: ANCIENT_TIER).
 */
export function rollItem(spec: ItemSpec, ctx: LootCtx, rng: Rng): ItemSeed {
  // Teil 3.1a (R13): ein Fund ist eine feste Einheit; der Würfel unten bleibt bis nach dem Fest hinter dieser Naht
  if (!LEGACY_ROLL) return unitSeed(pickUnit(spec, ctx, rng));
  return rollLegacyItem(spec, ctx, rng);
}
/** Alter Würfel (Seltenheit, Güte, Eigenschaften, Legenden); nur noch für Vergleichstests, nie im Spiel */
export let LEGACY_ROLL = false;
/** Tests: alten Würfel an- und ausschalten */
export function setLegacyRoll(on: boolean): void { LEGACY_ROLL = on; }
function rollLegacyItem(spec: ItemSpec, ctx: LootCtx, rng: Rng): ItemSeed {
  let rarity: Rarity = spec.rarity ?? rollRarity(RARITY_WEIGHTS.enemy, spec.minRarity ?? 'normal', rng);
  if (spec.minRarity) rarity = atLeast(rarity, spec.minRarity);
  const given = spec.base ? findBase(spec.base) : undefined;
  const base = given ?? pickBase(ctx.zone, rng, (b) => rollable(b) && (!spec.slot || b.slot === spec.slot)
    && (rarity !== 'legendary' || legendsOf(b.slot).length > 0));
  const maker = spec.maker && isMaker(spec.maker) ? spec.maker : pickMaker(base, ctx.zone, rng);
  if (base.sig) rarity = 'signature';
  else if (rarity === 'signature') rarity = 'legendary';
  // no legendary without a legend: slots without legends top out at rare
  if (!base.sig && rarityRank(rarity) >= rarityRank('legendary') && !legendsOf(base.slot).length) rarity = 'rare';
  const gs = Math.max(1, Math.round(spec.gs ?? ctx.gs));
  const item: ItemSeed = { base: base.id, slot: base.slot, maker, rarity, gs, quality: qualityRoll(rng.next(), rarity), props: [] };
  item.props = pickProps(base.slot, PROP_COUNT[rarity], rng);
  if (base.sig) item.abilities = base.sig.abilities.slice();
  else if (base.abilityPool?.length) item.abilities = pickAbilities(base.abilityPool, rng);
  if (rarity === 'legendary' || rarity === 'ancient') {
    const ls = legendsOf(base.slot);
    if (ls.length) {
      const id = rng.pick(ls).id;
      item.legend = { id, tier: rarity === 'ancient' ? ANCIENT_TIER : rng.weighted(tierWeights) };
    }
  }
  return item;
}

// --- drops ---

const currencyMul = (gs: number): number => Math.pow(CURRENCY_GROWTH, Math.max(0, gs - 1));
function currency(v: number, gs: number, rng: Rng): number {
  return Math.max(0, Math.round(v * currencyMul(gs) * (1 + CURRENCY_JITTER * (2 * rng.next() - 1))));
}
/** worn base whose slot has no legends: rolls neither legendary nor touch the legend pity */
const noLegend = (base: string): boolean => {
  const b = findBase(base);
  return !!b && !b.sig && legendsOf(b.slot).length === 0;
};
const capRare = (r: Rarity): Rarity => (r === 'legendary' || r === 'ancient' ? 'rare' : r);
const wornSpec = (g: GearRef, min: Rarity, rarity: Rarity): ItemSpec => ({ base: g.base, maker: g.maker, rarity: atLeast(rarity, atLeast(g.rarity, min)) });
/** Signature base of a boss (BaseDef.sig.from) */
export const sigBaseOf = (boss: string): BaseDef | undefined => BASES.find((b) => b.sig?.from === boss);
/** Pity key of a boss signature */
export const sigPityKey = (boss: string): string => `sig:${boss}`;

/**
 * Items and currencies of one drop event; pity counters come in and go out (input untouched).
 * Sources: enemy (credits, scrap, ITEM_CHANCE item preferring worn gear), tear (the worn part always, at least its
 * rarity, elite at least rare), eliteDeath (1 worn item at least rare), cache (DROP.cacheItems; `legend` makes the
 * first one legendary: the firstLegend guarantee), bossTear (rare part, or the signature: first kill guaranteed,
 * then DROP.sigChance, guaranteed after DROP.sigPity misses; a miss gives scrap and shards), boss (1 legendary +
 * 2 rare).
 */
export function rollDrop(src: DropSource, ctx: LootCtx, pity: Record<string, number>, rng: Rng): DropResult {
  const out: DropResult = { items: [], pity: { ...pity }, credits: 0, scrap: 0, shards: 0 };
  const p = out.pity;
  const t = DROP_TABLES[src.kind];
  const roll = (min: Rarity, noLeg = false): Rarity => noLeg ? capRare(rollRarity(t.weights, min, rng)) : applyLegendPity(rollRarity(t.weights, min, rng), p);
  const cur = (cls: keyof typeof DROP.credits): void => {
    out.credits += currency(DROP.credits[cls], ctx.gs, rng);
    out.scrap += currency(DROP.scrap[cls], ctx.gs, rng);
  };
  switch (src.kind) {
    case 'enemy': {
      cur(src.ttk);
      if (!rng.chance(ITEM_CHANCE[src.ttk])) break;
      const g = src.gear.length && rng.chance(DROP.preferWorn) ? rng.pick(src.gear) : null;
      const r = roll(t.minRarity, g !== null && noLegend(g.base));
      out.items.push(rollItem(g ? wornSpec(g, t.minRarity, r) : { rarity: r }, ctx, rng));
      break;
    }
    case 'tear': {
      const min = src.elite ? ELITE_TEAR_MIN : t.minRarity;
      out.items.push(rollItem(wornSpec(src.gear, min, roll(min, noLegend(src.gear.base))), ctx, rng));
      break;
    }
    case 'eliteDeath': {
      cur('elite');
      const g = src.gear.length ? rng.pick(src.gear) : null;
      const r = roll(t.minRarity, g !== null && noLegend(g.base));
      out.items.push(rollItem(g ? wornSpec(g, t.minRarity, r) : { rarity: r }, ctx, rng));
      break;
    }
    case 'cache': {
      out.credits += currency(CACHE_CREDITS, ctx.gs, rng);
      for (let i = 0; i < t.items; i++) {
        const r = src.legend && i === 0 ? applyLegendPity('legendary', p) : roll(t.minRarity);
        out.items.push(rollItem({ rarity: r }, ctx, rng));
      }
      break;
    }
    case 'bossTear': {
      if (!src.sig) {
        const r = roll(t.minRarity, !!src.gear && noLegend(src.gear.base));
        out.items.push(rollItem(src.gear ? wornSpec(src.gear, t.minRarity, r) : { rarity: r }, ctx, rng));
        break;
      }
      const key = sigPityKey(src.boss);
      const misses = p[key];
      const sigBase = src.gear && findBase(src.gear.base)?.sig ? findBase(src.gear.base) : sigBaseOf(src.boss);
      const hit = misses === undefined || misses >= DROP.sigPity || rng.chance(DROP.sigChance);
      if (hit && sigBase) {
        p[key] = 0;
        out.items.push(rollItem({ base: sigBase.id, maker: src.gear?.maker, rarity: 'signature' }, ctx, rng));
      } else {
        p[key] = (misses ?? 0) + 1;
        out.scrap += currency(SIG_MISS.scrap, ctx.gs, rng);
        out.shards += SIG_MISS.shards;
      }
      break;
    }
    case 'boss': {
      cur('boss');
      for (let i = 0; i < DROP.bossLegendary; i++) out.items.push(rollItem({ rarity: applyLegendPity('legendary', p) }, ctx, rng));
      for (let i = 0; i < DROP.bossRare; i++) out.items.push(rollItem({ rarity: 'rare' }, ctx, rng));
      break;
    }
  }
  return out;
}
