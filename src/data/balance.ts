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

/** Reference DPS: melee chain DPS of a blade at equal gs (gs 1: hit 10, 5 steps = 6 hits in about 1.6 s with the step
 * multipliers of data/melee.ts; tests/unit/refdps.test.ts measures the real chain against it) */
export const REF_DPS = 24;
/** Normal shot DPS as share of REF_DPS (no charge, weaker than melee: design 2.2) */
export const SHOT_DPS_SHARE = 0.9;
/**
 * Strong rounds (E-048, the charge is a magazine): per gun the charge per round (`cost`, before the chargeCost stat),
 * rounds per second while the magazine lasts (`rate`, replaces the gun's normal rate), damage multiplier (`mul`) and
 * posture multiplier (`posture`) on the gun's normal shot. A full bar (100) lasts about 3 s of held fire with both
 * guns and out-damages the melee chain in that time (pulse 12 rounds at 4/s, x5 = 54 DPS; scatter 4 blasts,
 * x2.3 = 56 DPS at 1.25/s; REF_DPS 24). Strong rounds only leave the gun in ranged stance (gun.ts `rangedStance`).
 */
export const STRONG_ROUND = {
  pulse: { cost: 8, rate: 4, mul: 5.5, posture: 20 },
  scatter: { cost: 25, rate: 1.25, mul: 2.4, posture: 10 },
} as const;
/**
 * Shots from the shoulder during a melee step or a full-body animation (E-048): always normal shots, at `rate` x the
 * normal fire rate, free. Ranged stance starts `stance` s after the last melee step ended (a chain held together with
 * the fire button never reaches it).
 */
export const SHOULDER = { rate: 0.35, stance: 0.15 } as const;
/**
 * Two guns firing together (Teil 2.2, Zielbild R3: they fire independently): while both triggers are held each gun
 * fires at `rate` x its own rate (together 2 x rate of one gun), so holding both is a choice of two effects, not twice
 * the damage. `side`: px each muzzle sits beside the aim line (right hand to the right). Tuned with the five builds
 * of Teil 2.3.
 */
export const DUAL_FIRE = { rate: 0.5, side: 4 } as const;
/**
 * Hand swap (Teil 2.3, Zielbild R3): a chain step from the other hand than the step before runs at `tempo` x its step
 * time (left, right, left is faster than one hand alone). Only inside a running chain (step or its grace).
 */
export const HAND_SWAP = { tempo: 0.8 } as const;
/**
 * Charge by both hands (Teil 2.3, Zielbild R4): normal shots in ranged stance charge a little (`shotPerSec` per second
 * of held fire at the gun's normal rate, i.e. shotPerSec / rate per shot that hits; shots from the shoulder never
 * charge), so a build with two guns charges too. A fully drawn heavy (held MELEE_FEEL.heavyChargeT) released while the
 * bar is GELADEN discharges it (charged heavy): it spends `cost` (x chargeCost), hits with x`mul` damage and x`posture` posture, cue ENTLADEN on the first one;
 * the discharge runs on while the bar holds another `cost`.
 */
export const CHARGE_R4 = { shotPerSec: 6, heavyCost: 50, heavyMul: 2.5, heavyPosture: 1.6 } as const;
/**
 * ENTLADEN cue (fx 'switch'): the first strong round after the bar filled up (GELADEN) or refilled past this share of
 * max after it was empty; once per fill, so tapping fire between melee hits does not repeat it
 */
export const DISCHARGE_ARM = 0.5;

/** Kill-time budget per class (s) and the target ranges the sim checks */
export const TTK: Record<TtkClass, number> = { normal: 2.2, tough: 4, elite: 27, guardian: 57, boss: 185 };
export const TTK_TARGET: Record<TtkClass, readonly [number, number]> = {
  normal: [1, 3], tough: [3, 5], elite: [15, 25], guardian: [45, 70], boss: [90, 150],
};
/** Targets of the slice the simulation checks (A section 9, A section 14; design 9) */
export const ROOM_TIME_TARGET: readonly [number, number] = [45, 90];
/** median seconds between reward events at most */
export const REWARD_GAP_TARGET = 30;
/** first tear and first equip within this much game time (s) */
export const FIRST_TEAR_TARGET = 300;
/** first mission of the average mixed bot (E-038): tear-offs and finds that enter the stash (mean per mission) */
export const TEARS_TARGET: readonly [number, number] = [8, 14];
export const FINDS_TARGET: readonly [number, number] = [12, 22];
/** share of the bot's dodge attempts that land as a perfect dodge, at most (a perfect dodge stays a skill moment) */
export const PERFECT_SHARE_MAX = 0.75;
/** first legendary within this much game time (s) */
export const FIRST_LEGEND_TARGET = 900;
/** melee and ranged both viable: neither profile needs more than this factor of the other's mission time */
export const PROFILE_TIME_RATIO = 1.4;
/** the five builds of Teil 2.3 (Zielbild R1 to R4): the slowest needs at most this factor of the fastest's mission time */
export const BUILD_TIME_RATIO = 1.4;
/**
 * Charge cycle targets (E-048, sim): share of fight time with the bar at 95 % or more for the mixed bot (below), mean
 * cycle from GELADEN to GELADEN in real rooms (s; walking and waves included, a duel cycle is about 8 s), and how much faster (mission time) the mixed bot is than pure melee and pure ranged
 */
