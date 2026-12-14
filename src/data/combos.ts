/**
 * State combinations (design 2.7): when `second` lands on a target that has `first`, both are consumed and the
 * combo fires (fx `combo` with the id; the damage number shows `combo.<id>`). Numbers: COMBO_DMG_MUL in balance.ts.
 * The pair is unordered: the engine checks both directions.
 */
import type { StatusId } from '../core/types';

export interface ComboDef {
  id: string;
  a: StatusId; b: StatusId;
  /** what it does besides the damage burst */
  effect: 'shatter' | 'shortCircuit' | 'deflagration' | 'instantStagger' | 'creepingCurrent' | 'systemCrash';
}
export const COMBOS: readonly ComboDef[] = [
  { id: 'shatter', a: 'frost', b: 'concussion', effect: 'shatter' },
  { id: 'short_circuit', a: 'shock', b: 'corrosion', effect: 'shortCircuit' },
  { id: 'deflagration', a: 'burn', b: 'leak', effect: 'deflagration' },
  { id: 'thermal_shock', a: 'frost', b: 'burn', effect: 'instantStagger' },
  { id: 'creeping_current', a: 'shock', b: 'leak', effect: 'creepingCurrent' },
  { id: 'system_crash', a: 'hack', b: 'concussion', effect: 'systemCrash' },
];
