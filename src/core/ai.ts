/**
 * Verhalten der Gegner: Bewegung (Flussfeld um Hindernisse herum) und angekündigte Angriffe.
 * Jeder Angriff hat eine sichtbare Ausholphase (Warnanzeige) – darauf beruht das Perfekt-Ausweichen.
 */
import { tickEnemyCast } from './abilities';
import type { World } from './world';
import { GRAVITY } from './world';
import type { Enemy } from './entities';
import type { EnemyAttack } from './types';
import { TILE } from './level';
import { angDiff, dist2, segDist2, turnTo, TAU } from './math';
import { updateBoss } from './boss';
import { healEnemy } from './damage';
import { HF } from './types';
import { ENEMY_BURST, ENEMY_FIRE_RATE_MUL, ENEMY_LASER_T, WEAK_PUNCH, WEAPON_BASE } from '../data/balance';

/** Fallback when every attack of an enemy was torn off: weak punches (attack index WEAK_ATK) */
const WEAK: EnemyAttack = { kind: 'melee', windup: WEAK_PUNCH.windup, range: WEAK_PUNCH.range, cd: WEAK_PUNCH.cd, dmg: WEAK_PUNCH.dmg };
export const WEAK_ATK = 31;
/** The attack an enemy is running (or about to) */
export const atkOf = (e: Enemy): EnemyAttack => (e.atk === WEAK_ATK ? WEAK : e.def.attacks[e.atk]);
/** Enemy guns (design 2.3): 'shot' and 'burst' fire bursts after a laser-sight telegraph */
const isGun = (a: EnemyAttack): boolean => a.kind === 'shot' || a.kind === 'burst';
/** windup of an attack; guns always aim ENEMY_LASER_T with the laser sight */
export const windupOf = (a: EnemyAttack): number => (isGun(a) ? ENEMY_LASER_T : a.windup);
/** time between two shots of an enemy burst: the player's pulse rate x ENEMY_FIRE_RATE_MUL */
const GUN_INTERVAL = 1 / (WEAPON_BASE.pulse.rate * ENEMY_FIRE_RATE_MUL);

// ---------------------------------------------------------------- Flussfeld zum Ziel (Breitensuche auf Kacheln)
interface Flow { d: Int16Array; q: Int32Array; tile: number; t: number; }
const flows = new WeakMap<World, Flow>();
function flowOf(w: World): Flow {
  let f = flows.get(w);
  if (!f) { f = { d: new Int16Array(w.level.cols * w.level.rows), q: new Int32Array(w.level.cols * w.level.rows), tile: -1, t: 0 }; flows.set(w, f); }
  const L = w.level, p = w.player;
  const tile = Math.floor(p.y / TILE) * L.cols + Math.floor(p.x / TILE);
  if (tile !== f.tile && w.time - f.t > 0.2) {
    f.tile = tile; f.t = w.time;
    const d = f.d; d.fill(32767);
    const q = f.q;
    let h = 0, t = 0;
    if (tile >= 0 && tile < d.length) { d[tile] = 0; q[t++] = tile; }
    while (h < t) {
      const c = q[h++], cx = c % L.cols, cy = (c / L.cols) | 0, nd = d[c] + 1;
      if (nd > 120) continue;
      for (let k = 0; k < 4; k++) {
        const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
        const n = ny * L.cols + nx;
        if (d[n] <= nd || L.tiles[n] !== 0) continue;
        d[n] = nd; q[t++] = n;
      }
    }
  }
  return f;
}

