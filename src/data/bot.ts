/**
 * Bot players (design 5.4): skill levels and play profiles. These are numbers of a simulated HUMAN, not game rules:
 * reaction time on telegraphs (never under 0.22 s), timing error of dodges and parries, aim error, how often a
 * chance is used. The balance targets are judged with the AVERAGE skill (LEAD NOTES 2).
 */
export type BotSkillId = 'novice' | 'average' | 'good';
export type BotProfileId = 'melee' | 'ranged' | 'mixed' | 'both';

export interface BotSkill {
  /** reaction time on a new telegraph (s, >= 0.22) */
  react: number;
  /** chance to react to a telegraph at all (dodge, parry or step out) */
  notice: number;
  /** timing error of a dodge or parry press (s, standard deviation) */
  timing: number;
  /** chance to try a parry instead of a dodge against a parryable melee windup in reach */
  parry: number;
  /** aim error (rad, standard deviation, new every AIM_HOLD s) */
  aim: number;
  /** chance to take a finisher while an enemy is staggered (rolled once per stagger) */
  finish: number;
  /** chance per second to use a ready ability that fits the situation */
  abilities: number;
  /** share of melee presses that are heavies (hold) */
  heavy: number;
}

/** Interpolation points: novice at 0.4, good at 0.9 on the numeric skill scale; average = 0.65 */
export const BOT_SKILLS: Record<BotSkillId, BotSkill> = {
  novice: { react: 0.42, notice: 0.55, timing: 0.15, parry: 0.04, aim: 0.2, finish: 0.75, abilities: 0.35, heavy: 0.08 },
  average: { react: 0.3, notice: 0.75, timing: 0.1, parry: 0.12, aim: 0.11, finish: 0.92, abilities: 0.7, heavy: 0.14 },
  good: { react: 0.22, notice: 0.92, timing: 0.06, parry: 0.25, aim: 0.05, finish: 1, abilities: 1.2, heavy: 0.2 },
};
export const BOT_SKILL_VALUE: Record<BotSkillId, number> = { novice: 0.4, average: 0.65, good: 0.9 };
export const BOT_SKILL_IDS: readonly BotSkillId[] = ['novice', 'average', 'good'];

export interface BotProfile {
  /** fights with melee at all (else only when an enemy is in its face or staggered) */
  melee: boolean;
  /** shoots at all */
  shoot: boolean;
  /** distance it keeps while spending charge / shooting (px) */
  keep: number;
  /** mixed loop: back off to spend once the charge reaches this share of chargeMax; 0 = never backs off */
  spendAt: number;
  /** and goes back to melee when the charge falls under this share (or no strong round is left: the bar is empty) */
  buildAt: number;
  /** holds the fire button all the time, also during melee chains, and never steps out ("hold both buttons") */
  both?: boolean;
}
export const BOT_PROFILES: Record<BotProfileId, BotProfile> = {
  melee: { melee: true, shoot: false, keep: 0, spendAt: 0, buildAt: 0 },
  ranged: { melee: false, shoot: true, keep: 120, spendAt: 0, buildAt: 0 },
  /** the charge cycle (E-048): fill in melee, step out at a full bar, hold fire until it is empty, back in */
  mixed: { melee: true, shoot: true, keep: 30, spendAt: 0.95, buildAt: 0 },
  /** melee chain with the fire button held all the time: the comparison the cycle has to beat (E-048) */
  both: { melee: true, shoot: true, keep: 0, spendAt: 0, buildAt: 0, both: true },
};
export const BOT_PROFILE_IDS: readonly BotProfileId[] = ['melee', 'ranged', 'mixed', 'both'];

/**
 * The five builds the bot plays in the simulation (Teil 2.3): weapon base ids, right hand first, 'fist' = empty hand.
 * «Zweimal dieselbe Waffe» is blade and blade.
 */
export const BOT_BUILDS: readonly (readonly [string, string])[] = [['fist', 'fist'], ['blade', 'hammer'], ['blade', 'pulse'], ['pulse', 'scatter'], ['blade', 'blade']];
/** two guns (Teil 2.3): the bot fires the scatter hand closer than this (px to the target's edge), else the other gun */
export const BOT_SCATTER_D = 40;
/** seconds an aim error is kept before a new one is rolled */
export const BOT_AIM_HOLD = 0.4;
/** the bot aims its dodge so that this much windup is left when it dashes (s): the middle of the perfect window */
export const BOT_DODGE_LEAD = 0.1;
/** a parry press this much before the hit (s): the last 0.2 s of a windup are the counter window */
export const BOT_PARRY_LEAD = 0.1;
/** door preference by reward preview (higher first) */
export const BOT_DOOR_PREF: Record<string, number> = { items: 4, elite: 3, boss: 2, credits: 1, scrap: 1 };
/**
 * A weapon unit stronger than the worn one (a worn unit instead of a start unit, the signature) is tried even when
 * kitPower calls it a little worse (down to this score delta): players want the new thing they just tore off (design
 * 0: "did I just get something that pleases me?"); the first elite's torn scatter arm is the case the slice
 * acceptance checks.
 */
export const BOT_TRY_NEW = 5;