export const CYCLE_TARGET = { fullShare: 0.3, cycle: [12, 25] as readonly [number, number], faster: 0.15 } as const;
/** Total HP budget (all layers) of an enemy: REF_DPS * TTK[class] * ENEMY_HP_GROWTH^(gs-1) * threatMul */
export const enemyHp = (cls: TtkClass, gs: number, threat = 1): number =>
  REF_DPS * TTK[cls] * Math.pow(ENEMY_HP_GROWTH, gs - 1) * threatMul(threat);

/** Player pools at gs 1 with starter gear; armor is restored between rooms */
export const PLAYER_POOLS = { structure: 100, shield: 40, shieldDelay: 4, shieldRegen: 20, armor: 30 } as const;
export const PLAYER_SPEED = 112;
export const PLAYER_DASH = { charges: 2, cd: 1.05, dist: 78, t: 0.16, iframes: 0.22 } as const;
/**
 * Düsenflug (E-078): Ausweichen-Knopf HALTEN (>= holdT s, Balken >= minFuel) hebt ab. Solange gehalten und Balken
 * übrig: Null steigt in rise s auf die Schwebehöhe h px (über Kisten, Förderbändern, Pressen und Nahkampf am Boden,
 * Geschosse treffen noch) und fliegt frei mit speed x Laufgeschwindigkeit (Trägheit acc). Der Balken (fuel) sinkt um
 * drain je s, ohne Flug füllt er sich mit regen je s, jeder Abriss füllt ihn ganz. Loslassen oder leer: Null sinkt
 * (fall px/s²) und landet mit Aufschlag (Radius landR, Werte je Düsenart in src/data/jets.ts, flinch = kurzes Taumeln).
 * Der Bauwert jetPower (später aus Beinen und Rücken) streckt die Flugzeit (drain / jetPower) und das Tempo (halber Anteil).
 */
export const JET = { holdT: 0.2, minFuel: 15, rise: 0.18, h: 18, speed: 1.25, acc: 7, fuel: 100, drain: 38, regen: 14, fall: 900, landR: 46, flinch: 0.35 } as const;
export const PERFECT_WINDOW = 0.16;
/**
 * Dash start counts as a perfect dodge when a telegraphed attack lands within `before` s and the player is within
 * `range`; `after` is the grace after the attack has landed (E-040: the old 0.2 s before plus 0.2 s after let nearly
 * every dodge count as perfect).
 */
export const PERFECT_WARN = { before: 0.15, after: 0.03, range: 120 } as const;
/** Android `repair` (structure/s out of danger) and the time without damage that counts as "out of danger" */
export const ANDROID_REPAIR = 2;
export const OUT_OF_DANGER_T = 3;

/** Weapon bases of the slice (2.8). dmg = damage of one hit/shot at gs 1, quality 50 */
export const WEAPON_BASE = {
  blade: { dmg: 10, chainT: 1.6, postureMul: 1, dmgType: 'energy' },
  hammer: { dmg: 16, chainT: 2.6, postureMul: 2, dmgType: 'impact' },
  shredder_fist: { dmg: 14, chainT: 2.2, postureMul: 1.5, dmgType: 'impact' },
  /** Faust der leeren Hand (R2): Treffer x Faktor des Arm-Teils (ohne Arm-Teil: Faust des Rahmens, FIST_FRAME) */
  fist: { dmg: 9.5, chainT: 1.4, postureMul: 1.2, dmgType: 'impact' },
  pulse: { dmg: 2.7, rate: 8, pellets: 1, spread: 0.03, bloom: 0.012, bloomMax: 0.12, bloomDecay: 0.25, recoil: 0.4, kick: 0, posture: 1, dmgType: 'energy' },
  scatter: { dmg: 2.8, rate: 1.1, pellets: 7, spread: 0.32, bloom: 0, bloomMax: 0, bloomDecay: 0, recoil: 3, kick: 60, posture: 6, dmgType: 'kinetic' },
} as const;
/** Faust des Rahmens ohne Arm-Teil (R2): Stufe und Güte, aus denen ihr Faktor kommt (wie ein Start-Gegenstand) */
export const FIST_FRAME = { gs: 1, quality: 50 } as const;
/** Core of the slice */
export const REACTOR_MK1 = { chargeMax: 100 } as const;

/** Posture (1.9): meter size per class, growth per previous stagger, damage per move */
/** normal, tough and elite doubled in stage C1a (design: 60/90/110): a chain lands 6 hits per 1.6 s, and a plain chain must not stagger a normal enemy before it dies; heavies (50) and parries (x12) stagger */
export const POSTURE_MAX: Record<'normal' | 'tough' | 'elite' | 'boss', number> = { normal: 120, tough: 180, elite: 220, boss: 220 };
export const POSTURE_GROWTH = 0.25;
export const POSTURE_DMG = { chain: 10, heavy: 50, launcher: 18, slam: 35, air: 8, reflect: 25, shot: 1, scatterShot: 6 } as const;
export const PARRY_POSTURE_MUL = 12;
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
/** half-angle (rad) of the finisher lookup when aim assist is off: the finisher never depends on the assist slider */
export const FINISHER_CONE = 0.6;
/** elite tear: share of max structure dealt as damage (flag tear) */
export const TEAR_DMG = 0.2;
export const ELITE_PARTS_MAX = 3;
/** hold time that turns a melee press into heavy/launcher (2.1) */
export const HOLD_T = 0.24;

