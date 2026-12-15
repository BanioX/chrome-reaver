/**
 * Ranged channel (design 2.2, 2.3): hold fire, the gun shoots in aim direction at GunDef.rate x fireRate.
 * Works while moving, in the air and between chain hits; a shot never touches the chain index or combo timer.
 * Charged shots: while charge >= chargeCost (x chargeCost stat) and world.autoCharged, every shot spends it and deals
 * x chargedMul damage and posture (kind 'charged'); at 0 it falls back to normal shots (kind 'shot').
 * Origin: muzzle in ranged stance, shoulder height 8 px along aim during a melee step or a full-body animation.
 */
import type { World } from '../world';
import type { Player } from '../entities';
import { ACTOR_PLAYER, FROM_IDX, HF } from '../types';
import { AIM_ASSIST, MUZZLE } from '../../data/balance';
import { assistTarget } from './aim';
import { enemyAt } from '../actors';
import { switchMode } from './charge';

/** States in which the upper body is busy with a melee step or a full-body animation (shots leave from the shoulder) */
export function bodyBusy(p: Player): boolean {
  const s = p.state;
  return s === 'attack' || s === 'heavy' || s === 'heavyCharge' || s === 'launcher' || s === 'airAttack' || s === 'slam' || s === 'skill' || s === 'air';
}
/** Can the gun fire in the current player state? */
export function canFire(p: Player): boolean {
  const s = p.state;
  return s !== 'dead' && s !== 'victory' && s !== 'finisher' && s !== 'dash' && s !== 'hurt';
}

/** Per tick: cooldown, bloom decay, recoil decay, firing while held */
export function updateGun(w: World, dt: number): void {
  const p = w.player, g = p.kit.gun;
  if (p.fireCd > 0) p.fireCd -= dt;
  if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 10);
  if (!g) return;
  const def = g.def;
  if (p.bloom > 0) p.bloom = Math.max(0, p.bloom - def.bloomDecay * dt);
  const i = w.intent;
  if (!i.fire || !canFire(p)) { if (p.fireCd < 0) p.fireCd = 0; return; }
  // aim assist for touch and gamepad (no pointer): snap to the nearest enemy inside the cone around the raw aim
  if (!i.point && w.assistK > 0) {
    const cone = (i.ax || i.ay ? p.stats.aimAssist : AIM_ASSIST.touchCone) * w.assistK;
    const t = enemyAt(w, assistTarget(w, p.x, p.y, p.aim, cone, AIM_ASSIST.range * p.stats.range));
    if (t) p.aim = Math.atan2(t.y - p.y, t.x - p.x);
  }
  p.stance = 1;
  const period = 1 / Math.max(0.1, def.rate * p.stats.fireRate);
  let guard = 0;
  while (p.fireCd <= 0 && guard++ < 4) { fireShot(w); p.fireCd += period; }
}

/** One shot (all pellets). Returns true when it was a charged shot. */
export function fireShot(w: World): boolean {
  const p = w.player, g = p.kit.gun!, def = g.def, s = p.stats;
  const cost = def.chargeCost * s.chargeCost;
  const charged = w.autoCharged && cost > 0 && p.charge >= cost;
  if (charged) { p.charge -= cost; p.chargeSpent += cost; p.chargedShots++; }
  const mul = charged ? def.chargedMul : 1;
  p.shotId++; p.shots++;
  switchMode(w, 2);
  const busy = bodyBusy(p);
  const off = busy ? MUZZLE.shoulder : MUZZLE.ranged;
  const ox = p.x + Math.cos(p.aim) * off, oy = p.y + Math.sin(p.aim) * off;
  const spread = def.spread * s.spread, n = Math.max(1, def.pellets);
  const speed = def.proj.speed, life = def.proj.life * s.range;
  for (let k = 0; k < n; k++) {
    const jitter = (w.rng.next() * 2 - 1) * (n > 1 ? spread / n : spread + p.bloom);
    const a = p.aim + (n > 1 ? (k / (n - 1) - 0.5) * 2 * spread : 0) + jitter;
    const q = w.proj(charged ? 'charged' : 'shot', ox, oy, Math.cos(a) * speed, Math.sin(a) * speed, g.dmg * mul, 1, life, def.proj.r, charged ? 0xe8ffff : 0x5fe8ff);
    if (!q) break;
    q.z = p.z + (busy ? MUZZLE.zShoulder : MUZZLE.zRanged);
    q.posture = g.posture * mul; q.type = g.dmgType; q.from = FROM_IDX.ranged; q.flags = charged ? HF.CHARGED : 0;
    q.pierce = def.proj.pierce; q.owner = ACTOR_PLAYER; q.shot = p.shotId; q.knock = 20 + def.kick * 0.3;
    if (def.status) { q.statusChance = def.status.chance; q.statusT = def.status.t; }
  }
  p.bloom = Math.min(def.bloomMax * s.spread, p.bloom + def.bloom);
  p.recoil = def.recoil * s.recoil;
  if (def.kick > 0) { p.vx -= Math.cos(p.aim) * def.kick; p.vy -= Math.sin(p.aim) * def.kick; }
  w.fx.emit('shot', ox, oy, p.aim, n, charged ? 'charged' : 'player', charged ? 0xe8ffff : 0x5fe8ff, p.z + 10);
  return charged;
}
