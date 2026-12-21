/** Abilities, traits, modifiers: the build engine (design 1.3). */
import type { DmgType, From, PrimarySlot, StatusId, Tag } from './ids';
import type { ScaledNum } from './items';
import type { Stats } from './stats';

export const ABILITY_KINDS = ['leap', 'whirl', 'thrust', 'beam', 'shots', 'blast', 'field', 'summon', 'trap', 'move'] as const;
export type AbilityKind = (typeof ABILITY_KINDS)[number];

export interface AbilityParams {
  dmg: number; posture: number; radius: number; range: number; count: number; dur: number;
  speed: number; pull: number; knock: number; spread: number; pierce: number; tick: number; statusT: number; statusChance: number;
}
export type NumParam = keyof AbilityParams;
/** Order of the numeric params (CompiledTagMod tables, describe, wiki) */
export const ABILITY_PARAMS: readonly NumParam[] = [
  'dmg', 'posture', 'radius', 'range', 'count', 'dur', 'speed', 'pull', 'knock', 'spread', 'pierce', 'tick', 'statusT', 'statusChance',
];
/** All params zero (start of a compiled ability or an additive tag mod) */
export function zeroParams(): AbilityParams {
  return { dmg: 0, posture: 0, radius: 0, range: 0, count: 0, dur: 0, speed: 0, pull: 0, knock: 0, spread: 0, pierce: 0, tick: 0, statusT: 0, statusChance: 0 };
}
/** All params one (neutral multiplicative tag mod) */
export function oneParams(): AbilityParams {
  return { dmg: 1, posture: 1, radius: 1, range: 1, count: 1, dur: 1, speed: 1, pull: 1, knock: 1, spread: 1, pierce: 1, tick: 1, statusT: 1, statusChance: 1 };
}

/** Ability flags (AbilityDef.flags, TagMod.flags) -> bit by index. Append only. */
export const ABILITY_FLAGS = [
  'iframes',      // caster has i-frames during the lock
  'followAim',    // the effect follows the aim while it lasts (beams, whirls)
  'pullEnd',      // pulls enemies in at the end
  'explodeEnd',   // ends in an explosion (radius = radius, dmg = dmg)
  'split',        // projectiles split on expiry
  'home',         // projectiles home on targets
  'channel',      // held while the button is held (up to dur)
  'burnStart',    // burns the start area (recoil jump)
  'unblockable',  // ignores front shields
  'noCharge',     // never costs charge (signature)
  'doubleScrap',  // kills during the ability drop double scrap (signature passive)
] as const;
export type AbilityFlag = (typeof ABILITY_FLAGS)[number];

export interface AbilityDef {
  id: string; from: 'melee' | 'ranged' | 'core';
  tags: Tag[]; kind: AbilityKind; dmgType: DmgType;
  /** cooldown (s); charge cost (ranged abilities > 0, melee abilities 0) */
  cd: number; cost: number;
  /** charge per target hit (melee abilities), capped per cast by CHARGE_GAIN.abilityCastMax */
  gain?: number;
  /** dmg and posture are MULTIPLIERS of the source weapon's hit damage / posture; the rest are absolute */
  p: Partial<AbilityParams>; status?: StatusId; flags?: AbilityFlag[];
  then?: { kind: AbilityKind; p: Partial<AbilityParams>; delay?: number };
  anim: string;
  /** cast lock of the caster (s) */
  lock: number;
}

export interface TagMod {
  /** at least one target: tag, ability id or source */
  tag?: Tag; ability?: string; from?: 'melee' | 'ranged' | 'core';
  add?: Partial<Record<NumParam, ScaledNum>>; mul?: Partial<Record<NumParam, ScaledNum>>; flags?: AbilityFlag[];
}

export const TRIGGERS = [
  'meleeHit', 'chainEnd', 'heavyHit', 'rangedHit', 'crit', 'kill', 'dash', 'perfect', 'counter',
  'reflect', 'stagger', 'finisher', 'tearoff', 'abilityCast', 'abilityEnd', 'summonExpire', 'hurt',
  'shieldBreak', 'lowStructure', 'roomStart', 'pickup', 'nthHit',
] as const;
export type Trigger = (typeof TRIGGERS)[number];
/** Triggers that may fire from proc hits (recursion guard, 1.3) */
export const PROC_TRIGGERS: readonly Trigger[] = ['kill', 'stagger'];

