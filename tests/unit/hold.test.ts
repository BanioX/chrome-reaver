import { describe, expect, it } from 'vitest';
import { mkWorld, run, dummyAhead } from './helpers';

/** tap n-1 times, hold the n-th press; returns the states seen while holding */
function holdOn(n: number): Set<string> {
  const w = mkWorld();
  dummyAhead(w, "dummy", 18);
  for (let k = 1; k < n; k++) {
    run(w, 1, { attackP: true, attack: true, ax: 1 });
    run(w, 1, { attackR: true, ax: 1 });
    // wait until the step is done and the chain waits for the next press
    for (let t = 0; t < 120 && w.player.state !== 'move'; t++) run(w, 1, { ax: 1 });
  }
  const seen = new Set<string>();
  run(w, 1, { attackP: true, attack: true, ax: 1 });
  for (let t = 0; t < 40; t++) { run(w, 1, { attack: true, ax: 1 }); seen.add(w.player.state); }
  return seen;
}

describe('HOLD mapping (design 2.1)', () => {
  it('hold from neutral = heavy', () => { expect(holdOn(1).has('heavyCharge')).toBe(true); });
  it('hold on chain steps 2-4 = launcher, no heavy', () => {
    for (const n of [2, 3, 4]) {
      const s = holdOn(n);
      expect(s.has('launcher'), `press ${n}`).toBe(true);
      expect(s.has('heavyCharge'), `press ${n}`).toBe(false);
    }
  });
  it('hold on step 5 stays a normal step', () => {
    const s = holdOn(5);
    expect(s.has('launcher')).toBe(false);
    expect(s.has('heavyCharge')).toBe(false);
  });
});
