/**
 * Hand-written Kit for world tests before buildKit exists (contract stage). Frame shade (android), blade with
 * whirl_cut + storm_thrust, pulse with burst_volley + stasis_mine, reactor_mk1, no body parts (bare prototype).
 * Numbers come from src/data/balance.ts; ability params are plausible placeholders until src/data/abilities.ts
 * has the AbilityDef table.
 */
import {
  ABILITY_FLAGS, ABILITY_KINDS, DMG_IDX, STATUS_IDX, TRIGGERS, tagMask, zeroParams,
  type AbilityFlag, type AbilityKind, type AbilityParams, type CompiledAbility, type CompiledEffect, type DmgType,
  type GunDef, type Kit, type Stats, type Tag,
} from '../../../src/core/types';
import { abilityIdx } from '../../../src/data/abilities';
import { baseStats } from '../../../src/data/stats';
import { CHARGE_GAIN, PLAYER_DASH, POSTURE_DMG, REACTOR_MK1, SHADE_PERFECT_CHARGE_MUL, ANDROID_REPAIR, WEAPON_BASE, CHARGED_MUL } from '../../../src/data/balance';

const flagBits = (fl: AbilityFlag[]): number => fl.reduce((m, f) => m | (1 << ABILITY_FLAGS.indexOf(f)), 0);

function ability(
  id: string, slot: number, src: 0 | 1 | 2, kind: AbilityKind, tags: Tag[], type: DmgType,
  o: { cd: number; cost: number; lock: number; gain?: number; p: Partial<AbilityParams>; status?: keyof typeof STATUS_IDX; flags?: AbilityFlag[] },
): CompiledAbility {
  return {
    ...zeroParams(), ...o.p,
    id, idx: abilityIdx(id), slot, src, kind: ABILITY_KINDS.indexOf(kind), tags: tagMask(tags), dmgType: DMG_IDX[type],
    status: o.status ? STATUS_IDX[o.status] : -1, flags: flagBits(o.flags ?? []),
    cd: o.cd, cost: o.cost, gain: o.gain ?? 0, gainCap: o.gain ? CHARGE_GAIN.abilityCastMax : 0,
    lock: o.lock, anim: id, then: null, item: src === 0 ? 1 : src === 1 ? 2 : 0,
  };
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
      ability('whirl_cut', 0, 0, 'whirl', ['whirl'], 'energy', { cd: 8, cost: 0, lock: 0.5, gain: CHARGE_GAIN.abilityPerTarget, p: { dmg: 15, posture: 12, radius: 44, dur: 0.5, tick: 0.12, knock: 60 } }),
      ability('storm_thrust', 1, 0, 'thrust', ['thrust'], 'energy', { cd: 7, cost: 0, lock: 0.35, gain: CHARGE_GAIN.abilityPerTarget, p: { dmg: 25, posture: 20, range: 90, pierce: 99, speed: 520, knock: 90 } }),
      ability('burst_volley', 2, 1, 'shots', ['projectile'], 'energy', { cd: 4, cost: 30, lock: 0.2, p: { dmg: 6, posture: 4, count: 7, spread: 0.5, speed: 460, range: 260 } }),
      ability('stasis_mine', 3, 1, 'trap', ['trap'], 'energy', { cd: 6, cost: 35, lock: 0.2, status: 'frost', p: { dmg: 20, posture: 15, radius: 48, dur: 8, statusT: 3, statusChance: 1 } }),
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
