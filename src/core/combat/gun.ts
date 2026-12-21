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
 * Two guns (Teil 2.2): each hand's gun fires while its button is held (Player.fireMask), with its own cooldown and
 * bloom; held together both fire at DUAL_FIRE.rate, each muzzle DUAL_FIRE.side px beside the aim line.
 */
import type { World } from '../world';
import type { Player } from '../entities';
import { ACTOR_PLAYER, FROM_IDX, HF } from '../types';
import { AIM_ASSIST, CHARGE_R4, DISCHARGE_ARM, DUAL_FIRE, LAST_ROUND, MUZZLE, SHOULDER } from '../../data/balance';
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
  const p = w.player, hands = p.kit.hands;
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
  if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 10);
  let guns = 0;
  for (let k = 0; k < 2; k++) {
    const g = hands[k].gun;
    if (p.gunCd[k] > 0) p.gunCd[k] -= dt;
    if (!g) continue;
    guns++;
    if (p.gunBloom[k] > 0) p.gunBloom[k] = Math.max(0, p.gunBloom[k] - g.def.bloomDecay * dt);
  }
  if (!guns) return;
  const i = w.intent;
  if (!i.fire || !canFire(p)) { for (let k = 0; k < 2; k++) if (p.gunCd[k] < 0) p.gunCd[k] = 0; return; }
  // aim assist for touch and gamepad (no pointer): snap to the nearest enemy inside the cone around the raw aim
  if (!i.point && w.assistK > 0) {
    const wide = (i.ax || i.ay ? p.stats.aimAssist : AIM_ASSIST.touchCone) * w.assistK;
    // Teil 2.4: without the auto target the shot goes where the player aims, pulled by at most about 10 degrees
    const cone = w.autoTarget ? wide : Math.min(wide, AIM_ASSIST.small);
    const t = enemyAt(w, assistTarget(w, p.x, p.y, p.aim, cone, AIM_ASSIST.range * p.stats.range));
    if (t) p.aim = Math.atan2(t.y - p.y, t.x - p.x);
  }
  p.stance = 1;
  const fr = p.stats.fireRate, both = (p.fireMask & 3) === 3 && guns === 2;
  for (let k = 0; k < 2; k++) {
    const g = hands[k].gun;
    if (!g) continue;
    if (!((p.fireMask >> k) & 1)) { if (p.gunCd[k] < 0) p.gunCd[k] = 0; continue; }
    p.gw = g; p.gHand = k;
    const def = g.def;
    let guard = 0;
    while (p.gunCd[k] <= 0 && guard++ < 4) {
      const strong = fireShot(w, k);
      const rate = (strong ? def.chargedRate : rangedStance(p) ? def.rate : def.rate * SHOULDER.rate) * (both ? DUAL_FIRE.rate : 1);
      p.gunCd[k] += 1 / Math.max(0.1, rate * fr);
    }
  }
}

/** Hand of the gun that fired last (or the first gun hand) */
const p0Hand = (w: World): number => (w.player.kit.hands[w.player.gHand]?.gun ? w.player.gHand : w.player.kit.hands[1].gun ? 1 : 0);

/** One shot (all pellets) of the gun in hand k. Returns true when it was a charged shot. */
export function fireShot(w: World, k = p0Hand(w)): boolean {
  const p = w.player, h = p.kit.hands, g = h[k].gun!, def = g.def, s = p.stats;
  const cost = def.chargeCost * s.chargeCost;
  const stance = rangedStance(p);
  const charged = w.autoCharged && cost > 0 && stance && p.trigger && p.charge >= cost;
  // mastery level 5: the strong round that empties the bar
  const last = charged && g.last && p.charge - cost < cost;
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
  const mul = charged ? def.chargedMul * (last ? LAST_ROUND.mul : 1) : 1, pmul = charged ? def.chargedPosture : 1;
  p.shotId++; p.shots++;
  // R4: a normal shot in ranged stance charges a little on its first hit (primitives.ts); none from the shoulder
  p.shotGain[p.shotId & 15] = !charged && stance && w.autoCharged ? CHARGE_R4.shotPerSec / Math.max(0.1, def.rate) : 0;
  switchMode(w, 2);
  const busy = bodyBusy(p);
  const off = busy ? MUZZLE.shoulder : MUZZLE.ranged;
  // two guns: each muzzle beside the aim line, the right hand to the right of it (screen y down)
  const side = h[0].gun && h[1].gun ? (k ? -DUAL_FIRE.side : DUAL_FIRE.side) : 0;
  const ox = p.x + Math.cos(p.aim) * off - Math.sin(p.aim) * side, oy = p.y + Math.sin(p.aim) * off + Math.cos(p.aim) * side;
  const spread = def.spread * s.spread, n = Math.max(1, def.pellets);
  const bloom = p.gunBloom[k];
  const speed = def.proj.speed, life = def.proj.life * s.range;
  for (let k = 0; k < n; k++) {
    const jitter = (w.rng.next() * 2 - 1) * (n > 1 ? spread / n : spread + bloom);
    const a = p.aim + (n > 1 ? (k / (n - 1) - 0.5) * 2 * spread : 0) + jitter;
    const q = w.proj(charged ? 'charged' : 'shot', ox, oy, Math.cos(a) * speed, Math.sin(a) * speed, g.dmg * mul, 1, life, def.proj.r, charged ? 0xe8ffff : 0x5fe8ff);
    if (!q) break;
    q.z = p.z + (busy ? MUZZLE.zShoulder : MUZZLE.zRanged);
    q.posture = g.posture * pmul; q.type = g.dmgType; q.from = FROM_IDX.ranged; q.flags = charged ? HF.CHARGED : 0;
    q.pierce = def.proj.pierce + (last ? LAST_ROUND.pierce : 0); q.fam = g.fam; q.owner = ACTOR_PLAYER; q.shot = p.shotId; q.knock = 20 + def.kick * 0.3;
    if (def.status) { q.statusChance = def.status.chance; q.statusT = def.status.t; }
  }
  if (last) w.fx.emit('lastRound', ox, oy, p.aim);
  p.gunBloom[k] = Math.min(def.bloomMax * s.spread, bloom + def.bloom);
  p.recoil = def.recoil * s.recoil;
  if (def.kick > 0) { p.vx -= Math.cos(p.aim) * def.kick; p.vy -= Math.sin(p.aim) * def.kick; }
  w.fx.emit('shot', ox, oy, p.aim, n, charged ? 'charged' : 'player', charged ? 0xe8ffff : 0x5fe8ff, p.z + 10);
  return charged;
}
