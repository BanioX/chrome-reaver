/**
 * Edge latch (pure, no DOM): presses and releases stay pending until a frame has run at least one logic tick,
 * then they are cleared. A display faster than the 60 Hz logic runs frames without a tick; an edge polled on such a
 * frame must still reach exactly one tick (lead fact F3). Held states are live at all times.
 * `take` is for actions that act on the frame and not in a tick (pause, debug, target swipe): once per press.
 */
export class EdgeLatch<K> {
  private readonly down = new Set<K>();
  private readonly pressed = new Set<K>();
  private readonly released = new Set<K>();
  private readonly taken = new Set<K>();

  /** a key went down (a repeated down without release is ignored) */
  press(k: K): void {
    if (this.down.has(k)) return;
    this.down.add(k);
    this.pressed.add(k);
  }
  /** a key went up (ignored when it was not down) */
  release(k: K): void {
    if (!this.down.delete(k)) return;
    this.released.add(k);
  }
  held(k: K): boolean { return this.down.has(k); }
  /** pressed since the last consumed frame */
  hit(k: K): boolean { return this.pressed.has(k); }
  /** released since the last consumed frame */
  rel(k: K): boolean { return this.released.has(k); }
  /** true once per press, for actions handled on the frame (pause, debug) */
  take(k: K): boolean {
    if (!this.pressed.has(k) || this.taken.has(k)) return false;
    this.taken.add(k);
    return true;
  }
  /** end of a frame: edges are cleared only when the frame consumed them (ran a tick, or flushes while paused) */
  endFrame(consumed: boolean): void {
    if (!consumed) return;
    this.pressed.clear(); this.released.clear(); this.taken.clear();
  }
  /** focus lost: every held key counts as released */
  releaseAll(): void { for (const k of this.down) this.released.add(k); this.down.clear(); }
  reset(): void { this.down.clear(); this.pressed.clear(); this.released.clear(); this.taken.clear(); }
}
