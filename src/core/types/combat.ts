/**
 * Runtime combat contracts (design 1.4): actor references, the one Hit record, damage results, wrecks.
 * Hit and DamageResult are preallocated (one per world) and reused: never keep a reference past the call.
 */

// --- ActorRef: one int = kind (bits 28-29) | gen (bits 12-27, 16 bit) | idx (bits 0-11, < 4096) ---

/**
 * Small int encoding of "who": the player, an enemy (pool idx + spawn gen), a summon (pool idx + gen) or the
 * environment (idx = env source: press, grinder, tank ...). Anything that remembers an enemy keeps the full ref, so
 * a reused pool slot (new gen) never matches an old ref. ACTOR_NONE = -1.
 */
export type ActorRef = number;
export const ACTOR_KIND_ENV = 0;
export const ACTOR_KIND_PLAYER = 1;
export const ACTOR_KIND_ENEMY = 2;
export const ACTOR_KIND_SUMMON = 3;
export const ACTOR_NONE: ActorRef = -1;
export const ACTOR_PLAYER: ActorRef = ACTOR_KIND_PLAYER << 28;
const IDX_MASK = 0xfff;
const GEN_MASK = 0xffff;

export const enemyRef = (idx: number, gen: number): ActorRef => (ACTOR_KIND_ENEMY << 28) | ((gen & GEN_MASK) << 12) | (idx & IDX_MASK);
export const summonRef = (idx: number, gen: number): ActorRef => (ACTOR_KIND_SUMMON << 28) | ((gen & GEN_MASK) << 12) | (idx & IDX_MASK);
/** env source ids: index into the room's hazard list (or ENV_* constants of the chains) */
export const envRef = (src: number): ActorRef => (ACTOR_KIND_ENV << 28) | (src & IDX_MASK);
export const actorKind = (r: ActorRef): number => (r < 0 ? -1 : (r >>> 28) & 3);
export const actorIdx = (r: ActorRef): number => r & IDX_MASK;
export const actorGen = (r: ActorRef): number => (r >>> 12) & GEN_MASK;
export const isPlayer = (r: ActorRef): boolean => r === ACTOR_PLAYER;
export const isEnemy = (r: ActorRef): boolean => r >= 0 && ((r >>> 28) & 3) === ACTOR_KIND_ENEMY;
export const isSummon = (r: ActorRef): boolean => r >= 0 && ((r >>> 28) & 3) === ACTOR_KIND_SUMMON;
export const isEnv = (r: ActorRef): boolean => r >= 0 && ((r >>> 28) & 3) === ACTOR_KIND_ENV;

// --- Hit ---

/** Hit.flags bits */
export const HF = {
  /** forced crit (skips the roll) */ CRIT: 1,
  /** never crits */ NO_CRIT: 2,
  /** ignores front shields */ UNBLOCKABLE: 4,
  /** elite/boss tear damage (TEAR_DMG of max structure) */ TEAR: 8,
  /** counter hit after a perfect dodge (x COUNTER_MUL) */ COUNTER: 16,
  /** charged shot */ CHARGED: 32,
  /** heavy melee */ HEAVY: 64,
  /** parry (posture x PARRY_POSTURE_MUL, cancels the attack) */ PARRY: 128,
  /** damage over time tick (no hit flash, no combo, no hitstop) */ DOT: 256,
  /** does not count for combo/style */ NO_COMBO: 512,
  /** launches (melee launcher) */ LAUNCH: 1024,
  /** smashes down (slam) */ SMASH: 2048,
  /** chain ender / 5th chain hit */ ENDER: 4096,
  /** no posture damage at all */ NO_POSTURE: 8192,
  /** telegraphed attack (windup, charge, slam, explosion, boss attack): only these can trigger a perfect dodge */ TELE: 16384,
  /** kills outright through every layer (tear-off finisher on a normal enemy, third elite tear) */ EXECUTE: 32768,
} as const;

