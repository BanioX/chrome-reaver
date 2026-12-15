/**
 * Tear-off finisher (design 2.5): only a STAGGERED enemy that is the current aim-assist target within
 * FINISHER_RANGE. Player state `finisher` (FINISHER_T, i-frames, slow motion, camera focus); at FINISHER_TEAR_AT the
 * tear happens:
 * - normal enemy (finisher 'tear'): dies, its worn part (weapon first) drops ALWAYS (drop request 'tear')
 * - normal enemy (finisher 'kill'): dies without a part, with the normal kill drop request ('enemy')
 * - elite: next part of the parts bar (weapon arm first) is torn: TEAR_DMG of max structure (flag TEAR), the part's
 *   capability goes (PartDef.removes), its item drops ALWAYS (at least rare), posture restarts; the third tear kills.
 */
import type { World } from '../world';
import type { Enemy } from '../entities';
import { ACTOR_NONE, ACTOR_PLAYER, FROM_IDX, HF, RARITY_IDX, resetHit, type Rarity } from '../types';
import { CHARGE_GAIN, ELITE_PARTS_MAX, FINISHER_CONE, FINISHER_FX, FINISHER_RANGE, FINISHER_SHORT, FINISHER_SLOWMO, FINISHER_T, FINISHER_TEAR_AT, STYLE, TEAR_DMG, TEAR_LAND } from '../../data/balance';
import { PARTS } from '../../data/enemies';
import { enemyAt } from '../actors';
import { applyDamage } from '../damage';
import { cancelSlow, requestSlow } from './slowmo';
import { gainCharge, mixAbility, CS_FINISHER } from './charge';
import { assistTarget, lookDir, meleeTarget } from './aim';
import { finishable } from './posture';
import { trig, T } from './triggers';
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

/** fx 'finisher': v = 1 elite, c = 1 full moment (0 = short snap) */
export function startFinisher(w: World, e: Enemy): void {
  const p = w.player, full = fullTear(e);
  p.state = 'finisher'; p.st = 0; p.hitIdx = 0;
  p.targetRef = e.ref;
  p.finDone = false;
  p.finShort = !full;
  p.face = p.aim = Math.atan2(e.y - p.y, e.x - p.x);
  p.stance = 0;
  e.staggerT = Math.max(e.staggerT, (full ? FINISHER_T : FINISHER_SHORT.t) + 0.3);
  if (full) {
    p.finSlot = requestSlow(w, FINISHER_SLOWMO.scale, FINISHER_SLOWMO.t);
    w.focusT = FINISHER_FX.focus; w.focusX = (p.x + e.x) / 2; w.focusY = (p.y + e.y) / 2;
  } else p.finSlot = -1;
  p.iframes = Math.max(p.iframes, w.real + (full ? FINISHER_FX.iframes : FINISHER_SHORT.iframes));
  w.fx.emit('finisher', e.x, e.y, p.face, e.elite ? 1 : 0, e.def.id, full ? 1 : 0, 0, 0, 0, e.idx);
}

/** Per tick while state 'finisher' */
export function updateFinisher(w: World): void {
  const p = w.player;
  const short = p.finShort;
  if (!p.finDone && p.st >= (short ? FINISHER_SHORT.tearAt : FINISHER_TEAR_AT)) {
    p.finDone = true;
    const e = enemyAt(w, p.targetRef);
    if (e) tear(w, e);
  }
  if (p.st >= (short ? FINISHER_SHORT.t : FINISHER_T)) {
    p.state = 'move'; p.st = 0; p.hitIdx = 0;
    if (p.finSlot >= 0) cancelSlow(w, p.finSlot);
    p.finSlot = -1; p.finShort = false;
    p.targetRef = ACTOR_NONE;
  }
}

const maxRarity = (a: Rarity, b: Rarity): Rarity => (RARITY_IDX[a] >= RARITY_IDX[b] ? a : b);

