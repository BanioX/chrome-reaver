/**
 * The ten executors (design 1.4): leap, whirl, thrust, beam, shots, blast, field, summon, trap, move. One running
 * cast per use; the stage numbers are copied into the Cast, so the same code runs for the player, enemies, bosses
 * and effect actions (proc casts). A stage ends in endStage: then the `then` follow-up starts at the end point,
 * otherwise the cast dies and the player's kit gets `abilityEnd`.
 */
import type { World } from '../world';
import { AF, AK, type Cast } from './entities';
import { ACTOR_NONE, ACTOR_PLAYER, isEnemy, isPlayer, isSummon, type ActorRef, type CompiledAbility, type CompiledThen } from '../types';
import { ABILITY_EXEC } from '../../data/balance';
import { enemyAt } from '../actors';
import { moveBy } from '../combat/player';
import { trig, T } from '../combat/triggers';
import { pushHit, popHit } from '../combat/hitstack';
import { castHas, castHit, castMark, drop, gather, grab, hitCircle, hitCone, hitLine } from './targets';
import { spawnSummon, summonAt } from './summons';
import { dist2 } from '../math';

const CP = [0, 0, 0];
const TP = [0, 0, 0];

/** Position and facing of any caster into out [x, y, ang]; false if it cannot act (dead, stale) */
export function casterPos(w: World, ref: ActorRef, out: number[]): boolean {
  if (isPlayer(ref)) {
    const p = w.player;
    if (p.state === 'dead') return false;
    out[0] = p.x; out[1] = p.y; out[2] = p.aim; return true;
  }
  if (isEnemy(ref)) { const e = enemyAt(w, ref); if (!e) return false; out[0] = e.x; out[1] = e.y; out[2] = e.face; return true; }
  if (isSummon(ref)) { const s = summonAt(w, ref); if (!s) return false; out[0] = s.x; out[1] = s.y; out[2] = s.face; return true; }
  return false;
}
function moveCaster(w: World, ref: ActorRef, x: number, y: number, z: number): void {
  if (isPlayer(ref)) { const p = w.player; moveBy(w, x - p.x, y - p.y); p.z = z; return; }
  const e = enemyAt(w, ref);
  if (e) { e.x = x; e.y = y; if (!e.def.fly) e.z = z; }
}
function iframes(w: World, ref: ActorRef, t: number): void {
  if (isPlayer(ref)) { const p = w.player; p.iframes = Math.max(p.iframes, w.real + t); }
}

/** A fresh cast at the caster (null if the pool is full or the caster is gone) */
export function spawnCast(w: World, caster: ActorRef, team: 0 | 1, proc: 0 | 1, ax: number, ay: number): Cast | null {
  if (!casterPos(w, caster, CP)) return null;
  const c = w.castPool.alloc();
  if (!c) return null;
  c.alive = true; c.caster = caster; c.team = team; c.proc = proc; c.ab = null; c.then = null;
  c.id = ''; c.abIdx = -1; c.tags = 0; c.type = 0; c.status = -1; c.flags = 0; c.from = 2; c.slot = -1;
  c.kind = 0; c.stage = 0; c.t = 0; c.delay = 0; c.dur = 0; c.tickT = 0;
  c.x = c.sx = CP[0]; c.y = c.sy = CP[1]; c.tx = ax; c.ty = ay;
  c.ang = dist2(ax, ay, CP[0], CP[1]) > 1 ? Math.atan2(ay - CP[1], ax - CP[0]) : CP[2];
  c.gain = 0; c.gainCap = 0; c.gained = 0; c.nGain = 0;
  c.armed = false; c.done = false; c.held = false; c.landed = false; c.started = false; c.nHit = 0;
  return c;
}

