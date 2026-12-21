/**
 * Ability executors (design 1.4): TEAM-AGNOSTIC. The player, bosses (their own signature), bounties and hacked
 * enemies call the same `cast`; stats come from `casterStats(w, caster)`. Enemy telegraphs wrap executor calls
 * (`enemyCast`: telegraph, then cast). The player's buttons go through `useAbility` (cooldown, charge cost, free
 * ranged ability, cast lock). Executors: src/core/abilities/exec.ts.
 */
import type { World } from './world';
import { ACTOR_NONE, ACTOR_PLAYER, TAGS, isEnemy, isPlayer, type ActorRef, type CompiledAbility, type Stats } from './types';
import { ABILITY_EXEC } from '../data/balance';
import { baseStats } from '../data/stats';
import { enemyAt } from './actors';
import { AF, AK } from './abilities/entities';
import { casterPos, endStage, loadAbility, spawnCast, updateCast } from './abilities/exec';
import { updateSummons } from './abilities/summons';
import { trig, T } from './combat/triggers';
import { pushHit, popHit } from './combat/hitstack';

export { AF, AK } from './abilities/entities';
export { summonAt } from './abilities/summons';

const CP = [0, 0, 0];
/** Neutral stats of casters without a kit (enemies, bosses): base values, shared, never written */
const NEUTRAL: Stats = baseStats();

/**
 * Cast `ability` for `caster` on `team` (1 = player side) toward the aim point (ax, ay) in world px.
 * Does NOT check cooldown or charge (the caller owns those); applies the lock to the caster.
 * Returns false when the caster cannot act (dead, stale ref) or the cast pool is full.
 */
export function cast(w: World, caster: ActorRef, team: 0 | 1, ability: CompiledAbility, ax: number, ay: number): boolean {
  if (!casterPos(w, caster, CP)) return false;
  const c = spawnCast(w, caster, team, 0, ax, ay);
  if (!c) return false;
  loadAbility(c, ability);
  c.from = 2;
  if (isPlayer(caster)) {
    const p = w.player;
    c.slot = ability.slot;
    p.state = 'skill'; p.st = 0; p.hitIdx = 0; p.lockT = ability.lock; p.skillAnim = ability.anim; p.skillHand = ability.hand;
    p.vx *= 0.2; p.vy *= 0.2;
    p.aim = c.ang;
    if (ability.flags & AF.iframes) p.iframes = Math.max(p.iframes, w.real + ability.lock);
    if (team === 1) {
      const h = pushHit();
      if (h) { h.attacker = ACTOR_PLAYER; h.from = 2; h.ability = ability.idx; h.tags = ability.tags; h.type = ability.dmgType; trig(w, T.abilityCast, ACTOR_NONE, h, CP[0], CP[1]); popHit(); }
    }
  } else if (isEnemy(caster)) {
    const e = enemyAt(w, caster)!;
    e.castT = ability.lock; e.face = c.ang;
  }
  w.fx.emit('cast', CP[0], CP[1], c.ang, ability.lock, ability.id, team === 1 ? 0x7fe8ff : 0xff7a2a, 0, ax, ay, c.idx);
  return true;
}

/** Stats of any caster: the player's effective stats (kit + buffs) or neutral values. Shared record: read, never keep. */
export function casterStats(w: World, caster: ActorRef): Stats {
  return isPlayer(caster) ? w.player.stats : NEUTRAL;
}

/** Per-tick update of running abilities (channels, follow-ups `then`, delayed stages, fields, traps) and summons */
export function updateAbilities(w: World, dt: number): void {
  const pool = w.castPool;
  for (let k = 0; k < pool.n; k++) {
    const c = pool.items[pool.act[k]];
    if (c.alive) updateCast(w, c, dt);
  }
  updateSummons(w, dt);
}

