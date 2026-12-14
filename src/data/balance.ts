/**
 * Balance frame (design 1.9 and 2, A section 9): the single source of every tuning number of the combat core,
 * items/loot and rooms. Starting values; tune them with `npm run sim` and keep the targets in docs/BALANCE.md.
 * This file imports TYPES only (src/core/types/ids.ts reads LAYER_TABLE at load time, so a runtime import back
 * would be a cycle).
 */
import type { DmgType, Rarity, SlotId, StatusId } from '../core/types/ids';

/** Enemy classes of the kill-time budget (EnemyDef.ttk) */
export type TtkClass = 'normal' | 'tough' | 'elite' | 'guardian' | 'boss';

// === COMBAT ===

/** Fixed logic step (s) and at most this many steps per frame (the leftover accumulator is dropped) */
export const TICK = 1 / 60;
export const MAX_TICKS_PER_FRAME = 3;

/** power(gs) = POWER_GROWTH^(gs-1): player-side scaling of weapon damage and scaled base stats */
export const POWER_GROWTH = 1.06;
/** enemy HP grows slightly faster than player power (gear has to keep up) */
export const ENEMY_HP_GROWTH = 1.065;
/** Threat levels (phase 4+): HP multiplier per threat level above 1 and item level bonus per level (1.7) */
export const THREAT_HP_STEP = 0.3;
export const THREAT_GS = 5;

export const power = (gs: number): number => Math.pow(POWER_GROWTH, gs - 1);
export const threatMul = (threat: number): number => 1 + THREAT_HP_STEP * Math.max(0, threat - 1);

/** Reference DPS: melee chain DPS of a blade at equal gs (gs 1: hit 10, 5 hits in 1.6 s with step multipliers) */
export const REF_DPS = 24;
/** Normal shot DPS as share of REF_DPS; a charged shot multiplies damage AND posture by CHARGED_MUL */
export const SHOT_DPS_SHARE = 0.6;
export const CHARGED_MUL = 2;

/** Kill-time budget per class (s) and the target ranges the sim checks */
export const TTK: Record<TtkClass, number> = { normal: 2, tough: 4, elite: 20, guardian: 57, boss: 120 };
export const TTK_TARGET: Record<TtkClass, readonly [number, number]> = {
  normal: [1, 3], tough: [3, 5], elite: [15, 25], guardian: [45, 70], boss: [90, 150],
};
/** Total HP budget (all layers) of an enemy: REF_DPS * TTK[class] * ENEMY_HP_GROWTH^(gs-1) * threatMul */
export const enemyHp = (cls: TtkClass, gs: number, threat = 1): number =>
  REF_DPS * TTK[cls] * Math.pow(ENEMY_HP_GROWTH, gs - 1) * threatMul(threat);

/** Player pools at gs 1 with starter gear; armor is restored between rooms */
export const PLAYER_POOLS = { structure: 100, shield: 40, shieldDelay: 4, shieldRegen: 20, armor: 30 } as const;
export const PLAYER_SPEED = 112;
export const PLAYER_DASH = { charges: 2, cd: 1.05, dist: 78, t: 0.16, iframes: 0.22 } as const;
export const PERFECT_WINDOW = 0.16;
/** Android `repair` (structure/s out of danger) and the time without damage that counts as "out of danger" */
export const ANDROID_REPAIR = 2;
export const OUT_OF_DANGER_T = 3;

/** Weapon bases of the slice (2.8). dmg = damage of one hit/shot at gs 1, quality 50 */
export const WEAPON_BASE = {
  blade: { dmg: 10, chainT: 1.6, postureMul: 1, dmgType: 'energy' },
  hammer: { dmg: 16, chainT: 2.6, postureMul: 2, dmgType: 'impact' },
  shredder_fist: { dmg: 14, chainT: 2.2, postureMul: 1.5, dmgType: 'impact' },
  pulse: { dmg: 1.8, rate: 8, pellets: 1, spread: 0.03, bloom: 0.012, bloomMax: 0.12, bloomDecay: 0.25, recoil: 0.4, kick: 0, chargeCost: 2, posture: 1, dmgType: 'energy' },
  scatter: { dmg: 1.9, rate: 1.1, pellets: 7, spread: 0.32, bloom: 0, bloomMax: 0, bloomDecay: 0, recoil: 3, kick: 60, chargeCost: 10, posture: 6, dmgType: 'kinetic' },
} as const;
/** Core of the slice */
export const REACTOR_MK1 = { chargeMax: 100 } as const;

