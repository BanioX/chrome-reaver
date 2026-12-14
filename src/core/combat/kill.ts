/**
 * Destroying an enemy: wreck, drop request (never rolled here), credits/scrap pickups, statistics, kill trigger.
 * Drop requests (world.dropQ, consumed by the loot layer):
 * - normal kill without finisher: kind 'enemy' (chance drop that prefers the worn gear, decided by the loot layer)
 * - tear-off finisher: kind 'tear' (pushed by the finisher, the worn part ALWAYS drops)
 * - elite dying with parts left: kind 'eliteDeath', 1 worn item at least rare
 */
import type { World } from '../world';
import type { Enemy } from '../entities';
import { ABILITY_FLAGS, type Hit } from '../types';
import { AFFIXES } from '../../data/enemies';
import { STYLE } from '../../data/balance';
import { onEnemyKilled } from '../ai';
import { trig, T } from './triggers';

/** how: 0 normal, 1 crit, 2 finisher (its drop was already requested) */
/** ABILITY_FLAGS bit doubleScrap (signature passive: kills during a whirl drop double scrap) */
const AF_DOUBLE_SCRAP = 1 << ABILITY_FLAGS.indexOf('doubleScrap');

export function killEnemy(w: World, e: Enemy, dir: number, how = 0, h: Hit | null = null): void {
  if (!e.alive || e.boss) return; // bosses die through their phase logic
  e.alive = false;
  e.structure = Math.min(e.structure, 0);
  w.kills++;
  const p = w.player;
  p.kills++;
  p.style += STYLE.kill;
  w.fx.emit('kill', e.x, e.y, dir, how, e.def.id, e.affixes.length ? AFFIXES[e.affixes[0]].color : 0, e.z, e.partMask, 0, e.idx);
  if (e.def.role !== 'special') w.wreck(e);
  if (how !== 2 && e.prof.finisher !== 'none') {
    if (e.elite) { if (e.gear.length > 0) w.pushDrop('eliteDeath', e, -1, 'rare'); }
    else w.pushDrop('enemy', e, -1, 'normal');
  }
  const xp = e.def.xp * (e.elite ? 3 : 1);
  w.xpGot += xp;
  if (e.def.credits > 0) {
    const total = Math.max(1, Math.round(e.def.credits * (e.elite ? 3 : 1) * 0.4));
    const n = Math.min(4, total);
    for (let i = 0; i < n; i++) w.drop('credits', e.x, e.y, Math.floor(total / n) + (i < total % n ? 1 : 0));
  }
  const scrapMul = h && (h.abFlags & AF_DOUBLE_SCRAP) ? 2 : 1;
  if (w.rng.chance(e.elite ? 0.4 : e.def.xp >= 20 ? 0.15 : 0.02)) w.drop('scrap', e.x, e.y, (e.elite ? 2 : 1) * scrapMul);
  else if (scrapMul > 1) w.drop('scrap', e.x, e.y, 1);
  if (w.rng.chance(0.035)) w.drop('hp', e.x, e.y, 14);
  if (!h || h.team === 1) trig(w, T.kill, e.ref, h, e.x, e.y);
  w.onKill?.(e);
  onEnemyKilled(w, e); // last: may reuse the slot of e (only after the next compact)
}
