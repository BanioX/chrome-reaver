/**
 * Meta operations (design 1.8): pure functions `(save, input, rng?) -> save` without any world dependency
 * (the 100-hour progression model in phase 6 uses them). They return a new save object; the input stays untouched.
 * Hangar side (equip, salvage) and run side (startRun, takeDrop, pickup, finishRoom, finishRun).
 */
import type { Rng } from './rng';
import type {
  DropResult, DropSource, EquipSlot, Item, ItemSeed, KitCtx, LootCtx, MissionGraph, MissionSpec, Rarity, RunState, SaveDataV2,
} from './types';
import { fitsSlot, homeSlot } from './types';
import { SALVAGE_SCRAP, SALVAGE_SHARDS, STASH_CAP } from '../data/balance';
import { dropRng, rollDrop } from './loot';
import { rarityRank } from './items';
import { emptyKitCtx } from './kit';
import { scrapSurplusInto } from './units';

const clone = (s: SaveDataV2): SaveDataV2 => structuredClone(s);
const byUid = (s: SaveDataV2, uid: number): Item | undefined => s.stash.find((i) => i.uid === uid);

/** All uids equipped in any build */
export function equippedUids(s: SaveDataV2): Set<number> {
  const out = new Set<number>();
  for (const b of s.builds) for (const k in b.equip) { const u = b.equip[k as EquipSlot]; if (u) out.add(u); }
  return out;
}
/** Items of the stash that count against STASH_CAP (not equipped in any build) */
export const unequippedCount = (s: SaveDataV2): number => { const eq = equippedUids(s); return s.stash.filter((i) => !eq.has(i.uid)).length; };

// --- items ---

/** Take a found item: assigns uid = nextUid, adds it to the stash (and the run bag); returns the new save and uid */
export function pickupItem(save: SaveDataV2, seed: ItemSeed): { save: SaveDataV2; uid: number } {
  const s = clone(save);
  const uid = s.nextUid++;
  s.stash.push({ ...structuredClone(seed), uid });
  if (s.run) s.run.bag.push(uid);
  s.maxGs = Math.max(s.maxGs, seed.gs);
  if (seed.legend) s.archive[seed.legend.id] = Math.max(s.archive[seed.legend.id] ?? 0, seed.legend.tier);
  if (seed.rarity === 'legendary') s.flags.firstLegend = 1;
  s.codex[`b:${seed.base}`] = (s.codex[`b:${seed.base}`] ?? 0) + 1;
  if (seed.unit) s.codex[`u:${seed.unit}`] = (s.codex[`u:${seed.unit}`] ?? 0) + 1;
  return { save: s, uid };
}
/** Take a found item (see pickupItem) */
export function pickup(save: SaveDataV2, seed: ItemSeed): SaveDataV2 { return pickupItem(save, seed).save; }

/**
 * Equip item `uid` in the active build: in `slot` when given (a weapon fits either hand), else in its home slot
 * (melee: right hand, ranged: left hand, R1). An item sits in one slot only: moving it to the other hand leaves the
 * first one empty (a fist). uid 0 with `slot` clears the slot. Unknown or not fitting = no change.
 */
export function equip(save: SaveDataV2, uid: number, slot?: EquipSlot): SaveDataV2 {
  if (!uid) return slot ? unequip(save, slot) : save;
  const it = byUid(save, uid);
  if (!it || (slot && !fitsSlot(it.slot, slot))) return save;
  const s = clone(save);
  const eq = s.builds[s.activeBuild].equip;
  for (const k in eq) if (eq[k as EquipSlot] === uid) delete eq[k as EquipSlot];
  eq[slot ?? homeSlot(it.slot)] = uid;
  return s;
}
/** Clear a slot of the active build (an empty hand fights as a fist) */
export function unequip(save: SaveDataV2, slot: EquipSlot): SaveDataV2 {
  const s = clone(save);
  delete s.builds[s.activeBuild].equip[slot];
  return s;
}
/** Switch the active build */
export function setActiveBuild(save: SaveDataV2, idx: number): SaveDataV2 {
  if (idx < 0 || idx >= save.builds.length) return save;
  const s = clone(save);
  s.activeBuild = idx;
  return s;
}
/** Lock or unlock an item (locked items are never salvaged) */
export function setLocked(save: SaveDataV2, uid: number, locked: boolean): SaveDataV2 {
  const s = clone(save);
  const it = byUid(s, uid);
  if (it) { if (locked) it.locked = true; else delete it.locked; }
  return s;
}

