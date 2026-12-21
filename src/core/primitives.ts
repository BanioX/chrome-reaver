/**
 * Wiederverwendbare Bausteine für Fähigkeiten: Pulse, Kettenblitz, Schaden über Zeit, Sog, verzögerte Explosion,
 * dazu die Schleifen für Geschosse, Flächen und Trugbilder. Die eigentlichen Fähigkeiten (Teile, Merkmale)
 * entstehen in späteren Ausbaustufen aus diesen Bausteinen.
 */
import { blast, BLAST_ALL } from './affixes';
import { hitCoverAt, hitCoverIn } from './hazards';
import type { World } from './world';
import type { Enemy, Area, Proj } from './entities';
import { ACTOR_NONE, ACTOR_PLAYER, HF, resetHit, type ActorRef } from './types';
import { applyDamage } from './damage';
import { enemyAt } from './actors';
import type { LegacyStatusId as StatusId } from './types';
import { applyStatus } from './status';
import { dist2 } from './math';
import { CS_SHOT, gainCharge } from './combat/charge';

function hitAll(w: World, x: number, y: number, r: number, f: (e: Enemy) => void): number {
  let n = 0;
  w.near(x, y, r, (e) => { if (w.targetable(e)) { f(e); n++; } });
  return n;
}

/** Verzögerte Explosion: nach `delay` Sekunden Schaden im Radius (team 1 = trifft Gegner, 0 = trifft die Spielerfigur) */
export function delayedBlast(w: World, x: number, y: number, r: number, delay: number, dmg: number, team = 1, color = 0): Area | null {
  const a = w.area('blast', x, y, r, delay + 0.5, dmg, team);
  if (a) { a.a = delay; a.color = color; }
  return a;
}
/** Blitzeinschlag auf ein Ziel (folgt ihm bis zum Einschlag) */
export function boltAt(w: World, x: number, y: number, r: number, delay: number, dmg: number, owner = -1, color = 0x7fd8ff): Area | null {
  const a = w.area('bolt', x, y, r, delay + 0.5, dmg, 1);
  if (a) { a.a = delay; a.owner = owner; a.color = color; }
  return a;
}
/** Sog-Feld: zieht Gegner zur Mitte und entlädt sich am Ende */
export function magnetAt(w: World, x: number, y: number, r: number, life: number, pullForce: number, dmg: number, color = 0x7fd8ff): Area | null {
  const a = w.area('magnet', x, y, r, life, dmg, 1);
  if (a) { a.pull = pullForce; a.color = color; }
  return a;
}
/** Wirbel: wandert, zieht an, schadet in Takten. seek = sucht selbst Gegner */
export function tornadoAt(w: World, x: number, y: number, r: number, life: number, dmg: number, seek = true, color = 0x7fd8ff): Area | null {
  const a = w.area('tornado', x, y, r, life, dmg, 1);
  if (a) { a.pull = 60; a.flags = seek ? 1 : 0; a.color = color; }
  return a;
}
/** Gewitterfeld: schlägt in Abständen `every` auf zufällige Gegner im Radius ein */
export function stormAt(w: World, x: number, y: number, r: number, life: number, dmg: number, every: number, color = 0x7fd8ff): Area | null {
  const a = w.area('storm', x, y, r, life, dmg, 1);
  if (a) { a.a = every; a.color = color; }
  return a;
}
/** Falle: zündet, sobald ein Gegner darüber läuft, und betäubt `stun` Sekunden */
export function trapAt(w: World, x: number, y: number, r: number, life: number, dmg: number, stun = 1): Area | null {
  const a = w.area('mine', x, y, r, life, dmg, 1);
  if (a) a.b = stun;
  return a;
}

export function pulse(w: World, x: number, y: number, r: number, mult: number, stun: number, status: StatusId | undefined, statusT: number, col: number): void {
  w.fx.emit('explode', x, y, 0, r, 'pulse', col);
  w.addShake(5);
  hitAll(w, x, y, r, (e) => {
    w.hitEnemy(e, { kind: 'skill', mult, dir: Math.atan2(e.y - y, e.x - x), x, y, knock: 160, stagger: 0.7, unblockable: true, status, statusT, move: 'pulse', style: 8 });
    if (stun) applyStatus(w, e, 'stun', stun);
  });
}

