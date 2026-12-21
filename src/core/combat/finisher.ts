/**
 * Tear-off finisher (design 2.5): only a STAGGERED enemy that is the current aim-assist target within
 * FINISHER_RANGE. Player state `finisher` (FINISHER_T, i-frames, slow motion, camera focus); at FINISHER_TEAR_AT the
 * tear happens:
 * - normal enemy (finisher 'tear'): dies, its worn part (weapon first) drops ALWAYS (drop request 'tear')
 * - normal enemy (finisher 'kill'): dies without a part, with the normal kill drop request ('enemy')
 * - elite: the chosen part (else the next of the parts bar, weapon arm first) is torn: TEAR_DMG of max structure (flag TEAR), the part's
 *   capability goes (PartDef.removes), its item drops ALWAYS (at least rare), posture restarts; the third tear kills.
 * Tear-off choice (Teil 2.4, w.tearPick): with two or more worn parts left the finisher first waits in slow motion
 * until the player picks one (intent.pick, the marked card via pickMove and a press, the keys of abilities 1 to 3) or TEAR_PICK.t
 * real seconds pass (then the first one); exactly that part tears. Bosses keep their weak point.
 */
import type { World } from '../world';
import type { Enemy } from '../entities';
import { ACTOR_NONE, ACTOR_PLAYER, FROM_IDX, HF, RARITY_IDX, resetHit, type Rarity } from '../types';
import { CHARGE_GAIN, JET, ELITE_PARTS_MAX, TEAR_PICK, FINISHER_CONE, FINISHER_FX, FINISHER_RANGE, FINISHER_SHORT, FINISHER_SLOWMO, FINISHER_T, FINISHER_TEAR_AT, STYLE, TEAR_DMG, TEAR_FLIGHT, TEAR_LAND, TEAR_OFFHAND } from '../../data/balance';
import { PARTS, offhandOf } from '../../data/enemies';
import { enemyAt } from '../actors';
import { applyDamage } from '../damage';
import { cancelSlow, requestSlow } from './slowmo';
import { gainCharge, mixAbility, CS_FINISHER } from './charge';
import { assistTarget, lookDir, meleeTarget } from './aim';
import { finishable } from './posture';
import { trig, T } from './triggers';
import { kitJetKind } from './jet';
import { bossTear } from '../boss';

/**
 * Enemy the press would tear, or null: the aim-assist target, staggered, within FINISHER_RANGE. With aim assist off
 * (slider 0) the nearest staggered enemy in a fixed cone (FINISHER_CONE) around the look direction.
 */
export function finisherTarget(w: World, range: number): Enemy | null {
  const p0 = w.player;
  const ref = w.assistK > 0 ? meleeTarget(w, range) : assistTarget(w, p0.x, p0.y, lookDir(w), FINISHER_CONE, range, true);
  const e = enemyAt(w, ref);
  if (!e || !finishable(e)) return null;
  const p = w.player, d = Math.hypot(e.x - p.x, e.y - p.y) - e.r;
  return d <= FINISHER_RANGE ? e : null;
}

/** Full tear-off moment (close-up, slow motion) for elites and bosses; normal enemies get the short snap (E-037) */
export const fullTear = (e: Enemy): boolean => e.elite || !!e.boss || !!e.bossRt;

/**
 * fx 'finisher': v = 1 elite, c = 1 full moment (0 = short snap), x2/y2 = direction and distance the torn part will
 * fly (tearFlight: the renderer frames the whole flight from the start of the close-up, E-047)
 */
export function startFinisher(w: World, e: Enemy): void {
  const p = w.player, full = fullTear(e);
  separate(w, e);
  p.state = 'finisher'; p.st = 0; p.hitIdx = 0;
  p.targetRef = e.ref;
  p.finDone = false;
  p.finShort = !full;
  p.face = p.aim = Math.atan2(e.y - p.y, e.x - p.x);
  p.stance = 0;
  p.pickPart = -1; p.pickOn = false; p.finSlot = -1;
  if (w.tearPick && tearChoices(e, p.pickParts).length >= 2) {
    // the choice first (Teil 2.4): the world slows, the tear waits; beginTear follows the pick
    p.pickOn = true; p.pickSel = 0; p.pickUntil = w.real + TEAR_PICK.t;
    p.pickSlot = requestSlow(w, TEAR_PICK.slow, TEAR_PICK.t + 0.5);
    p.iframes = Math.max(p.iframes, w.real + TEAR_PICK.t + 0.5);
    e.staggerT = Math.max(e.staggerT, FINISHER_T + 1);
    w.fx.emit('tearPick', e.x, e.y, p.face, p.pickParts.length, e.def.id, 0, 0, 0, 0, e.idx);
    return;
  }
  beginTear(w, e);
}

