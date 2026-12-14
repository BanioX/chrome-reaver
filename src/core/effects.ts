/**
 * Effect engine at runtime (design 1.3): runs the CompiledEffects of a kit for one trigger.
 * Rules: conditions are flat numbers (see CompiledEffect), icd/count are runtime fields of the effect, damage from
 * an action is a proc hit (Hit.proc = 1) that fires ONLY kill and stagger triggers, and at most EFFECT_CAP actions
 * run per tick (the excess is dropped and counted). No allocation, no closures.
 * Contract stage: signatures only, the combat chain implements them.
 */
import type { World } from './world';
import type { ActorRef, CompiledEffect, Hit } from './types';

/**
 * Fire trigger `trigger` (TRIGGERS index) for the kit of `owner`.
 * - `target`: the other actor involved (hit/killed enemy, attacker on 'hurt'), ACTOR_NONE if none.
 * - `hit`: the hit that caused it (conditions read tags, ability, from, proc), or null.
 * - `x, y`: where it happened (actions spawn there).
 * Returns the number of actions executed.
 */
export function fireTrigger(w: World, trigger: number, owner: ActorRef, target: ActorRef, hit: Hit | null, x: number, y: number): number {
  void w; void trigger; void owner; void target; void hit; void x; void y;
  throw new Error('fireTrigger: not implemented');
}

/** Execute one effect action (called by fireTrigger once the condition passed) */
export function runAction(w: World, e: CompiledEffect, owner: ActorRef, target: ActorRef, x: number, y: number): void {
  void w; void e; void owner; void target; void x; void y;
  throw new Error('runAction: not implemented');
}

/** Start of a tick: reset the per-tick execution counter */
export function beginEffectTick(w: World): void {
  void w;
  throw new Error('beginEffectTick: not implemented');
}
