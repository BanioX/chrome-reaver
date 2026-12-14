import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { foeById } from '../../src/core/world';

/** enemy at dist px; dash when its windup has < 0.15 s left; perfects after the attack */
function dodgeOn(id: string, dist: number): number {
  const w = mkWorld();
  const p = w.player;
  const e = w.spawnEnemy(id, p.x + dist, p.y, { spawnT: 0 })!;
  const def = foeById(id);
  let dashed = false;
  for (let t = 0; t < 60 * 8 && !dashed; t++) {
    if (e.state === 'windup' && def.attacks[e.atk].windup - e.st < 0.15) { run(w, 1, { dash: true, my: 1 }); dashed = true; }
    else run(w, 1);
  }
  expect(dashed, id).toBe(true);
  run(w, 40);
  return p.perfects;
}

describe('perfect dodge only on telegraphed attacks (design 2.2)', () => {
  it('melee windup: perfect', () => { expect(dodgeOn('slasher', 20)).toBe(1); });
  it('ordinary guns: no perfect', () => {
    expect(dodgeOn('gunner', 100)).toBe(0);
    expect(dodgeOn('sniper', 120)).toBe(0);
  });
});
