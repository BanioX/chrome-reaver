/**
 * Posture and stagger (design 2.5): every hit adds posture; a full meter staggers the enemy (state `stagger`,
 * staggerT > 0), the meter restarts at 0 with a higher max. After POSTURE_REGEN_DELAY s without posture damage it
 * drains. Finishable = staggered, nothing else. Also the per-tick pool upkeep of enemies (shield regeneration).
 */
import type { World } from '../world';
import type { Enemy } from '../entities';
import type { Hit } from '../types';
import { STATUS_IDX } from '../types';
import { ENEMY_SHIELD, POSTURE_GROWTH, POSTURE_REGEN, POSTURE_REGEN_DELAY, STAGGER_SLOWMO, STAGGER_T, STAGGER_T_BOSS } from '../../data/balance';
import { requestSlow } from './slowmo';
import { trig, T } from './triggers';

const CONC = STATUS_IDX.concussion;

/** Add posture `v` to `e` (already multiplied by the attacker's stats). Returns 1 when this hit staggered it. */
export function addPosture(w: World, e: Enemy, v: number, h: Hit | null): number {
  if (e.postureMax <= 0 || e.staggerT > 0 || v <= 0) return 0;
  e.posture += v;
  e.postureT = 0;
  if (e.posture < e.postureMax) return 0;
  stagger(w, e, h);
  return 1;
}

/** Break the posture: stagger state, meter restarts with a higher max, the running attack is cancelled */
export function stagger(w: World, e: Enemy, h: Hit | null): void {
  e.staggerT = e.boss ? STAGGER_T_BOSS : STAGGER_T;
  e.staggers++;
  e.posture = 0;
  e.postureMax = e.postureBase * (1 + POSTURE_GROWTH * e.staggers);
  cancelAttack(w, e);
  const p = w.player;
  p.staggers++;
  requestSlow(w, STAGGER_SLOWMO.scale, STAGGER_SLOWMO.t);
  w.fx.emit('stagger', e.x, e.y, 0, e.staggerT, e.def.id, 0, e.z, 0, 0, e.idx);
  if (!h || h.team === 1) trig(w, T.stagger, e.ref, h, e.x, e.y);
}

/** Cancel a windup or running attack (parry, stagger): telegraph goes, the enemy recovers */
export function cancelAttack(w: World, e: Enemy): void {
  if (e.tel >= 0) { const t = w.areas[e.tel]; if (t.alive && t.kind === 'telegraph' && t.owner === e.idx) t.alive = false; e.tel = -1; }
  if (e.state === 'windup' || e.state === 'active') { e.state = 'recover'; e.st = 0; e.a = 0; }
}

/** Per tick (enemy time): stagger timer, posture drain, shield regeneration */
export function tickEnemyPools(w: World, e: Enemy, dt: number): void {
  void w;
  if (dt <= 0) return;
  if (e.staggerT > 0) { e.staggerT -= dt; if (e.staggerT < 0) e.staggerT = 0; }
  else if (e.posture > 0) {
    e.postureT += dt;
    if (e.postureT > POSTURE_REGEN_DELAY && e.stN[CONC] === 0) e.posture = Math.max(0, e.posture - POSTURE_REGEN * e.postureMax * dt);
  }
  e.dmgT += dt;
  if (e.shield < e.shieldMax && e.dmgT > ENEMY_SHIELD.delay) e.shield = Math.min(e.shieldMax, e.shield + ENEMY_SHIELD.regen * e.shieldMax * dt);
  if (e.flinch > 0) e.flinch -= dt;
}

/** Can the player tear this enemy now? Staggered and a finisher kind other than 'none'; bosses: staggered with a
 * prompt on a weak point (Enemy.bossRt.prompt, src/core/boss.ts) */
export const finishable = (e: Enemy): boolean =>
  e.alive && e.staggerT > 0 && e.spawnT <= 0 && (e.bossRt ? e.bossRt.prompt >= 0 : e.prof.finisher !== 'none' && !e.boss);