/** Posture (1.9): meter size per class, growth per previous stagger, damage per move */
export const POSTURE_MAX: Record<'normal' | 'tough' | 'elite' | 'boss', number> = { normal: 60, tough: 90, elite: 110, boss: 220 };
export const POSTURE_GROWTH = 0.25;
export const POSTURE_DMG = { chain: 10, heavy: 30, launcher: 18, slam: 35, air: 8, reflect: 25, shot: 1, scatterShot: 6 } as const;
export const PARRY_POSTURE_MUL = 3;
export const HAMMER_POSTURE_MUL = 2;
/** After POSTURE_REGEN_DELAY s without posture damage the meter drops by POSTURE_REGEN of max per second */
export const POSTURE_REGEN_DELAY = 2.5;
export const POSTURE_REGEN = 0.2;

/** Stagger (2.5) */
export const STAGGER_T = 3.5;
export const STAGGER_T_BOSS = 5;
/** extra damage taken while staggered */
export const STAGGER_DMG_TAKEN = 0.25;
export const STAGGER_SLOWMO = { scale: 0.5, t: 0.25 } as const;

/** Tear-off finisher (2.5) */
export const FINISHER_T = 0.62;
export const FINISHER_TEAR_AT = 0.32;
export const FINISHER_SLOWMO = { scale: 0.3, t: 0.55 } as const;
export const FINISHER_RANGE = 40;
/** elite tear: share of max structure dealt as damage (flag tear) */
export const TEAR_DMG = 0.2;
export const ELITE_PARTS_MAX = 3;
/** hold time that turns a melee press into heavy/launcher (2.1) */
export const HOLD_T = 0.24;

/** Charge (2.2): gains before the chargeGain stat */
export const CHARGE_MAX = 100;
export const CHARGE_GAIN = {
  chainFirst: 5, chainExtra: 2, chainSwingMax: 9, heavy: 12, launcher: 8, air: 4, slam: 10, parry: 20,
  reflect: 10, reflectSwingMax: 20, tearoff: 25, abilityPerTarget: 3, abilityCastMax: 12,
} as const;
/** perfect dodge: charge to max (x perfectChargeMul), then this internal cooldown; inside it only a flat gain */
export const PERFECT_CHARGE_ICD = 8;
export const PERFECT_CHARGE_INSIDE_ICD = 20;
/** overflow above chargeMax (shade passive) decays at this rate per s */
export const CHARGE_OVERFLOW_DECAY = 10;
/** frame passive of `shade`: perfect dodge fills charge to this multiple of max */
export const SHADE_PERFECT_CHARGE_MUL = 2;
/** cost and cooldown ranges of abilities (data must stay inside; the content test checks it) */
export const RANGED_ABILITY_COST: readonly [number, number] = [25, 60];
export const RANGED_ABILITY_CD: readonly [number, number] = [3, 8];
export const MELEE_ABILITY_CD: readonly [number, number] = [6, 14];

/** "Mixed" combo state (2.2) */
export const MIXED = { window: 4, melee: 3, shots: 3, abilities: 1, dur: 4, styleMul: 1.5 } as const;

/** Counter (2.4) */
export const REFLECT_SPEED_MUL = 1.3;
export const REFLECT_HITSTOP = 0.04;
export const PROJ_HIT_MEMORY = 8;
export const COUNTER_WINDOW = 0.2;
export const COUNTER_MUL = 2;
export const PERFECT_SLOWMO = { scale: 0.35, t: 0.6 } as const;

