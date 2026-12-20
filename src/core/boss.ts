/**
 * Boss Mahlwerk (design 5.3): three phases at 100 / 66 / 33 % structure without skipping (the structure is held at
 * the next threshold by Enemy.floor until the phase change has run), free weak points with their own posture meters,
 * tear-off finishers per part, the forced P3 stagger with the signature tear on the fist, its own maelstrom through
 * the shared executor, radio lines and the boss music layer as fx events. Attacks: src/core/bossatk.ts; belts and
 * grinder: src/core/shredhall.ts; runtime state for renderer and HUD: Enemy.bossRt (src/core/bossrt.ts).
 *
 * Weak points: a player hit whose impact point (the hull point facing the attacker) lies within the zone radius +
 * WEAK_SLACK of a part's zone (angle around the facing) fills that part's meter by the hit's posture. While exposed
 * (after a wall charge hit a wall) the hopper takes every hit from any side (x MAHLWERK.exposeMeterMul). A full
 * meter staggers the boss for MAHLWERK.stagger s with the finisher prompt on that part (finishable(e) is true only
 * then). The tear removes the part (partMask bit, its attacks) and drops its item (drop request 'bossTear').
 */
import type { World } from './world';
import type { Enemy } from './entities';
import type { Hit } from './types';
import { ACTOR_PLAYER, FROM_IDX, HF, RARITY_IDX, resetHit } from './types';
import { BossRt, BOSS_PART_IDS, type BossMode } from './bossrt';
import { attackReady, clearTelegraphs, hullPoint, pendingBlasts, startAttack, tickAttack } from './bossatk';
import { setBelts } from './shredhall';
import { applyDamage } from './damage';
import { stagger } from './combat/posture';
import { requestSlow } from './combat/slowmo';
import { angDiff, dist2, turnTo } from './math';
import { ATK_NEEDS, BOSS_PARTS, BOSS_RADIO, bossById, bossEnemyDef, type BossAtkId } from '../data/bosses';
import { BOSS_P3_STAGGER, HALL, MAHLWERK, MAHLWERK_WEAK, TEAR_LAND, WEAK_DRAIN, WEAK_SLACK } from '../data/balance';

const tmp = [0, 0];
const WEAK = [MAHLWERK_WEAK.claw, MAHLWERK_WEAK.hopper, MAHLWERK_WEAK.fist] as const;
const HOPPER = 1, FIST = 2;

export function spawnBoss(w: World, id: string, x: number, y: number): Enemy | null {
  const def = bossById(id);
  if (!def) return null;
  const e = w.spawnEnemy(bossEnemyDef(def), x, y, { spawnT: MAHLWERK.enterT });
  if (!e) return null;
  const rt = new BossRt();
  rt.id = id;
  rt.meterMax[0] = WEAK[0].posture; rt.meterMax[1] = WEAK[1].posture; rt.meterMax[2] = 0;
  e.boss = def; e.bossRt = rt; e.bossPhase = 0; e.dmgRed = 0;
  e.face = Math.atan2(w.player.y - y, w.player.x - x);
  e.floor = floorOf(e, 0);
  e.state = 'enter';
  w.fx.emit('boss', x, y, 0, 0, id, 0, 0, 0, 0, e.idx);
  w.fx.emit('music', x, y, 0, 1, 'boss');
  radio(w, id, 'pre');
  return e;
}

function radio(w: World, id: string, when: 'pre' | 'post'): void {
  const r = BOSS_RADIO[id];
  if (!r) return;
  for (const l of r[when]) w.fx.emit('radio', 0, 0, 0, l.at, l.key, l.who === 'null' ? 1 : 0);
}

/** Structure floor of a phase: the next phase's threshold, 1 in the last phase */
function floorOf(e: Enemy, phase: number): number {
  const nx = e.boss!.phases[phase + 1];
  return nx ? Math.round(e.structureMax * nx.at) : 1;
}

function setMode(w: World, e: Enemy, rt: BossRt, m: BossMode, dur: number): void {
  rt.mode = m; rt.t = 0; e.state = m;
  w.fx.emit('bossMode', e.x, e.y, e.face, dur, m, rt.prompt, 0, 0, 0, e.idx);
}

