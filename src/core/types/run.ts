/** Loot, mission and save contracts (design 1.7, 1.8, 4.1). */
import type { PrimarySlot, Rarity, RoomKind, SlotId } from './ids';
import type { GearRef } from './actors';
import type { Item } from './items';
import type { BuildDef } from './kit';
import type { DifficultyId, LifeStats, RunResult } from '../save';

// --- loot (pure, src/core/loot.ts) ---

export type DropSource =
  /** enemy killed without a finisher: chance drop that prefers what it wears */
  | { kind: 'enemy'; enemy: string; ttk: 'normal' | 'tough' | 'elite' | 'guardian' | 'boss'; gear: readonly GearRef[] }
  /** tear-off finisher: the torn part's worn item ALWAYS drops (elite: at least rare) */
  | { kind: 'tear'; enemy: string; elite: boolean; gear: GearRef }
  /** elite died with parts left: 1 worn item, at least rare */
  | { kind: 'eliteDeath'; enemy: string; gear: readonly GearRef[] }
  /** cache room: DROP.cacheItems items; `legend` = guaranteed legendary (first mission) */
  | { kind: 'cache'; legend: boolean }
  /** boss weak-point tear (rare part) or the signature tear (sig = true; pity 'sig:<boss>') */
  | { kind: 'bossTear'; boss: string; part: string; gear: GearRef | null; sig: boolean }
  /** boss kill: DROP.bossLegendary legendary + DROP.bossRare rare */
  | { kind: 'boss'; boss: string };

export interface LootCtx {
  zone: string;
  /** gs = ZONES[z].gsBase + depth + THREAT_GS * (threat - 1) */
  gs: number;
  threat: number;
  rules: string[];
}
/** What rollItem should make; base+maker given = exactly that (what the enemy wore) */
export interface ItemSpec {
  base?: string; slot?: SlotId; maker?: string;
  rarity?: Rarity; minRarity?: Rarity;
  gs?: number;
}
/** An item without uid (the save assigns uids on pickup) */
export type ItemSeed = Omit<Item, 'uid'>;
export interface DropResult {
  items: ItemSeed[];
  /** updated pity counters (new object, input untouched) */
  pity: Record<string, number>;
  /** currencies of this drop event (added in chain B stage 2) */
  credits: number; scrap: number; shards: number;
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
export interface RewardPreview { kind: 'items' | 'elite' | 'legend' | 'credits' | 'scrap' | 'boss'; slot?: SlotId; n?: number }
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
}

/** One owned star core (phase 3) */
export interface StarCoreState { uid: number; id: string; stars: number; rank: number }

/** Save shape version 2 (design 1.8). save.ts adopts it in chain B; the old fields stay. */
export interface SaveDataV2 {
  version: number;
  slot: number;
  created: string; updated: string;
  name: string;
  difficulty: DifficultyId;
  stats: LifeStats;
  last: RunResult | null;
  /** all owned items incl. equipped; STASH_CAP counts unequipped */
  stash: Item[];
  /** 5 builds */
  builds: BuildDef[];
  activeBuild: number;
  rank: Record<PrimarySlot, number>;
  starcores: StarCoreState[];
  /** legend id -> best tier */
  archive: Record<string, number>;
  /** 'legendRare', 'sig:<boss>', ... */
  pity: Record<string, number>;
  kills: Record<string, number>;
  counters: Record<string, number>;
  unlocked: string[];
  credits: number; scrap: number; blanks: number; shards: number; dust: number;
  maxGs: number;
  threat: { max: number; cur: number };
  mastery: Record<string, { xp: number; ender?: string }>;
  calib: { points: number; nodes: Record<string, number> };
  orders: Record<string, number>;
  trackers: Record<string, number>;
  weekly: { week: string; best: number };
  /** firstMission, firstLegend, hints ... */
  flags: Record<string, number>;
  nextUid: number;
  codex: Record<string, number>;
  run: RunState | null;
}