/** Kettenblitz von Gegner zu Gegner */
export function chainFrom(w: World, from: Enemy, n: number, range: number, mult: number, status: StatusId | undefined | undefined, statusT: number, col: number, overload = false): void {
  let cur = from;
  const seen = new Set<number>([from.idx]);
  for (let i = 0; i < n; i++) {
    let best: Enemy | null = null, bd = range * range;
    // markierte Ziele (Daten-Spike) zuerst
    w.near(cur.x, cur.y, range, (e) => {
      if (seen.has(e.idx) || !w.targetable(e)) return;
      const d = dist2(cur.x, cur.y, e.x, e.y) * (e.markT > 0 ? 0.3 : 1);
      if (d < bd) { bd = d; best = e; }
    });
    if (!best) break;
    const b = best as Enemy;
    seen.add(b.idx);
    w.fx.emit('chain', cur.x, cur.y, 0, 0, 'chain', col, 10, b.x, b.y);
    w.hitEnemy(b, { kind: 'skill', mult: mult * Math.pow(0.92, i), dir: Math.atan2(b.y - cur.y, b.x - cur.x), x: cur.x, y: cur.y, status, statusT, stagger: 0.25, unblockable: true, move: 'chain', style: 3 });
    if (overload) applyStatus(w, b, 'overload', 3, 1);
    cur = b;
  }
}

// ======================================================================== Geschosse
const pbuf = new Int32Array(32);
/**
 * Projectiles on the dense list: enemy side (team 0) hits the player, player side (team 1) hits enemies through
 * applyDamage. Hit memory = the last PROJ_HIT_MEMORY enemy refs (idx + gen), no bitmask aliasing. Combo and posture
 * count once per SHOT (first pellet that lands), not per pellet. Homing only while the target ref is still valid.
 */