/** Scrap and shards of salvaging one item */
export const salvageValue = (it: Pick<Item, 'rarity'>): { scrap: number; shards: number } =>
  ({ scrap: SALVAGE_SCRAP[it.rarity], shards: SALVAGE_SHARDS[it.rarity] ?? 0 });

function salvageInto(s: SaveDataV2, uids: readonly number[]): void {
  const eq = equippedUids(s);
  const drop = new Set<number>();
  for (const u of uids) {
    const it = byUid(s, u);
    if (!it || it.locked || eq.has(u) || drop.has(u)) continue;
    const v = salvageValue(it);
    s.scrap += v.scrap; s.shards += v.shards;
    drop.add(u);
  }
  if (!drop.size) return;
  s.stash = s.stash.filter((i) => !drop.has(i.uid));
  if (s.run) s.run.bag = s.run.bag.filter((u) => !drop.has(u));
}
/** Salvage items to scrap (and shards for legendary or better); never locked or equipped items */
export function salvage(save: SaveDataV2, uids: number[]): SaveDataV2 {
  const s = clone(save);
  salvageInto(s, uids);
  return s;
}
/** Salvage every unequipped, unlocked item of this rarity or lower ("salvage all normal") */
export function salvageAll(save: SaveDataV2, rarity: Rarity): SaveDataV2 {
  const r = rarityRank(rarity);
  return salvage(save, save.stash.filter((i) => rarityRank(i.rarity) <= r).map((i) => i.uid));
}

// --- kit ---

/** KitCtx of the active build (the world builds the kit from it with buildKit) */
export function kitCtxOf(save: SaveDataV2): KitCtx {
  const b = save.builds[save.activeBuild] ?? save.builds[0];
  const ctx = emptyKitCtx(b.frame);
  for (const k in b.equip) {
    const it = byUid(save, b.equip[k as EquipSlot] ?? 0);
    if (it && fitsSlot(it.slot, k)) ctx.items[k] = it;
  }
  ctx.rank = { ...save.rank };
  ctx.mastery = save.mastery;
  ctx.calib = { ...save.calib.nodes };
  return ctx;
}

// --- run ---

/** Start a mission: fresh run state at the graph's start node (the mission graph comes from the mission module) */
export function startRun(save: SaveDataV2, spec: MissionSpec, graph: MissionGraph): SaveDataV2 {
  const s = clone(save);
  const start = graph.nodes.find((n) => n.id === graph.start);
  s.run = {
    spec: structuredClone(spec), graph: structuredClone(graph), node: graph.start, roomSeed: start?.seed ?? spec.seed, drops: 0,
    bag: [], pools: { structure: 1, shield: 1, armor: 1 }, charge: 0, credits: 0, scrap: 0, time: 0, kills: 0, path: [graph.start],
  };
  s.threat.cur = spec.threat;
  return s;
}
/** Store live run values (pools, charge, time ...) for the next save point; no run = no change */
export function saveRunState(save: SaveDataV2, patch: Partial<Pick<RunState, 'pools' | 'charge' | 'time' | 'drops'>>): SaveDataV2 {
  if (!save.run) return save;
  const s = clone(save);
  Object.assign(s.run!, structuredClone(patch));
  return s;
}
/** Room cleared, door taken: advance the run state to node `next` (new room seed, drop counter 0) */
export function finishRoom(save: SaveDataV2, next: number, rng?: Rng): SaveDataV2 {
  void rng;
  if (!save.run) return save;
  const s = clone(save);
  const r = s.run!;
  const n = r.graph.nodes.find((x) => x.id === next);
  if (!n) return save;
  r.node = next; r.roomSeed = n.seed; r.drops = 0; r.path.push(next);
  return s;
}