type Params = CompiledAbility | CompiledThen;
function loadParams(c: Cast, a: Params): void {
  c.dmg = a.dmg; c.posture = a.posture; c.radius = a.radius; c.range = a.range; c.count = a.count; c.dur = a.dur;
  c.speed = a.speed; c.pull = a.pull; c.knock = a.knock; c.spread = a.spread; c.pierce = a.pierce; c.tick = a.tick;
  c.statusT = a.statusT; c.statusChance = a.statusChance;
}
/** Copy the main stage of a compiled ability into the cast */
export function loadAbility(c: Cast, ab: CompiledAbility): void {
  c.ab = ab; c.then = ab.then; c.id = ab.id; c.abIdx = ab.idx; c.tags = ab.tags; c.type = ab.dmgType; c.status = ab.status;
  c.flags = ab.flags; c.kind = ab.kind; c.gain = ab.gain; c.gainCap = ab.gainCap;
  loadParams(c, ab);
}

/** End of a stage: start `then` at the end point, else the cast is over */
export function endStage(w: World, c: Cast): void {
  if (c.stage === 0 && c.then) {
    const th = c.then;
    c.stage = 1; c.kind = th.kind; c.delay = th.delay; c.t = 0; c.tickT = 0; c.nHit = 0;
    c.armed = false; c.done = false; c.started = false;
    loadParams(c, th);
    return;
  }
  c.alive = false;
  if (c.team === 1 && isPlayer(c.caster) && c.proc === 0 && c.ab) {
    const h = pushHit();
    if (h) { h.from = 2; h.ability = c.abIdx; h.tags = c.tags; h.type = c.type; h.attacker = ACTOR_PLAYER; trig(w, T.abilityEnd, ACTOR_NONE, h, c.x, c.y); popHit(); }
  }
}

/** Point toward the cast's target, at most `max` px from the caster (0 = no limit) */
function clampTarget(c: Cast, max: number, out: number[]): void {
  const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
  if (d < 1) { out[0] = c.x + Math.cos(c.ang) * Math.min(max, 40); out[1] = c.y + Math.sin(c.ang) * Math.min(max, 40); return; }
  const k = max > 0 ? Math.min(1, max / d) : 1;
  out[0] = c.x + dx * k; out[1] = c.y + dy * k;
}

function begin(w: World, c: Cast): void {
  const K = c.kind;
  if (c.stage === 0 && casterPos(w, c.caster, CP)) { c.x = c.sx = CP[0]; c.y = c.sy = CP[1]; }
  if (K === AK.leap || K === AK.thrust || K === AK.move) {
    if (K === AK.leap) clampTarget(c, c.range > 0 ? c.range : 60, TP);
    else {
      const a = K === AK.move ? c.ang + Math.PI : c.ang, d = c.range > 0 ? c.range : 60;
      TP[0] = c.x + Math.cos(a) * d; TP[1] = c.y + Math.sin(a) * d;
      if (K === AK.move && (c.flags & AF.burnStart)) startField(w, c);
    }
    c.tx = TP[0]; c.ty = TP[1];
    c.dur = Math.max(0.1, Math.hypot(c.tx - c.sx, c.ty - c.sy) / Math.max(60, c.speed));
    if (c.flags & AF.iframes) iframes(w, c.caster, c.dur + 0.05);
    return;
  }
  if (K === AK.whirl) { c.dur = Math.max(0.1, c.dur); return; }
  if (K === AK.beam) {
    if (c.dur <= 0) { hitLine(w, c, c.x, c.y, c.ang, c.range, beamW(c), 1); fxBeam(w, c); endStage(w, c); }
    return;
  }
  if (K === AK.shots) { shoot(w, c); endStage(w, c); return; }
  if (K === AK.blast) {
    if (c.dur <= 0) { blastOnce(w, c); endStage(w, c); }
    return;
  }
  if (K === AK.field) {
    if (c.stage === 0 && c.range > 0) { clampTarget(c, c.range, TP); c.x = TP[0]; c.y = TP[1]; }
    c.dur = Math.max(0.1, c.dur);
    w.fx.emit('abField', c.x, c.y, 0, c.radius, c.id, 0, 0, c.dur, c.team, c.idx);
    return;
  }
  if (K === AK.summon) {
    const n = Math.max(1, c.count) + (isPlayer(c.caster) ? w.player.stats.summonCount : 0);
    const dur = c.dur * (isPlayer(c.caster) ? w.player.stats.summonDur : 1);
    for (let k = 0; k < n; k++) spawnSummon(w, c.caster, c.team, c.proc, c.dmg, c.posture, c.type, c.tick, c.range, dur, c.abIdx, c.tags, k / n);
    endStage(w, c);
    return;
  }
  if (K === AK.trap) {
    if (c.stage === 0) {
      if (c.range > 0) clampTarget(c, c.range, TP);
      else { TP[0] = c.x + Math.cos(c.ang) * ABILITY_EXEC.trapPlace; TP[1] = c.y + Math.sin(c.ang) * ABILITY_EXEC.trapPlace; }
      c.x = TP[0]; c.y = TP[1];
    }
    c.dur = c.dur > 0 ? c.dur : 6;
    w.fx.emit('abTrap', c.x, c.y, 0, c.radius, c.id, 0, 0, c.dur, c.team, c.idx);
  }
}

