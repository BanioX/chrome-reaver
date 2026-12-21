/**
 * Effect engine at runtime (design 1.3): runs the CompiledEffects of a kit for one trigger.
 * Rules: conditions are flat numbers (see CompiledEffect), icd/count are runtime fields of the effect, damage from
 * an action is a proc hit (Hit.proc = 1) that fires ONLY kill and stagger triggers, and at most EFFECT_CAP actions
 * run per tick (the excess is dropped and counted in world.effDropped). No allocation, no closures.
 * Also here: buffs (fixed slots per actor) and `stat(w, actor, id)`, the one read path of runtime stats
 * (kit stat + buffs, kept in player.stats by refreshStats).
 */
import type { World } from './world';
import {
  ABILITY_FLAGS, ACTIONS, ACTOR_PLAYER, COND_TARGETS, DMG_TYPES, FREE_WHATS, PRIMARY_IDX, STATUS_IDS, TAGS, TRIGGERS,
  isPlayer, type ActorRef, type CompiledEffect, type Hit, type StatId, type Stats,
} from './types';
import { ACTION_EXEC, BUFF_SLOTS, EFFECT_CAP } from '../data/balance';
import { BUFFS, buffIdx } from '../data/buffs';
import { ABILITIES } from '../data/abilities';
import { STAT_DEFS, baseStats, capStat, statDef } from '../data/stats';
import { scaled } from './mods';
import { enemyAt } from './actors';
import { hitFam } from './mastery';
import { gainCharge, CS_ABILITY } from './combat/charge';
import { AK } from './abilities/entities';
import { spawnCast, pullTo } from './abilities/exec';
import { castHas, castHit, castMark } from './abilities/targets';
import { spawnSummon } from './abilities/summons';
import { applyState } from './status';

void ABILITY_FLAGS;
const TI = (t: (typeof TRIGGERS)[number]): number => TRIGGERS.indexOf(t);
const T_KILL = TI('kill'), T_STAGGER = TI('stagger');
const A = (a: (typeof ACTIONS)[number]): number => ACTIONS.indexOf(a);
const A_BEAM = A('beam'), A_BLAST = A('blast'), A_BOLT = A('bolt'), A_SHOTS = A('shots'), A_MINE = A('mine'), A_STATUS = A('status');
const A_MARK = A('mark'), A_HEAL = A('heal'), A_SHIELD = A('shield'), A_CHARGE = A('charge'), A_CDCUT = A('cdCut'), A_PULL = A('pull');
const A_SUMMON = A('summon'), A_BUFF = A('buff'), A_FREE = A('free');
const FREE_DASH = FREE_WHATS.indexOf('dash');
const N_COND = COND_TARGETS.length;
/** PRIMARY_SLOTS index of an ability's source (0 melee, 1 ranged, 2 core) */
const SRC_SLOT = [PRIMARY_IDX.melee, PRIMARY_IDX.ranged, PRIMARY_IDX.core];
const ABILITY_SLOT = Int8Array.from(ABILITIES.map((a) => SRC_SLOT[a.from === 'melee' ? 0 : a.from === 'ranged' ? 1 : 2]));

/** Start of a tick: reset the per-tick execution counter */
export function beginEffectTick(w: World): void { w.effRun = 0; }

/** PRIMARY_SLOTS index of the item that caused a hit (-1 unknown) */
function slotOf(h: Hit): number {
  switch (h.from) {
    case 0: case 5: case 6: return PRIMARY_IDX.melee;
    case 1: case 3: return PRIMARY_IDX.ranged;
    case 2: return h.ability >= 0 ? ABILITY_SLOT[h.ability] : -1;
    default: return -1;
  }
}

function condOk(w: World, e: CompiledEffect, target: ActorRef, hit: Hit | null): boolean {
  if (e.cTags !== 0 && (!hit || (hit.tags & e.cTags) === 0)) return false;
  if (e.cAbility >= 0 && (!hit || hit.ability !== e.cAbility)) return false;
  if (e.cFrom >= 0 && (!hit || hit.from !== e.cFrom)) return false;
  if (e.cFam >= 0 && (hit ? hitFam(hit) : w.player.mw?.fam ?? -1) !== e.cFam) return false;
  if (e.cSlot >= 0 && (!hit || slotOf(hit) !== e.cSlot)) return false;
  if (e.cIcd > 0 && w.time < e.icdUntil) return false;
  const p = w.player;
  if (e.cBelow > 0 && p.structure / Math.max(1, p.structureMax) >= e.cBelow) return false;
  if (e.cChargeFull && p.charge < p.stats.chargeMax) return false;
  if (e.cExo) return false; // no exo-frame in phase 2
  if (e.cAbove > 0 && p.charge / Math.max(1, p.stats.chargeMax) <= e.cAbove) return false;
  if (e.cTarget >= 0) {
    const t = enemyAt(w, target);
    if (!t) return false;
    const c = e.cTarget;
    if (c === 0) { if (t.staggerT <= 0) return false; }
    else if (c === 1) { if (!t.elite) return false; }
    else if (c === 2) { if (!t.boss) return false; }
    else if (c === 3) { if (t.markT <= 0) return false; }
    else if (t.stN[c - N_COND] === 0) return false;
  }
  if (e.cN > 1) { e.count++; if (e.count % e.cN !== 0) return false; }
  if (e.cChance < 1 && !w.rng.chance(e.cChance)) return false;
  if (e.cIcd > 0) e.icdUntil = w.time + e.cIcd;
  return true;
}

