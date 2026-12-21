/**
 * Runtime look atlas (design 3.5): the small interface the renderer uses. No Phaser, no DOM beyond Worker and
 * requestAnimationFrame (both optional).
 *
 *   const atlas = new LookAtlas({ onPage, onReady, onEvict });
 *   atlas.adopt(starterMetas);              // sets whose pages are already loaded as textures (build-time starter)
 *   atlas.request(kit.look, 'melee');       // bake in the Worker; the old look stays current until the new is ready
 *   const cur = atlas.current;              // { look, key, sets } - what to draw now
 *   const f = atlas.frame(cur, 'lower', 'run/3/5');      // BodyFrame: page, rect, anchor, waist, grip, use
 *   textureKey(cur.sets.lower!.key, f.p)    // texture of that page
 *
 * Pages arrive through onPage as RGBA bytes (at most 1024 x 1024); the renderer uploads them (one page per frame is
 * enough) under textureKey(setKey, page). A look switches (onReady) only when lower, both stance sets and the weapon
 * sets are resident; the full set may arrive later: until then `frame()` falls back to the previous look's full set.
 * Resident: the current look and the one in transition; everything else is evicted (onEvict: drop its textures).
 * Main-thread fallback: when the Worker fails or does not answer within 2 s, sets are baked sliced over animation
 * frames (one image at a time within a small budget).
 */
import { bakeSteps, setKey, setsFor, type BakedSet, type BodyFrame, type SetId, type SetMeta } from './bake';
import { hash, lookKey, type BodyLook } from './look';
import { meleeClass, rangedClass } from './look';

export interface PageMsg { setKey: string; page: number; w: number; h: number; data: Uint8ClampedArray }
export interface AtlasEvents {
  onPage?(p: PageMsg): void;
  onReady?(look: ResolvedLook): void;
  onEvict?(setKey: string, pages: number): void;
}
export interface AtlasOpts extends AtlasEvents {
  /** factory of the module Worker; null or a throw = main-thread baking */
  worker?: (() => Worker) | null;
  /** budget per animation frame of the main-thread fallback (ms) */
  budgetMs?: number;
}
/** Role of a set inside a look. */
export type Role = 'lower' | 'melee' | 'ranged' | 'meleeAct' | 'rangedAct' | 'full' | 'wMelee' | 'wRanged' | 'trophy';
export interface ResolvedLook {
  look: BodyLook;
  key: string;
  sets: Partial<Record<Role, SetMeta>>;
}

/** public/assets/gen/look.json: the starter look baked at build time (pages look<N>.png, listed per set). */
export interface StarterAtlas { sig: string; key: string; look: BodyLook; sets: (SetMeta & { files: string[] })[] }

/** The module Worker of the baker (Vite bundles it as its own chunk). Pass as `worker` to LookAtlas. */
export function createBakeWorker(): Worker {
  return new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
}

export const textureKey = (setKey: string, page: number): string => `look:${hash(setKey)}:${page}`;

export function rolesOf(look: BodyLook): Record<Role, SetId | null> {
  const m = `melee:${meleeClass(look.melee)}` as const, r = `ranged:${rangedClass(look.ranged)}` as const;
  return {
    lower: 'lower', melee: m, ranged: r, meleeAct: `${m}+`, rangedAct: `${r}+`, full: 'full',
    wMelee: look.melee ? 'wpn:melee' : null, wRanged: look.ranged ? 'wpn:ranged' : null, trophy: 'wpn:trophy',
  };
}
/** roles a look needs to switch (stand and run of both stances, weapons); the others follow */
const READY_ROLES: Role[] = ['lower', 'melee', 'ranged', 'wMelee', 'wRanged'];
/** roles that fall back to the previous look's own set until their own is baked */
const LATE_ROLES: Role[] = ['meleeAct', 'rangedAct', 'full'];

interface Pending { id: number; look: BodyLook; key: string; sets: SetId[] }