/** Richtung zum Ziel: direkt, wenn nah und frei, sonst dem Flussfeld folgen */
function steer(w: World, e: Enemy, tx: number, ty: number, out: number[]): void {
  const d2 = dist2(e.x, e.y, tx, ty);
  const toPlayer = Math.abs(tx - w.player.x) < 1 && Math.abs(ty - w.player.y) < 1;
  if (e.def.fly || d2 < 56 * 56 || !toPlayer) { const d = Math.sqrt(d2) || 1; out[0] = (tx - e.x) / d; out[1] = (ty - e.y) / d; return; }
  const f = flowOf(w), L = w.level;
  const cx = Math.floor(e.x / TILE), cy = Math.floor(e.y / TILE);
  let best = f.d[cy * L.cols + cx] ?? 32767, bx = 0, by = 0;
  for (let k = 0; k < 8; k++) {
    const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
    const nx = cx + dx, ny = cy + dy;
    if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
    if (k >= 4 && (L.tiles[cy * L.cols + nx] !== 0 || L.tiles[ny * L.cols + cx] !== 0)) continue;
    const v = f.d[ny * L.cols + nx];
    if (v < best) { best = v; bx = dx; by = dy; }
  }
  if (bx || by) { const tx2 = (cx + bx + 0.5) * TILE, ty2 = (cy + by + 0.5) * TILE; const d = Math.hypot(tx2 - e.x, ty2 - e.y) || 1; out[0] = (tx2 - e.x) / d; out[1] = (ty2 - e.y) / d; }
  else { const d = Math.sqrt(d2) || 1; out[0] = (tx - e.x) / d; out[1] = (ty - e.y) / d; }
}

const tmp = [0, 0];
function walk(w: World, e: Enemy, tx: number, ty: number, speedF: number, dt: number, keep = 0): void {
  const d = Math.hypot(tx - e.x, ty - e.y);
  if (d <= keep) return;
  steer(w, e, tx, ty, tmp);
  const sp = e.def.speed * e.speed * speedF * (e.slow > 0 ? 0.5 : 1) * relayBuff(w, e);
  e.x += tmp[0] * sp * dt; e.y += tmp[1] * sp * dt;
  e.face = turnTo(e.face, Math.atan2(tmp[1], tmp[0]), dt * 8);
}
function flee(w: World, e: Enemy, fx: number, fy: number, speedF: number, dt: number): void {
  const a = Math.atan2(e.y - fy, e.x - fx) + Math.sin(w.time * 1.3 + e.idx) * 0.6;
  const sp = e.def.speed * e.speed * speedF * (e.slow > 0 ? 0.5 : 1);
  e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt;
  e.face = turnTo(e.face, a, dt * 6);
}

/** Ziel des Gegners: die Spielerfigur oder ein Trugbild in der Nähe */
function pickTarget(w: World, e: Enemy, out: number[]): number {
  const p = w.player;
  let tx = p.x, ty = p.y, bd = dist2(e.x, e.y, p.x, p.y), who = -1;
  for (const g of w.ghosts) {
    if (!g.alive) continue;
    const d = dist2(e.x, e.y, g.x, g.y) * 0.6;
    if (d < bd && d < 160 * 160) { bd = d; tx = g.x; ty = g.y; who = -2; }
  }
  out[0] = tx; out[1] = ty;
  return who;
}

function relayBuff(w: World, e: Enemy): number {
  if (e.def.ai === 'relay') return 1;
  let f = 1;
  if (w.relays === 0) return 1;
  for (const o of w.enemies) if (o.alive && o.def.ai === 'relay' && dist2(o.x, o.y, e.x, e.y) < 130 * 130) { f = 1.3; break; }
  return f;
}