/** recoil jump: a burning field at the start point with the cast's numbers */
function startField(w: World, c: Cast): void {
  const f = w.castPool.alloc();
  if (!f) return;
  f.alive = true; f.caster = c.caster; f.team = c.team; f.proc = c.proc; f.ab = null; f.then = null;
  f.id = c.id; f.abIdx = c.abIdx; f.tags = c.tags; f.type = c.type; f.status = c.status; f.flags = 0; f.from = c.from; f.slot = -1;
  f.kind = AK.field; f.stage = 1; f.t = 0; f.delay = 0; f.tickT = 0;
  f.x = f.sx = c.x; f.y = f.sy = c.y; f.tx = c.x; f.ty = c.y; f.ang = c.ang;
  f.dmg = c.dmg; f.posture = c.posture; f.radius = c.radius; f.range = 0; f.count = 0; f.dur = c.dur; f.speed = 0; f.pull = 0;
  f.knock = 0; f.spread = 0; f.pierce = 0; f.tick = c.tick; f.statusT = c.statusT; f.statusChance = c.statusChance;
  f.gain = 0; f.gainCap = 0; f.gained = 0; f.nGain = 0; f.armed = false; f.done = false; f.held = false; f.landed = false; f.started = false; f.nHit = 0;
}

const beamW = (c: Cast): number => (c.radius > 0 ? c.radius : ABILITY_EXEC.beamR);
function fxBeam(w: World, c: Cast): void {
  w.fx.emit('beam', c.x, c.y, c.ang, c.range, c.id, c.team === 1 ? 0x7fe8ff : 0xff7a2a, 10, c.x + Math.cos(c.ang) * c.range, c.y + Math.sin(c.ang) * c.range);
}
function blastOnce(w: World, c: Cast): void {
  if (c.spread > 0) hitCone(w, c, c.x, c.y, c.ang, c.spread, c.radius, 1);
  else hitCircle(w, c, c.x, c.y, c.radius, 1);
  w.fx.emit(c.spread > 0 ? 'quake' : 'explode', c.x, c.y, c.ang, c.radius, c.id, c.team === 1 ? 0 : 0xff8a2a, 0, c.spread);
  w.addShake(Math.min(6, 2 + c.radius / 40));
}
function shoot(w: World, c: Cast): void {
  const n = Math.max(1, c.count), sp = Math.max(60, c.speed), life = (c.range > 0 ? c.range : 200) / sp;
  for (let k = 0; k < n; k++) {
    const a = c.ang + (n > 1 ? -c.spread * 0.5 + (c.spread * k) / (n - 1) : 0);
    const kind = c.team === 0 ? 'orb' : c.from === 2 && c.ab && c.ab.src === 0 && c.pierce > 0 ? 'wave' : 'shot';
    const q = w.proj(kind, c.x + Math.cos(a) * 8, c.y + Math.sin(a) * 8, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg, c.team, life, c.radius > 0 ? c.radius : 3);
    if (!q) break;
    q.from = c.from; q.type = c.type; q.posture = c.posture; q.pierce = c.pierce; q.knock = c.knock; q.owner = c.caster;
    q.status = c.status; q.statusT = c.statusT; q.statusChance = c.status >= 0 ? c.statusChance : 0;
    q.tags = c.tags; q.ability = c.abIdx; q.abFlags = c.flags; q.proc = c.proc;
  }
  w.fx.emit('shot', c.x, c.y, c.ang, n, c.id, c.team === 1 ? 0x7fe8ff : 0xff7a2a);
}

