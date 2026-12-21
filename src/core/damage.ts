/**
 * DER eine Schadenseingang (Design 1.4, 2.6): `applyDamage(w, target, hit)`. Ziel per ActorRef (veralteter gen =
 * ignoriert), Hit aus dem vorbelegten Satz der Welt. Reihenfolge der Faktoren: Grundwert x Quelle x Schadensart x
 * Bedingungen x Krit -> Widerstand -> Schichten (LAYER_MUL, Ueberlauf wird zurueckgerechnet und trifft die naechste
 * Schicht). Zaehlt dmgBy[from], merkt lastHitBy. Kein Abzug von Schichtpunkten anderswo.
 * Das Ergebnis ist vorbelegt (w.res) und wird beim naechsten Aufruf ueberschrieben.
 */
import type { World } from './world';
import type { Enemy, Player } from './entities';
import { enemyAt } from './actors';
import { ACTOR_PLAYER, HF, LAYER_MUL, STATUS_IDX, TAGS, type ActorRef, type DamageResult, type Hit } from './types';
import { COMBO_KEEP, CRIT_DMG, COUNTER_MUL, FRONT_BLOCK, SHIELD_GUARD, HURT, LOW_STRUCTURE, STAGGER_DMG_TAKEN, STATUS, STYLE_BIG_MOVE, STYLE_GAIN, STYLE_REPEAT } from '../data/balance';
import { bossPostureHit } from './boss';
import { ABILITIES } from '../data/abilities';
import { addPosture } from './combat/posture';
import { killEnemy } from './combat/kill';
import { mixMelee, mixShot, mixedStyle } from './combat/charge';
import { perfectDodge } from './combat/dodge';
import { trig, T } from './combat/triggers';
import { angDiff } from './math';
import { hitFam } from './mastery';
import { hitState, applyPlayerState } from './status';

const F_MELEE = 0, F_RANGED = 1, F_ABILITY = 2, F_SUMMON = 3, F_REFLECT = 5, F_FINISHER = 6;
const CONC = STATUS_IDX.concussion, CORR = STATUS_IDX.corrosion;

function clearResult(r: DamageResult): void {
  r.dealt = 0; r.shield = 0; r.armor = 0; r.structure = 0; r.posture = 0;
  r.crit = 0; r.killed = 0; r.staggered = 0; r.shieldBroke = 0; r.armorBroke = 0; r.blocked = 0; r.ignored = 0;
}

/** The three pools of any actor */
interface Pools { shield: number; armor: number; structure: number }

/**
 * Raw damage `raw` of type `type` into the layers of `a` (outermost non-empty first). Each layer takes
 * raw x LAYER_MUL[type][layer]; what is left over is converted back to raw (left / mul) and continues.
 * Writes the per-layer amounts and break flags into r. Pure arithmetic, exported for tests.
 */
export function layerDamage(a: Pools, raw: number, type: number, r: DamageResult): void {
  const base = type * 3;
  if (a.shield > 0 && raw > 0) {
    const m = LAYER_MUL[base], eff = raw * m;
    if (eff < a.shield) { a.shield -= eff; r.shield = eff; raw = 0; }
    else { r.shield = a.shield; raw -= a.shield / m; a.shield = 0; r.shieldBroke = 1; }
  }
  if (a.armor > 0 && raw > 0) {
    const m = LAYER_MUL[base + 1], eff = raw * m;
    if (eff < a.armor) { a.armor -= eff; r.armor = eff; raw = 0; }
    else { r.armor = a.armor; raw -= a.armor / m; a.armor = 0; r.armorBroke = 1; }
  }
  if (raw > 0) {
    const eff = raw * LAYER_MUL[base + 2];
    r.structure = Math.min(eff, Math.max(0, a.structure));
    a.structure -= eff;
  }
  r.dealt = r.shield + r.armor + r.structure;
}

export function applyDamage(w: World, target: ActorRef, hit: Hit): DamageResult {
  const r = w.res;
  clearResult(r);
  if (target === ACTOR_PLAYER) return hurtPlayer(w, hit, r);
  const e = enemyAt(w, target);
  if (!e || e.spawnT > 0.25 || e.phaseOut > 0) { r.ignored = 1; return r; }
  return hurtEnemy(w, e, hit, r);
}

/** Source multiplier of the player's stats (FROMS index) */
function fromMul(p: Player, from: number): number {
  const s = p.stats;
  switch (from) {
    case F_MELEE: return s.meleeDmg;
    case F_RANGED: return s.rangedDmg;
    case F_ABILITY: return s.abilityDmg;
    case F_SUMMON: return s.summonDmg;
    case F_REFLECT: return s.counterDmg;
    case F_FINISHER: return s.finisherDmg;
    default: return 1;
  }
}

