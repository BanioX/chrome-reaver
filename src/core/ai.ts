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
import { angDiff, dist2, segDist2, turnTo } from './math';
import { updateBoss } from './boss';
import { healEnemy } from './damage';
import { HF } from './types';
import { ATTACK_TOKENS, CIRCLE, ENEMY_RECOVER, KAMIKAZE, RAM, RANGED_KEEP, REPAIR, SHIELD_GUARD, TELEGRAPH_MIN, WEAK_PUNCH } from '../data/balance';
import { affixDeath, affixTick, blast } from './affixes';

/** Fallback when every attack of an enemy was torn off: weak punches (attack index WEAK_ATK) */
const WEAK: EnemyAttack = { kind: 'melee', windup: WEAK_PUNCH.windup, range: WEAK_PUNCH.range, cd: WEAK_PUNCH.cd, dmg: WEAK_PUNCH.dmg };
export const WEAK_ATK = 31;
/** The attack an enemy is running (or about to) */
export const atkOf = (e: Enemy): EnemyAttack => (e.atk === WEAK_ATK ? WEAK : e.attacks[e.atk] ?? WEAK);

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
  const sp = e.def.speed * e.speed * speedF * (e.slow > 0 ? 0.5 : 1);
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

// ---------------------------------------------------------------- Angriffs-Marken (lesbare Kaempfe)
/** Take an attack token (at most ATTACK_TOKENS enemies attack the player at once). Kamikaze and boss need none. */
function takeToken(w: World, e: Enemy): boolean {
  if (e.token) return true;
  if (w.tokens >= ATTACK_TOKENS) return false;
  e.token = 1; w.tokens++;
  return true;
}
export function releaseToken(w: World, e: Enemy): void {
  if (!e.token) return;
  e.token = 0; if (w.tokens > 0) w.tokens--;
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
  // a token is only held while attacking
  if (e.token && e.state !== 'windup' && e.state !== 'active' && e.state !== 'recover') releaseToken(w, e);
  affixTick(e, dt);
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
    case 'ranged': shooter(w, e, tx, ty, dt); break;
    case 'guard': brawler(w, e, tx, ty, dt, SHIELD_GUARD.turn); break;
    case 'ram': ramAi(w, e, tx, ty, dt); break;
    case 'kamikaze': kamikazeAi(w, e, tx, ty, dt); break;
    case 'repair': repairAi(w, e, dt); break;
    case 'dummy': if (w.time - e.hitT > 3) healEnemy(e, e.structureMax); break;
    default: brawler(w, e, tx, ty, dt, 0);
  }
}

// ---------------------------------------------------------------- Angriffe
/** Effective windup of attack `a` for `e` (affixes speed it up, never below TELEGRAPH_MIN) */
export const windupOf = (e: Enemy, a: EnemyAttack): number => Math.max(TELEGRAPH_MIN, a.windup * e.windMul);

function startAttack(w: World, e: Enemy, i: number, tx: number, ty: number): void {
  const a = i === WEAK_ATK ? WEAK : e.attacks[i];
  e.state = 'windup'; e.st = 0; e.atk = i; e.shots = 0; e.shotT = 0;
  e.wind = windupOf(e, a);
  e.face = Math.atan2(ty - e.y, tx - e.x);
  e.tx = tx; e.ty = ty;
  const tel = w.area('telegraph', e.x, e.y, a.r ?? a.range, e.wind, 0, 0);
  e.tel = tel ? tel.idx : -1;
  if (tel) {
    tel.owner = e.idx;
    if (a.kind === 'laser' || a.kind === 'charge' || a.kind === 'dashcut' || a.kind === 'burst') { tel.shape = 1; tel.a = e.face; tel.b = a.range; }
    else if (a.kind === 'melee' && a.r) { tel.x = e.x + Math.cos(e.face) * a.range; tel.y = e.y + Math.sin(e.face) * a.range; tel.r = a.r; }
    else if (a.kind === 'melee' || a.kind === 'cone') { tel.shape = 2; tel.a = e.face; tel.r = a.range + 6; }
    else if (a.kind === 'bomb') { tel.x = tx; tel.y = ty; tel.r = a.r ?? 26; }
    else if (a.kind === 'shot') { tel.shape = 3; tel.a = e.face; tel.r = 12; }
    else tel.r = a.r ?? 30;
    if (a.unblockable) tel.flags |= 1;
  }
  w.fx.emit('windup', e.x, e.y, e.face, e.wind, a.id ?? a.kind, a.unblockable ? 1 : 0, e.z, i, 0, e.idx);
}