export type Action =
  | { a: 'beam'; dmg: ScaledNum; range: ScaledNum; type: DmgType }
  | { a: 'blast'; dmg: ScaledNum; r: ScaledNum; type: DmgType; delay?: number }
  | { a: 'bolt'; dmg: ScaledNum; type: DmgType; jumps?: ScaledNum }
  | { a: 'shots'; dmg: ScaledNum; count: ScaledNum; spread: number; type: DmgType }
  | { a: 'mine'; dmg: ScaledNum; r: ScaledNum; type: DmgType; life: number }
  | { a: 'status'; id: StatusId; t: ScaledNum; chance?: ScaledNum }
  | { a: 'mark'; dur: ScaledNum; bonus: ScaledNum; from: 'ranged' | 'melee' | 'all' }
  | { a: 'heal'; pct: ScaledNum } | { a: 'shield'; pct: ScaledNum }
  | { a: 'charge'; n: ScaledNum } | { a: 'cdCut'; s: ScaledNum; tag?: Tag }
  | { a: 'pull'; r: ScaledNum; force: ScaledNum }
  | { a: 'summon'; id: string; dur: ScaledNum; count?: ScaledNum }
  | { a: 'buff'; buff: string; dur: ScaledNum }
  | { a: 'free'; what: 'rangedAbility' | 'dash' };
export type ActionId = Action['a'];
export const ACTIONS: readonly ActionId[] = ['beam', 'blast', 'bolt', 'shots', 'mine', 'status', 'mark', 'heal', 'shield', 'charge', 'cdCut', 'pull', 'summon', 'buff', 'free'];

/**
 * How an action is stored in a CompiledEffect: `n` = the Action field names behind n0..n3 (in order; also the
 * placeholder names of the i18n template `mod.a.<a>`), `k` = the Action field behind CompiledEffect.k (an index,
 * see there), `ref` = the Action field behind CompiledEffect.ref (a string id). Defaults: missing `delay` 0,
 * `jumps` 0, `chance` 1, `count` 1.
 */
export const ACTION_LAYOUT: Readonly<Record<ActionId, { n: readonly string[]; k?: string; ref?: string }>> = {
  beam: { n: ['dmg', 'range'], k: 'type' },
  blast: { n: ['dmg', 'r', 'delay'], k: 'type' },
  bolt: { n: ['dmg', 'jumps'], k: 'type' },
  shots: { n: ['dmg', 'count', 'spread'], k: 'type' },
  mine: { n: ['dmg', 'r', 'life'], k: 'type' },
  status: { n: ['t', 'chance'], k: 'id' },
  mark: { n: ['dur', 'bonus'], k: 'from' },
  heal: { n: ['pct'] },
  shield: { n: ['pct'] },
  charge: { n: ['n'] },
  cdCut: { n: ['s'], k: 'tag' },
  pull: { n: ['r', 'force'] },
  summon: { n: ['dur', 'count'], ref: 'id' },
  buff: { n: ['dur'], ref: 'buff' },
  free: { n: [], k: 'what' },
};
/** CompiledEffect.k of action 'mark' (index into this list) */
export const MARK_FROMS = ['ranged', 'melee', 'all'] as const;
/** CompiledEffect.k of action 'free' */
export const FREE_WHATS = ['rangedAbility', 'dash'] as const;

/** Cond.target values -> CompiledEffect.cTarget index (0..3 fixed, then the seven states in STATUS_IDS order) */
export const COND_TARGETS = ['stagger', 'elite', 'boss', 'marked'] as const;

export interface Cond {
  tag?: Tag; ability?: string; slot?: PrimarySlot; from?: From;
  /** only hits of this weapon family (mastery, src/data/mastery.ts); without a hit: the melee weapon in use */
  fam?: string;
  /** fire on every n-th occurrence of the trigger (nthHit, chainEnd counting ...) */
  n?: number;
  chance?: ScaledNum;
  /** internal cooldown (s) */
  icd?: number;
  /** own structure ratio below this (0..1) */
  below?: number;
  target?: (typeof COND_TARGETS)[number] | StatusId;
  /** above = own charge ratio above this (0..1) */
  self?: { chargeFull?: boolean; exo?: boolean; above?: number };
}
export interface EffectDef { on: Trigger; cond?: Cond; do: Action }

/** ONE shape for unit effect, signature passive, frame passive, set bonus, protocol, calibration node, codex bonus */
export interface ModDef {
  id: string;
  kind: 'unit' | 'sig' | 'frame' | 'set' | 'protocol' | 'calib' | 'codex' | 'mastery';
  /** the primary slot the mod belongs to (signature passives) */
  slot?: PrimarySlot;
  /** for codex and wiki */
  tags: Tag[];
  stats?: Partial<Record<keyof Stats, ScaledNum>>;
  tagMods?: TagMod[]; effects?: EffectDef[]; src?: string[];
}
export interface BuffDef { id: string; stats: Partial<Record<keyof Stats, ScaledNum>>; dur: number; maxStacks: number }