/** Ranged (2.3): enemy guns relative to the player's */
export const ENEMY_FIRE_RATE_MUL = 0.35;
export const ENEMY_BURST: readonly [number, number] = [3, 5];
export const ENEMY_LASER_T = 0.5;
/** aim assist cone half-angles (rad) and range (px) */
export const AIM_ASSIST = { cone: 0.35, range: 320, touchCone: 0.6 } as const;

/** Defense layers (2.6): multiplier per damage type against [shield, armor, structure] */
export const LAYER_TABLE: Record<DmgType, readonly [number, number, number]> = {
  energy: [1.5, 0.75, 1], electric: [1.5, 0.75, 1],
  kinetic: [0.75, 1.5, 1], explosive: [0.75, 1.5, 1], impact: [0.75, 1.5, 1],
  thermal: [0.75, 0.75, 1.5], corrosive: [0.75, 0.75, 1.5],
};
/** Stat caps and floors (applied once at the end of buildKit, see STAT_DEFS) */
export const STAT_CAPS = { res: 0.75, critChance: 0.6, cdr: 0.5, dmgTaken: 0.25, chargeCost: 0.25, attackSpeed: 2, fireRate: 2.5, summonInherit: 1 } as const;
export const STAT_SOFT = { speed: { knee: 160, k: 0.5 } } as const;
/** Base crit (the only damage roll) */
export const CRIT_CHANCE = 0.05;
export const CRIT_DMG = 1.5;

/** States (2.7): default state per damage type and tuning of the seven states */
export const TYPE_STATUS: Record<DmgType, StatusId> = {
  energy: 'shock', electric: 'shock', kinetic: 'leak', explosive: 'concussion', impact: 'concussion',
  thermal: 'burn', corrosive: 'corrosion',
};
export const STATUS_CHANCE = 0.15;
export const STATUS = {
  burn: { t: 4, dps: 0.15, maxStacks: 5 },
  shock: { t: 3, tick: 0.5, dmg: 0.25, jump: 46 },
  frost: { t: 4, slowPerStack: 0.15, freezeAt: 5, freezeT: 1.5 },
  corrosion: { t: 5, armorDrain: 0.08, dmgTaken: 0.1 },
  concussion: { t: 4, postureTaken: 0.3 },
  hack: { t: 5, eliteDisable: 1.2 },
  leak: { t: 5, structurePct: 0.02 },
} as const;
/** combination damage relative to the hit that triggered it, thermal shock staggers instantly */
export const COMBO_DMG_MUL = 1.5;

/** Effects engine (1.3): hard cap of effect executions per tick, buff slots per actor, slow-motion slots */
export const EFFECT_CAP = 64;
export const BUFF_SLOTS = 8;
export const SLOWMO_SLOTS = 4;

/** Feel */
export const HITSTOP: readonly [number, number] = [0.03, 0.06];
export const MAX_FLASHES_PER_S = 3;

/** Rank (phase 3): +RANK_BASE per rank on the item's base stats plus RANK_BONUS[slot][floor(rank/10)] */
export const RANK_BASE = 0.02;
export const RANK_BONUS: Partial<Record<SlotId, readonly number[]>> = {};

