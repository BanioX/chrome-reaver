import { describe, expect, it } from 'vitest';
import { World } from '../../src/core/world';
import { generateLevel } from '../../src/core/levelgen';
import { ArenaRun } from '../../src/core/arena';
import { spawnBoss, bossExposed, bossShielded } from '../../src/core/boss';
import { BOSSES, bossById } from '../../src/data/bosses';
import { testKit } from './fixtures/kit';
import { emptyIntent } from '../../src/core/intent';
import { STEP } from './helpers';

function mkWorld() {
  const level = generateLevel({ seed: 4, arena: 'test_hall' });
  return new World(level, { seed: 3, kit: testKit() });
}
function mk(id: string) {
  const w = mkWorld();
  const p = w.player;
  p.structure = p.structureMax = 1e9;
  const c = w.level.markersOf('center')[0] ?? { x: p.x, y: p.y - 140 };
  const b = spawnBoss(w, id, c.x, c.y)!;
  const step = (n: number) => { for (let i = 0; i < n; i++) { p.structure = p.structureMax; w.step(STEP, emptyIntent()); } };
  return { w, b, step };
}

describe('Boss-Maschine', () => {
  it('Platzhalter-Boss: mindestens 3 Phasen mit absteigenden Schwellen', () => {
    expect(BOSSES.length).toBeGreaterThanOrEqual(1);
    for (const b of BOSSES) {
      expect(b.phases.length, b.id).toBeGreaterThanOrEqual(3);
      expect(b.phases[0].below).toBe(1);
      for (let i = 1; i < b.phases.length; i++) expect(b.phases[i].below).toBeLessThan(b.phases[i - 1].below);
      for (const ph of b.phases) expect(ph.attacks.length).toBeGreaterThan(0);
    }
  });
  for (const def of BOSSES) {
    it(`${def.id}: alle Phasen laufen ohne Fehler und greifen an`, () => {
      const { w, b, step } = mk(def.id);
      expect(b.boss?.id).toBe(def.id);
      let tele = 0;
      for (let ph = 0; ph < def.phases.length; ph++) {
        if (ph > 0) { b.structure = Math.floor(b.structureMax * def.phases[ph].below) - 2; step(12); expect(b.bossPhase).toBe(ph); }
        for (let k = 0; k < 60 * 12; k++) { step(1); tele += w.areas.filter((a) => a.alive && a.kind === 'telegraph').length > 0 ? 1 : 0; }
        expect(b.alive).toBe(true);
      }
      expect(tele).toBeGreaterThan(0);
    });
  }
  it('Phasenwechsel: kurz unverwundbar, Lebenspunkte nicht übersprungen', () => {
    const { b, step } = mk('b_warden');
    step(100); // Auftritt
    b.structure = 1;
    step(1);
    expect(b.bossPhase).toBe(1);
    expect(b.state).toBe('phase');
    expect(b.dmgRed).toBeGreaterThan(0.9);
    expect(b.hp).toBeGreaterThan(b.maxHp * 0.5);
    step(120);
    expect(b.state).not.toBe('phase');
  });
  it('Lücke nach Angriffen mit Öffnung: Rüstung 0', () => {
    const { b, step } = mk('b_warden');
    let seen = false;
    for (let k = 0; k < 60 * 30 && !seen; k++) { step(1); if (bossExposed(b)) { seen = true; step(1); expect(b.dmgRed).toBe(0); } }
    expect(seen).toBe(true);
  });
  it('Relais-Schild: Schild hoch, Relais zerstört → Lücke', () => {
    const { w, b, step } = mk('b_warden');
    b.structure = Math.floor(b.structureMax * 0.5); step(2); step(120);
    let shielded = false;
    for (let k = 0; k < 60 * 60 && !shielded; k++) { step(1); shielded = bossShielded(b); }
    expect(shielded).toBe(true);
    step(2);
    expect(b.dmgRed).toBeGreaterThan(0.9);
    for (const e of w.enemies) if (e.alive && e.def.ai === 'repair') w.killEnemy(e, 0);
    step(2);
    expect(bossShielded(b)).toBe(false);
    expect(bossExposed(b)).toBe(true);
  });
  it('Tod nur über die letzte Phase, mit Zeitlupe; Arena gewonnen', () => {
    const w = mkWorld();
    w.player.structure = w.player.structureMax = 1e9;
    const r = new ArenaRun(w, { waves: [], boss: 'b_warden', par: 120 });
    const step = (n: number) => { for (let i = 0; i < n; i++) { w.step(STEP, emptyIntent()); r.update(STEP); } };
    step(2);
    const b = w.enemies.find((e) => e.alive && e.boss)!;
    expect(b.boss).toBe(bossById('b_warden'));
    step(100); // Auftritt
    b.structure = 1; step(1); // nur Phasenwechsel, kein Tod
    expect(b.alive).toBe(true);
    expect(b.bossPhase).toBe(1);
    step(150);
    b.structure = 1; step(1);
    expect(b.bossPhase).toBe(2);
    step(150);
    b.structure = 1; step(1);
    expect(b.state).toBe('dying');
    expect(w.slow).toBeLessThan(1);
    const kills = w.kills;
    step(200);
    expect(b.alive).toBe(false);
    expect(w.kills).toBe(kills + 1);
    for (let i = 0; i < 600 && !r.ended(); i++) step(1);
    expect(r.ended()).toBe('win');
  });
});