export class LookAtlas {
  private sets = new Map<string, SetMeta>();
  private cur: ResolvedLook | null = null;
  private prev: ResolvedLook | null = null;
  private pending: Pending | null = null;
  /** look being baked (stays after the switch until its full set is done) */
  private job: Pending | null = null;
  private worker: Worker | null = null;
  private workerOk = false;
  private nextId = 1;
  private gen: { p: Pending; set: SetId; it: Generator<void, BakedSet> } | null = null;
  private queue: SetId[] = [];
  private fallback = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private o: AtlasOpts = {}) {
    if (o.worker) {
      try {
        const w = o.worker();
        this.worker = w;
        w.onmessage = (e) => this.onMsg(e.data);
        w.onerror = () => this.toFallback();
        this.timer = setTimeout(() => { if (!this.workerOk) this.toFallback(); }, 2000);
      } catch { this.fallback = true; }
    } else this.fallback = true;
  }

  get current(): ResolvedLook | null { return this.cur; }
  /** true while a requested look is not yet current */
  get busy(): boolean { return !!this.pending; }
  /** true while any set is still being baked (also the late full set of the current look) */
  get baking(): boolean { return !!this.job || !!this.pending; }
  get usesWorker(): boolean { return !!this.worker && !this.fallback; }

  /** Register sets whose pages are already uploaded (e.g. the build-time starter atlas). */
  adopt(metas: SetMeta[]): void { for (const m of metas) this.sets.set(m.key, m); }

  /** Is everything of this look resident? */
  has(look: BodyLook): boolean { return this.missing(look).length === 0; }

  /** Request a look. The previous look stays current until the new one is ready. */
  request(look: BodyLook, active: 'melee' | 'ranged' = 'melee'): void {
    const key = lookKey(look);
    if (this.cur?.key === key && !this.pending) return;
    if (this.pending?.key === key) return;
    if (this.job) this.cancel(this.job);
    const order = setsFor(look, active);
    const need = order.filter((s) => !this.sets.has(setKey(look, s)));
    const p: Pending = { id: this.nextId++, look, key, sets: need };
    this.pending = p;
    this.check();
    if (!need.length) return;
    this.job = p;
    if (this.fallback) { this.queue = [...need]; this.gen = null; this.schedule(); }
    else this.worker!.postMessage({ t: 'bake', id: p.id, look, sets: need });
  }

  /** Frame of a role in a resolved look (full falls back to the previous look's full set). */
  frame(r: ResolvedLook, role: Role, name: string): (BodyFrame & { set: SetMeta }) | undefined {
    let s = r.sets[role];
    if (!s && role === 'full' && this.prev) s = this.prev.sets.full;
    const f = s?.frames[name];
    return f && s ? { ...f, set: s } : undefined;
  }

  private resolve(look: BodyLook, prev: ResolvedLook | null = null): ResolvedLook {
    const roles = rolesOf(look), sets: ResolvedLook['sets'] = {};
    const pr = prev ? rolesOf(prev.look) : null;
    for (const [role, id] of Object.entries(roles) as [Role, SetId | null][]) {
      let m = id ? this.sets.get(setKey(look, id)) : undefined;
      // late roles: the previous look's own set (never a set it borrowed itself, that one may be evicted)
      if (!m && prev && pr && LATE_ROLES.includes(role)) { const pid = pr[role]; m = pid ? this.sets.get(setKey(prev.look, pid)) : undefined; }
      if (m) sets[role] = m;
    }
    return { look, key: lookKey(look), sets };
  }

  private missing(look: BodyLook): SetId[] {
    return setsFor(look).filter((s) => !this.sets.has(setKey(look, s)));
  }

  private accept(s: BakedSet): void {
    const meta: SetMeta = { key: s.key, set: s.set, kind: s.kind, dirs: s.dirs, anims: s.anims, frames: s.frames, pages: s.pages, res: s.res };
    if (!this.sets.has(s.key)) s.pixels.forEach((data, i) => this.o.onPage?.({ setKey: s.key, page: i, w: s.pages[i].w, h: s.pages[i].h, data }));
    this.sets.set(s.key, meta);
    this.check();
    if (this.cur && !this.pending) this.cur = this.resolve(this.cur.look, this.prev); // late sets
  }

  /** Switch when the ready roles of the pending look are resident. */
  private check(): void {
    const p = this.pending;
    if (!p) return;
    const roles = rolesOf(p.look);
    if (READY_ROLES.some((role) => roles[role] && !this.sets.has(setKey(p.look, roles[role]!)))) return;
    if (this.cur && this.cur.key !== p.key) this.prev = this.cur;
    const r = this.resolve(p.look, this.prev);
    this.cur = r;
    this.pending = null;
    this.evict();
    this.o.onReady?.(r);
  }

  private evict(): void {
    const keep = new Set<string>();
    for (const r of [this.cur, this.prev]) if (r) for (const s of setsFor(r.look)) keep.add(setKey(r.look, s));
    if (this.pending) for (const s of setsFor(this.pending.look)) keep.add(setKey(this.pending.look, s));
    for (const [k, m] of this.sets) if (!keep.has(k) && m.pages.length) { this.sets.delete(k); this.o.onEvict?.(k, m.pages.length); }
  }

  private cancel(p: Pending): void {
    if (this.worker && !this.fallback) this.worker.postMessage({ t: 'cancel', id: p.id });
    this.queue = []; this.gen = null;
  }

  private onMsg(m: { t: string; id?: number; set?: BakedSet; msg?: string }): void {
    if (m.t === 'hello') { this.workerOk = true; if (this.timer) clearTimeout(this.timer); return; }
    if (m.t === 'set' && m.set) this.accept(m.set);
    else if (m.t === 'done') { if (this.job?.id === m.id) this.job = null; }
    else if (m.t === 'error') this.toFallback();
  }

  private toFallback(): void {
    if (this.fallback) return;
    this.fallback = true;
    try { this.worker?.terminate(); } catch { /* gone */ }
    this.worker = null;
    const p = this.job;
    if (p) { this.queue = p.sets.filter((s) => !this.sets.has(setKey(p.look, s))); this.gen = null; this.schedule(); }
  }

  private schedule(): void {
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f: () => void) => setTimeout(f, 16);
    raf(() => this.slice());
  }

  /** Main-thread fallback: bake within the budget, then wait for the next animation frame. */
  private slice(): void {
    const p = this.job;
    if (!p) return;
    const end = now() + (this.o.budgetMs ?? 4);
    while (now() < end) {
      if (!this.gen) {
        const set = this.queue.shift();
        if (!set) { this.job = null; return; }
        if (this.sets.has(setKey(p.look, set))) continue;
        this.gen = { p, set, it: bakeSteps(p.look, set) };
      }
      const r = this.gen.it.next();
      if (r.done) { this.gen = null; this.accept(r.value); if (this.job !== p) return; }
    }
    this.schedule();
  }
}
const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());
