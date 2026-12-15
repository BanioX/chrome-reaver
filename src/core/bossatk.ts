/**
 * Attacks of the boss Mahlwerk (design 5.3, A section 10: no hit without a readable warning). Every attack starts
 * with a telegraph area (team 0, owner = boss idx; shape 0 circle, 1 line a/b/r, 2 cone a/b(full width)/r) or, for
 * belt events, with the belt announcement; damage hits carry HF.TELE (perfect dodge works). Numbers: MAHLWERK_ATK.
 * `startAttack` begins the windup, `tickAttack` runs windup and active part and returns true when the attack is over.
 * No allocations per tick.
 */
import type { World } from './world';
import type { Enemy } from './entities';
import type { BossRt } from './bossrt';
import { HF, type CompiledAbility } from './types';
import { enemyCast } from './abilities';
import { setBelts } from './shredhall';
import { compileAbility } from './kit';
import { angDiff, dist2, segDist2, turnTo } from './math';
import { findAbility } from '../data/abilities';
import { BELT_ANNOUNCE_T, HALL, MAHLWERK, MAHLWERK_ATK as A, MAHLWERK_WEAK } from '../data/balance';
import type { BossAtkId } from '../data/bosses';

const tmp = [0, 0];
const KINETIC = 2, IMPACT = 4, EXPLOSIVE = 3;
const BOSS_COLOR = 0xff7a2a;

let mael: CompiledAbility | null = null;
/** The boss's own maelstrom (compiled once at its reference hit) */
export function bossMaelstrom(): CompiledAbility {
  if (!mael) mael = compileAbility(findAbility('maelstrom')!, -1, 0, A.maelstrom.ref, []);
  return mael;
}

/** Telegraph area of the boss; returns its pool index or -1 */
function tele(w: World, e: Enemy, x: number, y: number, r: number, life: number, shape: number, a: number, b: number, blast: number, dmg: number): number {
  const t = w.area('telegraph', x, y, r, life, dmg, 0);
  if (!t) return -1;
  t.owner = e.idx; t.shape = shape; t.a = a; t.b = b; t.flags = blast; t.color = BOSS_COLOR;
  return t.idx;
}
/** Remove every telegraph of the boss (stagger, phase change, death) */
export function clearTelegraphs(w: World, e: Enemy): void {
  for (let i = 0; i < w.areas.length; i++) { const a = w.areas[i]; if (a.alive && a.kind === 'telegraph' && a.owner === e.idx) a.alive = false; }
  e.tel = -1;
}
/** Move the boss's own telegraphs with it (tracking windups) */
function follow(w: World, e: Enemy, a: number): void {
  for (let i = 0; i < w.areas.length; i++) {
    const t = w.areas[i];
    if (t.alive && t.kind === 'telegraph' && t.owner === e.idx && !(t.flags & 1)) { t.x = e.x; t.y = e.y; t.a = a; }
  }
}

/** Point on the hull at angle `rel` around the facing (weak points, the mouth, the hopper) */
export function hullPoint(e: Enemy, rel: number, k: number, out: number[]): void {
  out[0] = e.x + Math.cos(e.face + rel) * e.r * k; out[1] = e.y + Math.sin(e.face + rel) * e.r * k;
}

/** Delayed blasts (lob, fistSlam): telegraph areas with flags bit 1 explode when they run out */
export function pendingBlasts(w: World, e: Enemy): number {
  const p = w.player;
  let n = 0;
  for (let i = 0; i < w.areas.length; i++) {
    const a = w.areas[i];
    if (!a.alive || a.kind !== 'telegraph' || a.owner !== e.idx || !(a.flags & 1)) continue;
    const left = a.life - a.t;
    if (left < 0.2 && dist2(a.x, a.y, p.x, p.y) < (a.r + p.r + 4) ** 2) w.warn(e, left);
    if (left <= 1 / 60 + 1e-6) {
      a.flags = 0; a.alive = false;
      w.fx.emit('explode', a.x, a.y, 0, a.r, 'scrap', BOSS_COLOR);
      w.addShake(a.r > 30 ? 4 : 2);
      if (p.state !== 'dead' && dist2(a.x, a.y, p.x, p.y) < (a.r + p.r) ** 2 && p.z < 18) w.hitPlayer(a.dmg, a.x, a.y, e.ref, 'scrap', HF.TELE, EXPLOSIVE);
    } else n++;
  }
  return n;
}

/** Can the boss use this attack now? (parts, belts, drones, reach) */
export function attackReady(w: World, _e: Enemy, rt: BossRt, id: BossAtkId, d: number): boolean {
  switch (id) {
    case 'sweep': return d <= A.sweep.reach;
    case 'fistSlam': return d <= A.fistSlam.reach;
    case 'suction': return d <= A.suction.reach;
    case 'maelstrom': return rt.abCd <= 0 && d <= A.maelstrom.reach;
    case 'surge': case 'rush': return !!w.room?.hall && rt.beltT <= 0;
    case 'drones': {
      let n = 0;
      for (let i = 0; i < w.enemies.length; i++) { const o = w.enemies[i]; if (o.alive && !o.boss && o.def.id === 'ram_drone') n++; }
      return n < A.drones.max;
    }
    default: return true;
  }
}

