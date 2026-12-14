/**
 * Call sites of the effect engine (design 1.3). `trig` is the ONLY way the world fires a trigger of the player's
 * kit: it costs one array length check when no effect listens (the common case), so call it freely. The effect
 * runtime (src/core/effects.ts, next stage) does the rest. Proc hits (Hit.proc = 1) fire only kill and stagger.
 */
import type { World } from '../world';
import { ACTOR_PLAYER, TRIGGERS, type ActorRef, type Hit, type Trigger } from '../types';
import { fireTrigger } from '../effects';

function idx(): Readonly<Record<Trigger, number>> {
  const o = {} as Record<Trigger, number>;
  TRIGGERS.forEach((t, i) => { o[t] = i; });
  return o;
}
/** TRIGGERS index per trigger name */
export const T = idx();

/** Fire trigger `t` (T.xxx) of the player's kit; respects the proc rule */
export function trig(w: World, t: number, target: ActorRef, hit: Hit | null, x: number, y: number): void {
  const list = w.player.kit.effects[t];
  if (!list || list.length === 0) return;
  if (hit && hit.proc === 1 && t !== T.kill && t !== T.stagger) return;
  fireTrigger(w, t, ACTOR_PLAYER, target, hit, x, y);
}
