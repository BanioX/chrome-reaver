/**
 * Cover and hazards of a mission room at runtime (design 4.2). Crates and coolant tanks take damage from the player's
 * swings, shots and blasts; a destroyed crate frees its tiles (level.version++), a tank explodes (explosive area plus
 * frost). Conveyor strips push actors, field items and pickups; presses crush their zone after a telegraph and hurt
 * enemies too. No-op without world.room. No allocations per tick.
 */
import type { World } from './world';
import type { Enemy } from './entities';
import { removeCover, type RoomProp } from './roomgen';
import { TILE } from './level';
import { ACTOR_NONE, ACTOR_PLAYER, FROM_IDX, HF, STATUS_IDX, resetHit } from './types';
import { applyDamage } from './damage';
import { applyPlayerState, applyState } from './status';
import { blast } from './affixes';
import { moveBy } from './combat/player';
import { updateHall } from './shredhall';
import { angDiff } from './math';
import { COOLANT_TANK, CONVEYOR_SPEED, CRATE_SCRAP, PRESS, PRESS_CRUSH_T, PRESS_ENEMY_MUL } from '../data/balance';

const IMPACT = 4;
const FROST = STATUS_IDX.frost;
const out = [0, 0];

const inRect = (p: RoomProp, x: number, y: number, pad: number): boolean =>
  x >= p.cx * TILE - pad && x < (p.cx + p.tw) * TILE + pad && y >= p.cy * TILE - pad && y < (p.cy + p.th) * TILE + pad;
const destructible = (p: RoomProp): boolean => p.alive && p.maxHp > 0;

/** Damage one cover block; destroys it at 0 hp (crate: debris; tank: explosion) */
export function damageProp(w: World, p: RoomProp, dmg: number): void {
  if (!destructible(p) || dmg <= 0) return;
  p.hp -= dmg;
  const dead = p.hp <= 0;
  w.fx.emit('cover', p.x, p.y, 0, Math.max(0, p.hp / p.maxHp), p.kind, dead ? 1 : 0, 0, 0, 0, p.id);
  if (!dead) return;
  removeCover(w.room!, p);
  if (p.kind === 'crate') { w.drop('scrap', p.x, p.y, CRATE_SCRAP); return; }
  // coolant tank: explosive area (player and enemies) plus frost, chains into other cover
  const r = COOLANT_TANK.r;
  w.fx.emit('explode', p.x, p.y, 0, r, 'coolant', 0x9fe8ff);
  w.addShake(4);
  blast(w, p.x, p.y, r, COOLANT_TANK.dmg, COOLANT_TANK.dmg * 2, ACTOR_NONE, null, true, 1);
  const pl = w.player;
  if ((pl.x - p.x) ** 2 + (pl.y - p.y) ** 2 < r * r) applyPlayerState(w, FROST, COOLANT_TANK.frost, COOLANT_TANK.dmg);
  for (let i = 0; i < w.enemies.length; i++) {
    const e = w.enemies[i];
    if (e.alive && !e.boss && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (r + e.r) ** 2) applyState(w, e, FROST, COOLANT_TANK.frost, COOLANT_TANK.dmg, ACTOR_PLAYER);
  }
  hitCoverIn(w, p.x, p.y, r, COOLANT_TANK.dmg * 2);
}

/** A shot of the player hit a wall tile at (x, y): damage the cover block there */
export function hitCoverAt(w: World, x: number, y: number, dmg: number): void {
  const room = w.room;
  if (!room) return;
  for (let i = 0; i < room.props.length; i++) { const p = room.props[i]; if (destructible(p) && inRect(p, x, y, 3)) { damageProp(w, p, dmg); return; } }
}
/** Area damage (blasts): every cover block within r */
export function hitCoverIn(w: World, x: number, y: number, r: number, dmg: number): void {
  const room = w.room;
  if (!room) return;
  for (let i = 0; i < room.props.length; i++) {
    const p = room.props[i];
    if (destructible(p) && (p.x - x) ** 2 + (p.y - y) ** 2 < (r + 8) ** 2) damageProp(w, p, dmg);
  }
}
/** A melee swing (one hit per swing and block): blocks within range inside the arc */
export function hitCoverArc(w: World, x: number, y: number, range: number, face: number, half: number, dmg: number, swing: number): void {
  const room = w.room;
  if (!room) return;
  for (let i = 0; i < room.props.length; i++) {
    const p = room.props[i];
    if (!destructible(p) || p.swing === swing) continue;
    const dx = p.x - x, dy = p.y - y;
    if (dx * dx + dy * dy > (range + 10) ** 2) continue;
    if (half < Math.PI && Math.abs(angDiff(face, Math.atan2(dy, dx))) > half + 0.25) continue;
    p.swing = swing;
    damageProp(w, p, dmg);
  }
}