/**
 * Fire trigger `trigger` (TRIGGERS index) for the kit of `owner` (phase 2: only the player has a kit).
 * - `target`: the other actor involved (hit/killed enemy, attacker on 'hurt'), ACTOR_NONE if none.
 * - `hit`: the hit that caused it (conditions read tags, ability, from, proc), or null.
 * - `x, y`: where it happened (actions spawn there).
 * Returns the number of actions executed.
 */
export function fireTrigger(w: World, trigger: number, owner: ActorRef, target: ActorRef, hit: Hit | null, x: number, y: number): number {
  if (owner !== ACTOR_PLAYER) return 0;
  const list = w.player.kit.effects[trigger];
  if (!list || list.length === 0) return 0;
  if (hit && hit.proc === 1 && trigger !== T_KILL && trigger !== T_STAGGER) return 0;
  let ran = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!condOk(w, e, target, hit)) continue;
    if (w.effRun >= EFFECT_CAP) { w.effDropped++; continue; }
    w.effRun++; w.effTotal++; ran++;
    runAction(w, e, owner, target, x, y);
  }
  return ran;
}

/** A proc cast of the player placed at (x, y) (stage 1: no repositioning to the caster, no follow-up) */
function procCast(w: World, e: CompiledEffect, kind: number, x: number, y: number, ax: number, ay: number) {
  const c = spawnCast(w, ACTOR_PLAYER, 1, 1, ax, ay);
  if (!c) return null;
  c.kind = kind; c.stage = 1; c.id = e.mod; c.from = 2; c.type = e.k >= 0 && e.k < DMG_TYPES.length ? e.k : 0;
  c.x = c.sx = x; c.y = c.sy = y;
  c.dmg = 0; c.posture = 0; c.radius = 0; c.range = 0; c.count = 0; c.dur = 0; c.speed = 0; c.pull = 0; c.knock = 60; c.spread = 0;
  c.pierce = 0; c.tick = 0; c.statusT = 0; c.statusChance = 0;
  return c;
}