export function updateProjs(w: World, edt: number, pdt: number): void {
  const p = w.player, out = projOut, pool = w.projPool;
  for (let k = 0; k < pool.n; k++) {
    const q = pool.items[pool.act[k]];
    if (!q.alive) continue;
    const dt = q.team === 1 ? pdt : edt;
    if (dt <= 0) continue;
    q.t += dt;
    if (q.home >= 0) {
      const t = enemyAt(w, q.home);
      if (!t) q.home = ACTOR_NONE;
      else {
        const sp = Math.hypot(q.vx, q.vy), a = Math.atan2(t.y - q.y, t.x - q.x);
        q.vx += (Math.cos(a) * sp - q.vx) * Math.min(1, dt * 8); q.vy += (Math.sin(a) * sp - q.vy) * Math.min(1, dt * 8);
      }
    }
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.t >= q.life) { q.alive = false; if (q.kind === 'wave' && q.data === 1) splitWave(w, q.x, q.y, Math.atan2(q.vy, q.vx), q.dmg, q.color); continue; }
    if (q.kind !== 'wave' && w.level.collide(q.x, q.y, 1, out)) { q.alive = false; if (q.team === 1 && w.room) hitCoverAt(w, q.x, q.y, q.dmg); w.fx.emit('spark', q.x, q.y, 0, 0, 'wall', q.color); continue; }
    if (q.team === 0) {
      for (const g of w.ghosts) if (g.alive && !g.clone && dist2(g.x, g.y, q.x, q.y) < 64) { g.life = Math.min(g.life, 0.05); q.alive = false; break; }
      if (!q.alive) continue;
      if (dist2(p.x, p.y, q.x, q.y) < (p.r + q.r) ** 2 && p.z < 20) {
        if (enemyShotHit(w, q) || w.real >= p.iframes) q.alive = false;
        continue;
      }
    } else {
      const n = w.nearInto(q.x, q.y, q.r, pbuf);
      for (let j = 0; j < n; j++) {
        const e = w.enemies[pbuf[j]];
        if (!w.targetable(e) || projHas(q, e.ref)) continue;
        q.hits[q.nHit % q.hits.length] = e.ref; q.nHit++;
        const h = resetHit(w.hit);
        h.attacker = q.owner === ACTOR_NONE ? ACTOR_PLAYER : q.owner; h.team = 1; h.from = q.from; h.type = q.type; h.amount = q.dmg; h.posture = q.posture;
        h.flags = q.flags; h.x = q.x - q.vx * 0.05; h.y = q.y - q.vy * 0.05; h.dir = Math.atan2(q.vy, q.vx); h.knock = q.knock; h.flinch = 0.12; h.move = q.kind;
        h.tags = q.tags; h.ability = q.ability; h.abFlags = q.abFlags; h.proc = q.proc; h.fam = q.fam;
        h.status = q.status; h.statusT = q.statusT; h.statusChance = q.statusChance;
        // a shot (all pellets) counts once for combo and posture
        let first = false;
        if (q.shot > 0) { if (p.shotHit === q.shot) h.flags |= HF.NO_COMBO | HF.NO_POSTURE; else { p.shotHit = q.shot; first = true; } }
        const r = applyDamage(w, e.ref, h);
        if (r.ignored) continue;
        // R4 (Teil 2.3): the first hit of a normal shot from ranged stance charges a little
        if (first && p.shotGain[q.shot & 15] > 0) gainCharge(w, p.shotGain[q.shot & 15], CS_SHOT);
        if (--q.pierce < 0) { q.alive = false; break; }
      }
    }
  }
}
const projOut = [0, 0];
/** An enemy-side projectile hits the player (full hit: type, posture-free, state of the projectile) */
function enemyShotHit(w: World, q: Proj): boolean {
  const h = resetHit(w.hit);
  h.attacker = q.owner; h.team = 0; h.from = q.from; h.type = q.type; h.amount = q.dmg; h.flags = q.flags;
  h.x = q.x - q.vx * 0.05; h.y = q.y - q.vy * 0.05; h.dir = Math.atan2(w.player.y - h.y, w.player.x - h.x); h.move = 'shot';
  h.tags = q.tags; h.ability = q.ability; h.status = q.status; h.statusT = q.statusT; h.statusChance = q.statusChance;
  return applyDamage(w, ACTOR_PLAYER, h).ignored === 0;
}
function projHas(q: Proj, ref: ActorRef): boolean {
  const n = Math.min(q.nHit, q.hits.length);
  for (let k = 0; k < n; k++) if (q.hits[k] === ref) return true;
  return false;
}
function splitWave(w: World, x: number, y: number, a: number, dmg: number, col: number): void {
  for (const o of [-0.8, 0.8]) {
    const q = w.proj('wave', x, y, Math.cos(a + o) * 240, Math.sin(a + o) * 240, dmg * 0.6, 1, 0.4, 12, col);
    if (q) q.pierce = 99;
  }
}
// ======================================================================== Flächen
export function updateAreas(w: World, dt: number): void {
  const p = w.player;
  for (const a of w.areas) {
    if (!a.alive) continue;
    a.t += dt;
    if (a.t >= a.life) { a.alive = false; endArea(w, a); continue; }
    switch (a.kind) {
      case 'tornado': tornado(w, a, dt); break;
      case 'magnet': w.near(a.x, a.y, a.r, (e) => pull(e, a, dt)); break;
      case 'bolt': {
        if (!(a.flags & 128) && a.t >= a.a) {
          a.flags |= 128;
          const t = a.owner >= 0 ? w.enemies[a.owner] : null;
          const bx = t && t.alive ? t.x : a.x, by = t && t.alive ? t.y : a.y;
          a.x = bx; a.y = by;
          w.fx.emit('beam', bx, by - 220, Math.PI / 2, 220, 'bolt', a.color, 0, bx, by);
          w.fx.emit('explode', bx, by, 0, a.r, 'bolt', a.color);
          w.addShake(3);
          const hit: Enemy[] = [];
          w.near(bx, by, a.r, (e) => { if (w.targetable(e)) { w.hitEnemy(e, { kind: 'skill', mult: a.dmg, dir: Math.atan2(e.y - by, e.x - bx), x: bx, y: by, knock: 80, stagger: 0.5, status: 'shock', statusT: 2, unblockable: true, move: 'bolt', style: 9 }); hit.push(e); } });
          if (a.flags & 2) for (const e of hit) chainFrom(w, e, 2, 70, a.dmg * 0.4, 'shock', 1.5, a.color);
          if (a.flags & 1) { const s = w.area('storm', bx, by, a.r, 3, a.dmg * 0.4, 1); if (s) { s.a = 0.4; s.color = a.color; s.pull = 18; } }
          a.life = a.t + 0.2;
        }
        break;
      }
      case 'storm': storm(w, a, dt); break;
      case 'trail': tick(w, a, dt, 0.25, a.r); break;
      case 'mine': {
        if (a.t < 0.5) break;
        let boom = false;
        w.near(a.x, a.y, a.r, (e) => { if (w.hostile(e) && e.z < 10) { boom = true; return true; } });
        if (boom) { a.alive = false; mineBoom(w, a); }
        break;
      }
      case 'blast': {
        if (!(a.flags & 128) && a.t >= a.a) {
          a.flags |= 128;
          w.fx.emit('explode', a.x, a.y, 0, a.r, 'blast', a.color || 0xff8a2a);
          w.addShake(3);
          if (w.room) hitCoverIn(w, a.x, a.y, a.r, a.team === 1 ? a.dmg * (w.player.mw?.dmg ?? 10) : a.dmg);
          if (a.team === 1) w.near(a.x, a.y, a.r, (e) => { if (w.targetable(e)) w.hitEnemy(e, { kind: 'skill', mult: a.dmg, dir: Math.atan2(e.y - a.y, e.x - a.x), x: a.x, y: a.y, knock: 140, stagger: 0.5, unblockable: true, move: 'blast', style: 6, status: a.flags & 4 ? 'stun' : undefined, statusT: 1 }); });
          else if (a.flags & BLAST_ALL) blast(w, a.x, a.y, a.r, a.dmg, a.dmg * 2, ACTOR_NONE, null, true, 0);
          else if (dist2(a.x, a.y, p.x, p.y) < (a.r + p.r) ** 2) w.hitPlayer(a.dmg, a.x, a.y, ACTOR_NONE, 'blast', HF.TELE, 3);
          a.life = a.t + 0.1;
        }
        break;
      }
      case 'ring': {
        // Schallwelle (Gegner): wächst, trifft die Spielerfigur an der Kante
        a.r = 4 + a.a * a.t;
        const d = Math.sqrt(dist2(a.x, a.y, p.x, p.y));
        if (!(a.flags & 1) && Math.abs(d - a.r) < 7 && p.z < 12) { if (w.hitPlayer(a.dmg, a.x, a.y, a.owner >= 0 ? w.enemies[a.owner].ref : ACTOR_NONE, 'wave', HF.TELE)) a.flags |= 1; else if (w.real < p.iframes) a.flags |= 1; }
        if (a.r >= a.b) a.alive = false;
        break;
      }
      default: break;
    }
  }
}