// ---------------------------------------------------------------- Hauptschleife je Gegner
export function updateEnemy(w: World, e: Enemy, dt: number): void {
  e.st += dt;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  // Physik: Rückstoss, Luft
  e.x += e.vx * dt; e.y += e.vy * dt;
  const fr = Math.exp(-dt * (e.z > 2 && !e.def.fly ? 2 : 9));
  e.vx *= fr; e.vy *= fr;
  if (!e.def.fly && (e.z > 0 || e.vz !== 0)) {
    e.vz -= GRAVITY * (e.juggle > 0 ? 0.42 : 1) * dt;
    e.z += e.vz * dt;
    if (e.juggle > 0) e.juggle -= dt;
    if (e.z <= 0) {
      e.z = 0;
      if (e.smashed) {
        e.smashed = false;
        w.fx.emit('slam', e.x, e.y, 0, 30);
        w.addShake(3);
        w.hitEnemy(e, { kind: 'skill', mult: 1.2, dir: 0, x: e.x, y: e.y, unblockable: true, move: 'smash', style: 12 });
        w.near(e.x, e.y, 34, (o) => { if (o !== e && w.targetable(o) && o.z < 4) w.hitEnemy(o, { kind: 'skill', mult: 0.6, dir: Math.atan2(o.y - e.y, o.x - e.x), x: e.x, y: e.y, knock: 120, stagger: 0.4, move: 'smash', style: 4 }); });
        e.vz = 90; e.z = 0.1;
      } else { e.vz = 0; if (e.state === 'air') { e.state = 'down'; e.st = 0; } }
    }
  } else if (e.def.fly) {
    const h = e.def.hover ?? 8;
    e.z += (h - e.z) * Math.min(1, dt * 4);
  }
  if ((e.castAb || e.castT > 0) && tickEnemyCast(w, e.ref, dt)) return;
  if (e.boss) { updateBoss(w, e, dt); return; }
  if (e.staggerT > 0 || e.flinch > 0) return;
  if (e.stun > 0 || e.state === 'air' || (e.z > 3 && !e.def.fly)) return;
  if (e.state === 'down') { if (e.st > 0.45) { e.state = 'idle'; e.st = 0; } return; }
  if (e.phaseOut > 0) e.phaseOut -= dt;

  if (e.atkCd > 0) e.atkCd -= dt * w.diff.aggression;
  pickTarget(w, e, tmp);
  const tx = tmp[0], ty = tmp[1];
  e.tx = tx; e.ty = ty;
  switch (e.def.ai) {
    case 'swarm': case 'melee': case 'shield': case 'splitter': case 'mech': case 'golem': case 'bomber':
      brawler(w, e, tx, ty, dt); break;
    case 'ranged': case 'sniper': case 'dropper': case 'sonic':
      shooter(w, e, tx, ty, dt); break;
    case 'charger': chargerAi(w, e, tx, ty, dt); break;
    case 'turret': turretAi(w, e, tx, ty, dt); break;
    case 'relay': break;
    case 'healer': healerAi(w, e, dt); break;
    case 'dummy': if (w.time - e.hitT > 3) healEnemy(e, e.structureMax); break;
    default: brawler(w, e, tx, ty, dt);
  }
}

// ---------------------------------------------------------------- Angriffe
function startAttack(w: World, e: Enemy, i: number, tx: number, ty: number): void {
  const a = i === WEAK_ATK ? WEAK : e.def.attacks[i];
  e.state = 'windup'; e.st = 0; e.atk = i;
  e.face = Math.atan2(ty - e.y, tx - e.x);
  e.tx = tx; e.ty = ty;
  const tel = w.area('telegraph', e.x, e.y, a.r ?? a.range, windupOf(a), 0, 0);
  e.tel = tel ? tel.idx : -1;
  if (tel) {
    tel.owner = e.idx;
    if (a.kind === 'laser' || a.kind === 'charge' || a.kind === 'dashcut') { tel.shape = 1; tel.a = e.face; tel.b = a.range; }
    else if (a.kind === 'melee') { tel.shape = 2; tel.a = e.face; tel.r = a.range + 6; }
    else if (a.kind === 'bomb') { tel.x = tx; tel.y = ty; tel.r = a.r ?? 26; }
    else if (isGun(a)) { tel.shape = 1; tel.a = e.face; tel.b = a.range; } // laser sight along the aim
    else tel.r = a.r ?? 30;
  }
}

function canHitPlayerArc(w: World, e: Enemy, range: number, arc: number): boolean {
  const p = w.player;
  const d = Math.sqrt(dist2(e.x, e.y, p.x, p.y));
  if (d > range + e.r + p.r) return false;
  return Math.abs(angDiff(e.face, Math.atan2(p.y - e.y, p.x - e.x))) < arc;
}

