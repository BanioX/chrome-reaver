/**
 * Runtime baker for player looks. Incremental (a generator yields after every rendered direction), progressive
 * (base group = idle + run + aim of both halves first, then the equipped weapon's attacks, then the rest),
 * cached per half (lower key = legs; upper key = everything above the waist + weapons), so a weapon swap only
 * rebakes the upper half. No DOM: runs in Node, on the main thread (time-sliced) or in a Worker.
 *
 * Frame names: `L/<anim>/<frame>/<dir>`, `U/<anim>/<frame>/<dir>`, `B/<anim>/<frame>/<dir>` (upper back layer).
 * Points per frame, anchor-relative px: lower [waistX, waistY]; upper [waist, muzzle, tip, hand, handL, head] (x, y
 * pairs, NaN when the part is missing).
 */
import { ShelfPacker, type AtlasPage } from './pack';
import { poseInto } from './figure';
import { lowerRig, upperRig } from './skeleton';
import { LOWER_ANIMS, expand, upperAnims, type AnimDef } from './anims';
import { renderLower, renderUpper, DIRS, type HalfFrame, type Layer } from './split';
import { lowerKey, upperKey, type BodyLook } from './look';
import { weaponClassOf } from './parts/registry';

export type Half = 'L' | 'U';
export interface FrameRec { page: number; x: number; y: number; w: number; h: number; ax: number; ay: number; pts?: number[]; }
export const UPPER_PTS = ['waist', 'muzzle', 'tip', 'hand', 'handL', 'head'] as const;

export interface HalfAtlas {
  key: string;
  half: Half;
  pages: AtlasPage[];
  frames: Map<string, FrameRec>;
  /** frames per animation */
  anims: Record<string, number>;
  /** animation groups finished so far */
  groupsDone: Set<string>;
  done: boolean;
  /** ms spent baking this half */
  ms: number;
}

export interface BakeOpts {
  /** group order (default base, attack, rest) */
  order?: AnimDef['group'][];
  /** default budget for step() */
  budgetMs?: number;
  dirs?: number;
}

interface Task { half: Half; anim: string; group: AnimDef['group']; def: AnimDef; }

