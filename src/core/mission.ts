/**
 * Mission graph (design 4.1): a seeded layered graph built from the mission spec. Every step has 2 to 3 rooms; each
 * room has a door to every room of the next step; the last step is the boss. Built for 10 to 12 rooms (a guardian in
 * the middle) and all nine room kinds; phase 2 uses 6 rooms with fight, elite, cache and boss.
 * The FIRST mission of a new save is fixed (data FIRST_MISSION). Pure: no world, no DOM.
 */
import { Rng } from './rng';
import { hash2, streamSeed } from './loot';
import type { MissionGraph, MissionNode, MissionSpec, RewardPreview, RoomKind, SaveDataV2 } from './types';
import { DOORS_PER_STEP, MISSION_ROOMS } from '../data/balance';
import { DEFAULT_ZONE } from '../data/zones';
import {
  FIGHT_PREVIEW, FIRST_MISSION, FIRST_MISSION_SEED, GUARDIAN_FROM, KIND_MAX, KIND_WEIGHTS, PREVIEW_SLOTS,
} from '../data/missions';

/** Seed of a room: depends on the run seed and the node id only */
export const nodeSeed = (runSeed: number, id: number): number => hash2(runSeed, 0x1000 + id) || 1;

/** Is this the fixed first mission of a new save? */
export const isFirstMission = (save: Pick<SaveDataV2, 'flags'>): boolean => (save.flags.firstMission ?? 0) === 0;

/** The mission spec for the next "Einsatz starten" of a save (first mission: fixed seed) */
export function missionSpecFor(save: SaveDataV2, seed: number): MissionSpec {
  return {
    zone: DEFAULT_ZONE, mode: 'campaign', threat: Math.max(1, save.threat.cur || 1), orders: [],
    seed: isFirstMission(save) ? FIRST_MISSION_SEED : seed >>> 0 || 1,
  };
}

/** The fixed first mission (design 4.1) */
export function firstMissionGraph(spec: MissionSpec): MissionGraph {
  const nodes: MissionNode[] = FIRST_MISSION.map((r, id) => ({
    id, layer: r.layer, kind: r.kind, next: [...r.next], reward: { ...r.reward }, seed: nodeSeed(spec.seed, id),
    ...(r.script ? { script: r.script } : {}),
  }));
  return { nodes, start: 0 };
}

function preview(kind: RoomKind, rng: Rng): RewardPreview {
  switch (kind) {
    case 'elite': return { kind: 'elite' };
    case 'cache': return { kind: 'items', n: 3 };
    case 'boss': return { kind: 'boss' };
    case 'guardian': return { kind: 'legend' };
    default: {
      const k = rng.weighted<'items' | 'credits' | 'scrap'>([['items', FIGHT_PREVIEW.items], ['credits', FIGHT_PREVIEW.credits], ['scrap', FIGHT_PREVIEW.scrap]]);
      return k === 'items' ? { kind: 'items', slot: rng.pick(PREVIEW_SLOTS), n: 1 } : { kind: k };
    }
  }
}
const sameDoor = (a: MissionNode, b: { kind: RoomKind; reward: RewardPreview }): boolean =>
  a.kind === b.kind && a.reward.kind === b.reward.kind && a.reward.slot === b.reward.slot;

/**
 * Seeded graph of `rooms` steps (default MISSION_ROOMS): step 0 is one fight room, the last step one boss room, a
 * guardian room sits in the middle from GUARDIAN_FROM rooms on. Steps in between hold DOORS_PER_STEP rooms with
 * distinct kind/preview pairs. Same spec = same graph.
 */
export function buildMission(spec: MissionSpec, rooms = MISSION_ROOMS): MissionGraph {
  const rng = new Rng(streamSeed(spec.seed, 'mission'));
  const nodes: MissionNode[] = [];
  const used: Partial<Record<RoomKind, number>> = {};
  const kinds = (Object.entries(KIND_WEIGHTS) as [RoomKind, number][]).filter(([, w]) => w > 0);
  let prev: MissionNode[] = [];
  const mid = rooms >= GUARDIAN_FROM ? Math.floor(rooms / 2) : -1;
  for (let layer = 0; layer < rooms; layer++) {
    const single: RoomKind | null = layer === 0 ? 'fight' : layer === rooms - 1 ? 'boss' : layer === mid ? 'guardian' : null;
    const count = single ? 1 : rng.int(DOORS_PER_STEP[0], DOORS_PER_STEP[1]);
    const cur: MissionNode[] = [];
    for (let i = 0; i < count; i++) {
      let kind: RoomKind = single ?? 'fight';
      let reward = preview(kind, rng);
      for (let tries = 0; !single && tries < 12; tries++) {
        const pool = kinds.filter(([k]) => (used[k] ?? 0) < (KIND_MAX[k] ?? 1e9));
        kind = rng.weighted(pool);
        // no elite or cache right after the first room: room 2 may be anything but a cache
        if (layer === 1 && kind === 'cache') continue;
        reward = preview(kind, rng);
        if (!cur.some((n) => sameDoor(n, { kind, reward }))) break;
      }
      used[kind] = (used[kind] ?? 0) + 1;
      const id = nodes.length;
      const n: MissionNode = { id, layer, kind, next: [], reward, seed: nodeSeed(spec.seed, id) };
      nodes.push(n); cur.push(n);
    }
    for (const p of prev) p.next = cur.map((n) => n.id);
    prev = cur;
  }
  return { nodes, start: 0 };
}

/** Graph for a spec: the fixed first mission when `first`, else the seeded graph */
export const missionGraph = (spec: MissionSpec, first: boolean): MissionGraph => (first ? firstMissionGraph(spec) : buildMission(spec));

/** Node by id (throws on a broken graph) */
export function nodeOf(g: MissionGraph, id: number): MissionNode {
  const n = g.nodes.find((x) => x.id === id);
  if (!n) throw new Error(`mission: no node ${id}`);
  return n;
}
/** Room number for the display (1-based step) and the number of steps */
export const stepOf = (g: MissionGraph, id: number): { step: number; total: number } =>
  ({ step: nodeOf(g, id).layer + 1, total: g.nodes.reduce((m, n) => Math.max(m, n.layer), 0) + 1 });
