/**
 * Zustände (Design 2.7): sieben Zustände auf jedem Akteur als Felder (Stapel + eine Restzeit, keine Listen):
 * Brand (thermisch, stapelt), Schock (Takt, unterbricht, springt über), Frost (bremst, baut zum Einfrieren auf),
 * Korrosion (frisst Panzer, mehr Schaden), Erschütterung (Haltung erholt sich nicht, mehr Haltungsschaden), Hack
 * (normale Gegner kämpfen kurz für die Spielerseite, Elite und Bosse sind kurz aus), Blutung (verliert Struktur).
 * Kombinationen aus src/data/combos.ts: landet der zweite Zustand auf einem Ziel mit dem ersten, verbrauchen sich
 * beide und die Kombination zündet (fx `combo`). Dazu die geerbten Zustände der Vorgänger-Stufe (applyStatus).
 */
import type { World } from './world';
import type { Enemy } from './entities';
import { ACTOR_PLAYER, DMG_IDX, DMG_TYPES, HF, STATUS_IDS, STATUS_IDX, type ActorRef, type Hit, type LegacyStatusId as StatusId } from './types';
import { COMBO_DMG_MUL, COMBO_FX, HACK_STRIKE, PLAYER_STATE, SHOCK_FLINCH, STATE_DOT_MIN, STATUS, STATUS_CHANCE, TYPE_STATUS } from '../data/balance';
import { COMBOS } from '../data/combos';
import { applyDamage } from './damage';
import { pushHit, popHit } from './combat/hitstack';
import { addPosture, cancelAttack, stagger } from './combat/posture';
import { dist2 } from './math';

const S = STATUS_IDX;
const BURN = S.burn, SHOCK = S.shock, FROST = S.frost, CORR = S.corrosion, CONC = S.concussion, HACK = S.hack, LEAK = S.leak;
/** default duration per state index */
const STATE_T = Float32Array.from(STATUS_IDS.map((id) => STATUS[id].t));
/** default state per damage type index */
export const TYPE_STATE = Int8Array.from(DMG_TYPES.map((t) => { const id = TYPE_STATUS[t]; return id ? S[id] : -1; }));
/** DoT tick (s) of burn, leak and shock */
const DOT_TICK = STATUS.shock.tick;
const COMBO_A = Int8Array.from(COMBOS.map((c) => S[c.a]));
const COMBO_B = Int8Array.from(COMBOS.map((c) => S[c.b]));
const T_THERMAL = DMG_IDX.thermal, T_ELECTRIC = DMG_IDX.electric, T_IMPACT = DMG_IDX.impact, T_KINETIC = DMG_IDX.kinetic;
/** damage type of each combination burst */
const COMBO_TYPE = Int8Array.from(COMBOS.map((c) => {
  switch (c.effect) { case 'shatter': return T_IMPACT; case 'deflagration': case 'instantStagger': return T_THERMAL; default: return T_ELECTRIC; }
}));

/** One state damage hit (DoT tick or combination burst) on an enemy; returns the points dealt */
function stateHit(w: World, e: Enemy, amount: number, type: number, flags: number, by: ActorRef, move: string): number {
  const h = pushHit();
  if (!h) return 0;
  h.attacker = by; h.team = 1; h.from = 4; h.type = type; h.amount = amount; h.flags = flags | HF.NO_CRIT | HF.NO_COMBO;
  h.x = e.x; h.y = e.y; h.move = move;
  const d = applyDamage(w, e.ref, h).dealt;
  popHit();
  return d;
}

/**
 * Apply state `sid` (STATUS_IDS index) to an enemy for `t` s with strength `power` (base damage of the applying
 * hit; DoTs scale with it and the player's statusPower). Fires a combination instead if the target already
 * carries the partner state.
 */
