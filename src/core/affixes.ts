/**
 * Elite-Eigenschaften (design 5.2) as named hooks (AffixDef.hooks in src/data/elites.ts), plus the enemy blast that
 * hurts the player AND enemies (kamikaze, exploding elites). No closures in the per-tick path: hooks dispatch by name.
 */
import type { World } from './world';
import type { Enemy } from './entities';
import { ACTOR_PLAYER, FROM_IDX, HF, resetHit, type ActorRef } from './types';
import { applyDamage } from './damage';
import { hitCoverIn } from './hazards';
import { dist2 } from './math';
import { AFFIX, ENEMY_SHIELD } from '../data/balance';
import { AFFIX_DEFS } from '../data/elites';

const EXPLOSIVE = 3;

/** Spawn hooks of all affixes of `e` (after the pools are set up) */
export function affixSpawn(w: World, e: Enemy): void {
  for (let i = 0; i < e.affixes.length; i++) {
    const hook = AFFIX_DEFS[e.affixes[i]]?.hooks?.spawn;
    if (hook === 'shieldPool') {
      const add = Math.round((e.shieldMax + e.armorMax + e.structureMax) * AFFIX.shielded.pool);
      e.shieldMax += add; e.shield = e.shieldMax;
    } else if (hook === 'haste') {
      e.speed *= AFFIX.accelerated.speed; e.windMul = AFFIX.accelerated.windup; e.cdMul = AFFIX.accelerated.cd;
    }
  }
  void w;
}

/** Tick hooks (enemy time): the shielded elite regenerates its shield quickly after a short delay */
export function affixTick(e: Enemy, dt: number): void {
  for (let i = 0; i < e.affixes.length; i++) {
    if (AFFIX_DEFS[e.affixes[i]]?.hooks?.tick !== 'shieldRegen') continue;
    if (e.shield < e.shieldMax && e.dmgT > AFFIX.shielded.delay && e.dmgT <= ENEMY_SHIELD.delay)
      e.shield = Math.min(e.shieldMax, e.shield + AFFIX.shielded.regen * e.shieldMax * dt);
  }
}

/** Death hooks: the exploding elite leaves a telegraphed blast with a visible radius (hurts player and enemies) */
export function affixDeath(w: World, e: Enemy): void {
  for (let i = 0; i < e.affixes.length; i++) {
    if (AFFIX_DEFS[e.affixes[i]]?.hooks?.death !== 'deathBlast') continue;
    const a = w.area('blast', e.x, e.y, AFFIX.exploding.r, AFFIX.exploding.t + 0.5, AFFIX.exploding.dmg, 0);
    if (a) { a.a = AFFIX.exploding.t; a.flags |= BLAST_ALL; a.color = 0xff8a2a; }
    w.fx.emit('eliteBlast', e.x, e.y, 0, AFFIX.exploding.r, e.def.id, 0xff8a2a, 0, AFFIX.exploding.t);
  }
}
/** Area flag: an enemy blast that also hurts enemies */
export const BLAST_ALL = 64;

/**
 * Explosion at x,y: `pdmg` to the player (if `player`), `edmg` to every enemy in radius r except `self`.
 * team 0 = enemy blast (counts as telegraphed), team 1 = the player's (a kamikaze killed early).
 */
export function blast(w: World, x: number, y: number, r: number, pdmg: number, edmg: number, src: ActorRef, self: Enemy | null, player: boolean, team: 0 | 1): void {
  const p = w.player;
  if (player && dist2(x, y, p.x, p.y) < (r + p.r) ** 2) w.hitPlayer(pdmg, x, y, src, 'blast', HF.TELE, EXPLOSIVE);
  if (w.room) hitCoverIn(w, x, y, r, Math.max(pdmg, edmg));
  if (edmg <= 0) return;
  const ens = w.enemies;
  for (let i = 0; i < ens.length; i++) {
    const o = ens[i];
    if (!o.alive || o === self || o.boss || dist2(x, y, o.x, o.y) > (r + o.r) ** 2) continue;
    const h = resetHit(w.hit);
    h.attacker = team === 1 ? ACTOR_PLAYER : src; h.team = team; h.from = team === 1 ? FROM_IDX.ability : FROM_IDX.env; h.type = EXPLOSIVE; h.amount = edmg;
    h.posture = 20; h.flags = HF.UNBLOCKABLE | HF.NO_CRIT; h.x = x; h.y = y; h.dir = Math.atan2(o.y - y, o.x - x); h.knock = 150; h.move = 'blast';
    applyDamage(w, o.ref, h);
  }
}