/** The finisher moment after the choice (or at once): slow motion, camera focus, i-frames, fx 'finisher' */
function beginTear(w: World, e: Enemy): void {
  const p = w.player, full = fullTear(e);
  p.st = 0;
  e.staggerT = Math.max(e.staggerT, (full ? FINISHER_T : FINISHER_SHORT.t) + 0.3);
  if (full) {
    p.finSlot = requestSlow(w, FINISHER_SLOWMO.scale, FINISHER_SLOWMO.t);
    w.focusT = FINISHER_FX.focus; w.focusX = (p.x + e.x) / 2; w.focusY = (p.y + e.y) / 2;
  } else p.finSlot = -1;
  p.iframes = Math.max(p.iframes, w.real + (full ? FINISHER_FX.iframes : FINISHER_SHORT.iframes));
  tearFlight(w, e, fly);
  w.fx.emit('finisher', e.x, e.y, p.face, e.elite ? 1 : 0, e.def.id, full ? 1 : 0, 0, fly[0], fly[1], e.idx);
}

/**
 * Parts of `e` on offer in the tear-off choice (Teil 2.4), into out: index into prof.parts of every part not torn yet
 * that carries a worn item, in list order, at most TEAR_PICK.max. Empty for bosses and enemies that do not tear.
 */
export function tearChoices(e: Enemy, out: number[]): number[] {
  out.length = 0;
  const parts = e.prof.parts;
  if (e.bossRt || e.boss || !parts || (!e.elite && e.prof.finisher !== 'tear')) return out;
  for (let k = 0; k < parts.length && out.length < TEAR_PICK.max; k++) {
    const part = PARTS[parts[k]];
    if (!part || (e.partMask & part.bit) || gearIndex(e, part.wears) < 0) continue;
    out.push(k);
  }
  return out;
}

/** One tick of the tear-off choice: move the mark, take a pick, or the first part after TEAR_PICK.t */
function pickStep(w: World): void {
  const p = w.player, i = w.intent, e = enemyAt(w, p.targetRef);
  if (!e || !e.alive) { endPick(w); p.state = 'move'; p.st = 0; p.targetRef = ACTOR_NONE; return; }
  e.staggerT = Math.max(e.staggerT, FINISHER_T + 0.5);
  const n = p.pickParts.length;
  if (i.pickMove) p.pickSel = (p.pickSel + (i.pickMove > 0 ? 1 : -1) + n) % n;
  let k = -1;
  if (i.pick >= 0 && i.pick < n) k = i.pick;
  else if (i.ab1) k = 0; else if (i.ab2 && n > 1) k = 1; else if (i.ab3 && n > 2) k = 2;
  else if (i.attackP || i.fireP || i.interact) k = p.pickSel;
  else if (w.real >= p.pickUntil) k = 0;
  if (k < 0) return;
  p.pickSel = k; p.pickPart = p.pickParts[k];
  endPick(w);
  // the confirming press must not start a chain step after the finisher
  w.buffer.take('attack', w.real); w.buffer.take('interact', w.real);
  beginTear(w, e);
}
function endPick(w: World): void {
  const p = w.player;
  p.pickOn = false;
  if (p.pickSlot >= 0) cancelSlow(w, p.pickSlot);
  p.pickSlot = -1;
}
const fly = [0, 0];

/**
 * Pair separation (E-047, rule 4): at the start of a finisher the player keeps at least both radii plus
 * TEAR_FLIGHT.gap to the target (plus up to TEAR_FLIGHT.vert when the two stand one above the other on screen), so the two figures never stand inside each other in the close-up. The player slides
 * back along the line from the target in 1 px steps and stops at the first wall contact (blocked: stays).
 */
export function separate(w: World, e: Enemy): void {
  const p = w.player;
  let dx = p.x - e.x, dy = p.y - e.y;
  const d = Math.hypot(dx, dy);
  // one above the other on screen the figures overlap by their height: more room the more vertical the pair stands
  const min = p.r + e.r + TEAR_FLIGHT.gap + (d > 1e-3 ? Math.abs(dy) / d : 0) * TEAR_FLIGHT.vert;
  if (d >= min) return;
  if (d < 1e-3) { dx = -Math.cos(p.face); dy = -Math.sin(p.face); } else { dx /= d; dy /= d; }
  for (let s = d + 1; s <= min + 1e-6; s += 1) {
    const s1 = Math.min(s, min), x = e.x + dx * s1, y = e.y + dy * s1;
    if (w.level.collide(x, y, p.r, sepOut)) break;
    p.x = x; p.y = y;
  }
}
const sepOut = [0, 0];