function canHitPlayerArc(w: World, e: Enemy, range: number, arc: number): boolean {
  const p = w.player;
  const d = Math.sqrt(dist2(e.x, e.y, p.x, p.y));
  if (d > range + e.r + p.r) return false;
  return Math.abs(angDiff(e.face, Math.atan2(p.y - e.y, p.x - e.x))) < arc;
}

/** Ausholen → Ausführen → Erholen (gemeinsam für alle Angriffe) */
function runAttack(w: World, e: Enemy, dt: number, turn: number): boolean {
  if (e.state === 'recover') { if (e.st > ENEMY_RECOVER) { e.state = 'chase'; e.st = 0; releaseToken(w, e); } return true; }
  if (e.state === 'active') { activeAttack(w, e, dt); return true; }
  if (e.state !== 'windup') return false;
  const a = atkOf(e);
  const p = w.player;
  // Ziel bis kurz vor dem Schlag nachführen (ohne Kopf: keine Nachführung)
  if (!e.blind && e.st < e.wind * 0.7 && a.kind !== 'bomb') e.face = turnTo(e.face, Math.atan2(p.y - e.y, p.x - e.x), dt * (turn || (a.kind === 'laser' || a.kind === 'charge' ? 1.5 : 4)));
  if (e.tel >= 0) {
    const t = w.areas[e.tel];
    if (t.alive && t.kind === 'telegraph' && t.owner === e.idx) {
      if (a.kind === 'melee' && a.r) { t.x = e.x + Math.cos(e.face) * a.range; t.y = e.y + Math.sin(e.face) * a.range; }
      else if (a.kind !== 'bomb') { t.x = e.x; t.y = e.y; }
      if (t.shape) t.a = e.face;
    }
  }
  const left = e.wind - e.st;
  // Warnung für das Perfekt-Ausweichen
  // Nur angekündigte Angriffe (Design 2.2): Nahkampf, Ansturm, Stampfer, Explosion, Bombe. Gewöhnliche Schüsse
  // (shot, burst, cone, laser) geben kein Perfekt-Ausweichen.
  if (left < 0.2 && warnsFor(w, e, a)) w.warn(e, left);
  if (e.st >= e.wind) fire(w, e, a);
  return true;
}

/** trifft dieser angekündigte Angriff die Spielerfigur? (false für Feuerwaffen) */
function warnsFor(w: World, e: Enemy, a: EnemyAttack): boolean {
  const p = w.player;
  switch (a.kind) {
    case 'melee': return canHitPlayerArc(w, e, a.range + (a.r ?? 0) + 8, a.r ? Math.PI : (a.arc ?? 1.2) + 0.1);
    case 'explode': case 'slam': case 'ring': return dist2(e.x, e.y, p.x, p.y) < ((a.r ?? 30) + 6) ** 2;
    case 'bomb': {
      const t = e.tel >= 0 ? w.areas[e.tel] : null;
      return t !== null && t.alive ? dist2(t.x, t.y, p.x, p.y) < ((a.r ?? 30) + p.r + 6) ** 2 : true;
    }
    case 'charge': case 'dashcut': return dist2(e.x, e.y, p.x, p.y) < (a.range + 40) ** 2;
    default: return false;
  }
}

/** End of an attack: cooldown, recover (the token goes when recover ends) */
function recover(w: World, e: Enemy, a: EnemyAttack): void {
  e.atkCd = a.cd * e.cdMul * w.rng.range(0.85, 1.2);
  e.state = 'recover'; e.st = 0;
}

