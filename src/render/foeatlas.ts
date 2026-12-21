/**
 * Runtime atlas of the humanoid KILN units (E-083): their sets are baked like Null's (src/art/foebake.ts, in its own
 * module Worker of the baker; sliced on the main thread when no Worker runs), cached per combination of kind,
 * variant and torn parts (in memory and in IndexedDB), uploaded at most one page every FOE_BAKE.uploadGap frames and
 * evicted by least recent use above FOE_BAKE.mib MiB (never a set drawn in the last FOE_BAKE.keepMs ms).
 *
 *   const s = foeAtlas()?.get(req, pri);   // SetMeta when resident (marks it used), else null and requested
 *   textureKey(s.key, f.p)                 // texture of a frame's page; frame names as in the set
 *
 * Until a set is resident the unit is drawn from the cast atlas (build time), so nothing ever pops out.
 */
import type Phaser from 'phaser';
import { createBakeWorker, textureKey } from '../art/atlas';
import type { BakedSet, SetMeta } from '../art/bake';
import { bakeFoeSteps, foeSetKey, type FoeReq } from '../art/foebake';
import { FOE_BAKE } from '../data/figures';

/** a request lapses when nobody asked again for this long (ms): a drawn unit asks every frame, a prefetch once */
const ASK_DRAWN = 1000, ASK_PREFETCH = 8000;
/** a set not drawn for this long (ms) gives way to a unit on screen that waits for its own */
const KEEP_NOW = 1000;
/** after a refused request (budget full of sets in use), wait this long before looking for room again (ms) */
const REFUSE_WAIT = 400;
/** ms the Worker has to say hello before the main thread bakes */
const HELLO_MS = 2000;

/** Priority of a request: lower is sooner */
export const PRI = { now: 0, soon: 1, later: 2 } as const;

interface Entry { meta: SetMeta; bytes: number; last: number }
interface Incoming { meta: SetMeta; pixels: Uint8ClampedArray[]; bitmaps: ImageBitmap[] | null; next: number; bytes: number }
interface Want { req: FoeReq; pri: number; seq: number; until: number }

const bytesOf = (m: SetMeta): number => m.pages.reduce((a, p) => a + p.w * p.h * 4, 0);

export class FoeAtlas {
  private sets = new Map<string, Entry>();
  private incoming = new Map<string, Incoming>();
  private wanted = new Map<string, Want>();
  /** key of the set the Worker (or the main-thread slice) bakes now */
  private busy: string | null = null;
  private busyId = 0;
  private worker: Worker | null = null;
  private workerOk = false;
  private fallback = false;
  private gen: { key: string; it: Generator<void, BakedSet> } | null = null;
  private seq = 0;
  private nextId = 1;
  private now = 0;
  private waitUntil = 0;
  /** frames until the next page may go to the GPU */
  private gap = 0;
  /** counters for tests and the F3 display */
  readonly stats = { baked: 0, uploaded: 0, evicted: 0, refused: 0 };

  constructor(private tm: Phaser.Textures.TextureManager | null, worker: (() => Worker) | null) {
    if (worker) {
      try {
        const w = worker();
        this.worker = w;
        w.onmessage = (e) => this.onMsg(e.data);
        w.onerror = () => this.toFallback();
        setTimeout(() => { if (!this.workerOk) this.toFallback(); }, HELLO_MS);
      } catch { this.fallback = true; }
    } else this.fallback = true;
  }

  /** MiB resident and on the way */
  get mib(): number {
    let b = 0;
    for (const e of this.sets.values()) b += e.bytes;
    for (const e of this.incoming.values()) b += e.bytes;
    return b / 2 ** 20;
  }
  get residentCount(): number { return this.sets.size; }
  get pending(): number { return this.wanted.size + (this.busy ? 1 : 0) + this.incoming.size; }

  /** The set when resident (marks it used now); otherwise null, and the set is requested at this priority. */
  get(req: FoeReq, pri: number = PRI.now): SetMeta | null {
    const key = foeSetKey(req);
    const e = this.sets.get(key);
    if (e) { e.last = this.now; return e.meta; }
    this.want(key, req, pri, ASK_DRAWN);
    return null;
  }