export function updateBoss(w: World, e: Enemy, dt: number): void {
  const rt = e.bossRt;
  if (!rt || dt <= 0) return;
  rt.t += dt;
  if (rt.mode === 'dying') { if (rt.t >= MAHLWERK.deathT) die(w, e, rt); return; }
  pendingBlasts(w, e);
  drainMeters(rt, dt);
  if (rt.abCd > 0) rt.abCd -= dt;
  if (rt.beltT > 0) {
    rt.beltT -= dt;
    const hall = w.room?.hall;
    if (rt.beltT <= 0 && hall) setBelts(w, hall, HALL.speed[rt.phase], HALL.pattern[rt.phase]);
  }
  if (rt.mode === 'enter') { if (e.spawnT <= 0) { setMode(w, e, rt, 'idle', 0); rt.cd = 1; } return; }
  // ---- death, phase change (never skipped: the floor holds the structure at the threshold)
  const last = rt.phase >= e.boss!.phases.length - 1;
  if (rt.mode !== 'phase' && rt.mode !== 'stagger') {
    if (last && e.structure <= 1) { startDying(w, e, rt); return; }
    if (!last && e.structure <= e.floor) { startPhase(w, e, rt, rt.phase + 1); return; }
  }
  switch (rt.mode) {
    case 'phase':
      if (rt.t >= MAHLWERK.phaseT) {
        e.dmgRed = 0;
        if (rt.phase === 2 && !rt.forced) forceFist(w, e, rt);
        else { setMode(w, e, rt, 'idle', 0); rt.cd = 0.6; }
      }
      return;
    case 'stagger':
      if (e.staggerT <= 0) { rt.prompt = -1; setMode(w, e, rt, 'recover', 0.5); }
      return;
    case 'exposed':
      rt.left -= dt;
      if (rt.left <= 0) setMode(w, e, rt, 'recover', 0.4);
      return;
    case 'recover':
      if (rt.t >= 0.45) setMode(w, e, rt, 'idle', 0);
      return;
    case 'windup': case 'active':
      if (tickAttack(w, e, rt, dt)) {
        // a charge that hit a wall switched to 'exposed' itself
        if ((rt.mode as BossMode) === 'exposed') { setMode(w, e, rt, 'exposed', rt.left); rt.left = MAHLWERK.exposeT; w.fx.emit('text', e.x, e.y, 0, 0, 'bossOpen'); }
        else setMode(w, e, rt, 'recover', 0.45);
      }
      return;
  }
  // ---- idle: turn slowly (the player can flank for the hopper), keep the preferred distance, pick an attack
  if (e.stun > 0 || e.castAb) return;
  const p = w.player;
  const toP = Math.atan2(p.y - e.y, p.x - e.x);
  e.face = turnTo(e.face, toP, dt * MAHLWERK.turn);
  const d = Math.sqrt(dist2(e.x, e.y, p.x, p.y));
  const dir = d > MAHLWERK.range + 20 ? 1 : d < MAHLWERK.range - 30 ? -0.5 : 0;
  if (dir !== 0 && Math.abs(angDiff(e.face, toP)) < 1) {
    const sp = MAHLWERK.speed * dir * (e.slow > 0 ? 0.6 : 1) * dt;
    w.level.collide(e.x + Math.cos(e.face) * sp, e.y + Math.sin(e.face) * sp, e.r, tmp, false, false);
    e.x = tmp[0]; e.y = tmp[1];
  }
  rt.cd -= dt * w.diff.aggression;
  if (rt.cd > 0 || e.spawnT > 0) return;
  const id = pickAttack(w, e, rt, d - e.r);
  if (!id) { rt.cd = 0.3; return; }
  rt.cd = MAHLWERK.pause[rt.phase] * w.rng.range(0.85, 1.15);
  startAttack(w, e, rt, id);
  if (id === 'maelstrom') setMode(w, e, rt, 'recover', 0);
  else w.fx.emit('bossMode', e.x, e.y, e.face, rt.wind, 'windup', -1, 0, 0, 0, e.idx);
}

/** Next attack of the phase list (rotation with a seeded skip; never the same twice; parts and reach permitting) */
function pickAttack(w: World, e: Enemy, rt: BossRt, d: number): BossAtkId | null {
  const ph = e.boss!.phases[rt.phase];
  const list = ph.attacks as readonly BossAtkId[];
  if (ph.abilities && ph.abilities.length && attackReady(w, e, rt, 'maelstrom', d) && w.rng.chance(0.5)) return 'maelstrom';
  const n = list.length;
  let start = rt.next % n;
  if (w.rng.chance(0.3)) start = (start + 1) % n;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n, id = list[i];
    if (id === rt.atk && n > 1) continue;
    const need = ATK_NEEDS[id];
    if (need && (e.partMask & BOSS_PARTS[need].bit)) continue;
    if (!attackReady(w, e, rt, id, d)) continue;
    rt.next = i + 1;
    return id;
  }
  return null;
}

