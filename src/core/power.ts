/**
 * Kit power (design 1.6): one pure metric for the compare card arrows, the bot's item choice, the sim and later
 * "equip best". Contract stage: signature only.
 */
import type { Kit } from './types';
import type { TtkClass } from '../data/balance';

/** What the kit is measured against */
export interface EnemyProfile {
  ttk: TtkClass;
  gs: number;
  /** share of the HP budget per layer (EnemyDef.layers) */
  layers: { shield: number; armor: number; structure: number };
  elite?: boolean; boss?: boolean;
}
export interface KitPower {
  /** sustained damage per second against the profile (melee chain + shots + abilities, layers applied) */
  dps: number;
  /** effective HP (pools / dmgTaken, resistances averaged over the zone's damage types) */
  ehp: number;
  /** single comparable number (higher = better) */
  score: number;
}

export function kitPower(kit: Kit, vs: EnemyProfile): KitPower {
  void kit; void vs;
  throw new Error('kitPower: not implemented');
}