/** Charge (2.2): gains before the chargeGain stat */
export const CHARGE_MAX = 100;
export const CHARGE_GAIN = {
  chainFirst: 7, chainExtra: 4, chainSwingMax: 16, heavy: 14, launcher: 8, air: 4, slam: 10, parry: 20,
  reflect: 10, reflectSwingMax: 20, tearoff: 25, abilityPerTarget: 3, abilityCastMax: 12,
} as const;
/**
 * perfect dodge: charge up to PERFECT_CHARGE_FILL x max (x perfectChargeMul), then this internal cooldown; inside it
 * only a flat gain. Tuned with the average-skill bot (C2b): a fill to the full max made perfect dodges 70 to 80 % of
 * all charge, so melee stopped being the source (design 2.2 target: under 35 %).
 */
export const PERFECT_CHARGE_FILL = 0.35;
export const PERFECT_CHARGE_ICD = 20;
export const PERFECT_CHARGE_INSIDE_ICD = 5;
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

// ---------------------------------------------------------------- enemies of the slice (design 5.1, 5.2)
/** shortest windup of ANY enemy attack (readable telegraph before damage), s; affixes never go below it */
export const TELEGRAPH_MIN = 0.4;
/** attack tokens: at most this many enemies attack the player at once, the others circle or hold */
export const ATTACK_TOKENS = 3;
/** a fresh enemy does not attack for this long (plus a random 0..SPAWN_GRACE_JITTER), s */
export const SPAWN_GRACE = 1.1;
export const SPAWN_GRACE_JITTER = 0.6;
/** pause after an attack before the next (s), recover state */
export const ENEMY_RECOVER = 0.45;
/** ranged units keep this distance band (px) and strafe sideways at `strafe` x speed */
export const RANGED_KEEP = { min: 95, max: 160, strafe: 0.55 } as const;
/** melee units without a token circle the player at radius r (px) */
export const CIRCLE = { r: 58, speed: 0.5 } as const;
/**
 * Enemy attacks per worn weapon family (design 5.1). dmg is per hit against the player's layers; gun timings derive
 * from the player's rate x ENEMY_FIRE_RATE_MUL in src/data/enemies.ts. Melee windups are parryable in their last
 * COUNTER_WINDOW s.
 */
export const ENEMY_ATK = {
  /** quick double slash */
  blade: { windup: 0.5, range: 18, arc: 1.1, dmg: 7, n: 2, gap: 0.2, cd: 1.5 },
  /** two blades (Teil 2.3): a four-hit flurry, each blade twice, wider and a little slower to come again */
  blade2: { windup: 0.55, range: 18, arc: 1.4, dmg: 6, n: 4, gap: 0.15, cd: 1.9 },
  /** slow overhead smash with a big area (circle of radius r in front) */
  hammer: { windup: 0.95, range: 16, r: 30, dmg: 17, cd: 2.4 },
  /** three-shot burst after a laser line */
  pulse: { windup: 0.55, range: 180, dmg: 5, n: 3, speed: 230 },
  /** cone blast */
  scatter: { windup: 0.65, range: 110, dmg: 3, n: 6, arc: 0.34, speed: 210 },
} as const;
/** ram drone: telegraphed line charge; hitting a wall stuns it (an opening) */
export const RAM = { windup: 0.8, range: 170, speed: 300, dmg: 14, cd: 2.6, stun: 1.8, minDist: 50 } as const;
/** kamikaze: arms its fuse at `arm` px, explodes after `fuse` s; beeps faster while running and on the fuse */
export const KAMIKAZE = { arm: 30, fuse: 0.85, r: 42, dmg: 24, enemyDmg: 60, beepRun: 0.7, beepSlow: 0.32, beepFast: 0.06, earlyMul: 1 } as const;
/** repair drone: heals one hurt ally through a beam (fraction of max structure per s), keeps away from the player */
export const REPAIR = { beam: 120, heal: 0.1, keep: 150, tick: 0.25, below: 0.98 } as const;
/** shield guard: front shield half-arc (rad), slow turning (rad/s); a reflected shot into the shield staggers it */
export const SHIELD_GUARD = { arc: 1.05, turn: 1.5 } as const;
/** elites (5.2): name word lists (counts in world_de/en: elite.a.N, elite.b.N); their size: src/data/figures.ts (E-083) */
export const ELITE = { nameA: 12, nameB: 12 } as const;
/** Elite-Eigenschaften as AffixDef numbers (hooks in src/core/affixes.ts) */
export const AFFIX = {
  /** regenerating shield pool: share of the elite HP budget, regen delay (s), regen per s (share of max) */
  shielded: { pool: 0.35, delay: 1.5, regen: 0.4 },
  /** telegraphed blast on death with a visible radius */
  exploding: { r: 48, t: 1.0, dmg: 20 },
  /** faster windups (never below TELEGRAPH_MIN) and movement */
  accelerated: { windup: 0.7, speed: 1.35, cd: 0.75 },
} as const;
/** aim assist cone half-angles (rad) and range (px) */
/** small = the largest pull (rad, about 10 degrees) of a shot without a pointer when the auto target is off (Teil 2.4) */
export const AIM_ASSIST = { cone: 0.35, range: 320, touchCone: 0.6, small: 0.175 } as const;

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
export const TYPE_STATUS: Record<DmgType, StatusId | null> = {
  energy: null, electric: 'shock', kinetic: 'leak', explosive: 'concussion', impact: 'concussion',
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
  /** bossPct: leak on a boss (a share of its huge structure would melt it: C2b sim, leak was 60 % of a boss kill) */
  leak: { t: 5, structurePct: 0.02, bossPct: 0.002 },
} as const;
/** combination damage relative to the hit that triggered it, thermal shock staggers instantly */
export const COMBO_DMG_MUL = 1.5;
/**
 * Combination effects (2.7, src/data/combos.ts): shatter = extra posture (share of max) and damage x; short circuit
 * = armor to 0 and an electric arc to neighbours (radius); deflagration = thermal blast radius; creeping current =
 * shock jumps to `jumps` neighbours; system crash = disable time (elites/bosses x eliteMul) plus posture share.
 */
