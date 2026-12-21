/**
 * Kit (design 1.6): everything the world reads about an equipped body. Built once by buildKit (src/core/kit.ts,
 * pure); at runtime nothing is merged, looked up by string in a hot path or allocated.
 */
import type { EquipSlot, FrameId, HandSlot, Species, Rarity } from './ids';
import type { DashDef, ExoDef } from './actors';
import type { GunDef, Item, MeleeMoves } from './items';
import type { AbilityParams } from './mods';
import type { Stats } from './stats';

/** Saved build (Bau): frame + item uid per equip slot (two hands, body) */
export interface BuildDef { name: string; frame: FrameId; equip: Partial<Record<EquipSlot, number>> }

/** Mastery of one weapon family in the save (Teil 3.3): the level follows from xp; fork = chosen branch (none = 'a') */
export interface MasteryState { xp: number; fork?: 'a' | 'b' }

export interface KitCtx {
  frame: FrameId;
  /** items per equip slot; a weapon may sit in either hand (handR, handL) */
  items: Partial<Record<EquipSlot, Item>>;
  /** chosen abilities of an empty hand (the fist; Teil 3.2), default: the first two of its family */
  fist?: Partial<Record<HandSlot, string[]>>;
  mastery: Record<string, MasteryState>;
  calib: Record<string, number>;
  codexBonus: Partial<Stats>;
  protocols: string[];
  rules: string[];
  exo?: boolean;
}

/** One rendered part of the body (src/art/look.ts re-exports BodyLook); `rarity` is the art's trim: 'signature' or 'normal' */
export interface LookPart { model: string; maker: string; rarity: Rarity }
export interface LookWeapon extends LookPart { poseClass: string; mount: 'hand' | 'forearm' | 'shoulder' | 'back' }
export interface BodyLook {
  frame: FrameId; species: Species; paint?: string; pattern?: string;
  parts: Record<'head' | 'torso' | 'arms' | 'legs' | 'back', LookPart | null>;
  /** weapon in the right / left hand (Zielbild R1: any weapon in any hand; null = the arm's own fist) */
  handR: LookWeapon | null;
  handL: LookWeapon | null;
}

/**
 * Ability with its FINAL params (base def + every matching tag mod, at the source unit's power).
 * Inherits all AbilityParams as plain numbers:
 * - dmg, posture: ABSOLUTE base damage / posture of one hit (source weapon hit x ability multiplier x tag mods);
 *   attacker stats (abilityDmg, meleeDmg ..., tag_<Tag>_dmg) are applied later in applyDamage, never here.
 * - radius, range, speed, pull, knock, spread (rad): px / px per s; count, pierce: integers (rounded);
 *   dur, tick, statusT: seconds; statusChance 0..1.
 */
export interface CompiledAbility extends AbilityParams {
  /** AbilityDef id (i18n `ab.<id>`, anim and fx lookup) */
  id: string;
  /** index in ABILITY_IDS (src/data/abilities.ts); carried as Hit.ability */
  idx: number;
  /** button slot 0..3 (ab1..ab4); -1 for the boss/enemy use and the ult */
  slot: number;
  /** source: 0 melee, 1 ranged, 2 core (the kind of the ability, not the hand) */
  src: 0 | 1 | 2;
  /** hand of the source weapon: 0 right, 1 left, -1 none (core, boss use) */
  hand: number;
  /** ABILITY_KINDS index (selects the executor) */
  kind: number;
  /** Tag bitmask (tagMask of AbilityDef.tags) */
  tags: number;
  /** DMG_TYPES index */
  dmgType: number;
  /** STATUS_IDS index or -1 */
  status: number;
  /** ABILITY_FLAGS bitmask (def flags | tag-mod flags) */
  flags: number;
  /** cooldown before cdr (s); the world applies stat cdr + tag_<Tag>_cdr at cast */
  cd: number;
  /** charge cost before chargeCost stat (0 for melee abilities) */
  cost: number;
  /** charge per target hit and the cap per cast (melee abilities; 0 otherwise) */
  gain: number; gainCap: number;
  /** cast lock (s) and animation id */
  lock: number; anim: string;
  /** follow-up stage (leap -> blast ...) or null; its params are final as well */
  then: CompiledThen | null;
  /** source item uid (0 = none, e.g. boss use) */
  item: number;
}
export interface CompiledThen extends AbilityParams { kind: number; delay: number }

/**
 * Compiled effect (one EffectDef of one mod at its tier and rank). Kit.effects[TRIGGERS index] lists them.
 * Condition numbers use "off" values so the check is branch-light: -1 = any (indices), 0 = off (masks, ratios),
 * 1 = always (chance).
 */