function hurtEnemy(w: World, e: Enemy, h: Hit, r: DamageResult): DamageResult {
  const p = w.player, s = p.stats, mine = h.team === 1;
  let v = h.amount;
  if (h.flags & HF.TEAR) v = h.amount; // tear damage: share of max structure, no multipliers
  else {
    if (mine) {
      v *= fromMul(p, h.from) * (1 + p.dmgTypeAdd[h.type]);
      if (h.tags) for (let t = 0; t < TAGS.length; t++) if (h.tags & (1 << t)) v *= 1 + p.tagAdd[t];
      v *= w.diff.playerDmg;
    }
    // conditional multipliers
    if (e.staggerT > 0) v *= (1 + STAGGER_DMG_TAKEN) * (mine ? 1 + s.dmgVs_stagger : 1);
    if (mine) {
      if (e.markT > 0 && (e.markFrom === 2 || (e.markFrom === 0 && h.from === F_RANGED) || (e.markFrom === 1 && h.from === F_MELEE))) v *= 1 + e.markBonus + s.dmgVs_marked;
      if (e.elite) v *= 1 + s.eliteDmg;
      if (e.boss) v *= 1 + s.bossDmg;
      for (let k = 0; k < 7; k++) if (e.stN[k] > 0 && p.vsState[k] !== 0) v *= 1 + p.vsState[k];
    }
    if (e.stN[CORR] > 0) v *= 1 + STATUS.corrosion.dmgTaken;
    if (h.flags & HF.COUNTER) v *= mine ? s.counterDmg : COUNTER_MUL;
    // crit: the only roll
    if (!(h.flags & (HF.NO_CRIT | HF.DOT))) {
      const c = (h.flags & HF.CRIT) !== 0 || (mine && w.rng.chance(s.critChance));
      if (c) { r.crit = 1; v *= mine ? s.critDmg : CRIT_DMG; }
    }
  }
  // front shield (shield guard): only from the front, not while stunned, staggered or exposed
  // the shield blocks inside its front arc; a reflected shot into it breaks the guard's posture (stagger)
  if (e.guard && !e.boss && !(h.flags & (HF.TEAR | HF.EXECUTE)) && e.stun <= 0 && e.staggerT <= 0 && e.state !== 'down') {
    const from = Math.atan2(e.y - h.y, e.x - h.x);
    if (Math.abs(angDiff(e.face, from)) >= Math.PI - SHIELD_GUARD.arc) {
      if (h.from === F_REFLECT) h.posture = Math.max(h.posture, e.postureMax);
      else if (!(h.flags & HF.UNBLOCKABLE)) { r.blocked = 1; v *= FRONT_BLOCK; }
    }
  }
  if (e.dmgRed > 0 && !(h.flags & HF.EXECUTE)) v *= 1 - e.dmgRed;
  // layers
  if (h.flags & HF.EXECUTE) { r.shield = e.shield; r.armor = e.armor; r.structure = Math.max(0, e.structure); e.shield = e.armor = 0; e.structure = 0; r.dealt = r.shield + r.armor + r.structure; }
  else if (h.flags & HF.TEAR) { r.structure = Math.min(v, Math.max(0, e.structure)); e.structure -= v; r.dealt = r.structure; }
  else layerDamage(e, v, h.type, r);
  const floor = e.boss ? Math.max(1, e.floor) : e.floor;
  if (floor > 0 && e.structure < floor) e.structure = floor;
  const dealt = r.dealt, crit = r.crit, blocked = r.blocked, shieldBroke = r.shieldBroke, armorBroke = r.armorBroke;
  const rS = r.shield, rA = r.armor, rT = r.structure;
  e.flash = 0.09; e.hitT = w.time; e.lastAtt = h.attacker; e.dmgT = 0;
  if (mine) {
    w.dmgBy[h.from] += dealt;
    if (e.def.role !== 'special') { const f = hitFam(h); if (f >= 0) w.famXp[f] += dealt; }
    if (h.flags & HF.CHARGED) { if (h.from === F_MELEE) w.dmgHeavyCharged += dealt; else w.dmgCharged += dealt; }
    if (h.ability >= 0 && ABILITIES[h.ability]?.from === 'ranged') w.dmgRangedAb += dealt;
  }
  // posture
  let posture = 0, staggered = 0;
  if (!(h.flags & HF.NO_POSTURE) && h.posture > 0 && (e.postureMax > 0 || (e.bossRt && mine))) {
    posture = h.posture * (mine ? s.postureDmg : 1) * (e.stN[CONC] > 0 ? 1 + STATUS.concussion.postureTaken : 1);
    // bosses: weak point meters instead of a body meter
    staggered = e.bossRt ? bossPostureHit(w, e, h, posture) : addPosture(w, e, posture, h);
  }
  const hdir = h.dir, hflags = h.flags;
  // state of the hit (own or the default of its damage type)
  if (e.alive && e.structure > 0) hitState(w, e, h, mine);
  // movement: knockback, flinch, launch, smash
  if (!blocked) {
    if (e.def.mass < 50 && h.knock > 0) { const k = h.knock / Math.max(0.5, e.def.mass); e.vx += Math.cos(h.dir) * k; e.vy += Math.sin(h.dir) * k; }
    if (h.flinch > 0 && (h.flinch * 40 + h.knock * 0.08 >= e.def.poise || (h.flags & HF.COUNTER))) e.flinch = Math.max(e.flinch, h.flinch);
    if ((h.flags & HF.LAUNCH) && h.launch > 0 && !e.def.fly && e.def.mass < 6 && !e.boss) {
      e.vz = Math.max(e.vz, h.launch); e.juggle = 0.6; e.state = 'air';
      if (mine) { p.launches++; p.launched = true; }
      w.fx.emit('launch', e.x, e.y, 0, h.launch);
    }
    if ((h.flags & HF.SMASH) && e.z > 2) { e.vz = -420; e.smashed = true; }
    if (e.z > 4 && !e.def.fly) e.juggle = 0.5;
  }
  // fx: number (at most what was left), layer colours, breaks
  w.fx.emit(crit ? 'crit' : 'hit', e.x, e.y, h.dir, Math.max(dealt > 0 ? 1 : 0, Math.round(dealt)), h.move, 0, e.z + 8, h.flags, h.type, e.idx);
  if (rS > 0) w.fx.emit('hitShield', e.x, e.y, h.dir, rS, '', 0, e.z + 8, 0, 0, e.idx);
  if (rA > 0) w.fx.emit('hitArmor', e.x, e.y, h.dir, rA, '', 0, e.z + 8, 0, 0, e.idx);
  if (rT > 0) w.fx.emit('hitStructure', e.x, e.y, h.dir, rT, '', 0, e.z + 8, 0, 0, e.idx);
  if (shieldBroke) w.fx.emit('shieldBreak', e.x, e.y, h.dir, e.shieldMax, '', 0, e.z + 8, 0, 0, e.idx);
  if (armorBroke) w.fx.emit('armorBreak', e.x, e.y, h.dir, e.armorMax, '', 0, e.z + 8, 0, 0, e.idx);
  if (blocked) w.fx.emit('block', e.x, e.y, h.dir, dealt, '', 0x3fa8ff, 8);
  // combo and style
  if (mine && !(h.flags & (HF.NO_COMBO | HF.DOT))) countHit(w, p, h, dealt);
  const killed = e.structure <= 0 && !e.boss ? 1 : 0;
  if (mine && h.proc === 0 && !(hflags & HF.DOT)) {
    if (h.from === F_MELEE) trig(w, T.meleeHit, e.ref, h, e.x, e.y);
    else if (h.from === F_RANGED) trig(w, T.rangedHit, e.ref, h, e.x, e.y);
    if (crit) trig(w, T.crit, e.ref, h, e.x, e.y);
    trig(w, T.nthHit, e.ref, h, e.x, e.y);
  }
  if (killed && e.alive && e.structure <= 0) killEnemy(w, e, hdir, (hflags & HF.EXECUTE) ? 2 : crit ? 1 : 0, h);
  // nested calls (kill effects, triggers) may have used w.res: write the final result last
  clearResult(r);
  r.dealt = dealt; r.shield = rS; r.armor = rA; r.structure = rT; r.posture = posture; r.crit = crit; r.killed = killed; r.staggered = staggered; r.blocked = blocked;
  r.shieldBroke = shieldBroke; r.armorBroke = armorBroke;
  return r;
}

