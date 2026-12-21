/**
 * Düsenflug (E-078). Der Ausweichen-Knopf hat zwei Wirkungen: TIPPEN = Ausweichen (dodge.ts, sofort beim Druck),
 * HALTEN (>= JET.holdT) = Null hebt ab. Ein gehaltener Druck weicht also zuerst aus und zündet dann die Düsen (ohne
 * freie Dash-Ladung direkt). Solange gehalten und Balken übrig: schweben in JET.h und frei lenken; Hieb und Feuer
 * gehen in der Luft. Loslassen oder leer: sinken und mit Aufschlag landen.
 * In der Luft gelten niedrige Kacheln (Kisten) und Abgründe nicht als Wand, hohe Wände und Säulen schon.
 * Förderbänder, Pressen und Bodenangriffe fragen p.z ab. Der Schubstrahl wirkt je Düsenart (src/data/jets.ts).
 */
import type { World } from '../world';
import { ACTOR_PLAYER, DMG_TYPES, FROM_IDX, STATUS_IDS, resetHit } from '../types';
import type { Enemy } from '../entities';
import { JET } from '../../data/balance';
import { JETS, JET_KINDS, jetKindOf, type JetDef } from '../../data/jets';
import { applyDamage } from '../damage';

const out2 = [0, 0];
const buf = new Int32Array(32);
const near: Enemy[] = [];

/** Düsenart der Figur: ein abgerissener Rücken geht vor dem Bau */
export function jetDef(w: World): JetDef {
  const p = w.player;
  return JETS[JET_KINDS[p.jetKindTorn >= 0 ? p.jetKindTorn : p.jetKind]];
}
/** Düsenart aus dem Bau (Rückenteil) */
export function kitJetKind(maker: string | null | undefined): number { return JET_KINDS.indexOf(jetKindOf(maker)); }

/** Takt vor dem Zustandsautomaten: Balken, Haltezeit, Start; true = der Flug hat in diesem Tick begonnen */
export function tickJet(w: World, dt: number): boolean {
  const p = w.player, i = w.intent;
  if (p.jetting && p.state !== 'jet' && p.state !== 'airAttack') p.jetting = false;
  if (!p.jetting && p.jet < JET.fuel) p.jet = Math.min(JET.fuel, p.jet + JET.regen * dt);
  if (!i.dashHeld) { p.dashHold = 0; p.jetArmed = true; return false; }
  p.dashHold += dt;
  if (!p.jetArmed || p.dashHold < JET.holdT || !canJet(w)) return false;
  startJet(w);
  return true;
}

export function canJet(w: World): boolean {
  const p = w.player, st = p.state;
  return p.jet >= JET.minFuel && p.z <= 0.5 && (st === 'move' || st === 'dash');
}

export function startJet(w: World): void {
  const p = w.player, i = w.intent;
  p.jetArmed = false;
  p.jets++;
  // the buffered dash press belongs to this flight (no dodge after landing)
  w.buffer.take('dash', w.real);
  const dir = i.mx || i.my ? Math.atan2(i.my, i.mx) : p.state === 'dash' ? Math.atan2(p.dashDy, p.dashDx) : p.face;
  p.jetDx = Math.cos(dir); p.jetDy = Math.sin(dir);
  p.jetT = 0; p.jetFall = false; p.jetting = true; p.jetTick = 0;
  p.face = dir;
  p.state = 'jet'; p.st = 0; p.hitIdx = 0;
  p.vz = 0;
  w.fx.emit('jet', p.x, p.y, dir, 0, 'up', JET_KINDS.indexOf(jetDef(w).id));
}

/** Schwebt der Flug noch (gehalten, Balken übrig, nicht im Sinken)? */
const holding = (w: World): boolean => w.intent.dashHeld && w.player.jet > 0 && !w.player.jetFall;

/**
 * Ein Flug-Tick. `air` = Hieb aus dem Flug (übernimmt der Hieb, bleibt die Höhe stehen und der Flug geht danach weiter).
 */
export function updateJet(w: World, dt: number, air: () => boolean): void {
  const p = w.player, i = w.intent, k = p.stats.jetPower ?? 1;
  p.jetT += dt;
  if (holding(w)) {
    p.jet = Math.max(0, p.jet - (JET.drain / Math.max(0.5, k)) * dt);
    p.z = Math.min(JET.h, p.z + (JET.h / JET.rise) * dt); p.vz = 0;
    thrust(w, dt);
  } else {
    if (!p.jetFall) { p.jetFall = true; p.vz = 0; }
    p.vz -= JET.fall * dt; p.z += p.vz * dt;
  }
  // free steering with a little inertia
  const sp = p.stats.speed * JET.speed * (1 + (k - 1) * 0.5), mag = Math.min(1, Math.hypot(i.mx, i.my));
  const acc = 1 - Math.exp(-dt * JET.acc);
  p.vx += (i.mx * sp - p.vx) * acc; p.vy += (i.my * sp - p.vy) * acc;
  flyBy(w, p.vx * dt, p.vy * dt);
  if (mag > 0.15) { p.face = Math.atan2(i.my, i.mx); p.jetDx = Math.cos(p.face); p.jetDy = Math.sin(p.face); }
  if (p.z <= 0 && p.jetFall) { land(w); return; }
  if (p.jetT > 0.1 && air()) return;
}

