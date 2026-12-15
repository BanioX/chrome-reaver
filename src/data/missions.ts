/**
 * Missions as data (design 4.1): which room kinds the generator may pick and with which weight, the reward previews
 * of the doors, and the fixed first mission of a new save. The graph builder is src/core/mission.ts.
 */
import type { RewardPreview, RoomKind, SlotId } from '../core/types';

/** Weights of the room kinds for a normal step (phase 2: fight, elite, cache; the other kinds come later) */
export const KIND_WEIGHTS: Readonly<Partial<Record<RoomKind, number>>> = {
  fight: 55, elite: 30, cache: 15, fieldshop: 0, merchant: 0, event: 0, bounty: 0,
};
/** At most this many rooms of a kind per mission (null = no limit) */
export const KIND_MAX: Readonly<Partial<Record<RoomKind, number>>> = { cache: 1 };
/** Room count at which a guardian room sits in the middle (design 4.1: 10 to 12 rooms) */
export const GUARDIAN_FROM = 10;

/** Slots a fight room may preview as its item reward */
export const PREVIEW_SLOTS: readonly SlotId[] = ['melee', 'ranged', 'head', 'torso', 'arms', 'legs', 'back'];
/** Previews of a fight door: weights of item / credits / scrap */
export const FIGHT_PREVIEW = { items: 60, credits: 25, scrap: 15 } as const;

/** Scripts of the fixed first mission: what a room does differently */
export type RoomScript = 'first_fight' | 'first_elite' | 'first_light' | 'first_cache' | 'first_late';

/** One room of the fixed first mission: kind, reward preview, script, next steps (indices into FIRST_MISSION) */
export interface FixedRoom { kind: RoomKind; reward: RewardPreview; script?: RoomScript; next: number[]; layer: number }

/**
 * The first mission (design 4.1): room 1 short fight; room 2 elite gunner with the scatter arm (only door); room 3
 * a light fight (2 waves) behind two doors with different previews; room 4 cache with a guaranteed legendary; room 5 fight or elite;
 * room 6 boss.
 */
export const FIRST_MISSION: readonly FixedRoom[] = [
  { layer: 0, kind: 'fight', reward: { kind: 'items', n: 1 }, script: 'first_fight', next: [1] },
  { layer: 1, kind: 'elite', reward: { kind: 'elite', slot: 'ranged' }, script: 'first_elite', next: [2, 3] },
  { layer: 2, kind: 'fight', reward: { kind: 'items', slot: 'melee', n: 1 }, script: 'first_light', next: [4] },
  { layer: 2, kind: 'fight', reward: { kind: 'credits' }, script: 'first_light', next: [4] },
  { layer: 3, kind: 'cache', reward: { kind: 'legend', n: 3 }, script: 'first_cache', next: [5, 6] },
  { layer: 4, kind: 'fight', reward: { kind: 'items', slot: 'torso', n: 1 }, script: 'first_late', next: [7] },
  { layer: 4, kind: 'elite', reward: { kind: 'elite' }, script: 'first_late', next: [7] },
  { layer: 5, kind: 'boss', reward: { kind: 'boss' }, next: [] },
];
/** Fixed seed of the first mission (same rooms for every new save) */
export const FIRST_MISSION_SEED = 0x5eed01;
/** The elite of the first mission: kind, variant (cast manifest id: ferrox scatter) and Elite-Eigenschaft */
export const FIRST_ELITE = { kind: 'gunner', variant: 1, affix: 'shielded' } as const;
/** Enemies of the first room (short fight, 2 waves) */
export const FIRST_FIGHT: readonly (readonly [string, number])[][] = [
  [['slasher', 3], ['gunner', 1]],
  [['slasher', 2], ['gunner', 2], ['ram_drone', 1]],
];

/** Wave mix per room kind: enemy kinds with weights (zone enemies outside this list are not used in waves) */
export const WAVE_MIX: Readonly<Record<string, number>> = {
  slasher: 30, gunner: 24, ram_drone: 14, shield_guard: 12, kamikaze: 10, repair_drone: 6,
};
/** Kinds that may be the elite of an elite room */
export const ELITE_KINDS: readonly string[] = ['slasher', 'gunner', 'shield_guard'];