export function applyState(w: World, e: Enemy, sid: number, t: number, power: number, by: ActorRef): void {
  if (!e.alive || sid < 0) return;
  const p = w.player, pw = Math.max(STATE_DOT_MIN, power) * p.stats.statusPower;
  if (t <= 0) t = STATE_T[sid];
  for (let c = 0; c < COMBO_A.length; c++) {
    const a = COMBO_A[c], b = COMBO_B[c];
    const other = sid === a ? b : sid === b ? a : -1;
    if (other >= 0 && other !== sid && e.stN[other] > 0) { fireCombo(w, e, c, other, pw, by); return; }
  }
  const boss = !!e.boss || e.elite;
  switch (sid) {
    case BURN: {
      const max = STATUS.burn.maxStacks + Math.round(p.stats.statusStacks_burn ?? 0);
      if (e.stN[BURN] < max) e.stN[BURN]++;
      break;
    }
    case FROST: {
      e.stN[FROST]++;
      e.slow = Math.max(e.slow, t);
      if (e.stN[FROST] >= STATUS.frost.freezeAt) {
        e.stun = Math.max(e.stun, STATUS.frost.freezeT * (e.boss ? 0.25 : 1));
        e.stN[FROST] = 0; e.stT[FROST] = 0;
        cancelAttack(w, e);
        w.fx.emit('state', e.x, e.y, 0, STATUS.frost.freezeT, 'frozen', 0x9fe8ff, e.z, 0, 0, e.idx);
        return;
      }
      break;
    }
    case HACK: {
      if (boss) { t = STATUS.hack.eliteDisable; e.stun = Math.max(e.stun, t); }
      else e.stun = Math.max(e.stun, t);
      cancelAttack(w, e);
      e.stN[HACK] = 1;
      break;
    }
    default: e.stN[sid] = 1;
  }
  e.stT[sid] = Math.max(e.stT[sid], t);
  e.stV[sid] = Math.max(e.stV[sid], pw);
  w.fx.emit('state', e.x, e.y, 0, t, STATUS_IDS[sid], 0, e.z, e.stN[sid], 0, e.idx);
}

/** Combination `ci` on e: both states are consumed, burst damage plus the combination effect */
function fireCombo(w: World, e: Enemy, ci: number, other: number, pw: number, by: ActorRef): void {
  const def = COMBOS[ci];
  const pw2 = Math.max(pw, e.stV[other]);
  e.stN[other] = 0; e.stT[other] = 0; e.stV[other] = 0;
  if (other === FROST) e.slow = 0;
  w.fx.emit('combo', e.x, e.y, 0, pw2 * COMBO_DMG_MUL, def.id, 0xffd060, e.z + 10, 0, 0, e.idx);
  let mul = COMBO_DMG_MUL;
  if (def.effect === 'shatter') mul *= COMBO_FX.shatterMul;
  const x = e.x, y = e.y, boss = !!e.boss || e.elite;
  switch (def.effect) {
    case 'shatter': addPosture(w, e, e.postureMax * COMBO_FX.shatterPosture, null); break;
    case 'shortCircuit': e.armor = 0; arc(w, e, x, y, COMBO_FX.shortRadius, pw2 * COMBO_DMG_MUL * 0.5, T_ELECTRIC, by, def.id); break;
    case 'deflagration': arc(w, e, x, y, COMBO_FX.deflagRadius, pw2 * COMBO_DMG_MUL, T_THERMAL, by, def.id); w.fx.emit('explode', x, y, 0, COMBO_FX.deflagRadius, def.id, 0xff7a2a); break;
    case 'instantStagger': if (e.staggerT <= 0 && e.postureMax > 0) stagger(w, e, null); break;
    case 'creepingCurrent': spread(w, e, SHOCK, COMBO_FX.creepJumps, pw2, by); break;
    case 'systemCrash':
      e.stun = Math.max(e.stun, COMBO_FX.crashT * (boss ? COMBO_FX.crashElite : 1)); cancelAttack(w, e);
      addPosture(w, e, e.postureMax * COMBO_FX.crashPosture, null);
      break;
  }
  if (e.alive) stateHit(w, e, pw2 * mul, COMBO_TYPE[ci], 0, by, def.id);
}
/** Damage every other enemy around (x, y) */
function arc(w: World, src: Enemy, x: number, y: number, r: number, dmg: number, type: number, by: ActorRef, move: string): void {
  const pool = w.enemyPool;
  for (let k = 0; k < pool.n; k++) {
    const o = w.enemies[pool.act[k]];
    if (o === src || !o.alive || !w.targetable(o) || dist2(o.x, o.y, x, y) > (r + o.r) ** 2) continue;
    w.fx.emit('chain', x, y, 0, 0, move, 0x7fd8ff, 8, o.x, o.y);
    stateHit(w, o, dmg, type, 0, by, move);
  }
}
/** Put state sid on up to n neighbours of e that do not carry it yet */
function spread(w: World, e: Enemy, sid: number, n: number, pw: number, by: ActorRef): void {
  const pool = w.enemyPool, r = STATUS.shock.jump * 1.5;
  for (let k = 0; k < pool.n && n > 0; k++) {
    const o = w.enemies[pool.act[k]];
    if (o === e || !o.alive || o.stN[sid] > 0 || dist2(o.x, o.y, e.x, e.y) > r * r) continue;
    w.fx.emit('chain', e.x, e.y, 0, 0, '', 0x3fc8ff, 8, o.x, o.y);
    applyState(w, o, sid, 0, pw / Math.max(0.01, w.player.stats.statusPower), by);
    n--;
  }
}

