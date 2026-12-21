/**
 * Abilities of the slice (design 2.8). The position in ABILITY_IDS is the ability index carried in
 * CompiledAbility.idx and Hit.ability: append only, never reorder. ABILITIES has the same order.
 * Texts: `ab.<id>.name` / `ab.<id>.desc`.
 *
 * Numbers: `p.dmg` and `p.posture` are MULTIPLIERS of the source weapon's reference hit (melee abilities: the
 * melee weapon's chain hit and chain posture incl. its posture multiplier; ranged abilities: RANGED_ABILITY_REF
 * and POSTURE_DMG.chain), both at the item's gs/quality/rank. Everything else is absolute (px, px/s, s, rad, 0..1).
 * For whirls and fields `dmg` is per tick (`tick` s, for `dur` s); for shots per projectile.
 * Cost ranges: melee abilities cost 0 and cool down MELEE_ABILITY_CD; ranged abilities cost RANGED_ABILITY_COST
 * and cool down RANGED_ABILITY_CD (a content test checks this).
 */
import type { AbilityDef } from '../core/types';

export const ABILITY_IDS = [
  // blade
  'whirl_cut', 'storm_thrust', 'leap_strike', 'blade_wave',
  // hammer
  'quake', 'hammer_whirl', 'leap_smash', 'shock_field',
  // pulse
  'burst_volley', 'overload_beam', 'sentry_drone', 'stasis_mine',
  // scatter
  'slug_blast', 'recoil_jump', 'shrapnel_mine', 'dragon_breath',
  // signature shredder_fist (boss mahlwerk)
  'maelstrom', 'scrap_shot',
  // fist (the empty hand, Zielbild R2)
  'rocket_jab', 'ground_pound', 'shock_palm', 'fist_flurry',
] as const;
export type AbilityId = (typeof ABILITY_IDS)[number];

const IDX = new Map<string, number>(ABILITY_IDS.map((id, i) => [id, i]));
/** Index of an ability id, -1 if unknown (build time; never in the step) */
export const abilityIdx = (id: string): number => IDX.get(id) ?? -1;

