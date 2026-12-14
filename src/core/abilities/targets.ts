/**
 * Target queries and the ability hit of the executors. Team-agnostic: team 1 hits enemies, team 0 hits the player.
 * Queries write ActorRefs into a buffer taken from a small stack (nested queries inside kill effects stay valid).
 */
import type { World } from '../world';
import { AF, type Cast } from './entities';
import { ACTOR_PLAYER, HF, isPlayer, type ActorRef } from '../types';
import { ABILITY_EXEC, POOL } from '../../data/balance';
import { applyDamage } from '../damage';
import { enemyAt } from '../actors';
import { angDiff, dist2 } from '../math';
import { pushHit, popHit } from '../combat/hitstack';
import { gainCharge, mixAbility, CS_ABILITY } from '../combat/charge';

const BUFS = [0, 1, 2, 3, 4, 5].map(() => new Int32Array(POOL.enemies));
const IDX = new Int32Array(POOL.enemies);
let bd = 0;
/** Take a query buffer; pair every grab with drop() */
export function grab(): Int32Array { return BUFS[Math.min(BUFS.length - 1, bd++)]; }
export function drop(): void { if (bd > 0) bd--; }

/** Opposing actors of `team` whose circle touches (x, y, r): refs into out, returns the count */
export function gather(w: World, team: 0 | 1, x: number, y: number, r: number, out: Int32Array): number {
  if (team === 0) {
    const p = w.player;
    if (p.state === 'dead') return 0;
    const rr = r + p.r;
    if (dist2(x, y, p.x, p.y) > rr * rr) return 0;
    out[0] = ACTOR_PLAYER;
    return 1;
  }
  const m = w.nearInto(x, y, r, IDX);
  let n = 0;
  for (let k = 0; k < m; k++) {
    const e = w.enemies[IDX[k]];
    if (!w.targetable(e)) continue;
    out[n++] = e.ref;
  }
  return n;
}

/** Position of a target ref into out [x, y, r]; false if gone */
export function refPos(w: World, ref: ActorRef, out: number[]): boolean {
  if (isPlayer(ref)) { const p = w.player; out[0] = p.x; out[1] = p.y; out[2] = p.r; return true; }
  const e = enemyAt(w, ref);
  if (!e) return false;
  out[0] = e.x; out[1] = e.y; out[2] = e.r;
  return true;
}

/** Is (px, py) inside the cone of half-angle `half` around `ang` from (x, y) (with a radius allowance r)? */
export function inCone(x: number, y: number, ang: number, half: number, px: number, py: number, r: number): boolean {
  const d = Math.sqrt(dist2(x, y, px, py));
  if (d <= r) return true;
  const allow = Math.asin(Math.min(1, r / Math.max(1, d)));
  return Math.abs(angDiff(ang, Math.atan2(py - y, px - x))) <= half + allow;
}
/** Distance of (px, py) to the segment from (x, y) along ang with length len */
export function segDist(x: number, y: number, ang: number, len: number, px: number, py: number): number {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const t = Math.max(0, Math.min(len, (px - x) * dx + (py - y) * dy));
  const qx = x + dx * t, qy = y + dy * t;
  return Math.sqrt(dist2(qx, qy, px, py));
}

export function castHas(c: Cast, ref: ActorRef): boolean {
  const n = Math.min(c.nHit, c.hits.length);
  for (let k = 0; k < n; k++) if (c.hits[k] === ref) return true;
  return false;
}
export function castMark(c: Cast, ref: ActorRef): void { c.hits[c.nHit % c.hits.length] = ref; c.nHit++; }

/**
 * One hit of a cast on `ref` (x `mul` of the stage damage and posture), from (sx, sy). All damage goes through
 * applyDamage with from = the cast's source (ability, summon), its tags, ability index and state. Melee abilities
 * gain charge per target (capped per cast). Returns the points dealt (-1 if ignored).
 */
