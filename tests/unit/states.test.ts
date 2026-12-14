import { describe, expect, it } from 'vitest';
import { applyState, applyPlayerState, hitState } from '../../src/core/status';
import { ACTOR_PLAYER, DMG_IDX, STATUS_IDX, newHit } from '../../src/core/types';
import { COMBOS } from '../../src/data/combos';
import { STATUS } from '../../src/data/balance';
import { mkWorld, run } from './helpers';
import { testKit } from './fixtures/kit';

const S = STATUS_IDX;
const pools = (e: { shield: number; armor: number; structure: number }) => e.shield + e.armor + e.structure;
function setup(o: Parameters<typeof testKit>[0] = {}) {
  const w = mkWorld({ kit: testKit(o) });
  run(w, 2);
  const p = w.player;
  const e = w.spawnEnemy('slasher', p.x + 120, p.y, { spawnT: 0 })!;
  e.structure = e.structureMax = 5000;
  return { w, p, e };
}

describe('Zustände', () => {
  it('Brand stapelt und schadet über die Zeit', () => {
    const { w, e } = setup();
    applyState(w, e, S.burn, 3, 20, ACTOR_PLAYER);
    applyState(w, e, S.burn, 3, 20, ACTOR_PLAYER);
    expect(e.stN[S.burn]).toBe(2);
    const h = pools(e);
    run(w, 60);
    expect(pools(e)).toBeLessThan(h);
    run(w, 200);
    expect(e.stN[S.burn]).toBe(0);
  });
  it('statusPower verstärkt den Schaden über Zeit', () => {
    const a = setup(), b = setup({ stats: { statusPower: 2 } });
    for (const s of [a, b]) { s.e.shield = 0; s.e.armor = 0; applyState(s.w, s.e, S.burn, 3, 20, ACTOR_PLAYER); run(s.w, 61); }
    expect(5000 - b.e.structure).toBeGreaterThan((5000 - a.e.structure) * 1.8);
  });
  it('Schock unterbricht, schadet und springt über', () => {
    const { w, e } = setup();
    const o = w.spawnEnemy('slasher', e.x + 20, e.y, { spawnT: 0 })!;
    applyState(w, e, S.shock, 3, 20, ACTOR_PLAYER);
    const h = pools(e);
    run(w, 32);
    expect(pools(e)).toBeLessThan(h);
    expect(o.stN[S.shock]).toBe(1);
  });
  it('Frost bremst und friert bei vollen Stapeln ein', () => {
    const { w, e } = setup();
    applyState(w, e, S.frost, 3, 10, ACTOR_PLAYER);
    expect(e.slow).toBeGreaterThan(0);
    for (let k = 1; k < STATUS.frost.freezeAt; k++) applyState(w, e, S.frost, 3, 10, ACTOR_PLAYER);
    expect(e.stun).toBeGreaterThan(1);
    expect(e.stN[S.frost]).toBe(0);
  });
  it('Korrosion frisst Panzer und erhöht den Schaden', () => {
    const { w, e } = setup();
    e.armor = e.armorMax = 100;
    applyState(w, e, S.corrosion, 3, 10, ACTOR_PLAYER);
    run(w, 60);
    expect(e.armor).toBeLessThan(100 - 100 * STATUS.corrosion.armorDrain * 0.9);
  });
  it('Erschütterung: mehr Haltungsschaden, keine Erholung', () => {
    const { w, e } = setup();
    e.posture = 20; e.postureT = 99;
    applyState(w, e, S.concussion, 4, 10, ACTOR_PLAYER);
    run(w, 60);
    expect(e.posture).toBe(20);
  });
  it('Hack: normale Gegner kämpfen für die Spielerseite, Elite ist nur kurz aus', () => {
    const { w, e } = setup();
    const o = w.spawnEnemy('dummy', e.x + 30, e.y, { spawnT: 0 })!;
    const h = pools(o);
    applyState(w, e, S.hack, 3, 20, ACTOR_PLAYER);
    run(w, 60);
    expect(e.stun).toBeGreaterThan(0);
    expect(pools(o)).toBeLessThan(h);
    const el = w.spawnEnemy('slasher', e.x, e.y + 60, { spawnT: 0, elite: true })!;
    applyState(w, el, S.hack, 5, 20, ACTOR_PLAYER);
    expect(el.stun).toBeCloseTo(STATUS.hack.eliteDisable);
    expect(el.stT[S.hack]).toBeCloseTo(STATUS.hack.eliteDisable);
  });
  it('Blutung kostet Struktur', () => {
    const { w, e } = setup();
    applyState(w, e, S.leak, 3, 10, ACTOR_PLAYER);
    const s = e.structure;
    run(w, 61);
    expect(e.structure).toBeLessThan(s);
  });
  it('Standardquelle nach Schadensart (statusChance 1)', () => {
    const { w, e } = setup({ stats: { statusChance: 1 } });
    const h = newHit();
    h.team = 1; h.amount = 10;
    for (const [type, sid] of [['thermal', S.burn], ['electric', S.shock], ['corrosive', S.corrosion], ['impact', S.concussion], ['kinetic', S.leak]] as const) {
      e.stN.fill(0);
      h.type = DMG_IDX[type];
      hitState(w, e, h, true);
      expect(e.stN[sid], type).toBeGreaterThan(0);
    }
  });
  it('Zustände auf der Spielerfigur: Brand schadet, Frost bremst', () => {
    const { w, p } = setup();
    applyPlayerState(w, S.burn, 2, 20);
    applyPlayerState(w, S.frost, 2, 20);
    const h = pools(p);
    run(w, 61, { mx: 1 });
    expect(pools(p)).toBeLessThan(h);
    expect(p.state).not.toBe('hurt');
  });
});

describe('Kombinationen', () => {
  for (const c of COMBOS) {
    it(`${c.id}: ${c.a} + ${c.b}`, () => {
      const { w, e } = setup();
      const o = w.spawnEnemy('slasher', e.x + 24, e.y, { spawnT: 0 })!;
      o.structure = o.structureMax = 5000;
      e.armor = e.armorMax = 50;
      const before = pools(e), oh = pools(o);
      applyState(w, e, S[c.a], 3, 30, ACTOR_PLAYER);
      const fx0 = w.fx.counts.combo ?? 0;
      applyState(w, e, S[c.b], 3, 30, ACTOR_PLAYER);
      expect(w.fx.counts.combo ?? 0, 'fx').toBe(fx0 + 1);
      expect(e.stN[S[c.a]], 'first consumed').toBe(0);
      expect(e.stN[S[c.b]], 'second consumed').toBe(0);
      expect(pools(e)).toBeLessThan(before);
      switch (c.effect) {
        case 'shatter': expect(e.posture + (e.staggerT > 0 ? e.postureMax : 0)).toBeGreaterThan(0); break;
        case 'shortCircuit': expect(e.armor).toBe(0); expect(pools(o)).toBeLessThan(oh); break;
        case 'deflagration': expect(pools(o)).toBeLessThan(oh); break;
        case 'instantStagger': expect(e.staggerT).toBeGreaterThan(0); break;
        case 'creepingCurrent': expect(o.stN[S.shock]).toBe(1); break;
        case 'systemCrash': expect(e.stun).toBeGreaterThan(2); break;
      }
    });
  }
  it('die Reihenfolge ist egal', () => {
    const { w, e } = setup();
    applyState(w, e, S.burn, 3, 30, ACTOR_PLAYER);
    applyState(w, e, S.frost, 3, 30, ACTOR_PLAYER);
    expect(e.staggerT).toBeGreaterThan(0);
  });
});
