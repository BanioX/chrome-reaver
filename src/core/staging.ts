/**
 * Staging queue (design 4.4, A§6): finisher -> tear effect -> drop staging run strictly one after another, never
 * overlapping, one full-screen flash per step at most. Only the signature is staged (Teil 3.1b: every other find
 * is a plain unit and just lands): its step freezes the enemies for STAGING.sigFreeze s (camera move to the drop when no telegraph is near,
 * text "SIGNATUR GEBORGEN"). The queue only times the steps and emits fx 'stage' when a step starts; the renderer
 * draws them. Pure: no DOM.
 */
import type { World } from './world';
import type { Rarity } from './types';
import { RARITY_IDX } from './types';
import { STAGING } from '../data/balance';

export type StageKind = 'snap' | 'finisher' | 'tear' | 'signature';

export interface Stage {
  /** running number (unique per session) */
  id: number;
  kind: StageKind;
  /** duration (s) and time left */
  dur: number; left: number;
  x: number; y: number;
  rarity: Rarity | null;
  /** base id (tear, drop) or enemy id (finisher) */
  what: string;
  /** signature step: camera move allowed (no telegraph within 200 px when it started) */
  camera: boolean;
}

const DUR: Record<StageKind, number> = {
  snap: STAGING.snap, finisher: STAGING.finisher, tear: STAGING.tear, signature: STAGING.signature,
};
export class StagingQueue {
  /** waiting steps (FIFO) */
  readonly waiting: Stage[] = [];
  /** the running step, or null */
  current: Stage | null = null;
  /** steps started so far (tests, statistics) */
  started = 0;
  private next = 1;

  /** Queue one step; returns it */
  push(kind: StageKind, x: number, y: number, rarity: Rarity | null, what: string): Stage {
    const s: Stage = { id: this.next++, kind, dur: DUR[kind], left: DUR[kind], x, y, rarity, what, camera: false };
    this.waiting.push(s);
    return s;
  }
  /** A dropped item: only the signature is staged (one step that freezes the enemies) */
  pushDrop(x: number, y: number, sig: boolean, base: string): void {
    if (sig) this.push('signature', x, y, 'signature', base);
  }
  get busy(): boolean { return this.current !== null || this.waiting.length > 0; }

  /** Advance (real time, not the slowed world time); starts the next step when the running one is over */
  update(w: World, dt: number): void {
    if (this.current) {
      this.current.left -= dt;
      if (this.current.left > 0) return;
      this.current = null;
    }
    const s = this.waiting.shift();
    if (!s) return;
    this.current = s;
    this.started++;
    if (s.kind === 'signature') { w.freezeT = Math.max(w.freezeT, STAGING.sigFreeze); s.camera = !telegraphNear(w, s.x, s.y, 200); }
    w.fx.emit('stage', s.x, s.y, 0, s.dur, s.kind, s.rarity ? RARITY_IDX[s.rarity] : 0, 0, s.camera ? 1 : 0, 0, s.id);
  }
  clear(): void { this.waiting.length = 0; this.current = null; }
}

/** Any enemy winding up an attack within r of (x, y)? */
function telegraphNear(w: World, x: number, y: number, r: number): boolean {
  for (let i = 0; i < w.enemies.length; i++) {
    const e = w.enemies[i];
    if (e.alive && e.state === 'windup' && (e.x - x) ** 2 + (e.y - y) ** 2 < r * r) return true;
  }
  return false;
}