/** Combo counter, style, mixed-combo bookkeeping and lifesteal of one counted player hit */
function countHit(w: World, p: Player, h: Hit, dealt: number): void {
  p.combo++; p.comboT = COMBO_KEEP; if (p.combo > p.maxCombo) p.maxCombo = p.combo;
  let rep = 0;
  for (let k = 0; k < 4; k++) if (p.lastMoves[k] === h.move) rep++;
  let gain = STYLE_GAIN[h.from] ?? 0;
  if (h.flags & (HF.HEAVY | HF.LAUNCH | HF.SMASH | HF.PARRY)) gain += STYLE_BIG_MOVE;
  gain *= STYLE_REPEAT[Math.min(3, rep)] * mixedStyle(w);
  p.style += gain; p.styleTotal += gain;
  p.lastMoves[p.lastMoveI] = h.move; p.lastMoveI = (p.lastMoveI + 1) & 3;
  if (h.from === F_MELEE) mixMelee(w); else if (h.from === F_RANGED) mixShot(w);
  if (p.stats.lifesteal > 0 && p.structure > 0) p.structure = Math.min(p.structureMax, p.structure + dealt * p.stats.lifesteal);
}

function hurtPlayer(w: World, h: Hit, r: DamageResult): DamageResult {
  const p = w.player, s = p.stats;
  if (p.state === 'dead' || p.state === 'victory' || w.immune) { r.ignored = 1; return r; }
  if (w.real < p.iframes || p.state === 'finisher') {
    if (p.state === 'dash' && p.dashT < s.perfectWindow && (h.flags & HF.TELE)) perfectDodge(w, h.attacker);
    r.ignored = 1;
    return r;
  }
  const before = p.structure / Math.max(1, p.structureMax);
  let v = h.amount * w.diff.enemyDmg * s.dmgTaken * (1 - p.resType[h.type]);
  // corrosion: takes more (design 2.7), as on enemies
  if (p.stN[CORR] > 0) v *= 1 + STATUS.corrosion.dmgTaken;
  layerDamage(p, v, h.type, r);
  if (h.flags & HF.DOT) {
    // state damage over time: no hurt reaction, no i-frames, no shake
    p.dmgT = 0; p.dmgTaken += r.dealt;
    w.lastHitBy = h.attacker; w.lastHitMove = h.move;
    if (p.structure <= 0) { p.structure = 0; p.state = 'dead'; p.st = 0; w.fx.emit('deathPlayer', p.x, p.y); }
    return r;
  }
  if (h.status >= 0 && h.statusChance > 0 && (h.statusChance >= 1 || w.rng.chance(h.statusChance))) applyPlayerState(w, h.status, h.statusT, h.amount);
  const dealt = r.dealt, struct = r.structure, shieldBroke = r.shieldBroke, armorBroke = r.armorBroke;
  p.dmgT = 0;
  p.dmgTaken += dealt; p.hitsTaken++;
  p.style *= HURT.styleKeep;
  w.lastHitBy = h.attacker; w.lastHitMove = h.move;
  const src = enemyAt(w, h.attacker);
  w.lastHitDef = src ? src.def.id : '';
  w.fx.emit('hurt', p.x, p.y, h.dir, Math.round(dealt), h.move, 0, 10);
  if (r.shield > 0) w.fx.emit('hitShield', p.x, p.y, h.dir, r.shield, 'player', 0, 10);
  if (r.armor > 0) w.fx.emit('hitArmor', p.x, p.y, h.dir, r.armor, 'player', 0, 10);
  if (shieldBroke) w.fx.emit('shieldBreak', p.x, p.y, h.dir, p.shieldMax, 'player', 0, 10);
  if (armorBroke) w.fx.emit('armorBreak', p.x, p.y, h.dir, p.armorMax, 'player', 0, 10);
  w.addShake(HURT.shake);
  w.hitstop = Math.max(w.hitstop, HURT.hitstop);
  p.iframes = w.real + HURT.iframes;
  if (p.structure <= 0) {
    p.structure = 0; p.state = 'dead'; p.st = 0;
    w.fx.emit('deathPlayer', p.x, p.y);
  } else {
    if (struct > 0 && p.state !== 'heavy' && p.state !== 'skill' && p.state !== 'slam') {
      p.state = 'hurt'; p.st = 0; p.hitIdx = 0;
      p.vx = Math.cos(h.dir) * HURT.knock; p.vy = Math.sin(h.dir) * HURT.knock;
      if (p.z > 0) p.vz = Math.min(p.vz, 0);
    }
    trig(w, T.hurt, h.attacker, h, p.x, p.y);
    if (shieldBroke) trig(w, T.shieldBreak, h.attacker, h, p.x, p.y);
    if (before >= LOW_STRUCTURE && p.structure / p.structureMax < LOW_STRUCTURE) trig(w, T.lowStructure, h.attacker, h, p.x, p.y);
  }
  clearResult(r);
  r.dealt = dealt; r.structure = struct; r.shieldBroke = shieldBroke; r.armorBroke = armorBroke;
  return r;
}

/** Heal an enemy's structure (repair drones, training dummy); never above max */
export function healEnemy(e: Enemy, v: number): void { e.structure = Math.min(e.structureMax, e.structure + v); }

/** Stil-Ränge: D C B A S SS SSS */
export const RANKS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
export const RANK_AT = [0, 40, 100, 180, 280, 400, 560];
export function rankOf(style: number): number { let r = 0; for (let i = 0; i < RANK_AT.length; i++) if (style >= RANK_AT[i]) r = i; return r; }
