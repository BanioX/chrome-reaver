/**
 * Meta operations (design 1.8): pure functions `(save, input, rng?) -> save` without any world dependency
 * (the 100-hour progression model in phase 6 uses them). They return a new save object; the input stays untouched.
 * Workbench side (equip) and run side (startRun, takeDrop, pickup, finishRoom, finishRun). No salvaging (R7): what
 * goes over the collection cap becomes scrap at the end of a mission (src/core/units.ts).
 */
import type { Rng } from './rng';
import type {
  DropResult, DropSource, EquipSlot, Item, ItemSeed, KitCtx, LootCtx, MissionGraph, MissionSpec, RunState, SaveDataV2,
} from './types';
import { HAND_SLOTS, fitsSlot, homeSlot } from './types';
import { pickOf, withPick } from './abpick';
import { ringLearn } from './ring';
import { dropRng, rollDrop } from './loot';
import { emptyKitCtx } from './kit';
import { equipped, scrapSurplusInto } from './units';

const clone = (s: SaveDataV2): SaveDataV2 => structuredClone(s);
const byUid = (s: SaveDataV2, uid: number): Item | undefined => s.stash.find((i) => i.uid === uid);

/** All uids equipped in any build */
export const equippedUids = equipped;

// --- items ---

/** Take a found item: assigns uid = nextUid, adds it to the stash (and the run bag); returns the new save and uid */
export function pickupItem(save: SaveDataV2, seed: ItemSeed): { save: SaveDataV2; uid: number } {
  const s = clone(save);
  const uid = s.nextUid++;
  // the first find of a weapon takes a free place in the ring menu (Teil 3.2)
  if (!s.codex[`u:${seed.unit}`] && !s.stash.some((i) => i.unit === seed.unit)) ringLearn(s, seed);
  s.stash.push({ ...structuredClone(seed), uid });
  if (s.run) s.run.bag.push(uid);
  s.codex[`b:${seed.base}`] = (s.codex[`b:${seed.base}`] ?? 0) + 1;
  s.codex[`u:${seed.unit}`] = (s.codex[`u:${seed.unit}`] ?? 0) + 1;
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
// --- kit ---

/** KitCtx of the active build (the world builds the kit from it with buildKit) */
export function kitCtxOf(save: SaveDataV2): KitCtx {
  const b = save.builds[save.activeBuild] ?? save.builds[0];
  const ctx = emptyKitCtx(b.frame);
  for (const k in b.equip) {
    const it = byUid(save, b.equip[k as EquipSlot] ?? 0);
    if (it && fitsSlot(it.slot, k)) ctx.items[k] = withPick(save, it);
  }
  for (const h of HAND_SLOTS) { const p = ctx.items[h] ? null : pickOf(save, null, h); if (p) (ctx.fist ??= {})[h] = p; }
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
    mxp: Object.fromEntries(Object.entries(s.mastery).map(([f, m]) => [f, m.xp])),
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
 * stores the signature-miss counters and adds the currencies (save and run). Items come back as seeds: the world places them,
 * `pickup` takes them. Without a run the rng falls back to `rng` (tests, tools).
 */
export function takeDrop(save: SaveDataV2, src: DropSource, ctx: LootCtx, rng?: Rng): { save: SaveDataV2; drop: DropResult } {
  const s = clone(save);
  const r = s.run;
  const g = r ? dropRng(r.spec.seed, r.node, r.drops) : rng;
  if (!g) throw new Error('takeDrop: no run and no rng');
  const drop = rollDrop(src, ctx, s.sigMiss, g);
  s.sigMiss = drop.sigMiss;
  s.credits += drop.credits; s.scrap += drop.scrap;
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
/** Count a boss kill ('boss:<id>'); the signature misses live in save.sigMiss and move with takeDrop */
export function recordBossKill(save: SaveDataV2, boss: string): SaveDataV2 {
  const s = clone(save);
  s.kills[`boss:${boss}`] = (s.kills[`boss:${boss}`] ?? 0) + 1;
  s.stats.bosses++;
  return s;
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
