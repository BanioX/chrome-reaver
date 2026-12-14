import { describe, expect, it } from 'vitest';
import { layerDamage, rankOf, RANK_AT, applyDamage } from '../../src/core/damage';
import { DMG_IDX, HF, LAYER_MUL, newDamageResult, resetHit, ACTOR_PLAYER, FROM_IDX } from '../../src/core/types';
import { LAYER_TABLE } from '../../src/data/balance';
import { mkWorld, run } from './helpers';

const pools = (shield: number, armor: number, structure: number) => ({ shield, armor, structure });

describe('Schaden: Schichten und Ueberlauf (Design 2.6)', () => {
  it('Typ-Tabelle: Energie stark gegen Schild, Wucht gegen Panzer, Thermisch gegen Struktur', () => {
    expect(LAYER_MUL[DMG_IDX.energy * 3]).toBe(1.5);
    expect(LAYER_MUL[DMG_IDX.energy * 3 + 1]).toBe(0.75);
    expect(LAYER_MUL[DMG_IDX.impact * 3 + 1]).toBe(1.5);
    expect(LAYER_MUL[DMG_IDX.kinetic * 3]).toBe(0.75);
    expect(LAYER_MUL[DMG_IDX.thermal * 3 + 2]).toBe(1.5);
    for (const [t, row] of Object.entries(LAYER_TABLE)) for (let l = 0; l < 3; l++) expect(LAYER_MUL[DMG_IDX[t as keyof typeof DMG_IDX] * 3 + l]).toBe(row[l]);
  });
  it('trifft die aeusserste nicht leere Schicht mit ihrem Faktor', () => {
    const a = pools(30, 20, 50), r = newDamageResult();
    layerDamage(a, 10, DMG_IDX.energy, r);
    expect(r.shield).toBeCloseTo(15);
    expect(a.shield).toBeCloseTo(15);
    expect(a.armor).toBe(20);
  });
  it('Ueberlauf wird zurueckgerechnet und trifft die naechste Schicht mit deren Faktor', () => {
    const a = pools(15, 20, 50), r = newDamageResult();
    // energy: 20 raw -> shield 1.5 => 30 > 15: shield takes 15 (= 10 raw), 10 raw left -> armor 0.75 => 7.5
    layerDamage(a, 20, DMG_IDX.energy, r);
    expect(a.shield).toBe(0);
    expect(r.shieldBroke).toBe(1);
    expect(r.armor).toBeCloseTo(7.5);
    expect(a.armor).toBeCloseTo(12.5);
    expect(r.dealt).toBeCloseTo(22.5);
  });
  it('durch alle Schichten bis in die Struktur', () => {
    const a = pools(0, 10, 50), r = newDamageResult();
    // impact: armor 1.5 -> 10 armor = 6.667 raw; 13.333 raw left -> structure 1.0
    layerDamage(a, 20, DMG_IDX.impact, r);
    expect(r.armorBroke).toBe(1);
    expect(a.structure).toBeCloseTo(50 - 13.333, 2);
  });
  it('applyDamage zaehlt dmgBy, ignoriert veraltete Referenzen', () => {
    const w = mkWorld();
    const e = w.spawnEnemy('slasher', w.player.x + 200, w.player.y, { spawnT: 0 })!;
    const ref = e.ref;
    const h = resetHit(w.hit);
    h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.ranged; h.amount = 5; h.type = DMG_IDX.kinetic; h.flags = HF.NO_CRIT;
    const r = applyDamage(w, ref, h);
    expect(r.dealt).toBeGreaterThan(0);
    expect(w.dmgBy[FROM_IDX.ranged]).toBeCloseTo(r.dealt);
    e.alive = false;
    run(w, 1);
    const e2 = w.spawnEnemy('slasher', w.player.x + 200, w.player.y, { spawnT: 0 })!;
    expect(e2.idx).toBe(e.idx);
    expect(applyDamage(w, ref, h).ignored).toBe(1);
  });
  it('Spielerfigur: drei Schichten, Schild laedt nach der Verzoegerung', () => {
    const w = mkWorld();
    run(w, 60);
    const p = w.player;
    expect(p.shield).toBeGreaterThan(0);
    expect(w.hitPlayer(p.shield * 0.5, p.x + 10, p.y, -1, 'melee', 0, DMG_IDX.explosive)).toBe(true);
    expect(p.shield).toBeLessThan(p.shieldMax);
    expect(p.structure).toBe(p.structureMax);
    run(w, Math.ceil(60 * (p.stats.shieldDelay + 3)));
    expect(p.shield).toBe(p.shieldMax);
  });
});

describe('Stil-Raenge', () => {
  it('D bis SSS', () => {
    expect(rankOf(0)).toBe(0);
    expect(rankOf(RANK_AT[6])).toBe(6);
  });
});
