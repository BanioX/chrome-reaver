/**
 * Baker benchmark shared by Node, the browser main thread and the Worker: full look bake (progressive), first
 * playable, upper-only rebake after a weapon swap, atlas stats, and an extrapolation to the full planned set.
 */
import { createBaker, atlasStats } from './baker';
import { look } from './looks';
import { LOWER_ANIMS, expand, upperAnims } from './anims';

/** Planned full set per half (design 3.4), frames per animation incl. in-betweens like the base build (SUB). */
export const PLANNED = {
  lower: { idle: 4, run: 8, stance: 1, dash: 2, air: 2, hurt: 1, death: 3 },
  upper: { idle: 4, runArms: 8, aim: 1, shoot: 3, atk1: 5, atk2: 5, atk3: 5, atk4: 5, atk5: 5, heavyCharge: 2, heavy: 5, launch: 3, air: 3, slam: 3, dash: 1, hurt: 1, death: 3, finisher: 4, cast: 2 },
};
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

export interface BenchResult {
  spikeFrames: { lower: number; upper: number; upperBackLayers: number; dirs: number };
  coldMs: number; totalMs: number; firstPlayableMs: number; upperRebakeMs: number;
  msPerImage: { lower: number; upper: number };
  plannedFrames: { lower: number; upper: number };
  plannedMs: { full: number; upperOnly: number };
  atlas: { lower: ReturnType<typeof atlasStats>; upper: ReturnType<typeof atlasStats>; upperSwap: ReturnType<typeof atlasStats> };
  pages?: { lower: import('./pack').AtlasPage[]; upper: import('./pack').AtlasPage[] };
}

export function runBench(budgetMs = 1e9, keepPages = false): BenchResult {
  const baker = createBaker();
  const l = look('nivex', 'blade', 'pulse');
  // cold bake (first bake in this thread: JIT, rotation maps, part builds) on a different look, measured
  const tc = performance.now();
  const w = createBaker().bake(look('ferrox', 'blade', 'pulse'));
  while (!w.step(1e9));
  const coldMs = performance.now() - tc;
  const t0 = performance.now();
  const job = baker.bake(l, { budgetMs });
  let firstPlayableMs = -1;
  while (!job.step()) if (firstPlayableMs < 0 && job.firstPlayable) firstPlayableMs = performance.now() - t0;
  const totalMs = performance.now() - t0;
  if (firstPlayableMs < 0) firstPlayableMs = totalMs;
  // weapon swap: same body, other melee weapon -> only the upper half is rebaked
  const t1 = performance.now();
  const swap = baker.bake({ ...l, melee: { model: 'hammer', maker: 'nivex', rarity: 'rare' } }, { budgetMs });
  while (!swap.step());
  const upperRebakeMs = performance.now() - t1;
  if (!swap.lower.done || swap.lower !== job.lower) throw new Error('lower half was not reused');

  const lowerFrames = Object.values(LOWER_ANIMS).reduce((s, d) => s + expand(d).length, 0) * 16;
  const upperFrames = Object.values(upperAnims('blade')).reduce((s, d) => s + expand(d).length, 0) * 16;
  const back = [...job.upper.frames.keys()].filter((k) => k.startsWith('B/')).length;
  const msL = job.lower.ms / lowerFrames, msU = job.upper.ms / upperFrames;
  const pl = sum(PLANNED.lower) * 16, pu = sum(PLANNED.upper) * 16;
  return {
    spikeFrames: { lower: lowerFrames, upper: upperFrames, upperBackLayers: back, dirs: 16 },
    coldMs, totalMs, firstPlayableMs, upperRebakeMs,
    msPerImage: { lower: msL, upper: msU },
    plannedFrames: { lower: pl, upper: pu },
    plannedMs: { full: pl * msL + pu * msU, upperOnly: pu * msU },
    atlas: { lower: atlasStats(job.lower), upper: atlasStats(job.upper), upperSwap: atlasStats(swap.upper) },
    pages: keepPages ? { lower: job.lower.pages, upper: job.upper.pages } : undefined,
  };
}