/**
 * The one damage request (design 1.4). Filled by the caller into the world's preallocated Hit (resetHit first),
 * consumed by applyDamage. Indices refer to ./ids and ./mods tables.
 */
export interface Hit {
  /** who caused it (for lastHitBy, reflection homing, lifesteal, effects) */
  attacker: ActorRef;
  /** 1 = player side (player, summons, hacked enemies), 0 = enemy side */
  team: 0 | 1;
  /** FROMS index */
  from: number;
  /** ability index (ABILITY_IDS in src/data/abilities.ts) or -1 */
  ability: number;
  /** Tag bitmask of the source (ability tags; 0 for plain melee/shots) */
  tags: number;
  /** DMG_TYPES index */
  type: number;
  /** base damage BEFORE attacker stats, conditional multipliers, crit, resistances and layers */
  amount: number;
  /** base posture damage before postureDmg, concussion and charged/parry multipliers */
  posture: number;
  /** HF bits */
  flags: number;
  /** 1 = caused by an effect action: fires only kill and stagger triggers (recursion guard) */
  proc: 0 | 1;
  /** source position and direction (knockback, back test, fx) */
  x: number; y: number; dir: number;
  knock: number;
  /** STATUS_IDS index to apply (-1 none), its duration and chance (before statusPower/statusChance) */
  status: number; statusT: number; statusChance: number;
  /** attack/move id for "destroyed by" and fx ('' if none) */
  move: string;
  /** upward launch speed (px/s, with HF.LAUNCH) and short hit-stun of the target (s, flinch, not the posture stagger) */
  launch: number; flinch: number;
  /** ABILITY_FLAGS bitmask of the ability behind the hit (0 = none; e.g. doubleScrap on kill) */
  abFlags: number;
  /** weapon family behind the hit (MASTERY_FAMILIES index, -1 = none or the ability's own, see hitFam) */
  fam: number;
}
export function newHit(): Hit {
  return { attacker: -1, team: 1, from: 0, ability: -1, tags: 0, type: 0, amount: 0, posture: 0, flags: 0, proc: 0, x: 0, y: 0, dir: 0, knock: 0, status: -1, statusT: 0, statusChance: 0, move: '', launch: 0, flinch: 0, abFlags: 0, fam: -1 };
}
/** Reset a reused Hit to defaults (no allocation) */
export function resetHit(h: Hit): Hit {
  h.attacker = -1; h.team = 1; h.from = 0; h.ability = -1; h.tags = 0; h.type = 0; h.amount = 0; h.posture = 0; h.flags = 0; h.proc = 0;
  h.x = 0; h.y = 0; h.dir = 0; h.knock = 0; h.status = -1; h.statusT = 0; h.statusChance = 0; h.move = ''; h.launch = 0; h.flinch = 0; h.abFlags = 0; h.fam = -1;
  return h;
}

/** Result of applyDamage (preallocated, overwritten by the next call) */
export interface DamageResult {
  /** total pool points removed (shield + armor + structure) */
  dealt: number;
  /** points removed per layer */
  shield: number; armor: number; structure: number;
  /** posture added */
  posture: number;
  /** 1/0 flags */
  crit: number; killed: number; staggered: number; shieldBroke: number; armorBroke: number; blocked: number;
  /** 1 when the hit was ignored (stale ref, dead, immune, i-frames) */
  ignored: number;
}
export function newDamageResult(): DamageResult {
  return { dealt: 0, shield: 0, armor: 0, structure: 0, posture: 0, crit: 0, killed: 0, staggered: 0, shieldBroke: 0, armorBroke: 0, blocked: 0, ignored: 0 };
}

/** Wreck of a killed enemy (pooled core entity, created in killEnemy; reviveWreck exists, unused in phase 2) */
export interface Wreck {
  alive: boolean;
  /** EnemyDef id */
  def: string;
  /** EnemyVariant id */
  variant: number;
  x: number; y: number; face: number;
  /** torn parts (PartDef.bit) */
  partMask: number;
  revived: boolean;
}