/** State from a landed hit: the hit's own state or the default of its damage type (chance + statusChance stat) */
export function hitState(w: World, e: Enemy, h: Hit, mine: boolean): void {
  if (h.flags & HF.DOT || h.from === 4 || !e.alive) return;
  let sid = h.status, chance = h.statusChance, t = h.statusT;
  if (sid < 0) { sid = TYPE_STATE[h.type]; chance = STATUS_CHANCE; t = 0; }
  if (sid < 0) return;
  if (mine) chance += w.player.stats.statusChance;
  if (chance <= 0 || (chance < 1 && !w.rng.chance(chance))) return;
  applyState(w, e, sid, t, h.amount, mine ? (h.attacker >= 0 ? h.attacker : ACTOR_PLAYER) : h.attacker);
}

/** States of one enemy per tick (enemy time): timers, DoTs, shock jolts and jumps, corrosion drain, hack strikes */
function tickStates(w: World, e: Enemy, dt: number): void {
  let any = 0;
  for (let k = 0; k < 7; k++) {
    if (e.stN[k] === 0) continue;
    any = 1;
    e.stT[k] -= dt;
    if (e.stT[k] <= 0) { e.stT[k] = 0; e.stN[k] = 0; e.stV[k] = 0; }
  }
  if (!any) return;
  if (e.stN[CORR] > 0 && e.armor > 0) e.armor = Math.max(0, e.armor - STATUS.corrosion.armorDrain * e.armorMax * dt);
  if (e.stN[HACK] > 0 && !e.boss && !e.elite) {
    e.stun = Math.max(e.stun, 0.1);
    e.hackTick += dt;
    if (e.hackTick >= HACK_STRIKE.every) { e.hackTick = 0; hackStrike(w, e); }
  }
  e.stTick += dt;
  if (e.stTick < DOT_TICK) return;
  e.stTick -= DOT_TICK;
  if (e.stN[BURN] > 0) stateHit(w, e, STATUS.burn.dps * DOT_TICK * e.stV[BURN] * e.stN[BURN], T_THERMAL, HF.DOT | HF.NO_POSTURE, ACTOR_PLAYER, 'burn');
  if (e.alive && e.stN[LEAK] > 0) stateHit(w, e, (e.boss ? STATUS.leak.bossPct : STATUS.leak.structurePct) * DOT_TICK * e.structureMax, T_KINETIC, HF.DOT | HF.TEAR | HF.NO_POSTURE, ACTOR_PLAYER, 'leak');
  if (e.alive && e.stN[SHOCK] > 0) {
    stateHit(w, e, STATUS.shock.dmg * e.stV[SHOCK], T_ELECTRIC, HF.DOT | HF.NO_POSTURE, ACTOR_PLAYER, 'shock');
    if (e.alive) {
      if (e.state === 'windup' && !e.boss) cancelAttack(w, e);
      e.flinch = Math.max(e.flinch, SHOCK_FLINCH);
      if (e.stT[SHOCK] > 0.5) spread(w, e, SHOCK, 1, e.stV[SHOCK] * 0.7, ACTOR_PLAYER);
    }
  }
}

