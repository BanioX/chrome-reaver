/**
 * Düsensprung (E-078). Der Ausweichen-Knopf hat zwei Wirkungen: TIPPEN = Ausweichen (dodge.ts, sofort beim Druck),
 * HALTEN (>= JET.holdT) = Null hebt ab. So kostet der Sprung dem Ausweichen keine Reaktionszeit: ein gehaltener Druck
 * weicht zuerst aus und zündet dann die Düsen (oder zündet direkt, wenn keine Dash-Ladung frei ist).
 * Flug: fester Bogen (z bis JET.h), Stick lenkt; in der Luft gelten niedrige Kacheln (Kisten) und Abgründe nicht als
 * Wand, hohe Wände und Säulen schon. Förderbänder, Pressen und Bodenangriffe fragen schon p.z ab.
 * Landung: Wucht-Aufschlag mit kurzem Taumeln der Gegner in der Nähe. Kosten aus dem Düsen-Balken p.jet.
 */
import type { World } from '../world';
import { ACTOR_PLAYER, DMG_TYPES, FROM_IDX, resetHit } from '../types';
import { JET } from '../../data/balance';
import { angDiff } from '../math';
import { applyDamage } from '../damage';

const IMPACT = DMG_TYPES.indexOf('impact');
const out2 = [0, 0];
const buf = new Int32Array(32);

/** Füllt den Balken (Takt) und zündet bei gehaltenem Ausweichen; true = der Sprung hat diesen Tick begonnen */
export function tickJet(w: World, dt: number): boolean {
  const p = w.player, i = w.intent;
  if (p.state !== 'jet' && p.jet < JET.fuel) p.jet = Math.min(JET.fuel, p.jet + JET.regen * dt);
  if (!i.dashHeld) { p.dashHold = 0; p.jetArmed = true; return false; }
  p.dashHold += dt;
  if (!p.jetArmed || p.dashHold < JET.holdT || !canJet(w)) return false;
  startJet(w);
  return true;
}

export function canJet(w: World): boolean {
  const p = w.player, st = p.state;
  return p.jet >= JET.cost && p.z <= 0.5 && (st === 'move' || st === 'dash');
}

export function startJet(w: World): void {
  const p = w.player, i = w.intent, k = p.stats.jetPower ?? 1;
  p.jetArmed = false;
  p.jet -= JET.cost;
  p.jets++;
  // the buffered dash press belongs to this jump (no dodge after landing)
  w.buffer.take('dash', w.real);
  const dir = i.mx || i.my ? Math.atan2(i.my, i.mx) : p.state === 'dash' ? Math.atan2(p.dashDy, p.dashDx) : p.face;
  p.jetDx = Math.cos(dir); p.jetDy = Math.sin(dir);
  p.jetSx = p.x; p.jetSy = p.y;
  p.jetDur = JET.t * (1 + (k - 1) * 0.5);
  p.jetDist = JET.dist * k;
  p.jetT = 0;
  p.face = dir;
  p.state = 'jet'; p.st = 0; p.hitIdx = 0;
  p.vz = 0;
  w.fx.emit('jet', p.x, p.y, dir, p.jetDist, 'up');
}

/**
 * Ein Flug-Tick. `air` = Luftangriff aus dem Flug (Hieb gedrückt): übernimmt der Hieb, bleibt die Höhe stehen und
 * der Luftzustand fällt normal.
 */
export function updateJet(w: World, dt: number, air: () => boolean): void {
  const p = w.player, i = w.intent;
  p.jetT += dt;
  // steer toward the stick (limited turn rate)
  if (Math.hypot(i.mx, i.my) > 0.2) {
    const cur = Math.atan2(p.jetDy, p.jetDx), d = angDiff(Math.atan2(i.my, i.mx), cur);
    const a = cur + Math.max(-JET.steer * dt, Math.min(JET.steer * dt, d));
    p.jetDx = Math.cos(a); p.jetDy = Math.sin(a);
  }
  const sp = p.jetDist / p.jetDur;
  p.vx = p.jetDx * sp; p.vy = p.jetDy * sp;
  flyBy(w, p.vx * dt, p.vy * dt);
  p.face = Math.atan2(p.jetDy, p.jetDx);
  const u = Math.min(1, p.jetT / p.jetDur);
  p.z = JET.h * 4 * u * (1 - u);
  p.vz = JET.h * 4 * (1 - 2 * u) / p.jetDur;
  if (u < 1 && p.jetT > 0.1 && air()) return;
  if (u >= 1) land(w);
}

/** Bewegung in der Luft: nur hohe Wände, Säulen und geschlossene Türen halten auf */
function flyBy(w: World, dx: number, dy: number): void {
  const p = w.player, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let k = 0; k < n; k++) {
    p.x += dx / n; p.y += dy / n;
    if (w.level.collide(p.x, p.y, p.r, out2, false, true)) { p.x = out2[0]; p.y = out2[1]; }
  }
}

/** Aufsetzen: aus Kisten schieben, Wucht-Aufschlag, zurück zum Laufen */
export function land(w: World): void {
  const p = w.player;
  p.z = 0; p.vz = 0;
  // landed on low cover: step off it like from a ledge
  for (let k = 0; k < 4 && w.level.collide(p.x, p.y, p.r, out2); k++) { p.x = out2[0]; p.y = out2[1]; }
  const n = w.nearInto(p.x, p.y, JET.landR, buf);
  for (let k = 0; k < n; k++) {
    const e = w.enemies[buf[k]];
    if (!w.targetable(e) || e.z > 12) continue;
    const dx = e.x - p.x, dy = e.y - p.y;
    if (dx * dx + dy * dy > (JET.landR + e.r) ** 2) continue;
    const h = resetHit(w.hit);
    h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.melee; h.type = IMPACT;
    h.amount = JET.dmg; h.posture = JET.posture; h.knock = JET.knock; h.flinch = JET.flinch;
    h.x = p.x; h.y = p.y; h.dir = Math.atan2(dy, dx); h.move = 'jetLand';
    applyDamage(w, e.ref, h);
  }
  w.addShake(3);
  w.fx.emit('jet', p.x, p.y, Math.atan2(p.jetDy, p.jetDx), JET.landR, 'land');
  p.vx *= 0.45; p.vy *= 0.45;
  p.state = 'move'; p.st = 0; p.hitIdx = 0;
}