/** Per tick while state 'finisher' */
export function updateFinisher(w: World): void {
  const p = w.player;
  if (p.pickOn) { pickStep(w); if (p.pickOn || p.state !== 'finisher') { if (p.pickOn) p.st = 0; return; } }
  const short = p.finShort;
  if (!p.finDone && p.st >= (short ? FINISHER_SHORT.tearAt : FINISHER_TEAR_AT)) {
    p.finDone = true;
    const e = enemyAt(w, p.targetRef);
    if (e) tear(w, e);
  }
  if (p.st >= (short ? FINISHER_SHORT.t : FINISHER_T)) {
    p.state = 'move'; p.st = 0; p.hitIdx = 0;
    if (p.finSlot >= 0) cancelSlow(w, p.finSlot);
    p.finSlot = -1; p.finShort = false; p.pickPart = -1;
    p.targetRef = ACTOR_NONE;
  }
}

const maxRarity = (a: Rarity, b: Rarity): Rarity => (RARITY_IDX[a] >= RARITY_IDX[b] ? a : b);

/** The tear moment */
export function tear(w: World, e: Enemy): void {
  const p = w.player, dir = Math.atan2(e.y - p.y, e.x - p.x);
  tearFlight(w, e, fly);
  const fa = fly[0], fd = fly[1];
  p.finishers++;
  p.style += STYLE.finisher;
  gainCharge(w, CHARGE_GAIN.tearoff, CS_FINISHER);
  // Leitsatz: what you tear off makes you stronger: every tear-off refills the jets (E-078)
  p.jet = JET.fuel;
  mixAbility(w);
  const full = fullTear(e);
  w.hitstop = Math.max(w.hitstop, full ? FINISHER_FX.hitstop : FINISHER_SHORT.hitstop);
  w.addShake(full ? FINISHER_FX.shake : FINISHER_SHORT.shake);
  if (e.bossRt) { bossTear(w, e, dir, fa, fd); trig(w, T.tearoff, e.ref, null, e.x, e.y); trig(w, T.finisher, e.ref, null, e.x, e.y); return; }
  const parts = e.prof.parts;
  if (e.elite && parts && parts.length > 0) { tearElitePart(w, e, parts, dir, fa, fd); return; }
  // normal enemy: the chosen part (else its first part, the weapon arm) tears, the item it carries drops always, the enemy dies
  const pi = parts && p.pickPart >= 0 && p.pickPart < parts.length ? p.pickPart : 0;
  const part = parts && parts.length > 0 && e.prof.finisher === 'tear' ? PARTS[parts[pi]] : undefined;
  if (part) {
    e.partMask |= part.bit; e.lastTorn = pi;
    removeCapability(e, part.removes);
    const gi = gearIndex(e, part.wears);
    const g = gi >= 0 ? e.gear[gi] : null;
    if (g) { p.tears++; landAt(w, w.pushDrop('tear', e, gi, g.rarity), fa, fd, false); offhandDrop(w, e, gi, 'normal', fa, fd, false); }
    else w.pushDrop('enemy', e, -1, 'normal'); // nothing wearable on that part (kamikaze charge): the kill drop
    w.fx.emit('tearoff', e.x, e.y, fa, RARITY_IDX[g ? g.rarity : 'normal'], g ? g.base : part.id, 0, e.z + 8, part.bit, fd, e.idx);
    trig(w, T.tearoff, e.ref, null, e.x, e.y);
  } else if (e.elite) { if (e.gear.length > 0) w.pushDrop('eliteDeath', e, -1, 'rare'); }
  // finisher 'kill' (nothing to tear): the normal kill drop, so a finisher never drops less than a kill
  else w.pushDrop('enemy', e, -1, 'normal');
  trig(w, T.finisher, e.ref, null, e.x, e.y);
  execute(w, e, dir);
  e.flash = 0; // D2: the enemy is drawn normally in the freeze, only the torn part is lit (render)
}