export const COMBO_FX = {
  shatterPosture: 0.5, shatterMul: 2, shortRadius: 50, deflagRadius: 56, creepJumps: 2, crashT: 3, crashElite: 0.5, crashPosture: 0.3,
} as const;
/** States on top of STATUS: hack strike of a hacked normal enemy (period s, damage x its own hit), shock flinch (s) */
export const HACK_STRIKE = { every: 0.6, range: 90, dmgMul: 1 } as const;
export const SHOCK_FLINCH = 0.18;
/** Damage-over-time base when the hit that applied the state carried no amount */
export const STATE_DOT_MIN = 4;
/** Player-side states: frost slows movement by this per stack, corrosion drains armor share per s */
export const PLAYER_STATE = { frostSlow: 0.1, maxFrostSlow: 0.5 } as const;

/** Ability executors (1.4) */
export const ABILITY_EXEC = {
  /** pools: running casts (all kinds, incl. fields and traps), summons */
  casts: 96, summons: 16,
  /** leap: contact radius on landing of the main stage; thrust and move: hit width (px) */
  leapHitR: 30, thrustR: 18,
  /** beam width when radius is 0 */
  beamR: 8,
  /** trap: arm time (s), trigger radius share of the blast radius, placement distance in front (px) */
  trapArm: 0.4, trapTrigger: 0.6, trapPlace: 26,
  /** whirl flag explodeEnd: blast radius x and damage x of one tick */
  explodeR: 1.3, explodeDmg: 3,
  /** shrapnel of a trap with count > 0: speed (px/s), life (s), damage x */
  shrapnelSpeed: 320, shrapnelLife: 0.35, shrapnelMul: 0.4,
  /** summon (sentry): orbit distance, shot speed, projectile radius */
  summonOrbit: 22, summonShot: 420,
  /** enemy casts: telegraph time before an enemy ability fires (s) */
  enemyWindup: 0.5,
  /** hit stun of ability hits (s) */
  flinch: 0.15,
} as const;
/** Effect actions (1.3) without own numbers: bolt jump range, sentry summoned by an action (x gun damage), mark */
export const ACTION_EXEC = { postureMul: 0.5, boltRange: 90, summonTick: 0.3, summonRange: 200, summonDmgMul: 1.2, shotsSpeed: 440, shotsLife: 0.55, beamR: 8, pullMax: 60 } as const;
/** Nested hit records (effects inside effects); deeper nesting is dropped */
export const HIT_DEPTH = 8;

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
export const POOL = { enemies: 320, projs: 700, areas: 200, ghosts: 24, pickups: 240, wrecks: 48, dropQ: 64, items: 48 } as const;
/** Items lying in the field (design 4.3): pick-up radius (walk over) and pick-up delay after the drop, seconds */
export const FIELD_ITEM = { reach: 14, delay: 0.6 } as const;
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
/**
 * Finisher: i-frames (real s), camera focus (s), hit-stop at the tear (s). `closeUp`: real s from the start of the
 * full moment until the close-up lets go (E-047): the tear at 0.70 s, the part held and in flight 0.91 s (render
 * TEAR_FX.full: hold 0.16, flight 0.75 with a hang at the top of the arc), landed at 1.61 s, then a beat; the i-frames
 * of the full moment end with it.
 */
export const FINISHER_FX = { iframes: 1.85, closeUp: 1.85, focus: 0.75, hitstop: 0.16, shake: 6 } as const;
/**
 * Short tear-off (E-037, D1b): normal enemies get a snap instead of the full moment: player state `t` s, the tear
 * at `tearAt`, a freeze of `hitstop` s (60 to 80 ms), a small shake, no slow motion and no camera move. Elites and
 * bosses keep the full moment (FINISHER_T, FINISHER_SLOWMO, FINISHER_FX).
 */
export const FINISHER_SHORT = { t: 0.3, tearAt: 0.05, hitstop: 0.07, shake: 3, iframes: 0.4 } as const;
/**
 * Tear-off choice (Teil 2.4): a finisher on an enemy with at least two worn parts left first shows up to `max` parts;
 * without a choice after `t` real seconds the first one tears. The world runs at `slow` meanwhile (enemies stand
 * anyway during a finisher). Bosses keep their weak point.
 */