/** One melee swing (blade: arc; hammer: circle of radius r in front) */
function swing(w: World, e: Enemy, a: EnemyAttack): void {
  const p = w.player, ty = a.type ?? 2;
  if (a.r) {
    const cx = e.x + Math.cos(e.face) * a.range, cy = e.y + Math.sin(e.face) * a.range;
    w.fx.emit('quake', cx, cy, e.face, a.r, a.id ?? 'melee', 0xff2f6e);
    w.addShake(3);
    if (dist2(cx, cy, p.x, p.y) < (a.r + p.r) ** 2 && p.z < 16) w.hitPlayer(a.dmg, e.x, e.y, e.ref, a.id ?? 'melee', HF.TELE, ty);
    return;
  }
  w.fx.emit('slash', e.x, e.y, e.face, a.range, 'enemy', 0xff2f6e, e.z);
  if (hitGhostsArc(w, e, a.range)) return;
  if (canHitPlayerArc(w, e, a.range, a.arc ?? 1.2) && Math.abs(p.z - e.z) < 24) w.hitPlayer(a.dmg, e.x, e.y, e.ref, a.id ?? 'melee', HF.TELE, ty);
}

/** One enemy bullet along `ang` */
function bullet(w: World, e: Enemy, a: EnemyAttack, ang: number): void {
  const sp = a.speed ?? 160;
  const q = w.proj('bolt', e.x + Math.cos(ang) * e.r, e.y + Math.sin(ang) * e.r, Math.cos(ang) * sp, Math.sin(ang) * sp, a.dmg, 0, (a.range / sp) * 1.3, 3, 0xff8a2a);
  if (q) { q.owner = e.ref; q.z = e.z + 6; q.type = a.type ?? 2; }
}

function fire(w: World, e: Enemy, a: EnemyAttack): void {
  const p = w.player;
  e.tel = -1;
  switch (a.kind) {
    case 'melee': {
      swing(w, e, a);
      if ((a.n ?? 1) > 1) { e.state = 'active'; e.st = 0; e.shots = 1; e.shotT = a.gap ?? 0.2; return; }
      break;
    }
    case 'burst': {
      bullet(w, e, a, e.face);
      w.fx.emit('shot', e.x, e.y, e.face, 1, a.id ?? e.def.id);
      if ((a.n ?? 1) > 1) { e.state = 'active'; e.st = 0; e.shots = 1; e.shotT = a.gap ?? 0.3; return; }
      break;
    }
    case 'shot': case 'cone': {
      const n = a.n ?? 1, arc = a.arc ?? 0.12;
      for (let k = 0; k < n; k++) bullet(w, e, a, e.face + (n > 1 ? (k / (n - 1) - 0.5) * 2 * arc : 0));
      w.fx.emit('shot', e.x, e.y, e.face, n, a.id ?? e.def.id);
      break;
    }
    case 'laser': {
      const x2 = e.x + Math.cos(e.face) * a.range, y2 = e.y + Math.sin(e.face) * a.range;
      w.fx.emit('beam', e.x, e.y, e.face, a.range, 'laser', 0xff3355, e.z, x2, y2);
      if (segDist2(p.x, p.y, e.x, e.y, x2, y2) < 8 * 8 && w.level.los(e.x, e.y, p.x, p.y)) w.hitPlayer(a.dmg, e.x, e.y, e.ref, 'laser', 0, a.type ?? 2);
      break;
    }
    case 'charge': case 'dashcut': {
      e.state = 'active'; e.st = 0; e.c = 0; e.a = 0;
      e.vx = 0; e.vy = 0;
      return;
    }
    case 'explode': {
      e.disarmed = true; // its own blast: no second one on death
      blast(w, e.x, e.y, a.r ?? 30, a.dmg, a.friendly ? KAMIKAZE.enemyDmg : 0, e.ref, e, true, 0);
      w.addShake(4);
      w.killEnemy(e, 0, 1);
      return;
    }
    case 'slam': {
      w.fx.emit('quake', e.x, e.y, 0, a.r ?? 40, e.def.id);
      w.addShake(4);
      if (dist2(e.x, e.y, p.x, p.y) < ((a.r ?? 40) + p.r) ** 2 && p.z < 16) w.hitPlayer(a.dmg, e.x, e.y, e.ref, 'slam', HF.TELE, a.type ?? 2);
      break;
    }
    default: break;
  }
  recover(w, e, a);
}

