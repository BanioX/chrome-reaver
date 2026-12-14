import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../../src/data/enemies';
import { mkWorld, run } from './helpers';

const finite = (...v: number[]): boolean => v.every((x) => Number.isFinite(x));

describe('Gegner: jeder Typ lebt 15 Sekunden neben der Spielerfigur ohne Fehler', () => {
  for (const def of ENEMIES) {
    it(def.id, () => {
      const w = mkWorld();
      run(w, 2);
      const p = w.player;
      p.structure = p.structureMax = 1e9;
      const e = w.spawnEnemy(def.id, p.x + 50, p.y + 10, { spawnT: 0 })!;
      expect(e).toBeTruthy();
      for (let k = 0; k < 15 * 60; k++) {
        run(w, 1);
        for (const o of w.enemies) if (o.alive) expect(finite(o.x, o.y, o.z, o.hp), `${o.def.id} Position/HP`).toBe(true);
        expect(finite(p.x, p.y, p.hp)).toBe(true);
      }
      // Angreifer greifen an (ausser harmlosen Typen)
      if (def.attacks.length && !['relay', 'dummy'].includes(def.ai)) expect(p.dmgTaken, `${def.id} greift an`).toBeGreaterThan(0);
    });
  }
});
