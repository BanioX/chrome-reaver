/**
 * Counter (design 2.4):
 * - Reflection: a melee hit frame whose arc covers an enemy projectile flips it (team 1, speed x REFLECT_SPEED_MUL,
 *   damage x counterDmg through from 'reflect', posture POSTURE_DMG.reflect), homing on its shooter only while the
 *   shooter's idx+gen still match, else along aim. Linear pass over the dense projectile list, hit frames only.
 * - Parry: a melee hit that connects with an enemy in the last `counterWindow` s of its MELEE windup cancels the
 *   attack and deals PARRY_POSTURE_MUL x posture (HF.PARRY). Unblockable attacks cannot be parried.
 */
import type { World } from '../world';
import type { Enemy } from '../entities';
import { angDiff, dist2 } from '../math';
import { ACTOR_NONE, FROM_IDX, HF } from '../types';
import { CHARGE_GAIN, POSTURE_DMG, REFLECT_HITSTOP, REFLECT_SPEED_MUL, STYLE } from '../../data/balance';
import { enemyAt } from '../actors';
import { atkOf } from '../ai';
import { gainCharge, CS_COUNTER } from './charge';
import { cancelAttack } from './posture';
import { trig, T } from './triggers';

/** Is `e` in the parry window of a parryable melee windup? */
export function parryable(w: World, e: Enemy): boolean {
  if (e.state !== 'windup' || e.boss) return false;
  const a = atkOf(e);
  if (!a || a.kind !== 'melee' || a.unblockable) return false;
  return a.windup - e.st <= w.player.stats.counterWindow;
}

/** The parry itself (call after the hit that carried HF.PARRY landed) */
export function parry(w: World, e: Enemy): void {
  const p = w.player;
  cancelAttack(w, e);
  p.parries++;
  p.style += STYLE.parry;
  gainCharge(w, CHARGE_GAIN.parry, CS_COUNTER);
  w.hitstop = Math.max(w.hitstop, 0.08);
  w.fx.emit('parry', e.x, e.y, Math.atan2(e.y - p.y, e.x - p.x), 0, e.def.id, 0, e.z + 8, 0, 0, e.idx);
  trig(w, T.counter, e.ref, null, e.x, e.y);
}

/**
 * Reflect enemy projectiles inside the arc (half-angle `half` rad, `range` px) around the player's facing.
 * Returns the number reflected. Charge +CHARGE_GAIN.reflect each, at most reflectSwingMax per swing.
 */
export function reflectArc(w: World, range: number, half: number, full: boolean): number {
  const p = w.player, pool = w.projPool, it = pool.items, act = pool.act;
  let n = 0;
  for (let k = 0; k < pool.n; k++) {
    const q = it[act[k]];
    if (!q.alive || q.team !== 0 || q.kind === 'laser') continue;
    const rr = range + q.r + p.r;
    if (dist2(p.x, p.y, q.x, q.y) > rr * rr) continue;
    if (!full && Math.abs(angDiff(p.face, Math.atan2(q.y - p.y, q.x - p.x))) > half + 0.25) continue;
    q.team = 1; q.kind = 'reflect'; q.from = FROM_IDX.reflect; q.t = 0; q.life = Math.max(q.life, 1.2);
    q.posture = POSTURE_DMG.reflect; q.flags = HF.UNBLOCKABLE; q.nHit = 0; q.pierce = 0;
    const sp = Math.hypot(q.vx, q.vy) * REFLECT_SPEED_MUL;
    const shooter = enemyAt(w, q.owner);
    q.home = shooter ? q.owner : ACTOR_NONE;
    const a = shooter ? Math.atan2(shooter.y - q.y, shooter.x - q.x) : p.aim;
    q.vx = Math.cos(a) * sp; q.vy = Math.sin(a) * sp;
    n++;
    p.reflects++;
    w.fx.emit('reflect', q.x, q.y, a, 0, '', 0, q.z);
    if (p.swingReflect < CHARGE_GAIN.reflectSwingMax) {
      const add = Math.min(CHARGE_GAIN.reflect, CHARGE_GAIN.reflectSwingMax - p.swingReflect);
      p.swingReflect += add;
      gainCharge(w, add, CS_COUNTER);
    }
    trig(w, T.reflect, q.owner, null, q.x, q.y);
  }
  if (n > 0) { w.hitstop = Math.max(w.hitstop, REFLECT_HITSTOP); p.style += STYLE.reflect; }
  return n;
}