  /** Ask for a set without drawing it (prefetch). */
  prefetch(req: FoeReq, pri: number): void {
    const key = foeSetKey(req);
    if (!this.sets.has(key)) this.want(key, req, pri, ASK_PREFETCH);
  }

  has(req: FoeReq): boolean { return this.sets.has(foeSetKey(req)); }

  private want(key: string, req: FoeReq, pri: number, ask: number): void {
    if (this.incoming.has(key) || this.busy === key) return;
    const w = this.wanted.get(key);
    if (w) { if (pri < w.pri) w.pri = pri; w.until = Math.max(w.until, this.now + ask); return; }
    // a copy: callers pass one reused request object (no allocation per drawn unit)
    this.wanted.set(key, { req: { ...req }, pri, seq: this.seq++, until: this.now + ask });
  }

  /** Once per frame: upload pages, evict, start the next bake. `now` in ms. */
  tick(now: number): void {
    this.now = now;
    this.upload();
    if (!this.busy) this.startNext();
    if (this.fallback && this.gen) this.slice();
  }

  private upload(): void {
    if (this.gap > 0) { this.gap--; return; }
    let n = 1;
    for (const [key, inc] of this.incoming) {
      const total = inc.meta.pages.length;
      while (n > 0 && inc.next < total) {
        const i = inc.next++, pg = inc.meta.pages[i];
        if (inc.bitmaps) this.uploadBitmap(textureKey(key, i), inc.bitmaps[i]);
        else this.uploadPage(textureKey(key, i), pg.w, pg.h, inc.pixels[i]);
        this.stats.uploaded++;
        this.gap = FOE_BAKE.uploadGap - 1;
        n--;
      }
      if (inc.next >= total) {
        this.frameSet(inc.meta);
        this.incoming.delete(key);
        this.sets.set(key, { meta: inc.meta, bytes: inc.bytes, last: this.now });
      }
      if (n <= 0) break;
    }
  }

  private uploadBitmap(key: string, bmp: ImageBitmap): void {
    const tm = this.tm;
    if (!tm) return;
    if (tm.exists(key)) tm.remove(key);
    tm.addImage(key, bmp as unknown as HTMLImageElement);
  }