function endArea(w: World, a: Area): void {
  switch (a.kind) {
    case 'magnet': {
      w.fx.emit('explode', a.x, a.y, 0, a.flags & 1 ? 60 : 30, 'magnet', a.color);
      w.near(a.x, a.y, a.flags & 1 ? 60 : 40, (e) => {
        if (!w.targetable(e)) return;
        w.hitEnemy(e, { kind: 'skill', mult: a.dmg * (a.flags & 1 ? 2 : 1), dir: Math.atan2(e.y - a.y, e.x - a.x), x: a.x, y: a.y, knock: a.flags & 1 ? 160 : 20, stagger: 0.4, unblockable: true, move: 'magnet', style: 8 });
        if (a.a) applyStatus(w, e, 'stun', a.a);
        if (a.owner === 1) applyStatus(w, e, 'shock', a.b || 2);
      });
      w.addShake(3);
      break;
    }
    case 'tornado':
      if (a.flags & 16) { w.near(a.x, a.y, a.r * 1.4, (e) => { if (w.targetable(e)) applyStatus(w, e, 'shock', 3); }); }
      break;
    default: break;
  }
}

export function pull(e: Enemy, a: Area, dt: number): void {
  if (!e.alive || e.def.mass >= 50 || e.boss) return;
  const dx = a.x - e.x, dy = a.y - e.y, d = Math.hypot(dx, dy) || 1;
  const f = (a.pull / Math.max(0.6, e.def.mass)) * dt * (d > 8 ? 1 : 0.2);
  e.x += (dx / d) * Math.min(f, d); e.y += (dy / d) * Math.min(f, d);
}
export function tick(w: World, a: Area, dt: number, every: number, r: number): void {
  a.tick -= dt;
  if (a.tick > 0) return;
  a.tick = every;
  w.near(a.x, a.y, r, (e) => { if (w.targetable(e)) w.hitEnemy(e, { kind: 'dot', mult: a.dmg, dir: 0, x: a.x, y: a.y, unblockable: true, color: a.color }); });
}
function tornado(w: World, a: Area, dt: number): void {
  if (a.flags & 1) { // sucht Gegner
    const t = (a.flags & 8) && w.intent.point ? { x: w.intent.px, y: w.intent.py } : w.nearest(a.x, a.y, 160, (e) => w.targetable(e));
    if (t) { const dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy) || 1; const sp = a.flags & 8 ? 90 : 75; a.vx += ((dx / d) * sp - a.vx) * dt * 3; a.vy += ((dy / d) * sp - a.vy) * dt * 3; }
  }
  a.x += a.vx * dt; a.y += a.vy * dt;
  w.near(a.x, a.y, a.r * 2.4, (e) => pull(e, a, dt));
  tick(w, a, dt, 0.2, a.r);
  // zwei Tornados verschmelzen (Evolution III)
  if (a.flags & 2) for (const o of w.areas) {
    if (o === a || !o.alive || o.kind !== 'tornado' || !(o.flags & 2)) continue;
    if (dist2(a.x, a.y, o.x, o.y) < (a.r + o.r) ** 2 * 0.5) {
      o.alive = false;
      a.r *= 1.6; a.dmg *= 2; a.pull *= 1.5; a.flags = (a.flags & ~2) | 16; a.life = Math.max(a.life, a.t + 2.5);
      w.fx.emit('explode', a.x, a.y, 0, a.r, 'merge', a.color); w.addShake(3);
    }
  }
}
function storm(w: World, a: Area, dt: number): void {
  const p = w.player;
  if (a.flags & 1) { a.x = p.x; a.y = p.y; }
  a.tick -= dt;
  if (a.tick > 0) return;
  a.tick = a.a;
  const n = a.flags & 16 ? a.b : 1;
  for (let k = 0; k < n; k++) {
    const list: Enemy[] = [];
    w.near(a.x, a.y, a.r, (e) => { if (w.targetable(e)) list.push(e); });
    if (!list.length) return;
    const e = w.rng.pick(list);
    w.fx.emit('beam', e.x, e.y - 200, Math.PI / 2, 200, 'bolt', a.color, 0, e.x, e.y);
    w.fx.emit('explode', e.x, e.y, 0, a.pull || 22, 'bolt', a.color);
    w.near(e.x, e.y, a.pull || 22, (o) => { if (w.targetable(o)) w.hitEnemy(o, { kind: 'skill', mult: a.dmg, dir: 0, x: e.x, y: e.y, stagger: 0.35, unblockable: true, status: a.flags & 2 || a.flags & 8 ? (a.flags & 8 ? 'stun' : 'shock') : undefined, statusT: 1.5, move: 'storm', style: 3 }); });
  }
}
function mineBoom(w: World, a: Area): void {
  w.fx.emit('explode', a.x, a.y, 0, a.r * 1.4, 'mine', 0x3ff0ff);
  w.addShake(3);
  w.near(a.x, a.y, a.r * 1.4, (e) => {
    if (!w.targetable(e)) return;
    w.hitEnemy(e, { kind: 'skill', mult: a.dmg, dir: Math.atan2(e.y - a.y, e.x - a.x), x: a.x, y: a.y, knock: 120, stagger: 0.5, unblockable: true, move: 'mine', style: 6 });
    applyStatus(w, e, 'stun', a.b || 1);
  });
}