/** The tear moment */
export function tear(w: World, e: Enemy): void {
  const p = w.player, dir = Math.atan2(e.y - p.y, e.x - p.x);
  p.finishers++;
  p.style += STYLE.finisher;
  gainCharge(w, CHARGE_GAIN.tearoff, CS_FINISHER);
  mixAbility(w);
  const full = fullTear(e);
  w.hitstop = Math.max(w.hitstop, full ? FINISHER_FX.hitstop : FINISHER_SHORT.hitstop);
  w.addShake(full ? FINISHER_FX.shake : FINISHER_SHORT.shake);
  if (e.bossRt) { bossTear(w, e, dir); trig(w, T.tearoff, e.ref, null, e.x, e.y); trig(w, T.finisher, e.ref, null, e.x, e.y); return; }
  const parts = e.prof.parts;
  if (e.elite && parts && parts.length > 0) { tearElitePart(w, e, parts, dir); return; }
  // normal enemy: its first part (weapon arm) tears, the item it carries drops always, the enemy dies
  const part = parts && parts.length > 0 && e.prof.finisher === 'tear' ? PARTS[parts[0]] : undefined;
  if (part) {
    e.partMask |= part.bit;
    removeCapability(e, part.removes);
    const gi = gearIndex(e, part.wears);
    const g = gi >= 0 ? e.gear[gi] : null;
    const land = landDist(w, e);
    if (g) { p.tears++; landAt(w, w.pushDrop('tear', e, gi, g.rarity), dir, land, false); }
    else w.pushDrop('enemy', e, -1, 'normal'); // nothing wearable on that part (kamikaze charge): the kill drop
    w.fx.emit('tearoff', e.x, e.y, dir, RARITY_IDX[g ? g.rarity : 'normal'], g ? g.base : part.id, 0, e.z + 8, part.bit, g ? land : 0, e.idx);
    trig(w, T.tearoff, e.ref, null, e.x, e.y);
  } else if (e.elite) { if (e.gear.length > 0) w.pushDrop('eliteDeath', e, -1, 'rare'); }
  // finisher 'kill' (nothing to tear): the normal kill drop, so a finisher never drops less than a kill
  else w.pushDrop('enemy', e, -1, 'normal');
  trig(w, T.finisher, e.ref, null, e.x, e.y);
  execute(w, e, dir);
  e.flash = 0; // D2: the enemy is drawn normally in the freeze, only the torn part is lit (render)
}

/** How far the torn part flies (away from the player, the way the blow sends it) before it lands as the pickup */
function landDist(w: World, e: Enemy): number {
  const dir = Math.atan2(e.y - w.player.y, e.x - w.player.x);
  const x = e.x + Math.cos(dir) * TEAR_LAND.dist, y = e.y + Math.sin(dir) * TEAR_LAND.dist;
  w.level.collide(x, y, 4, landOut);
  return Math.max(0, (landOut[0] - e.x) * Math.cos(dir) + (landOut[1] - e.y) * Math.sin(dir));
}
const landOut = [0, 0];
/** Move the drop request of a tear to its landing point */
function landAt(w: World, d: { x: number; y: number; at: number }, dir: number, dist: number, full: boolean): void {
  d.x += Math.cos(dir) * dist; d.y += Math.sin(dir) * dist;
  d.at = w.time + (full ? TEAR_LAND.delay.full : TEAR_LAND.delay.short);
}

/** Index of the worn item in slot `slot` (gear is aligned with prof.wears), -1 none */
function gearIndex(e: Enemy, slot: string | undefined): number {
  if (!slot) return -1;
  const wears = e.prof.wears;
  for (let k = 0; k < wears.length && k < e.gear.length; k++) if (wears[k].slot === slot) return k;
  return -1;
}

function tearElitePart(w: World, e: Enemy, parts: readonly string[], dir: number): void {
  const p = w.player;
  const part = PARTS[parts[e.tears]];
  e.tears++;
  p.tears++;
  if (part) {
    e.partMask |= part.bit;
    // which worn item the part carries
    const gi = gearIndex(e, part.wears);
    const g = gi >= 0 ? e.gear[gi] : null;
    if (g) {
      const land = landDist(w, e);
      landAt(w, w.pushDrop('tear', e, gi, maxRarity(g.rarity, 'rare')), dir, land, true);
      w.fx.emit('tearoff', e.x, e.y, dir, RARITY_IDX[maxRarity(g.rarity, 'rare')], g.base, 1, e.z + 8, part.bit, land, e.idx);
    } else w.fx.emit('tearoff', e.x, e.y, dir, RARITY_IDX.rare, part.id, 1, e.z + 8, part.bit, 0, e.idx);
    removeCapability(e, part.removes);
  }
  trig(w, T.tearoff, e.ref, null, e.x, e.y);
  trig(w, T.finisher, e.ref, null, e.x, e.y);
  if (e.tears >= Math.min(ELITE_PARTS_MAX, parts.length)) { execute(w, e, dir); e.flash = 0; return; }
  // tear damage, posture restarts
  e.staggerT = 0; e.posture = 0;
  const h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.finisher; h.amount = TEAR_DMG * e.structureMax;
  h.flags = HF.TEAR | HF.NO_CRIT | HF.NO_POSTURE | HF.UNBLOCKABLE; h.x = p.x; h.y = p.y; h.dir = dir; h.knock = 60; h.move = 'tear';
  applyDamage(w, e.ref, h);
  e.flash = 0;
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