/** Effective cooldown of an ability for the player: cd x (1 - cdr - tag cdr), never below 10 % */
export function abilityCd(w: World, ab: CompiledAbility): number {
  const p = w.player;
  let cut = p.stats.cdr;
  if (ab.tags) for (let t = 0; t < TAGS.length; t++) if (ab.tags & (1 << t)) cut += p.tagCdr[t];
  return ab.cd * Math.max(0.1, 1 - cut);
}
/** Charge cost of an ability for the player (0 for noCharge abilities) */
export function abilityCost(w: World, ab: CompiledAbility): number {
  return ab.flags & AF.noCharge ? 0 : ab.cost * w.player.stats.chargeCost;
}

/**
 * Player button `slot` (0..3): checks the cooldown, the state, the charge (a pending free ranged ability pays it),
 * then casts toward the pointer (or along aim). Returns true if it cast.
 */
export function useAbility(w: World, slot: number): boolean {
  const p = w.player, ab = p.kit.abilities[slot];
  if (!ab || p.abCd[slot] > 0) return false;
  const st = p.state;
  if (!(st === 'move' || st === 'attack' || st === 'air' || st === 'heavyCharge')) return false;
  const cost = abilityCost(w, ab);
  const free = cost > 0 && ab.src === 1 && p.freeRanged;
  if (!free && p.charge < cost) { w.fx.emit('noCharge', p.x, p.y, 0, cost, ab.id); return false; }
  const i = w.intent;
  let ax: number, ay: number;
  if (i.point) { ax = i.px; ay = i.py; }
  else { const d = Math.max(60, ab.range); ax = p.x + Math.cos(p.aim) * d; ay = p.y + Math.sin(p.aim) * d; }
  p.z = 0; p.vz = 0;
  if (!cast(w, ACTOR_PLAYER, 1, ab, ax, ay)) return false;
  if (free) { p.freeRanged = false; w.fx.emit('free', p.x, p.y, 0, 0, ab.id); }
  else if (cost > 0) { p.charge -= cost; p.chargeSpent += cost; }
  p.abCd[slot] = abilityCd(w, ab);
  p.abilityCasts++;
  return true;
}

/**
 * An enemy uses an ability with a telegraph: it winds up for `windup` s (telegraph area at the target, aimed at
 * the player), then casts through the same executor. Stagger, hack or freeze cancel the windup.
 */
export function enemyCast(w: World, caster: ActorRef, ability: CompiledAbility, tx: number, ty: number, windup: number = ABILITY_EXEC.enemyWindup): boolean {
  const e = enemyAt(w, caster);
  if (!e || e.castAb) return false;
  e.castAb = ability; e.castWind = windup; e.castX = tx; e.castY = ty;
  e.face = Math.atan2(ty - e.y, tx - e.x);
  const r = Math.max(24, ability.radius, ability.range * 0.5);
  const tel = w.area('telegraph', e.x, e.y, r, windup, 0, 0);
  if (tel) { tel.owner = e.idx; tel.shape = ability.spread > 0 ? 2 : 0; tel.a = e.face; }
  e.tel = tel ? tel.idx : -1;
  w.warn(e, windup);
  return true;
}
/** Enemy side of a cast per tick (called from the enemy update): windup countdown and lock. True = the enemy is busy. */
export function tickEnemyCast(w: World, caster: ActorRef, dt: number): boolean {
  const e = enemyAt(w, caster);
  if (!e) return false;
  if (e.castAb) {
    if (e.staggerT > 0 || e.stun > 0) { e.castAb = null; return true; }
    e.castWind -= dt;
    if (e.castWind <= 0.2) w.warn(e, e.castWind);
    if (e.castWind <= 0) { const ab = e.castAb; e.castAb = null; cast(w, caster, 0, ab, e.castX, e.castY); }
    return true;
  }
  if (e.castT > 0) { e.castT -= dt; return true; }
  return false;
}

/** Stop every running cast of a caster (death, finisher of the caster) */
export function stopCasts(w: World, caster: ActorRef): void {
  const pool = w.castPool;
  for (let k = 0; k < pool.n; k++) { const c = pool.items[pool.act[k]]; if (c.alive && c.caster === caster && c.kind !== AK.field && c.kind !== AK.trap) endStage(w, c); }
}
