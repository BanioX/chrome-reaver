/**
 * Weapon bases of the slice (design 2.8) as BaseDef rows. Hit damage and gun pattern numbers come from
 * WEAPON_BASE / GUN_PROJ / WEAPON_STATS in balance.ts. The attack steps behind the move ids (`<family>.atk1` ...)
 * are the "moves" tables of src/data/melee.ts (combat chain); this file only references them by id.
 * Texts: `w.<id>` and `w.<id>.desc`.
 */
import type { BaseDef, GunDef, MeleeMoves } from '../core/types';
import { GUN_PROJ, POSTURE_DMG, STRONG_ROUND, WEAPON_BASE, WEAPON_STATS } from './balance';

/** Move ids of a melee family: chain `<f>.atk1..5`, heavy, launcher, air, slam */
export function movesOf(family: string, poseClass: MeleeMoves['poseClass'], heavy = 'heavy'): MeleeMoves {
  return {
    poseClass,
    chain: [1, 2, 3, 4, 5].map((i) => `${family}.atk${i}`),
    heavy: `${family}.${heavy}`, launcher: `${family}.launch`, air: [`${family}.air`], slam: `${family}.slam`,
    hold: 'heavy',
  };
}

function gun(id: 'pulse' | 'scatter', poseClass: GunDef['poseClass'], posture: number): GunDef {
  const w = WEAPON_BASE[id], p = GUN_PROJ[id], sr = STRONG_ROUND[id];
  return {
    poseClass, mode: 'auto', rate: w.rate, pellets: w.pellets, spread: w.spread, bloom: w.bloom, bloomMax: w.bloomMax,
    bloomDecay: w.bloomDecay, recoil: w.recoil, kick: w.kick, dmg: w.dmg, posture, dmgType: w.dmgType,
    proj: { speed: p.speed, life: p.life, r: p.r, pierce: p.pierce, kind: p.kind },
    chargeCost: sr.cost, chargedMul: sr.mul, chargedRate: sr.rate, chargedPosture: sr.posture,
  };
}

export const MELEE_BASES: readonly BaseDef[] = [
  {
    id: 'blade', slot: 'melee', family: 'blade', model: 'blade', mount: 'hand', stats: { ...WEAPON_STATS.blade },
    abilityPool: ['whirl_cut', 'storm_thrust', 'leap_strike', 'blade_wave'], melee: movesOf('blade', '1h'),
  },
  {
    id: 'hammer', slot: 'melee', family: 'hammer', model: 'hammer', mount: 'hand', stats: { ...WEAPON_STATS.hammer },
    abilityPool: ['quake', 'hammer_whirl', 'leap_smash', 'shock_field'], melee: movesOf('hammer', '2h'),
  },
  {
    id: 'shredder_fist', slot: 'melee', family: 'shredder_fist', model: 'shredder_fist', mount: 'forearm',
    stats: { ...WEAPON_STATS.shredder_fist }, melee: movesOf('shredder_fist', 'fist', 'grind'),
    sig: { from: 'mahlwerk', abilities: ['maelstrom', 'scrap_shot'], mod: 'sig_shredder_fist' },
  },
];

export const RANGED_BASES: readonly BaseDef[] = [
  {
    id: 'pulse', slot: 'ranged', family: 'pulse', model: 'pulse', mount: 'hand', stats: { ...WEAPON_STATS.pulse },
    abilityPool: ['burst_volley', 'overload_beam', 'sentry_drone', 'stasis_mine'], gun: gun('pulse', 'gun1h', POSTURE_DMG.shot),
  },
  {
    id: 'scatter', slot: 'ranged', family: 'scatter', model: 'scatter', mount: 'forearm', stats: { ...WEAPON_STATS.scatter },
    abilityPool: ['slug_blast', 'recoil_jump', 'shrapnel_mine', 'dragon_breath'], gun: gun('scatter', 'armgun', POSTURE_DMG.scatterShot),
  },
];

/**
 * Die Faust (Zielbild R2): die Familie der leeren Hand. Kein Fund und nie im Lager (nicht in MELEE_BASES, findBase
 * kennt sie nicht); buildKit setzt sie in jede leere Hand. Ihre Fähigkeiten trägt sie selbst (FIST_ABILITIES: rechte
 * Hand die ersten zwei, linke Hand die nächsten zwei), ihre Stärke kommt aus dem Arm-Teil.
 */
export const FIST_ABILITIES = ['rocket_jab', 'ground_pound', 'shock_palm', 'fist_flurry'] as const;
export const FIST_BASE: BaseDef = {
  id: 'fist', slot: 'melee', family: 'fist', model: 'fist', mount: 'hand', stats: {},
  abilityPool: [...FIST_ABILITIES], melee: movesOf('fist', 'fist'),
};

type MeleeFamilyId = 'blade' | 'hammer' | 'shredder_fist' | 'fist';
/** Weapon family numbers (hit damage, chain time, posture multiplier) for a melee base */
export const meleeFamily = (b: BaseDef): (typeof WEAPON_BASE)[MeleeFamilyId] =>
  WEAPON_BASE[(b.id in WEAPON_BASE ? b.id : b.family ?? b.id) as MeleeFamilyId];
