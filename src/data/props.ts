/**
 * Properties (Eigenschaften, design 1.2): one stat each, a value range at gs 1 (PROP_RANGES in balance.ts), the
 * slots that can roll it and a roll weight. The item value is lerp(min, max, roll), x power(gs) when the property
 * scales. Display: the stat name `stat.<stat>` with the formatted value (no own text key).
 */
import type { PropDef, SlotId } from '../core/types';
import { PROP_RANGES } from './balance';

const ALL_BODY: SlotId[] = ['head', 'torso', 'arms', 'legs', 'back', 'core'];
const P = (id: string, stat: keyof typeof PROP_RANGES, scales: boolean, slots: SlotId[], weight = 10): PropDef =>
  ({ id, stat, range: PROP_RANGES[stat], scales, slots, weight });

export const PROPS: readonly PropDef[] = [
  P('p_structure', 'structure', true, ALL_BODY, 12),
  P('p_shield', 'shield', true, ALL_BODY, 12),
  P('p_armor', 'armor', true, ['head', 'torso', 'arms', 'legs', 'back'], 10),
  P('p_shield_regen', 'shieldRegen', true, ['torso', 'back', 'core'], 6),
  P('p_melee_dmg', 'meleeDmg', false, ['melee', 'arms', 'torso'], 10),
  P('p_ranged_dmg', 'rangedDmg', false, ['ranged', 'arms', 'head'], 10),
  P('p_ability_dmg', 'abilityDmg', false, ['melee', 'ranged', 'core', 'back'], 8),
  P('p_crit_chance', 'critChance', false, ['melee', 'ranged', 'head'], 8),
  P('p_crit_dmg', 'critDmg', false, ['melee', 'ranged', 'head'], 8),
  P('p_attack_speed', 'attackSpeed', false, ['melee', 'arms'], 8),
  P('p_posture_dmg', 'postureDmg', false, ['melee', 'arms'], 8),
  P('p_speed', 'speed', false, ['legs', 'back'], 8),
  P('p_cdr', 'cdr', false, ['head', 'core', 'back'], 6),
  P('p_charge_gain', 'chargeGain', false, ['core', 'melee', 'arms'], 8),
  P('p_res_kinetic', 'res_kinetic', false, ['torso', 'legs', 'arms'], 5),
  P('p_res_energy', 'res_energy', false, ['torso', 'head', 'back'], 5),
];
const BY_ID = new Map<string, PropDef>(PROPS.map((p) => [p.id, p]));
export const findProp = (id: string): PropDef | undefined => BY_ID.get(id);
/** Properties a slot can roll */
export const propsFor = (slot: SlotId): PropDef[] => PROPS.filter((p) => p.slots.includes(slot));