export const TEAR_PICK = { max: 3, t: 2, slow: 0.15 } as const;
/**
 * the torn part flies this far from the enemy (px, in the direction tearFlight picks, stopped by walls) and lands as
 * the pickup after `delay` s of world time (the world stands still in the hit-stop of the tear and runs at full speed
 * after it), so the pillar rises when the part lands (render: tearfx.ts, full flight 0.75 s after a 0.16 s hold)
 */
/** two weapons (Teil 2.3): the second weapon of a torn weapon arm lands on the same line at this share of the distance */
export const TEAR_OFFHAND = 0.55;
export const TEAR_LAND = { dist: 40, delay: { short: 0.4, full: 0.75 } } as const;
/**
 * Flight of the torn part (E-047, finisher.ts tearFlight): the view looks from the south and the HUD covers the top,
 * so a blow that points north (sin of the direction under `north`) is bent to the side (straight north: |cos| under
 * `side`, the side with more room) with a pull of `pull` rad towards the camera; a landing point with less than
 * `minFree` px of free flight switches sides, then south; a flight passing within the player's radius plus `player` px
 * is skipped. A blow mostly towards the camera (sin over `south`) goes to the side too, `southPull` rad below the
 * horizontal. `gap`: px between the two radii the player keeps to the target at the start of a finisher (rule 4: the drawn figures are wider than the radii),
 * plus up to `vert` px when the two stand one above the other on screen.
 */