/** Windup length of an attack */
export const windupOf = (id: BossAtkId): number => (id === 'surge' || id === 'rush' ? BELT_ANNOUNCE_T : A[id].windup);

export function startAttack(w: World, e: Enemy, rt: BossRt, id: BossAtkId): void {
  const p = w.player;
  rt.atk = id; rt.mode = 'windup'; rt.t = 0; rt.n = 0; rt.tick = 0; rt.hit = false;
  rt.wind = windupOf(id);
  const toP = Math.atan2(p.y - e.y, p.x - e.x);
  rt.dir = toP; rt.tx = p.x; rt.ty = p.y; rt.sx = e.x; rt.sy = e.y;
  e.state = 'windup';
  w.fx.emit('bossAtk', e.x, e.y, toP, rt.wind, id, 0, 0, 0, 0, e.idx);
  switch (id) {
    case 'sweep': e.tel = tele(w, e, e.x, e.y, A.sweep.r, rt.wind, 2, e.face, A.sweep.half * 2, 0, A.sweep.dmg); break;
    case 'suction': e.tel = tele(w, e, e.x, e.y, A.suction.r, rt.wind, 2, e.face, A.suction.half * 2, 0, 0); break;
    case 'shrapnel': e.tel = tele(w, e, e.x, e.y, 200, rt.wind, 2, toP, A.shrapnel.spread, 0, 0); break;
    case 'wallCharge': e.tel = tele(w, e, e.x, e.y, A.wallCharge.w, rt.wind, 1, toP, A.wallCharge.dist, 0, 0); break;
    case 'headbutt': e.tel = tele(w, e, e.x, e.y, A.headbutt.w, rt.wind, 1, toP, A.headbutt.dist, 0, 0); break;
    case 'lob': {
      // aimed delayed blasts: the first on the player, the next led along his motion
      for (let k = 0; k < A.lob.n; k++) {
        const lead = A.lob.lead * k;
        const x = p.x + p.vx * lead + (k === 0 ? 0 : Math.cos(toP + k * 2.1) * 26), y = p.y + p.vy * lead + (k === 0 ? 0 : Math.sin(toP + k * 2.1) * 26);
        w.level.collide(x, y, 4, tmp);
        tele(w, e, tmp[0], tmp[1], A.lob.r, rt.wind + k * A.lob.gap, 0, 0, 0, 1, A.lob.dmg);
      }
      break;
    }
    case 'fistSlam': {
      hullPoint(e, MAHLWERK_WEAK.fist.ang * 0.5, 1.9, tmp);
      rt.tx = tmp[0]; rt.ty = tmp[1];
      tele(w, e, rt.tx, rt.ty, A.fistSlam.r, rt.wind, 0, 0, 0, 1, A.fistSlam.dmg);
      break;
    }
    case 'drones': hullPoint(e, Math.PI, 1, tmp); e.tel = tele(w, e, tmp[0], tmp[1], 18, rt.wind, 0, 0, 0, 0, 0); break;
    case 'surge': case 'rush': {
      const hall = w.room?.hall;
      if (hall) {
        const k = id === 'surge' ? A.surge : A.rush;
        setBelts(w, hall, HALL.speed[rt.phase] * k.mul, HALL.pattern[rt.phase]);
        rt.beltT = BELT_ANNOUNCE_T + k.dur;
      }
      break;
    }
    case 'maelstrom':
      enemyCast(w, e.ref, bossMaelstrom(), p.x, p.y, A.maelstrom.windup);
      rt.abCd = 12;
      break;
  }
}

/** One tick of the running attack (windup or active). True = done. */
export function tickAttack(w: World, e: Enemy, rt: BossRt, dt: number): boolean {
  const p = w.player, id = rt.atk as BossAtkId;
  if (rt.mode === 'windup') {
    const left = rt.wind - rt.t;
    const track = rt.t < rt.wind * 0.6;
    if (track && (id === 'sweep' || id === 'suction' || id === 'wallCharge' || id === 'headbutt' || id === 'shrapnel')) {
      const want = Math.atan2(p.y - e.y, p.x - e.x);
      e.face = turnTo(e.face, want, dt * (id === 'wallCharge' || id === 'headbutt' ? 2.2 : MAHLWERK.turn));
      rt.dir = id === 'shrapnel' ? want : e.face;
      follow(w, e, rt.dir);
    }
    if (left < 0.2) w.warn(e, left);
    if (rt.t < rt.wind) return false;
    rt.mode = 'active'; rt.t = 0; e.state = 'active';
    fire(w, e, rt, id);
    return false;
  }
  switch (id) {
    case 'lob': case 'fistSlam': return pendingBlasts(w, e) === 0 || rt.t > 4;
    case 'sweep': return rt.t > 0.35;
    case 'suction': return suction(w, e, rt, dt);
    case 'wallCharge': case 'headbutt': return charge(w, e, rt, dt);
    default: return true;
  }
}

