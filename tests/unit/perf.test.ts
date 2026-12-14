/**
 * Step-time budget (design 8): headless world step with 120 enemies and 600 projectiles. Budget mean < 2 ms on the
 * dev machine; the test allows a generous factor for slow CI runners and prints the measured value.
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, STEP } from './helpers';
import { emptyIntent } from '../../src/core/intent';
import { measureStress } from '../../src/core/stress';
import type { World } from '../../src/core/world';

const BUDGET_MS = 2;
const FACTOR = 5;

describe('Leistung', () => {
  it('120 Gegner und 600 Geschosse: Schrittzeit im Rahmen', () => {
    const intent = emptyIntent();
    const step = (w: World): void => { intent.fire = true; intent.mx = 0.3; w.step(STEP, intent); };
    const means: number[] = [];
    let worst = 0, en = 0, pr = 0;
    for (let r = 0; r < 5; r++) {
      const w = mkWorld({ seed: 11 + r, immune: true, maxEnemies: 400 });
      const m = measureStress(w, 120, 600, 180, step, () => performance.now());
      means.push(m.mean); worst = Math.max(worst, m.worst); en = m.enemies; pr = m.projs;
    }
    means.sort((a, b) => a - b);
    const median = means[2];
    console.log(`step ms: median of means ${median.toFixed(3)}, worst ${worst.toFixed(2)}, enemies ${en.toFixed(0)}, projectiles ${pr.toFixed(0)}`);
    expect(en).toBeGreaterThanOrEqual(110);
    expect(pr).toBeGreaterThanOrEqual(550);
    expect(median).toBeLessThan(BUDGET_MS * FACTOR);
  }, 60000);
});