/** Execute one effect action (called by fireTrigger once the condition passed) */
export function runAction(w: World, e: CompiledEffect, owner: ActorRef, target: ActorRef, x: number, y: number): void {
  void owner;
  const p = w.player, a = e.act, aim = p.aim;
  if (a === A_BEAM) {
    const c = procCast(w, e, AK.beam, p.x, p.y, p.x + Math.cos(aim) * e.n1, p.y + Math.sin(aim) * e.n1);
    if (c) { c.dmg = e.n0; c.posture = e.n0 * ACTION_EXEC.postureMul; c.range = e.n1; c.radius = ACTION_EXEC.beamR; c.ang = aim; }
  } else if (a === A_BLAST) {
    const c = procCast(w, e, AK.blast, x, y, x, y);
    if (c) { c.dmg = e.n0; c.posture = e.n0 * ACTION_EXEC.postureMul; c.radius = e.n1; c.delay = e.n2; c.knock = 120; }
  } else if (a === A_BOLT) {
    bolt(w, e, target, x, y);
  } else if (a === A_SHOTS) {
    const c = procCast(w, e, AK.shots, p.x, p.y, p.x + Math.cos(aim) * 100, p.y + Math.sin(aim) * 100);
    if (c) {
      c.dmg = e.n0; c.posture = e.n0 * ACTION_EXEC.postureMul; c.count = Math.max(1, Math.round(e.n1)); c.spread = e.n2; c.ang = aim;
      c.speed = ACTION_EXEC.shotsSpeed; c.range = ACTION_EXEC.shotsSpeed * ACTION_EXEC.shotsLife; c.radius = 3;
    }
  } else if (a === A_MINE) {
    const c = procCast(w, e, AK.trap, x, y, x, y);
    if (c) { c.dmg = e.n0; c.posture = e.n0 * ACTION_EXEC.postureMul; c.radius = e.n1; c.dur = e.n2; c.knock = 120; }
  } else if (a === A_STATUS) {
    const t = enemyAt(w, target);
    if (t && e.k >= 0 && (e.n1 >= 1 || w.rng.chance(e.n1))) applyState(w, t, e.k, e.n0, refDmg(w), ACTOR_PLAYER);
  } else if (a === A_MARK) {
    const t = enemyAt(w, target);
    if (t) {
      t.markT = Math.max(t.markT, e.n0); t.markBonus = Math.max(t.markBonus, e.n1); t.markFrom = e.k >= 0 ? e.k : 2;
      w.fx.emit('mark', t.x, t.y, 0, e.n0, e.mod, 0, t.z, 0, 0, t.idx);
    }
  } else if (a === A_HEAL) {
    if (p.structure > 0) { const v = p.structureMax * e.n0; p.structure = Math.min(p.structureMax, p.structure + v); w.fx.emit('heal', p.x, p.y, 0, v); }
  } else if (a === A_SHIELD) {
    p.shield = Math.min(p.shieldMax, p.shield + p.shieldMax * e.n0);
    w.fx.emit('shield', p.x, p.y, 0, p.shieldMax * e.n0);
  } else if (a === A_CHARGE) {
    gainCharge(w, e.n0, CS_ABILITY);
  } else if (a === A_CDCUT) {
    const ab = p.kit.abilities;
    for (let k = 0; k < 4; k++) { const b = ab[k]; if (b && (e.k < 0 || (b.tags & (1 << e.k)) !== 0)) p.abCd[k] = Math.max(0, p.abCd[k] - e.n0); }
  } else if (a === A_PULL) {
    pullTo(w, 1, x, y, e.n0, Math.min(e.n1, ACTION_EXEC.pullMax));
  } else if (a === A_SUMMON) {
    const g = p.gw, n = Math.max(1, Math.round(e.n1));
    const dmg = (g ? g.dmg : 2) * ACTION_EXEC.summonDmgMul;
    for (let k = 0; k < n; k++) spawnSummon(w, ACTOR_PLAYER, 1, 1, dmg, 1, g ? g.dmgType : 0, ACTION_EXEC.summonTick, ACTION_EXEC.summonRange, e.n0 * p.stats.summonDur, -1, 0, k / n);
  } else if (a === A_BUFF) {
    if (e.k < 0) e.k = buffIdx(e.ref); // resolved once, kept in the compiled effect
    if (e.k >= 0) addBuff(w, ACTOR_PLAYER, e.k, e.n0);
  } else if (a === A_FREE) {
    if (e.k === FREE_DASH) p.dashCharges = Math.min(p.stats.dashCharges, p.dashCharges + 1);
    else p.freeRanged = true;
    w.fx.emit('free', p.x, p.y, 0, e.k, e.mod);
  }
}

/** Reference damage of the player for states applied by actions (melee weapon hit, else gun) */
function refDmg(w: World): number { const k = w.player.kit; return k.melee ? k.melee.dmg : k.gun ? k.gun.dmg * 4 : 10; }