/** Pull the opposing actors within r toward (x, y) by `px` (non-movable ones stay) */
export function pullTo(w: World, team: 0 | 1, x: number, y: number, r: number, px: number): void {
  if (px <= 0) return;
  const buf = grab();
  const n = gather(w, team, x, y, r, buf);
  for (let k = 0; k < n; k++) {
    if (isPlayer(buf[k])) {
      const p = w.player, d = Math.hypot(x - p.x, y - p.y);
      if (d > 6 && p.state !== 'finisher' && p.state !== 'dash') moveBy(w, ((x - p.x) / d) * Math.min(px, d - 4), ((y - p.y) / d) * Math.min(px, d - 4));
      continue;
    }
    const e = enemyAt(w, buf[k]);
    if (!e || e.def.mass >= 50 || e.boss) continue;
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy);
    if (d < 6) continue;
    const m = Math.min(px / Math.max(0.6, e.def.mass), d - 4);
    e.x += (dx / d) * m; e.y += (dy / d) * m;
  }
  drop();
}

/** Per tick update of one cast (world time dt) */
export function updateCast(w: World, c: Cast, dt: number): void {
  if (!c.started) {
    if (c.delay > 0) { c.delay -= dt; return; }
    c.started = true;
    begin(w, c);
    if (!c.alive || !c.started) return;
  }
  c.t += dt;
  const K = c.kind;
  if (K === AK.leap || K === AK.thrust || K === AK.move) {
    const f = Math.min(1, c.t / c.dur);
    const x = c.sx + (c.tx - c.sx) * f, y = c.sy + (c.ty - c.sy) * f;
    const z = K === AK.thrust ? 0 : Math.sin(Math.PI * f) * (K === AK.leap ? 34 : 18);
    if (!casterPos(w, c.caster, CP)) { c.alive = false; return; }
    moveCaster(w, c.caster, x, y, z);
    casterPos(w, c.caster, CP);
    c.x = CP[0]; c.y = CP[1];
    if (K === AK.thrust) thrustHits(w, c);
    if (f >= 1) {
      moveCaster(w, c.caster, c.x, c.y, 0);
      if (K === AK.leap) {
        if (c.dmg > 0) hitCircle(w, c, c.x, c.y, Math.max(c.radius, ABILITY_EXEC.leapHitR), 1);
        w.fx.emit('land', c.x, c.y, 0, 30); w.addShake(3);
      }
      endStage(w, c);
    }
    return;
  }
  if (K === AK.whirl) {
    if (!casterPos(w, c.caster, CP)) { endStage(w, c); return; }
    c.x = CP[0]; c.y = CP[1];
    if (c.pull > 0) pullTo(w, c.team, c.x, c.y, c.radius * 1.6, c.pull * dt);
    c.tickT -= dt;
    if (c.tickT <= 0) {
      c.tickT += c.tick > 0 ? c.tick : 0.1;
      hitCircle(w, c, c.x, c.y, c.radius, 1);
      w.fx.emit('slash', c.x, c.y, c.t * 12, c.radius, c.id, 0, 6, 0, 0, -1);
    }
    if (c.t >= c.dur) {
      if (c.flags & AF.pullEnd) pullTo(w, c.team, c.x, c.y, c.radius * 2, c.radius * 1.2);
      if (c.flags & AF.explodeEnd) {
        const r = c.radius * ABILITY_EXEC.explodeR;
        hitCircle(w, c, c.x, c.y, r, ABILITY_EXEC.explodeDmg);
        w.fx.emit('explode', c.x, c.y, 0, r, c.id, 0xffb040); w.addShake(4);
      }
      endStage(w, c);
    }
    return;
  }
  if (K === AK.beam || K === AK.blast) {
    if (c.stage === 0 && !casterPos(w, c.caster, CP)) { endStage(w, c); return; }
    if (c.stage === 0) {
      c.x = CP[0]; c.y = CP[1];
      if ((c.flags & AF.followAim) && isPlayer(c.caster)) c.ang = w.player.aim;
    }
    if ((c.flags & AF.channel) && c.slot >= 0 && isPlayer(c.caster)) {
      const held = (w.intent.abHeld >> c.slot) & 1;
      if (held) c.held = true; else if (c.held) { endStage(w, c); return; }
    }
    c.tickT -= dt;
    if (c.tickT <= 0) {
      c.tickT += c.tick > 0 ? c.tick : 0.1;
      if (K === AK.beam) { hitLine(w, c, c.x, c.y, c.ang, c.range, beamW(c), 1); fxBeam(w, c); }
      else blastOnce(w, c);
    }
    if (c.t >= c.dur) endStage(w, c);
    return;
  }
  if (K === AK.field) {
    c.tickT -= dt;
    if (c.tickT <= 0) { c.tickT += c.tick > 0 ? c.tick : 0.5; hitCircle(w, c, c.x, c.y, c.radius, 1); }
    if (c.t >= c.dur) endStage(w, c);
    return;
  }
  if (K === AK.trap) {
    if (!c.armed && c.t >= ABILITY_EXEC.trapArm) c.armed = true;
    if (c.armed) {
      const buf = grab();
      const n = gather(w, c.team, c.x, c.y, c.radius * ABILITY_EXEC.trapTrigger, buf);
      drop();
      if (n > 0) { trapBoom(w, c); endStage(w, c); return; }
    }
    if (c.t >= c.dur) { w.fx.emit('spark', c.x, c.y, 0, 0, c.id); endStage(w, c); }
  }
}

