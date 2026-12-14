/**
 * Actor lookup and enemy setup. Anything that remembers an enemy keeps its ActorRef (idx + gen): `enemyAt` returns
 * the enemy only while it is alive in the same spawn generation, so a reused pool slot never matches an old ref.
 */
import type { World } from './world';
import type { Enemy } from './entities';
import { actorGen, actorIdx, enemyRef, isEnemy, type ActorRef, type LegacyEnemyDef } from './types';
import { enemyHp, POSTURE_MAX } from '../data/balance';
import { combatOf, BOSS_PROFILE, variantsOf, type CombatProfile } from '../data/testfoes';

/** Living enemy behind a ref, or null (stale gen, dead, not an enemy) */
export function enemyAt(w: World, r: ActorRef): Enemy | null {
  if (!isEnemy(r)) return null;
  const e = w.enemies[actorIdx(r)];
  if (!e || !e.alive || (e.gen & 0xffff) !== actorGen(r)) return null;
  return e;
}

/** New spawn generation for a pool slot (called by spawnEnemy) */
export function bumpGen(e: Enemy): void {
  e.gen = (e.gen + 1) & 0xffff;
  e.ref = enemyRef(e.idx, e.gen);
}

/**
 * Pools, posture, gear and parts of a fresh enemy from its combat profile and the class HP budget
 * (enemyHp(ttk, gs, threat) x difficulty). Elites use the elite class and wear at least rare gear.
 */
export function setupEnemy(w: World, e: Enemy, def: LegacyEnemyDef, elite: boolean, boss: boolean): void {
  const base = boss ? BOSS_PROFILE : combatOf(def.id);
  const prof: CombatProfile = elite && base.ttk !== 'elite' && base.ttk !== 'boss' ? { ...base, ttk: 'elite', posture: base.posture === 'none' ? 'none' : 'elite' } : base;
  e.prof = prof;
  const hp = enemyHp(prof.ttk, w.gs, w.threat) * w.diff.enemyHp;
  e.shieldMax = e.shield = Math.round(hp * prof.layers.shield);
  e.armorMax = e.armor = Math.round(hp * prof.layers.armor);
  e.structureMax = e.structure = Math.max(1, Math.round(hp * prof.layers.structure));
  e.postureBase = e.postureMax = prof.posture === 'none' ? 0 : POSTURE_MAX[prof.posture];
  e.posture = 0;
  const vs = variantsOf(def.id, elite);
  const v = vs[vs.length > 1 ? w.rng.int(0, vs.length - 1) : 0];
  e.variant = v.id;
  e.gear = v.gear;
}