/** The moment the windup ends */
function fire(w: World, e: Enemy, rt: BossRt, id: BossAtkId): void {
  const p = w.player;
  e.tel = -1;
  switch (id) {
    case 'sweep': {
      w.fx.emit('slash', e.x, e.y, e.face, A.sweep.r, 'boss', BOSS_COLOR, 0);
      w.addShake(3);
      const d2 = dist2(e.x, e.y, p.x, p.y);
      if (d2 < (A.sweep.r + p.r) ** 2 && Math.abs(angDiff(e.face, Math.atan2(p.y - e.y, p.x - e.x))) <= A.sweep.half && p.z < 16) w.hitPlayer(A.sweep.dmg, e.x, e.y, e.ref, 'sweep', HF.TELE, IMPACT);
      break;
    }
    case 'shrapnel': {
      const n = A.shrapnel.n;
      for (let k = 0; k < n; k++) {
        const ang = rt.dir + (k / (n - 1) - 0.5) * A.shrapnel.spread;
        const q = w.proj('bolt', e.x + Math.cos(ang) * e.r, e.y + Math.sin(ang) * e.r, Math.cos(ang) * A.shrapnel.speed, Math.sin(ang) * A.shrapnel.speed, A.shrapnel.dmg, 0, 1.6, 4, BOSS_COLOR);
        if (q) { q.owner = e.ref; q.z = 10; q.type = KINETIC; }
      }
      w.fx.emit('shot', e.x, e.y, rt.dir, n, 'boss');
      break;
    }
    case 'drones': {
      hullPoint(e, Math.PI, 1.4, tmp);
      for (let k = 0; k < A.drones.n; k++) {
        w.level.collide(tmp[0] + (k - 0.5) * 20, tmp[1], 6, tmp);
        w.spawnEnemy('ram_drone', tmp[0], tmp[1], { spawnT: 0.6 });
      }
      break;
    }
    case 'wallCharge': case 'headbutt': rt.sx = e.x; rt.sy = e.y; e.face = rt.dir; break;
    case 'suction': w.fx.emit('bossAtk', e.x, e.y, e.face, A.suction.dur, 'suctionOn', 0, 0, 0, 0, e.idx); break;
    default: break;
  }
}

/** Intake suction: pull inside the cone toward the mouth, grind ticks right in front of it */
function suction(w: World, e: Enemy, rt: BossRt, dt: number): boolean {
  const p = w.player, s = A.suction;
  hullPoint(e, 0, 1.2, tmp);
  const mx = tmp[0], my = tmp[1];
  const dx = p.x - e.x, dy = p.y - e.y;
  const inCone = dx * dx + dy * dy < s.r * s.r && Math.abs(angDiff(e.face, Math.atan2(dy, dx))) <= s.half;
  const st = p.state;
  if (inCone && st !== 'dash' && st !== 'finisher' && st !== 'dead' && p.z < 8) {
    const d = Math.max(1, Math.sqrt(dist2(p.x, p.y, mx, my)));
    const k = Math.min(d, s.pull * dt);
    p.x += ((mx - p.x) / d) * k; p.y += ((my - p.y) / d) * k;
    w.level.collide(p.x, p.y, p.r, tmp); p.x = tmp[0]; p.y = tmp[1];
  }
  rt.tick -= dt;
  if (rt.tick <= 0) {
    rt.tick = s.tick;
    if (p.state !== 'dead' && dist2(p.x, p.y, mx, my) < (s.grindR + p.r) ** 2) w.hitPlayer(s.grindDmg, mx, my, e.ref, 'grind', HF.TELE, IMPACT);
  }
  return rt.t >= s.dur;
}

/** Line charge (wall charge, headbutt): a wall hit after the wall charge exposes the boss */
function charge(w: World, e: Enemy, rt: BossRt, dt: number): boolean {
  const p = w.player, c = rt.atk === 'wallCharge' ? A.wallCharge : A.headbutt;
  const step = c.speed * dt, x0 = e.x, y0 = e.y;
  const blocked = w.level.collide(e.x + Math.cos(rt.dir) * step, e.y + Math.sin(rt.dir) * step, e.r, tmp, false, false);
  e.x = tmp[0]; e.y = tmp[1];
  if (!rt.hit && p.state !== 'dead' && segDist2(p.x, p.y, x0, y0, e.x, e.y) < (e.r + p.r) ** 2 && p.z < 16) {
    if (w.hitPlayer(c.dmg, e.x, e.y, e.ref, rt.atk, HF.TELE, KINETIC)) { rt.hit = true; p.vx += Math.cos(rt.dir) * 220; p.vy += Math.sin(rt.dir) * 220; }
  }
  const far = dist2(e.x, e.y, rt.sx, rt.sy) >= c.dist * c.dist;
  if (!blocked && !far) return false;
  if (blocked) {
    w.fx.emit('quake', e.x, e.y, 0, 44, 'boss');
    w.addShake(6);
    if (rt.atk === 'wallCharge') { rt.mode = 'exposed'; rt.left = MAHLWERK.exposeT; rt.t = 0; }
  }
  return true;
}