/** Ausholen → Ausführen → Erholen (gemeinsam für alle Angriffe) */
function runAttack(w: World, e: Enemy, dt: number): boolean {
  if (e.state === 'recover') { if (e.st > 0.45) { e.state = 'chase'; e.st = 0; } return true; }
  if (e.state === 'active') { activeAttack(w, e, dt); return true; }
  if (e.state !== 'windup') return false;
  const a = atkOf(e);
  const p = w.player;
  // Ziel bis kurz vor dem Schlag nachführen
  const wu = windupOf(a);
  if (e.st < wu * 0.7 && a.kind !== 'bomb') e.face = turnTo(e.face, Math.atan2(p.y - e.y, p.x - e.x), dt * (a.kind === 'laser' ? 1.5 : 4));
  if (e.tel >= 0) { const t = w.areas[e.tel]; if (t.alive && t.kind === 'telegraph' && t.owner === e.idx) { t.x = a.kind === 'bomb' ? t.x : e.x; t.y = a.kind === 'bomb' ? t.y : e.y; if (t.shape) t.a = e.face; } }
  const left = wu - e.st;
  // Warnung für das Perfekt-Ausweichen
  // Nur angekündigte Angriffe (Design 2.2): Nahkampf, Ansturm, Stampfer, Explosion, Bombe. Gewöhnliche Schüsse
  // (shot, burst, laser) geben kein Perfekt-Ausweichen.
  if (left < 0.2 && warnsFor(w, e, a)) w.warn(e, left);
  if (e.st >= wu) fire(w, e, a);
  return true;
}

/** trifft dieser angekündigte Angriff die Spielerfigur? (false für Feuerwaffen) */
function warnsFor(w: World, e: Enemy, a: EnemyAttack): boolean {
  const p = w.player;
  switch (a.kind) {
    case 'melee': return canHitPlayerArc(w, e, a.range + 8, 1.3);
    case 'explode': case 'slam': case 'ring': return dist2(e.x, e.y, p.x, p.y) < ((a.r ?? 30) + 6) ** 2;
    case 'bomb': {
      const t = e.tel >= 0 ? w.areas[e.tel] : null;
      return t !== null && t.alive ? dist2(t.x, t.y, p.x, p.y) < ((a.r ?? 30) + p.r + 6) ** 2 : true;
    }
    case 'charge': case 'dashcut': return dist2(e.x, e.y, p.x, p.y) < (a.range + 40) ** 2;
    default: return false;
  }
}

