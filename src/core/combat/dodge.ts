/**
 * Dash and perfect dodge (design 2.2, 2.4). Only TELEGRAPHED attacks trigger a perfect dodge (HF.TELE hits during
 * the dash's perfect window, or a dash started while a telegraphed attack is about to land: world.warn).
 * Effect: enemy-only slow motion, the next melee press is a counter hit (x counterDmg), charge to max x
 * perfectChargeMul (internal cooldown PERFECT_CHARGE_ICD; inside it only a flat gain), shade: next ranged ability free.
 */
import type { World } from '../world';
import { segDist2 } from '../math';
import { ACTOR_PLAYER, FROM_IDX, resetHit, type ActorRef } from '../types';
import { COUNTER_READY_T, PERFECT_CHARGE_FILL, PERFECT_CHARGE_ICD, PERFECT_CHARGE_INSIDE_ICD, PERFECT_LOCK, PERFECT_SLOWMO, STYLE } from '../../data/balance';
import { gainCharge, CS_PERFECT } from './charge';
import { applyDamage } from '../damage';
import { trig, T } from './triggers';

export function perfectDodge(w: World, attacker: ActorRef): void {
  const p = w.player, s = p.stats;
  if (w.real < p.perfectLock || p.perfectDash === p.dashes) return;
  p.perfectDash = p.dashes;
  p.perfectLock = w.real + PERFECT_LOCK;
  p.overclock = PERFECT_SLOWMO.t;
  p.counter = COUNTER_READY_T;
  p.counterRef = attacker;
  p.perfects++;
  p.style += STYLE.perfect;
  p.dashCharges = Math.min(s.dashCharges, p.dashCharges + 1);
  // charge: to max x perfectChargeMul (overflow decays), internal cooldown
  if (w.time >= p.perfectIcdUntil) {
    const target = s.chargeMax * Math.max(1, s.perfectChargeMul) * PERFECT_CHARGE_FILL;
    if (p.charge < target) { p.chargeBy[CS_PERFECT] += target - p.charge; p.charge = target; }
    p.perfectIcdUntil = w.time + PERFECT_CHARGE_ICD;
    if (s.perfectChargeMul > 1) p.freeRanged = true;
  } else gainCharge(w, PERFECT_CHARGE_INSIDE_ICD, CS_PERFECT);
  w.hitstop = Math.max(w.hitstop, 0.06);
  w.zoomPunch = 1;
  w.fx.emit('perfect', p.x, p.y, 0, p.overclock);
  trig(w, T.perfect, attacker, null, p.x, p.y);
}

export function startDash(w: World): void {
  const p = w.player, i = w.intent;
  p.dashCharges--;
  p.dashes++;
  const perfect = p.threat > 0;
  const dir = i.mx || i.my ? Math.atan2(i.my, i.mx) : p.aim;
  p.dashDx = Math.cos(dir); p.dashDy = Math.sin(dir);
  p.dashSx = p.x; p.dashSy = p.y;
  p.face = dir;
  p.state = 'dash'; p.st = 0; p.hitIdx = 0;
  p.dashT = 0;
  p.swing++;
  p.iframes = w.real + p.kit.dash.t + 0.06;
  p.vz = 0;
  w.ghost(p.x, p.y, p.face, 0.3, 0);
  w.fx.emit('dash', p.x, p.y, dir, p.stats.dashDist, '', 0, 0);
  if (perfect) perfectDodge(w, p.threatRef);
  p.threat = 0;
  trig(w, T.dash, ACTOR_PLAYER, null, p.x, p.y);
}

export function updateDash(w: World, dt: number, moveBy: (w: World, dx: number, dy: number) => void): void {
  const p = w.player, d = p.kit.dash;
  p.dashT += dt;
  const sp = p.stats.dashDist / d.t;
  const x0 = p.x, y0 = p.y;
  moveBy(w, p.dashDx * sp * dt, p.dashDy * sp * dt);
  if (p.z > 0) p.z = Math.max(0, p.z - 200 * dt);
  // dash hit (frame dashes with a hit, later frames)
  if (d.hit) {
    const buf = dashBuf, n = w.nearInto((x0 + p.x) / 2, (y0 + p.y) / 2, 30, buf);
    for (let k = 0; k < n; k++) {
      const e = w.enemies[buf[k]];
      if (!w.targetable(e) || e.lastSwing === p.swing) continue;
      if (segDist2(e.x, e.y, x0, y0, p.x, p.y) > (e.r + 7) * (e.r + 7)) continue;
      e.lastSwing = p.swing;
      const h = resetHit(w.hit);
      h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.melee; h.amount = d.hit.dmg; h.posture = d.hit.posture; h.knock = d.hit.knock;
      h.x = x0; h.y = y0; h.dir = Math.atan2(p.dashDy, p.dashDx); h.move = 'dash';
      applyDamage(w, e.ref, h);
    }
  }
  if (p.dashT >= d.t) {
    p.state = 'move'; p.st = 0; p.hitIdx = 0;
    p.vx = p.dashDx * p.stats.speed * 1.1; p.vy = p.dashDy * p.stats.speed * 1.1;
  }
}
const dashBuf = new Int32Array(32);
