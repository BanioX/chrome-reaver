/** Loot, mission and save contracts (design 1.7, 1.8, 4.1). */
import type { RoomKind, SlotId } from './ids';
import type { GearRef } from './actors';
import type { Item } from './items';
import type { BuildDef, MasteryState } from './kit';
import type { RingState } from '../ring';
import type { DifficultyId, LifeStats, RunResult } from '../save';

// --- loot (pure, src/core/loot.ts) ---

export type DropSource =
  /** enemy killed without a finisher: chance drop that prefers what it wears */
  | { kind: 'enemy'; enemy: string; ttk: 'normal' | 'tough' | 'elite' | 'guardian' | 'boss'; gear: readonly GearRef[] }
  /** tear-off finisher: the torn part's worn unit ALWAYS drops */
  | { kind: 'tear'; enemy: string; elite: boolean; gear: GearRef }
  /** elite died with parts left: 1 worn unit */
  | { kind: 'eliteDeath'; enemy: string; gear: readonly GearRef[] }
  /** cache room: DROP.cacheItems units from the zone's drop pool */
  | { kind: 'cache' }
  /** boss weak-point tear (the part's unit) or the signature tear (sig = true; misses counted in `sig:<boss>`) */
  | { kind: 'bossTear'; boss: string; part: string; gear: GearRef | null; sig: boolean }
  /** boss kill: DROP.bossItems units from the zone's drop pool */
  | { kind: 'boss'; boss: string };

export interface LootCtx {
  zone: string;
  /** hardness of the room: ZONES[z].hardBase + depth + THREAT_HARD * (threat - 1) (enemy HP and currencies) */
  hard: number;
  threat: number;
  rules: string[];
}
/** What a find should be: base+maker given = exactly the unit the enemy wore; else from the zone pool (slot filter) */
export interface ItemSpec { base?: string; slot?: SlotId; maker?: string }
/** An item without uid (the save assigns uids on pickup) */
export type ItemSeed = Omit<Item, 'uid'>;
export interface DropResult {
  items: ItemSeed[];
  /** updated signature-miss counters (new object, input untouched) */
  sigMiss: Record<string, number>;
  /** currencies of this drop event */
  credits: number; scrap: number;
}

// --- mission ---

export interface MissionSpec {
  zone: string;
  mode: 'campaign' | 'hunt' | 'weekly' | 'bounty';
  threat: number;
  orders: string[];
  seed: number;
}
/** Reward preview shown on a door */
export interface RewardPreview { kind: 'items' | 'elite' | 'credits' | 'scrap' | 'boss'; slot?: SlotId; n?: number }
export interface MissionNode {
  id: number;
  /** step (0 = first room) */
  layer: number;
  kind: RoomKind;
  /** node ids of the next step (doors) */
  next: number[];
  reward: RewardPreview;
  /** room seed (world + room generation); drops use hash(runSeed, node id) */
  seed: number;
  /** special rules of a fixed room (first mission: 'first_fight', 'first_elite', 'first_light', 'first_cache', 'first_late') */
  script?: string;
}
export interface MissionGraph { nodes: MissionNode[]; start: number }

/** Saved state of a running mission (saved at room entry) */
export interface RunState {
  spec: MissionSpec;
  graph: MissionGraph;
  /** current node id */
  node: number;
  roomSeed: number;
  /** per-room drop counter (reload reproduces the same finds) */
  drops: number;
  /** items found this run (already with uids, also in the stash) */
  bag: number[];
  /** pools at room entry (ratios 0..1) and charge */
  pools: { structure: number; shield: number; armor: number };
  charge: number;
  /** earned this run */
  credits: number; scrap: number;
  time: number; kills: number;
  /** visited node ids */
  path: number[];
  /** mastery XP per family at the start of the mission (result screen) */
  mxp?: Record<string, number>;
}

/** Save shape version 2 (design 1.8). save.ts adopts it in chain B; the old fields stay. */
export interface SaveDataV2 {
  version: number;
  slot: number;
  created: string; updated: string;
  name: string;
  difficulty: DifficultyId;
  stats: LifeStats;
  last: RunResult | null;
  /** the collection: all owned units incl. equipped (at most unitCap per unit, src/data/units.ts) */
  stash: Item[];
  /** 5 builds */
  builds: BuildDef[];
  activeBuild: number;
  /** signature tears without the signature per boss ('sig:<boss>'; guaranteed again after DROP.sigPity) */
  sigMiss: Record<string, number>;
  kills: Record<string, number>;
  counters: Record<string, number>;
  unlocked: string[];
  credits: number; scrap: number;
  threat: { max: number; cur: number };
  /** mastery per weapon family (src/data/mastery.ts) */
  mastery: Record<string, MasteryState>;
  calib: { points: number; nodes: Record<string, number> };
  orders: Record<string, number>;
  trackers: Record<string, number>;
  weekly: { week: string; best: number };
  /** firstMission, hints ... */
  flags: Record<string, number>;
  nextUid: number;
  codex: Record<string, number>;
  /** chosen abilities: 'u<uid>' = weapon, 'handR' / 'handL' = the empty hand (src/core/abpick.ts) */
  abPick: Record<string, string[]>;
  /** quick choice of the ring menu: per field eight places (src/core/ring.ts) */
  ring: RingState;
  run: RunState | null;
}