function fire(w: World, e: Enemy, a: EnemyAttack): void {
  const p = w.player;
  e.atkCd = a.cd * w.rng.range(0.85, 1.2);
  e.state = 'recover'; e.st = 0; e.tel = -1;
  const dmg = a.dmg;
  switch (a.kind) {
    case 'melee': {
      w.fx.emit('slash', e.x, e.y, e.face, a.range, 'enemy', 0xff2f6e, e.z);
      if (hitGhostsArc(w, e, a.range)) break;
      if (canHitPlayerArc(w, e, a.range, 1.2) && Math.abs(p.z - e.z) < 24) w.hitPlayer(dmg, e.x, e.y, e.ref, 'melee', HF.TELE);
      break;
    }
    case 'shot': case 'burst': {
      // a burst of ENEMY_BURST shots (or `n`), one every GUN_INTERVAL along the sighted line; the first one now
      e.state = 'active'; e.st = 0;
      e.c = a.n ?? (ENEMY_BURST[0] + w.rng.int(ENEMY_BURST[1] - ENEMY_BURST[0] + 1));
      gunShot(w, e, a);
      break;
    }
    case 'laser': {
      const x2 = e.x + Math.cos(e.face) * a.range, y2 = e.y + Math.sin(e.face) * a.range;
      w.fx.emit('beam', e.x, e.y, e.face, a.range, 'laser', 0xff3355, e.z, x2, y2);
      if (segDist2(p.x, p.y, e.x, e.y, x2, y2) < 8 * 8 && w.level.los(e.x, e.y, p.x, p.y)) w.hitPlayer(dmg, e.x, e.y, e.ref, 'laser');
      break;
    }
    case 'charge': case 'dashcut': {
      e.state = 'active'; e.st = 0; e.c = 0;
      e.vx = 0; e.vy = 0;
      break;
    }
    case 'explode': {
      w.fx.emit('explode', e.x, e.y, 0, a.r ?? 30, e.def.id, 0xff8a2a);
      w.addShake(4);
      if (dist2(e.x, e.y, p.x, p.y) < ((a.r ?? 30) + p.r) ** 2) w.hitPlayer(dmg, e.x, e.y, e.ref, 'blast', HF.TELE);
      w.killEnemy(e, 0, 1);
      break;
    }
    case 'slam': {
      w.fx.emit('quake', e.x, e.y, 0, a.r ?? 40, e.def.id);
      w.addShake(4);
      if (dist2(e.x, e.y, p.x, p.y) < ((a.r ?? 40) + p.r) ** 2 && p.z < 16) w.hitPlayer(dmg, e.x, e.y, e.ref, 'slam', HF.TELE);
      break;
    }
    case 'ring': {
      if (!a.n) { // Schallwelle als wachsender Ring
        const r = w.area('ring', e.x, e.y, 4, (a.r ?? 160) / (a.speed ?? 120), dmg, 0);
        if (r) { r.a = a.speed ?? 120; r.owner = e.idx; r.b = a.r ?? 160; }
      } else for (let k = 0; k < a.n; k++) {
        const ang = (k / a.n) * TAU + w.time;
        const q = w.proj('orb', e.x, e.y, Math.cos(ang) * (a.speed ?? 110), Math.sin(ang) * (a.speed ?? 110), dmg, 0, 2.4, 3, 0xff7ad9);
        if (q) q.owner = e.ref;
      }
      w.fx.emit('shot', e.x, e.y, 0, a.n ?? 0, e.def.id);
      break;
    }
    case 'bomb': {
      const t0 = e.tel >= 0 ? w.areas[e.tel] : null;
      const t = t0 && t0.alive && t0.kind === 'telegraph' && t0.owner === e.idx ? t0 : null;
      const bx = t ? t.x : e.tx, by = t ? t.y : e.ty;
      w.fx.emit('explode', bx, by, 0, a.r ?? 26, 'bomb', 0xff8a2a);
      if (dist2(bx, by, p.x, p.y) < ((a.r ?? 26) + p.r) ** 2) w.hitPlayer(dmg, bx, by, e.ref, 'blast', HF.TELE);
      break;
    }
  }
}

/** Laufende Angriffe (Rammen, Schnitt-Dash) */
/** one shot of an enemy burst (no bloom, no damage variance) */
function gunShot(w: World, e: Enemy, a: EnemyAttack): void {
  const sp = a.speed ?? 160, ang = e.face;
  const q = w.proj('bolt', e.x + Math.cos(ang) * e.r, e.y + Math.sin(ang) * e.r, Math.cos(ang) * sp, Math.sin(ang) * sp, a.dmg, 0, (a.range / sp) * 1.3, 3, 0xff2f6e);
  if (q) { q.owner = e.ref; q.z = e.z + 6; }
  w.fx.emit('shot', e.x, e.y, ang, 1, e.def.id);
  e.c--;
}