type Row = Omit<AbilityDef, 'id' | 'anim'> & { anim?: string };
const DEFS: Record<AbilityId, Row> = {
  // --- blade (energy) ---
  whirl_cut: {
    from: 'melee', tags: ['whirl'], kind: 'whirl', dmgType: 'energy', cd: 8, cost: 0, lock: 0.5,
    p: { dmg: 0.7, posture: 0.5, radius: 46, dur: 0.5, tick: 0.12, knock: 60 }, flags: ['followAim'],
  },
  storm_thrust: {
    from: 'melee', tags: ['thrust'], kind: 'thrust', dmgType: 'energy', cd: 7, cost: 0, lock: 0.35,
    p: { dmg: 2.4, posture: 1.6, range: 96, speed: 540, pierce: 99, knock: 90 }, flags: ['iframes'],
  },
  leap_strike: {
    from: 'melee', tags: ['leap', 'area'], kind: 'leap', dmgType: 'energy', cd: 10, cost: 0, lock: 0.55,
    p: { dmg: 1.2, posture: 1, range: 130, speed: 420 }, flags: ['iframes'],
    then: { kind: 'blast', p: { dmg: 2.2, posture: 2, radius: 52, knock: 140 } },
  },
  blade_wave: {
    from: 'melee', tags: ['projectile'], kind: 'shots', dmgType: 'energy', cd: 6, cost: 0, lock: 0.3,
    p: { dmg: 1.8, posture: 0.8, count: 1, speed: 380, range: 260, pierce: 6, radius: 10 },
  },
  // --- hammer (impact) ---
  quake: {
    from: 'melee', tags: ['area'], kind: 'blast', dmgType: 'impact', cd: 9, cost: 0, lock: 0.6,
    p: { dmg: 2.0, posture: 1.8, radius: 110, spread: 0.7, knock: 120 }, status: 'concussion',
  },
  hammer_whirl: {
    from: 'melee', tags: ['whirl'], kind: 'whirl', dmgType: 'impact', cd: 11, cost: 0, lock: 0.9,
    p: { dmg: 0.55, posture: 0.5, radius: 54, dur: 0.9, tick: 0.15, pull: 90, knock: 40 }, flags: ['followAim'],
  },
  leap_smash: {
    from: 'melee', tags: ['leap', 'area'], kind: 'leap', dmgType: 'impact', cd: 12, cost: 0, lock: 0.7,
    p: { dmg: 1, posture: 1, range: 120, speed: 360, statusT: 3, statusChance: 1 }, status: 'concussion', flags: ['iframes'],
    then: { kind: 'blast', p: { dmg: 2.6, posture: 2.5, radius: 64, knock: 160, statusT: 3, statusChance: 1 } },
  },
  shock_field: {
    from: 'melee', tags: ['field', 'area'], kind: 'field', dmgType: 'electric', cd: 13, cost: 0, lock: 0.4,
    p: { dmg: 0.35, posture: 0.2, radius: 70, dur: 5, tick: 0.5, statusT: 2, statusChance: 0.35 }, status: 'shock',
  },
  // --- pulse (energy) ---
  burst_volley: {
    from: 'ranged', tags: ['projectile'], kind: 'shots', dmgType: 'energy', cd: 4, cost: 30, lock: 0.2,
    p: { dmg: 0.6, posture: 0.4, count: 7, spread: 0.5, speed: 460, range: 260, radius: 3 },
  },
  overload_beam: {
    from: 'ranged', tags: ['beam'], kind: 'beam', dmgType: 'energy', cd: 6, cost: 45, lock: 1,
    p: { dmg: 0.5, posture: 0.3, range: 240, dur: 1, tick: 0.1, radius: 8 }, flags: ['channel', 'followAim'],
  },
  sentry_drone: {
    from: 'ranged', tags: ['summon'], kind: 'summon', dmgType: 'energy', cd: 8, cost: 50, lock: 0.25,
    p: { dmg: 0.3, posture: 0.1, count: 1, dur: 8, tick: 0.25, range: 200 },
  },
  stasis_mine: {
    from: 'ranged', tags: ['trap'], kind: 'trap', dmgType: 'energy', cd: 6, cost: 35, lock: 0.2,
    p: { dmg: 2.0, posture: 1.5, radius: 48, dur: 8, statusT: 3, statusChance: 1 }, status: 'frost',
  },
  // --- scatter (kinetic) ---
  slug_blast: {
    from: 'ranged', tags: ['area'], kind: 'blast', dmgType: 'kinetic', cd: 5, cost: 40, lock: 0.3,
    p: { dmg: 3.2, posture: 2.4, radius: 120, spread: 0.45, knock: 220 },
  },
  recoil_jump: {
    from: 'ranged', tags: ['movement'], kind: 'move', dmgType: 'thermal', cd: 3, cost: 25, lock: 0.3,
    p: { dmg: 0.4, posture: 0.2, range: 110, speed: 520, radius: 40, dur: 2.5, tick: 0.5, statusT: 3, statusChance: 0.5 },
    status: 'burn', flags: ['iframes', 'burnStart'],
  },
  shrapnel_mine: {
    from: 'ranged', tags: ['trap'], kind: 'trap', dmgType: 'kinetic', cd: 7, cost: 35, lock: 0.2,
    p: { dmg: 2.6, posture: 1.6, radius: 56, dur: 10, count: 8, statusT: 4, statusChance: 0.5 }, status: 'leak',
  },
  dragon_breath: {
    from: 'ranged', tags: ['area'], kind: 'blast', dmgType: 'thermal', cd: 8, cost: 60, lock: 0.8,
    p: { dmg: 0.6, posture: 0.2, radius: 110, spread: 0.5, dur: 0.8, tick: 0.1, statusT: 4, statusChance: 0.6 },
    status: 'burn', flags: ['channel', 'followAim'],
  },
  // --- signature shredder_fist (impact): fixed abilities, never rolled ---
  maelstrom: {
    from: 'melee', tags: ['whirl', 'area'], kind: 'whirl', dmgType: 'impact', cd: 12, cost: 0, lock: 1.6,
    p: { dmg: 0.45, posture: 0.6, radius: 72, dur: 1.6, tick: 0.12, pull: 180, knock: 20 }, flags: ['followAim'],
  },
  scrap_shot: {
    from: 'melee', tags: ['projectile'], kind: 'shots', dmgType: 'kinetic', cd: 7, cost: 0, lock: 0.35,
    p: { dmg: 0.9, posture: 0.6, count: 5, spread: 0.35, speed: 420, range: 240, radius: 4 }, flags: ['noCharge'],
  },
  // --- fist (impact): the empty hand carries these itself (Zielbild R2) ---
  rocket_jab: {
    from: 'melee', tags: ['thrust'], kind: 'thrust', dmgType: 'impact', cd: 7, cost: 0, lock: 0.3,
    p: { dmg: 2.8, posture: 2.4, range: 80, speed: 560, pierce: 99, knock: 150 }, flags: ['iframes'],
  },
  ground_pound: {
    from: 'melee', tags: ['area'], kind: 'blast', dmgType: 'impact', cd: 9, cost: 0, lock: 0.5,
    p: { dmg: 2.2, posture: 2.2, radius: 80, knock: 160 }, status: 'concussion',
  },
  shock_palm: {
    from: 'melee', tags: ['projectile'], kind: 'shots', dmgType: 'impact', cd: 6, cost: 0, lock: 0.3,
    p: { dmg: 2.0, posture: 1.6, count: 1, speed: 340, range: 150, pierce: 8, radius: 16, knock: 180 },
  },
  fist_flurry: {
    from: 'melee', tags: ['whirl'], kind: 'whirl', dmgType: 'impact', cd: 10, cost: 0, lock: 0.7,
    p: { dmg: 0.6, posture: 0.6, radius: 40, dur: 0.7, tick: 0.09, knock: 30 }, flags: ['followAim'],
  },
};

/** AbilityDef table in ABILITY_IDS order (anim defaults to the id) */
export const ABILITIES: readonly AbilityDef[] = ABILITY_IDS.map((id) => ({ id, anim: id, ...DEFS[id] }) as AbilityDef);
/** AbilityDef by id or undefined */
export const findAbility = (id: string): AbilityDef | undefined => ABILITIES[abilityIdx(id)];