function drainMeters(rt: BossRt, dt: number): void {
  for (let i = 0; i < 3; i++) {
    rt.meterT[i] += dt;
    if (rt.meter[i] > 0 && rt.meterT[i] > WEAK_DRAIN.delay) rt.meter[i] = Math.max(0, rt.meter[i] - WEAK_DRAIN.rate * rt.meterMax[i] * dt);
  }
}

function stopAll(w: World, e: Enemy): void {
  clearTelegraphs(w, e);
  e.castAb = null;
}

function startPhase(w: World, e: Enemy, rt: BossRt, k: number): void {
  rt.phase = k; e.bossPhase = k;
  stopAll(w, e);
  e.structure = Math.max(e.structure, e.floor);
  e.floor = floorOf(e, k);
  e.staggerT = 0; rt.prompt = -1; rt.beltT = 0;
  e.dmgRed = 0.97;
  setMode(w, e, rt, 'phase', MAHLWERK.phaseT);
  w.fx.emit('phase', e.x, e.y, 0, k, e.boss!.id, 0, 0, 0, 0, e.idx);
  w.fx.emit('text', e.x, e.y, 0, k, 'bossPhase');
  w.fx.emit('quake', e.x, e.y, 0, 70);
  w.addShake(6);
  const hall = w.room?.hall;
  if (hall) setBelts(w, hall, HALL.speed[k], HALL.pattern[k]);
  // push the player back a little so the roar never traps him
  const p = w.player, d = Math.max(1, Math.sqrt(dist2(e.x, e.y, p.x, p.y)));
  if (d < 90) { p.vx += ((p.x - e.x) / d) * 220; p.vy += ((p.y - e.y) / d) * 220; }
}

/** P3 opens with a forced stagger and the prompt on the fist; missed, the fist becomes a free weak point */
function forceFist(w: World, e: Enemy, rt: BossRt): void {
  rt.forced = true;
  rt.meterMax[FIST] = WEAK[FIST].posture;
  breakPart(w, e, rt, FIST, null, BOSS_P3_STAGGER);
}

/** Stagger with the finisher prompt on part i */
function breakPart(w: World, e: Enemy, rt: BossRt, i: number, h: Hit | null, t: number): void {
  stopAll(w, e);
  rt.meter[i] = 0;
  rt.staggers[i]++;
  rt.meterMax[i] = WEAK[i].posture * (1 + WEAK[i].growth * rt.staggers[i]);
  stagger(w, e, h);
  e.staggerT = t;
  rt.prompt = i;
  setMode(w, e, rt, 'stagger', t);
  w.fx.emit('weakBreak', e.x, e.y, e.face, t, BOSS_PART_IDS[i], 0, 0, 0, 0, e.idx);
}

/**
 * Posture of a player hit on the boss (called by applyDamage instead of the body meter). Returns 1 when it broke a
 * weak point. `v` = posture already multiplied by the attacker's stats.
 */
export function bossPostureHit(w: World, e: Enemy, h: Hit, v: number): number {
  const rt = e.bossRt;
  if (!rt || v <= 0 || e.staggerT > 0) return 0;
  if (rt.mode === 'enter' || rt.mode === 'phase' || rt.mode === 'dying' || rt.mode === 'stagger') return 0;
  const att = Math.atan2(h.y - e.y, h.x - e.x);
  const ix = e.x + Math.cos(att) * e.r, iy = e.y + Math.sin(att) * e.r;
  const exposed = rt.mode === 'exposed';
  for (let i = 0; i < 3; i++) {
    if (rt.meterMax[i] <= 0 || (e.partMask & (1 << i))) continue;
    let hit = exposed && i === HOPPER;
    if (!hit) {
      hullPoint(e, WEAK[i].ang, 1, tmp);
      hit = dist2(ix, iy, tmp[0], tmp[1]) <= (WEAK[i].r + WEAK_SLACK) ** 2;
    }
    if (!hit) continue;
    rt.meter[i] += v * (exposed && i === HOPPER ? MAHLWERK.exposeMeterMul : 1);
    rt.meterT[i] = 0;
    w.fx.emit('weakHit', e.x, e.y, att, Math.min(1, rt.meter[i] / rt.meterMax[i]), BOSS_PART_IDS[i], 0, 0, 0, 0, e.idx);
    if (rt.meter[i] >= rt.meterMax[i]) { breakPart(w, e, rt, i, h, MAHLWERK.stagger); return 1; }
    return 0;
  }
  return 0;
}

