/**
 * Hand-written CompiledEffect rows (the runtime contract) for effect tests, independent of the compiler.
 */
import { ACTIONS, TRIGGERS, type CompiledEffect, type Trigger, type ActionId } from '../../../src/core/types';

export function hand(on: Trigger, act: ActionId, o: Partial<CompiledEffect> = {}): CompiledEffect {
  return {
    mod: 'test_' + on + '_' + act, on: TRIGGERS.indexOf(on),
    cTags: 0, cAbility: -1, cSlot: -1, cFrom: -1, cFam: -1, cN: 0, cChance: 1, cIcd: 0, cBelow: 0, cTarget: -1,
    cChargeFull: 0, cExo: 0, cAbove: 0,
    act: ACTIONS.indexOf(act), n0: 0, n1: 0, n2: 0, n3: 0, k: -1, ref: '',
    count: 0, icdUntil: 0,
    ...o,
  };
}
/** Kit effect table (per trigger) from rows */
export function table(rows: CompiledEffect[]): CompiledEffect[][] {
  const t = TRIGGERS.map(() => [] as CompiledEffect[]);
  for (const r of rows) t[r.on].push(r);
  return t;
}
