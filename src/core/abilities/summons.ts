/**
 * Summons (sentry drone): pooled actors with an ActorRef (summonRef idx + gen). They orbit their owner, shoot the
 * nearest opposing actor with their own numbers (fixed at spawn from the ability and the owner's summon stats) and
 * fire `summonExpire` for the player's kit when their time runs out.
 */
import type { World } from '../world';
import type { Summon } from './entities';
import { ACTOR_NONE, ACTOR_PLAYER, actorGen, actorIdx, isPlayer, isSummon, summonRef, type ActorRef } from '../types';
import { ABILITY_EXEC } from '../../data/balance';
import { enemyAt } from '../actors';
import { trig, T } from '../combat/triggers';
import { pushHit, popHit } from '../combat/hitstack';
import { dist2 } from '../math';

/** Living summon behind a ref, or null */
export function summonAt(w: World, r: ActorRef): Summon | null {
  if (!isSummon(r)) return null;
  const s = w.summons[actorIdx(r)];
  if (!s || !s.alive || (s.gen & 0xffff) !== actorGen(r)) return null;
  return s;
}

/**
 * Spawn one summon for `owner`. Player summons get summonDmg (applied in applyDamage through from = summon) and
 * inherit `summonInherit` of the owner's ranged damage stat. `phase` 0..1 spreads several around the owner.
 */
export function spawnSummon(
  w: World, owner: ActorRef, team: 0 | 1, proc: 0 | 1, dmg: number, posture: number, type: number, tick: number,
  range: number, life: number, abIdx: number, tags: number, phase: number,
): Summon | null {
  const s = w.summonPool.alloc();
  if (!s) return null;
  s.alive = true;
  s.gen = (s.gen + 1) & 0xffff;
  s.ref = summonRef(s.idx, s.gen);
  s.owner = owner; s.team = team; s.proc = proc;
  const ox = isPlayer(owner) ? w.player.x : enemyAt(w, owner)?.x ?? 0, oy = isPlayer(owner) ? w.player.y : enemyAt(w, owner)?.y ?? 0;
  s.orbit = phase * Math.PI * 2;
  s.x = ox + Math.cos(s.orbit) * ABILITY_EXEC.summonOrbit; s.y = oy + Math.sin(s.orbit) * ABILITY_EXEC.summonOrbit; s.face = 0;
  s.t = 0; s.life = life > 0 ? life : 6; s.cd = 0.2;
  const inherit = isPlayer(owner) ? 1 + w.player.stats.summonInherit * (w.player.stats.rangedDmg - 1) : 1;
  s.dmg = dmg * inherit; s.posture = posture; s.type = type; s.tick = tick > 0 ? tick : 0.25; s.range = range > 0 ? range : 200;
  s.abIdx = abIdx; s.tags = tags;
  w.fx.emit('summon', s.x, s.y, 0, s.life, 'sentry', 0, 14, 0, 0, s.idx);
  return s;
}

export function updateSummons(w: World, dt: number): void {
  const pool = w.summonPool;
  for (let k = 0; k < pool.n; k++) {
    const s = pool.items[pool.act[k]];
    if (!s.alive) continue;
    s.t += dt;
    // follow the owner (an enemy owner that died takes its summons with it)
    let ox = 0, oy = 0;
    if (isPlayer(s.owner)) { ox = w.player.x; oy = w.player.y; }
    else { const e = enemyAt(w, s.owner); if (!e) { expire(w, s); continue; } ox = e.x; oy = e.y; }
    s.orbit += dt * 1.6;
    const tx = ox + Math.cos(s.orbit) * ABILITY_EXEC.summonOrbit, ty = oy + Math.sin(s.orbit) * ABILITY_EXEC.summonOrbit;
    s.x += (tx - s.x) * Math.min(1, dt * 6); s.y += (ty - s.y) * Math.min(1, dt * 6);
    s.cd -= dt;
    if (s.cd <= 0) {
      let px = 0, py = 0, ok = false;
      if (s.team === 1) {
        const e = w.nearest(s.x, s.y, s.range);
        if (e && w.targetable(e)) { px = e.x; py = e.y; ok = true; }
      } else {
        const p = w.player;
        if (p.state !== 'dead' && dist2(s.x, s.y, p.x, p.y) < s.range * s.range) { px = p.x; py = p.y; ok = true; }
      }
      if (ok) {
        s.cd = s.tick;
        const a = Math.atan2(py - s.y, px - s.x), sp = ABILITY_EXEC.summonShot;
        s.face = a;
        const q = w.proj(s.team === 1 ? 'shot' : 'orb', s.x, s.y, Math.cos(a) * sp, Math.sin(a) * sp, s.dmg, s.team, (s.range * 1.2) / sp, 2);
        if (q) {
          q.from = 3; q.type = s.type; q.posture = s.posture; q.owner = s.ref; q.knock = 20;
          q.tags = s.tags; q.ability = s.abIdx; q.proc = s.proc;
        }
      } else s.cd = 0.1;
    }
    if (s.t >= s.life) expire(w, s);
  }
}

function expire(w: World, s: Summon): void {
  s.alive = false;
  w.fx.emit('summonEnd', s.x, s.y, 0, 0, 'sentry', 0, 14, 0, 0, s.idx);
  if (s.team === 1 && isPlayer(s.owner) && s.proc === 0) {
    const h = pushHit();
    if (h) { h.attacker = ACTOR_PLAYER; h.from = 3; h.ability = s.abIdx; h.tags = s.tags; trig(w, T.summonExpire, ACTOR_NONE, h, s.x, s.y); popHit(); }
  }
}