/** Can the player tear a part of this boss now? */
export const bossFinishable = (e: Enemy): boolean => !!e.bossRt && e.bossRt.prompt >= 0 && e.staggerT > 0;

/**
 * The tear moment on a boss (called by the finisher): the prompted part goes, its item drops where the part lands.
 * dir = blow direction (the hit), fa/fd = flight direction and distance of the part (tearFlight, E-047).
 */
export function bossTear(w: World, e: Enemy, dir: number, fa = dir, fd = 0): void {
  const rt = e.bossRt;
  if (!rt || rt.prompt < 0) return;
  const i = rt.prompt, part = BOSS_PART_IDS[i], def = BOSS_PARTS[part];
  rt.prompt = -1;
  rt.meter[i] = 0; rt.meterMax[i] = 0;
  e.partMask |= def.bit;
  e.tears++;
  w.player.tears++;
  const sig = i === FIST;
  if (sig) rt.fistTorn = true;
  const d = w.pushDrop('bossTear', e, -1, 'rare');
  d.part = part; d.sig = sig;
  d.x += Math.cos(fa) * fd; d.y += Math.sin(fa) * fd; d.at = w.time + TEAR_LAND.delay.full;
  w.fx.emit('tearoff', e.x, e.y, fa, RARITY_IDX[sig ? 'signature' : 'rare'], sig ? 'shredder_fist' : part, 0, e.z + 16, def.bit, fd, e.idx);
  w.fx.emit('bossTear', e.x, e.y, dir, 0, part, sig ? 1 : 0, 0, 0, 0, e.idx);
  if (!sig) {
    const h = resetHit(w.hit);
    h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.finisher; h.amount = MAHLWERK.tearDmg * e.structureMax;
    h.flags = HF.TEAR | HF.NO_CRIT | HF.NO_POSTURE | HF.UNBLOCKABLE; h.x = w.player.x; h.y = w.player.y; h.dir = dir; h.knock = 0; h.move = 'tear';
    applyDamage(w, e.ref, h);
  }
  // a short recovery after the tear, then the fight goes on without the part
  e.staggerT = Math.min(e.staggerT, 0.7);
}

function startDying(w: World, e: Enemy, rt: BossRt): void {
  stopAll(w, e);
  setMode(w, e, rt, 'dying', MAHLWERK.deathT);
  e.floor = 1; e.dmgRed = 1; e.staggerT = 0; rt.prompt = -1;
  for (let i = 0; i < w.projs.length; i++) { const q = w.projs[i]; if (q.alive && q.team === 0) q.alive = false; }
  requestSlow(w, 0.25, 1.2);
  w.fx.emit('boss', e.x, e.y, 0, 1, e.boss!.id, 0, 0, 0, 0, e.idx);
  w.addShake(8);
  const hall = w.room?.hall;
  if (hall) setBelts(w, hall, 0, HALL.pattern[0]);
}

function die(w: World, e: Enemy, rt: BossRt): void {
  const p = w.player;
  w.pushDrop('boss', e, -1, 'legendary');
  e.alive = false;
  w.kills++; p.kills++;
  p.style += 60;
  w.onKill?.(e);
  w.fx.emit('kill', e.x, e.y, 0, 2, e.def.id, 0, 0, 0, 0, e.idx);
  w.fx.emit('explode', e.x, e.y, 0, 90, 'nova', 0x3ff0ff);
  w.fx.emit('music', e.x, e.y, 0, 0, 'boss');
  radio(w, rt.id, 'post');
  w.addShake(10);
  // what it called in falls with it
  for (let i = 0; i < w.enemies.length; i++) { const o = w.enemies[i]; if (o.alive && o !== e && o.def.role !== 'special') w.killEnemy(o, 0, 1); }
}

/** World position of a weak point zone (renderer, bot): writes out[0], out[1] */
export function weakPoint(e: Enemy, part: number, out: number[]): void { hullPoint(e, WEAK[part].ang, 1, out); }
/** Is the boss exposed (hopper open from every side)? */
export const bossExposed = (e: Enemy): boolean => e.bossRt?.mode === 'exposed';
