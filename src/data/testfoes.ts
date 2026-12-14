/**
 * Minimal enemy side of the combat core (stage A1): combat profiles for the inherited enemy kinds (three pools from
 * the class budget, posture class, finisher kind, worn gear) and one test elite with a three-part bar.
 * Placeholder until the six final enemy kinds, ENEMY_VARIANTS and the body-part bases exist; the world reads only
 * `combatOf(defId)`, `variantsOf(defId, elite)` and `PARTS`.
 */
import type { EnemyVariant, GearRef, PartDef, SlotId, LegacyEnemyDef } from '../core/types';
import type { TtkClass } from './balance';
import { findBase } from './bases';
import { isMaker } from './makers';

export interface CombatProfile {
  ttk: TtkClass;
  /** multipliers of the class HP budget (enemyHp) per layer */
  layers: { shield: number; armor: number; structure: number };
  /** posture class (POSTURE_MAX key) or 'none' (never staggers) */
  posture: 'normal' | 'tough' | 'elite' | 'boss' | 'none';
  finisher: 'tear' | 'kill' | 'none';
  /** bases it can wear, weapon first (EnemyDef.wears) */
  wears: { slot: SlotId; pool: string[] }[];
  /** PartDef ids = parts bar order (elites, max 3, weapon arm first) */
  parts?: string[];
}

const P = (ttk: TtkClass, shield: number, armor: number, structure: number, posture: CombatProfile['posture'], finisher: CombatProfile['finisher'], wears: CombatProfile['wears'] = [], parts?: string[]): CombatProfile =>
  ({ ttk, layers: { shield, armor, structure }, posture, finisher, wears, parts });

const MELEE_POOL: CombatProfile['wears'][number] = { slot: 'melee', pool: ['blade', 'hammer'] };
const RANGED_POOL: CombatProfile['wears'][number] = { slot: 'ranged', pool: ['pulse', 'scatter'] };
/** Body parts are maker bases (`<maker>_<slot>`, src/data/parts.ts); the variant takes the part of its maker */
const part = (slot: 'head' | 'torso' | 'arms' | 'legs' | 'back'): CombatProfile['wears'][number] => ({ slot, pool: [`ferrox_${slot}`, `nivex_${slot}`] });

export const COMBAT_PROFILES: Readonly<Record<string, CombatProfile>> = {
  drone: P('normal', 0, 0, 0.5, 'normal', 'kill'),
  slasher: P('normal', 0, 0.3, 0.7, 'normal', 'tear', [MELEE_POOL, part('arms')]),
  gunner: P('normal', 0.3, 0, 0.7, 'normal', 'tear', [RANGED_POOL, part('head')]),
  sniper: P('normal', 0.4, 0, 0.6, 'normal', 'kill'),
  bomber: P('normal', 0, 0, 0.6, 'normal', 'kill'),
  shieldguard: P('tough', 0, 0.5, 0.6, 'tough', 'tear', [{ slot: 'melee', pool: ['blade'] }, part('torso')]),
  mech: P('tough', 0.3, 0.5, 0.6, 'tough', 'kill', [{ slot: 'ranged', pool: ['scatter'] }, part('back')]),
  pylon: P('normal', 0, 0.5, 0.5, 'none', 'none'),
  dummy: P('boss', 0, 0, 100, 'none', 'none'),
  elite_gunner: P('elite', 0.25, 0.35, 0.6, 'elite', 'tear', [RANGED_POOL, MELEE_POOL, part('torso')], ['arm_gun', 'arm_melee', 'plate']),
};
/** Bosses (all LegacyBossDef ids) use this profile; weak points come with the boss stage */
export const BOSS_PROFILE: CombatProfile = P('boss', 0.15, 0.3, 0.75, 'none', 'none');
const FALLBACK = P('normal', 0, 0, 1, 'normal', 'kill');
export const combatOf = (id: string): CombatProfile => COMBAT_PROFILES[id] ?? FALLBACK;

/**
 * Parts of the test elite. `removes` = attack kinds (EnemyAttack.kind) lost on tear; the special id 'armor' empties
 * the armor pool. An enemy without any usable attack falls back to WEAK_PUNCH.
 */
export const PARTS: Readonly<Record<string, PartDef>> = {
  arm_gun: { id: 'arm_gun', bit: 1, wears: 'ranged', removes: ['shot', 'burst'] },
  arm_melee: { id: 'arm_melee', bit: 2, wears: 'melee', removes: ['melee'] },
  plate: { id: 'plate', bit: 4, wears: 'torso', removes: ['armor'] },
};

/** Test elite: a gunner wearing a scatter arm (first part), with a melee arm and an armour plate */
export const TEST_FOES: readonly LegacyEnemyDef[] = [
  { id: 'elite_gunner', ai: 'ranged', role: 'ranged', hp: 200, speed: 40, r: 7, mass: 2, armor: 0, poise: 20,
    attacks: [{ kind: 'burst', windup: 0.6, range: 170, cd: 2.4, dmg: 5, n: 4, speed: 170 }, { kind: 'melee', windup: 0.55, range: 18, cd: 1.6, dmg: 10 }],
    art: 'gunner', humanoid: true, xp: 30, credits: 12 },
];

const MAKERS = ['ferrox', 'nivex'] as const;
/** Prebaked variants per kind (bounded list): every combination of the worn pools x makers, gear aligned with `wears` */
function bake(kind: string, prof: CombatProfile, rarity: GearRef['rarity']): EnemyVariant[] {
  const out: EnemyVariant[] = [];
  if (!prof.wears.length) return [{ id: 0, kind, gear: [] }];
  const first = prof.wears[0];
  for (let b = 0; b < first.pool.length; b++) for (let m = 0; m < MAKERS.length; m++) {
    const gear: GearRef[] = prof.wears.map((w, i) => {
      const maker = MAKERS[(m + i) % MAKERS.length];
      // weapons: the base of this variant; body parts: the part base of the maker (parts carry their maker)
      const base = i === 0 ? first.pool[b] : w.pool.find((id) => id.startsWith(maker + '_')) ?? w.pool[0];
      const fam = findBase(base)?.family;
      return { base, maker: fam && isMaker(fam) ? fam : maker, rarity };
    });
    out.push({ id: out.length, kind, gear });
  }
  return out;
}
const NORMAL: Record<string, EnemyVariant[]> = {};
const ELITE: Record<string, EnemyVariant[]> = {};
for (const id of Object.keys(COMBAT_PROFILES)) { NORMAL[id] = bake(id, COMBAT_PROFILES[id], 'normal'); ELITE[id] = bake(id, COMBAT_PROFILES[id], 'rare'); }
const NONE: EnemyVariant[] = [{ id: 0, kind: '', gear: [] }];
/** Variants of a kind (elites wear at least rare gear) */
export const variantsOf = (id: string, elite: boolean): readonly EnemyVariant[] => (elite ? ELITE[id] : NORMAL[id]) ?? NONE;