/** World pools (fixed sizes) */
export const POOL = { enemies: 320, projs: 700, areas: 200, ghosts: 24, pickups: 240, wrecks: 48, dropQ: 64 } as const;
export const GRAVITY = 720;
/** Difficulty multipliers (setting) */
export const DIFFICULTY = {
  easy: { enemyHp: 0.6, enemyDmg: 0.45, playerDmg: 1.25, aggression: 0.7 },
  normal: { enemyHp: 1, enemyDmg: 1, playerDmg: 1, aggression: 1 },
  hard: { enemyHp: 1.35, enemyDmg: 1.4, playerDmg: 0.95, aggression: 1.2 },
} as const;
/** Player hurt: i-frames after a hit, hit-stun, knockback; structure ratio that fires `lowStructure` */
export const HURT = { iframes: 0.45, t: 0.28, knock: 140, hitstop: 0.05, shake: 3, styleKeep: 0.45 } as const;
export const LOW_STRUCTURE = 0.3;
/** Enemy shields regenerate like the player's: after `delay` s without damage, `regen` of max per s */
export const ENEMY_SHIELD = { delay: 4, regen: 0.25 } as const;
/** Front shield (shield guard) lets this share through */
export const FRONT_BLOCK = 0.1;
/** Combo counter keeps this long without a hit; style decay base and per style point */
export const COMBO_KEEP = 2.6;
export const STYLE = { decay: 5, decayK: 0.07, perfect: 35, kill: 8, finisher: 40, hurtKeep: 0.45, parry: 20, reflect: 10 } as const;
/** Style gain per counted hit by source (FROMS order: melee, ranged, ability, summon, status, reflect, finisher, env) and the bonus of heavy/launch/slam/air hits */
export const STYLE_GAIN: readonly number[] = [6, 2, 8, 2, 0, 10, 40, 0];
export const STYLE_BIG_MOVE = 6;
/** Repeating the same move: style factor by how often it is among the last 4 (0, 1, 2, 3+) */
export const STYLE_REPEAT: readonly number[] = [1.15, 1.15, 0.7, 0.35];
/** Legacy primitives without own posture: posture per damage multiplier */
export const LEGACY_POSTURE = 8;
/** Melee: chain grace after a step (s), air combo hits, launcher jump speed, slam fall speed */
export const MELEE_FEEL = { chainGrace: 0.32, airHits: 4, jumpV: 300, slamV: -460, airLift: 40, heavyChargeT: 0.8, heavyMaxT: 1.6, heavyBonus: 0.6 } as const;
/** Counter hit after a perfect dodge is ready this long (s); perfect dodge lock against double triggers (real s) */
export const COUNTER_READY_T = 1.8;
export const PERFECT_LOCK = 0.3;
/** Finisher: i-frames (real s), camera focus (s), hit-stop at the tear (s) */
export const FINISHER_FX = { iframes: 0.7, focus: 0.75, hitstop: 0.16, shake: 6 } as const;
/** An enemy whose every attack was torn off falls back to weak punches */
export const WEAK_PUNCH = { windup: 0.5, range: 14, cd: 1.4, dmg: 3 } as const;
/** Projectile origin: muzzle (ranged stance) or shoulder (melee step, full-body animation), px along aim and height */
export const MUZZLE = { ranged: 12, shoulder: 8, zRanged: 10, zShoulder: 12 } as const;
/** Default projectile of a gun when GunDef.proj is missing values (px/s, s, px) */
export const SHOT_PROJ = { speed: 420, life: 0.9, r: 2 } as const;

// === ITEMS AND LOOT ===

/** quality 0..100 scales ONLY base stats: lerp(Q_MIN, Q_MAX, quality / 100) */
export const Q_MIN = 0.85;
export const Q_MAX = 1.15;
/** skew exponent of the quality roll per rarity (higher = lower average; 100 stays very rare) */
export const QUALITY_SKEW: Record<Rarity, number> = {
  normal: 2.4, reinforced: 2.2, rare: 2, legendary: 1.8, signature: 1.6, set: 1.8, ancient: 1.4,
};
/** Skewed quality roll 0..100 (u in 0..1 from the loot rng). P(100) is about 1 - (100/101)^(1/skew) */
export const qualityRoll = (u: number, rarity: Rarity): number => Math.min(100, Math.floor(101 * Math.pow(u, QUALITY_SKEW[rarity])));
export const qualityMul = (q: number): number => Q_MIN + (Q_MAX - Q_MIN) * (q / 100);

/** properties per rarity (1.2); legendary/ancient add a legend, signature adds fixed abilities */
export const PROP_COUNT: Record<Rarity, number> = { normal: 1, reinforced: 2, rare: 3, legendary: 3, signature: 2, set: 3, ancient: 4 };
export const LEGEND_TIERS: readonly [number, number] = [1, 5];
export const ANCIENT_TIER = 5;
/** abilities a weapon find rolls from its pool */
export const ABILITIES_PER_WEAPON = 2;

