import { describe, expect, it } from 'vitest';
import { applyStatus, OVERLOAD_MAX } from '../../src/core/status';
import { mkWorld, run } from './helpers';

describe('Status', () => {
  it('Betäubung setzt die Betäubungszeit', () => {
    const w = mkWorld();
    const e = w.spawnEnemy('slasher', w.player.x + 200, w.player.y, { spawnT: 0 })!;
    applyStatus(w, e, 'stun', 1);
    expect(e.stun).toBeGreaterThan(0);
  });
  it('Überladung explodiert bei voller Ladung', () => {
    const w = mkWorld();
    const e = w.spawnEnemy('slasher', w.player.x + 200, w.player.y, { spawnT: 0 })!;
    for (let k = 0; k < OVERLOAD_MAX - 1; k++) applyStatus(w, e, 'overload', 0, 1);
    expect(e.overload).toBe(OVERLOAD_MAX - 1);
    applyStatus(w, e, 'overload', 0, 1);
    expect(e.overload).toBe(0);
  });
  it('Schock schadet über die Zeit', () => {
    const w = mkWorld();
    const e = w.spawnEnemy('dummy', w.player.x + 200, w.player.y, { spawnT: 0 })!;
    const hp = e.hp;
    applyStatus(w, e, 'shock', 3);
    run(w, 120);
    expect(e.hp).toBeLessThan(hp);
  });
});

describe('default states per damage type (design 2.7)', () => {
  it('energy sets no state; electric sets shock', async () => {
    const { TYPE_STATE } = await import('../../src/core/status');
    const { DMG_IDX } = await import('../../src/core/types');
    const { STATUS_IDX } = await import('../../src/core/types');
    expect(TYPE_STATE[DMG_IDX.energy]).toBe(-1);
    expect(TYPE_STATE[DMG_IDX.electric]).toBe(STATUS_IDX.shock);
  });
});

describe('corrosion on the player (design 2.7: takes more)', () => {
  it('a corroded player takes more damage', async () => {
    const { STATUS_IDX } = await import('../../src/core/types');
    const { STATUS } = await import('../../src/data/balance');
    const hit = (corr: boolean): number => {
      const w = mkWorld();
      run(w, 5);
      const p = w.player;
      p.shield = 0; p.armor = 0;
      if (corr) p.stN[STATUS_IDX.corrosion] = 1;
      const before = p.structure;
      w.hitPlayer(10, p.x + 10, p.y, -1);
      return before - p.structure;
    };
    expect(hit(true)).toBeCloseTo(hit(false) * (1 + STATUS.corrosion.dmgTaken), 5);
  });
});