export const TEAR_FLIGHT = { north: -0.2, side: 0.26, pull: 0.35, south: 0.8, southPull: 0.6, minFree: 24, player: 8, gap: 10, vert: 14 } as const;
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
  normalItemChance: 0.01,
  /** share of normal-enemy item drops that take what it wears */
  preferWorn: 0.75,
  cacheItems: 3,
  bossLegendary: 1,
  bossRare: 0,
  sigChance: 0.25,
  sigPity: 4,
  credits: { normal: 4, tough: 7, elite: 30, guardian: 80, boss: 150 },
  scrap: { normal: 1, tough: 2, elite: 8, guardian: 20, boss: 40 },
} as const;
/** minimum rarities */
export const MIN_RARITY = { tear: 'normal', eliteTear: 'rare', eliteDeath: 'rare', bossTear: 'rare' } as const satisfies Record<string, Rarity>;
/** rarity weights per drop source (signature, set and ancient never come from these tables) */
export const RARITY_WEIGHTS: Record<'enemy' | 'tear' | 'elite' | 'cache' | 'boss', Partial<Record<Rarity, number>>> = {
  enemy: { normal: 70, reinforced: 22, rare: 7, legendary: 1 },
  tear: { normal: 55, reinforced: 30, rare: 12, legendary: 3 },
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
/** legend potency 1..5: weights by tier (index = tier - 1) */
export const LEGEND_TIER_WEIGHTS: readonly number[] = [34, 28, 20, 12, 6];
/** item chance of a kill without finisher, by kill-time class */
export const ITEM_CHANCE: Record<TtkClass, number> = { normal: DROP.normalItemChance, tough: 0.03, elite: 1, guardian: 1, boss: 1 };
/** credit and scrap drops grow with the zone level: x CURRENCY_GROWTH^(gs-1), jitter +-CURRENCY_JITTER */
export const CURRENCY_GROWTH = 1.04;
export const CURRENCY_JITTER = 0.25;
/** cache room: credits besides the items */
export const CACHE_CREDITS = 25;
/** signature tear without the signature: scrap and legend shards instead */
export const SIG_MISS = { scrap: 30, shards: 5 } as const;
/** salvage of a legendary or better also gives legend shards */
export const SALVAGE_SHARDS: Partial<Record<Rarity, number>> = { legendary: 2, signature: 5, ancient: 8 };
/** zones (src/data/zones.ts): item level base and the weights of what enemies wear (base id -> weight) */
export const ZONE_GS_BASE = { scrapyard: 1 } as const;
/**
 * Kinds that also come with the same melee weapon in both hands (Teil 2.3, Zielbild R1 for enemies: an outfit of an
 * existing kind, no new kind): maker and weapon of the pair, wear weight against the one-handed variants (ZONE_WEAR).
 */
export const DUAL_WEAR: Readonly<Record<string, readonly { maker: string; base: 'blade'; weight: number }[]>> = {
  slasher: [{ maker: 'ferrox', base: 'blade', weight: 4 }],
};
export const ZONE_WEAR: Record<keyof typeof ZONE_GS_BASE, Record<string, number>> = {
  scrapyard: {
    blade: 10, hammer: 6, pulse: 10, scatter: 6, reactor_mk1: 3,
    ferrox_head: 3, ferrox_torso: 3, ferrox_arms: 3, ferrox_legs: 3, ferrox_back: 3,
    nivex_head: 3, nivex_torso: 3, nivex_arms: 3, nivex_legs: 3, nivex_back: 3,
  },
};
/** saves: builds per save, starter build item level */
export const BUILD_COUNT = 5;
export const STARTER_GS = 1;
export const STARTER_QUALITY = 50;
export const SAVE_DEBOUNCE = 1;
/** Sim target: seconds between reward events [min, max], median at most REWARD_MEDIAN */
export const REWARD_INTERVAL: readonly [number, number] = [20, 40];
export const REWARD_MEDIAN = 30;

// --- item bases (B1): stats of a base at gs 1, quality 50 (x qualityMul, scaled with power(gs) where STAT_DEFS says so) ---

/** Weapon base stats besides the hit damage (WEAPON_BASE): small identity bonuses */
export const WEAPON_STATS = {
  blade: { critChance: 0.03, attackSpeed: 0.05 },
  hammer: { postureDmg: 0.1, structure: 10 },
  shredder_fist: { postureDmg: 0.08, armor: 10, scrapFind: 0.25 },
  pulse: { rangedDmg: 0.03 },
  scatter: { postureDmg: 0.05, armor: 5 },
} as const;
/** Projectiles of the guns (GunDef.proj) */
export const GUN_PROJ = {
  pulse: { speed: 430, life: 0.85, r: 2, pierce: 0, kind: 'bolt' },
  scatter: { speed: 380, life: 0.42, r: 2, pierce: 0, kind: 'pellet' },
} as const;
/** Ability reference hit of ranged weapons (melee abilities use the melee weapon hit); AbilityDef.p.dmg multiplies it */
export const RANGED_ABILITY_REF = 10;
/** Core reactor_mk1 stats (chargeMax stays the stat base CHARGE_MAX) */
export const CORE_STATS = { reactor_mk1: { chargeGain: 0.05, shield: 5 } } as const;
/** Body parts per maker and slot: ferrox = heavy armor and structure, nivex = shield and speed */
export const PART_STATS = {
  ferrox: {
    head: { structure: 10, armor: 10, critChance: 0.02 },
    torso: { structure: 30, armor: 25, res_kinetic: 0.06 },
    arms: { armor: 10, postureDmg: 0.1, meleeDmg: 0.04 },
    legs: { structure: 15, armor: 10, speed: 2 },
    back: { armor: 12, structure: 10, dashCd: -0.05 },
  },
  nivex: {
    head: { shield: 10, critChance: 0.04, aimAssist: 0.08 },
    torso: { shield: 25, structure: 15, shieldRegen: 4, res_energy: 0.06 },
    arms: { shield: 6, attackSpeed: 0.06, rangedDmg: 0.04 },
    legs: { shield: 6, speed: 10, dashDist: 8 },
    back: { shield: 15, shieldRegen: 3, dashCd: -0.12 },
  },
} as const;
/** Property ranges at gs 1 (PropDef.range = lerp by roll; x power(gs) when the property scales) */
export const PROP_RANGES = {
  structure: [8, 16], shield: [6, 12], armor: [5, 10], shieldRegen: [2, 5],
  meleeDmg: [0.04, 0.09], rangedDmg: [0.04, 0.09], abilityDmg: [0.05, 0.1],
  critChance: [0.02, 0.05], critDmg: [0.1, 0.25], attackSpeed: [0.03, 0.07], postureDmg: [0.05, 0.12],
  speed: [4, 9], cdr: [0.03, 0.06], chargeGain: [0.05, 0.12], res_kinetic: [0.04, 0.08], res_energy: [0.04, 0.08],
} as const satisfies Record<string, readonly [number, number]>;

/** Frames (A section 5): base stats per species and frame, dash per frame, passive numbers */
export const FRAME_STATS = {
  shade: { repair: ANDROID_REPAIR, speed: 6 },
  breaker: { structure: 30, lifesteal: 0.03, speed: -8 },
  visor: { repair: ANDROID_REPAIR, critChance: 0.03 },
  ember: { structure: 15, lifesteal: 0.03 },
  weaver: { repair: ANDROID_REPAIR, summonCount: 1 },
  bastion: { structure: 25, armor: 20, lifesteal: 0.02, speed: -10 },
} as const;
export const FRAME_DASH = {
  shade: { kind: 'phase', dist: PLAYER_DASH.dist, t: PLAYER_DASH.t, iframes: PLAYER_DASH.iframes },
  breaker: { kind: 'ram', dist: 70, t: 0.2, iframes: 0.2, hit: { dmg: 12, posture: 25, type: 'impact', knock: 120 } },
  visor: { kind: 'backjump', dist: 90, t: 0.22, iframes: 0.24 },
  ember: { kind: 'trail', dist: 80, t: 0.18, iframes: 0.2, trail: { status: 'burn', dur: 2.5 } },
  weaver: { kind: 'grapple', dist: 120, t: 0.24, iframes: 0.18, pull: 140 },
  bastion: { kind: 'bash', dist: 56, t: 0.18, iframes: 0.26, hit: { dmg: 8, posture: 30, type: 'impact', knock: 160 } },
} as const;
/** Frame passives (ModDef stats): shade x2 perfect-dodge charge, breaker +30 % posture, visor +40 % vs staggered,
 *  ember burn stacks x2, weaver summons inherit 30 %, bastion counter window doubled */
export const FRAME_PASSIVE = {
  shade: SHADE_PERFECT_CHARGE_MUL - 1, breaker: 0.3, visor: 0.4, ember: 1, weaver: 0.3, bastion: COUNTER_WINDOW,
} as const;

/** kitPower (src/core/power.ts): time share of melee vs shots when both weapons are equipped, seconds of shield
 *  regeneration and repair counted into effective HP, weight of dps vs ehp in the score, reference enemy */
export const POWER_MIX = { melee: 0.5, ranged: 0.5 } as const;
export const POWER_EHP_REGEN_T = 6;
export const POWER_SCORE_DPS_EXP = 0.6;
export const POWER_REF_LAYERS = { shield: 0.3, armor: 0.3, structure: 0.4 } as const;

// === ROOMS ===

/** Mission graph (4.1): rooms per mission and doors per step */
export const MISSION_ROOMS = 6;
export const DOORS_PER_STEP: readonly [number, number] = [2, 3];
/** Room budget (4.2) and target room time (s) */
export const ROOM_BUDGET = {
  fight: { waves: 4, perWave: [10, 12] as readonly [number, number], nextAtAlive: 1, nextAfter: 15 },
  elite: { elites: 1, waves: 3, perWave: [5, 6] as readonly [number, number], nextAtAlive: 1, nextAfter: 14 },
  /** first room of a new save: short fight */
  first: { waves: 2, perWave: [3, 4] as readonly [number, number], nextAtAlive: 1, nextAfter: 10 },
  /**
   * room 3 of the fixed first mission (E-041): lighter, so a player who only attacks and shoots gets through; at most
   * `aliveCap` enemies alive at once (E-049): the rest of a wave waits for room
   */
  light: { waves: 2, perWave: [6, 7] as readonly [number, number], nextAtAlive: 1, nextAfter: 14, aliveCap: 3 },
  /**
   * room 2 of the fixed first mission (E-049): the elite first, its adds only after its first tear or `addsAfter` s
   * after it landed; at most `aliveCap` enemies (the elite included) alive at once; every torn part of the elite drops
   * a repair pickup of `repair` structure
   */
  firstElite: { elites: 1, waves: 2, perWave: [4, 5] as readonly [number, number], nextAtAlive: 1, nextAfter: 14, aliveCap: 3, addsAfter: 20, repair: 25 },
  /**
   * the rooms before the boss of the first mission (E-049, script 'first_late'): one wave less and smaller waves than
   * the normal fight and elite budgets, at most `aliveCap` enemies alive at once, a repair pickup with every torn elite part
   */
  late: { waves: 3, perWave: [7, 8] as readonly [number, number], nextAtAlive: 1, nextAfter: 15, aliveCap: 3 },
  lateElite: { elites: 1, waves: 2, perWave: [4, 5] as readonly [number, number], nextAtAlive: 1, nextAfter: 14, aliveCap: 3, repair: 25 },
} as const;
/**
 * The elite of room 2 of the first mission (E-041, E-049): attack cooldown x cd (back to 1 in E-049, it was 0.8) and
 * its posture x posture, so a normal chain plus one heavy hit breaks it (the first tear comes from play, not from patience)
 */
export const FIRST_ELITE_TUNE = { cd: 1, posture: 0.55 } as const;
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
/**
 * Mahlwerk body: pools as shares of enemyHp('boss') (TTK.boss), radius, turn rate (rad/s: slow enough to flank for
 * the hopper), walk speed and preferred distance, pause between attacks per phase, phase change time, death time.
 * Weak points (angle around the facing, rad: negative = left side; radius px; meter max; meter growth per stagger):
 * hits whose impact point (the hull point facing the attacker) lies within `r` + WEAK_SLACK of a zone fill its meter.
 * Meters drain after WEAK_DRAIN.delay s without hits. A full meter staggers the boss for `stagger` s with the finisher
 * prompt on that part. Tear damage = tearDmg x max structure (never past a phase floor).
 */
export const MAHLWERK = {
  layers: { shield: 0.06, armor: 0.14, structure: 0.8 },
  r: 24, turn: 1.3, speed: 30, range: 60, mass: 99,
  pause: [1.1, 0.95, 0.8] as readonly number[],
  phaseT: 1.8, deathT: 1.6, enterT: 1.4,
  stagger: 4, tearDmg: 0.05, exposeT: 3.2, exposeMeterMul: 1.5,
  /** contact push so the player never stands inside the hull */
  push: 120,
} as const;
export const WEAK_SLACK = 8;
export const WEAK_DRAIN = { delay: 3, rate: 0.08 } as const;
export const MAHLWERK_WEAK = {
  claw: { ang: -1.25, r: 15, posture: 150, growth: 0.3 },
  hopper: { ang: Math.PI, r: 17, posture: 190, growth: 0.3 },
  fist: { ang: 1.25, r: 15, posture: 170, growth: 0.3 },
} as const;
/**
 * Mahlwerk attacks (every one telegraphed, HF.TELE): windup = telegraph time (s), dmg = damage to the player (no
 * variance), r = radius / length px, half = cone half angle (rad), w = line half width.
 * sweep (claw cone), lob (n delayed blasts at the player, `gap` s apart), surge / rush (belt speed x `mul` for `dur`
 * s, announced BELT_ANNOUNCE_T ahead), maelstrom (the signature whirl through the shared executor; ref = reference
 * hit of the compile), suction (cone pull for `dur`, grind ticks in front of the mouth), drones (n ram drones from the
 * hopper, at most `max` alive), wallCharge (line charge; a wall hit exposes it MAHLWERK.exposeT s), shrapnel (fan of
 * n shots), headbutt (short line charge), fistSlam (P3 while the fist is still on: circle under the fist).
 */
export const MAHLWERK_ATK = {
  sweep: { windup: 0.95, dmg: 20, r: 82, half: 1.05, reach: 110 },
  lob: { windup: 1.15, dmg: 15, r: 26, n: 3, gap: 0.3, lead: 0.35 },
  surge: { windup: 1, dur: 3, mul: 2.4 },
  maelstrom: { windup: 1.1, ref: { dmg: 6, posture: 0 }, reach: 120 },
  suction: { windup: 1, dur: 2.2, half: 0.6, r: 170, pull: 95, grindR: 44, grindDmg: 7, tick: 0.3, reach: 170 },
  drones: { windup: 0.9, n: 2, max: 3 },
  wallCharge: { windup: 1.05, speed: 300, dist: 420, dmg: 26, w: 26 },
  shrapnel: { windup: 0.75, n: 9, spread: 1.1, speed: 210, dmg: 8 },
  rush: { windup: 1, dur: 4, mul: 3 },
  headbutt: { windup: 0.8, speed: 400, dist: 170, dmg: 24, w: 24 },
  fistSlam: { windup: 1, dmg: 26, r: 46, reach: 120 },
} as const;
/**
 * Schredderhalle (boss room): belt lanes pull toward the grinder mouth at the back (top) wall. Base belt speed per
 * phase (px/s; negative = toward the grinder, positive = away) and per lane pattern; lanes, lane width and gaps in
 * tiles; the grinder (mouth as wide as the lane block): lip depth (px), damage per tick to the player (after GRINDER_GRACE_T in
 * the lip) and to enemies (at once), tick (s).
 */
export const HALL = {
  lanes: 3, laneW: 7, gap: 3, top: 4, bottom: 6,
  speed: [-34, -40, -48] as readonly number[],
  /** per phase: lane sign pattern (1 = pulls to the grinder, -1 = pushes away) */
  pattern: [[1, 1, 1], [1, -1, 1], [1, 1, 1]] as readonly (readonly number[])[],
  grinder: { lip: 22, dmg: 12, enemyDmg: 60, tick: 0.4 },
} as const;
/** Room generation per kind (tiles of 16 px, walls included): size, cover, hazards, pod points */
export const ROOM_GEN = {
  fight: { cols: [38, 44] as readonly [number, number], rows: [28, 32] as readonly [number, number], crates: [4, 7] as readonly [number, number], tanks: [1, 2] as readonly [number, number], pillars: [2, 4] as readonly [number, number], conveyors: [0, 2] as readonly [number, number], presses: [0, 2] as readonly [number, number], pods: 10 },
  elite: { cols: [34, 38] as readonly [number, number], rows: [26, 28] as readonly [number, number], crates: [3, 5] as readonly [number, number], tanks: [1, 2] as readonly [number, number], pillars: [2, 4] as readonly [number, number], conveyors: [0, 1] as readonly [number, number], presses: [1, 2] as readonly [number, number], pods: 8 },
  cache: { cols: [24, 24] as readonly [number, number], rows: [20, 20] as readonly [number, number], crates: [2, 4] as readonly [number, number], tanks: [0, 0] as readonly [number, number], pillars: [0, 2] as readonly [number, number], conveyors: [0, 0] as readonly [number, number], presses: [0, 0] as readonly [number, number], pods: 0 },
  boss: { cols: [44, 44] as readonly [number, number], rows: [34, 34] as readonly [number, number], crates: [0, 0] as readonly [number, number], tanks: [0, 0] as readonly [number, number], pillars: [0, 0] as readonly [number, number], conveyors: [0, 0] as readonly [number, number], presses: [0, 0] as readonly [number, number], pods: 8 },
} as const;
/** Door width in tiles; exits per room come from the mission graph */
export const DOOR_W = 3;
/** Destructible cover: crate and coolant tank hit points (absolute, the starter blade does about 24 per hit) */
export const COVER_HP = { crate: 60, tank: 40 } as const;
/** Crate debris: scrap left by a broken crate */
export const CRATE_SCRAP = 2;
/** Drop pod landing: damage to the player inside the circle (telegraphed DROP_POD_T), circle radius px */
export const DROP_POD = { r: 22, dmg: 12, knock: 160 } as const;
/** Share of waves that come through conveyor gates instead of drop pods (rooms with gates) */
export const GATE_WAVE_CHANCE = 0.3;
/** Press: crush window (s) after the telegraph; damage to enemies x of the player value */
export const PRESS_CRUSH_T = 0.15;
export const PRESS_ENEMY_MUL = 3;
/** Room clear reward of a door preview: currencies of a 'credits' / 'scrap' preview, item rarity floor of 'items' */
export const CLEAR_REWARD = { credits: 60, scrap: 12, itemMin: 'reinforced' } as const;
/** Field swap offer: reach (px) of the nearest item that becomes an offer */
export const OFFER_REACH = 26;
/** Interact hold (s) that opens the full compare card while enemies are alive */
export const CARD_HOLD_T = 0.5;
/** Staging queue (design 4.4): step durations (s) */
export const STAGING = { snap: 0.12, finisher: 0.45, tear: 0.35, drop: 0.6, legendary: 1.2, legendFreeze: 0.4, signature: 1.6 } as const;
/** Debounced save after a pickup or equip (s) */
export const SAVE_DEBOUNCE_T = 1;
/** Waves: at least this many seconds between two wave starts; conveyor gate: seconds between two enemies */
export const WAVE_MIN_GAP = 3;
export const GATE_SPACING = 0.4;
/** Boss room: seconds before the boss drops in */
export const BOSS_DELAY = 1.5;
