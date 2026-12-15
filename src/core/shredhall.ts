/**
 * Schredderhalle at runtime (design 5.3): belt lanes pull actors, field items and pickups toward the grinder mouth
 * at the back wall; their speed and direction change only through `setBelts`, announced BELT_ANNOUNCE_T ahead (fx
 * 'belt' per lane: v = seconds until the change, a = new speed, id = lane, c = 1 at the switch). The grinder hurts the
 * player after GRINDER_GRACE_T s in the lip (fx 'grinder' sparks: v = grace share, c = 1 when it bites) and enemies at
 * once. The player is never carried while in finisher, dash, hurt or dead state, in the air, nor in the last
 * BELT_TELEGRAPH_SAFE_T s of an enemy telegraph covering him. No allocations per tick.
 */
import type { World } from './world';
import type { HallLayout } from './roomgen';
import { ACTOR_NONE, FROM_IDX, HF, resetHit } from './types';
import { applyDamage } from './damage';
import { moveBy } from './combat/player';
import { angDiff } from './math';
import { BELT_ANNOUNCE_T, BELT_TELEGRAPH_SAFE_T, GRINDER_GRACE_T, HALL } from '../data/balance';

const out = [0, 0];
const IMPACT = 4;

/** Schedule new belt speeds: lane i gets speed x pattern[i], taking over after `delay` s (default: the announcement) */
export function setBelts(w: World, hall: HallLayout, speed: number, pattern: readonly number[], delay = BELT_ANNOUNCE_T): void {
  for (let i = 0; i < hall.lanes.length; i++) {
    const l = hall.lanes[i], v = speed * (pattern[i] ?? 1);
    if (v === l.vy && l.announce <= 0) continue;
    l.next = v; l.announce = Math.max(1e-6, delay);
    w.fx.emit('belt', (l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2, v, delay, 'announce', 0, 0, 0, 0, l.id);
  }
}

/** Is (x, y) inside an enemy telegraph that ends within `last` s? (shapes: 0 circle, 1 line, 2 cone) */
export function telegraphCovers(w: World, x: number, y: number, last: number): boolean {
  for (let i = 0; i < w.areas.length; i++) {
    const a = w.areas[i];
    if (!a.alive || a.kind !== 'telegraph' || a.team !== 0 || a.life - a.t > last) continue;
    const dx = x - a.x, dy = y - a.y;
    if (a.shape === 1) {
      const ca = Math.cos(a.a), sa = Math.sin(a.a), along = dx * ca + dy * sa, side = -dx * sa + dy * ca;
      if (along >= -a.r && along <= a.b + a.r && Math.abs(side) <= a.r + 6) return true;
    } else if (a.shape === 2) {
      if (dx * dx + dy * dy <= (a.r + 6) ** 2 && Math.abs(angDiff(a.a, Math.atan2(dy, dx))) <= a.b / 2 + 0.1) return true;
    } else if (dx * dx + dy * dy <= (a.r + 6) ** 2) return true;
  }
  return false;
}

const inLane = (l: HallLayout['lanes'][number], x: number, y: number): boolean => x >= l.x0 && x < l.x1 && y >= l.y0 && y < l.y1;

/** Can the belts move the player now? */
export function beltCarriesPlayer(w: World): boolean {
  const p = w.player, s = p.state;
  if (s === 'dead' || s === 'dash' || s === 'finisher' || s === 'hurt' || s === 'victory' || p.z >= 4) return false;
  return !telegraphCovers(w, p.x, p.y, BELT_TELEGRAPH_SAFE_T);
}

/** One tick of the hall (enemy time dt) */
export function updateHall(w: World, hall: HallLayout, dt: number): void {
  if (dt <= 0) return;
  const p = w.player;
  const carry = beltCarriesPlayer(w);
  for (let i = 0; i < hall.lanes.length; i++) {
    const l = hall.lanes[i];
    if (l.announce > 0) {
      l.announce -= dt;
      if (l.announce <= 0) { l.announce = 0; l.vy = l.next; w.fx.emit('belt', (l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2, l.vy, 0, 'switch', 1, 0, 0, 0, l.id); }
    }
    const d = l.vy * dt;
    if (d === 0) continue;
    if (carry && inLane(l, p.x, p.y)) moveBy(w, 0, d);
    for (let k = 0; k < w.enemies.length; k++) {
      const e = w.enemies[k];
      if (!e.alive || e.def.fly || e.boss || e.z > 4 || e.spawnT > 0 || !inLane(l, e.x, e.y)) continue;
      w.level.collide(e.x, e.y + d, e.r, out);
      e.x = out[0]; e.y = out[1];
    }
    for (let k = 0; k < w.fieldItems.length; k++) { const q = w.fieldItems[k]; if (q.alive && inLane(l, q.x, q.y)) { w.level.collide(q.x, Math.max(hall.mouth.y1 + 4, q.y + d), 3, out); q.x = out[0]; q.y = out[1]; } }
    for (let k = 0; k < w.pickups.length; k++) { const q = w.pickups[k]; if (q.alive && !q.pull && inLane(l, q.x, q.y)) { w.level.collide(q.x, Math.max(hall.mouth.y1 + 4, q.y + d), 2, out); q.x = out[0]; q.y = out[1]; } }
  }
  grinder(w, hall, dt);
}

const inLip = (m: HallLayout['mouth'], x: number, y: number, r: number): boolean => x >= m.x0 && x < m.x1 && y - r < m.y1;

function grinder(w: World, hall: HallLayout, dt: number): void {
  const m = hall.mouth, p = w.player, g = HALL.grinder;
  if (p.state !== 'dead' && inLip(m, p.x, p.y, p.r)) {
    hall.grace += dt;
    hall.tickP -= dt;
    if (hall.tickP <= 0) {
      hall.tickP = g.tick / 4;
      const bite = hall.grace >= GRINDER_GRACE_T;
      w.fx.emit('grinder', p.x, m.y0, 0, Math.min(1, hall.grace / GRINDER_GRACE_T), 'player', bite ? 1 : 0);
      if (bite) {
        hall.tickP = g.tick;
        if (w.hitPlayer(g.dmg, p.x, m.y0, ACTOR_NONE, 'grinder', HF.UNBLOCKABLE, IMPACT)) p.vy += 140;
      }
    }
  } else { hall.grace = 0; hall.tickP = 0; }
  hall.tickE -= dt;
  if (hall.tickE > 0) return;
  hall.tickE = g.tick;
  for (let k = 0; k < w.enemies.length; k++) {
    const e = w.enemies[k];
    if (!e.alive || e.boss || e.def.fly || e.z > 4 || e.spawnT > 0 || !inLip(m, e.x, e.y, e.r)) continue;
    const h = resetHit(w.hit);
    h.attacker = ACTOR_NONE; h.team = 0; h.from = FROM_IDX.env; h.type = IMPACT; h.amount = g.enemyDmg;
    h.flags = HF.UNBLOCKABLE | HF.NO_CRIT; h.x = e.x; h.y = m.y0; h.dir = Math.PI / 2; h.knock = 0; h.move = 'grinder';
    w.fx.emit('grinder', e.x, m.y0, 0, 1, 'enemy', 1);
    applyDamage(w, e.ref, h);
  }
}