  private uploadPage(key: string, w: number, h: number, data: Uint8ClampedArray): void {
    const tm = this.tm;
    if (!tm || typeof document === 'undefined') return;
    if (tm.exists(key)) tm.remove(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data.buffer, data.byteOffset, w * h * 4), w, h), 0, 0);
    tm.addCanvas(key, c);
  }

  private frameSet(m: SetMeta): void {
    const tm = this.tm;
    if (!tm) return;
    const tex: (Phaser.Textures.Texture | null)[] = m.pages.map((_p, i) => (tm.exists(textureKey(m.key, i)) ? tm.get(textureKey(m.key, i)) : null));
    for (const name in m.frames) {
      const f = m.frames[name], t = tex[f.p];
      if (!t || t.has(name)) continue;
      const w = Math.max(1, f.w), h = Math.max(1, f.h), fr = t.add(name, 0, f.x, f.y, w, h);
      // the anchor as the frame's pivot (as the cast atlas): every image that takes this frame stands on it
      if (fr) { fr.customPivot = true; fr.pivotX = f.ax / w; fr.pivotY = f.ay / h; }
    }
  }

  /**
   * Room for `bytes` more: evict sets not drawn lately, oldest first. False when the budget stays exceeded. A unit on
   * screen waiting for its set (PRI.now) may take the place of any set not drawn for KEEP_NOW ms; a prefetch only of
   * sets not drawn for FOE_BAKE.keepMs.
   */
  private room(bytes: number, pri: number): boolean {
    const keep = pri === PRI.now ? KEEP_NOW : FOE_BAKE.keepMs;
    const cap = FOE_BAKE.mib * 2 ** 20;
    let used = this.mib * 2 ** 20;
    if (used + bytes <= cap) return true;
    const old = [...this.sets.entries()].filter(([, e]) => this.now - e.last > keep).sort((a, b) => a[1].last - b[1].last);
    for (const [key, e] of old) {
      this.evict(key, e);
      used -= e.bytes;
      if (used + bytes <= cap) return true;
    }
    return false;
  }

  private evict(key: string, e: Entry): void {
    this.sets.delete(key);
    this.stats.evicted++;
    const tm = this.tm;
    if (tm) for (let i = 0; i < e.meta.pages.length; i++) { const tk = textureKey(key, i); if (tm.exists(tk)) tm.remove(tk); }
  }

  private startNext(): void {
    if (!this.wanted.size || this.now < this.waitUntil) return;
    let best: [string, Want] | null = null;
    for (const kv of this.wanted) if (kv[1].until < this.now) this.wanted.delete(kv[0]);
    for (const kv of this.wanted) if (!best || kv[1].pri < best[1].pri || (kv[1].pri === best[1].pri && kv[1].seq < best[1].seq)) best = kv;
    if (!best) return;
    const [key, w] = best;
    this.wanted.delete(key);
    // a set of about 5 MiB: is there room for it? (prefetches give way; a drawn unit keeps its cast image)
    if (!this.room(5 * 2 ** 20, w.pri)) { this.stats.refused++; this.waitUntil = this.now + REFUSE_WAIT; if (w.pri === PRI.now) this.wanted.set(key, { ...w, seq: this.seq++ }); return; }
    this.busy = key;
    if (this.fallback) this.gen = { key, it: bakeFoeSteps(w.req) };
    else { this.busyId = this.nextId++; this.worker!.postMessage({ t: 'foe', id: this.busyId, req: w.req }); }
  }

  private accept(s: BakedSet, bitmaps: ImageBitmap[] | null = null): void {
    if (this.sets.has(s.key) || this.incoming.has(s.key)) return;
    const meta: SetMeta = { key: s.key, set: s.set, kind: s.kind, dirs: s.dirs, anims: s.anims, frames: s.frames, pages: s.pages, res: s.res ?? 1 };
    this.stats.baked++;
    this.incoming.set(s.key, { meta, pixels: s.pixels, bitmaps, next: 0, bytes: bytesOf(meta) });
  }

  private onMsg(m: { t: string; id?: number; set?: BakedSet; bitmaps?: ImageBitmap[] }): void {
    if (m.t === 'hello') { this.workerOk = true; return; }
    if (m.t === 'set' && m.set) this.accept(m.set, m.bitmaps?.length === m.set.pages.length ? m.bitmaps : null);
    else if (m.t === 'done') { if (m.id === this.busyId) this.busy = null; }
    else if (m.t === 'error') this.toFallback();
  }

  private toFallback(): void {
    if (this.fallback) return;
    this.fallback = true;
    try { this.worker?.terminate(); } catch { /* gone */ }
    this.worker = null;
    this.busy = null;
  }

  /** Main-thread bake within the budget of this frame. */
  private slice(): void {
    const g = this.gen!;
    const end = performance.now() + FOE_BAKE.budgetMs;
    while (performance.now() < end) {
      const r = g.it.next();
      if (r.done) { this.gen = null; this.busy = null; this.accept(r.value); return; }
    }
  }
}

let atlas: FoeAtlas | null = null;

/** Boot: the one game-wide atlas of the units (its textures live in the game's texture manager). */
export function initFoeAtlas(game: Phaser.Game): FoeAtlas {
  if (atlas) return atlas;
  let worker: (() => Worker) | null = null;
  try { worker = typeof Worker !== 'undefined' ? createBakeWorker : null; } catch { worker = null; }
  atlas = new FoeAtlas(game.textures, worker);
  // tests and the F3 display: window.reaver.foes (state of the bake, MiB, counters)
  if (typeof window !== 'undefined') { const w = window as unknown as { reaver?: Record<string, unknown> }; w.reaver = Object.assign(w.reaver ?? {}, { foes: atlas }); }
  return atlas;
}
export const foeAtlas = (): FoeAtlas | null => atlas;