/** Drops (4.4) */
export const DROP = {
  normalItemChance: 0.12,
  /** share of normal-enemy item drops that take what it wears */
  preferWorn: 0.75,
  cacheItems: 3,
  bossLegendary: 1,
  bossRare: 2,
  sigChance: 0.25,
  sigPity: 4,
  credits: { normal: 4, tough: 7, elite: 30, guardian: 80, boss: 150 },
  scrap: { normal: 1, tough: 2, elite: 8, guardian: 20, boss: 40 },
} as const;
/** minimum rarities */
export const MIN_RARITY = { tear: 'normal', eliteTear: 'rare', eliteDeath: 'rare', bossTear: 'rare' } as const satisfies Record<string, Rarity>;
/** rarity weights per drop source (signature, set and ancient never come from these tables) */
export const RARITY_WEIGHTS: Record<'enemy' | 'elite' | 'cache' | 'boss', Partial<Record<Rarity, number>>> = {
  enemy: { normal: 70, reinforced: 22, rare: 7, legendary: 1 },
  elite: { rare: 80, legendary: 20 },
  cache: { reinforced: 40, rare: 45, legendary: 15 },
  boss: { rare: 70, legendary: 30 },
};
/** pity: a legendary is guaranteed after this many rare-or-better drops without one */
export const LEGEND_PITY = 12;
/** salvage yields scrap per rarity */
export const SALVAGE_SCRAP: Record<Rarity, number> = { normal: 2, reinforced: 5, rare: 12, legendary: 30, signature: 60, set: 30, ancient: 80 };
/** Stash: cap of unequipped items, save debounce (s) */
export const STASH_CAP = 300;
export const SAVE_DEBOUNCE = 1;
/** Sim target: seconds between reward events [min, max], median at most REWARD_MEDIAN */
export const REWARD_INTERVAL: readonly [number, number] = [20, 40];
export const REWARD_MEDIAN = 30;

// === ROOMS ===

/** Mission graph (4.1): rooms per mission and doors per step */
export const MISSION_ROOMS = 6;
export const DOORS_PER_STEP: readonly [number, number] = [2, 3];
/** Room budget (4.2) and target room time (s) */
export const ROOM_BUDGET = {
  fight: { waves: 3, perWave: [5, 7] as readonly [number, number], nextAtAlive: 2, nextAfter: 12 },
  elite: { elites: 1, waves: 2, perWave: [3, 3] as readonly [number, number], nextAtAlive: 2, nextAfter: 12 },
  /** first room of a new save: short fight */
  first: { waves: 2, perWave: [3, 4] as readonly [number, number], nextAtAlive: 1, nextAfter: 10 },
} as const;
export const ROOM_TIME: readonly [number, number] = [45, 90];
/** drop pod telegraph (s), door entry (stand still s), fade (s), first room load limit (s) */
export const DROP_POD_T = 1.2;
export const DOOR_ENTER_T = 0.6;
export const DOOR_FADE_T = 0.3;
export const FIRST_ROOM_LOAD_MAX = 3;
/** field swap: i-frames on equip (s) */
export const FIELD_SWAP_IFRAMES = 0.3;
/** room hazards */
export const PRESS = { period: 4, telegraph: 1, dmg: 30 } as const;
export const COOLANT_TANK = { r: 48, dmg: 25, frost: 3 } as const;
export const CONVEYOR_SPEED = 40;
/** Boss mahlwerk (5.3) */
export const BOSS_PHASES: readonly number[] = [1, 0.66, 0.33];
export const BOSS_P3_STAGGER = 5;
export const BELT_ANNOUNCE_T = 1;
export const GRINDER_GRACE_T = 1;
export const BELT_TELEGRAPH_SAFE_T = 0.4;