/** Hold the height during an air hit out of the flight; false = the flight ended (fall like a normal jump) */
export function jetHold(w: World, dt: number): boolean {
  const p = w.player;
  if (!p.jetting || !holding(w)) { p.jetting = false; return false; }
  p.jet = Math.max(0, p.jet - (JET.drain / Math.max(0.5, p.stats.jetPower ?? 1)) * dt);
  p.vz = 0;
  thrust(w, dt);
  return true;
}

/** Bewegung in der Luft: nur hohe Wände, Säulen und geschlossene Türen halten auf */
function flyBy(w: World, dx: number, dy: number): void {
  const p = w.player, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let k = 0; k < n; k++) {
    p.x += dx / n; p.y += dy / n;
    if (w.level.collide(p.x, p.y, p.r, out2, false, true)) {
      // against a wall the speed into it is gone: Null does not stay lying flat at full speed on the spot
      const nx = out2[0] - p.x, ny = out2[1] - p.y, len = Math.hypot(nx, ny);
      if (len > 1e-6) { const into = (p.vx * nx + p.vy * ny) / len; if (into < 0) { p.vx -= (into * nx) / len; p.vy -= (into * ny) / len; } }
      p.x = out2[0]; p.y = out2[1];
    }
  }
}

/** Gegner am Boden im Kreis (x, y, r) in `near` sammeln */
function gather(w: World, x: number, y: number, r: number): number {
  near.length = 0;
  const n = w.nearInto(x, y, r + 12, buf);
  for (let k = 0; k < n; k++) {
    const e = w.enemies[buf[k]];
    if (!w.targetable(e) || e.z > 12) continue;
    const dx = e.x - x, dy = e.y - y;
    if (dx * dx + dy * dy <= (r + e.r) * (r + e.r)) near.push(e);
  }
  return near.length;
}

function hitWith(w: World, e: Enemy, d: JetDef, amount: number, posture: number, knock: number, statusT: number, chance: number, move: string, flinch = 0): void {
  const p = w.player, h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.melee; h.type = DMG_TYPES.indexOf(d.type);
  h.amount = amount; h.posture = posture; h.knock = knock; h.flinch = flinch;
  if (d.status && statusT > 0) { h.status = STATUS_IDS.indexOf(d.status); h.statusT = statusT; h.statusChance = chance; }
  // the push of the kinetic jet (knock < 0: pull toward Null)
  const dir = Math.atan2(e.y - p.y, e.x - p.x);
  h.x = p.x; h.y = p.y; h.dir = knock < 0 ? dir + Math.PI : dir; h.knock = Math.abs(knock); h.move = move;
  applyDamage(w, e.ref, h);
}

/** Der Schubstrahl: wirkt im Takt der Düsenart auf Gegner unter und hinter Null */
function thrust(w: World, dt: number): void {
  const p = w.player, d = jetDef(w);
  p.jetTick -= dt;
  if (p.jetTick > 0 || p.z < JET.h * 0.5) return;
  p.jetTick = d.tick;
  if (d.arcs > 0) {
    // electric: arcs to the nearest enemies (taser), at most one volley per tick (tick >= 1/3 s)
    const n = gather(w, p.x, p.y, d.arcR);
    near.sort((a, b) => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2));
    for (let k = 0; k < Math.min(n, d.arcs); k++) {
      const e = near[k];
      hitWith(w, e, d, d.dmg, d.posture, 0, d.statusT, d.chance, 'jet');
      w.fx.emit('chain', p.x, p.y, 0, 0, 'jet', d.edge, p.z + 8, e.x, e.y);
      p.jetArcs++;
    }
    return;
  }
  // the stream hits the floor a little behind Null
  const bx = p.x - p.jetDx * 6, by = p.y - p.jetDy * 6;
  const n = gather(w, bx, by, d.r);
  for (let k = 0; k < n; k++) hitWith(w, near[k], d, d.dmg, d.posture, d.push, d.statusT, d.chance, 'jet');
}

/** Aufsetzen: aus Kisten schieben, Aufschlag der Düsenart, zurück zum Laufen */
export function land(w: World): void {
  const p = w.player, d = jetDef(w);
  p.z = 0; p.vz = 0; p.jetting = false; p.jetFall = false;
  // landed on low cover: step off it like from a ledge
  for (let k = 0; k < 4 && w.level.collide(p.x, p.y, p.r, out2); k++) { p.x = out2[0]; p.y = out2[1]; }
  const n = gather(w, p.x, p.y, JET.landR);
  for (let k = 0; k < n; k++) {
    const e = near[k];
    hitWith(w, e, d, d.land.dmg, d.land.posture, d.land.knock, d.land.statusT, 1, 'jetLand', JET.flinch);
    if (d.arcs > 0 && k < 3) w.fx.emit('chain', p.x, p.y, 0, 0, 'jet', d.edge, 6, e.x, e.y);
  }
  w.addShake(3);
  w.fx.emit('jet', p.x, p.y, Math.atan2(p.jetDy, p.jetDx), JET.landR, 'land', JET_KINDS.indexOf(d.id));
  p.vx *= 0.45; p.vy *= 0.45;
  p.state = 'move'; p.st = 0; p.hitIdx = 0;
}
