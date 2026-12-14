/**
 * Starter kit of the test arena until buildKit exists (copy of tests/unit/fixtures/kit.ts). Frame shade (android), blade with
 * whirl_cut + storm_thrust, pulse with burst_volley + stasis_mine, reactor_mk1, no body parts (bare prototype).
 * Numbers come from src/data/balance.ts; ability params are plausible placeholders until src/data/abilities.ts
 * has the AbilityDef table.
 */
import { DMG_IDX, TRIGGERS, type CompiledAbility, type CompiledEffect, type GunDef, type Kit, type Stats } from '../core/types';
import { findAbility } from '../data/abilities';
import { compileAbility } from '../core/kit';
import { baseStats } from '../data/stats';
import { PLAYER_DASH, POSTURE_DMG, REACTOR_MK1, SHADE_PERFECT_CHARGE_MUL, ANDROID_REPAIR, WEAPON_BASE, CHARGED_MUL, RANGED_ABILITY_REF } from '../data/balance';

/** Reference hits of the starter weapons for their abilities (as buildKit uses them at gs 1) */
const MELEE_REF = { dmg: WEAPON_BASE.blade.dmg, posture: POSTURE_DMG.chain * WEAPON_BASE.blade.postureMul };
const RANGED_REF = { dmg: RANGED_ABILITY_REF, posture: POSTURE_DMG.chain };
/** Compiled starter ability from the real AbilityDef row */
function starter(id: string, slot: number, ref: { dmg: number; posture: number }): CompiledAbility {
  return compileAbility(findAbility(id)!, slot, slot < 2 ? 1 : 2, ref, []);
}

export const PULSE_GUN: GunDef = {
  poseClass: 'gun1h', mode: 'auto', rate: WEAPON_BASE.pulse.rate, pellets: WEAPON_BASE.pulse.pellets,
  spread: WEAPON_BASE.pulse.spread, bloom: WEAPON_BASE.pulse.bloom, bloomMax: WEAPON_BASE.pulse.bloomMax, bloomDecay: WEAPON_BASE.pulse.bloomDecay,
  recoil: WEAPON_BASE.pulse.recoil, kick: WEAPON_BASE.pulse.kick, dmg: WEAPON_BASE.pulse.dmg, posture: POSTURE_DMG.shot, dmgType: 'energy',
  proj: { speed: 420, life: 0.9, r: 2, pierce: 0, kind: 'bolt' },
  chargeCost: WEAPON_BASE.pulse.chargeCost, chargedMul: CHARGED_MUL,
};

export type KitOverrides = Partial<Omit<Kit, 'stats'>> & { stats?: Partial<Stats> };

export function testKit(o: KitOverrides = {}): Kit {
  const stats = baseStats();
  stats.chargeMax = REACTOR_MK1.chargeMax;
  stats.perfectChargeMul = SHADE_PERFECT_CHARGE_MUL;
  stats.repair = ANDROID_REPAIR;
  const effects: CompiledEffect[][] = TRIGGERS.map(() => []);
  const { stats: so, ...rest } = o;
  return {
    frame: 'shade', species: 'android',
    dash: { kind: 'phase', dist: PLAYER_DASH.dist, t: PLAYER_DASH.t, iframes: PLAYER_DASH.iframes },
    stats: { ...stats, ...so } as Stats,
    melee: {
      base: 'blade', item: 1,
      moves: { poseClass: '1h', chain: ['atk1', 'atk2', 'atk3', 'atk4', 'atk5'], heavy: 'heavy', launcher: 'launch', air: ['air'], slam: 'slam', hold: 'heavy' },
      dmg: WEAPON_BASE.blade.dmg, posture: POSTURE_DMG.chain, dmgType: DMG_IDX.energy, speed: 1, postureMul: WEAPON_BASE.blade.postureMul,
    },
    gun: { base: 'pulse', item: 2, def: PULSE_GUN, dmg: WEAPON_BASE.pulse.dmg, posture: POSTURE_DMG.shot, dmgType: DMG_IDX.energy },
    abilities: [
      starter('whirl_cut', 0, MELEE_REF), starter('storm_thrust', 1, MELEE_REF),
      starter('burst_volley', 2, RANGED_REF), starter('stasis_mine', 3, RANGED_REF),
    ],
    ult: null,
    effects,
    tagMods: [],
    mods: [{ id: 'shade_passive', tier: 1 }],
    items: { melee: 1, ranged: 2, core: 3 },
    look: {
      frame: 'shade', species: 'android',
      parts: { head: null, torso: null, arms: null, legs: null, back: null },
      melee: { model: 'blade', maker: 'ferrox', rarity: 'normal', poseClass: '1h', mount: 'hand' },
      ranged: { model: 'pulse', maker: 'nivex', rarity: 'normal', poseClass: 'gun1h', mount: 'hand' },
    },
    ...rest,
  };
}
