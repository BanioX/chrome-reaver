/**
 * Stats (design 1.1): one flat record of numbers. Definitions (base, stacking, caps, formats) live in
 * src/data/stats.ts (STAT_DEFS). Ids are stable: never rename one, append new ids.
 */
import type { DmgType, StatusId, Tag } from './ids';

/** Plain stat ids (without a type/state/tag suffix) */
export const BASE_STAT_IDS = [
  // defense
  'structure', 'shield', 'armor', 'shieldRegen', 'shieldDelay', 'repair', 'lifesteal', 'dmgTaken',
  // offense
  'meleeDmg', 'rangedDmg', 'abilityDmg', 'critChance', 'critDmg', 'attackSpeed', 'fireRate', 'postureDmg',
  'statusPower', 'statusChance', 'finisherDmg', 'counterDmg', 'eliteDmg', 'bossDmg', 'dmgVs_stagger', 'dmgVs_marked',
  // resource
  'chargeMax', 'chargeGain', 'chargeRegen', 'chargeCost', 'perfectChargeMul', 'cdr', 'ultGain', 'exoDur',
  // mobility
  'speed', 'dashCharges', 'dashCd', 'dashDist', 'perfectWindow', 'counterWindow',
  // aim
  'spread', 'recoil', 'aimAssist', 'range',
  // summons
  'summonDmg', 'summonDur', 'summonCount', 'summonInherit',
  // loot
  'magnet', 'creditFind', 'scrapFind',
  // mobility (appended): jet jump reach (E-078; later from legs and back of enemies)
  'jetPower',
] as const;
export type BaseStatId = (typeof BASE_STAT_IDS)[number];

/** Every stat id: plain ids plus the families per damage type, state and tag */
export type StatId =
  | BaseStatId
  | `res_${DmgType}` | `dmg_${DmgType}`
  | `dmgVs_${StatusId}` | `statusStacks_${StatusId}`
  | `tag_${Tag}_dmg` | `tag_${Tag}_cdr`;

/** Flat stat record (kit stats, frame stats, buffs). Missing entries in Partial<Stats> mean "no contribution". */
export type Stats = Record<StatId, number>;