export interface BakeJob {
  lower: HalfAtlas;
  upper: HalfAtlas;
  /** run until the budget is used up; returns true when everything is baked */
  step(budgetMs?: number): boolean;
  /** idle + run of both halves are available */
  readonly firstPlayable: boolean;
  readonly done: boolean;
  /** rendered images so far (front + back + lower) */
  readonly images: number;
}

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function createBaker(opts: { pageW?: number; pageH?: number; lru?: number } = {}) {
  const cache = new Map<string, HalfAtlas>(); // insertion order = LRU order
  const lru = opts.lru ?? 3;
  const touch = (a: HalfAtlas) => {
    cache.delete(a.key); cache.set(a.key, a);
    for (const h of ['L', 'U'] as Half[]) {
      const keys = [...cache.keys()].filter((k) => k[0] === h);
      while (keys.length > lru) cache.delete(keys.shift()!);
    }
  };
  const newHalf = (key: string, half: Half): HalfAtlas => ({ key, half, pages: [], frames: new Map(), anims: {}, groupsDone: new Set(), done: false, ms: 0 });

  function bake(look: BodyLook, o: BakeOpts = {}): BakeJob {
    const dirs = o.dirs ?? DIRS;
    const order = o.order ?? ['base', 'attack', 'rest'];
    const lk = lowerKey(look), uk = upperKey(look);
    const lower = cache.get(lk) ?? newHalf(lk, 'L');
    const upper = cache.get(uk) ?? newHalf(uk, 'U');
    touch(lower); touch(upper);
    const uAnims = upperAnims(look.melee ? weaponClassOf(look.melee.model) : null);
    const tasks: Task[] = [];
    for (const g of order) {
      if (!lower.done) for (const [anim, def] of Object.entries(LOWER_ANIMS)) if (def.group === g) tasks.push({ half: 'L', anim, group: g, def });
      if (!upper.done) for (const [anim, def] of Object.entries(uAnims)) if (def.group === g) tasks.push({ half: 'U', anim, group: g, def });
    }
    const packers: Record<Half, ShelfPacker> = { L: new ShelfPacker(opts.pageW, opts.pageH), U: new ShelfPacker(opts.pageW, opts.pageH) };
    lower.pages = lower.done ? lower.pages : packers.L.pages;
    upper.pages = upper.done ? upper.pages : packers.U.pages;
    let images = 0;

    const put = (atlas: HalfAtlas, packer: ShelfPacker, name: string, l: Layer, pts?: number[]) => {
      const s = packer.add(l.img);
      atlas.frames.set(name, { page: s.page, x: s.x, y: s.y, w: l.img.w, h: l.img.h, ax: l.anchorX, ay: l.anchorY, pts });
      images++;
    };
    const ptsOf = (f: HalfFrame, names: readonly string[]) => names.flatMap((n) => f.points[n] ?? [NaN, NaN]);

    function* run(): Generator<void> {
      for (let ti = 0; ti < tasks.length; ti++) {
        const t = tasks[ti];
        const atlas = t.half === 'L' ? lower : upper;
        const frames = expand(t.def);
        atlas.anims[t.anim] = frames.length;
        const rig = t.half === 'L' ? lowerRig(look) : upperRig(look, t.def);
        for (let fi = 0; fi < frames.length; fi++) {
          for (let d = 0; d < dirs; d++) {
            const t0 = now();
            // the shared pose grid is overwritten by other rigs of the same size, so pose per direction batch:
            // posing is cheap (sub-ms), rendering 16 directions reuses it below
            const posed = d === 0 ? poseInto(rig, frames[fi]) : lastPosed!;
            lastPosed = posed;
            if (t.half === 'L') {
              const f = renderLower(rig, posed, d, dirs);
              put(atlas, packers.L, `L/${t.anim}/${fi}/${d}`, f, ptsOf(f, ['waist']));
            } else {
              const f = renderUpper(rig, posed, d, dirs);
              put(atlas, packers.U, `U/${t.anim}/${fi}/${d}`, f, ptsOf(f, UPPER_PTS));
              if (f.back) put(atlas, packers.U, `B/${t.anim}/${fi}/${d}`, f.back);
            }
            atlas.ms += now() - t0;
            yield;
          }
        }
        const next = tasks[ti + 1];
        if (!next || next.group !== t.group || next.half !== t.half) {
          // a group of this half is complete when no later task of the same half has the same group
          if (!tasks.slice(ti + 1).some((q) => q.half === t.half && q.group === t.group)) atlas.groupsDone.add(t.group);
        }
      }
      lower.done = true; upper.done = true;
    }
    let lastPosed: ReturnType<typeof poseInto> | null = null;
    const gen = run();
    let finished = false;
    const job: BakeJob = {
      lower, upper,
      step(budgetMs = o.budgetMs ?? 4) {
        if (finished) return true;
        const end = now() + budgetMs;
        do { if (gen.next().done) { finished = true; return true; } } while (now() < end);
        return false;
      },
      get firstPlayable() { return (lower.done || lower.groupsDone.has('base')) && (upper.done || upper.groupsDone.has('base')); },
      get done() { return finished; },
      get images() { return images; },
    };
    if (lower.done && upper.done) finished = true;
    return job;
  }
  return { bake, cache };
}

/** Bytes and dimensions of a half atlas (pages cut to their used height). */
export function atlasStats(a: HalfAtlas) {
  const dims = a.pages.map((p) => [p.w, p.used] as [number, number]);
  return { pages: dims, bytes: dims.reduce((s, [w, h]) => s + w * h * 4, 0), frames: a.frames.size };
}