function activeAttack(w: World, e: Enemy, dt: number): void {
  const a = atkOf(e);
  if (isGun(a)) {
    // burst: keeps the sighted direction, fires every GUN_INTERVAL until empty
    if (e.c <= 0) { e.state = 'recover'; e.st = 0; return; }
    if (e.st >= GUN_INTERVAL) { e.st -= GUN_INTERVAL; gunShot(w, e, a); }
    return;
  }
  const sp = a.kind === 'charge' ? e.def.speed * 2.2 : 420;
  const step = sp * dt;
  e.x += Math.cos(e.face) * step; e.y += Math.sin(e.face) * step;
  e.c += step;
  const p = w.player;
  if (e.b !== w.frame && dist2(e.x, e.y, p.x, p.y) < (e.r + p.r + 3) ** 2 && e.a !== -7) {
    if (w.hitPlayer(a.dmg, e.x - Math.cos(e.face) * 10, e.y - Math.sin(e.face) * 10, e.ref, 'charge', HF.TELE)) e.a = -7;
  }
  for (const g of w.ghosts) if (g.alive && dist2(e.x, e.y, g.x, g.y) < 14 * 14) g.life = Math.min(g.life, 0.05);
  const blocked = w.level.collide(e.x, e.y, e.r, tmp, false, !!e.def.fly);
  if (e.c >= a.range || blocked) {
    if (blocked && a.kind === 'charge') { e.stun = 0.9; w.fx.emit('quake', e.x, e.y, 0, 20); w.addShake(2); }
    e.a = 0; e.state = 'recover'; e.st = 0;
    if (a.kind === 'dashcut') w.fx.emit('slash', e.x, e.y, e.face, 30, 'enemy', 0xff2f6e);
  }
}

function hitGhostsArc(w: World, e: Enemy, range: number): boolean {
  for (const g of w.ghosts) {
    if (!g.alive || g.clone) continue;
    if (dist2(e.x, e.y, g.x, g.y) < (range + e.r + 6) ** 2) { g.life = Math.min(g.life, 0.08); return dist2(e.x, e.y, w.player.x, w.player.y) > dist2(e.x, e.y, g.x, g.y); }
  }
  return false;
}
// ---------------------------------------------------------------- Verhaltensmuster
function chooseAttack(w: World, e: Enemy, d: number): number {
  if (e.atkCd > 0 || !e.def.attacks.length) return -1;
  const all = (1 << e.def.attacks.length) - 1;
  if ((e.disabled & all) === all) return d <= WEAK.range + e.r + 4 ? WEAK_ATK : -1;
  for (let i = 0; i < e.def.attacks.length; i++) {
    if (e.disabled & (1 << i)) continue;
    const a = e.def.attacks[i];
    const reach = a.kind === 'melee' ? a.range + e.r + 4 : a.kind === 'explode' ? a.range + e.r + 6 : a.kind === 'slam' ? (a.r ?? 30) * 0.8 : a.range;
    if (d <= reach && (a.kind === 'melee' || a.kind === 'explode' || a.kind === 'slam' || w.level.los(e.x, e.y, e.tx, e.ty))) {
      if (i < e.def.attacks.length - 1 && w.rng.chance(0.4)) continue;
      return i;
    }
  }
  return -1;
}

