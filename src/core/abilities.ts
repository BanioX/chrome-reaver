/**
 * Ability executors (design 1.4): TEAM-AGNOSTIC. The player, bosses (their own signature), bounties and hacked
 * enemies call the same `cast`; stats come from `casterStats(w, caster)`. Enemy telegraphs wrap executor calls.
 * Contract stage: signatures only, the combat chain implements them.
 */
import type { World } from './world';
import type { ActorRef, CompiledAbility, Stats } from './types';

/**
 * Cast `ability` for `caster` on `team` (1 = player side) toward the aim point (ax, ay) in world px.
 * Does NOT check cooldown or charge (the caller owns those); applies the lock to the caster.
 * Returns false when the caster cannot act (dead, stale ref).
 */
export function cast(w: World, caster: ActorRef, team: 0 | 1, ability: CompiledAbility, ax: number, ay: number): boolean {
  void w; void caster; void team; void ability; void ax; void ay;
  throw new Error('cast: not implemented');
}

/** Stats of any caster: the player's kit stats (+ buffs) or an enemy's stat block. Returns a shared record: read, never keep. */
export function casterStats(w: World, caster: ActorRef): Stats {
  void w; void caster;
  throw new Error('casterStats: not implemented');
}

/** Per-tick update of running abilities (channels, follow-ups `then`, delayed stages) */
export function updateAbilities(w: World, dt: number): void {
  void w; void dt;
  throw new Error('updateAbilities: not implemented');
}