/**
 * One drop event of the current room: rolls with dropRng(run seed, node, drop counter), advances the counter,
 * stores the pity counters and adds the currencies (save and run). Items come back as seeds: the world places them,
 * `pickup` takes them. Without a run the rng falls back to `rng` (tests, hangar tools).
 */
export function takeDrop(save: SaveDataV2, src: DropSource, ctx: LootCtx, rng?: Rng): { save: SaveDataV2; drop: DropResult } {
  const s = clone(save);
  const r = s.run;
  const g = r ? dropRng(r.spec.seed, r.node, r.drops) : rng;
  if (!g) throw new Error('takeDrop: no run and no rng');
  const drop = rollDrop(src, ctx, s.pity, g);
  s.pity = drop.pity;
  s.credits += drop.credits; s.scrap += drop.scrap; s.shards += drop.shards;
  if (r) { r.drops++; r.credits += drop.credits; r.scrap += drop.scrap; }
  return { save: s, drop };
}
/** Count a kill (enemy id; elites also under 'elite:<id>') */
export function recordKill(save: SaveDataV2, enemy: string, o: { elite?: boolean; finisher?: boolean } = {}): SaveDataV2 {
  const s = clone(save);
  s.kills[enemy] = (s.kills[enemy] ?? 0) + 1;
  if (o.elite) s.kills[`elite:${enemy}`] = (s.kills[`elite:${enemy}`] ?? 0) + 1;
  s.stats.kills++;
  if (o.finisher) s.stats.finishers++;
  if (s.run) s.run.kills++;
  return s;
}
/** Count a boss kill ('boss:<id>'); the signature pity lives in save.pity and moves with takeDrop */
export function recordBossKill(save: SaveDataV2, boss: string): SaveDataV2 {
  const s = clone(save);
  s.kills[`boss:${boss}`] = (s.kills[`boss:${boss}`] ?? 0) + 1;
  s.stats.bosses++;
  return s;
}

/** Overflow rule: beyond STASH_CAP unequipped items, salvage the lowest first (never locked, legendary or better) */
export function autoSalvageOverflow(save: SaveDataV2): SaveDataV2 {
  const over = unequippedCount(save) - STASH_CAP;
  if (over <= 0) return save;
  const eq = equippedUids(save);
  const cand = save.stash
    .filter((i) => !eq.has(i.uid) && !i.locked && rarityRank(i.rarity) < rarityRank('legendary'))
    .sort((a, b) => rarityRank(a.rarity) - rarityRank(b.rarity) || a.gs - b.gs || a.quality - b.quality || a.uid - b.uid);
  return salvage(save, cand.slice(0, over).map((i) => i.uid));
}
/** Mission over (win or death): finds and credits stay; result stored; units over the collection cap become scrap */
export function finishRun(save: SaveDataV2, win: boolean): SaveDataV2 {
  const s = clone(save);
  const r = s.run;
  s.stats.runs++;
  if (win) s.stats.wins++; else s.stats.deaths++;
  if (r) {
    s.stats.playTime += r.time;
    s.last = { win, time: r.time, kills: r.kills, rank: '-', credits: r.credits, scrap: r.scrap };
  }
  s.flags.firstMission = 1;
  // Teil 3.1a (R13): kein Lager mit Plätzen; was über die Grenze der Sammlung geht, wird von selbst Schrott
  const sp = scrapSurplusInto(s);
  if (s.last) s.last.scrap += sp.scrap;
  s.run = null;
  return s;
}
