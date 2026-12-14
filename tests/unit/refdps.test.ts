import { describe, expect, it } from 'vitest';
import { mkWorld, STEP, dummyAhead } from './helpers';
import { emptyIntent } from '../../src/core/intent';
import { FROM_IDX } from '../../src/core/types';
import { REF_DPS } from '../../src/data/balance';

describe('REF_DPS matches the real blade chain (design 2.8, enemy HP is built from it)', () => {
  it('blade mash on the dummy deals REF_DPS +-15 % melee damage', () => {
    const w = mkWorld();
    dummyAhead(w, 'dummy', 18);
    const p = w.player, T = 10;
    for (let k = 0; k < T * 60; k++) {
      const i = emptyIntent();
      i.attack = i.attackP = k % 4 === 0; i.ax = 1;
      w.step(STEP, i);
      p.shield = p.shieldMax;
    }
    const dps = w.dmgBy[FROM_IDX.melee] / T;
    expect(dps).toBeGreaterThan(REF_DPS * 0.85);
    expect(dps).toBeLessThan(REF_DPS * 1.15);
  });
});