/** Chain bolt: hits the target, then jumps n1 times to the nearest enemy not hit yet */
function bolt(w: World, e: CompiledEffect, target: ActorRef, x: number, y: number): void {
  const c = procCast(w, e, AK.blast, x, y, x, y);
  if (!c) return;
  c.alive = false; // only a hit carrier
  c.dmg = e.n0; c.posture = e.n0 * ACTION_EXEC.postureMul; c.knock = 30; c.nHit = 0;
  let t = enemyAt(w, target) ?? w.nearest(x, y, ACTION_EXEC.boltRange);
  let fx = x, fy = y;
  for (let j = 0; j <= Math.round(e.n1) && t; j++) {
    castMark(c, t.ref);
    w.fx.emit('chain', fx, fy, 0, 0, e.mod, 0x7fd8ff, 8, t.x, t.y);
    fx = t.x; fy = t.y;
    castHit(w, c, t.ref, fx, fy, 1);
    let best = null, bd = ACTION_EXEC.boltRange * ACTION_EXEC.boltRange;
    for (let k = 0; k < w.enemyPool.n; k++) {
      const o = w.enemies[w.enemyPool.act[k]];
      if (!o.alive || !w.targetable(o) || castHas(c, o.ref)) continue;
      const d = (o.x - fx) ** 2 + (o.y - fy) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    t = best;
  }
}

// ------------------------------------------------------------------ buffs and stats

/** Per buff: stat ids, values at tier 1 and whether the stat stacks multiplicatively */
const BUFF_KEYS: StatId[][] = BUFFS.map((b) => Object.keys(b.stats) as StatId[]);
const BUFF_VALS: number[][] = BUFFS.map((b, i) => BUFF_KEYS[i].map((k) => scaled(b.stats[k] ?? 0, 1)));
const BUFF_MUL: boolean[][] = BUFFS.map((_, i) => BUFF_KEYS[i].map((k) => statDef(k).stack === 'mul'));
const TAG_DMG = TAGS.map((t) => `tag_${t}_dmg` as StatId), TAG_CDR = TAGS.map((t) => `tag_${t}_cdr` as StatId);
const DMG_ADD = DMG_TYPES.map((t) => `dmg_${t}` as StatId), RES = DMG_TYPES.map((t) => `res_${t}` as StatId);
const VS = STATUS_IDS.map((t) => `dmgVs_${t}` as StatId);
const NEUTRAL: Stats = baseStats();
void STAT_DEFS;

/** The one read path of runtime stats: kit stat + active buffs (player), base values for actors without a kit */
export function stat(w: World, actor: ActorRef, id: StatId): number {
  return isPlayer(actor) ? w.player.stats[id] : NEUTRAL[id];
}

/** Add (or stack and refresh) buff `idx` (BUFFS index) on an actor for `dur` s. Phase 2: only the player has stats. */
export function addBuff(w: World, actor: ActorRef, idx: number, dur: number): void {
  if (!isPlayer(actor) || idx < 0 || idx >= BUFFS.length) return;
  const p = w.player, def = BUFFS[idx];
  let slot = -1, free = -1, oldest = 0;
  for (let k = 0; k < BUFF_SLOTS; k++) {
    if (p.buffId[k] === idx) { slot = k; break; }
    if (p.buffId[k] < 0 && free < 0) free = k;
    if (p.buffT[k] < p.buffT[oldest]) oldest = k;
  }
  if (slot >= 0) { p.buffT[slot] = Math.max(p.buffT[slot], dur > 0 ? dur : def.dur); if (p.buffN[slot] < def.maxStacks) p.buffN[slot]++; }
  else { slot = free >= 0 ? free : oldest; p.buffId[slot] = idx; p.buffT[slot] = dur > 0 ? dur : def.dur; p.buffN[slot] = 1; }
  refreshStats(w);
  w.fx.emit('buff', p.x, p.y, 0, p.buffN[slot], def.id);
}

/** Buff timers (world time); an expiry recomputes the stats */
export function tickBuffs(w: World, dt: number): void {
  const p = w.player;
  let changed = false;
  for (let k = 0; k < BUFF_SLOTS; k++) {
    if (p.buffId[k] < 0) continue;
    p.buffT[k] -= dt;
    if (p.buffT[k] <= 0) { p.buffId[k] = -1; p.buffN[k] = 0; changed = true; }
  }
  if (changed) refreshStats(w);
}

/** player.stats = kit stats + active buffs (caps applied), then the derived hot-path tables. No allocation. */
export function refreshStats(w: World): void {
  const p = w.player, ks = p.kit.stats, s = p.stats;
  for (let b = 0; b < BUFF_KEYS.length; b++) { const keys = BUFF_KEYS[b]; for (let j = 0; j < keys.length; j++) s[keys[j]] = ks[keys[j]]; }
  for (let k = 0; k < BUFF_SLOTS; k++) {
    const b = p.buffId[k];
    if (b < 0) continue;
    const keys = BUFF_KEYS[b], vals = BUFF_VALS[b], mul = BUFF_MUL[b], n = p.buffN[k];
    for (let j = 0; j < keys.length; j++) s[keys[j]] = mul[j] ? s[keys[j]] * Math.pow(1 + vals[j], n) : s[keys[j]] + vals[j] * n;
  }
  for (let b = 0; b < BUFF_KEYS.length; b++) { const keys = BUFF_KEYS[b]; for (let j = 0; j < keys.length; j++) s[keys[j]] = capStat(statDef(keys[j]), s[keys[j]]); }
  for (let k = 0; k < TAGS.length; k++) { p.tagAdd[k] = s[TAG_DMG[k]] ?? 0; p.tagCdr[k] = s[TAG_CDR[k]] ?? 0; }
  for (let k = 0; k < DMG_TYPES.length; k++) { p.dmgTypeAdd[k] = s[DMG_ADD[k]] ?? 0; p.resType[k] = s[RES[k]] ?? 0; }
  for (let k = 0; k < STATUS_IDS.length; k++) p.vsState[k] = s[VS[k]] ?? 0;
  p.stepK = (p.mw ? p.mw.speed : 1) / Math.max(0.5, s.attackSpeed);
}