function thrustHits(w: World, c: Cast): void {
  const buf = grab();
  const n = gather(w, c.team, c.x, c.y, Math.max(c.radius, ABILITY_EXEC.thrustR), buf);
  for (let k = 0; k < n; k++) {
    if (c.nHit > c.pierce || castHas(c, buf[k])) continue;
    castMark(c, buf[k]);
    castHit(w, c, buf[k], c.x - Math.cos(c.ang) * 10, c.y - Math.sin(c.ang) * 10, 1);
  }
  drop();
}

function trapBoom(w: World, c: Cast): void {
  hitCircle(w, c, c.x, c.y, c.radius, 1);
  w.fx.emit('abBoom', c.x, c.y, 0, c.radius, c.id, c.team === 1 ? 0x7fe8ff : 0xff8a2a, 0, 0, 0, c.idx);
  w.addShake(3);
  const n = c.count;
  if (n > 0) {
    const sp = ABILITY_EXEC.shrapnelSpeed;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const q = w.proj(c.team === 0 ? 'orb' : 'shot', c.x, c.y, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg * ABILITY_EXEC.shrapnelMul, c.team, ABILITY_EXEC.shrapnelLife, 2);
      if (!q) break;
      q.from = c.from; q.type = c.type; q.posture = c.posture * ABILITY_EXEC.shrapnelMul; q.owner = c.caster; q.knock = 40;
      q.status = c.status; q.statusT = c.statusT; q.statusChance = c.status >= 0 ? c.statusChance : 0;
      q.tags = c.tags; q.ability = c.abIdx; q.abFlags = c.flags; q.proc = c.proc;
    }
  }
}