// ======================================================================== Trugbilder
export function updateGhosts(w: World, dt: number): void {
  for (const g of w.ghosts) {
    if (!g.alive) continue;
    g.t += dt;
    g.life -= dt;
    if (g.mode === 3 || g.clone) {
      g.hitCd -= dt;
      const e = w.nearest(g.x, g.y, g.clone ? 140 : 60, (x) => w.targetable(x));
      if (e) {
        const d = Math.sqrt(dist2(g.x, g.y, e.x, e.y));
        g.face = Math.atan2(e.y - g.y, e.x - g.x);
        if (d > e.r + 12) { const sp = 160 * dt; g.x += Math.cos(g.face) * sp; g.y += Math.sin(g.face) * sp; g.anim = 'run'; }
        else if (g.hitCd <= 0) {
          g.hitCd = g.clone ? 0.45 : 0.6;
          g.anim = g.anim === 'atk1' ? 'atk2' : 'atk1';
          w.fx.emit('slash', g.x, g.y, g.face, 30, g.anim, 0, 0, 0, 0, -1);
          w.hitEnemy(e, { kind: 'ghost', mult: g.dmg || 0.4, dir: g.face, x: g.x, y: g.y, knock: 40, stagger: 0.2, move: 'ghost', style: 2 });
        }
      }
    }
    if (g.life <= 0) {
      g.alive = false;
      if (g.mode === 1 || g.mode === 2) {
        w.fx.emit('ghostBoom', g.x, g.y, 0, g.mode === 1 ? 36 : 44, g.mode === 1 ? 'boom' : 'stun', 0x3ff0ff);
        w.near(g.x, g.y, g.mode === 1 ? 36 : 44, (e) => {
          if (!w.targetable(e)) return;
          if (g.mode === 1) w.hitEnemy(e, { kind: 'ghost', mult: 1.3, dir: Math.atan2(e.y - g.y, e.x - g.x), x: g.x, y: g.y, knock: 120, stagger: 0.4, unblockable: true, move: 'ghostBoom', style: 6 });
          else applyStatus(w, e, 'stun', 1.4);
        });
      }
    }
  }
}

