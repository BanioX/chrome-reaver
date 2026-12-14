/**
 * Elites (design 5.2): scale and glow for the renderer, a generated name from the word lists in src/i18n/world_*.ts
 * (elite.a.<i> + elite.b.<i>), parts bar (EnemyDef.parts, weapon arm first), one Elite-Eigenschaft from the pool.
 * Elite-Eigenschaften are AffixDef hooks (named functions in src/core/affixes.ts), numbers in balance.ts (AFFIX).
 */
import type { AffixDef, AffixId } from '../core/types';
import { AFFIX, ELITE } from './balance';

export const AFFIX_DEFS: Readonly<Record<AffixId, AffixDef>> = {
  shielded: { id: 'shielded', hooks: { spawn: 'shieldPool', tick: 'shieldRegen' } },
  exploding: { id: 'exploding', stats: { r: AFFIX.exploding.r }, hooks: { death: 'deathBlast' } },
  accelerated: { id: 'accelerated', stats: { speed: AFFIX.accelerated.speed, windup: AFFIX.accelerated.windup, cd: AFFIX.accelerated.cd }, hooks: { spawn: 'haste' } },
};
export const AFFIX_IDS = Object.keys(AFFIX_DEFS) as AffixId[];
/** tint per Elite-Eigenschaft (name plate, glow); white glow tinted furnace orange otherwise */
export const AFFIX_COLOR: Readonly<Record<AffixId, number>> = { shielded: 0x3fa8ff, exploding: 0xff8a2a, accelerated: 0x4dff9a };

/** text key of the generated elite name: first word + second word */
export const eliteNameKeys = (a: number, b: number): [string, string] => [`elite.a.${a % ELITE.nameA}`, `elite.b.${b % ELITE.nameB}`];
