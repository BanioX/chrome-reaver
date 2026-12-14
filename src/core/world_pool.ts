/**
 * Fixed pool with a free list and a dense active list (design 8). Objects are preallocated; `alloc` pops a free
 * slot in O(1), the hot paths iterate only `act[0..n)`. Code may set `alive = false` anywhere: the slot returns to
 * the free list at the next `compact()` (called once per step before the updates), so a slot is never reused in
 * the tick it died in and iteration order stays stable inside a step.
 */
export interface Pooled { alive: boolean }

export class Pool<T extends Pooled> {
  readonly items: T[] = [];
  /** dense list of slot indices (alive or died this step) */
  readonly act: Int32Array;
  n = 0;
  private readonly free: Int32Array;
  private nFree: number;
  constructor(readonly cap: number, make: (i: number) => T) {
    this.act = new Int32Array(cap);
    this.free = new Int32Array(cap);
    for (let i = 0; i < cap; i++) { this.items.push(make(i)); this.free[i] = cap - 1 - i; }
    this.nFree = cap;
  }
  /** Free slot (caller sets alive = true) or null when full */
  alloc(): T | null {
    if (this.nFree === 0) return null;
    const i = this.free[--this.nFree];
    this.act[this.n++] = i;
    return this.items[i];
  }
  /** Return dead slots to the free list (swap-remove, keeps no order guarantee across steps) */
  compact(): void {
    const a = this.act, it = this.items;
    for (let k = 0; k < this.n; k++) {
      const i = a[k];
      if (!it[i].alive) { a[k] = a[--this.n]; this.free[this.nFree++] = i; k--; }
    }
  }
  /** Number of free slots (dead-but-uncompacted slots are not counted) */
  get freeCount(): number { return this.nFree; }
  /** Kill everything and reset the lists */
  clear(): void {
    for (const x of this.items) x.alive = false;
    this.n = 0;
    for (let i = 0; i < this.cap; i++) this.free[i] = this.cap - 1 - i;
    this.nFree = this.cap;
  }
}
