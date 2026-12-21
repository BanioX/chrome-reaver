/**
 * First balance pass of stage C1a (design 1.9, 5): the starter kit against a target that stands still and does not
 * fight back. Normal enemies die in 1 to 3 s, a plain blade chain kills them before they stagger, heavies and
 * parries stagger them; elites (humanoids, torn through their parts bar) take about their class budget TTK.elite.
 * Teil 3.1b (E-082): the elite target of 15 to 25 s belongs to the real fight of the simulation (chain, abilities,
 * charged shots, unit effects and the tears together); a plain blade chain against a still elite takes longer.
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, STEP } from './helpers';
import { emptyIntent } from '../../src/core/intent';
import { windupOf } from '../../src/core/ai';
import { TTK, TTK_TARGET } from '../../src/data/balance';

type Mode = 'blade' | 'heavy';
function duel(id: string, mode: Mode, elite = false): { t: number; staggers: number } {
  const w = mkWorld(), p = w.player;
  for (let i = 0; i < 30; i++) w.step(STEP, emptyIntent());
  p.structure = p.structureMax = 1e7;
  const e = w.spawnEnemy(id, p.x + 16, p.y, { spawnT: 0, elite })!;
  let t = 0;
  for (; t < 60 && e.alive; t += STEP) {
    e.atkCd = 99; e.x = p.x + 16; e.y = p.y; e.z = 0; e.face = Math.PI; e.vx = e.vy = 0; e.state = 'idle';
    const k = Math.round(t / STEP);
    const i = emptyIntent(); i.point = true; i.px = p.x + 40; i.py = p.y;
    if (mode === 'blade') { i.attack = k % 2 === 0; i.attackP = k % 6 === 0; } else { i.attack = k % 40 < 30; i.attackP = k % 40 === 0; }
    w.step(STEP, i);
  }
  return { t, staggers: e.staggers };
}

describe('enemy balance with the starter kit', () => {
  it('normal enemies: 1 to 3 s with the blade chain, no stagger from a plain chain', () => {
    for (const id of ['slasher', 'gunner', 'ram_drone', 'repair_drone']) {
      const r = duel(id, 'blade');
      expect(r.t, id).toBeGreaterThanOrEqual(TTK_TARGET.normal[0]);
      expect(r.t, id).toBeLessThanOrEqual(TTK_TARGET.normal[1]);
      expect(r.staggers, id).toBe(0);
    }
  });
  it('heavies stagger a normal enemy', () => {
    expect(duel('slasher', 'heavy').staggers).toBeGreaterThanOrEqual(1);
  });
  it('a parry staggers a normal slasher', () => {
    const w = mkWorld(), p = w.player;
    for (let i = 0; i < 30; i++) w.step(STEP, emptyIntent());
    p.aim = 0; p.face = 0;
    const e = w.spawnEnemy('slasher', p.x + 16, p.y, { spawnT: 0 })!;
    e.structure = e.structureMax = 1e6;
    const set = () => { e.state = 'windup'; e.atk = 0; e.wind = windupOf(e, e.attacks[0]); e.st = e.wind - 0.1; e.atkCd = 9; e.x = p.x + 16; e.y = p.y; };
    for (let i = 0; i < 40 && p.parries === 0; i++) { set(); w.step(STEP, { ...emptyIntent(), attack: true, attackP: i === 0, point: true, px: p.x + 40, py: p.y }); }
    expect(p.parries).toBe(1);
    expect(e.staggerT).toBeGreaterThan(0);
  });
  it('elites: about the class budget with a plain blade chain (the real fight is faster), torn through their parts', () => {
    for (const id of ['slasher', 'gunner']) {
      const r = duel(id, 'blade', true);
      expect(r.t, id).toBeGreaterThanOrEqual(TTK_TARGET.elite[0]);
      expect(r.t, id).toBeLessThanOrEqual(TTK.elite * 1.1);
      expect(r.staggers, id).toBeGreaterThanOrEqual(2);
    }
  });
});