export function castHit(w: World, c: Cast, ref: ActorRef, sx: number, sy: number, mul: number): number {
  const h = pushHit();
  if (!h) return -1;
  const tp = TP;
  if (!refPos(w, ref, tp)) { popHit(); return -1; }
  h.attacker = c.caster; h.team = c.team; h.from = c.from; h.ability = c.abIdx; h.tags = c.tags; h.type = c.type;
  h.amount = c.dmg * mul; h.posture = c.posture * mul; h.proc = c.proc;
  h.flags = c.team === 0 ? HF.TELE : 0;
  if (c.flags & AF.unblockable) h.flags |= HF.UNBLOCKABLE;
  h.x = sx; h.y = sy; h.dir = Math.atan2(tp[1] - sy, tp[0] - sx); h.knock = c.knock;
  h.status = c.status; h.statusT = c.statusT; h.statusChance = c.status >= 0 ? c.statusChance : 0;
  h.move = c.id; h.flinch = ABILITY_EXEC.flinch; h.abFlags = c.flags;
  const r = applyDamage(w, ref, h);
  const ignored = r.ignored, dealt = r.dealt;
  popHit();
  if (ignored) return -1;
  if (c.team === 1 && isPlayer(c.caster) && c.proc === 0) {
    if (!c.landed) { c.landed = true; mixAbility(w); }
    if (c.gain > 0 && c.gained < c.gainCap && gainOnce(c, ref)) {
      const g = Math.min(c.gain, c.gainCap - c.gained);
      c.gained += g;
      gainCharge(w, g, CS_ABILITY);
    }
  }
  return dealt;
}
const TP = [0, 0, 0];
/** true the first time `ref` is hit in this cast (records it) */
function gainOnce(c: Cast, ref: ActorRef): boolean {
  for (let k = 0; k < c.nGain; k++) if (c.gainRefs[k] === ref) return false;
  if (c.nGain >= c.gainRefs.length) return false;
  c.gainRefs[c.nGain++] = ref;
  return true;
}

/** Hit every opposing actor in a circle once (fresh query); returns the number hit */
export function hitCircle(w: World, c: Cast, x: number, y: number, r: number, mul: number): number {
  const buf = grab();
  const n = gather(w, c.team, x, y, r, buf);
  let k2 = 0;
  for (let k = 0; k < n; k++) if (castHit(w, c, buf[k], x, y, mul) >= 0) k2++;
  drop();
  return k2;
}
/** Hit every opposing actor in a cone (half-angle `half`, radius r) from (x, y) along ang */
export function hitCone(w: World, c: Cast, x: number, y: number, ang: number, half: number, r: number, mul: number): number {
  const buf = grab(), tp = TP2;
  const n = gather(w, c.team, x, y, r, buf);
  let k2 = 0;
  for (let k = 0; k < n; k++) {
    if (!refPos(w, buf[k], tp) || !inCone(x, y, ang, half, tp[0], tp[1], tp[2])) continue;
    if (castHit(w, c, buf[k], x, y, mul) >= 0) k2++;
  }
  drop();
  return k2;
}
/** Hit every opposing actor along a line (width wd) from (x, y) along ang, length len */
export function hitLine(w: World, c: Cast, x: number, y: number, ang: number, len: number, wd: number, mul: number): number {
  const buf = grab(), tp = TP2;
  const mx = x + Math.cos(ang) * len * 0.5, my = y + Math.sin(ang) * len * 0.5;
  const n = gather(w, c.team, mx, my, len * 0.5 + wd, buf);
  let k2 = 0;
  for (let k = 0; k < n; k++) {
    if (!refPos(w, buf[k], tp) || segDist(x, y, ang, len, tp[0], tp[1]) > wd + tp[2]) continue;
    if (castHit(w, c, buf[k], x, y, mul) >= 0) k2++;
  }
  drop();
  return k2;
}
const TP2 = [0, 0, 0];
