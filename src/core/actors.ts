/**
 * Actor lookup and enemy setup. Anything that remembers an enemy keeps its ActorRef (idx + gen): `enemyAt` returns
 * the enemy only while it is alive in the same spawn generation, so a reused pool slot never matches an old ref.
 */
import type { World } from './world';
import type { Enemy } from './entities';
import { actorGen, actorIdx, enemyRef, isEnemy, type ActorRef, type FoeDef } from './types';
import { ELITE, enemyHp } from '../data/balance';
import { figureScale } from '../data/figures';
import { profileOf, variantsOf, type CombatProfile } from '../data/enemies';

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
 * Pools, posture, gear, attacks and parts of a fresh enemy from its def and the class HP budget
 * (enemyHp(ttk, hard, threat) x difficulty). Elites use the elite class, wear the same units, get scale, glow and
 * a generated name. The variant is picked by the zone wear weight of its weapon (what is shown is what drops).
 */
export function setupEnemy(w: World, e: Enemy, def: FoeDef, elite: boolean, boss: boolean, variant?: number): void {
  const prof: CombatProfile = boss ? { ...BOSS_PROFILE, layers: def.layers } : profileOf(def, elite);
  e.prof = prof;
  const hp = enemyHp(prof.ttk, w.hard, w.threat) * w.diff.enemyHp;
  e.shieldMax = e.shield = Math.round(hp * prof.layers.shield);
  e.armorMax = e.armor = Math.round(hp * prof.layers.armor);
  e.structureMax = e.structure = Math.max(1, Math.round(hp * prof.layers.structure));
  e.postureBase = e.postureMax = prof.posture;
  e.posture = 0;
  const vs = variantsOf(def.id, elite);
  let v = vs[0];
  if (variant !== undefined && vs[variant]) v = vs[variant];
  else if (vs.length > 1) {
    let sum = 0;
    for (let i = 0; i < vs.length; i++) sum += vs[i].weight;
    let u = w.rng.next() * sum;
    for (let i = 0; i < vs.length; i++) { u -= vs[i].weight; if (u <= 0) { v = vs[i]; break; } }
  }
  e.variant = v.id;
  e.gear = v.gear;
  e.attacks = boss ? def.attacks : v.attacks;
  e.guard = !!def.shield;
  // size on screen by kind and rank (E-083, src/data/figures.ts); bosses keep their own
  if (!boss) e.scale = figureScale(def.id, elite);
  if (elite && !boss) {
    e.glow = true;
    e.nameA = w.rng.int(0, ELITE.nameA - 1); e.nameB = w.rng.int(0, ELITE.nameB - 1);
  }
}

/** Boss profile: no body posture (weak points carry their own meters, src/core/boss.ts), layers from the def */
export const BOSS_PROFILE: CombatProfile = { ttk: 'boss', layers: { shield: 0.15, armor: 0.3, structure: 0.75 }, posture: 0, finisher: 'none', wears: [] };