/** A hacked normal enemy strikes the nearest other enemy for the player's side */
function hackStrike(w: World, e: Enemy): void {
  const pool = w.enemyPool, r = HACK_STRIKE.range;
  let best: Enemy | null = null, bd = r * r;
  for (let k = 0; k < pool.n; k++) {
    const o = w.enemies[pool.act[k]];
    if (o === e || !o.alive || !w.targetable(o) || o.stN[HACK] > 0) continue;
    const d = dist2(o.x, o.y, e.x, e.y);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  e.face = Math.atan2(best.y - e.y, best.x - e.x);
  w.fx.emit('slash', e.x, e.y, e.face, 20, 'hack', 0x7fffb0, 0, 0, 0, e.idx);
  const h = pushHit();
  if (!h) return;
  h.attacker = e.ref; h.team = 1; h.from = 4; h.type = DMG_IDX.energy; h.amount = e.stV[HACK] * HACK_STRIKE.dmgMul; h.posture = 6;
  h.flags = HF.NO_CRIT | HF.NO_COMBO; h.x = e.x; h.y = e.y; h.dir = e.face; h.knock = 60; h.move = 'hack';
  applyDamage(w, best.ref, h);
  popHit();
}

// ------------------------------------------------------------------ player side

/** Apply a state to the player (enemy abilities). No combinations on the player in phase 2. */
export function applyPlayerState(w: World, sid: number, t: number, power: number): void {
  const p = w.player;
  if (sid < 0 || p.state === 'dead') return;
  if (t <= 0) t = STATE_T[sid];
  if (sid === BURN) { if (p.stN[BURN] < STATUS.burn.maxStacks) p.stN[BURN]++; }
  else if (sid === FROST) { if (p.stN[FROST] < STATUS.frost.freezeAt) p.stN[FROST]++; }
  else p.stN[sid] = 1;
  p.stT[sid] = Math.max(p.stT[sid], t);
  p.stV[sid] = Math.max(p.stV[sid], Math.max(STATE_DOT_MIN, power));
  w.fx.emit('state', p.x, p.y, 0, t, STATUS_IDS[sid], 0, 10, p.stN[sid], 0, -1);
}
/** Movement factor of the player from frost stacks */
export function playerSlow(w: World): number {
  const p = w.player;
  return 1 - Math.min(PLAYER_STATE.maxFrostSlow, p.stN[FROST] * PLAYER_STATE.frostSlow);
}
/** Player states per tick: timers, burn/leak/shock DoT (no hurt reaction), corrosion drains armor */
export function tickPlayerStates(w: World, dt: number): void {
  const p = w.player;
  let any = 0;
  for (let k = 0; k < 7; k++) {
    if (p.stN[k] === 0) continue;
    any = 1;
    p.stT[k] -= dt;
    if (p.stT[k] <= 0) { p.stT[k] = 0; p.stN[k] = 0; p.stV[k] = 0; }
  }
  if (!any || p.state === 'dead') return;
  if (p.stN[CORR] > 0 && p.armor > 0) p.armor = Math.max(0, p.armor - STATUS.corrosion.armorDrain * p.armorMax * dt);
  p.stTick += dt;
  if (p.stTick < DOT_TICK) return;
  p.stTick -= DOT_TICK;
  let dmg = 0, type = T_THERMAL;
  if (p.stN[BURN] > 0) dmg += STATUS.burn.dps * DOT_TICK * p.stV[BURN] * p.stN[BURN];
  if (p.stN[SHOCK] > 0) { dmg += STATUS.shock.dmg * p.stV[SHOCK]; type = T_ELECTRIC; }
  if (p.stN[LEAK] > 0) { dmg += STATUS.leak.structurePct * DOT_TICK * p.structureMax; type = T_KINETIC; }
  if (dmg <= 0) return;
  const h = pushHit();
  if (!h) return;
  h.attacker = -1; h.team = 0; h.from = 4; h.type = type; h.amount = dmg; h.flags = HF.DOT | HF.NO_CRIT; h.x = p.x; h.y = p.y; h.move = 'state';
  applyDamage(w, ACTOR_PLAYER, h);
  popHit();
}
void CONC;

export const OVERLOAD_MAX = 5;
export const SHOCK_TICK = 0.5;
export const SHOCK_JUMP = 46;

export function applyStatus(w: World, e: Enemy, id: StatusId, t: number, v = 1): void {
  if (!e.alive) return;
  const pw = w.player.stats.statusPower;
  const boss = !!e.boss;
  switch (id) {
    case 'stun':
      if (boss) { e.stun = Math.max(e.stun, t * 0.25 * pw); break; }
      e.stun = Math.max(e.stun, t * pw);
      break;
    case 'shock': e.shock = Math.max(e.shock, t * pw); e.c = Math.max(e.c, v); break;
    case 'overload':
      e.overload += v;
      if (e.overload >= OVERLOAD_MAX) overloadBlast(w, e);
      break;
    case 'slow': e.slow = Math.max(e.slow, t * pw); break;
    case 'marked': e.markT = Math.max(e.markT, t); e.markBonus = Math.max(e.markBonus, 0.25); e.markFrom = 2; break;
  }
  w.fx.emit('status', e.x, e.y, 0, t, id, 0, e.z, 0, 0, e.idx);
}

function overloadBlast(w: World, e: Enemy): void {
  e.overload = 0;
  w.fx.emit('explode', e.x, e.y, 0, 40, 'overload', 0x9b5cff);
  w.addShake(3);
  w.near(e.x, e.y, 40, (o) => {
    if (!w.targetable(o)) return;
    w.hitEnemy(o, { kind: 'skill', mult: 1.8, dir: Math.atan2(o.y - e.y, o.x - e.x), x: e.x, y: e.y, knock: 120, stagger: 0.4, move: 'overload', style: 10, unblockable: true });
  });
}

/** Statuseffekte eines Gegners pro Schritt */
export function tickStatus(w: World, e: Enemy, dt: number): void {
  if (dt > 0) tickStates(w, e, dt);
  if (!e.alive) return;
  if (e.stun > 0) e.stun -= dt;
  if (e.slow > 0) e.slow -= dt;
  if (e.markT > 0) { e.markT -= dt; if (e.markT <= 0) e.markBonus = 0; }
  if (e.flash > 0) e.flash -= dt;
  if (e.a > 0) e.a -= dt; // Frontschild aus
  if (e.shock > 0) {
    e.shock -= dt;
    e.shockTick += dt;
    if (e.shockTick >= SHOCK_TICK) {
      e.shockTick = 0;
      w.hitEnemy(e, { kind: 'dot', mult: 0.25 * w.player.stats.statusPower, base: 12, dir: 0, x: e.x, y: e.y, unblockable: true, color: 0x3fc8ff });
      // springt auf einen Nachbarn über (schwächer)
      if (e.alive && e.c > 0.2) {
        const o = w.nearest(e.x, e.y, SHOCK_JUMP, (x) => x !== e && x.shock <= 0 && w.targetable(x));
        if (o) {
          o.shock = Math.max(o.shock, e.shock * 0.7);
          o.c = e.c * 0.6;
          w.fx.emit('chain', e.x, e.y, 0, 0, '', 0x3fc8ff, 8, o.x, o.y);
        }
      }
    }
  }
}