/**
 * Where the torn part flies (E-047, deterministic): out[0] = direction, out[1] = distance (px). The view looks from
 * the south and the HUD covers the top, so a part that flies north (into the screen, behind the torn enemy) is lost:
 * - the blow direction (player -> enemy) is kept unless it points north (sin < TEAR_FLIGHT.north); a northern blow is
 *   bent to the side it leans to (straight north: the side with more free room, tie east), with a small pull towards
 *   the camera (TEAR_FLIGHT.pull); a blow mostly towards the camera (sin > TEAR_FLIGHT.south) goes to the side as
 *   well (TEAR_FLIGHT.southPull below the horizontal), else its arc hangs over the torn body on screen;
 * - a landing point that a wall, cover or the room edge blocks (free distance under TEAR_FLIGHT.minFree) switches to
 *   the other side, then south, then the longest free direction of those tried;
 * - a direction whose flight passes over the player or lands on the player is skipped.
 * The distance is TEAR_LAND.dist (bosses: their radius plus that), shortened by walls.
 */
export function tearFlight(w: World, e: Enemy, out: number[]): void {
  const p = w.player, blow = Math.atan2(e.y - p.y, e.x - p.x);
  const reach = TEAR_LAND.dist + (e.bossRt || e.boss ? e.r : 0);
  const pull = TEAR_FLIGHT.pull, east = pull, west = Math.PI - pull;
  let first: number;
  if (Math.sin(blow) < TEAR_FLIGHT.north) {
    const c = Math.cos(blow);
    if (c > TEAR_FLIGHT.side) first = east;
    else if (c < -TEAR_FLIGHT.side) first = west;
    else first = freeDist(w, e, west, reach) > freeDist(w, e, east, reach) ? west : east;
  } else if (Math.sin(blow) > TEAR_FLIGHT.south) {
    // a blow towards the camera: the arc would hang over the torn body on screen, so it goes to the side as well
    const c = Math.cos(blow), se = TEAR_FLIGHT.southPull, sw = Math.PI - se;
    if (c > TEAR_FLIGHT.side) first = se;
    else if (c < -TEAR_FLIGHT.side) first = sw;
    else first = freeDist(w, e, sw, reach) > freeDist(w, e, se, reach) ? sw : se;
  } else first = blow;
  // the other side: mirror over the north-south axis
  const tries = [first, Math.PI - first, Math.PI / 2];
  let best = first, bestD = -1;
  for (const a of tries) {
    const d = freeDist(w, e, a, reach);
    if (d >= TEAR_FLIGHT.minFree && !overPlayer(p.x, p.y, p.r, e.x, e.y, a, d)) { out[0] = norm(a); out[1] = d; return; }
    if (d > bestD && !overPlayer(p.x, p.y, p.r, e.x, e.y, a, d)) { best = a; bestD = d; }
  }
  out[0] = norm(best); out[1] = Math.max(0, bestD);
}
const norm = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** free flight distance from the enemy along `a` up to `reach` (px), in 2 px steps, a 4 px part against walls and cover */
function freeDist(w: World, e: Enemy, a: number, reach: number): number {
  const c = Math.cos(a), s = Math.sin(a), r0 = e.bossRt || e.boss ? e.r * 0.5 : 0;
  let d = 0;
  for (let k = Math.max(2, r0); k <= reach; k += 2) {
    if (w.level.collide(e.x + c * k, e.y + s * k, 4, landOut)) break;
    d = k;
  }
  return d;
}
/** does the flight (segment from the enemy along `a`, length d) pass within the player's radius plus the margin? */
function overPlayer(px: number, py: number, pr: number, x: number, y: number, a: number, d: number): boolean {
  const c = Math.cos(a), s = Math.sin(a);
  const u = Math.max(0, Math.min(d, (px - x) * c + (py - y) * s));
  return Math.hypot(x + c * u - px, y + s * u - py) < pr + TEAR_FLIGHT.player;
}
const landOut = [0, 0];
/** Move the drop request of a tear to its landing point */
export function landAt(w: World, d: { x: number; y: number; at: number }, dir: number, dist: number, full: boolean): void {
  d.x += Math.cos(dir) * dist; d.y += Math.sin(dir) * dist;
  d.at = w.time + (full ? TEAR_LAND.delay.full : TEAR_LAND.delay.short);
}

/**
 * Two weapons (Teil 2.3): when the torn part carried the first weapon, the second one (offhand gear entry) goes with
 * it and lands on the same free line, shorter (TEAR_OFFHAND of the distance). Leitsatz: what an enemy carries, you can have, both blades.
 */
function offhandDrop(w: World, e: Enemy, gi: number, min: Rarity, fa: number, fd: number, full: boolean): void {
  const oi = offhandOf(e.prof.wears, e.gear);
  if (oi < 0 || gi !== 0) return;
  landAt(w, w.pushDrop('tear', e, oi, maxRarity(e.gear[oi].rarity, min)), fa, fd * TEAR_OFFHAND, full);
}

