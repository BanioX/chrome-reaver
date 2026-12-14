/**
 * Buffs (BuffDef, design 1.3): granted by the effect action `buff`, held in a fixed slot array per actor. Stats are
 * resolved at tier 1 and stack per stack count. Texts: `buff.<id>`. Append only (the runtime stores indices).
 */
import type { BuffDef } from '../core/types';

export const BUFFS: readonly BuffDef[] = [
  // faster melee and fire after a trigger (e.g. perfect dodge, kill streak)
  { id: 'overdrive', stats: { attackSpeed: 0.15, fireRate: 0.15 }, dur: 4, maxStacks: 3 },
  // less damage taken (low structure, shield break)
  { id: 'bulwark', stats: { dmgTaken: -0.2 }, dur: 3, maxStacks: 1 },
  // more ability damage and faster cooldowns (ability cast chains)
  { id: 'focus', stats: { abilityDmg: 0.1, cdr: 0.05 }, dur: 5, maxStacks: 5 },
  // more crit chance (marked targets, counters)
  { id: 'predator', stats: { critChance: 0.1 }, dur: 4, maxStacks: 2 },
];
const IDX = new Map<string, number>(BUFFS.map((b, i) => [b.id, i]));
/** Index of a buff id, -1 if unknown (build or load time; never in the step) */
export const buffIdx = (id: string): number => IDX.get(id) ?? -1;
