import { describe, expect, it } from 'vitest';
import { delayedBlast, boltAt, magnetAt, tornadoAt, stormAt, trapAt, pulse, chainFrom } from '../../src/core/primitives';
import { mkWorld, run } from './helpers';

/** Rauchtest: jede wiederverwendbare Wirkung läuft, trifft Gegner in Reichweite und räumt sich wieder ab. */
describe('Wirkungs-Bausteine', () => {
  const setup = () => {
    const w = mkWorld();
    run(w, 2);
    const p = w.player;
    p.structure = p.structureMax = 1e9;
    const x = p.x + 80, y = p.y;
    const es = [0, 1, 2].map((i) => w.spawnEnemy('shield_guard', x + i * 14, y + (i - 1) * 10, { spawnT: 0 })!);
    run(w, 2); // Gegner einmal ticken lassen (Auftritt)
    const hp = () => es.reduce((s, e) => s + e.shield + e.armor + e.structure, 0);
    return { w, x, y, es, hp };
  };
  const cases: [string, (c: ReturnType<typeof setup>) => void][] = [
    ['delayedBlast', ({ w, x, y }) => { expect(delayedBlast(w, x, y, 60, 0.2, 2)).toBeTruthy(); }],
    ['boltAt', ({ w, x, y }) => { expect(boltAt(w, x, y, 60, 0.2, 2)).toBeTruthy(); }],
    ['magnetAt', ({ w, x, y }) => { expect(magnetAt(w, x, y, 80, 1.5, 300, 1)).toBeTruthy(); }],
    ['tornadoAt', ({ w, x, y }) => { expect(tornadoAt(w, x, y, 50, 1.5, 1, false)).toBeTruthy(); }],
    ['stormAt', ({ w, x, y }) => { expect(stormAt(w, x, y, 80, 1.5, 1, 0.3)).toBeTruthy(); }],
    ['trapAt', ({ w, x, y }) => { expect(trapAt(w, x - 2, y, 60, 3, 2)).toBeTruthy(); }],
    ['pulse', ({ w, x, y }) => { pulse(w, x, y, 80, 2, 0.5, 'shock', 1, 0xffffff); }],
    ['chainFrom', ({ w, es }) => { chainFrom(w, es[0], 3, 120, 2, 'shock', 1, 0xffffff); }],
  ];
  for (const [name, fire] of cases) {
    it(name, () => {
      const c = setup();
      const before = c.hp();
      fire(c);
      run(c.w, 60 * 4);
      expect(c.hp(), name + ' trifft').toBeLessThan(before);
      expect(c.w.areas.filter((a) => a.alive && a.kind !== 'telegraph').length, name + ' räumt ab').toBe(0);
    });
  }
});
