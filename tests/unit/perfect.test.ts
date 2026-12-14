import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { variantsOf } from '../../src/data/enemies';

/** enemy at dist px; dash when its windup has < 0.15 s left; perfects after the attack */
function dodgeOn(id: string, dist: number, variant = 0): number {
  const w = mkWorld();
  const p = w.player;
  const e = w.spawnEnemy(id, p.x + dist, p.y, { spawnT: 0 })!;
  const v = variantsOf(id, false)[variant];
  e.variant = v.id; e.gear = v.gear; e.attacks = v.attacks;
  let dashed = false;
  for (let t = 0; t < 60 * 8 && !dashed; t++) {
    if (e.state === 'windup' && e.wind - e.st < 0.15) { run(w, 1, { dash: true, my: 1 }); dashed = true; }
    else run(w, 1);
  }
  expect(dashed, id).toBe(true);
  run(w, 40);
  return p.perfects;
}

describe('perfect dodge only on telegraphed attacks (design 2.2)', () => {
  it('melee windup: perfect', () => { expect(dodgeOn('slasher', 20)).toBe(1); });
  it('ordinary guns: no perfect', () => {
    expect(dodgeOn('gunner', 100, 0)).toBe(0); // pulse burst
    expect(dodgeOn('gunner', 70, 1)).toBe(0); // scatter cone
  });
});