function envHit(w: World, e: Enemy, dmg: number, x: number, y: number): void {
  const h = resetHit(w.hit);
  h.attacker = ACTOR_NONE; h.team = 0; h.from = FROM_IDX.env; h.type = IMPACT; h.amount = dmg;
  h.posture = 40; h.flags = HF.UNBLOCKABLE | HF.NO_CRIT; h.x = x; h.y = y; h.dir = Math.atan2(e.y - y, e.x - x); h.knock = 60; h.move = 'press';
  applyDamage(w, e.ref, h);
}

/** Conveyors and presses: call once per tick with the world's scaled dt */
export function updateHazards(w: World, dt: number): void {
  const room = w.room;
  if (!room || dt <= 0) return;
  const pl = w.player;
  if (room.hall) updateHall(w, room.hall, dt);
  for (let i = 0; i < room.props.length; i++) {
    const p = room.props[i];
    if (p.kind === 'conveyor') {
      const d = p.dir * CONVEYOR_SPEED * dt;
      if (pl.state !== 'dead' && pl.state !== 'dash' && pl.z < 4 && inRect(p, pl.x, pl.y, 0)) moveBy(w, d, 0);
      for (let k = 0; k < w.enemies.length; k++) {
        const e = w.enemies[k];
        if (!e.alive || e.def.fly || e.boss || e.z > 4 || !inRect(p, e.x, e.y, 0)) continue;
        w.level.collide(e.x + d, e.y, e.r, out);
        e.x = out[0]; e.y = out[1];
      }
      for (let k = 0; k < w.fieldItems.length; k++) { const q = w.fieldItems[k]; if (q.alive && inRect(p, q.x, q.y, 0)) { w.level.collide(q.x + d, q.y, 3, out); q.x = out[0]; q.y = out[1]; } }
      for (let k = 0; k < w.pickups.length; k++) { const q = w.pickups[k]; if (q.alive && !q.pull && inRect(p, q.x, q.y, 0)) { w.level.collide(q.x + d, q.y, 2, out); q.x = out[0]; q.y = out[1]; } }
    } else if (p.kind === 'press') {
      p.t += dt;
      const tele = PRESS.period - PRESS.telegraph;
      if (p.state === 0 && p.t >= tele) { p.state = 1; w.fx.emit('press', p.x, p.y, 0, 1, '', 0, 0, PRESS.telegraph, 0, p.id); }
      else if (p.state === 1 && p.t >= PRESS.period) {
        p.state = 2;
        w.fx.emit('press', p.x, p.y, 0, 2, '', 0, 0, 0, 0, p.id);
        w.addShake(2);
        if (pl.state !== 'dead' && pl.z < 8 && inRect(p, pl.x, pl.y, pl.r * 0.5)) w.hitPlayer(PRESS.dmg, p.x, p.y, ACTOR_NONE, 'press', HF.TELE, IMPACT);
        for (let k = 0; k < w.enemies.length; k++) {
          const e = w.enemies[k];
          if (e.alive && !e.boss && e.z < 8 && inRect(p, e.x, e.y, e.r * 0.5)) envHit(w, e, PRESS.dmg * PRESS_ENEMY_MUL, p.x, p.y);
        }
      } else if (p.state === 2 && p.t >= PRESS.period + PRESS_CRUSH_T) { p.state = 0; p.t = 0; }
    }
  }
}