/** Running attacks: second slash, rest of a burst, line charge */
function activeAttack(w: World, e: Enemy, dt: number): void {
  const a = atkOf(e);
  if (a.kind === 'melee' || a.kind === 'burst') {
    e.shotT -= dt;
    if (e.shotT > 0) return;
    if (a.kind === 'melee') swing(w, e, a); else { bullet(w, e, a, e.face); w.fx.emit('shot', e.x, e.y, e.face, 1, a.id ?? e.def.id); }
    e.shots++; e.shotT = a.gap ?? 0.2;
    if (e.shots >= (a.n ?? 1)) recover(w, e, a);
    return;
  }
  const sp = a.kind === 'charge' ? (a.speed ?? e.def.speed * 2.2) : 420;
  const step = sp * dt;
  e.x += Math.cos(e.face) * step; e.y += Math.sin(e.face) * step;
  e.c += step;
  const p = w.player;
  if (dist2(e.x, e.y, p.x, p.y) < (e.r + p.r + 3) ** 2 && e.a !== -7) {
    if (w.hitPlayer(a.dmg, e.x - Math.cos(e.face) * 10, e.y - Math.sin(e.face) * 10, e.ref, a.id ?? 'charge', HF.TELE, a.type ?? 2)) e.a = -7;
  }
  for (const g of w.ghosts) if (g.alive && dist2(e.x, e.y, g.x, g.y) < 14 * 14) g.life = Math.min(g.life, 0.05);
  const blocked = w.level.collide(e.x, e.y, e.r, tmp, false, false);
  if (e.c >= a.range || blocked) {
    if (blocked) { e.x = tmp[0]; e.y = tmp[1]; }
    if (blocked && a.kind === 'charge') { e.stun = RAM.stun; w.fx.emit('ramStun', e.x, e.y, e.face, RAM.stun, e.def.id, 0, e.z, 0, 0, e.idx); w.addShake(2); }
    e.a = 0;
    recover(w, e, a);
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
/** reach of an attack from the enemy centre */
function reachOf(e: Enemy, a: EnemyAttack): number {
  if (a.kind === 'melee') return a.range + (a.r ? a.r * 0.7 : 0) + e.r + 4;
  if (a.kind === 'explode') return a.range + e.r + 6;
  if (a.kind === 'slam') return (a.r ?? 30) * 0.8;
  return a.range;
}
/** Attack index ready for distance d (-1 none, -2 ready but no token: hold) */
function chooseAttack(w: World, e: Enemy, d: number): number {
  if (e.atkCd > 0) return -1;
  const at = e.attacks, all = (1 << at.length) - 1;
  if (!at.length || (e.disabled & all) === all) {
    if (d > WEAK.range + e.r + 4) return -1;
    return takeToken(w, e) ? WEAK_ATK : -2;
  }
  for (let i = 0; i < at.length; i++) {
    if (e.disabled & (1 << i)) continue;
    const a = at[i];
    if (a.kind === 'explode') continue; // the kamikaze arms itself
    if (d > reachOf(e, a)) continue;
    if (a.kind === 'charge' && d < RAM.minDist) continue;
    if (a.kind !== 'melee' && a.kind !== 'slam' && !w.level.los(e.x, e.y, e.tx, e.ty)) continue;
    return takeToken(w, e) ? i : -2;
  }
  return -1;
}

/** Circle the player at CIRCLE.r (no token: wait for a turn without crowding) */
function circle(w: World, e: Enemy, tx: number, ty: number, dt: number, r: number): void {
  const a = Math.atan2(e.y - ty, e.x - tx) + (e.idx % 2 ? 0.6 : -0.6);
  walk(w, e, tx + Math.cos(a) * r, ty + Math.sin(a) * r, CIRCLE.speed, dt, 4);
  e.face = turnTo(e.face, Math.atan2(ty - e.y, tx - e.x), dt * 6);
}

/** Melee units (slasher; shield guard with slow turning `turn` rad/s) */
function brawler(w: World, e: Enemy, tx: number, ty: number, dt: number, turn: number): void {
  if (runAttack(w, e, dt, turn)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  e.state = 'chase';
  const face0 = e.face;
  const i = chooseAttack(w, e, d);
  if (i >= 0) { startAttack(w, e, i, tx, ty); if (turn) e.face = face0; return; }
  if (i === -2 || (e.atkCd > 0 && d < CIRCLE.r * 1.3)) circle(w, e, tx, ty, dt, CIRCLE.r);
  else walk(w, e, tx, ty, 1, dt, 8);
  // the shield guard turns slowly: flanking it is the answer
  if (turn) e.face = turnTo(face0, Math.atan2(ty - e.y, tx - e.x), dt * turn);
}

/** Range of the first usable ranged attack, 0 when none is left (a torn gun arm: it rushes instead) */
function rangedReach(e: Enemy): number {
  const at = e.attacks;
  for (let i = 0; i < at.length; i++) if (!(e.disabled & (1 << i)) && at[i].kind !== 'melee') return at[i].range;
  return 0;
}
/** Gunner: keeps a distance band, strafes, telegraphed bursts */
function shooter(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  const reach = rangedReach(e);
  if (reach <= 0) { brawler(w, e, tx, ty, dt, 0); return; }
  if (runAttack(w, e, dt, 0)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  e.state = 'chase';
  // distance band from the worn gun (scatter fights closer than pulse)
  const lo = Math.min(RANGED_KEEP.min, reach * 0.55), hi = Math.min(RANGED_KEEP.max, reach * 0.9);
  const i = d >= lo * 0.7 ? chooseAttack(w, e, d) : -1;
  if (i >= 0) { startAttack(w, e, i, tx, ty); return; }
  if (d < lo) flee(w, e, tx, ty, 0.85, dt);
  else if (d > hi || !w.level.los(e.x, e.y, tx, ty)) walk(w, e, tx, ty, 1, dt);
  else strafe(e, tx, ty, dt);
}
function strafe(e: Enemy, tx: number, ty: number, dt: number): void {
  const dir = ((e.idx + Math.floor(e.st / 2.2)) % 2) ? 1 : -1;
  const a = Math.atan2(ty - e.y, tx - e.x) + (Math.PI / 2) * dir;
  const sp = e.def.speed * e.speed * RANGED_KEEP.strafe * (e.slow > 0 ? 0.5 : 1);
  e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt;
  e.face = turnTo(e.face, Math.atan2(ty - e.y, tx - e.x), dt * 5);
}

/** Ram drone: hovers at mid range, telegraphed line charge, stuns itself on walls */
function ramAi(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  if (runAttack(w, e, dt, 0)) return;
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  e.state = 'chase';
  const i = chooseAttack(w, e, d);
  if (i >= 0) { startAttack(w, e, i, tx, ty); return; }
  if (d < RAM.minDist * 1.4) flee(w, e, tx, ty, 0.7, dt);
  else if (d > RAM.range * 0.8) walk(w, e, tx, ty, 1, dt);
  else circle(w, e, tx, ty, dt, d);
}

/** Kamikaze: runs and beeps, arms its fuse near the player (beeps faster), explodes; no token needed */
function kamikazeAi(w: World, e: Enemy, tx: number, ty: number, dt: number): void {
  e.beepT -= dt;
  if (e.state === 'windup') {
    if (e.beepT <= 0) {
      const f = Math.min(1, e.st / e.wind);
      e.beepT = KAMIKAZE.beepSlow + (KAMIKAZE.beepFast - KAMIKAZE.beepSlow) * f;
      w.fx.emit('beep', e.x, e.y, 0, 1 / e.beepT, e.def.id, 0, e.z, 1, 0, e.idx);
    }
    runAttack(w, e, dt, 0);
    return;
  }
  if (e.disarmed) { brawler(w, e, tx, ty, dt, 0); return; }
  if (runAttack(w, e, dt, 0)) return;
  e.state = 'chase';
  if (e.beepT <= 0) { e.beepT = KAMIKAZE.beepRun; w.fx.emit('beep', e.x, e.y, 0, 1 / e.beepT, e.def.id, 0, e.z, 0, 0, e.idx); }
  const d = Math.sqrt(dist2(e.x, e.y, tx, ty));
  const at = e.attacks;
  let bi = -1;
  for (let i = 0; i < at.length; i++) if (at[i].kind === 'explode' && !(e.disabled & (1 << i))) bi = i;
  if (bi >= 0 && e.atkCd <= 0 && d <= KAMIKAZE.arm + e.r + w.player.r) { startAttack(w, e, bi, tx, ty); e.beepT = 0; return; }
  walk(w, e, tx, ty, 1, dt, 0);
}

/** Repair drone: heals the most hurt ally in reach through a beam, keeps away from the player (priority target) */
function repairAi(w: World, e: Enemy, dt: number): void {
  const p = w.player;
  let best: Enemy | null = null, bv: number = REPAIR.below;
  for (const o of w.enemies) {
    if (!o.alive || o === e || o.boss || o.spawnT > 0 || o.def.ai === 'dummy') continue;
    const f = o.structure / o.structureMax;
    if (f < bv && dist2(o.x, o.y, e.x, e.y) < (REPAIR.beam * 2.5) ** 2) { bv = f; best = o; }
  }
  const dp = Math.sqrt(dist2(e.x, e.y, p.x, p.y));
  if (!best) {
    e.c = 0;
    if (e.state === 'heal') { e.state = 'chase'; e.st = 0; }
    if (dp < REPAIR.keep) flee(w, e, p.x, p.y, 0.8, dt); else strafe(e, p.x, p.y, dt);
    return;
  }
  // stand behind the ally, seen from the player
  const ax = best.x - p.x, ay = best.y - p.y, al = Math.hypot(ax, ay) || 1;
  const gx = best.x + (ax / al) * REPAIR.beam * 0.6, gy = best.y + (ay / al) * REPAIR.beam * 0.6;
  if (dp < REPAIR.keep * 0.6) flee(w, e, p.x, p.y, 0.9, dt); else walk(w, e, gx, gy, 1, dt, 10);
  const db = Math.sqrt(dist2(e.x, e.y, best.x, best.y));
  if (db <= REPAIR.beam) {
    if (e.state !== 'heal') { e.state = 'heal'; e.st = 0; }
    e.c = best.idx + 1;
    e.face = turnTo(e.face, Math.atan2(best.y - e.y, best.x - e.x), dt * 6);
    healEnemy(best, REPAIR.heal * best.structureMax * dt);
    e.beepT -= dt;
    if (e.beepT <= 0) { e.beepT = REPAIR.tick; w.fx.emit('heal', best.x, best.y, 0, 1, 'enemy', 0x4dff9a, 0, e.x, e.y, best.idx); }
  } else { e.c = 0; if (e.state === 'heal') { e.state = 'chase'; e.st = 0; } }
}

export function onEnemyKilled(w: World, e: Enemy): void {
  // killed before it detonated: the charge goes off as the player's blast (hurts enemies only)
  if (e.def.ai === 'kamikaze' && !e.disarmed) {
    e.disarmed = true;
    blast(w, e.x, e.y, KAMIKAZE.r, 0, KAMIKAZE.enemyDmg * KAMIKAZE.earlyMul, e.ref, e, false, 1);
    w.fx.emit('explode', e.x, e.y, 0, KAMIKAZE.r, 'kamikaze', 0x2fe6ff);
  }
  affixDeath(w, e);
}

/** Zufälliger Gegner für Wellen aus einer Mischung */
export function pickFromMix(w: World, mix: [string, number][]): string {
  return w.rng.weighted(mix);
}