/** Index of the worn item in slot `slot` (gear is aligned with prof.wears), -1 none */
function gearIndex(e: Enemy, slot: string | undefined): number {
  if (!slot) return -1;
  const wears = e.prof.wears;
  for (let k = 0; k < wears.length && k < e.gear.length; k++) if (wears[k].slot === slot) return k;
  return -1;
}

function tearElitePart(w: World, e: Enemy, parts: readonly string[], dir: number, fa: number, fd: number): void {
  const p = w.player;
  // the chosen part (Teil 2.4), else the next one of the parts bar that is still on
  let pi = p.pickPart >= 0 && p.pickPart < parts.length && !(e.partMask & (PARTS[parts[p.pickPart]]?.bit ?? 0)) ? p.pickPart : -1;
  for (let k = 0; pi < 0 && k < parts.length; k++) if (!(e.partMask & (PARTS[parts[k]]?.bit ?? 0))) pi = k;
  if (pi < 0) pi = Math.min(e.tears, parts.length - 1);
  const part = PARTS[parts[pi]];
  e.lastTorn = pi;
  e.tears++;
  p.tears++;
  if (part) {
    e.partMask |= part.bit;
    // which worn item the part carries
    const gi = gearIndex(e, part.wears);
    const g = gi >= 0 ? e.gear[gi] : null;
    // Leitsatz: a torn-off back gives its jet kind (E-078, until the next room)
    if (g && part.wears === 'back') { p.jetKindTorn = kitJetKind(g.maker); w.fx.emit('jet', p.x, p.y, 0, 0, 'gain', p.jetKindTorn); }
    if (g) {
      landAt(w, w.pushDrop('tear', e, gi, maxRarity(g.rarity, 'rare')), fa, fd, true);
      offhandDrop(w, e, gi, 'rare', fa, fd, true);
      w.fx.emit('tearoff', e.x, e.y, fa, RARITY_IDX[maxRarity(g.rarity, 'rare')], g.base, 1, e.z + 8, part.bit, fd, e.idx);
    } else w.fx.emit('tearoff', e.x, e.y, fa, RARITY_IDX.rare, part.id, 1, e.z + 8, part.bit, fd, e.idx);
    removeCapability(e, part.removes);
  }
  trig(w, T.tearoff, e.ref, null, e.x, e.y);
  trig(w, T.finisher, e.ref, null, e.x, e.y);
  if (e.tears >= Math.min(ELITE_PARTS_MAX, parts.length)) { execute(w, e, dir); e.flash = 0; return; }
  // tear damage, posture restarts; no knock: the torn elite stands while its part flies (E-047, the close-up frames it)
  e.staggerT = 0; e.posture = 0;
  const h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.finisher; h.amount = TEAR_DMG * e.structureMax;
  h.flags = HF.TEAR | HF.NO_CRIT | HF.NO_POSTURE | HF.UNBLOCKABLE; h.x = p.x; h.y = p.y; h.dir = dir; h.knock = 0; h.move = 'tear';
  applyDamage(w, e.ref, h);
  e.flash = 0;
  // the torn elite reels and stands until its part has landed (E-047): the close-up frames a pair that holds still
  if (e.alive) e.flinch = Math.max(e.flinch, TEAR_LAND.delay.full);
}

/**
 * Capability removal of a torn part (PartDef.removes): attack ids go (e.disabled bit per attack index); 'armor' and
 * 'shield' empty that pool, 'guard' drops the front shield, 'sensors' stops aim tracking, 'blast' disarms the charge.
 */
export function removeCapability(e: Enemy, removes: readonly string[]): void {
  for (const id of removes) {
    if (id === 'armor') { e.armor = 0; e.armorMax = 0; continue; }
    if (id === 'shield') { e.shield = 0; e.shieldMax = 0; continue; }
    if (id === 'guard') { e.guard = false; continue; }
    if (id === 'sensors') { e.blind = true; continue; }
    if (id === 'blast') e.disarmed = true;
    const at = e.attacks;
    for (let i = 0; i < at.length; i++) if (at[i].id === id || (!at[i].id && at[i].kind === id)) e.disabled |= 1 << i;
  }
}

/** Finisher kill through every layer */
function execute(w: World, e: Enemy, dir: number): void {
  const p = w.player, h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.finisher; h.amount = 1;
  h.flags = HF.EXECUTE | HF.NO_CRIT | HF.NO_POSTURE | HF.UNBLOCKABLE | HF.NO_COMBO; h.x = p.x; h.y = p.y; h.dir = dir; h.knock = 60; h.move = 'finisher';
  applyDamage(w, e.ref, h);
}