export interface CompiledEffect {
  /** source ModDef id (describe, stats) */
  mod: string;
  /** TRIGGERS index */
  on: number;
  // --- condition (flat) ---
  /** Tag bitmask the triggering ability/hit must share (0 = any) */
  cTags: number;
  /** ability idx (ABILITY_IDS) or -1 */
  cAbility: number;
  /** PRIMARY_SLOTS index of the item that caused the trigger, or -1 */
  cSlot: number;
  /** FROMS index or -1 */
  cFrom: number;
  /** MASTERY_FAMILIES index of the weapon behind the hit, or -1 (any) */
  cFam: number;
  /** every n-th occurrence (0 or 1 = every) */
  cN: number;
  /** chance 0..1 (1 = always), resolved at tier/rank */
  cChance: number;
  /** internal cooldown (s), 0 = none */
  cIcd: number;
  /** own structure ratio must be below this (0 = off) */
  cBelow: number;
  /** target condition: 0 stagger, 1 elite, 2 boss, 3 marked, 4 + STATUS_IDS index; -1 = none */
  cTarget: number;
  /** self conditions: charge full (0/1), in exo (0/1), charge ratio above (0 = off) */
  cChargeFull: number; cExo: number; cAbove: number;
  // --- action ---
  /** ACTIONS index */
  act: number;
  /** action numbers resolved at (tier, rank), named by ACTION_LAYOUT[a].n in order; unused = 0 */
  n0: number; n1: number; n2: number; n3: number;
  /** index payload by ACTION_LAYOUT[a].k: DMG_TYPES (damage actions), STATUS_IDS (status), MARK_FROMS (mark),
   *  TAGS or -1 (cdCut), FREE_WHATS (free); -1 when unused */
  k: number;
  /** string payload by ACTION_LAYOUT[a].ref: summon id or BuffDef id; '' when unused */
  ref: string;
  // --- runtime (owned by the world, reset by setKit) ---
  /** occurrence counter for cN */
  count: number;
  /** world time until which the internal cooldown blocks */
  icdUntil: number;
}

/** Compiled tag mod: full tables (add zeros, mul ones), so applying is one loop over ABILITY_PARAMS */
export interface CompiledTagMod {
  mod: string;
  /** matches abilities sharing this tag mask (0 = no tag filter) */
  tags: number;
  /** ability idx or -1 */
  ability: number;
  /** 0 melee, 1 ranged, 2 core, -1 any */
  src: number;
  add: AbilityParams; mul: AbilityParams;
  /** ABILITY_FLAGS bitmask added to matching abilities */
  flags: number;
}

/** Melee weapon as the world uses it */
export interface KitMelee {
  base: string; item: number;
  /** MASTERY_FAMILIES index */
  fam: number;
  moves: MeleeMoves;
  /** hit damage and posture of a plain chain hit at the unit's power (before stats) */
  dmg: number; posture: number;
  /** DMG_TYPES index */
  dmgType: number;
  /** chain duration factor (1 = blade), posture multiplier of the family (hammer 2) */
  speed: number; postureMul: number;
}
/**
 * One hand (Zielbild R1, R2): exactly one of melee and gun is set. An empty hand holds the fist (family `fist`,
 * `fist` = true, melee.item 0). Hand 0 = right hand (button `attack`), hand 1 = left hand (button `fire`).
 */
export interface KitHand { melee: KitMelee | null; gun: KitGun | null; fist: boolean }
/** Ranged weapon as the world uses it (def carries pattern numbers; dmg/posture final at the unit's power) */
export interface KitGun {
  base: string; item: number;
  /** MASTERY_FAMILIES index; last = mastery level 5: the strong round that empties the bar hits harder (LAST_ROUND) */
  fam: number; last: boolean;
  def: GunDef;
  dmg: number; posture: number;
  dmgType: number;
}

export interface Kit {
  frame: FrameId; species: Species;
  dash: DashDef;
  /** final stats, caps applied (STAT_DEFS); runtime reads go through stat(actor, id) = kit stat + buffs */
  stats: Stats;
  /** both hands: [right, left] (never empty: an empty hand is a fist) */
  hands: [KitHand, KitHand];
  /** first melee hand (right before left), or null when both hands hold guns */
  melee: KitMelee | null;
  /** first gun hand (left before right), or null when no hand holds a gun */
  gun: KitGun | null;
  /** up to 4, index = button slot (0,1 abilities of the right hand, 2,3 of the left hand); null = empty button */
  abilities: (CompiledAbility | null)[];
  /** exo of the core (phase 4); null hides the ult button */
  ult: ExoDef | null;
  /** effects per trigger: effects[TRIGGERS index] (empty arrays, never undefined) */
  effects: CompiledEffect[][];
  /** all tag mods (tooltips, kitPower, re-compiling a summoned ability) */
  tagMods: CompiledTagMod[];
  /** active ModDef ids with their tier (unit effects, signature passives, frame passive) */
  mods: { id: string; tier: number }[];
  /** item uid per equip slot (0 / missing = empty) */
  items: Partial<Record<EquipSlot, number>>;
  look: BodyLook;
}
