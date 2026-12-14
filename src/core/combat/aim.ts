/**
 * Aim assist (design 2.3) as pure functions: no side effects, usable by the world, input and the bot.
 * A target qualifies inside a cone around the raw aim and within range; the score prefers small angle and distance.
 */
import type { World } from '../world';
import type { Enemy } from '../entities';
import { angDiff, dist2 } from '../math';
import { ACTOR_NONE, type ActorRef } from '../types';

const scratch = new Int32Array(512);

/**
 * Best enemy inside the cone (half-angle `cone` rad) around `ang` from (x, y) within `range` px, or ACTOR_NONE.
 * `staggerOnly` restricts to staggered enemies.
 */
export function assistTarget(w: World, x: number, y: number, ang: number, cone: number, range: number, staggerOnly = false): ActorRef {
  const n = w.nearInto(x, y, range, scratch);
  let best: Enemy | null = null, bs = 1e9;
  for (let k = 0; k < n; k++) {
    const e = w.enemies[scratch[k]];
    if (!w.targetable(e) || e.spawnT > 0.25) continue;
    if (staggerOnly && e.staggerT <= 0) continue;
    const a = Math.atan2(e.y - y, e.x - x);
    const d = Math.abs(angDiff(ang, a));
    if (d > cone) continue;
    const sc = Math.sqrt(dist2(x, y, e.x, e.y)) + d * 45 - (e.markT > 0 ? 20 : 0);
    if (sc < bs) { bs = sc; best = e; }
  }
  return best ? best.ref : ACTOR_NONE;
}

/** Direction the player is looking for assist purposes: aim if any aim/move input, else facing */
export function lookDir(w: World): number {
  const i = w.intent, p = w.player;
  return i.point || i.ax || i.ay || i.mx || i.my ? p.aim : p.face;
}

/** Melee assist target of the player (the target a melee step would lock on), scaled by the assist setting */
export function meleeTarget(w: World, range: number): ActorRef {
  if (w.assistK <= 0) return ACTOR_NONE;
  const p = w.player;
  const cone = 1.15 * (0.35 + 0.65 * w.assistK), r = range * (0.75 + 0.25 * w.assistK);
  return assistTarget(w, p.x, p.y, lookDir(w), cone, r);
}