function brawler(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  if (runAttack(w, e, dt)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  e.state = 'chase';
  const i = chooseAttack(w, e, d);
  if (i >= 0) { startAttack(w, e, i, tx, ty); return; }
  // Schwärmer kreisen leicht, statt sich zu stapeln
  const wob = e.def.ai === 'swarm' ? Math.sin(w.time * 3 + e.idx) * 0.6 : 0;
  if (wob) { const a = Math.atan2(ty - e.y, tx - e.x) + wob; tx = e.x + Math.cos(a) * d; ty = e.y + Math.sin(a) * d; }
  const a0 = e.def.attacks[0];
  const keep = a0 && !(e.disabled & 1) ? Math.max(0, (a0.kind === 'melee' ? a0.range * 0.6 : 0)) : 0;
  if (e.def.ai === 'shield') { e.face = turnTo(e.face, Math.atan2(w.player.y - e.y, w.player.x - e.x), dt * 1.8); walk(w, e, tx, ty, 1, dt, keep); e.face = turnTo(e.face, Math.atan2(w.player.y - e.y, w.player.x - e.x), dt * 1.8); }
  else walk(w, e, tx, ty, 1, dt, keep);
}

/** Has the enemy still a usable ranged attack (a torn gun arm takes them away: it rushes instead) */
function hasRanged(e: Enemy): boolean {
  const at = e.def.attacks;
  for (let i = 0; i < at.length; i++) if (!(e.disabled & (1 << i)) && at[i].kind !== 'melee') return true;
  return false;
}
function shooter(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  if (!hasRanged(e)) { brawler(w, e, tx, ty, dt); return; }
  if (runAttack(w, e, dt)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  e.state = 'chase';
  const ai = e.def.ai;
  const want = ai === 'sniper' ? 210 : ai === 'dropper' ? 80 : ai === 'sonic' ? 90 : 120;
  const i = chooseAttack(w, e, d);
  if (i >= 0) { startAttack(w, e, i, tx, ty); return; }
  if (d < want * 0.7) flee(w, e, tx, ty, 0.8, dt);
  else if (d > want) walk(w, e, tx, ty, 1, dt);
  else { // seitlich ausweichen
    const a = Math.atan2(ty - e.y, tx - e.x) + Math.PI / 2 * (e.idx % 2 ? 1 : -1);
    e.x += Math.cos(a) * e.def.speed * 0.5 * dt; e.y += Math.sin(a) * e.def.speed * 0.5 * dt;
    e.face = turnTo(e.face, Math.atan2(ty - e.y, tx - e.x), dt * 5);
  }
}

function chargerAi(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  if (runAttack(w, e, dt)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  e.state = 'chase';
  const i = chooseAttack(w, e, d);
  if (i >= 0 && d > 60) { startAttack(w, e, i, tx, ty); return; }
  if (d < 90) flee(w, e, tx, ty, 0.5, dt); else walk(w, e, tx, ty, 0.45, dt);
}

function turretAi(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  if (runAttack(w, e, dt)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  if (d < (e.def.sight ?? 200) && w.level.los(e.x, e.y, tx, ty)) {
    e.face = turnTo(e.face, Math.atan2(ty - e.y, tx - e.x), dt * 3);
    const i = chooseAttack(w, e, d);
    if (i >= 0) startAttack(w, e, i, tx, ty);
  } else e.face += dt * 0.5;
}

function healerAi(w: World, e: Enemy, dt: number): void {
  let best: Enemy | null = null, bv = 0.95;
  for (const o of w.enemies) if (o.alive && o !== e && !o.boss && o.structure / o.structureMax < bv && dist2(o.x, o.y, e.x, e.y) < 260 * 260) { bv = o.structure / o.structureMax; best = o; }
  if (best) {
    walk(w, e, best.x, best.y, 1, dt, 30);
    if (dist2(best.x, best.y, e.x, e.y) < 60 * 60) {
      healEnemy(best, 9 * dt);
      if (w.frame % 12 === 0) w.fx.emit('heal', best.x, best.y, 0, 1, 'enemy', 0x4dff9a, 0, e.x, e.y);
    }
  } else flee(w, e, w.player.x, w.player.y, 0.6, dt);
}

export function onEnemyKilled(w: World, e: Enemy): void {
  // Werte zuerst sichern: neue Gegner können den freien Platz von e sofort wiederverwenden
  const { x, y } = e, def = e.def, exploding = e.affixes.includes('exploding');
  if (def.ai === 'relay') w.fx.emit('text', x, y, 0, 0, 'relayCut');
  if (exploding) {
    const t = w.area('blast', x, y, 34, 0.7, 14, 0);
    if (t) t.a = 0.7;
  }
  const split = def.splitInto;
  if (split && w.alive < w.maxEnemies + 10) {
    for (let k = 0; k < split.n; k++) {
      const a = (k / split.n) * TAU;
      const c = w.spawnEnemy(split.id, x + Math.cos(a) * 8, y + Math.sin(a) * 8, { spawnT: 0.15 });
      if (c) { c.vx = Math.cos(a) * 120; c.vy = Math.sin(a) * 120; }
    }
  }
}

/** Zufälliger Gegner für Wellen aus einer Mischung */
export function pickFromMix(w: World, mix: [string, number][]): string {
  return w.rng.weighted(mix);
}
