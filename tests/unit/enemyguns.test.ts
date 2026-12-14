import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { windupOf } from '../../src/core/ai';
import { foeById } from '../../src/core/world';
import { ENEMY_BURST, ENEMY_FIRE_RATE_MUL, ENEMY_LASER_T, WEAPON_BASE } from '../../src/data/balance';

describe('enemy guns (design 2.3)', () => {
  it('laser-sight windup, then a burst of 3-5 shots at x0.35 of the player fire rate', () => {
    const w = mkWorld({ immune: true });
    const p = w.player;
    const e = w.spawnEnemy('gunner', p.x + 60, p.y, { spawnT: 0 })!;
    const a = foeById('gunner').attacks[0];
    expect(windupOf(a)).toBe(ENEMY_LASER_T);
    // wait for the windup
    let t = 0;
    for (; t < 600 && e.state !== 'windup'; t++) run(w, 1);
    expect(e.state).toBe('windup');
    const times: number[] = [];
    for (let k = 0; k < 240; k++) {
      run(w, 1);
      for (const q of w.projs) {
        // a bolt of this frame (age at most one step)
        if (q.alive && q.owner === e.ref && q.t <= 1.5 / 60) times.push(w.time);
      }
      if (e.state === "recover") break;
    }
    expect(times.length).toBeGreaterThanOrEqual(ENEMY_BURST[0]);
    expect(times.length).toBeLessThanOrEqual(ENEMY_BURST[1]);
    const iv = 1 / (WEAPON_BASE.pulse.rate * ENEMY_FIRE_RATE_MUL);
    for (let k = 1; k < times.length; k++) expect(times[k] - times[k - 1]).toBeCloseTo(iv, 1);
  });
});
