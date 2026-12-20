/**
 * Ranged channel (design 2.2, 2.3): hold fire, the gun shoots in aim direction at GunDef.rate x fireRate.
 * Works while moving, in the air and between chain hits; a shot never touches the chain index or combo timer.
 * The charge is a magazine (E-048): in ranged stance (no melee step running and SHOULDER.stance s after the last one)
 * and while charge >= chargeCost (x chargeCost stat) and world.autoCharged, every shot is a strong round: it spends the
 * cost, deals x chargedMul damage and x chargedPosture posture (kind 'charged') at chargedRate x fireRate. At an empty
 * bar it falls back to normal shots (kind 'shot'). Shots from the shoulder during melee are always normal shots at
 * SHOULDER.rate x the normal rate and cost nothing. Strong rounds also need the trigger: the latest fire press came after
 * the latest melee press (Player.trigger), so a press during the last swing counts, but a fire button held through a
 * chain from before it never fires them.
 * Cues (E-048): fx 'switch' = ENTLADEN (the first strong round after the bar filled: Player.armed, once per fill),
 * fx 'dry' = LEER (a running discharge finds the bar empty); GELADEN (fx 'loaded') comes from charge.ts.
 * Origin: muzzle in ranged stance, shoulder height 8 px along aim during a melee step or a full-body animation.
 */
import type { World } from '../world';
import type { Player } from '../entities';
import { ACTOR_PLAYER, FROM_IDX, HF } from '../types';
import { AIM_ASSIST, DISCHARGE_ARM, MUZZLE, SHOULDER } from '../../data/balance';
import { assistTarget } from './aim';
import { enemyAt } from '../actors';
import { endLoaded, switchMode } from './charge';

/** States in which the upper body is busy with a melee step or a full-body animation (shots leave from the shoulder) */
export function bodyBusy(p: Player): boolean {
  const s = p.state;
  return s === 'attack' || s === 'heavy' || s === 'heavyCharge' || s === 'launcher' || s === 'airAttack' || s === 'slam' || s === 'skill' || s === 'air';
}
/** A melee step runs (chain, heavy, launcher, air hit, slam): ends a discharge and needs a fresh trigger after it */
export function meleeStep(p: Player): boolean {
  const s = p.state;
  return s === 'attack' || s === 'heavy' || s === 'heavyCharge' || s === 'launcher' || s === 'airAttack' || s === 'slam';
}
/** Ranged stance (E-048): no melee step or full-body animation runs, and the last one ended SHOULDER.stance s ago */
export function rangedStance(p: Player): boolean { return p.meleeLock <= 0 && !bodyBusy(p); }
/** Can the gun fire in the current player state? */
export function canFire(p: Player): boolean {
  const s = p.state;
  return s !== 'dead' && s !== 'victory' && s !== 'finisher' && s !== 'dash' && s !== 'hurt';
}

/** Per tick: cooldown, bloom decay, recoil decay, firing while held */
export function updateGun(w: World, dt: number): void {
  const p = w.player, g = p.kit.gun;
  // the trigger (E-048): true exactly when the latest press of fire came after the latest melee press. A fire press
  // during a swing or a held heavy counts, the strong rounds then start by themselves in ranged stance; a fire button
  // held from before the chain never fires them (its press is older). A press of both in one tick: melee wins.
  const press = w.intent.attackP || w.intent.launcher || w.intent.slam;
  if (w.intent.fire && !p.fireWas) p.trigger = true;
  if (press) p.trigger = false;
  p.fireWas = w.intent.fire;
  // a melee step, a melee press or a held melee button counts as melee from this tick on (ends a discharge; holding
  // both never reaches ranged stance)
  const melee = meleeStep(p) || w.intent.attack || press;
  if (melee && p.strongRun) p.strongRun = false;
  if (melee || bodyBusy(p)) p.meleeLock = SHOULDER.stance; else if (p.meleeLock > 0) p.meleeLock -= dt;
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
  const fr = p.stats.fireRate;
  let guard = 0;
  while (p.fireCd <= 0 && guard++ < 4) {
    const strong = fireShot(w);
    const rate = strong ? def.chargedRate : rangedStance(p) ? def.rate : def.rate * SHOULDER.rate;
    p.fireCd += 1 / Math.max(0.1, rate * fr);
  }
}

/** One shot (all pellets). Returns true when it was a charged shot. */
export function fireShot(w: World): boolean {
  const p = w.player, g = p.kit.gun!, def = g.def, s = p.stats;
  const cost = def.chargeCost * s.chargeCost;
  const stance = rangedStance(p);
  const charged = w.autoCharged && cost > 0 && stance && p.trigger && p.charge >= cost;
  if (charged) {
    // ENTLADEN: the first strong round of a discharge (bar at least DISCHARGE_ARM full)
    if (p.armed && p.charge >= p.stats.chargeMax * DISCHARGE_ARM - 1e-6) { p.armed = false; p.switches++; w.fx.emit('switch', p.x, p.y, p.aim, p.charge / p.stats.chargeMax, 'ranged'); }
    p.strongRun = true;
    p.charge -= cost; p.chargeSpent += cost; p.chargedShots++;
    if (p.charge < cost) endLoaded(w);
  } else if (p.strongRun && stance) {
    // LEER: the running discharge finds the bar empty, strong fire stops (a dry click, the glow dies)
    p.strongRun = false;
    w.fx.emit('dry', p.x, p.y, p.aim);
  }
  const mul = charged ? def.chargedMul : 1, pmul = charged ? def.chargedPosture : 1;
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
    q.posture = g.posture * pmul; q.type = g.dmgType; q.from = FROM_IDX.ranged; q.flags = charged ? HF.CHARGED : 0;
    q.pierce = def.proj.pierce; q.owner = ACTOR_PLAYER; q.shot = p.shotId; q.knock = 20 + def.kick * 0.3;
    if (def.status) { q.statusChance = def.status.chance; q.statusT = def.status.t; }
  }
  p.bloom = Math.min(def.bloomMax * s.spread, p.bloom + def.bloom);
  p.recoil = def.recoil * s.recoil;
  if (def.kick > 0) { p.vx -= Math.cos(p.aim) * def.kick; p.vy -= Math.sin(p.aim) * def.kick; }
  w.fx.emit('shot', ox, oy, p.aim, n, charged ? 'charged' : 'player', charged ? 0xe8ffff : 0x5fe8ff, p.z + 10);
  return charged;
}
